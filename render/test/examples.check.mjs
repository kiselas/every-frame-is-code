// Every example of the kit is built from its spec and its frames are drawn: what a reader copies first has to work.
// The other browser checks load the scripts themselves; this one goes the way of a user, through make.mjs.
// Usage: node render/test/examples.check.mjs [1/2]     (needs Chrome, ffmpeg and `npm install` in render/; 1/2: the first half of the examples)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [part, of] = (process.argv[2] || '1/1').split('/').map(Number);
const specs = fs.readdirSync(path.join(root, 'examples'), { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => f.endsWith('/spec.json') && !f.includes('/out/')).sort().filter(f => !JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8')).voice)   // a spoken film needs a voice engine
  .filter((_, i) => i % of === part - 1);
const node = args => new Promise(done => { const p = spawn(process.execPath, args, { cwd: root }); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({ code, out })); });
const run = async f => {
  const spec = path.join(root, 'examples', f), dir = path.join(path.dirname(spec), 'out'), t = Date.now(), shots = fs.mkdtempSync(path.join(os.tmpdir(), 'examples-'));
  let r = await node([path.join(root, 'render/make.mjs'), spec, '--no-render', '--force']);
  if (!r.code) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, 'spec.resolved.json'), 'utf8')).timing.duration, at = [.12, .5, .88].map(k => (k * d).toFixed(2));
    r = await node([path.join(root, 'render/still.mjs'), path.join(dir, 'film.html'), shots, ...at]);
    const n = fs.readdirSync(shots).filter(x => x.endsWith('.png')).length; if (!r.code && n < at.length) r = { code: 1, out: `${n} of ${at.length} frames were drawn\n${r.out}` };
  }
  fs.rmSync(shots, { recursive: true, force: true });
  console.log(`${r.code ? 'FAIL' : 'ok  '} ${f.padEnd(28)} ${((Date.now() - t) / 1000).toFixed(0)} s${r.code ? '\n' + r.out.trim().split('\n').slice(-12).join('\n') : ''}`); return !!r.code;
};
let failed = 0; const queue = [...specs];
await Promise.all([0, 1].map(async () => { while (queue.length) if (await run(queue.shift())) failed++; }));
console.log(failed ? `examples check: ${failed} of ${specs.length} failed` : `examples check: ok (${specs.length} films)`); process.exitCode = failed ? 1 : 0;
