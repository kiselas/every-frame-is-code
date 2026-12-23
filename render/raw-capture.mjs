// Lossless transport for a full-size, opaque sRGB canvas. Keep pixels out of
// the DevTools JSON channel. Only one frame per worker may be in transit.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';

export async function openRawCapture(page, width, height) {
  const size = width * height * 4;
  const route = '/' + randomBytes(24).toString('hex');
  // The encoder can still own the previous frame while this one arrives.
  const pool = [Buffer.allocUnsafe(size), Buffer.allocUnsafe(size)];
  let slot = 0;
  let expected, received;
  const server = createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== expected || req.headers.origin !== 'null' ||
        Number(req.headers['content-length']) !== size) {
      res.writeHead(403).end();
      return;
    }
    expected = undefined;
    const frame = pool[slot];
    slot ^= 1;
    let offset = 0;
    req.on('data', chunk => { offset += chunk.copy(frame, offset); });
    req.on('error', () => res.destroy());
    req.on('end', () => {
      if (offset !== size) return res.writeHead(400).end();
      received = frame;
      res.writeHead(204, { 'Access-Control-Allow-Origin': 'null' }).end();
    });
  });
  function close() {
    server.close();
    server.closeAllConnections?.();
  }
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const endpoint = 'http://127.0.0.1:' + server.address().port + route;
    const sender = await page.evaluateHandle(({ endpoint, width, height }) => {
      const canvas = document.querySelector('canvas');
      if (!window.VideoFrame || !canvas || canvas.width !== width || canvas.height !== height) {
        throw new Error('VideoFrame and a native-size canvas are required');
      }
      const pixels = new Uint8Array(width * height * 4);
      return async ({ t, index }) => {
        const start = performance.now();
        await window.__draw(t);
        const drawMs = performance.now() - start;
        const frame = new VideoFrame(canvas, { timestamp: 0 });
        try {
          const [plane] = await frame.copyTo(pixels, { format: 'RGBA', colorSpace: 'srgb' });
          if (plane.stride !== width * 4 || plane.offset !== 0) throw new Error('Unexpected raw frame layout');
        } finally {
          frame.close();
        }
        // A Blob keeps Chrome from serializing each upload as CDP request data.
        const response = await fetch(endpoint + '/' + index, {
          method: 'POST', body: new Blob([pixels]), redirect: 'error', credentials: 'omit',
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw new Error('Frame upload failed: ' + response.status);
        return drawMs;
      };
    }, { endpoint, width, height });
    async function capture(t, index) {
      expected = route + '/' + index;
      let drawMs;
      try {
        drawMs = await sender.evaluate((send, args) => send(args), { t, index });
        if (!received) throw new Error('Missing frame ' + index);
      } catch (cause) {
        const error = new Error('Raw frame ' + index + ': ' + cause.message, { cause });
        error.name = 'RawCaptureError';
        throw error;
      }
      const data = received;
      received = undefined;
      return { data, drawMs };
    }
    return { capture, close };
  } catch (error) {
    close();
    throw error;
  }
}
