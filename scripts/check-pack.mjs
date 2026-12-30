// The skill archive works on its own: packs HEAD with scripts/pack-skill.sh, unpacks it into an empty folder away from
// the repository, lists the ready pieces and builds the page of every example that needs no voice engine.
// Also keeps the archive inside the upload limits. Only what is committed is packed: commit first.
// Usage: node scripts/check-pack.mjs [--keep]     (needs git, bash, tar and ffmpeg, no Chrome and no `npm install`; --keep leaves the unpacked folder)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findBash } from '../bench/measure.mjs';

// OpenAI: a ZIP up to 50 MB, 500 files, 25 MB a file. Claude: 30 MB for all files together, unpacked. The numbers here leave a little room.
const LIMIT = { zip: 20e6, unpacked: 28e6, files: 490 };
const MUST = ['sketch', 'wet-floor', 'voxel', 'energy'];   // these have to be among the built ones: the list below is found, not written by hand
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), slash = p => p.replace(/\\/g, '/'), MB = n => `${(n / 1e6).toFixed(1)} MB`;

const run = (cmd, args, cwd) => new Promise(done => {
  const p = spawn(cmd, args, { cwd }); let out = '';
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('error', e => done({ code: 1, out: e.message })); p.on('close', code => done({ code, out }));
});
let failed = 0;
const report = (ok, name, why = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${why ? (ok ? `: ${why}` : `\n${why.trim().split('\n').slice(-12).join('\n')}`) : ''}`); };
const step = async (name, args, cwd) => { const r = await run(process.execPath, args, cwd); report(!r.code, name, r.code ? r.out : ''); };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-kit-pack-'));
try {
  for (const f of ['kit.zip', 'kit.tar']) {
    const r = await run(findBash(), ['scripts/pack-skill.sh', slash(path.join(tmp, f))], ROOT);
    if (r.code) throw new Error(`scripts/pack-skill.sh failed\n${r.out}`);
  }
  const un = await run('tar', ['-xf', 'kit.tar'], tmp);   // the ZIP holds the same files; tar is on every system
  if (un.code) throw new Error(`cannot unpack the archive\n${un.out}`);

  const kit = path.join(tmp, 'motion-kit');
  const files = fs.readdirSync(kit, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath || e.path, e.name));
  const zip = fs.statSync(path.join(tmp, 'kit.zip')).size, unpacked = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  const fits = zip <= LIMIT.zip && unpacked <= LIMIT.unpacked && files.length <= LIMIT.files;
  report(fits, 'size', `${MB(zip)} zipped, ${MB(unpacked)} unpacked, ${files.length} files${fits ? '' : `\nThe limits: ${MB(LIMIT.zip)}, ${MB(LIMIT.unpacked)}, ${LIMIT.files} files. Leave something heavy out: SKIP in scripts/pack-skill.sh`}`);

  await step('render/new.mjs --pieces', ['render/new.mjs', '--pieces'], kit);

  const specs = files.map(f => slash(path.relative(kit, f))).filter(f => /^examples\/.*\/spec\.json$/.test(f)).sort()
    .filter(f => !JSON.parse(fs.readFileSync(path.join(kit, f), 'utf8')).voice);
  for (const m of MUST) if (!specs.includes(`examples/${m}/spec.json`)) report(false, `examples/${m}/spec.json`, 'not in the archive');
  const queue = [...specs];   // make.mjs lints the spec first, then writes the page
  await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = queue.shift());) await step(f, ['render/make.mjs', f, '--no-render'], kit); }));
} catch (e) { report(false, 'pack', e.message); }
if (process.argv.includes('--keep')) console.log(`unpacked in ${tmp}`); else fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `skill archive check: ${failed} failed` : 'skill archive check: ok');
process.exitCode = failed ? 1 : 0;
