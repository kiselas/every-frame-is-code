// Takes the performance out of a video: the face (52 numbers a frame: brows, lids, jaw, corners of the mouth), the turn of the head, the body and the hands.
//   node render/motion.mjs clip.mp4 [dir] [--fps 30] [--from 0] [--to 12] [--no-body] [--no-hands]      -> dir/motion.json
// Needs MediaPipe (Apache 2.0), once:  cd render && npm install --no-save @mediapipe/tasks-vision   and the models face_landmarker.task, pose_landmarker_full.task, hand_landmarker.task
// from https://ai.google.dev/edge/mediapipe/solutions/vision in render/models/. Or say where they are: MEDIAPIPE_DIR (the package), MEDIAPIPE_MODELS (the folder with the models). Nothing leaves the computer.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import { spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { tidy } from './motion-lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), flag = n => args.includes('--' + n), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const values = new Set(['--fps', '--from', '--to'].flatMap(n => { const i = args.indexOf(n); return i < 0 ? [] : [i + 1]; })), free = args.filter((a, i) => !a.startsWith('--') && !values.has(i));
if (!free[0]) { console.log('usage: node render/motion.mjs clip.mp4 [dir] [--fps 30] [--from s] [--to s] [--no-body] [--no-hands]'); process.exit(1); }
const clip = free[0], dir = free[1] || path.basename(clip).replace(/\.[^.]+$/, '') + '-remake', fps = +opt('fps', 30), from = +opt('from', 0), to = opt('to');
const pack = process.env.MEDIAPIPE_DIR || path.join(here, 'node_modules/@mediapipe/tasks-vision'), models = process.env.MEDIAPIPE_MODELS || path.join(here, 'models');
const want = ['face_landmarker.task', ...(flag('no-body') ? [] : ['pose_landmarker_full.task']), ...(flag('no-hands') ? [] : ['hand_landmarker.task'])], missing = [[pack, 'vision_bundle.mjs'], ...want.map(f => [models, f])].filter(([d, f]) => !fs.existsSync(path.join(d, f)));
if (missing.length) { console.error('Not found:\n' + missing.map(m => '  ' + path.join(...m)).join('\n') + '\nHow to get them is at the top of render/motion.mjs'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-')); fs.mkdirSync(dir, { recursive: true });
const ff = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(from), ...(to ? ['-to', String(to)] : []), '-i', clip, '-vf', `fps=${fps},scale='if(gt(iw,ih),960,-2)':'if(gt(iw,ih),-2,960)'`, '-q:v', '3', path.join(tmp, '%05d.jpg')], { encoding: 'utf8' }); if (ff.status) { console.error(ff.stderr); process.exit(1); }
const n = fs.readdirSync(tmp).length, types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), m = u.match(/^\/(pack|models|frames)\/([\w./-]+)$/), f = m && !m[2].includes('..') && path.join({ pack, models, frames: tmp }[m[1]], m[2]); if (u === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>motion</title>'); } else if (f && fs.existsSync(f)) { r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); } else { r.statusCode = 404; r.end(); } });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = await import(pathToFileURL(path.join(here, 'node_modules/playwright-core/index.mjs')).href), browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  const page = await browser.newPage(); page.on('pageerror', e => console.error(e.message)); await page.goto(base);
  await page.evaluate(async ([base, want]) => {
    const V = await import(base + '/pack/vision_bundle.mjs'), files = await V.FilesetResolver.forVisionTasks(base + '/pack/wasm'), o = f => ({ baseOptions: { modelAssetPath: `${base}/models/${f}`, delegate: 'CPU' }, runningMode: 'VIDEO' });
    window.K = { face: await V.FaceLandmarker.createFromOptions(files, { ...o(want[0]), numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true, minFaceDetectionConfidence: .3, minTrackingConfidence: .3 }),
      body: want.some(f => f.startsWith('pose')) && await V.PoseLandmarker.createFromOptions(files, { ...o('pose_landmarker_full.task'), numPoses: 1, minPoseDetectionConfidence: .3 }), hands: want.some(f => f.startsWith('hand')) && await V.HandLandmarker.createFromOptions(files, { ...o('hand_landmarker.task'), numHands: 2 }) };
    const r3 = v => Math.round(v * 1e3) / 1e3, pts = l => l && l.map(p => [r3(p.x), r3(p.y), r3(p.z)]);
    window.take = async (k, ms) => { const im = new Image(); im.src = `${base}/frames/${String(k + 1).padStart(5, '0')}.jpg`; await im.decode(); const f = K.face.detectForVideo(im, ms), b = K.body && K.body.detectForVideo(im, ms), h = K.hands && K.hands.detectForVideo(im, ms), out = { size: [im.width, im.height] };
      if (f.faceBlendshapes[0]) { out.blend = Object.fromEntries(f.faceBlendshapes[0].categories.filter(c => c.categoryName !== '_neutral').map(c => [c.categoryName, r3(c.score)])); out.matrix = [...f.facialTransformationMatrixes[0].data].map(r3); const L = f.faceLandmarks[0]; out.box = [Math.min(...L.map(p => p.x)), Math.min(...L.map(p => p.y)), Math.max(...L.map(p => p.x)), Math.max(...L.map(p => p.y))].map(r3); }
      if (b && b.landmarks[0]) { out.body = b.landmarks[0].map(p => [r3(p.x), r3(p.y), r3(p.z), r3(p.visibility ?? 1)]); out.world = pts(b.worldLandmarks[0]); } if (h && h.landmarks.length) out.hands = h.landmarks.map((l, i) => ({ side: (h.handedness || h.handednesses)[i][0].categoryName, at: pts(l) })); return out; };
  }, [base, want]);
  const raw = []; const t0 = Date.now(); for (let k = 0; k < n; k++) { raw.push(await page.evaluate(([k, ms]) => take(k, ms), [k, Math.round(k * 1000 / fps) + 1])); if (k % 30 === 29) process.stdout.write(`\r  ${k + 1}/${n} frames, ${((k + 1) / (Date.now() - t0) * 1e3).toFixed(1)} a second `); }
  const M = tidy(raw, { fps, from }); fs.writeFileSync(path.join(dir, 'motion.json'), JSON.stringify(M)); console.log(`\n${path.join(dir, 'motion.json')}: ${n} frames; a face in ${M.found.face}, a body in ${M.found.body}, hands in ${M.found.hands}`);
} finally { await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
