// Lossless transport for a full-size, opaque sRGB canvas. Keep pixels out of
// the DevTools JSON channel. Only one frame per worker may be in transit.
// scale < 1 (a draft): the page scales the canvas down itself and sends the small frame.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';

export async function openRawCapture(page, canvasWidth, canvasHeight, scale = 1) {
  const width = Math.round(canvasWidth * scale), height = Math.round(canvasHeight * scale);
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
    const sender = await page.evaluateHandle(({ endpoint, width, height, canvasWidth, canvasHeight }) => {
      const canvas = document.querySelector('canvas');
      if (!window.VideoFrame || !canvas || canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
        throw new Error('VideoFrame and a native-size canvas are required');
      }
      const pixels = new Uint8Array(width * height * 4);
      const small = width === canvasWidth && height === canvasHeight ? null : new OffscreenCanvas(width, height).getContext('2d', { alpha: false });
      if (small) small.imageSmoothingQuality = 'high';
      return async ({ t, index }) => {
        const start = performance.now();
        await window.__draw(t);
        const drawMs = performance.now() - start;
        if (small) small.drawImage(canvas, 0, 0, width, height);
        const frame = new VideoFrame(small ? small.canvas : canvas, { timestamp: 0 });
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
    }, { endpoint, width, height, canvasWidth, canvasHeight });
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
