// The sketch block: a joke played by two block puppets in one scene, with the lines in speech bubbles (43-sketch.md).
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, puppets.js, acting.js, speech.js, light.js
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
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./puppets.js'), require('./acting.js'), require('./speech.js'), require('./light.js'));
  else root.Sketch = factory(root.Blocks, root.Puppets, root.Acting, root.SpeechTrack, root.Light);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Puppets, Acting, Speech, Light) {
'use strict';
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
/** What the actors do when the author does not say: from the punctuation, and from being the punchline. */
function inferActs(line) {
  if (line.punch) return ['deadpan', 'freeze'];
  if (/\?\s*$/.test(line.text)) return ['ask', 'think'];
  if (/!\s*$/.test(line.text)) return ['insist', 'doubt'];
  return words(line.text).length <= 2 ? ['nod', 'listen'] : ['talk', 'listen'];
}

// ---------------------------------------------------------------- the cast
/** { id: "kai" | { "preset": "kai", ...fields of Puppets.profile } }, the first id stands on the left. -> [{ id, profile }] */
function castOf(cast) {
  const entries = cast && typeof cast === 'object' && !Array.isArray(cast) ? Object.entries(cast) : [];
  if (entries.length !== 2) throw new Error('sketch: "cast" names exactly two characters, the left one first: { "ann": "lika", "bob": "uno" }');
  return entries.map(([id, v]) => {
    if (typeof v === 'string') return { id, profile: Puppets.profile(v) };
    const { preset, ...own } = v || {};
    return { id, profile: Puppets.profile(preset ? { ...Puppets.profile(preset), ...own } : own) };
  });
}
const headTopOf = p => p.type === 'bot' ? 2.38 + ({ antenna: 1.95, beret: 1.9, visor: 1.4, beanie: 1.95 }[p.accessory] || 1.05) : 2.85 + ({ sweep: 1.9, quiff: 1.65, puffs: 1.75 }[p.haircut] || 1.6);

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
    const [act, react] = inferActs(l);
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
  let pose = { yaw: side * REST.yaw, look: side * REST.look, smile: .12 }, viewer = 0, down = 0, mouth = null;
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
  pose.breath = (pose.breath || 0) + live * .5 * Math.sin(t * 2.4 + ph);
  pose.lift = (pose.lift || 0) + live * .035 * Math.sin(t * 2.4 + ph - .4);
  pose.roll = (pose.roll || 0) + live * .03 * Math.sin(t * 1.3 + ph);
  pose.yaw += live * .035 * Math.sin(t * .9 + ph);
  const every = k ? 3.3 : 2.7, c = (t + k * 1.3 + .9) % every;
  pose.blink = Math.max(pose.blink || 0, still > .5 ? 0 : clamp(Puppets.blink(c, [every / 2])));
  for (const [cue, u, o] of cues) pose = Acting.apply(pose, cue, u, o);
  if (side * (pose.lean || 0) > .35) pose.lean = side * .35;                                 // two big heads stand close: nobody leans into the other
  if (mouth) { pose.mouth = mouth; pose.lift += .035 * mouth.open; }
  return pose;
}

// ---------------------------------------------------------------- staging, in pixels
/** Whom the camera favours: 'two', or the id of an actor. By default the only speaker of the shot. */
function focusOf(p, cast) {
  if (p.frame && p.frame !== 'auto') return p.frame;
  const who = new Set((p.lines || []).map(l => l.who));
  return who.size === 1 && cast.some(c => who.has(c.id)) ? [...who][0] : 'two';
}
/**
 * frame: { W, H, rect, zone, full, cast, focus, lines, t, dur }. rect: what the scene fills; zone: where text may be.
 * -> { scale, cx, px, py, tops: [y, y], heads: [{ x0, y0, x1, y1 }], room: { x, y, w, h } }. The tops of the heads stay where they are in every
 * framing: the camera grows the actors downwards, so the room for the bubbles is the same in every shot.
 */
function stage({ W, H, rect, zone, full, cast, focus = 'two', lines = [], t = 0, dur = 1 }) {
  const top = full ? H * (H > W ? .39 : .43) : rect.y + rect.h * .4, floor = rect.y + rect.h * (full ? .77 : .88);
  const k0 = Math.min(rect.w / 7.4, (floor - top) / TALL);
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

// ---------------------------------------------------------------- the sets and the props, built from the theme's tokens
const rgb = h => { let s = String(h).replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const light = c => { const [r, g, b] = rgb(c); return (.2126 * r + .7152 * g + .0722 * b) / 255; };
function paletteOf(T) {
  const dark = light(T.bg) < .4;
  return { dark, line: dark ? mix(T.bg, T.ink, .55) : mix(T.ink, T.bg, .15), wood: mix(T.bg, T.muted, dark ? .55 : .75), pale: dark ? mix(T.bg, T.ink, .28) : mix(T.bg, T.card, .6),
    deep: dark ? mix(T.bg, T.ink, .14) : mix(T.muted, T.ink, .45), accent: T.accent, ok: T.ok, glow: dark ? mix(T.ink, T.accent, .25) : mix(T.card, T.accent, .12), ink: T.ink };
}
// each set: build(g) -> move(on), on 0..1: every set has one part that works (a door, a screen, the lamps)
const SETS = {
  plain: { doc: 'a counter and nothing behind it', moves: 'nothing', build: () => () => {} },
  door: {
    doc: 'a front door behind the right actor, a window and a lamp', moves: 'the door opens', lamps: [{ at: [2.3, 3.6, -2.1], power: .9 }],
    build({ group, box, scene, c }) {
      const g = group(scene, 2.45, 0, -3.2);
      box(g, c.line, 0, 2.6, -.1, 4.5, 8.2, .3); box(g, c.glow, 0, 2.5, .08, 3.8, 7.7, .1, true);
      const leaf = group(g, 1.9, 0, .2);
      box(leaf, c.wood, -1.9, 2.5, 0, 3.8, 7.7, .2);
      for (const [y, h] of [[4.7, 2.4], [1.6, 2.6]]) for (const x of [-2.75, -1.05]) { box(leaf, c.deep, x, y, .1, 1.3, h, .06); box(leaf, c.wood, x, y, .14, 1.02, h - .3, .06); }
      box(leaf, c.accent, -3.5, 2.7, .3, .2, .62, .3);
      const w = group(scene, -2.6, 4.3, -3.2);
      box(w, c.line, 0, 0, 0, 3.3, 3.5, .2); box(w, c.pale, 0, 0, .1, 2.9, 3.1, .1); box(w, c.line, 0, 0, .2, .16, 3.1, .1); box(w, c.line, 0, 0, .2, 2.9, .16, .1); box(w, c.wood, 0, -1.85, .3, 3.7, .24, .7);
      for (const [x, y] of [[-.1, 1.4], [-4.6, .7], [-4.1, 6.9], [-.2, 7.2]]) for (let i = 0; i < 2; i++) box(scene, c.pale, x + i * .38, y - i * .42, -3.3, .72, .3, .12);
      return on => { leaf.rotation.y = 1.35 * on; };
    },
  },
  office: {
    doc: 'a screen on the wall, a shelf with files and a plant', moves: 'the screen turns on', lamps: [{ at: [2.5, 4.4, -2.2], power: .8 }],
    build({ group, box, scene, c }) {
      const s = group(scene, 2.5, 4.5, -3.2);
      box(s, c.line, 0, 0, 0, 4.2, 2.9, .2); box(s, c.deep, 0, 0, .1, 3.8, 2.5, .1);
      const lit = group(s, 0, 0, .18);
      box(lit, c.glow, 0, 0, 0, 3.8, 2.5, .06, true);
      for (let i = 0; i < 5; i++) box(lit, i === 4 ? c.accent : c.wood, -1.3 + i * .65, -.9 + (.4 + i * .33) / 2, .06, .4, .4 + i * .33, .05, true);
      const b = group(scene, -2.6, 0, -3.2);
      for (const y of [2.6, 4.9]) { box(b, c.line, 0, y, 0, 3.8, .2, .9); for (let i = 0; i < 7; i++) { const h = 1 + ((i * 37 + y * 10) % 5) * .13; if ((i + Math.round(y)) % 5) box(b, [c.wood, c.pale, c.deep, c.accent, c.wood, c.deep, c.pale][i], -1.5 + i * .48, y + .1 + h / 2, .1, .38, h, .6); } }
      return on => { lit.visible = on > .02; lit.scale.y = Math.max(.02, on); };
    },
  },
  cafe: {
    doc: 'a shelf with bottles and two hanging lamps', moves: 'the lamps turn on', lamps: [{ at: [-2.6, 5.7, -1], power: .8 }, { at: [2.6, 5.7, -1], power: .8 }],
    build({ group, box, scene, c }) {
      const b = group(scene, 0, 0, -3.4), lit = [];
      for (const y of [2.5, 4.7]) { box(b, c.line, 0, y, 0, 9.4, .2, .9); for (let i = 0; i < 13; i++) { const h = .7 + ((i * 53 + y * 10) % 7) * .1, x = -4.2 + i * .7; box(b, [c.wood, c.deep, c.pale, c.ok, c.wood, c.accent, c.pale][(i * 3 + Math.round(y)) % 7], x, y + .1 + h / 2, .1, .42, h, .5); if (i % 2) box(b, c.line, x, y + .2 + h, .1, .17, .3, .2); } }
      for (const s of [-1, 1]) { const l = group(scene, s * 2.6, 6.5, -1.6); box(l, c.line, 0, 2.3, 0, .08, 4, .08); box(l, c.accent, 0, .1, 0, 1.5, .5, 1.3); box(l, c.deep, 0, -.2, 0, 1.2, .12, 1); lit.push(box(l, c.glow, 0, -.32, 0, .9, .2, .8, true)); }
      return on => lit.forEach(m => { m.visible = on > .02; m.scale.y = .2 * Math.max(.05, on); });
    },
  },
};
const PROPS = {
  cup: ({ box, c }, g) => { box(g, c.pale, 0, .05, 0, 1, .1, .8); box(g, c.accent, 0, .42, 0, .62, .66, .6); box(g, c.line, 0, .76, 0, .5, .03, .48); box(g, c.accent, .42, .44, 0, .2, .3, .14); },
  plant: ({ box, group, c }, g) => { box(g, c.wood, 0, .3, 0, .8, .6, .7); box(g, c.line, 0, .62, 0, .9, .14, .8); for (let i = 0; i < 5; i++) { const l = group(g, 0, .7, 0); l.rotation.z = (i - 2) * .38; box(l, c.ok, 0, .5, (i % 2) * .16, .24, 1.05 - Math.abs(i - 2) * .16, .16); } },
  laptop: ({ box, c }, g) => { box(g, c.line, 0, .06, .1, 1.3, .1, .9); box(g, c.line, 0, .5, -.38, 1.3, .85, .1).rotation.x = -.2; box(g, c.accent, 0, .5, -.44, .22, .22, .08).rotation.x = -.2; },
  box: ({ box, c }, g) => { box(g, c.wood, 0, .5, 0, 1.15, 1, .9); box(g, c.accent, 0, .5, .02, .2, 1.02, .9); box(g, c.pale, .33, .3, .46, .34, .24, .03); },
  phone: ({ box, group, c }, g) => { const p = group(g, 0, .55, 0); p.rotation.x = -.25; box(p, c.line, 0, 0, 0, .6, 1.1, .1); box(p, c.glow, 0, 0, .06, .5, .92, .03, true); box(g, c.deep, 0, .08, 0, .7, .16, .5); },
};

// ---------------------------------------------------------------- Three.js: one renderer for the page, one scene per cast, set and theme
let renderer = null; const scenes = new Map();
function sceneOf(T3, cast, p, T) {
  const key = JSON.stringify([cast.map(c => c.profile), p.set, p.prop || '', p.light, T.bg, T.ink, T.muted, T.accent, T.card, T.ok]);
  if (scenes.has(key)) return scenes.get(key);
  const scene = new T3.Scene(), kit = Puppets.kit(T3), c = paletteOf(T), shine = 1 + .9 * Light.MOODS[p.light].lamp;
  // what shines in a set shines harder the darker the room is: above 1.45 the finishing pass lets it glow (light.js)
  const box = (...a) => { const m = kit.box(...a); if (a[8]) { m.material = m.material.clone(); m.material.color.multiplyScalar(shine); } return m; }, tools = { ...kit, box, scene, c };
  const lamps = (SETS[p.set].lamps || []).map(l => ({ ...l, color: c.glow })), rig = Light.rig(T3, scene, { mood: p.light, theme: T, lamps });
  // the counter hides what a puppet has not: legs
  kit.box(scene, c.wood, 0, -.16, .3, 16, .32, 4.2); kit.box(scene, c.line, 0, -.42, .3, 16, .2, 4.1); kit.box(scene, c.deep, 0, -4.6, .1, 16, 8.3, 4);
  for (let i = -7; i <= 7; i++) kit.box(scene, c.line, i * 1.15, -4.6, 2.1, .07, 8.2, .04);
  const move = SETS[p.set].build(tools);
  if (p.prop) PROPS[p.prop](tools, kit.group(scene, 0, 0, 1.55));
  const actors = cast.map((a, i) => kit.actor(scene, a.profile, i ? PLACE : -PLACE));
  const made = { scene, move, actors, rig, camera: new T3.PerspectiveCamera() };
  made.camera.matrixAutoUpdate = true; scenes.set(key, made);
  return made;
}
function render3d(W, H, cast, p, T, st, lines, t) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('sketch: Three.js is not loaded (build the page with render/make.mjs)');
  if (!renderer) { renderer = new T3.WebGLRenderer({ antialias: false /* light.js smooths the edges in a target of its own */, alpha: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap; renderer.setClearColor(0, 0); }
  if (renderer.domElement.width !== W || renderer.domElement.height !== H) renderer.setSize(W, H, false);
  const S = sceneOf(T3, cast, p, T), q = FAR * st.scale, cam = S.camera;
  S.actors.forEach((a, k) => a(poseAt(lines, cast, k, t)));
  const on = onAt(p, lines, t), aim = aimAt(p, lines, cast, t);
  S.move(on); S.rig.set({ on, focus: aim.focus, x: aim.x });
  // a camera that looks straight ahead with a shifted lens: the pixels are those of stage()
  cam.position.set(st.cx, EYE, FAR); cam.updateMatrixWorld();
  const y = st.py(EYE), n = 1;
  cam.projectionMatrix.makePerspective(-st.mid / q * n, (W - st.mid) / q * n, y / q * n, (y - H) / q * n, n, 60);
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
/** The staging of a picture in a frame of film.js. */
function frameOf(f, p, area, shot, cast, lines, t, dur) {
  const B = f.band, full = !p.area && (!area || (area.x === B.x && area.y === B.y && area.w === B.w && area.h === B.h));
  const rect = full ? { x: 0, y: 0, w: f.W, h: f.H } : area, u = f.u || 1, top = full ? sayBottom(shot, f.margin.y) + (shot && (shot.says || []).length ? 10 * u : 0) : area.y;
  const zone = full ? { x: f.margin.x, y: top + 4 * u, w: f.W - f.margin.x * 2, h: 0 } : { x: area.x + 6 * u, y: top + 6 * u, w: area.w - 12 * u, h: 0 };
  return { ...stage({ W: f.W, H: f.H, rect, zone, full, cast, focus: focusOf(p, cast), lines, t, dur }), rect, full };
}

Blocks.register('sketch', {
  claim: 'identity, change',
  doc: 'Two block puppets play a joke in one scene. The spec gives the cast, the set and the lines; the block stages them: speech bubbles over the speaker, the listener reacting, a still beat before the punchline, a framing per shot. Fills the whole frame unless it gets an area.',
  params: {
    cast: { type: 'object', required: true, doc: '{ id: design, id: design }: the left actor, then the right one. A design is a preset of puppets.js (nika, lika, kai, sora, beep, tiko, uno, pico) or { preset, ...fields of a profile }' },
    lines: { type: 'array', required: true, doc: '[{ who, text, at?: seconds, act?, react?, punch?: true, cue?: "on" | "off" }] in order. at: when the bubble appears (default: when the line before it has been read); act: what the speaker does; react: what the listener does; punch: this is the punchline; cue: the moving part of the set' },
    set: { type: 'string', default: 'plain', doc: `the place: ${Object.entries(SETS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}` },
    on: { type: 'boolean', default: false, doc: 'the state of the moving part of the set when the shot starts: the door is open, the screen or the lamps are on' },
    prop: { type: 'string', doc: `an object on the counter between the actors: ${Object.keys(PROPS).join(', ')}` },
    light: { type: 'string', default: 'day', doc: `the light of the scene: ${Object.entries(Light.MOODS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}. In every mood it closes in on the speaker of the punchline (44-light.md)` },
    frame: { type: 'string', default: 'auto', doc: "'two', or the id of the actor the camera favours. auto: the only speaker of the shot, else two" },
  },
  sample: { block: 'sketch', cast: { sora: 'sora', kai: 'kai' }, set: 'office', prop: 'plant', lines: [{ who: 'sora', text: 'I talk to my plant every day.' }, { who: 'kai', text: 'Does it help?' }, { who: 'sora', text: 'It asked for a transfer.', punch: true }] },
  draw(ctx, s, f, p, area) {
    const bad = problems(p); if (bad.length) throw new Error('sketch: ' + bad[0].message);
    const t = s.t, cast = castOf(p.cast), lines = plan(p, s.dur); if (lines.length) lines[lines.length - 1].last = true;
    const st = frameOf(f, p, area, s.shot, cast, lines, t, s.dur);
    const img = render3d(f.W, f.H, cast, p, s.T, st, lines, t);
    ctx.save();
    if (!st.full) { ctx.beginPath(); ctx.rect(st.rect.x, st.rect.y, st.rect.w, st.rect.h); ctx.clip(); }
    ctx.drawImage(img, 0, 0, f.W, f.H); ctx.restore();
    const l = lineAt(lines, t); if (l) drawBubble(ctx, f, s.T, l, cast.findIndex(c => c.id === l.who), st, t);
  },
});

// ---------------------------------------------------------------- what the linter asks
const TODO = s => typeof s === 'string' && s.includes('TODO');
/** Names that do not exist: [{ message, fix }]. */
function problems(p) {
  const out = [], add = (message, fix) => out.push({ message, fix });
  let ids = null;
  try { ids = castOf(p.cast).map(c => c.id); } catch (e) { add(`the cast: ${e.message.replace(/^sketch: /, '')}`, `designs: ${Object.keys(Puppets.presets).join(', ')}, or { "preset": "kai", "outfit": "#335577" }`); }
  if (p.set !== undefined && !SETS[p.set]) add(`unknown set "${p.set}"`, `one of: ${Object.keys(SETS).join(', ')}`);
  if (p.light !== undefined && !Light.MOODS[p.light]) add(`unknown light "${p.light}"`, `one of: ${Object.keys(Light.MOODS).join(', ')}`);
  if (p.prop && !PROPS[p.prop]) add(`unknown prop "${p.prop}"`, `one of: ${Object.keys(PROPS).join(', ')}`);
  if (ids && p.frame && !['auto', 'two', ...ids].includes(p.frame)) add(`unknown frame "${p.frame}"`, `two, ${ids.join(' or ')}`);
  if (!Array.isArray(p.lines) || !p.lines.length) add('there are no lines', 'lines: [{ "who": "ann", "text": "..." }]');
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

return { plan, stage, wrap, bubble, poseAt, castOf, focusOf, frameOf, onAt, need, mouthTrack, review, problems, ACTS, SETS, PROPS, BEAT };
});
