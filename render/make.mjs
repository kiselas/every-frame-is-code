// One command from a spec to a finished short: lint, voice (cached per sentence), the film page, the render (skipped when nothing changed),
// the automatic review, the post files. The format of the spec and the whole line: 37-short-factory.md.
//
// Usage: node make.mjs <spec.json> [more specs ...] [options]
//   --draft           half-size fast render (draft.mp4), no post files
//   --shot ID[..ID2]  render only one shot or a range (a part, with the voice cut to match is NOT done: use it to look at pictures)
//   --out DIR         output folder (default: <spec dir>/out)
//   --mix ID          a pack, a finish, a light and a material that go together (46-looks.md); --look NAME only the finish of the film
//   --style ID        build the film in a style pack from styles/ (39-style-packs.md) without editing the spec; the spec's own is "style": { "pack": ID }
//   --no-render       stop after the page (and the voice): to open film.html in a browser
//   --no-qa, --no-post, --no-lint, --no-preflight   skip a step
//   --force           render again even if nothing changed; lint errors do not stop the run
//   --inline          also write film.inline.html, one self-contained file for publishing
//   --strict          the review fails on warnings too
// Exit code: 0 all steps passed, 1 lint errors or a failed review, 2 a tool failed.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ENGINES, loadEnv, pickEngine } from './voice-engines.mjs';
import * as sync from './beat-sync.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), runtime = path.join(root, 'runtime');
loadEnv();                                                       // VOICE_ENGINE and the keys of the voices
const require = createRequire(import.meta.url);
const Timing = require('../runtime/timing.js');
const Styles = require('../runtime/styles.js');
const People = require('../runtime/avatar.js'); require('../runtime/people.js');
const Goods = require('../runtime/goods.js');

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const draft = flag('--draft'), noRender = flag('--no-render'), noQa = flag('--no-qa'), noPost = flag('--no-post'), noLint = flag('--no-lint'), noPreflight = flag('--no-preflight');
const force = flag('--force'), inline = flag('--inline'), strict = flag('--strict'), shot = opt('--shot', null), outOpt = opt('--out', null), engineOpt = opt('--engine', ''), styleOpt = opt('--style', null), mixOpt = opt('--mix', null), lookOpt = opt('--look', null);
const specs = args.filter(a => !a.startsWith('--'));
if (!specs.length) { console.error('usage: node make.mjs <spec.json> [more specs] [--draft] [--shot id] [--out dir] [--engine NAME] [--no-render] [--no-qa] [--no-post] [--no-preflight] [--style PACK] [--mix ID] [--look NAME] [--force] [--inline] [--strict]'); process.exit(2); }

const step = (name, t0) => console.log(`  ${name.padEnd(8)} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const sh = (cmd, a, o = {}) => new Promise((res, rej) => {
  const p = spawn(cmd, a, { stdio: 'inherit', cwd: o.cwd, shell: false });
  p.on('error', rej); p.on('close', c => res(c));
});
const sha = (...files) => { const h = crypto.createHash('sha1'); for (const f of files) if (fs.existsSync(f)) h.update(fs.readFileSync(f)); return h.digest('hex'); };
const rel = (from, to) => path.relative(from, to).replace(/\\/g, '/');
const exists = f => fs.existsSync(f);

// the Google Fonts stylesheet for the families of the spec (weights that every family used here has: display 700, mono 500 and 600)
const fontsHref = Styles.fontsHref;

// the style packs: styles/*.json of the kit, then styles/*.json next to the spec (a pack of your own, or your version of one of ours)
function loadPacks(dir) {
  const packs = {};
  for (const d of [path.join(root, 'styles'), path.join(dir, 'styles')]) {
    if (!exists(d)) continue;
    for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json')).sort()) { const p = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); packs[p.id || f.slice(0, -5)] = p; }
  }
  return packs;
}

// The track of a spec: music.file, or music.ace, which ACE-Step writes once (the same prompt and seed give the same audio). null: a reason was printed
async function trackOf(spec, dir, out, filmSeconds) {
  if (spec.music.file) { const f = path.resolve(dir, spec.music.file); if (exists(f)) return f; console.error(`music.file ${f} does not exist`); return null; }
  const ace = spec.music.ace, askSeconds = ace.duration || Math.ceil(filmSeconds) + 3, mdir = path.join(out, 'music');
  const id = 'ace-' + crypto.createHash('sha1').update(JSON.stringify([ace.caption, ace.bpm, ace.keyscale || '', ace.seed || 1, askSeconds])).digest('hex').slice(0, 8);
  const take = path.join(mdir, `${id}-${ace.bpm}bpm-s${ace.seed || 1}.wav`);
  if (exists(take)) return take;
  const root = process.env.ACESTEP_DIR || path.join(here, '..', 'local', 'ACE-Step-1.5');
  if (!exists(root)) { console.error(`music.ace: ACE-Step is not installed at ${root} (see 36-electronic-music.md), or give music.file`); return null; }
  fs.mkdirSync(mdir, { recursive: true });
  const jobs = path.join(mdir, id + '.jobs.json');
  fs.writeFileSync(jobs, JSON.stringify([{ name: id, caption: ace.caption, bpm: ace.bpm, keyscale: ace.keyscale || '', duration: askSeconds, seeds: [ace.seed || 1] }]));
  console.log(`  music    writing ${askSeconds} s with ACE-Step (a cold start takes 1-3 minutes)...`);
  const code = await sh('uv', ['run', '--project', root, 'python', path.join(here, 'ace-gen.py'), '--out', mdir, '--name', id, '--jobs', jobs], { cwd: path.join(here, '..') });
  if (code || !exists(take)) { console.error('ACE-Step failed'); return null; }
  return take;
}

// The models of the people who play in this film (56-people.md): a megabyte each, so only those
/** The products of "goods" (69-goods.md), each a product.json beside the spec, with its pictures inside the page: a page opened from a folder may not read the pixels of a file */
function goodsOf(spec, dir) { return [].concat(spec.goods || []).map(f => { const file = path.resolve(dir, f), g = JSON.parse(fs.readFileSync(file, 'utf8')), bad = Goods.problems(g); if (bad.length) throw new Error(`${f}: ${bad.join('; ')}`); return { ...g, art: Object.fromEntries(Object.entries(g.art).map(([k, v]) => { const pic = path.resolve(path.dirname(file), v), type = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.svg': 'svg+xml' }[path.extname(pic).toLowerCase()]; if (!type) throw new Error(`${f}: art.${k} is a png, a jpg, a webp or an svg`); return [k, `data:image/${type};base64,${fs.readFileSync(pic).toString('base64')}`]; })) }; }); }
function peopleOf(spec) { const names = []; const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.as === 'string') names.push(o.as); if (o.own && o.own.model) names.push(o.own.model); Object.values(o).forEach(walk); } }; walk(spec.shots); return People.models(names).map(m => `avatars/${m}.js`); }

async function make(specFile) {
  const t00 = Date.now(), specPath = path.resolve(specFile), dir = path.dirname(specPath);
  let spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  for (const k of ['id', 'title', 'genre', 'shots']) if (!spec[k]) { console.error(`${specFile}: the spec has no "${k}"`); return 2; }
  spec = Timing.staged(spec);                                                                 // one scene for the whole film: every shot gets its place, cast and acts
  // ---- the look: a style pack replaces the themes and the fonts of the spec, shot by shot nothing changes
  // a mixture (46-looks.md) names the pack, the finish of the film, the light and the material at once: what the spec says itself stays, --mix goes over it
  const mixId = mixOpt || (spec.style && spec.style.mix), mix = mixId && Styles.MIXES[mixId];
  if (mixId && !mix) { console.error(`no mixture "${mixId}": ${Object.keys(Styles.MIXES).join(', ')}`); return 2; }
  if (mix) spec = Styles.vary(spec, mixOpt ? { look: 'none', backdrop: 'none', ...mix } : mix, !mixOpt);
  if (lookOpt) spec = Styles.vary(spec, { look: lookOpt });
  const packs = loadPacks(dir), packId = styleOpt || (mixOpt && mix.pack) || (spec.style && spec.style.pack) || (mix && mix.pack);
  if (packId) {
    if (!packs[packId]) { console.error(`no style pack "${packId}": ${Object.keys(packs).join(', ')}`); return 2; }
    const bad = Styles.lint(packs[packId]).filter(f => f.level === 'error');
    if (bad.length) { console.error(`style pack "${packId}": ${bad.map(f => f.message).join('; ')}`); return 2; }
    spec = Styles.apply(spec, packs[packId]);
  }
  const out = path.resolve(outOpt || path.join(dir, 'out')); fs.mkdirSync(out, { recursive: true });
  console.log(`\n== ${spec.id}: ${spec.title}  (${draft ? 'draft' : 'final'}) -> ${out}`);
  const stateFile = path.join(out, '.make.json'), state = exists(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};

  // ---- voice: render/voice.mjs (a cache per sentence inside), files voice.wav / .words.json / .phrases.json in the output folder
  let voice = null, speaks = false, t0 = Date.now();
  if (spec.voice) {
    const asked = spec.voice.recording ? 'recording' : spec.voice.engine;
    let engine; try { engine = pickEngine(engineOpt || asked); } catch (e) { console.error(e.message); return 2; }
    // --engine tries another voice without editing the spec: what belongs to the spec's own engine (its voice, model, style, rate) does not go with it
    if (engineOpt && engineOpt !== asked) { const { voice: _v, model: _m, style: _s, profile: _p, rate: _r, align: _a, recording: _c, ...rest } = spec.voice; spec.voice = { ...rest, engine }; }
    speaks = !ENGINES[engine].silent;
    const v = spec.voice, textFile = path.resolve(dir, v.file || 'voice.txt'), base = path.join(out, 'voice');
    if (!exists(textFile)) { console.error(`the voice text ${textFile} does not exist`); return 2; }
    const a = [path.join(here, 'voice.mjs'), textFile, base];
    for (const [flagName, val] of [['--engine', engine], ['--recording', v.recording && path.resolve(dir, v.recording)], ['--max-chars', v.maxChars], ['--voice', v.voice], ['--model', v.model], ['--rate', v.rate], ['--gap', v.gap], ['--sentence-gap', v.sentenceGap], ['--profile', v.profile], ['--style', v.style], ['--align', v.align], ['--lang', v.lang], ['--max-cost', v.maxCost], ['--fit', v.fit], ['--max-tempo', v.maxTempo], ['--max-pause', v.maxPause], ['--min-gap', v.minGap], ['--min-sentence-gap', v.minSentenceGap]]) if (val !== undefined) a.push(flagName, String(val));
    const code = await sh(process.execPath, a);
    if (code) { console.error('voice.mjs failed'); return 2; }
    voice = { words: JSON.parse(fs.readFileSync(base + '.words.json', 'utf8')), phrases: JSON.parse(fs.readFileSync(base + '.phrases.json', 'utf8')) };
    step('voice', t0);
  }

  const heard = speaks ? voice : null;                            // a voice that sounds: engine "none" gives subtitles over silence, and nothing has to make room for it

  // ---- a film that follows its track (music.sync, 41-beat-sync.md): the beats of the track come before the timing
  let track = null;
  if (spec.music && spec.music.sync && (spec.music.file || spec.music.ace)) {
    t0 = Date.now();
    if (!spec.music.file && !spec.music.ace.duration) { console.error('music.sync with music.ace: give ace.duration (the track is written before the film has a length)'); return 1; }
    track = await trackOf(spec, dir, out, 0); if (!track) return 2;
    try {
      const { map, cached, grid } = await sync.attachGrid(spec, voice, { take: track, cacheDir: out }), bpms = map.bars.map(b => b.bpm), lo = Math.min(...bpms), hi = Math.max(...bpms);
      console.log(`  beats    ${path.basename(track)}: ${map.beats.length} beats, ${hi - lo < 2 ? grid.bpm : `${lo.toFixed(0)}-${hi.toFixed(0)}`} bpm${map.lift === null ? '' : `, lifts at bar ${map.lift}`}; the film starts at ${grid.start.toFixed(2)} s of it${cached ? '  (analysis cached)' : ''}`);
    } catch (e) { console.error(`music.sync: ${e.message}`); return 1; }
    step('beats', t0);
  }

  // ---- the curve of the voice (52-remake.md): how far a mouth is open, frame by frame. In the page it is numbers, not a file
  if (typeof spec.mouths === 'string') { const f = path.resolve(dir, spec.mouths); if (!exists(f)) { console.error(`mouths: ${f} does not exist (node render/remake.mjs scan writes it)`); return 1; } const m = JSON.parse(fs.readFileSync(f, 'utf8')); spec.mouths = { fps: m.fps, mouth: m.mouth.map(v => +v.toFixed(2)) }; }

  // ---- performances taken from a video (57-mimic.md): the page gets the numbers
  if (spec.motion) for (const [k, v] of Object.entries(spec.motion)) if (typeof v === 'string') { const f = path.resolve(dir, v); if (!exists(f)) { console.error(`motion.${k}: ${f} does not exist (node render/motion.mjs writes it)`); return 1; } const { hands: _h, ...m } = JSON.parse(fs.readFileSync(f, 'utf8')); spec.motion[k] = m; }

  // ---- timing and lint
  t0 = Date.now();
  let T;
  try { T = Timing.resolve(spec, voice); } catch (e) { console.error(`timing: ${e.message}`); return 1; }
  fs.writeFileSync(path.join(out, 'spec.resolved.json'), JSON.stringify({ spec, timing: { duration: T.duration, bpm: T.bpm, shots: T.shots.map(s => ({ id: s.id, start: +s.start.toFixed(3), end: +s.end.toFixed(3), phrases: s.phrases, words: s.words })) } }, null, 1));
  console.log(`  timing   ${T.shots.length} shots, ${T.duration.toFixed(1)} s`);
  if (T.grid) console.log(`  sync     ${sync.syncLine(sync.syncReport(spec, T))}`);
  if (!noLint) {
    const lintLib = path.join(here, 'spec-lib.mjs');
    if (exists(lintLib)) {
      const { lintSpec, loadBlocksMeta } = await import(pathToFileURL(lintLib).href);
      const r = lintSpec(spec, { voice, blocks: loadBlocksMeta ? loadBlocksMeta() : null, packs });
      for (const [sev, list] of [['error', r.errors], ['warn', r.warnings]]) for (const f of list) console.log(`  ${sev.padEnd(5)} ${f.shot ? f.shot + ': ' : ''}${f.message}${f.fix ? '  -> ' + f.fix : ''}`);
      step('lint', t0);
      if (r.errors.length && !force) { console.error(`${r.errors.length} lint error(s): fix them (or --force)`); return 1; }
    } else console.log('  lint     skipped (render/spec-lib.mjs not found)');
  }

  // ---- music: a finished track (ACE-Step, a licensed file) fitted to this film: cut, faded, set against the voice, ducked under the speech
  let musicWav = null;
  const mf = spec.music && (spec.music.file || spec.music.ace);
  if (mf) {
    t0 = Date.now();
    const take = track || await trackOf(spec, dir, out, T.duration);
    if (!take) return 2;
    const { fitMusic } = await import(pathToFileURL(path.join(here, 'music-fit.mjs')).href);
    // a silent film that follows its track begins on a downbeat and ends on a beat: a long fade would swallow both
    const mu = T.grid ? { ...(voice ? {} : { fadeIn: .01, fadeOut: .8 }), ...spec.music, start: spec.music.grid.start } : spec.music;
    musicWav = path.join(out, 'music.wav');
    if (mu.raw) {                                                   // the sound of the original as it is: no level, no fade
      const code = await sh('ffmpeg', ['-y', '-v', 'error', ...(mu.start ? ['-ss', String(mu.start)] : []), '-i', take, '-af', 'apad', '-t', T.duration.toFixed(3), '-ar', '48000', '-ac', '2', musicWav]); if (code) { console.error('music: ffmpeg could not read the sound'); return 2; } console.log(`  music    ${path.basename(take)} as it is`);
    } else {
    const mkey = sha(take, ...(heard ? [path.join(out, 'voice.words.json')] : [])) + '|' + JSON.stringify([T.duration.toFixed(3), mu.under, mu.duck, mu.start, mu.fadeIn, mu.fadeOut, mu.gainDb]);
    if (!force && exists(musicWav) && state[musicWav] === mkey) console.log('  music    unchanged');
    else {
      try {
        const r = fitMusic({ take, out: musicWav, duration: T.duration, words: heard ? heard.words : null, voice: heard ? path.join(out, 'voice.wav') : null, ...Object.fromEntries(['under', 'duck', 'attack', 'release', 'merge', 'pad', 'start', 'fadeIn', 'fadeOut', 'gainDb'].filter(k => mu[k] !== undefined).map(k => [k, mu[k]])) });
        console.log(`  music    ${r.take}: take ${r.takeLufs} LUFS${r.voiceLufs !== undefined ? `, voice ${r.voiceLufs} LUFS` : ''} -> gain ${r.gainDb} dB, ${r.duckSpans ?? 0} duck span(s)`);
      } catch (e) { console.error(`music: ${e.message}`); return 2; }
      state[musicWav] = mkey; fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
    }
    }
    step('music', t0);
  }

  // ---- sound effects from recordings (spec.sfx.<kind>.file): placed on the timeline, set against the voice
  let sfxWav = null;
  const recordedKinds = Object.entries(spec.sfx || {}).filter(([, v]) => v && v.file);
  if (recordedKinds.length) {
    t0 = Date.now();
    const { buildSfx } = await import(pathToFileURL(path.join(here, 'sfx-fit.mjs')).href);
    const events = [], missing = new Set();
    for (const [kind, cfg] of recordedKinds) {
      const file = path.resolve(dir, cfg.file);
      if (!exists(file)) { missing.add(kind); continue; }
      spec.shots.forEach((sh, i) => (sh.sfx || []).filter(e => e.kind === kind).forEach(e => events.push({ t: T.shots[i].start + T.anchor(i, e.at ?? 0), file, under: cfg.under, gainDb: cfg.gainDb, hit: cfg.hit })));
    }
    for (const kind of missing) { console.log(`  warn  sfx.${kind}.file ${spec.sfx[kind].file} is not there: the synthesized ${kind} is used`); spec.sfx[kind] = { ...spec.sfx[kind], file: undefined }; }
    if (events.length) {
      sfxWav = path.join(out, 'sfx.wav');
      const files = events.map(e => e.file);
      const skey = sha(...new Set(files), ...(heard ? [path.join(out, 'voice.wav')] : [])) + '|' + JSON.stringify([T.duration.toFixed(3), events.map(e => [+e.t.toFixed(3), e.under, e.gainDb, e.hit])]);
      if (!force && exists(sfxWav) && state[sfxWav] === skey) console.log('  sfx      unchanged');
      else {
        try {
          const r = buildSfx({ events, duration: T.duration, voice: heard ? path.join(out, 'voice.wav') : null, out: sfxWav });
          console.log(`  sfx      ${r.events} event(s) from ${r.files.map(f => `${path.basename(f.file)} (peak ${f.peak} dB, lands at ${f.hit} s)`).join(', ')}; voice peak ${r.voicePeak} dB`);
        } catch (e) { console.error(`sfx: ${e.message}`); return 2; }
        state[sfxWav] = skey; fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
      }
      step('sfx', t0);
    }
  }

  // ---- the film page
  t0 = Date.now();
  const customBlocks = path.join(dir, 'blocks.js'), page = path.join(out, 'film.html'), r2 = p => rel(out, path.join(runtime, p));
  let previewSrc;
  if (heard) {
    const mp3 = path.join(out, 'voice.preview.mp3');
    if (!exists(mp3) || fs.statSync(mp3).mtimeMs < fs.statSync(path.join(out, 'voice.wav')).mtimeMs) await sh('ffmpeg', ['-y', '-v', 'error', '-i', path.join(out, 'voice.wav'), '-b:a', '64k', mp3]);
    previewSrc = 'data:audio/mpeg;base64,' + fs.readFileSync(mp3).toString('base64');
  }
  // the page gets what draws the film: the post text and the facts are for the files around it, and keeping them out of the page means editing them never re-renders
  const { post: _post, facts: _facts, ...drawn } = spec, goods = goodsOf(spec, dir);
  const pageSpec = heard ? { ...drawn, voice: { ...spec.voice, src: previewSrc } } : voice ? { ...drawn, voice: { ...spec.voice, subtitles: { ...spec.voice.subtitles, duck: false } } } : drawn;
  // the recipe blocks this film draws with (runtime/blocks-<name>.js), each after the runtime files it needs
  const { blockFiles, collectBlocks } = await import(pathToFileURL(path.join(here, 'spec-lib.mjs')).href);
  const drawnBlocks = new Set(collectBlocks((spec.shots || []).map(s => s && s.picture)).map(b => b.block));
  const recipes = [...new Set(blockFiles().filter(r => r.blocks.some(n => drawnBlocks.has(n))).flatMap(r => [...r.needs, r.file]))];
  const scripts = [...new Set(['film.js', 'chip.js', 'compose.js', 'timing.js', 'blocks.js', ...recipes, ...(goods.length ? ['goods.js'] : []), ...peopleOf(spec), 'styles.js', 'look.js', 'foley.js', 'short.js'])].filter(f => exists(path.join(runtime, f)));
  const html = `<!doctype html>
<html lang="${spec.lang || 'en'}"><head><meta charset="utf-8">
<title>${spec.title.replace(/</g, '&lt;')}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fontsHref(spec.style || {})}" rel="stylesheet">
</head><body><canvas data-capture="raw"></canvas>
${scripts.map(f => `<script src="${r2(f)}"></script>`).join('\n')}
${goods.length ? `<script>/* the products of the film with their own artwork (69-goods.md) */ ${goods.map(g => `Goods.add(${JSON.stringify(g)});`).join('\n')}</script>\n` : ''}${exists(customBlocks) ? `<script src="${rel(out, customBlocks)}"></script>\n` : ''}<script>
// generated by render/make.mjs from ${rel(out, specPath)}: edit the spec, not this file
const SPEC = ${JSON.stringify(pageSpec)};
const VOICE = ${JSON.stringify(voice)};
// film.html?pack=riso shows the same film in another style pack (39-style-packs.md); its fonts are fetched first. ?mix=arcade: a whole mixture; ?look=, ?light=,
// ?finish=, ?backdrop=, ?weather= change one thing (46-looks.md)
const PACKS = ${JSON.stringify(packs)};
const Q = new URLSearchParams(location.search), MIX = Styles.MIXES[Q.get('mix')], CHANGE = MIX ? { look: 'none', backdrop: 'none', ...MIX } : {};
for (const k of ['look', 'light', 'finish', 'backdrop', 'weather']) if (Q.get(k)) CHANGE[k] = Q.get(k);
const BASE = Object.keys(CHANGE).length ? Styles.vary(SPEC, CHANGE) : SPEC, PACK = Q.get('pack') || (MIX && MIX.pack);
if (!PACK) Short.create(BASE, VOICE);
else {
  if (!PACKS[PACK]) throw new Error('no style pack "' + PACK + '": ' + Object.keys(PACKS).join(', '));
  const spec = Styles.apply(BASE, PACKS[PACK]), link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = Styles.fontsHref(spec.style);
  link.onload = link.onerror = () => Short.create(spec, VOICE);
  document.head.append(link);
}
</script>
</body></html>
`;
  fs.writeFileSync(page, html);
  if (inline) await sh(process.execPath, [path.join(runtime, 'inline.mjs'), page, path.join(out, 'film.inline.html')]);
  step('page', t0);
  if (noRender) { console.log(`  open ${page}`); return 0; }

  // ---- render (skipped when the page, the voice and the runtime are unchanged)
  t0 = Date.now();
  const mp4 = path.join(out, draft ? 'draft.mp4' : `${spec.id}.mp4`);
  const inputs = [page, ...(heard ? [path.join(out, 'voice.wav')] : []), ...(musicWav ? [musicWav] : []), ...(sfxWav ? [sfxWav] : []), ...scripts.map(f => path.join(runtime, f)), path.join(here, 'render.mjs'), path.join(here, 'raw-capture.mjs'), customBlocks];
  const key = sha(...inputs) + `|${draft}|${shot || ''}`;
  if (!force && exists(mp4) && state[mp4] === key) console.log(`  render   unchanged, ${path.basename(mp4)} is up to date`);
  else {
    // the mistakes a render would only show at its end: a page error, a font that did not load, a blank frame. A draft goes on, a final render stops
    if (!noPreflight) {
      const code = await sh(process.execPath, [path.join(here, 'preflight.mjs'), page], { cwd: here });
      step('preflight', t0); t0 = Date.now();
      if (code && !draft) { console.error('  the film is not rendered: fix the errors above, or add --no-preflight to render it as it is'); return 2; }
    }
    const a = [path.join(here, 'render.mjs'), page, mp4];
    if (heard) a.push('--voice', path.join(out, 'voice.wav'));
    if (musicWav) a.push('--music', musicWav);
    if (sfxWav) a.push('--sfx', sfxWav);
    if (!(spec.music && spec.music.raw)) a.push('--loudnorm'); if (draft) a.push('--draft'); if (shot) a.push('--shot', shot);
    const code = await sh(process.execPath, a, { cwd: here });
    if (code) { console.error('render failed'); return 2; }
    state[mp4] = key; fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
    step('render', t0);
  }

  // ---- the beat, measured on the finished video: its sound is tracked again and its picture searched for the cuts
  let qaCode = 0, offBeat = 0;
  if (T.grid && !shot && !noQa) {
    t0 = Date.now();
    const m = await sync.measureSync(mp4, { spec, T, audio: heard ? musicWav : null });
    if (!m) console.log('  measured the beat could not be tracked in the finished video');
    else {
      const free = c => voice && spec.shots.find(s => s.id === c.shot).phrases, tol = 2 * m.frame, on = m.cuts.filter(c => Math.abs(c.ms) <= tol), bad = m.cuts.filter(c => Math.abs(c.ms) > tol && !free(c));
      console.log(`  measured ${path.basename(mp4)}: ${on.length} of ${m.cuts.length} cuts are on a beat of its sound (within ${on.reduce((a, c) => Math.max(a, Math.abs(c.ms)), 0)} ms)`);
      for (const c of bad) console.log(`  warn  ${c.shot}: the cut is at ${c.seen.toFixed(2)} s, the nearest beat at ${c.sound.toFixed(2)} s (${c.ms} ms)`);
      fs.writeFileSync(path.join(out, 'beat-check.json'), JSON.stringify(m.cuts.map(c => ({ ...c, seen: +c.seen.toFixed(3), sound: +c.sound.toFixed(3), t: +c.t.toFixed(3) })), null, 1));
      if (bad.length > (strict ? 0 : m.cuts.length / 5)) offBeat = 1;
    }
    step('measured', t0);
  }

  // ---- review
  if (!noQa && !shot) {
    t0 = Date.now();
    const qa = path.join(here, 'qa.mjs');
    if (exists(qa)) {
      const a = [qa, page, '--video', mp4, '--spec', path.join(out, 'spec.resolved.json'), '--out', path.join(out, draft ? 'qa-draft' : 'qa')]; if (strict) a.push('--strict');
      qaCode = await sh(process.execPath, a, { cwd: here });
      step('review', t0);
    } else {
      qaCode = await sh(process.execPath, [path.join(here, 'textcheck.mjs'), page, '1'], { cwd: here });
      console.log('  review   render/qa.mjs not found: only the text-fit check ran');
    }
  }

  // ---- post files
  if (!noPost && !draft && !shot) {
    const post = path.join(here, 'post.mjs');
    if (exists(post)) { t0 = Date.now(); const code = await sh(process.execPath, [post, out], { cwd: here }); step('post', t0); if (code) return 2; }
    else console.log('  post     skipped (render/post.mjs not found)');
  }
  console.log(`  done in ${((Date.now() - t00) / 1000).toFixed(0)} s: ${mp4}${qaCode ? '   (the review has findings: ' + path.join(out, 'qa', 'report.md') + ')' : ''}`);
  if (offBeat) console.log('  the cuts miss the beat of the finished video: see beat-check.json and 41-beat-sync.md');
  return qaCode || offBeat ? 1 : 0;
}

let worst = 0;
for (const s of specs) { const c = await make(s); worst = Math.max(worst, c); }
if (specs.length > 1) console.log(`\n${specs.length} specs, worst exit code ${worst}`);
process.exit(worst);
