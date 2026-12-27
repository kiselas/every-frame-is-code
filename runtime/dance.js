// A dance: moves on beats that a body of the kit dances like a body (59-dance.md). Pure, loads in plain Node.
//   { bpm: 112, moves: [['two-step', 8], ['point', 4]] }                     ready moves, each for so many beats
//   { keys: [[0, { w: -1, arms: 'up' }], [1, { w: 1, arms: 'guard' }]] }     poses that ARRIVE on their beat (clock: 'sec': on their second)
// What you write is poses. What makes a dance of them is done here: the speed grows and falls, the hips go first and the hands last, the weight stands over a foot before the other one leaves the floor,
// a planted foot stays, the knees keep the beat, hands go in arcs, ends swing on, and a hold breathes. Everything is worked out once from the first beat, so any frame can be drawn on its own.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Dance = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * x * (10 - 15 * x + 6 * x * x); }, len = v => Math.hypot(...v) || 1e-6;
// The channels of a pose and the part each belongs to. The hands are places around the shoulder in lengths of the arm: x outwards, y up, z forward
const CH = { w: 'hips', crouch: 'hips', out: 'hips', forward: 'hips', turnHips: 'hips', tiltHips: 'hips', lean: 'chest', bend: 'chest', twist: 'chest', yaw: 'head', nod: 'head', tilt: 'head', lx: 'arms', ly: 'arms', lz: 'arms', lr: 'arms', rx: 'arms', ry: 'arms', rz: 'arms', rr: 'arms', lc: 'fingers', rc: 'fingers', loop: 'arms' }, NAMES = Object.keys(CH), AT = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// How late a part follows (s), how springy it is (Hz, damping: below 1 it swings on a little)
const PARTS = { hips: [0, 5, .95], chest: [.03, 4.4, .85], arms: [.075, 4.2, .74], head: [.09, 3.4, .8], fingers: [.12, 6, .9] };
const lag = n => PARTS[n][0] + PARTS[n][2] / (Math.PI * PARTS[n][1]), MAIN = lag('arms');
/** Shapes of an arm: [turn from straight ahead outwards, height, how far it is stretched]: degrees, degrees, 0..1 */
const ARMS = { down: [30, -78, .93], loose: [25, -62, .8], guard: [15, -28, .5], hips: [72, -58, .62], up: [40, 70, .94], side: [90, 2, .95], front: [4, 0, .9], cross: [-42, -26, .62], 'point-up': [62, 50, .98], 'point-down': [-32, -48, .92], head: [58, 48, .46], belly: [-30, -52, .55], chest: [-30, -8, .45], swing: [70, -58, .92], tuck: [-38, -60, .9], bent: [88, 22, .62], face: [0, 22, .5], back: [150, -62, .85] };
/** Ready moves: how many beats one round takes and the poses on its beats. What a pose does not say stays as it was. mirror: the second round is the other way round */
const MOVES = {
  groove: { doc: 'stands and keeps the beat: weight from leg to leg, loose arms', beats: 2, keys: [[0, { w: -.8, arms: ['guard', 'loose'], lean: 3, twist: -8, tilt: 5 }], [1, { w: .8, arms: ['loose', 'guard'], lean: -3, twist: 8, tilt: -5 }]] },
  'two-step': { doc: 'a step to the side, the other foot comes to it', beats: 4, keys: [[0, { w: .9, step: { r: [.42, 0] }, arms: ['swing', 'guard'], twist: 8, tilt: -4 }], [1, { step: { l: [.42, 0] }, w: .7, arms: 'guard', twist: 0, accent: .5 }], [2, { w: -.9, step: { l: [0, 0] }, arms: ['guard', 'swing'], twist: -8, tilt: 4 }], [3, { step: { r: [0, 0] }, w: -.7, arms: 'guard', twist: 0, accent: .5 }]] },
  'hands-up': { doc: 'both arms high, the hips go from side to side', beats: 2, keys: [[0, { arms: 'up', w: .9, tiltHips: 6, lean: -5, nod: -8, tilt: 6 }], [1, { arms: ['up', [52, 56, .85]], w: -.9, tiltHips: -6, lean: 5, tilt: -6 }]] },
  shoulders: { doc: 'fists before the chest, one shoulder forward, then the other', beats: 1, keys: [[0, { arms: 'guard', twist: 20, bend: 8, fists: 1, accent: .7 }], [.5, { twist: -20, bend: 5, accent: .7 }]] },
  swing: { doc: 'straight arms go from side to side, the hips go the other way', beats: 2, keys: [[0, { arms: ['swing', 'tuck'], w: .9, turnHips: 12, lean: -4, accent: .5, fists: 1 }], [1, { arms: ['tuck', 'swing'], w: -.9, turnHips: -12, lean: 4, accent: .5 }]] },
  point: { doc: 'a finger to the sky, then down across the body', beats: 2, keys: [[0, { arms: ['hips', 'point-up'], w: -.9, lean: 7, yaw: 24, nod: -14, twist: 12, accent: .85 }], [1, { arms: ['hips', 'point-down'], w: .9, lean: -5, yaw: -16, nod: 12, twist: -16, accent: .85 }]] },
  wave: { doc: 'arms to the sides, a wave runs from hand to hand', beats: 4, keys: [[0, { arms: [[90, 24, .82], [90, -14, .95]], w: -.6, lean: 5 }], [1, { arms: ['side', [90, -4, .95]], w: -.2, lean: 2, bend: 6 }], [2, { arms: [[90, -14, .95], [90, 24, .82]], w: .6, lean: -5, bend: 0 }], [3, { arms: [[90, -4, .95], 'side'], w: .2, lean: -2, bend: 6 }]] },
  sprinkler: { doc: 'a hand behind the head, the other arm turns in small steps', beats: 4, keys: [[0, { arms: ['head', 'front'], w: .4, twist: -38, yaw: -8, bend: 4, accent: .5 }], [1, { twist: -14, accent: .8 }], [2, { twist: 10, accent: .8 }], [3, { twist: 34, accent: .8 }]] },
  roll: { doc: 'fists before the chest go round each other', beats: 4, keys: [[0, { arms: [[-8, -12, .58], [-8, -12, .58]], circle: { kind: 'roll', r: .26, beats: 1 }, fists: 1, w: -.7, twist: -8 }], [1, { w: .7, twist: 8 }], [2, { w: -.7, twist: -8 }], [3, { w: .7, twist: 8 }]] },
  mill: { doc: 'both hands draw large circles before the body', beats: 6, keys: [[0, { arms: [{ at: [-.1, -.3, .45] }, { at: [-.1, -.2, .5] }], circle: { kind: 'mill', r: .55, beats: 3 }, fists: .1, w: -.7, lean: -6 }], [1.5, { w: .7, lean: 6 }], [3, { w: -.7, lean: -6 }], [4.5, { w: .7, lean: 6 }]] },
  belly: { doc: 'one hand on the belly, one in the air, the hips draw a circle', beats: 4, keys: [[0, { arms: ['belly', 'bent'], w: -.9, forward: 0, turnHips: -8, crouch: .12 }], [1, { w: 0, forward: .14, turnHips: 0 }], [2, { w: .9, forward: 0, turnHips: 8 }], [3, { w: 0, forward: -.12, turnHips: 0 }]] },
  bounce: { doc: 'deep knees on every beat, fists down', beats: 2, dip: 2.2, keys: [[0, { w: 0, arms: [[20, -48, .7], [20, -48, .7]], fists: 1, bend: 12, nod: 8 }], [1, { bend: 4, nod: -4, arms: [[35, -30, .62], [35, -30, .62]] }]] },
};
const dirOf = ([a, e, r]) => { const A = a * RAD, E = e * RAD; return [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E), r]; };
/** A name, [turn, height, stretch], or { at: [x, y, z] } around the shoulder in lengths of the arm (x outwards) */
function armOf(a) { if (typeof a === 'string') { if (!ARMS[a]) throw new Error(`dance: no arm "${a}" (${Object.keys(ARMS).join(', ')})`); return dirOf(ARMS[a]); } if (Array.isArray(a)) return dirOf(a); if (a && a.at) { const r = Math.max(.12, len(a.at)); return [...a.at.map(v => v / r), Math.min(1, r)]; } throw new Error('dance: an arm is a name, [turn, height, stretch] or { at: [x, y, z] }'); }
const REST = { w: 0, crouch: .05, out: 0, forward: 0, turnHips: 0, tiltHips: 0, lean: 0, bend: 0, twist: 0, yaw: 0, nod: 0, tilt: 0, lc: .45, rc: .45, loop: 0 };
/** The list of poses of a dance in seconds: [{ t, p: [numbers], accent, step, turn, dip }] */
function poses(D) {
  const beat = 60 / (D.bpm || 112), sec = D.clock === 'sec', list = []; let b = 0;
  for (const [name, beats] of D.moves || []) { const M = MOVES[name]; if (!M) throw new Error(`dance: no move "${name}" (${Object.keys(MOVES).join(', ')})`); for (let r = 0; r * M.beats < beats - 1e-6; r++) M.keys.forEach(([q, pose]) => { if (r * M.beats + q < beats - 1e-6) list.push([(b + r * M.beats + q) * beat, r || q ? pose : { ...clean, dip: M.dip || 1, ...pose }]); }); b += beats; }
  for (const [q, pose] of D.keys || []) list.push([sec ? q : q * beat, pose]); if (!list.length) throw new Error('dance: "moves" or "keys" is empty');
  list.forEach(([t], i) => { if (i && t <= list[i - 1][0]) throw new Error(`dance: the poses go back in time: ${t} comes after ${list[i - 1][0]}`); });
  const now = { ...REST }, arms = [dirOf(ARMS.loose), dirOf(ARMS.loose)]; let turn = 0, dip = 1, round = null;
  return list.map(([t, q]) => {
    for (const [k, v] of Object.entries(q)) if (k in REST && k !== 'loop') now[k] = v; else if (k === 'fists') now.lc = now.rc = v; else if (k === 'fingers') [now.lc, now.rc] = v; else if (k === 'arms') { const two = Array.isArray(v) && v.length === 2 ? v : [v, v]; two.forEach((a, i) => { if (a !== null) arms[i] = armOf(a); }); } else if (k === 'turn') turn = v; else if (k === 'dip') dip = v; else if (k === 'circle') { if (v && !['roll', 'mill'].includes(v.kind || 'roll')) throw new Error(`dance: no circle "${v.kind}" (roll, mill)`); now.loop = v ? v.r ?? .4 : 0; if (v) round = { kind: v.kind || 'roll', beats: v.beats || 2, at: v.at === undefined ? t : sec ? v.at : v.at * beat }; } else if (!['step', 'accent', 'move', 'soft'].includes(k)) throw new Error(`dance: no "${k}" in a pose (${[...Object.keys(REST), 'arms', 'fists', 'fingers', 'step', 'turn', 'accent', 'move', 'dip', 'circle'].join(', ')})`);
    const o = { ...now }; arms.forEach((a, i) => 'xyzr'.split('').forEach((c, j) => { o['lr'[i] + c] = a[j]; })); return { t, p: NAMES.map(n => o[n]), accent: q.accent ?? .35, move: q.move, step: q.step, turn, dip, round };
  });
}
const clean = { circle: null, crouch: .05, out: 0, forward: 0, turnHips: 0, tiltHips: 0, lean: 0, bend: 0, twist: 0, yaw: 0, nod: 0, tilt: 0, fists: .45 };
/** Knots of a moving hold: a pose is reached on its second, drifts on in the same direction, and leaves in time for the next one */
function knots(P) {
  const K = [{ t: P[0].t, p: P[0].p }];
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], gap = b.t - a.t, far = Math.max(...['l', 'r'].map(s => Math.hypot(...'xyz'.split('').map(c => b.p[AT[s + c]] * b.p[AT[s + 'r']] - a.p[AT[s + c]] * a.p[AT[s + 'r']])))), need = .2 + .17 * far, go = clamp(b.move ?? Math.max(need, Math.min(.85, gap * (1 - .6 * b.accent))), Math.min(.12, gap * .9), gap * .97), hold = gap - go; b.go = go; if (hold > .07) K.push({ t: b.t - go, p: a.p.map((v, c) => lerp(v, b.p[c], .07 + .05 * clamp(hold))) }); const from = K[K.length - 1];
    // the pose between: a hand goes round in an arc before the body, never through the shoulder
    const m = from.p.map((v, c) => (v + b.p[c]) / 2), mv = from.p.map((v, c) => 1.875 * (b.p[c] - v) / (b.t - from.t)); for (const s of ['l', 'r']) { const ix = 'xyz'.split('').map(c => AT[s + c]), q = ix.map(c => m[c]), l = len(q); if (l > .97) continue; const bow = [.35, -.1, .95].map((x, j) => q[j] + x * (1 - l)), n = len(bow); ix.forEach((c, j) => { m[c] = bow[j] / n; }); }
    K.push({ t: (from.t + b.t) / 2, p: m, v: mv }); K.push({ t: b.t, p: b.p }); }
  K.forEach((k, i) => { if (k.v) return; const l = K[i - 1], r = K[i + 1]; k.v = k.p.map((v, c) => { if (!l || !r) return 0; const a = (v - l.p[c]) / (k.t - l.t), b = (r.p[c] - v) / (r.t - k.t); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); }); return K;
}
/** Minimum jerk between knots: no jump in the speed and none in the push */
function spline(K, t) {
  if (t <= K[0].t) return K[0].p.slice(); const n = K.length - 1; if (t >= K[n].t) return K[n].p.slice(); let lo = 0, hi = n; while (hi - lo > 1) { const m = lo + hi >> 1; if (K[m].t <= t) lo = m; else hi = m; } const a = K[lo], b = K[hi], h = b.t - a.t, u = (t - a.t) / h, u3 = u * u * u;
  return a.p.map((p, c) => { const d = b.p[c] - p, m = a.v[c] * h, q = b.v[c] * h; return p + m * u + u3 * (10 * d - 6 * m - 4 * q + u * (-15 * d + 8 * m + 7 * q + u * (6 * d - 3 * m - 3 * q))); });
}
/** Swings on after its goal: worked out once from the start in small steps, then read at any second */
function follow(x, t0, t1, f, z, n, dt = 1 / 240) {
  const k1 = z / (Math.PI * f), k2 = 1 / (TAU * f) ** 2, N = Math.ceil((t1 - t0) / dt) + 2, T = new Float32Array(N * n), y = x(t0).slice(), d = y.map(() => 0); T.set(y, 0);
  for (let i = 1; i < N; i++) { const g = x(t0 + i * dt); for (let c = 0; c < n; c++) { y[c] += dt * d[c]; d[c] += dt * (g[c] - y[c] - k1 * d[c]) / k2; } T.set(y, i * n); }
  return (t, c) => { const q = clamp((t - t0) / dt, 0, N - 1.001), i = Math.floor(q); return lerp(T[i * n + c], T[(i + 1) * n + c], q - i); };
}
/**
 * The dance for one body. body: { hips: half the distance of the hip joints, leg: length, hip: height of the hips over the floor with straight legs, tall, stance? }
 * at(t): what doll.set takes. check(): what is wrong with it, before a frame is drawn
 */
function compile(D, body) {
  const P = poses(D), K = knots(P), beat = 60 / (D.bpm || 112), t0 = P[0].t - .6, t1 = P[P.length - 1].t + 1.5, L = body.leg, half = (D.stance ?? body.stance ?? 1) * body.hips * 1.25, open = D.open ?? 14;
  const parts = {}; for (const n of Object.keys(PARTS)) { const mine = NAMES.filter(c => CH[c] === n), ids = mine.map(c => AT[c]), [late, f, z] = PARTS[n]; const get = follow(t => { const p = spline(K, t + MAIN - late); return ids.map(i => p[i]); }, t0, t1, f, z, mine.length); mine.forEach((c, i) => { parts[c] = t => get(t, i); }); }
  // where the feet stand: a step when a pose asks for it or when the body turns too far for the feet. One foot at a time
  const feet = [-1, 1].map(s => [{ from: -9, to: -9, x: s * half, z: 0, a: s * open + P[0].turn, x0: s * half, z0: 0, a0: s * open }]), at0 = [[0, 0], [0, 0]], put = (i, x, z, a, from, to) => { const F = feet[i], l = F[F.length - 1]; to = Math.max(to, from + .15); F.push({ from, to, x0: l.x, z0: l.z, a0: l.a, x, z, a }); }; feet.forEach((F, i) => { const a = P[0].turn * RAD, s = i ? 1 : -1; F[0].x = s * half * Math.cos(a); F[0].z = -s * half * Math.sin(a); }); let stood = P[0].turn;
  const turns = [{ t: P[0].t, p: [P[0].turn] }]; P.forEach((q, n) => {
    if (n) { const go = q.go; if (q.turn !== turns[turns.length - 1].p[0]) { turns.push({ t: Math.max(turns[turns.length - 1].t + .001, q.t - go), p: turns[turns.length - 1].p }, { t: q.t, p: [q.turn] }); } }
    const st = q.step || {}, far = Math.abs(q.turn - stood) > 26, todo = []; for (const i of [0, 1]) { const w = st['lr'[i]]; if (w) at0[i] = w; if (w || far) todo.push(i); } if (!todo.length) return; if (far) stood = q.turn; const lead = q.p[AT.w] > 0 ? 0 : 1; todo.sort((a, b) => todo.length > 1 ? (a === lead ? 1 : -1) * (b === a ? 0 : 1) : 0); const span = Math.max(.22, Math.min(.38, (q.go || .4) * .75, beat * .6)) , each = todo.length > 1 ? Math.max(.2, (q.go || .4) / 2) : span;
    todo.forEach((i, k) => { const s = i ? 1 : -1, a = stood * RAD, x = s * half + at0[i][0] * L, z = at0[i][1] * L, to = q.t - (todo.length - 1 - k) * each; put(i, x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a), s * open + stood, Math.max(feet[i][feet[i].length - 1].to + .01, to - each), to); });
  }); turns.forEach(k => { k.v = [0]; });
  const face = follow(t => spline(turns, t + MAIN - .02), t0, t1, 3.6, .95, 1);
  const foot = (i, t) => { const F = feet[i]; let k = F.length - 1; while (k > 0 && F[k].from > t) k--; const q = F[k], u = k ? clamp((t - q.from) / (q.to - q.from)) : 1, e = smooth(u), up = 4 * e * (1 - e) * (D.lift ?? .12) * L; return { x: lerp(q.x0, q.x, e), z: lerp(q.z0, q.z, e), a: lerp(q.a0, q.a, e), y: up }; };
  /** 0..1: how much this foot must be free of weight at t: a little before it leaves the floor and until it is down */
  const free = (i, t) => { let m = 0; for (const q of feet[i]) if (q.from > -9 && t > q.from - .24 && t < q.to + .02) m = Math.max(m, smooth((t - q.from + .24) / .2) * smooth((q.to + .02 - t) / .12)); return m; };
  const weight = follow(t => { t += .13; const w = parts.w(t); return [lerp(lerp(w, Math.max(w, .8), free(0, t)), Math.min(w, -.8), free(1, t))]; }, t0, t1, 2.5, 1, 1);
  const dipAt = t => { let i = P.length - 1; while (i > 0 && P[i].t > t) i--; const n = P[Math.min(P.length - 1, i + 1)], k = clamp((t - P[i].t) / Math.max(.01, n.t - P[i].t)); return lerp(P[i].dip, n.dip, smooth(k)); };
  const tail = follow(t => { const w = parts.w(t), q = parts.turnHips(t); return [-w * .55 - q * .02]; }, t0, t1, 1.5, .38, 1), G = D.groove ?? .035, sway = D.sway ?? 1;
  function at(t) {
    const v = {}; for (const c of NAMES) v[c] = parts[c](t); const F = face(t, 0), a = F * RAD, idle = Math.sin(t * 1.9) * .05 + Math.sin(t * 3.1 + 1) * .025; const w = clamp(weight(t, 0) + idle, -1.1, 1.1), f = [foot(0, t), foot(1, t)], mid = [(f[0].x + f[1].x) / 2, (f[0].z + f[1].z) / 2], d = [(f[1].x - f[0].x) / 2, (f[1].z - f[0].z) / 2];
    const back = (x, z) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)], C = back(mid[0], mid[1]), H = back(d[0] * w * .8, d[1] * w * .8), n = dipAt(t), b = t / beat - (D.offset || 0), dip = G * n * L * (.5 + .5 * Math.cos(TAU * b)) ** 1.4;
    const hip = [H[0] + v.out * L, 0, H[1] + v.forward * L - .02 * L], out = f.map(q => { const [x, z] = back(q.x - mid[0], q.z - mid[1]); return [x, q.y, z, q.a - F]; }); let y = L * (1 - v.crouch) - dip; // no leg is pulled longer than it is
    out.forEach((q, i) => { const j = (i ? 1 : -1) * body.hips, room = Math.sqrt(Math.max(.1, (L * .985) ** 2 - (hip[0] + j - q[0]) ** 2 - (hip[2] - q[2]) ** 2)) + q[1], k = Math.max(0, .06 * L - Math.abs(room - y)) / (.06 * L); y = Math.min(y, room) - k * k * .015 * L; }); hip[1] = y - L;
    let now = P.length - 1; while (now > 0 && P[now].t > t + .02) now--; const nx = P[now + 1], C2 = nx && !(P[now].p[AT.loop] > 0) && nx.p[AT.loop] > 0 ? nx.round : P[now].round, ph = C2 ? TAU * (t - C2.at) / (C2.beats * beat) : 0, arm = s => { const q = [v[s + 'x'], v[s + 'y'], v[s + 'z']], l = len(q), r = clamp(v[s + 'r'], .1, 1), k = s === 'l' ? -1 : 1, R = v.loop; if (!C2 || Math.abs(R) < 1e-4) return [...q.map(x => x / l), r]; // roll: the forearms go round each other; mill: both hands draw circles, one down while the other goes up
      const o = C2.kind === 'roll' ? [0, k * R * Math.sin(ph), k * R * Math.cos(ph)] : [k * -R * Math.cos(ph), k * R * Math.sin(ph), 0], g = q.map((x, i) => x / l * r + o[i]), m = len(g); return [...g.map(x => x / m), clamp(m, .15, 1)]; };
    return { hip, carry: .55, pelvis: [v.turnHips, v.tiltHips + w * 5 * sway], armL: arm('l'), armR: arm('r'), footL: out[0].slice(0, 3), footR: out[1].slice(0, 3), toeL: [out[0][1] > .01 ? 24 * out[0][1] / (.12 * L) : 0, out[0][3], 0], toeR: [out[1][1] > .01 ? 24 * out[1][1] / (.12 * L) : 0, out[1][3], 0], lean: v.lean - w * 3.5 * sway, bend: v.bend + dip / L * 60, twist: v.twist, yaw: v.yaw, pitch: v.nod + dip / L * 70, roll: v.tilt + w * 2.5 * sway, face: F, curlL: v.lc, curlR: v.rc, tail: tail(t, 0), x: C[0] * Math.cos(a) + C[1] * Math.sin(a), z: -C[0] * Math.sin(a) + C[1] * Math.cos(a) };
  }
  /** Numbers of the movement in heights of the body: a list of what is wrong, empty if all is well */
  function check() {
    const H = body.tall, A = body.arm || H * .4, dt = 1 / 120, from = P[0].t, to = P[P.length - 1].t, bad = [], hand = (t, s) => { const q = at(t), a = q[s === 'l' ? 'armL' : 'armR'], T = q.twist * RAD, k = s === 'l' ? -1 : 1, x = k * a[0] * a[3] * A, z = a[2] * a[3] * A; return [x * Math.cos(T) + z * Math.sin(T) + q.hip[0], a[1] * a[3] * A + q.hip[1], z * Math.cos(T) - x * Math.sin(T) + q.hip[2]]; }, stats = { peak: 0, speed: 0, still: 0, slide: 0, spread: [] }; let n = 0, was = null, v0 = null; const V = [];
    for (let t = from; t < to; t += dt, n++) { const now = [hand(t, 'l'), hand(t, 'r'), at(t).hip]; if (was) { const v = now.map((p, i) => p.map((x, c) => (x - was[i][c]) / dt / H)); V.push([t, len(v[2]), Math.max(len(v[0]), len(v[1]))]); stats.speed = Math.max(stats.speed, len(v[0]), len(v[1])); if (v.every(x => len(x) < .02)) stats.still++; if (v0) for (const i of [0, 1]) { const a = len(v[i].map((x, c) => (x - v0[i][c]) / dt)); if (a > stats.peak) { stats.peak = a; stats.when = t; } } v0 = v; } was = now; }
    stats.still /= Math.max(1, n); if (stats.peak > 45) bad.push(`a hand is thrown at ${stats.when.toFixed(2)} s (${stats.peak.toFixed(0)} heights/s², more than 45): give the pose more time or make the way shorter`); if (stats.still > .05) bad.push(`the body is frozen for ${(stats.still * 100).toFixed(0)}% of the time`); if (stats.speed > 4.5) bad.push(`a hand flies at ${stats.speed.toFixed(1)} heights/s`); return { bad, stats, speeds: V };
  }
  return { at, check, poses: P, from: P[0].t, to: P[P.length - 1].t };
}
const cache = new Map(), of = (D, body) => { const k = JSON.stringify([D, body]); let c = cache.get(k); if (!c) { c = compile(D, body); cache.set(k, c); } return c; };
return { compile, of, poses, spline, knots, follow, armOf, MOVES, ARMS, PARTS, CHANNELS: NAMES };
});
