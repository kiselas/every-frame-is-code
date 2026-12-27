// The sheet of feelings (57-mimic.md): what any character of the kit looks like in every feeling, on one picture, before a film is made.
// Usage: node faces.mjs                                  who there is and which feelings
//        node faces.mjs sulky                            one character in all feelings
//        node faces.mjs sulky,klodik,cat [--feel joy,anger,sad]   a row for each, a column for a feeling
//        node faces.mjs sulky --mood '[[0,"anger"],[1,"joy"]]' [--n 8]   a row of moments: how one feeling becomes another
//        node faces.mjs sulky --masks                    the ready masks: "hurt, but holds on", "plots something"...
//        node faces.mjs sulky --beat double-take [--then anger]   a ready beat, moment by moment
//        node faces.mjs sulky --read                     also measures how much of the face changes at the size where the feeling has to be read (60 px of a head, 120 for a quiet one)
// Options: --out faces.jpg   --size 300 (a cell)   --face 20 (degrees, turned from the lens)   --light day   --lang en|ru (the names)   --title "..."
// Exit code: 0 fine, 1 --read found feelings that are too weak, 2 the tool failed.
import { launchBrowser, openTab, leave, finish } from './browser.mjs';
import { blockFiles } from './spec-lib.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), runtime = path.resolve(here, '../runtime'), need = createRequire(import.meta.url);
const Mimic = need('../runtime/mimic.js'), Alive = need('../runtime/alive.js'), Dolls = need('../runtime/dolls.js'), Avatar = need('../runtime/avatar.js'), Cast = need('../runtime/cast.js'), Pets = need('../runtime/pets.js');
const Beats = need('../runtime/beats.js'); need('../runtime/people.js'); need('../runtime/folk.js');
const KINDS = { dolls: Object.keys(Dolls.DOLLS), people: Object.keys(Avatar.PEOPLE), 'ready characters': Object.keys(Cast.CAST), pets: Object.keys(Pets.PETS) }, ALL = Object.values(KINDS).flat(), FEELS = Object.keys(Mimic.FEELINGS);
const SHORT = ['joy', 'laugh', 'sad', 'anger', 'fear', 'surprise', 'suspicion', 'smug'];
const args = process.argv.slice(2), stop = m => { console.error('faces: ' + m); process.exit(2); };
const opt = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args.splice(i, 2)[1]; if (v === undefined) stop(`--${n} needs a value`); return v; }, flag = n => { const i = args.indexOf('--' + n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const out = opt('out', 'faces.jpg'), size = +opt('size', 300), face = +opt('face', 20), light = opt('light', 'day'), lang = opt('lang', 'en'), title = opt('title', ''), n = +opt('n', 8), read = flag('read'), masks = flag('masks'), beat = opt('beat', null), then = opt('then', undefined);
let mood = opt('mood', null), feel = opt('feel', null);
if (!args[0]) { for (const [k, v] of Object.entries(KINDS)) console.log(`${k}: ${v.join(', ')}`); console.log(`feelings: ${Object.entries(Mimic.FEELINGS).map(([k, v]) => `${k} (${v.doc})`).join('; ')}`); console.log(`masks: ${Object.entries(Beats.MASKS).map(([k, v]) => `${k} (${v.doc})`).join('; ')}`); console.log(`beats: ${Object.entries(Beats.BEATS).map(([k, v]) => `${k} (${v.doc})`).join('; ')}`); process.exit(0); }
const who = args[0].split(','); for (const w of who) if (!ALL.includes(w)) stop(`nobody is called "${w}": ${ALL.join(', ')}`);
try { if (mood) Alive.moodOf(mood = JSON.parse(mood)); } catch (e) { stop('--mood: ' + e.message); }
const MASKS = Object.keys(Beats.MASKS), B = beat && Beats.BEATS[beat]; if (beat && !B) stop(`no beat "${beat}": ${Object.keys(Beats.BEATS).join(', ')}`); if (B) mood = [[0, 'calm'], [.3, beat, 1, { on: 'cup', then }]];
feel = feel ? feel.split(',') : masks ? MASKS : who.length > 1 ? SHORT : FEELS; for (const f of feel) if (![...FEELS, ...MASKS].includes(f)) stop(`no feeling "${f}": ${[...FEELS, ...MASKS].join(', ')}`); const nameOf = f => Beats.MASKS[f] ? Beats.MASKS[f].is[0] : f;

// a feeling is shown at its peak: a surprise is over in a second
const last = mood && mood.length ? mood[mood.length - 1] : null, end = last ? last[0] + (B ? B.dur + .2 : 1.4) : 0, WORD = f => lang === 'ru' ? (Mimic.FEELINGS[f] || Beats.MASKS[f]).ru || f : f;
const cells = who.flatMap(as => mood ? Array.from({ length: n }, (_, i) => { const t = end * i / (n - 1); return { as, mood, t, word: t.toFixed(2) + ' s' }; }) : feel.map(f => ({ as, mood: [[0, 'calm'], [1, f]], t: 1 + Alive.TIMING[nameOf(f)].on * 1.25 + (Beats.MASKS[f] ? .7 : .16), word: WORD(f), feel: f })));
const cols = mood ? n : who.length > 1 ? feel.length : Math.min(6, feel.length), rows = Math.ceil(cells.length / cols);

const play = blockFiles().find(b => b.blocks.includes('play')), models = [...new Set(who.filter(w => Avatar.PEOPLE[w]).map(w => Avatar.PEOPLE[w].model))].map(m => `avatars/${m}.js`);
const browser = await launchBrowser(['--force-color-profile=srgb']); let code = 0;
try {
  const page = await openTab(browser), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setContent('<!doctype html><body></body>');
  for (const f of new Set(['film.js', 'blocks.js', ...play.needs, play.file, ...models])) await page.addScriptTag({ path: path.join(runtime, f) });
  const made = await page.evaluate(async ({ cells, cols, rows, size, face, light, title, beat, names }) => {
    if (self.Avatar) await Avatar.ready(); const T = { bg: '#eee9df', ink: '#22201c', muted: '#7a746a', accent: '#c8502e', card: '#f7f3ea', ok: '#2c7a55', texture: 'none' }, bar = Math.round(size * .13), head = title ? Math.round(size * .22) : 0, side = names ? Math.round(size * .13) : 0;
    const sheet = document.createElement('canvas'); sheet.width = side + cols * size; sheet.height = head + rows * (size + bar); const g = sheet.getContext('2d'); g.fillStyle = T.bg; g.fillRect(0, 0, sheet.width, sheet.height); g.textAlign = 'center'; g.textBaseline = 'middle';
    const film = Film.create({ W: size, H: size, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), themes: { day: T }, shots: [{ id: 'a', beats: 40 }] }), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
    const shot = (q, fill = .7) => { film.boxes.length = 0; x.clearRect(0, 0, size, size); Blocks.draw(x, film.state(film.shots[0], q.t, T), film, { block: 'play', set: 'door', light, finish: 'clay', glow: .2, who: [{ as: q.as, id: 'x', face, blink: 0, mood: q.mood, see: [[0, 'camera', { hold: true }]] }], ...(beat ? { props: [{ is: 'cup', id: 'cup', x: 2.6, y: 1.2, z: 3, show: 0 }] } : {}), cam: { to: 'x', fill } }); };
    cells.forEach((q, i) => { shot(q); const X = side + i % cols * size, Y = head + Math.floor(i / cols) * (size + bar); g.drawImage(c, X, Y); g.fillStyle = T.ink; g.font = `600 ${Math.round(bar * .56)}px "Segoe UI", system-ui, sans-serif`; g.fillText(q.word, X + size / 2, Y + size + bar * .48); });
    if (names) names.forEach((t, i) => { g.save(); g.translate(side / 2, head + i * (size + bar) + size / 2); g.rotate(-Math.PI / 2); g.fillStyle = T.muted; g.font = `600 ${Math.round(bar * .56)}px "Segoe UI", system-ui, sans-serif`; g.fillText(t, 0, 0); g.restore(); }); if (title) { g.fillStyle = T.ink; g.textAlign = 'left'; g.font = `700 ${Math.round(head * .5)}px "Segoe UI", system-ui, sans-serif`; g.fillText(title, side + size * .06, head * .5); }
    return { url: sheet.toDataURL('image/jpeg', .9) };
  }, { cells, cols, rows, size, face, light, title, beat, names: who.length > 1 ? who : null });
  if (errors.length) throw new Error(errors[0]);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(made.url.split(',')[1], 'base64')); console.log(`${out}: ${who.join(', ')}, ${mood ? n + ' moments' : feel.length + ' feelings'}`);
  if (read) for (const as of who) {
    // the face alone, without what the head does, at the size where the feeling has to be read: which part of the head is clearly different from another face
    const m = await page.evaluate(async ({ as, feels }) => {
      const T = { bg: '#eee9df', ink: '#22201c', muted: '#7a746a', accent: '#c8502e', card: '#f7f3ea', ok: '#2c7a55', texture: 'none' }, S = 480, film = Film.create({ W: S, H: S, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), themes: { day: T }, shots: [{ id: 'a', beats: 40 }] }), big = document.createElement('canvas'), small = document.createElement('canvas'); big.width = big.height = S; const x = big.getContext('2d'), y = small.getContext('2d', { willReadFrequently: true });
      const lab = d => { const o = new Float32Array(d.length / 4 * 3), f = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116, l = v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { const [r, g, b] = [l(d[i]), l(d[i + 1]), l(d[i + 2])], X = f((.4124 * r + .3576 * g + .1805 * b) / .9505), Y = f(.2126 * r + .7152 * g + .0722 * b), Z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); o[j] = 116 * Y - 16; o[j + 1] = 500 * (X - Y); o[j + 2] = 200 * (Y - Z); } return o; };
      const sizes = [Beats.SEEN.loud, Beats.SEEN.quiet], pics = feels.map(n => { film.boxes.length = 0; Blocks.draw(x, film.state(film.shots[0], 1.3, T), film, { block: 'play', set: 'door', light: 'day', finish: 'clay', glow: .2, who: [{ as, id: 'x', face: 20, blink: 0, breath: 0, feel: n }], cam: { to: 'x', fill: .8 } }); return sizes.map(px => { const k = Math.round(px / .8); small.width = small.height = k; y.imageSmoothingQuality = 'high'; y.drawImage(big, 0, 0, k, k); return lab(y.getImageData(0, 0, k, k).data); }); });
      const far = (a, b, s) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) > 14) n++; return n / (sizes[s] ** 2 * .8) * 100; };
      return feels.map((n, i) => { const s = Beats.needs(n) > sizes[0] ? 1 : 0, all = feels.map((o, j) => [far(pics[i][s], pics[j][s], s), o]).filter((_, j) => j !== i).sort((a, b) => a[0] - b[0]); return { n, px: sizes[s], seen: far(pics[i][s], pics[0][s], s), near: all[0][1], apart: all[0][0] }; });
    }, { as, feels: ['calm', ...feel.filter(f => f !== 'calm' && FEELS.includes(f))] }), WEAK = .8;
    console.log(`\n${as}: how much of the head changes, in per cent, at the size where it has to be read`); for (const r of m.slice(1)) { const weak = r.n !== 'stare' && Math.min(r.seen, r.apart) < WEAK; if (weak) code = 1; console.log(`  ${r.n.padEnd(10)} at ${String(r.px).padEnd(4)} px: ${r.seen.toFixed(1).padStart(5)} from calm, ${r.apart.toFixed(1).padStart(5)} from ${r.near}${weak ? '   WEAK' : ''}`); }
  }
} catch (e) { console.error('faces: ' + e.message.split('\n')[0]); code = 2; } finally { await leave([browser]); }
finish(code);
