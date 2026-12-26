// The sketch block: a joke played by two block puppets in one scene, with the lines in speech bubbles (43-sketch.md).
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, klodik.js, puppets.js, acting.js, speech.js, light.js, finish.js, sets.js, cast.js, figure.js, pets.js
//
// The spec names the cast, the set and the lines. The block decides the rest: who stands where, who looks at whom, how long a line stays,
// the stillness before the punchline, the framing, the place and the size of a bubble. A pure function of the shot's local time.
// The file loads in plain Node: plan(), stage(), wrap(), poseAt() and review() need no DOM. Three.js is touched only inside draw().
//
//   Sketch.plan(p, dur)              the lines with their times: [{ who, text, at, end, need, up, punch, ... }]
//   Sketch.stage(frame)              the staging in pixels: where the heads are, where a bubble may be
//   Sketch.poseAt(plan, cast, k, t)  the puppet controls of actor k (0 left, 1 right) at t
//   Sketch.review(shots, durs)       what the linter says about the sketch shots of a spec
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./puppets.js'), require('./acting.js'), require('./speech.js'), require('./light.js'), require('./finish.js'), require('./sets.js'), require('./cast.js'), require('./pets.js'));
  else root.Sketch = factory(root.Blocks, root.Puppets, root.Acting, root.SpeechTrack, root.Light, root.Finish, root.Sets, root.Cast, root.Pets);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Puppets, Acting, Speech, Light, Finish, Sets, Cast, Pets) {
'use strict';
const { SETS, PROPS, WEATHER, paletteOf } = Sets;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const inside = (t, a, b, fade = .22) => smooth((t - a) / fade) * smooth((b - t) / fade);      // 0..1..0 with soft edges

// ---------------------------------------------------------------- the numbers of the staging
const FIRST = .35;          // the first line of a shot appears after this many seconds
const GAP = .15;            // no bubble between two lines
const BEAT = .8;            // the stillness before a punchline: no bubble, nobody moves
const PLACE = 1.9;          // the actors stand at -PLACE and +PLACE (scene units)
const TALL = 4.75;          // the tallest design, from the counter to the top of the hair
const EYE = 3.4, FAR = 15;  // the camera: height and distance
const WIDE = .66;           // frame: 'wide' shows this much smaller actors, and the place around them
const words = text => String(text ?? '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
/** Seconds a line has to stay: half a second to find the bubble, then three words per second (chapter 34). */
const need = text => Math.max(1.5, .5 + words(text).length / 3);

// ---------------------------------------------------------------- the reactions an author can name
// cue: a gesture of runtime/acting.js and its strength. hold: controls kept for as long as the line is up. gaze: where the actor looks meanwhile.
// still: how much of the idle breathing stops.
const ACTS = {
  talk: { cue: 'explain', k: .85 }, ask: { cue: 'ask' }, insist: { cue: 'insist' }, nod: { cue: 'agree' }, no: { cue: 'disagree' },
  shrug: { cue: 'shrug' }, think: { cue: 'think' }, doubt: { cue: 'doubt' }, listen: { cue: 'listen' }, offer: { cue: 'offer' },
  plead: { cue: 'request' }, proud: { cue: 'proud' }, laugh: { cue: 'laugh' }, sigh: { cue: 'relieved' }, sad: { cue: 'sad' },
  angry: { cue: 'angry' }, shock: { cue: 'surprised' }, panic: { cue: 'panic' }, cheer: { cue: 'celebrate' },
  'lean-in': { cue: 'curious', hold: { lean: .5, raise: .2 } },
  freeze: { still: 1, hold: { raise: .55 } },
  deadpan: { still: .8, hold: { raise: -.12, smile: 0 } },
  viewer: { still: .8, gaze: 'viewer', hold: { raise: .25 } },
  facepalm: { still: .6, gaze: 'down', hold: { pitch: .43, blink: 1, brow: .3, raise: -.4, lift: -.1, near: 1, nearIn: 1, nearReach: .75 } },
};
const actOf = name => ACTS[name] || (Acting.names.includes(name) ? { cue: name } : null);
/** What the actors do when the author does not say: from the punctuation, from being the punchline, and from who they are (the manner of cast.js). */
function inferActs(line, says = {}, hears = {}, own = false) {
  const kind = line.punch ? 'punch' : /\?\s*$/.test(line.text) ? 'ask' : /!\s*$/.test(line.text) ? 'insist' : words(line.text).length <= 2 ? 'short' : 'talk';
  const act = { punch: 'deadpan', ask: 'ask', insist: 'insist', short: 'nod', talk: 'talk' }[kind], react = { punch: 'freeze', ask: 'think', insist: 'doubt' }[kind] || 'listen';
  return [(own && says.sign) || says[kind] || act, (kind === 'punch' ? hears.punched : hears.react) || react];
}

// ---------------------------------------------------------------- the cast
/** The name of a ready character (cast.js) in a design: "janitor" or { "preset": "janitor", ... }; null for a design of puppets.js. */
const readyOf = v => { const name = typeof v === 'string' ? v : v && v.preset; return typeof name === 'string' && Object.hasOwn(Cast.CAST, name) ? name : null; };
/** { id: "janitor" | "kai" | { "preset": "kai", ...fields of Puppets.profile } }, the first id stands on the left. -> [{ id, profile, ready?, manner, holds }] */
function castOf(cast, [least, most] = [2, 2]) {
  const entries = cast && typeof cast === 'object' && !Array.isArray(cast) ? Object.entries(cast) : [];
  if (most > 2 && (entries.length < least || entries.length > most)) throw new Error(`scene: "cast" names ${least} to ${most} characters: { "ann": "cashier", "bob": "guard" }`);
  if (most === 2 && entries.length !== 2) throw new Error('sketch: "cast" names exactly two characters, the left one first: { "ann": "lika", "bob": "uno" }');
  return entries.map(([id, v]) => {
    if (Pets && Pets.isPet(v)) { if (most === 2) throw new Error(`sketch: "${id}" has four legs, and a sketch shows two people behind a counter: take a scene, --look scene (49-pets.md)`); const profile = Pets.profile(v); return { id, profile, pet: profile.name, holds: null, ready: null, manner: { ...Pets.MANNER[profile.like], ...((v && v.manner) || {}) } }; }
    const ready = readyOf(v), base = ready ? Cast.CAST[ready].profile : null, more = { ready, manner: ready ? Cast.CAST[ready].manner : {} };
    if (typeof v === 'string') return { id, profile: Puppets.profile(base || v), holds: ready ? Cast.CAST[ready].holds : null, ...more };
    const { preset, holds, ...own } = v || {};
    if (holds && holds !== 'nothing' && !Cast.HOLDS[holds]) throw new Error(`sketch: nobody can hold "${holds}" (${Object.keys(Cast.HOLDS).join(', ')}, nothing)`);
    return { id, profile: Puppets.profile(preset ? { ...(base || Puppets.profile(preset)), ...own } : own), holds: holds === 'nothing' ? null : holds || (ready ? Cast.CAST[ready].holds : null), ...more };
  });
}
const headTopOf = p => p.type === 'klodik' ? 1.9 + (p.wear.some(w => ['santa', 'chef', 'priest', 'party', 'crown', 'beanie', 'cowboy'].includes(w)) ? 1.3 : .5) : p.type === 'bot' ? 2.38 + ({ antenna: 1.95, beret: 1.9, visor: 1.4, beanie: 1.95 }[p.accessory] || 1.05) : 2.85 + Math.max({ sweep: 1.9, quiff: 1.65, puffs: 1.75, crop: 1.35, bun: 1.86, bald: 1.25 }[p.haircut] || 1.6, { cap: 1.8, snapback: 1.85, ushanka: 1.85, helmet: 1.85 }[p.accessory] || 0);

// ---------------------------------------------------------------- the lines on the clock
// a mouth track made from the letters of a line, in the format of runtime/speech.js: a recorded voice replaces it with its own track
const VOWEL = { a: 'D', e: 'C', i: 'C', y: 'C', o: 'E', u: 'F', а: 'D', я: 'D', э: 'C', е: 'C', и: 'C', ы: 'C', о: 'E', ё: 'E', у: 'F', ю: 'F' };
function mouthTrack(text, max) {
  const cues = []; let t = .06;
  for (const w of String(text).split(/\s+/)) {
    const letters = [...w.toLowerCase().normalize('NFD').replace(/[\u0300-\u0305\u0307\u0309-\u036f]/g, '').normalize('NFC')].filter(c => /[\p{L}\p{N}]/u.test(c));
    if (!letters.length) continue;
    const found = letters.filter((c, i) => VOWEL[c] && !(i === letters.length - 1 && c === 'e' && letters.length > 3)).slice(0, 5), syllables = found.length ? found : letters.slice(0, 1);
    for (const c of syllables) { cues.push({ start: t, end: t + .05, value: 'B' }, { start: t + .05, end: t + .17, value: VOWEL[c] || 'C' }); t += .17; }
    t += /[.!?…,;:]$/.test(w) ? .2 : .05;
  }
  const k = t > max ? max / t : 1;
  return { duration: t * k, cues: cues.map(c => ({ ...c, start: c.start * k, end: c.end * k, open: { B: .18, C: .57, D: .9, E: .45, F: .29 }[c.value] })) };
}

/** Every line with its times. A line without "at" follows the one before it, when that one has been read. */
function plan(p, dur) {
  const src = (p.lines || []).map((l, i) => ({ ...l, i, text: String(l.text ?? ''), punch: !!l.punch, need: need(l.text) }));
  src.forEach((l, i) => {
    const prev = src[i - 1];
    if (typeof l.at !== 'number') l.at = (prev ? prev.at + prev.need + GAP : FIRST) + (l.punch ? BEAT - (prev ? GAP : FIRST) : 0);
  });
  src.forEach((l, i) => {
    const next = src[i + 1];
    l.end = next ? next.at - (next.punch ? BEAT : GAP) : dur;
    l.up = l.end - l.at;
    const who = p.cast && p.cast[l.who], other = p.cast && Object.entries(p.cast).find(([id]) => id !== l.who), ready = readyOf(who), hears = readyOf(other && other[1]);
    const [act, react] = inferActs(l, ready ? Cast.CAST[ready].manner : {}, hears ? Cast.CAST[hears].manner : {}, !!ready && Cast.isOwn(ready, l.text));
    l.act = l.act || act; l.react = l.react || react;
    l.mouth = mouthTrack(l.text, Math.max(.3, Math.min(l.up, l.need) * .9));
  });
  return src;
}
const lineAt = (lines, t) => lines.find(l => t >= l.at && t < l.end) || null;

// ---------------------------------------------------------------- acting
const REST = { yaw: .42, look: .55 };
/** The controls of runtime/puppets.js for actor k (0 on the left, 1 on the right) at the local time t. */
function poseAt(lines, cast, k, t) {
  const side = k ? -1 : 1, id = cast[k].id, near = k ? 'left' : 'right';                     // near: the hand on the partner's side
  // the stillness before a punchline
  let still = 0;
  for (const l of lines) if (l.punch) still = Math.max(still, inside(t, l.at - BEAT, l.at + .1, .15));
  const M = cast[k].manner || {}, tempo = M.tempo || 1, sway = M.sway ?? 1;                    // who they are: how they stand, look around and breathe
  let pose = { yaw: side * REST.yaw, look: side * REST.look, smile: M.smile ?? .12, brow: M.brow || 0, raise: M.raise || 0, tilt: M.tilt || 0, pitch: M.pitch || 0, lean: side * (M.lean || 0) }, viewer = 0, down = 0, mouth = null;
  const cues = [];
  for (const l of lines) {
    const speaks = l.who === id, a = actOf(speaks ? l.act : l.react);
    if (!a) continue;
    const from = l.at + (speaks ? -.06 : .18), last = l === lines[lines.length - 1], w = inside(t, from, last ? Infinity : l.end + .1);
    if (w > 0) {
      still = Math.max(still, w * (a.still || 0));
      if (a.gaze === 'viewer') viewer = Math.max(viewer, w);
      if (a.gaze === 'down') down = Math.max(down, w);
      for (const [c, v] of Object.entries(a.hold || {})) {
        const mirrored = c === 'lean' || c === 'roll' ? side : 1, name = c.replace('near', near);
        pose[name] = lerp(pose[name] || 0, v * mirrored, w);
      }
    }
    if (a.cue) { const d = clamp(l.need + .4, 1.3, Math.max(1.3, l.end - from)); cues.push([a.cue, (t - from) / d, { side, duration: d, intensity: (a.k ?? 1) * (speaks ? 1 : .75) }]); }
    if (speaks && t >= l.at && t < l.end) mouth = Speech.at(l.mouth, t - l.at);
  }
  pose.yaw *= 1 - viewer * .92 - down * .45; pose.look *= 1 - viewer - down * .7;
  // breathing, a slow sway and blinks; all of it stops with the scene
  const live = 1 - still, ph = k * 1.9 + .6;
  pose.breath = (pose.breath || 0) + live * .5 * Math.sin(t * 2.4 * tempo + ph);
  pose.lift = (pose.lift || 0) + live * .035 * Math.sin(t * 2.4 * tempo + ph - .4);
  pose.roll = (pose.roll || 0) + live * .03 * sway * Math.sin(t * 1.3 * tempo + ph);
  pose.yaw += live * .035 * sway * Math.sin(t * .9 * tempo + ph);
  if (M.scan) { const w = live * (mouth ? .3 : 1), q = Math.sin(t * .8 * tempo + ph); pose.yaw += w * M.scan * q; pose.look = clamp(pose.look + w * M.scan * 2 * q, -1, 1); }
  if (M.nod) pose.pitch = (pose.pitch || 0) + live * M.nod * Math.sin(t * 3.1 + ph);
  const every = k ? 3.3 : 2.7, c = (t + k * 1.3 + .9) % every;
  pose.blink = Math.max(pose.blink || 0, still > .5 ? 0 : clamp(Puppets.blink(c, [every / 2])));
  for (const [cue, u, o] of cues) pose = Acting.apply(pose, cue, u, o);
  if (side * (pose.lean || 0) > .35) pose.lean = side * .35;                                 // two big heads stand close: nobody leans into the other
  if (mouth) { pose.mouth = mouth; pose.lift += .035 * mouth.open; }
  return pose;
}

// ---------------------------------------------------------------- staging, in pixels
/** Whom the camera favours: 'two', or the id of an actor. By default the only speaker of the shot. */
function focusOf(p, cast, says = false) {
  if (p.frame && p.frame !== 'auto') return p.frame;
  if (says && SETS[p.set] && SETS[p.set].whole) return 'wide';                               // the statement needs the room over the place
  const who = new Set((p.lines || []).map(l => l.who));
  return who.size === 1 && cast.some(c => who.has(c.id)) ? [...who][0] : 'two';
}
/**
 * frame: { W, H, rect, zone, full, cast, focus, lines, t, dur }. rect: what the scene fills; zone: where text may be.
 * -> { scale, cx, px, py, tops: [y, y], heads: [{ x0, y0, x1, y1 }], room: { x, y, w, h } }. The tops of the heads stay where they are in every
 * framing: the camera grows the actors downwards, so the room for the bubbles is the same in every shot.
 */
function stage({ W, H, rect, zone, full, cast, focus = 'two', lines = [], t = 0, dur = 1 }) {
  const floor = rect.y + rect.h * (full ? .77 : .88), wide = focus === 'wide' ? WIDE : 1, high = full ? H * (H > W ? .39 : .43) : rect.y + rect.h * .4;
  const kk = Math.min(rect.w / 7.4, (floor - high) / TALL), k0 = kk * wide, top = high + TALL * (kk - k0) * .88;      // in the wide frame the actors stand lower: the place is over them
  // the camera: on the one it favours, on the one who says the punchline (it comes closer in the silence), and back on both when the other answers
  let who = cast.findIndex(c => c.id === focus), near = who < 0 ? 0 : 1, x = who < 0 ? 0 : (who ? .8 : -.8);
  for (const l of lines) {
    const i = cast.findIndex(c => c.id === l.who);
    if (l.punch) { const w = smooth((t - l.at + BEAT) / BEAT); near = lerp(near, 1.4, w); x = lerp(x, i ? .8 : -.8, w); who = i; }
    else if (who >= 0 && i !== who) { const w = smooth((t - l.at + .3) / .45); near = lerp(near, 0, w); x = lerp(x, 0, w); }
  }
  const zoom = (1 + .2 * near) * (1 + .03 * clamp(t / dur));                                 // a held shot still moves
  const scale = k0 * zoom, cx = x, mid = rect.x + rect.w / 2, base = top + TALL * scale;
  const px = (x, z = 0) => mid + (x - cx) * scale * FAR / (FAR - z);
  const py = (y, z = 0) => base - EYE * scale - (y - EYE) * scale * FAR / (FAR - z);
  const heads = cast.map((c, n) => {
    const x = n ? PLACE : -PLACE, h = c.profile.type === 'bot' ? 1.75 : 1.65;
    return { x0: px(x - h, 1), y0: py(headTopOf(c.profile) + .12, .6), x1: px(x + h, 1), y1: py(1.35, 1) };
  });
  // the room ends over the taller head as it is in the widest framing: it is the same for the whole shot, so a bubble never changes under the reader
  const low = top + (TALL - Math.max(...cast.map(c => headTopOf(c.profile)))) * k0 - .34 * k0, tops = heads.map(h => h.y0);
  return { scale, cx, px, py, base, mid, heads, tops, room: { x: zone.x, y: zone.y, w: zone.w, h: Math.max(0, low - zone.y) } };
}

/** The best way to break words into n lines: even lines, a break after a sentence or a comma, never after a lonely "I" or "a". */
function breakWell(all, n, maxW, width) {
  let best = null, cost = Infinity; const W = all.map((_, i) => []), w = (i, j) => W[i][j] ?? (W[i][j] = width(all.slice(i, j).join(' ')));
  (function go(i, left, cuts, widest, extra) {
    if (left === 1) { const c = Math.max(widest, w(i, all.length)) * (1 + extra); if (w(i, all.length) <= maxW && c < cost) { cost = c; best = [...cuts, all.length]; } return; }
    for (let j = i + 1; j <= all.length - left + 1; j++) { if (w(i, j) > maxW) break; const e = all[j - 1]; go(j, left - 1, [...cuts, j], Math.max(widest, w(i, j)), extra + (/[.!?…]$/.test(e) ? -.25 : /[,;:]$/.test(e) ? -.12 : e.length < 3 ? .2 : 0)); }
  })(0, n, [], 0, 0);
  return best && best.map((e, k) => all.slice(k ? best[k - 1] : 0, e).join(' '));
}
/** The largest size at which a text fits: at most 3 lines (4 when it is small), the lines balanced. measure(text, size) -> width. */
function wrap(text, measure, maxW, maxH, { max = 78, min = 40, lead = 1.16 } = {}) {
  const all = String(text).trim().split(/\s+/);
  const greedy = (size, w) => { const out = []; for (const x of all) { const last = out[out.length - 1]; if (last !== undefined && measure(last + ' ' + x, size) <= w) out[out.length - 1] = last + ' ' + x; else out.push(x); } return out; };
  const widest = (ls, size) => Math.max(...ls.map(l => measure(l, size)));
  for (let size = max; ; size -= 2) {
    let lines = greedy(size, maxW);
    const fits = widest(lines, size) <= maxW && lines.length * size * lead <= maxH && lines.length <= (size > 54 ? 3 : 4);
    if (!fits && size > min) continue;
lines = breakWell(all, lines.length, maxW, l => measure(l, size)) || lines;
    return { size, lines, width: widest(lines, size), height: lines.length * size * lead, lead, fits };
  }
}
/** The bubble of a line: a box over the speaker, inside the room, with its tail on the speaker's head. */
function bubble(st, k, w, h, pad, u = 1) {
  const R = st.room, bw = w + pad * 2, bh = h + pad * 1.5, head = st.px(k ? PLACE : -PLACE, .6);
  const x = clamp(head - bw * (k ? .62 : .38), R.x, Math.max(R.x, R.x + R.w - bw)), y = Math.max(R.y, R.y + R.h - bh);
  const root_ = clamp(head, x + 58 * u, x + bw - 58 * u);
  return { x, y, w: bw, h: bh, tail: { x: root_, y: y + bh, tipX: clamp(head, root_ - 50 * u, root_ + 50 * u), tipY: st.tops[k] - 6 * u } };
}


// ---------------------------------------------------------------- Three.js: one renderer for the page, one scene per cast, set and theme
let renderer = null; const scenes = new Map();
/** The renderer of the page, at this size. */
function rendererOf(T3, W, H) {
  if (!renderer) { renderer = new T3.WebGLRenderer({ antialias: false /* light.js smooths the edges in a target of its own */, alpha: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap; renderer.setClearColor(0, 0); }
  if (renderer.domElement.width !== W || renderer.domElement.height !== H) renderer.setSize(W, H, false);
  return renderer;
}
/** An empty scene and everything a place is built with: the tools of sets.js. skip: what the finishing pass does not see. */
function workshop(T3, p, T, font) {
  const scene = new T3.Scene(), finish = Finish.create(T3, p.finish), kit = Puppets.kit(T3, finish), c = paletteOf(T), shine = 1 + .9 * Light.MOODS[p.light].lamp, skip = [];
  // what shines in a set shines harder the darker the room is: above 1.45 the finishing pass lets it glow (light.js)
  const box = (...a) => { const m = kit.box(...a); if (a[8]) { m.material = m.material.clone(); m.material.color.multiplyScalar(shine); } return m; };
  const shapes = new Map(), stuff = new Map(), shape = (k, make) => { if (!shapes.has(k)) shapes.set(k, make()); return shapes.get(k); };
  const solid = (parent, geometry, color, x, y, z, unlit) => { const k = color + unlit; if (!stuff.has(k)) { const m = finish.material(color, unlit); if (unlit) m.color.multiplyScalar(shine); stuff.set(k, m); } const m = new T3.Mesh(geometry, stuff.get(k)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !unlit; parent.add(m); return m; };
  const tools = { ...kit, box, scene, c, n: Sets.natural(T, c.dark), w: Sets.wallOf(T, c.dark),
    cyl: (g, color, x, y, z, r, h, unlit = false, sides = 14) => solid(g, shape(`c${r}|${h}|${sides}`, () => new T3.CylinderGeometry(r, r, h, sides)), color, x, y, z, unlit),
    ball: (g, color, x, y, z, r, unlit = false) => solid(g, shape('b' + r, () => new T3.IcosahedronGeometry(r, 3)), color, x, y, z, unlit),
    // glass, rays of light: no shadow, and the finishing pass does not see them
    clear: (g, color, x, y, z, w, h, d, opacity) => { const m = new T3.Mesh(shape('q', () => new T3.BoxGeometry()), new T3.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.position.set(x, y, z); m.scale.set(w, h, d); g.add(m); skip.push(m); return m; },
    // a lit sign with a word on it: `sign` of the picture, or the set's own
    sign(g, text, x, y, z, w, h, { color = T.accent, fixed = false } = {}) {
      const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round(1024 * h / w) }), q = cv.getContext('2d'), word = String(fixed ? text : p.sign || text), m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: '#ffffff', map: null }));
      let size = cv.height * .78; const set = () => { q.font = `700 ${size}px ${font || 'sans-serif'}`; }; set(); size *= Math.min(1, cv.width * .88 / q.measureText(word).width); set();
      q.fillStyle = color; q.fillRect(0, 0, cv.width, cv.height); q.fillStyle = Light.contrast('#ffffff', color) >= Light.contrast('#20242c', color) ? '#ffffff' : '#20242c'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(word, cv.width / 2, cv.height * .54);
      const map = new T3.CanvasTexture(cv); map.colorSpace = T3.SRGBColorSpace; map.anisotropy = 4; m.material.map = map; m.position.set(x, y, z); g.add(m); return Object.assign(m, { lit(on) { m.material.color.setScalar(lerp(.5, 1 + .28 * Light.MOODS[p.light].lamp, on)); } });
    } };
  return { scene, finish, kit, tools, c, skip };
}
function sceneOf(T3, cast, p, T, font) {
  const key = JSON.stringify([cast.map(c => [c.profile, c.holds]), p.set, p.prop || '', p.light, p.finish, p.weather, p.sign || '', T.bg, T.ink, T.muted, T.accent, T.card, T.ok]);
  if (scenes.has(key)) return scenes.get(key);
  const { scene, finish, kit, tools, c, skip } = workshop(T3, p, T, font), set = SETS[p.set];
  const lamps = (set.lamps || []).map(l => ({ ...l, color: c.glow })), rig = Light.rig(T3, scene, { mood: p.light, theme: T, lamps, studio: finish.studio, wall: set.wall, span: set.span });
  if (finish.studio) scene.environment = Light.studio(T3, renderer, p.light);
  if (set.front) set.front(tools); else Sets.counter(tools, c.wood, c.line, c.deep, c.line);      // the counter hides what a puppet has not: legs
  const move = set.build(tools), sky = Sets.weather(T3, scene, p.weather); if (sky) skip.push(sky.mesh);
  if (p.prop) PROPS[p.prop](tools, kit.group(scene, 0, 0, 1.55));
  const actors = cast.map((a, i) => kit.actor(scene, a.profile, i ? PLACE : -PLACE));
  cast.forEach((a, i) => { if (a.holds) Cast.HOLDS[a.holds](tools, actors[i].root.getObjectByName(i ? 'rightHand' : 'leftHand'), i ? 1 : -1); });      // the outer hand: the other one talks to the partner
  Object.assign(rig, { skip, round: finish.round, soft: set.far || 0, mirror: (([near, far, from]) => [near, Math.max(near, far), from])([Math.max(p.weather === 'rain' ? .8 : 0, finish.mirror), ...(set.water || [0, 0])]) });
  const made = { scene, move, sky, actors, rig, camera: new T3.PerspectiveCamera() };
  made.camera.matrixAutoUpdate = true; scenes.set(key, made);
  return made;
}
function render3d(W, H, cast, p, T, st, lines, t, g, font) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('sketch: Three.js is not loaded (build the page with render/make.mjs)');
  rendererOf(T3, W, H);
  const S = sceneOf(T3, cast, p, T, font), q = FAR * st.scale, cam = S.camera;
  S.actors.forEach((a, k) => a(poseAt(lines, cast, k, t)));
  const on = onAt(p, lines, t), aim = aimAt(p, lines, cast, t);
  S.move(on, g); if (S.sky) S.sky.move(g); S.rig.set({ on, focus: aim.focus, x: aim.x });
  // a camera that looks straight ahead with a shifted lens: the pixels are those of stage()
  cam.position.set(st.cx, EYE, FAR); cam.updateMatrixWorld();
  const y = st.py(EYE), n = 1;
  cam.projectionMatrix.makePerspective(-st.mid / q * n, (W - st.mid) / q * n, y / q * n, (y - H) / q * n, n, 90);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  return Light.render(T3, renderer, S.scene, cam, S.rig, { x: st.px(aim.x), y: st.py(3.2), r: 4.6 * st.scale });
}
/** Whom the light favours: { x, focus }. It closes in on the punchline; on a stage it follows the speaker all the time. */
function aimAt(p, lines, cast, t) {
  const base = p.light === 'stage' ? .62 : 0; let x = 0, focus = base;
  for (const l of lines) {
    const k = smooth((t - l.at) / .45), to = cast.findIndex(c => c.id === l.who) ? PLACE : -PLACE;
    if (l.punch) { x = lerp(x, to, k); focus = lerp(focus, 1, k); } else { x = lerp(x, base ? to : 0, k); focus = lerp(focus, base, k); }
  }
  return { x, focus };
}
/** The moving part of the set, 0..1: "on" of the picture, then the cues of the lines. */
function onAt(p, lines, t) {
  let v = p.on ? 1 : 0;
  for (const l of lines) if (l.cue) v = lerp(v, l.cue === 'on' ? 1 : 0, smooth((t - l.at - .1) / .5));
  return v;
}

// ---------------------------------------------------------------- the bubble
function drawBubble(ctx, f, T, l, k, st, t) {
  const u = f.u || 1, o = { face: 'display', wt: 700, track: 0 }, pad = 38 * u, room = st.room;
  const W = wrap(l.text, (s, size) => Blocks.measure(ctx, f, s, { ...o, size }), Math.min(room.w * .82, room.w - 2 * pad), (room.h - pad * 1.5) / u, { max: (room.h > 380 * u ? 96 : 78) + (l.punch ? 16 : 0) });
  if (!W.fits && !l.warned) { l.warned = true; console.warn(`sketch: the line "${l.text}" does not fit its bubble at ${W.size} px: shorten it`); }
  const b = bubble(st, k, W.width, W.height * u, pad, u), a = smooth((t - l.at) / .1) * (l.last ? 1 : smooth((l.end - t) / .08)), grow = lerp(.72, 1, 1 - (1 - clamp((t - l.at) / .2)) ** 3);
  if (a <= 0) return;
  const fill = l.punch ? T.ink : T.card, text = l.punch ? T.bg : T.ink, r = 34 * u, q = b.tail;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.translate(q.tipX, q.tipY); ctx.scale(grow, grow); ctx.translate(-q.tipX, -q.tipY);
  ctx.beginPath();
  ctx.moveTo(b.x + r, b.y); ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r); ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r);
  ctx.lineTo(q.x + 26 * u, q.y); ctx.lineTo(q.tipX, q.tipY); ctx.lineTo(q.x - 26 * u, q.y);
  ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r); ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = T.ink; ctx.lineWidth = 6 * u; ctx.stroke();
  const lh = W.size * W.lead * u;
  W.lines.forEach((s, i) => Blocks.label(ctx, f, 'label', s, b.x + b.w / 2, b.y + pad * .75 + lh * (i + .5), { ...o, size: W.size, align: 'center', color: text }));
  ctx.restore();
}

/** The bottom of the statements of a shot, which take the top of the frame while they are up. */
function sayBottom(shot, y) {
  let low = y;
  for (const s of (shot && shot.says) || []) { if (typeof s.text !== 'string') continue; let h = 0; for (const l of s.text.split('|')) h += s.size * (/^\s*\*[^*]*\*\s*$/.test(l) ? 1.5 : 1) * 1.08; low = Math.max(low, y + h + s.size * .15 + (s.caption ? s.size * .7 : 0)); }
  return low;
}
/** The statement stands on the place, and a place is full of signs, pipes and leaves: the air behind the words goes pale. In a wide frame only the corner with the words does. */
function veil(ctx, f, T, shot) {
  if (!((shot && shot.says) || []).length) return; const low = sayBottom(shot, f.margin.y), c = Sets.mix(T.bg, T.bg, 0), wide = f.W > f.H, h = low * (wide ? 1.75 : 1.4), a = [[0, .9], [wide ? .5 : .66, .8], [1, 0]];
  ctx.save(); if (wide) ctx.scale(f.W * .5 / h, 1); const g = wide ? ctx.createRadialGradient(0, 0, 0, 0, 0, h) : ctx.createLinearGradient(0, 0, 0, h); for (const [q, v] of a) g.addColorStop(q, c + Math.round(v * 255).toString(16).padStart(2, '0'));
  ctx.fillStyle = g; ctx.fillRect(0, 0, wide ? h : f.W, h); ctx.restore();
}
/** The staging of a picture in a frame of film.js. */
function frameOf(f, p, area, shot, cast, lines, t, dur) {
  const B = f.band, full = !p.area && (!area || (area.x === B.x && area.y === B.y && area.w === B.w && area.h === B.h));
  const rect = full ? { x: 0, y: 0, w: f.W, h: f.H } : area, u = f.u || 1, top = full ? sayBottom(shot, f.margin.y) + (shot && (shot.says || []).length ? 10 * u : 0) : area.y;
  const zone = full ? { x: f.margin.x, y: top + 4 * u, w: f.W - f.margin.x * 2, h: 0 } : { x: area.x + 6 * u, y: top + 6 * u, w: area.w - 12 * u, h: 0 };
  return { ...stage({ W: f.W, H: f.H, rect, zone, full, cast, focus: focusOf(p, cast, !!(shot && (shot.says || []).length)), lines, t, dur }), rect, full };
}

Blocks.register('sketch', {
  claim: 'identity, change',
  doc: 'Two block puppets play a joke in one scene. The spec gives the cast, the set and the lines; the block stages them: speech bubbles over the speaker, the listener reacting, a still beat before the punchline, a framing per shot. Fills the whole frame unless it gets an area.',
  params: {
    cast: { type: 'object', required: true, doc: `{ id: design, id: design }: the left actor, then the right one. A design is a ready character of cast.js (${Object.keys(Cast.CAST).join(', ')}: 47-cast.md), a preset of puppets.js (nika, lika, kai, sora, beep, tiko, uno, pico) or { preset, holds?, ...fields of a profile }` },
    lines: { type: 'array', doc: 'required, except in a shot with frame wide. [{ who, text, at?: seconds, act?, react?, punch?: true, cue?: "on" | "off" }] in order. at: when the bubble appears (default: when the line before it has been read); act: what the speaker does; react: what the listener does; punch: this is the punchline; cue: the moving part of the set' },
    set: { type: 'string', default: 'plain', doc: `the place: ${Object.entries(SETS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}` },
    on: { type: 'boolean', default: false, doc: 'the state of the moving part of the set when the shot starts: the door is open, the screen or the lamps are on' },
    finish: { type: 'string', default: 'blocks', doc: `what everything is made of: ${Object.entries(Finish.FINISHES).map(([k, v]) => `${k} (${v.doc})`).join(', ')} (45-places.md)` },
    weather: { type: 'string', default: 'none', doc: `in the air: ${Object.keys(WEATHER).join(', ')}` },
    sign: { type: 'string', doc: 'the word on the sign of the place: the mall (SALE), the shutter of the post office (13:00–14:00)' },
    prop: { type: 'string', doc: `an object on the counter between the actors: ${Object.keys(PROPS).join(', ')}` },
    light: { type: 'string', default: 'day', doc: `the light of the scene: ${Object.entries(Light.MOODS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}. In every mood it closes in on the speaker of the punchline (44-light.md)` },
    frame: { type: 'string', default: 'auto', doc: "'two', 'wide' (the place around the actors: open a sketch with it), or the id of the actor the camera favours. auto: wide when a statement stands over a whole place, else the only speaker of the shot, else two" },
  },
  sample: { block: 'sketch', cast: { sora: 'sora', kai: 'kai' }, set: 'office', prop: 'plant', lines: [{ who: 'sora', text: 'I talk to my plant every day.' }, { who: 'kai', text: 'Does it help?' }, { who: 'sora', text: 'It asked for a transfer.', punch: true }] },
  draw(ctx, s, f, p, area) {
    const bad = problems(p); if (bad.length) throw new Error('sketch: ' + bad[0].message);
    const t = s.t, cast = castOf(p.cast), lines = plan(p, s.dur); if (lines.length) lines[lines.length - 1].last = true;
    const st = frameOf(f, p, area, s.shot, cast, lines, t, s.dur);
    const img = render3d(f.W, f.H, cast, p, s.T, st, lines, t, s.g ?? t, f.type && f.type.display);
    ctx.save();
    if (!st.full) { ctx.beginPath(); ctx.rect(st.rect.x, st.rect.y, st.rect.w, st.rect.h); ctx.clip(); }
    ctx.drawImage(img, 0, 0, f.W, f.H); ctx.restore(); if (st.full) veil(ctx, f, s.T, s.shot);
    const l = lineAt(lines, t); if (l) drawBubble(ctx, f, s.T, l, cast.findIndex(c => c.id === l.who), st, t);
  },
});

// ---------------------------------------------------------------- what the linter asks
const TODO = s => typeof s === 'string' && s.includes('TODO');
/** Names that do not exist: [{ message, fix }]. */
function problems(p) {
  const out = [], add = (message, fix) => out.push({ message, fix });
  let ids = null;
  try { ids = castOf(p.cast).map(c => c.id); } catch (e) { add(`the cast: ${e.message.replace(/^sketch: /, '')}`, `ready characters: ${Object.keys(Cast.CAST).join(', ')}; designs: ${Object.keys(Puppets.presets).join(', ')}; or { "preset": "kai", "outfit": "#335577" }`); }
  if (p.set !== undefined && !SETS[p.set]) add(`unknown set "${p.set}"`, `one of: ${Object.keys(SETS).join(', ')}`);
  if (p.light !== undefined && !Light.MOODS[p.light]) add(`unknown light "${p.light}"`, `one of: ${Object.keys(Light.MOODS).join(', ')}`);
  if (p.finish !== undefined && !Finish.FINISHES[p.finish]) add(`unknown finish "${p.finish}"`, `one of: ${Object.keys(Finish.FINISHES).join(', ')}`);
  if (p.weather !== undefined && !WEATHER[p.weather]) add(`unknown weather "${p.weather}"`, `one of: ${Object.keys(WEATHER).join(', ')}`);
  if (p.prop && !PROPS[p.prop]) add(`unknown prop "${p.prop}"`, `one of: ${Object.keys(PROPS).join(', ')}`);
  if (ids && p.frame && !['auto', 'two', 'wide', ...ids].includes(p.frame)) add(`unknown frame "${p.frame}"`, `two, wide, ${ids.join(' or ')}`);
  if (!Array.isArray(p.lines) || !p.lines.length) { if (p.frame !== 'wide' || (p.lines && !Array.isArray(p.lines))) add('there are no lines', 'lines: [{ "who": "ann", "text": "..." }]; only a shot with frame: "wide" may show the place and say nothing'); }
  else p.lines.forEach((l, i) => {
    if (!l || typeof l.text !== 'string' || !l.text.trim()) return add(`line ${i + 1} has no text`, 'a silent beat is the text "..."');
    if (ids && !ids.includes(l.who)) add(`line ${i + 1} is spoken by "${l.who}", who is not in the cast`, `who: ${ids.join(' or ')}`);
    for (const k of ['act', 'react']) if (l[k] !== undefined && !actOf(l[k])) add(`line ${i + 1}: unknown ${k} "${l[k]}"`, `one of: ${Object.keys(ACTS).join(', ')}, or a gesture of runtime/acting.js`);
    if (l.cue !== undefined && l.cue !== 'on' && l.cue !== 'off') add(`line ${i + 1}: "cue" is "on" or "off"`, `it moves the set: ${Object.entries(SETS).map(([k, v]) => k + ': ' + v.moves).join('; ')}`);
  });
  return out;
}
/**
 * The genre card of a sketch. shots: [{ id, pictures: [sketch pictures with the anchors resolved], says: words of the statements }];
 * durs: the length of every shot in seconds, or null when it is not known. -> [{ level: 'error' | 'warn', rule, shot?, message, fix }]
 */
function review(shots, durs = null) {
  const out = [], put = (level, rule, shot, message, fix) => out.push({ level, rule, shot, message, fix });
  const all = [], speakers = new Set(); let same = null, read = 0;
  shots.forEach((s, i) => {
    read += s.says || 0;
    for (const p of s.pictures) {
      const bad = problems(p);
      bad.forEach(b => put('error', 'sketch', s.id, b.message, b.fix));
      if (bad.length) continue;
      const lines = plan(p, durs ? durs[i] : 1e3), stageKey = JSON.stringify([p.cast, p.set || 'plain']);
      if (same === null) same = stageKey; else if (same !== stageKey) put('warn', 'sketch-scene', s.id, 'the cast or the set differs from the first sketch shot (a sketch is one scene, and an actor who changes sides is a new person)', 'repeat the same "cast", in the same order, and the same "set" in every shot');
      lines.forEach((l, n) => {
        all.push({ ...l, shot: s.id }); speakers.add(l.who); read += words(l.text).length;
        if (TODO(l.text)) return;
        const w = words(l.text).length;
        if (w > 10) put('error', 'sketch-line', s.id, `the line has ${w} words (at most 10): "${l.text}"`, 'cut it, or give half of it to the other actor');
        if (durs && l.up < l.need - .02) put('error', 'sketch-read', s.id, `"${l.text}" is up for ${Math.max(0, l.up).toFixed(1)} s and takes ${l.need.toFixed(1)} s to read`, n < lines.length - 1 ? 'move the next line later, or cut words' : `make the shot ${(l.need - l.up).toFixed(1)} s longer, or cut words`);
        if (l.punch && l.at < .5) put('warn', 'sketch-beat', s.id, 'the punchline comes with no stillness before it', `leave out "at", or set it to ${BEAT} s or later`);
      });
    }
  });
  if (!all.length) { if (!out.length) put('error', 'genre-card', null, 'sketch: no sketch block (two characters in one scene)', 'picture: { "block": "sketch", "cast": { "ann": "lika", "bob": "uno" }, "lines": [{ "who": "ann", "text": "..." }] }'); return out; }
  if (speakers.size < 2) put('error', 'genre-card', null, 'sketch: only one character speaks', 'a joke of one is a statement: give the other a line');
  const punch = all.filter(l => l.punch), last = all[all.length - 1];
  if (!punch.length) put('error', 'genre-card', null, 'sketch: no line is the punchline', 'mark it: { "who": "...", "text": "...", "punch": true }');
  else if (punch.length > 1) put('warn', 'genre-card', null, `sketch: ${punch.length} punchlines; each still beat makes the next one weaker`, 'keep the best one');
  else if (all.indexOf(punch[0]) < all.length / 2) put('warn', 'genre-card', punch[0].shot, 'sketch: the punchline is in the first half of the lines', 'end soon after the laugh');
  for (const l of new Set([...punch, last])) if (!TODO(l.text) && words(l.text).length > 7) put('warn', 'genre-card', l.shot, `sketch: the ${l.punch ? 'punchline' : 'last line'} has ${words(l.text).length} words (at most 7)`, 'the surprise has to be read in one look');
  const total = durs && durs.reduce((a, b) => a + b, 0);
  if (durs && read > 2.5 * total) put('warn', 'budget', null, `${read} words (statements and bubbles) in ${total.toFixed(1)} s is ${(read / total).toFixed(2)} words/s (at most 2.5)`, 'cut lines: the pauses are where a viewer laughs');
  return out;
}

return { workshop, rendererOf, veil, actOf, inferActs, readyOf, headTopOf, words, plan, stage, wrap, bubble, poseAt, castOf, focusOf, frameOf, onAt, need, mouthTrack, review, problems, ACTS, SETS, PROPS, BEAT };
});
