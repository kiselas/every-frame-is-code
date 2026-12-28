// A whole body for the block puppets (48-scene.md): legs, a waist, free arms, and a library of moves with their phases: walking, slipping, tripping, fainting, getting up.
// Pure math of time except build(), which makes the legs with the kit of puppets.js. Loads in plain Node.
//
//   MOVES[name] = { doc, dur, keys, hit?, then?, loop?, travel? }
//     keys: [[seconds, changes, ease?], ...]: every key keeps what the one before it said and changes some channels. hit: when the body lands (the scene shakes,
//     the set answers, the witnesses look). then: what one is after it: 'stand' or the last pose itself. loop: a function of the way or of the time
//   Channels, in degrees: pitch + falls forward, - falls back; roll; yaw; bend: the waist; h/k/s/f + l/r: hip forward, knee back, leg to the side, toes up;
//     al, ar: a hand from its shoulder as [out, up, forward] in arm lengths; hy, hp, hz: the head. up: how high over the floor the lowest point is;
//     go: the way forward. release: when a hand lets the thing go, or takes it (handling.js). own: the move needs the arms, a gesture does not take them. The height of the body is never written: the lowest point stands on the floor.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Figure = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), RAD = Math.PI / 180, TAU = Math.PI * 2;
const SIZE = .9;                                                          // a figure is this much of a puppet, so with its legs it is as tall as the places expect
const HIP = .42, THIGH = .74, SHIN = .62, SOLE = .2, WAIST = .22, ARM = 1.9;
const REST = { up: 0, go: 0, pitch: 0, roll: 0, yaw: 0, bend: 0, side: 0, twist: 0, hl: 2, kl: 3, sl: 5, fl: 0, hr: -1, kr: 3, sr: 5, fr: 0, alo: .2, alu: -.92, alf: .14, aro: .2, aru: -.92, arf: .14,
  hy: 0, hp: 0, hz: 0, own: 0, seat: 0, squash: 0, mouth: 0, blink: 0, raise: 0, smile: 0, brow: 0 };
const flat = o => { const out = {}; for (const [k, v] of Object.entries(o)) { if (k === 'al' || k === 'ar') [out[k + 'o'], out[k + 'u'], out[k + 'f']] = v; else out[k] = v; } return out; };
const EASE = { in: k => k * k, out: k => 1 - (1 - k) * (1 - k), io: smooth, lin: k => k, hard: k => k * k * k };

const LIE = { pitch: -80, hl: 10, hr: 13, kl: 2, kr: 6, sl: 9, sr: 14, al: [.98, .16, -.14], ar: [.95, .3, -.14], hp: 14, own: 1 };
const PRONE = { pitch: 83, hl: -5, hr: -3, kl: 12, kr: 6, sl: 9, sr: 14, al: [.5, .84, .1], ar: [.62, .74, .1], hp: -24, own: 1 };
const FLOOR = { pitch: -4, bend: 8, hl: 84, hr: 88, kl: 4, kr: 10, sl: 12, sr: 15, al: [.42, -.78, -.42], ar: [.42, -.78, -.42], own: .6 };
const SEAT = { hl: 84, hr: 86, kl: 76, kr: 80, sl: 5, sr: 6, al: [.06, -.6, .62], ar: [.06, -.6, .62], seat: 1 };

const MOVES = {
  stand: { doc: 'stands, the arms hang', dur: .4, keys: [[0, {}]] },
  sit: { doc: 'sits on the seat of the place, the feet swing', dur: .5, keys: [[0, SEAT]] },
  lounge: { doc: 'lies back in a deck chair, a hand behind the head', dur: .5, keys: [[0, { ...SEAT, pitch: -40, hl: 56, hr: 50, kl: 30, kr: 22, hp: 22, al: [.3, -.8, .3], ar: [.5, .62, -.2] }]] },
  drive: { doc: 'sits with both hands on the wheel', dur: .5, keys: [[0, { ...SEAT, al: [-.12, -.3, .84], ar: [-.12, -.3, .84], own: .7 }]] },
  jog: { doc: 'runs on the spot', dur: 4, loop: (way, t) => ({ ...gait(4.1, 46, 80, .8, 7)(t * 6.4, t), aro: .3, alo: .3, alu: -.45, aru: -.45, own: 1 }) },
  walk: { doc: 'walks to a place', travel: 3.1, loop: gait(2.5, 30, 46, .42) },
  run: { doc: 'runs to a place', travel: 6.8, loop: gait(4.1, 52, 84, .95, 12) },
  sneak: { doc: 'tiptoes to a place, the hands at the chest', travel: 1.7, loop: (way, t) => { const p = gait(1.9, 44, 92, 0)(way, t); return { ...p, bend: 18, alo: .15, alu: -.18, alf: .55, aro: .15, aru: -.18, arf: .55, own: 1, fl: -26, fr: -26, up: .02 }; } },
  push: { doc: 'pushes a trolley to a place', travel: 2.6, loop: (way, t) => ({ ...gait(2.4, 27, 42, 0)(way, t), pitch: 5, alo: .08, alu: -.36, alf: .9, aro: .08, aru: -.36, arf: .9, own: 1 }) },
  slip: { doc: 'the feet shoot forward, a moment in the air, down on the back', dur: 1.3, hit: .58, then: 'lie', keys: [
    [0, {}], [.09, { hr: 46, kr: 0, hl: -14, kl: 12, pitch: -5, go: .35, al: [.86, .1, .4], ar: [.86, -.1, -.4], raise: .5, hp: 6, own: 1 }],
    [.22, { hr: 88, hl: 40, kl: 4, pitch: -30, up: .4, go: 1, al: [.72, .74, .1], ar: [.86, .5, -.1], mouth: .8, raise: 1 }],
    [.4, { hr: 104, hl: 92, pitch: -62, up: 1.35, go: 1.7, al: [.5, .9, .3], ar: [.6, .82, .2], hp: 16 }, 'out'],
    [.58, { ...LIE, hr: 74, hl: 52, up: 0, go: 2.2, squash: .16, blink: 1, mouth: 1, hp: 22 }, 'in'],
    [.7, { up: .34, hr: 46, hl: 26, kr: 26, squash: -.05, mouth: .5, go: 2.35 }, 'out'], [.86, { up: 0, hr: 18, hl: 6, kr: 4, squash: .06, go: 2.45 }, 'in'], [1.05, { ...LIE, squash: 0, mouth: 0, raise: 0, blink: 1 }], [1.3, { blink: 0, raise: .3 }]] },
  trip: { doc: 'a toe catches, the arms look for something to hold, flat on the face', dur: 1.4, hit: .54, then: 'prone', keys: [
    [0, {}], [.1, { hl: -34, kl: 54, hr: 12, pitch: 9, go: .35, al: [.5, -.2, .8], ar: [.6, -.3, -.7], raise: .7, own: 1 }],
    [.26, { pitch: 36, hl: -18, kl: 70, hr: -20, kr: 18, go: 1.1, up: .22, al: [.5, .5, .7], ar: [.7, .5, .3], mouth: .9, hp: -14 }],
    [.41, { pitch: 62, up: .62, go: 2, hl: -12, hr: -14, kr: 34, al: [.3, .75, .6], ar: [.3, .82, .5] }, 'out'],
    [.54, { ...PRONE, hl: -44, hr: -28, kl: 60, kr: 44, up: 0, go: 2.6, squash: .15, blink: 1 }, 'in'],
    [.68, { hl: -70, hr: -54, kl: 84, kr: 70, go: 3, squash: 0, mouth: .2 }, 'out'], [.88, { hl: 0, hr: 0, kl: 14, kr: 8, go: 3.3 }, 'in'], [1.05, { ...PRONE, go: 3.4, mouth: 0, raise: 0 }], [1.4, {}]] },
  topple: { doc: 'faints: stiff as a board, like a tree', dur: 1.75, hit: 1.1, then: 'prone', keys: [
    [0, {}], [.3, { pitch: -5, raise: .9, own: 1, hp: -8, al: [.12, -.95, .1], ar: [.12, -.95, .1] }], [.5, { pitch: -4, raise: .2, blink: 1 }],
    [1.1, { ...PRONE, al: [.12, -.95, .1], ar: [.12, -.95, .1], hl: 0, hr: 0, kl: 0, kr: 0, squash: .12 }, 'hard'], [1.24, { up: .22, squash: -.03 }, 'out'], [1.38, { up: 0, squash: .03 }, 'in'], [1.75, { squash: 0 }]] },
  launch: { doc: 'is thrown back through the air, one turn, lands on the face', dur: 1.6, hit: .78, then: 'prone', keys: [
    [0, {}], [.07, { pitch: -16, bend: 26, go: -.3, al: [.2, -.1, .98], ar: [.2, -.1, .98], hl: 24, hr: 30, mouth: 1, raise: 1, own: 1 }],
    [.42, { pitch: -140, bend: 0, up: 2.6, go: -2.4, al: [.8, .6, .2], ar: [.8, .6, .2], hl: 30, hr: 62, kl: 50, kr: 20 }, 'out'], [.78, { ...PRONE, pitch: -277, up: 0, go: -4.6, squash: .18, blink: 1 }, 'in'],
    [.92, { up: .4, squash: -.05, mouth: .2, go: -5 }, 'out'], [1.08, { up: 0, squash: .05, go: -5.3 }, 'in'], [1.6, { squash: 0, mouth: 0, raise: 0 }]] },
  situp: { doc: 'sits up on the floor and looks around', dur: .9, then: 'floor', keys: [[0, LIE], [.25, { pitch: -62, hp: 26, al: [.6, -.7, -.3], ar: [.6, -.7, -.3] }], [.65, { ...FLOOR, pitch: 4 }, 'out'], [.9, FLOOR]] },
  kneel: { doc: 'on the knees', dur: .7, then: 'kneeling', keys: [[0, {}], [.35, { hl: 40, kl: 92, hr: 10, kr: 96, bend: 14 }], [.7, { hl: 4, kl: 96, hr: 4, kr: 96, fl: -50, fr: -50, bend: 0, al: [.34, -.86, .24], ar: [.34, -.86, .24] }]] },
  getup: { doc: 'gets back on the feet', dur: 1.4, keys: [[0, {}], [.42, { hl: 100, kl: 124, hr: 104, kr: 118, bend: 34, pitch: 14, al: [.4, -.86, .3], ar: [.4, -.86, .3], own: 1 }], [.72, { hl: 88, kl: 108, hr: 92, kr: 104, pitch: 16, bend: 30 }], [1.12, { hl: 6, kl: 6, hr: 8, kr: 6, bend: 10, pitch: 0, al: [.3, -.88, .2], ar: [.3, -.88, .2] }], [1.4, REST]] },
  jump: { doc: 'jumps with joy', dur: 1.05, keys: [[0, {}], [.2, { hl: 56, kl: 82, hr: 56, kr: 82, bend: 18, al: [.4, -.7, -.5], ar: [.4, -.7, -.5], own: 1, squash: .06 }], [.48, { hl: -8, kl: 24, hr: 6, kr: 30, bend: -8, up: 1.7, al: [.5, .85, .1], ar: [.5, .85, .1], mouth: .7, smile: 1, squash: -.06 }, 'out'], [.76, { up: 0, hl: 38, kl: 56, hr: 38, kr: 56, bend: 10, al: [.7, .2, .2], ar: [.7, .2, .2], squash: .08 }, 'in'], [1.05, REST]] },
  flinch: { doc: 'starts: a small hop, the shoulders up', dur: .7, keys: [[0, {}], [.1, { up: .24, bend: -8, al: [.55, -.3, .55], ar: [.55, -.3, .55], own: 1, raise: 1, squash: -.04 }, 'out'], [.22, { up: 0, squash: .05, hl: 10, kl: 18, hr: 10, kr: 18 }, 'in'], [.7, REST]] },
  duck: { doc: 'ducks, the hands over the head', dur: .8, then: 'down', keys: [[0, {}], [.22, { hl: 98, kl: 118, hr: 98, kr: 118, bend: 34, hp: 18, al: [.2, .68, .4], ar: [.2, .68, .4], blink: 1, own: 1 }], [.8, { blink: .2, raise: .8 }]] },
  wave: { doc: 'waves a hand high over the head', dur: 1.7, keys: [[0, {}], [.25, { ar: [.55, .82, .1], own: 1, smile: 1 }], [.45, { ar: [.15, .96, .1] }], [.65, { ar: [.6, .78, .1] }], [.85, { ar: [.15, .96, .1] }], [1.05, { ar: [.6, .78, .1] }], [1.25, { ar: [.2, .94, .1] }], [1.7, REST]] },
  point: { doc: 'points straight ahead and keeps the hand there', dur: .6, then: 'pointing', keys: [[0, {}], [.14, { ar: [.3, -.2, .4], own: 1, bend: -4 }], [.3, { ar: [.06, .1, 1], bend: 6 }, 'out'], [.6, { bend: 3 }]] },
  stomp: { doc: 'stamps a foot', dur: .75, hit: .34, keys: [[0, {}], [.2, { hr: 70, kr: 84, al: [.4, -.4, .4], ar: [.4, -.4, .4], brow: .8, own: 1 }], [.34, { hr: 2, kr: 4, bend: 10, squash: .04 }, 'hard'], [.75, REST]] },
  pick: { doc: 'bends down to the floor and comes back', dur: 1, release: .42, keys: [[0, {}], [.4, { hl: 78, kl: 104, hr: 58, kr: 112, bend: 36, pitch: 10, hp: 8 }, 'io'], [.54, {}], [1, REST, 'io']] },
  throw: { doc: 'throws over the shoulder', dur: 1.05, release: .46, keys: [[0, {}], [.28, { ar: [.6, .55, -.6], al: [.3, .1, .8], twist: -26, bend: -9, hl: 22, kl: 8, hr: -14, kr: 6, own: 1, brow: .4 }, 'io'], [.46, { ar: [.16, .62, .8], al: [.5, -.5, -.3], twist: 22, bend: 14, hl: 26, kl: 18, hr: -22, kr: 20 }, 'in'], [.62, { ar: [-.15, -.3, .9], bend: 22 }, 'out'], [1.05, REST, 'io']] },
  heave: { doc: 'throws with both hands', dur: 1.15, release: .52, keys: [[0, {}], [.32, { al: [.22, .84, .1], ar: [.22, .84, .1], bend: -13, hl: 20, kl: 30, hr: 20, kr: 30, own: 1, brow: .5 }, 'io'], [.52, { al: [.14, .5, .84], ar: [.14, .5, .84], bend: 16, hl: 4, kl: 6, hr: -10, kr: 12, up: .06 }, 'in'], [.7, { al: [.2, -.3, .85], ar: [.2, -.3, .85], bend: 24, up: 0 }, 'out'], [1.15, REST, 'io']] },
  kick: { doc: 'kicks what lies in front', dur: .85, release: .34, keys: [[0, {}], [.2, { hr: -44, kr: 66, al: [.5, -.4, .5], ar: [.5, -.4, -.5], bend: 6, own: 1 }, 'io'], [.36, { hr: 74, kr: 4, fr: 10, al: [.7, -.1, -.5], ar: [.7, 0, .5], bend: -10, pitch: -6 }, 'in'], [.85, REST, 'io']] },
  bonk: { doc: 'something has hit the head', dur: 1.5, keys: [[0, {}], [.07, { hp: -30, bend: -13, blink: 1, al: [.6, -.3, .5], ar: [.6, -.3, .5], hl: -8, hr: 14, kr: 12, own: 1, squash: .05, mouth: .6 }, 'out'], [.34, { hp: 12, bend: 9, blink: .6, hl: 8, squash: 0, mouth: .2 }, 'io'], [.7, { hz: 11, bend: 2, hp: 0, blink: .3, side: 3 }, 'io'], [1.05, { hz: -9, side: -3 }, 'io'], [1.5, REST, 'io']] },
  crouch: { doc: 'squats down beside somebody small and stays there', dur: 2.4, loop: (way, t, k) => { const w = smooth(k / .16) * smooth((1 - k) / .16); return { ...REST, hl: 2 + 84 * w, kl: 3 + 108 * w, hr: -1 + 58 * w, kr: 3 + 116 * w, bend: 26 * w, pitch: 8 * w, hp: 4 * w }; } },
  dance: { doc: 'dances until something else happens', dur: 4, loop: (way, t) => { const b = t * 2, s = Math.sin(b * Math.PI), q = Math.abs(Math.cos(b * Math.PI)); return { ...REST, own: 1, smile: 1, side: 9 * s, roll: -4 * s, hl: 14 + 16 * Math.max(0, s), kl: 20 + 34 * Math.max(0, s), hr: 14 + 16 * Math.max(0, -s), kr: 20 + 34 * Math.max(0, -s), up: .12 * (1 - q), alo: .5, alu: .3 + .55 * s, alf: .35, aro: .5, aru: .3 - .55 * s, arf: .35, hz: -8 * s }; } },
  shiver: { doc: 'shakes with cold or fear', dur: 2, loop: (way, t) => ({ ...REST, own: 1, side: 1.6 * Math.sin(t * 52), hl: 8, kl: 16, hr: 8, kr: 16, bend: 12, alo: -.25, alu: -.42, alf: .6, aro: -.25, aru: -.36, arf: .66, brow: -.8, raise: .4 }) },
};
/** The step: a function of the way, so the feet never slide. */
function gait(stride, swing, knee, arm, lean = 3) {
  return (way, t) => { const a = way / stride * TAU, s = Math.sin(a), c = Math.cos(a); return { ...REST, pitch: lean, hl: swing * s + 5, hr: -swing * s + 5, kl: 6 + knee * Math.max(0, c) * .9, kr: 6 + knee * Math.max(0, -c) * .9, alo: .2, alu: -.9 + .1 * Math.abs(s), alf: -arm * s + .08, aro: .2, aru: -.9 + .1 * Math.abs(s), arf: arm * s + .08, side: 2.5 * c, hz: -2 * c, up: swing > 40 ? .3 * Math.abs(c) : 0 }; };
}
/** The keys, the flow between them and the timeline of a body: people here, cats and dogs in pets.js. lib: { MOVES, REST, SIZE, LAST, TURNS, flat, mirror } */
function motion({ MOVES, REST, SIZE, LAST, TURNS, flat, mirror }) {
const CHANNELS = Object.keys(REST), pose = o => ({ ...REST, ...flat(o) }), compiled = new Map();
/** The keys of a move as whole poses. */
function keysOf(name) {
  if (!compiled.has(name)) { let p = pose({}); compiled.set(name, MOVES[name].keys.map(([t, d, e]) => { p = { ...p, ...flat(d) }; return { t, p, e }; })); }
  return compiled.get(name);
}
/** The pose of a move at t seconds; way: how far a walker has gone, k: which part of the way. Between two keys without an ease the motion flows through them. */
function moveAt(name, t, way = 0, part = 1) {
  const M = MOVES[name]; if (!M) throw new Error(`figure: no move "${name}" (${Object.keys(MOVES).join(', ')})`);
  if (M.loop) return M.loop(way, t, part);
  const K = keysOf(name), n = K.length; if (t <= K[0].t) return { ...K[0].p }; if (t >= K[n - 1].t) return { ...K[n - 1].p };
  const i = K.findIndex((k, j) => t < K[j + 1].t), a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, out = {};
  if (b.e) { const k = EASE[b.e](u); for (const c of CHANNELS) out[c] = lerp(a.p[c], b.p[c], k); return out; }
  const slope = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const d0 = (K[j].p[c] - K[j - 1].p[c]) / (K[j].t - K[j - 1].t), d1 = (K[j + 1].p[c] - K[j].p[c]) / (K[j + 1].t - K[j].t); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); };
  const u2 = u * u, u3 = u2 * u; for (const c of CHANNELS) out[c] = a.p[c] === b.p[c] && i ? a.p[c] : (2 * u3 - 3 * u2 + 1) * a.p[c] + (u3 - 2 * u2 + u) * h * slope(i, c) + (3 * u2 - 2 * u3) * b.p[c] + (u3 - u2) * h * slope(i + 1, c);
  return out;
}
/** From one pose to another; a body that has turned over does not unwind. */
function blend(a, b, k) {
  if (k >= 1) return b; const out = {};
  for (const c of CHANNELS) { let v = a[c]; if (TURNS.includes(c)) v += 360 * Math.round((b[c] - v) / 360); out[c] = lerp(v, b[c], k); }
  return out;
}

/**
 * start: { x, y, z, face, pose: 'stand' | 'sit' | ..., seat }; acts: [{ at, move, to?: [x, z], face?, dur? }] in order. -> { at(t): { pose, x, y, z, face, seat, seg }, segs, hits: [seconds] }
 * An act that starts before the one before it has ended takes over from where the body is.
 */
function timeline(start, acts) {
  const [m0, t0] = LAST[start.pose || 'stand'] || ['stand', 0], segs = [{ at: -Infinity, move: m0, fixed: t0, looping: t0 === null, x: start.x, z: start.z, y: start.y ?? 0, face: start.face || 0, dur: Infinity }];
  function place(s, t) {
    const u = t - s.at, M = MOVES[s.move] || {}; if (s.fixed !== undefined) return { x: s.x, z: s.z, y: s.y, face: s.face, way: 0 };
    if (s.to) { const k = clamp(u / s.dur), e = M.arc ? clamp((k - M.wait) / (1 - 2 * M.wait)) : s.move === 'run' || s.long < 1 ? k : k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 / .88 : (k - .06) / .88; return { x: lerp(s.x, s.to[0], e), z: lerp(s.z, s.to[1], e), y: MOVES[s.move].arc ? hop(s, k, MOVES[s.move]) : lerp(s.y, s.toY, smooth(k)), face: s.dir === undefined ? s.face : s.face + s.spin * smooth(u / .28), way: s.long * e }; }
    if (s.like) return { x: s.x, z: s.z, y: s.y, face: s.face + (s.spin || 0) * smooth(u / .3), way: 0 }; const go = moveAt(s.move, u).go, f = s.face * RAD; return { x: s.x + Math.sin(f) * go * SIZE, z: s.z + Math.cos(f) * go * SIZE + (s.out || 0) * smooth(u / .4), y: s.y, face: s.face + (s.spin || 0) * smooth(u / .3), way: 0 };
  }
  function hop(s, k, M) { const q = clamp((k - M.wait) / (1 - 2 * M.wait)); return lerp(s.y, s.toY, q) + 4 * q * (1 - q) * (M.arc + Math.max(0, s.toY - s.y) * .3); }
  const near = d => ((d + 180) % 360 + 360) % 360 - 180, hits = [];
  for (const a of [...acts].sort((p, q) => p.at - q.at)) {
    const M = a.move === 'hold' ? {} : MOVES[a.move]; if (!M) throw new Error(`figure: no move "${a.move}" (${Object.keys(MOVES).join(', ')})`);
    const was = place(segs[segs.length - 1], a.at), s = { at: a.at, move: a.move, x: was.x, z: was.z, y: was.y, face: was.face, mirror: a.mirror };
    if (a.move === 'hold') { s.like = segs[segs.length - 1]; while (s.like.like) s.like = s.like.like; s.move = s.like.move; }                // the same pose, another way to look
    if (a.pos) { s.x = a.pos[0]; s.z = a.pos[1]; s.y = a.pos[2] || 0; }                                                                        // somebody has carried it here
    if (a.to) { const dx = a.to[0] - was.x, dz = a.to[1] - was.z; Object.assign(s, { to: a.to, toY: a.y ?? was.y, long: Math.hypot(dx, dz) || 1e-6 }); s.dir = M.travel ? Math.atan2(dx, dz) / RAD : undefined; if (s.dir !== undefined) s.spin = near(s.dir - was.face); s.dur = a.dur || Math.max(.25, s.long / (M.travel || 3)); }
    else { if (M.travel) throw new Error(`figure: "${a.move}" needs "to"`); s.dur = a.dur || M.dur || .3; if (typeof a.face === 'number') s.spin = near(a.face - was.face); s.out = a.out; }
    segs.push(s); if (M.hit) hits.push(a.at + M.hit);
  }
  const raw = (s, t) => { const M = MOVES[s.move], u = t - s.at; if (s.like) return raw(s.like, t); if (s.looping) return moveAt(s.move, t); if (s.fixed !== undefined) return moveAt(s.move, s.fixed); if (M.travel && u > s.dur) return blend(moveAt(s.move, s.dur, place(s, s.at + s.dur).way), moveAt(M.then || 'stand', 0), smooth((u - s.dur) / .22)); if (M.loop && M.then && !M.travel && u > s.dur) return blend(moveAt(s.move, s.dur, 0, 1), moveAt(M.then, 0), smooth((u - s.dur) / .3)); return M.loop ? moveAt(s.move, u, place(s, t).way, clamp(u / s.dur)) : moveAt(s.move, u); };
  const poseOf = (s, t) => s.mirror && mirror ? mirror(raw(s, t)) : raw(s, t);
  function at(t) {
    let i = segs.length - 1; while (i > 0 && t < segs[i].at) i--; const s = segs[i], u = t - s.at; let b = i; while (b > 0 && segs[b].like) b--;                                 // a turn on the spot does not cut the flow into the pose short
    const w = MOVES[segs[b].move].hit ? .07 : MOVES[segs[b].move].quick || .22; let p = poseOf(segs[b], t);
    for (let j = b; j > 0 && t - segs[j].at < w && j > b - 2; j--) p = blend(poseOf(segs[j - 1], t), p, smooth((t - segs[j].at) / w));
    return { pose: p, ...place(s, t), seat: start.seat || 0, seg: s, u };
  }
  return { at, segs, hits };
}
return { moveAt, blend, pose, timeline };
}
const LAST = { lie: ['slip', 1.3], prone: ['trip', 1.4], floor: ['situp', .9], kneeling: ['kneel', .7], sit: ['sit', 1], stand: ['stand', 0], down: ['duck', .8], lounge: ['lounge', 1], drive: ['drive', 1], jog: ['jog', null], dance: ['dance', null] };
const MIRROR = p => { const o = { ...p }; for (const [a, b] of [['hl', 'hr'], ['kl', 'kr'], ['sl', 'sr'], ['fl', 'fr'], ['alo', 'aro'], ['alu', 'aru'], ['alf', 'arf']]) { o[a] = p[b]; o[b] = p[a]; } for (const c of ['roll', 'yaw', 'side', 'twist', 'hy', 'hz']) o[c] = -p[c]; return o; };
const { moveAt, blend, pose, timeline } = motion({ MOVES, REST, SIZE, LAST, TURNS: ['pitch', 'roll', 'yaw'], flat, mirror: MIRROR });

// ---------------------------------------------------------------- the floor
/** What can touch the floor, by the design of a puppet: corners in the frame of the waist and of the head. */
const klodik = () => (typeof self !== 'undefined' && self.Klodik) || (typeof require === 'function' ? require('./klodik.js') : null);
function sizes(config) {
  if (config.type === 'klodik') return klodik().sizes();
  const bot = config.type === 'bot', z = config.costume === 'courier' ? -2.05 : -.6, hair = { bob: -1.37, sweep: -1.48, bun: -1.13, puffs: -1.29 }[config.haircut] || -1.08;
  return { neck: (bot ? 1.43 : 1.73) + WAIST, high: bot ? .95 : 1.12, shoulder: [bot ? .825 : .864, (bot ? 1.12 : 1.415) + WAIST, 0], arm: bot ? 1.58 : ARM,
    trunk: [-1, 1].flatMap(s => [[s * .8, .02, .6], [s * .8, 2, .6], [s * .8, .02, z], [s * .8, 2, z]]), head: [-1, 1].flatMap(s => [-1, 1.2].flatMap(y => [[s * 1.2, y, 1.02], [s * 1.2, y, bot ? -.92 : config.accessory === 'headscarf' ? -1.3 : hair]])) };
}
const turn = (v, x, y, z) => {                                          // Ry Rx Rz, as a group with the order YXZ
  let [a, b, c] = v, q = Math.cos(z), s = Math.sin(z); [a, b] = [a * q - b * s, a * s + b * q]; q = Math.cos(x); s = Math.sin(x); [b, c] = [b * q - c * s, b * s + c * q]; q = Math.cos(y); s = Math.sin(y); return [a * q + c * s, b, c * q - a * s];
};
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** The points of a leg in the frame of the hips: knee, ankle, heel, toe. s: -1 the left one. */
function leg(p, s) {
  const [h, k, o, f] = s < 0 ? [p.hl, p.kl, p.sl, p.fl] : [p.hr, p.kr, p.sr, p.fr], a = -h * RAD, b = a + k * RAD, c = b - f * RAD, z = s * o * RAD, hip = [s * HIP, 0, 0], at = (v, x) => turn(turn(v, x, 0, 0), 0, 0, z);
  const knee = add(hip, at([0, -THIGH, 0], a)), ankle = add(knee, at([0, -SHIN, 0], b));
  return { hip, knee, ankle, heel: add(ankle, at([0, -SOLE, -.36], c)), toe: add(ankle, at([0, -SOLE, .7], c)) };
}
/** Every point that may touch the floor, in the frame of the hips turned by the body. */
function points(p, S) {
  const up = v => add(turn(v, p.bend * RAD, p.twist * RAD, p.side * RAD), [0, 0, 0]), out = [];
  for (const s of [-1, 1]) { const l = leg(p, s); out.push(l.heel, l.toe, add(l.knee, [0, 0, p[s < 0 ? 'kl' : 'kr'] > 60 ? .3 : .1])); }
  for (const s of [-1, 1]) for (const z of [-.5, .5]) out.push([s * .74, -.3, z]);
  for (const v of S.trunk) out.push(up(v));
  for (const v of S.head) out.push(up(add([0, S.neck, 0], turn(add(v, [0, S.high, 0]), p.hp * RAD, p.hy * RAD, p.hz * RAD))));
  const q = 1 - p.squash, w = 1 + p.squash * .5;
  return out.map(([x, y, z]) => turn([x * w, y * q, z * w], p.pitch * RAD, 0, p.roll * RAD));
}
/** Where the head and the hips are, in the scene. at: what timeline().at(t) gives; y: the floor. */
function joints(p, S, at, ground) {
  const base = height(p, S, at.seat), f = (at.face + p.yaw) * RAD, out = {}, put = v => { const q = turn(v, p.pitch * RAD, 0, p.roll * RAD); const [x, y, z] = turn(q, 0, f, 0); return [at.x + x * SIZE, ground + at.y + base + y * SIZE, at.z + z * SIZE]; };
  out.hip = put([0, 0, 0]); out.head = put(turn([0, S.neck + S.high, 0], p.bend * RAD, p.twist * RAD, p.side * RAD)); out.chest = put(turn([0, 1.3, 0], p.bend * RAD, p.twist * RAD, p.side * RAD));
  out.hand = [-1, 1].map(s => { const [o, u, f] = s < 0 ? [p.alo, p.alu, p.alf] : [p.aro, p.aru, p.arf], n = Math.max(1, Math.hypot(o, u, f)); return put(turn([S.shoulder[0] * s + s * o / n * S.arm, S.shoulder[1] + u / n * S.arm, f / n * S.arm], p.bend * RAD, p.twist * RAD, p.side * RAD)); }); return out;
}
const back = (v, x, y, z) => {                                          // the other way: Ry Rx Rz undone
  let [a, b, c] = v, q = Math.cos(y), s = Math.sin(y); [a, c] = [a * q - c * s, a * s + c * q]; q = Math.cos(x); s = Math.sin(x); [b, c] = [b * q + c * s, c * q - b * s]; q = Math.cos(z); s = Math.sin(z); return [a * q + b * s, b * q - a * s, c];
};
/** Which way arm s (-1 the left one) points to have its hand at a point of the scene: [out, up, forward] for the pose. A point out of reach gives a straight arm. */
function aim(p, S, at, ground, s, to) {
  const base = height(p, S, at.seat), v = [(to[0] - at.x) / SIZE, (to[1] - ground - at.y - base) / SIZE, (to[2] - at.z) / SIZE], w = back(back(back(v, 0, (at.face + p.yaw) * RAD, 0), p.pitch * RAD, 0, p.roll * RAD), p.bend * RAD, p.twist * RAD, p.side * RAD);
  const d = [(w[0] - S.shoulder[0] * s) * s / S.arm, (w[1] - S.shoulder[1]) / S.arm, w[2] / S.arm], n = Math.max(1, Math.hypot(...d)); return d.map(x => x / n);
}
/** How high the hips are over the floor (or over the seat), so that the lowest point stands on it. In units of the scene. */
function height(p, S, seat = 0) {
  const low = -Math.min(...points(p, S).map(v => v[1])); return SIZE * lerp(low + p.up, seat / SIZE + (S.seat || .3) + p.up, clamp(p.seat));
}

// ---------------------------------------------------------------- the body
const LEGS = { classic: '#174655', suit: null, apron: '#3a3f55', jacket: '#33415c', vest: '#3f4a5a', uniform: null, coat: '#8fa3a8', cardigan: '#4a4358', courier: '#3a3f4a' };
/** kit: Puppets.kit(). -> { place, actor, set(pose, x, y, z, face, controls) }: y is the floor under the figure */
function build(kit, parent, config) {
  const place = kit.group(parent), tilt = kit.group(place), hips = kit.group(tilt), waist = kit.group(tilt), actor = kit.actor(waist, config), cfg = actor.config, bot = cfg.type === 'bot', S = sizes(cfg);
  const cloth = cfg.legs || LEGS[cfg.costume] || cfg.trim, shoe = cfg.shoes || (bot ? '#23303c' : '#2a2430'), legs = [];
  place.scale.setScalar(SIZE); tilt.rotation.order = waist.rotation.order = 'YXZ'; actor.root.position.set(0, WAIST, 0);
  const small = cfg.type === 'klodik'; if (!small) kit.box(hips, cloth, 0, -.04, 0, bot ? 1.3 : 1.62, .5, bot ? .86 : 1.08);
  for (const s of [-1, 1]) {
    const hip = kit.group(hips, s * HIP, 0, 0), knee = kit.group(hip, 0, -THIGH, 0), foot = kit.group(knee, 0, -SHIN, 0); hip.rotation.order = 'ZXY';
    if (small) { klodik().legs(kit, hip, knee, foot, s, cfg, THIGH, SHIN); legs.push({ hip, knee, foot, s }); continue; }
    kit.box(hip, cloth, 0, -THIGH / 2, 0, bot ? .5 : .7, THIGH + .2, bot ? .54 : .76); kit.box(knee, cloth, 0, -SHIN / 2 + .04, 0, bot ? .44 : .62, SHIN + .1, bot ? .48 : .68);
    if (bot) kit.box(knee, cfg.accent, 0, 0, 0, .54, .3, .58);
    kit.box(foot, shoe, 0, -.02, .15, bot ? .62 : .68, .32, 1.06); kit.box(foot, bot ? cfg.accent : '#efe9df', 0, -.165, .15, .72, .07, 1.1);
    legs.push({ hip, knee, foot, s });
  }
  return { place, actor, sizes: S, /** the measures of this body for body.js */ frame: { sole: SOLE * SIZE, hips: HIP * SIZE, leg: (THIGH + SHIN) * SIZE, arm: S.arm * SIZE, tall: (THIGH + SHIN + SOLE + S.neck + S.high * 2) * SIZE, shoulder: S.shoulder.map(v => v * SIZE), head: { y: (S.neck + S.high) * SIZE, r: [Math.max(...S.head.map(v => v[0])) * SIZE, Math.max(...S.head.map(v => v[1])) * SIZE, Math.max(...S.head.map(v => v[2])) * SIZE] }, waist: [Math.max(...S.trunk.map(v => v[0])) * SIZE, Math.max(...S.trunk.map(v => v[2])) * SIZE], floor: 0, legs: true }, set(p, x, y, z, face, controls = {}, seat = 0) {
    place.position.set(x, y + height(p, S, seat), z); place.rotation.y = (face + p.yaw) * RAD;
    tilt.rotation.set(p.pitch * RAD, 0, p.roll * RAD); tilt.scale.set(1 + p.squash * .5, 1 - p.squash, 1 + p.squash * .5); waist.rotation.set(p.bend * RAD, p.twist * RAD, p.side * RAD);
    for (const { hip, knee, foot, s } of legs) { const [h, k, o, f] = s < 0 ? [p.hl, p.kl, p.sl, p.fl] : [p.hr, p.kr, p.sr, p.fr]; hip.rotation.set(-h * RAD, 0, s * o * RAD); knee.rotation.x = k * RAD; foot.rotation.x = -f * RAD; }
    const busy = c => clamp(Math.max(Math.abs(c[0] || 0), Math.abs(c[1] || 0), Math.abs(c[2] || 0)) * 2.6), free = s => lerp(1 - busy(s < 0 ? [controls.left, controls.leftReach, controls.leftIn] : [controls.right, controls.rightReach, controls.rightIn]), 1, clamp(p.own));
    const hand = (s, o, u, f) => { const n = Math.max(1, Math.hypot(o, u, f)); return [S.shoulder[0] * s + s * o / n * S.arm, S.shoulder[1] - WAIST + u / n * S.arm, f / n * S.arm]; };
    actor({ ...controls, yaw: (controls.yaw || 0) + p.hy * RAD, pitch: (controls.pitch || 0) * (1 - .6 * p.own) + p.hp * RAD, roll: (controls.roll || 0) + p.hz * RAD, blink: Math.max(controls.blink || 0, p.blink), raise: Math.max(controls.raise || 0, p.raise), smile: (controls.smile || 0) + p.smile, brow: (controls.brow || 0) + p.brow,
      mouth: p.mouth > ((controls.mouth || {}).open || 0) ? { open: p.mouth, round: .35 } : controls.mouth, leftFree: controls.leftGoal ? 1 : free(-1), rightFree: controls.rightGoal ? 1 : free(1), leftGoal: controls.leftGoal || hand(-1, p.alo, p.alu, p.alf), rightGoal: controls.rightGoal || hand(1, p.aro, p.aru, p.arf) });
  } };
}


return { MOVES, SIZE, REST, motion, turn, back, pose, moveAt, blend, height, points, sizes, leg, joints, aim, timeline, build };
});
