// An arm that cannot be broken (63-hands.md): shoulder, elbow, forearm, wrist. Where the hand is wanted -> where the elbow has to be, and what in the pose no living arm could do.
// Nothing is drawn from a pose that has faults: Arms.gate() stops it, Arms.giveWay() sees to it that there is nothing to stop. Units and axes are those of hands.js; the person looks to +z, the right hand is at -x.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hands.js')); else root.Arms = factory(root.Hands);
})(typeof self !== 'undefined' ? self : this, function (Hands) {
'use strict';
const { add, sub, dot, len, unit, cross, rot, inv, lerp, clamp } = Hands.vec, PI = Math.PI, RAD = PI / 180, DEG = 180 / PI, flip = p => [-p[0], p[1], p[2]], flipQ = q => [q[0], -q[1], -q[2], q[3]];
/** the body of somebody at a table: the shoulder of R, the two bones, the table top at 0. Sit somebody lower or closer, and no trick can be done: the elbows go under the table and the wrists break */
const BODY = { shoulder: [-1.42, 2.42, -2.12], up: 1.65, fore: 1.8, low: [0, -.5, -2.12], edge: -1.3, sleeve: [.36, .27] };
/** what a joint can do, in degrees. flex: the palm to the forearm, back: the back of the hand to it, thumb / little: sideways; in: the palm turns down and on, out: it turns up; bend: the elbow */
const CAN = { flex: 62, back: 58, thumb: 22, little: 34, in: 88, out: 92, bend: [12, 142] };
/** thick bodies [from, to, radius] that an arm does not go through, in the frame of the trunk */
const TRUNK = [[[0, 1.6, -2.12], [0, .1, -2.12], .86], [[-.55, 2.2, -2.12], [.55, 2.2, -2.12], .62]], HEAD = [[0, 4.05, -1.95], [0, 4.9, -1.95], .8];
const OUT = unit([-1, -.55, 0]); // an elbow hangs out and down
const seg = (a, b, c, d) => { const u = sub(b, a), v = sub(d, c), w = sub(a, c), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), F = A * C - B * B; let s = F > 1e-9 ? clamp((B * E - C * D) / F) : 0, t = clamp((B * s + E) / (C || 1)); s = clamp((B * t - D) / (A || 1)); return len(sub(add(a, u, s), add(c, v, t))); };
/** where a point of the trunk is when the body leans: { lean, turn, roll, x, y, z } */
const turned = (B = {}) => { const [x, y, z] = [B.lean || 0, B.turn || 0, B.roll || 0], c = [x, y, z].map(v => Math.cos(v / 2)), s = [x, y, z].map(v => Math.sin(v / 2)), q = [s[0] * c[1] * c[2] + c[0] * s[1] * s[2], c[0] * s[1] * c[2] - s[0] * c[1] * s[2], c[0] * c[1] * s[2] - s[0] * s[1] * c[2], c[0] * c[1] * c[2] + s[0] * s[1] * s[2]]; return v => add(add(rot(q, sub(v, BODY.low)), BODY.low), [B.x || 0, B.y || 0, B.z || 0]); };
/** The angles of an arm of R. h: { p, q } the wrist, S the shoulder, E the elbow */
function angles(h, S, E) {
  const u = unit(sub(E, S)), f = unit(sub(h.p, E)), d = rot(inv(h.q), f), bend = Math.acos(clamp(dot(u, f), -1, 1)); // d: how the forearm comes, seen from the hand; straight is [0, 0, 1]
  const flat = v => sub(v, f.map(x => x * dot(v, f))), up = flat(u.map(v => -v)), th = flat(rot(h.q, [1, 0, 0])), L = len(up) * len(th); // the thumb looks up in the middle of the turn
  return { flex: Math.atan2(d[1], Math.max(1e-6, d[2])) * DEG + (d[2] < 0 ? 90 * Math.sign(d[1] || 1) : 0), side: Math.asin(clamp(d[0], -1, 1)) * DEG, turn: L > 1e-6 ? Math.atan2(dot(cross(up, th), f), dot(up, th)) * DEG : 0, bend: bend * DEG, loose: 1 - clamp(Math.sin(bend) / .35) };
}
/** by how many degrees the joints are over what they can do: { wrist, turn, elbow } */
function over(a) {
  const x = a.flex / (a.flex > 0 ? CAN.flex : CAN.back), y = a.side / (a.side > 0 ? CAN.little : CAN.thumb), r = Math.hypot(x, y), t = a.turn > 0 ? a.turn - CAN.out : -a.turn - CAN.in;
  return { wrist: r > 1 ? Math.hypot(a.flex, a.side) * (1 - 1 / r) : 0, turn: Math.max(0, t - 60 * a.loose), elbow: Math.max(0, CAN.bend[0] - a.bend, a.bend - CAN.bend[1]), ease: r * r + (a.turn / 90) ** 2 };
}
/** how deep the forearm is in the table: its top is at 0, its edge at EDGE; behind the edge an elbow may hang */
const under = (E, W) => { let m = 0; for (let i = 0; i <= 5; i++) { const k = i / 6, p = add(E, sub(W, E), k), r = lerp(BODY.sleeve[0], BODY.sleeve[1], k), dz = Math.max(0, BODY.edge - p[2]); m = Math.max(m, r - (p[1] > 0 ? Math.hypot(p[1], dz) : dz > 0 ? dz : p[1])); } return m; };
/** The elbow for a hand. h: { p, q } of either side, o: { body, swing: the elbow is there and nowhere else } -> { S, E, angles, over, cost, reach: how far the hand is out of reach } */
function solve(h, side = 'R', o = {}) {
  const L = side === 'L', to = L ? flip : v => v, g = L ? { p: flip(h.p), q: flipQ(h.q) } : h, place = turned(o.body), S = to(place(L ? flip(BODY.shoulder) : BODY.shoulder)), up = BODY.up, fo = BODY.fore, w = sub(g.p, S), D = len(w), lo = Math.sqrt(up * up + fo * fo + 2 * up * fo * Math.cos(CAN.bend[1] * RAD)), hi = Math.sqrt(up * up + fo * fo + 2 * up * fo * Math.cos(CAN.bend[0] * RAD)), reach = Math.max(0, D - hi, lo - D), d = clamp(D, lo, hi), n = unit(w), a = (up * up - fo * fo + d * d) / (2 * d), r = Math.sqrt(Math.max(0, up * up - a * a));
  const e1 = unit(sub(OUT, n.map(v => v * dot(n, OUT)))), e2 = cross(n, e1), trunk = o.trunk || TRUNK.map(([a, b, c]) => [to(place(a)), to(place(b)), c]);
  const at = t => { const E = add(add(S, n, a), add(e1.map(v => v * Math.cos(t)), e2, Math.sin(t)), r), A = angles(g, S, E), v = over(A), low = under(E, g.p), high = Math.max(0, E[1] - S[1] - .5), body = trunk.reduce((m, [x, y, c]) => Math.max(m, c + .3 - seg(add(E, sub(g.p, E), .02), g.p, x, y)), 0), inside = Math.max(0, E[0] - S[0] - .45);
    return { S, E, A, v, low, high, body, inside, cost: .02 * v.ease + (v.wrist / 6) ** 2 + (v.turn / 8) ** 2 + (low * 8) ** 2 + (high * 5) ** 2 + (body * 8) ** 2 + (inside * 5) ** 2 + .02 * (1 - Math.cos(t)) }; };
  let best = null, bt = 0; if (o.swing != null) best = at(bt = o.swing); else for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * PI, x = at(t); if (!best || x.cost < best.cost) { best = x; bt = t; } } if (o.swing == null) for (let st = .13; st > .002; st *= .5) for (const s of [-1, 1]) { const x = at(bt + s * st); if (x.cost < best.cost) { best = x; bt += s * st; } }
  return { ...best, S: to(best.S), E: to(best.E), swing: bt > PI ? bt - 2 * PI : bt, angles: best.A, over: best.v, reach, cost: best.cost + (reach * 12) ** 2 };
}
/** A hand as the arm feels it: { p, swing of the elbow, turn of the forearm, flex and side of the wrist } */
const read = (h, side = 'R', body) => { const a = solve(h, side, { body, swing: h.swing }); return { p: h.p, swing: a.swing, turn: a.angles.turn, flex: a.angles.flex, side: a.angles.side }; };
/** and back: the hand that such an arm has. What joints can do is a convex set, so whatever lies between two possible arms is possible too: move a hand like this and its wrist cannot break on the way */
function write(x, side = 'R', body) {
  const L = side === 'L', to = L ? flip : v => v, P = to(x.p), S = to(turned(body)(L ? flip(BODY.shoulder) : BODY.shoulder)), { up, fore } = BODY, w = sub(P, S), d = clamp(len(w), .3, up + fore - .02), n = unit(w), a = (up * up - fore * fore + d * d) / (2 * d), r = Math.sqrt(Math.max(0, up * up - a * a)), e1 = unit(sub(OUT, n.map(v => v * dot(n, OUT)))), e2 = cross(n, e1), E = add(add(S, n, a), add(e1.map(v => v * Math.cos(x.swing)), e2, Math.sin(x.swing)), r);
  const f = unit(sub(P, E)), u = unit(sub(E, S)), top = unit(sub(f.map(v => v * dot(u, f)), u)), t = x.turn * RAD, F = x.flex * RAD, Z = x.side * RAD, th = add(top.map(v => v * Math.cos(t)), cross(f, top), Math.sin(t)), X = add(f.map(v => v * Math.sin(Z)), th, Math.cos(Z)), g = sub(f, X.map(v => v * Math.sin(Z))).map(v => v / Math.cos(Z)), y = cross(g, X), Y = add(y.map(v => v * Math.cos(F)), g, Math.sin(F)), q = Hands.quat(X, Y, cross(X, Y)); return { p: x.p, q: L ? flipQ(q) : q, E: to(E) };
}
/** what stands on the table of table.js: the mug, its saucer, the box of the deck. A hand goes round them */
const THINGS = [{ p: [-1.86, 0, 2.35], can: [.42, .88] }, { p: [-1.86, 0, 2.35], can: [.68, .13] }, { p: [1.98, 0, 1.75], turn: .26, box: [.39, .33, .54] }];
/** how far a point is from a thing that stands on the table: { p: the middle of its foot, turn, box: [half, height, half] } or { p, can: [radius, height] } */
const gapOf = (o, w) => { let x = w[0] - o.p[0], z = w[2] - o.p[2]; const y = w[1] - o.p[1]; if (o.turn) { const c = Math.cos(o.turn), s = Math.sin(o.turn); [x, z] = [x * c - z * s, x * s + z * c]; } const h = o.can ? o.can[1] : o.box[1], d = o.can ? [Math.hypot(x, z) - o.can[0], y - h] : [Math.abs(x) - o.box[0], y - h, Math.abs(z) - o.box[2]]; return Math.hypot(...d.map(v => Math.max(0, v))) + Math.min(0, Math.max(...d)); };
/** What in a pose is not possible: [{ what, by, side }]. s: { R, L: hands, body, solids and gapTo: the cards, things: what stands on the table }. An empty list is a pose a person can take */
const NEAR = { wrist: 1.5, turn: 3, elbow: 1.5, reach: .012, table: .05, body: .06, hands: .055, arms: .06, cards: .072, touch: .16, air: 0, things: .04 };
function faults(s, strict = 1) {
  const out = [], A = {}, put = (what, by, side) => { if (by > NEAR[what] * strict) out.push({ what, by: +by.toFixed(3), side }); };
  for (const c of ['R', 'L']) { const h = s[c], a = A[c] = solve(h, c, { body: s.body, swing: h.swing }); put('wrist', a.over.wrist, c); put('turn', a.over.turn, c); put('elbow', a.over.elbow, c); put('reach', a.reach, c); put('body', a.body, c); put('table', a.low, c); put('touch', h.miss || 0, c); a.rods = Hands.rods({ ...h, arm: a.E }, c); put('table', Math.max(...a.rods.map(r => -Math.min(r.a[1], r.b[1]) + r.r * .5)), c); }
  for (const k of s.solids || []) for (const c of ['R', 'L']) put('cards', Math.max(...A[c].rods.map(r => [0, .25, .5, .75, 1].reduce((m, u) => Math.max(m, r.r - s.gapTo(k, add(r.a, sub(r.b, r.a), u))), 0))), c);
  for (const o of s.things || []) for (const c of ['R', 'L']) { let m = 0; const P = s[c].p, l = len(sub(P, o.p)); if (l < 4) for (const r of A[c].rods) for (const u of [0, .5, 1]) m = Math.max(m, r.r - gapOf(o, add(r.a, sub(r.b, r.a), u))); if (l < 4) for (const u of [.4, .7, 1]) m = Math.max(m, .3 - gapOf(o, add(A[c].E, sub(P, A[c].E), u))); put('things', m, c); }
  put('air', s.loose || 0, 'R');
  put('hands', Hands.clash(A.R.rods, A.L.rods).deep, 'R'); put('arms', .52 - seg(A.R.E, s.R.p, A.L.E, s.L.p), 'R'); for (const [x, y] of [['R', 'L'], ['L', 'R']]) put('arms', Math.max(...A[x].rods.map(r => r.r + .27 - seg(r.a, r.b, A[y].E, add(s[y].p, sub(A[y].E, s[y].p), .12)))), x); return out;
}
const PARTS = ['lean', 'turn', 'roll', 'x', 'y', 'z'], between = (a, b, k) => Object.fromEntries(PARTS.map(c => [c, lerp(a[c] || 0, b[c] || 0, k)]));
/** The body gives way to the hands. A feeling may throw the trunk so far that a wrist in the middle of a trick could not follow: there the body moves less, and comes to it and out of it slowly.
 * n moments, act(i) -> the state with the body it would like, sit: the body in which everything is possible -> i (may be a fraction) -> the body it gets */
function giveWay(n, act, sit) {
  const k = Array(n).fill(1); for (let i = 0; i < n; i++) { const s = act(i), ok = a => !faults({ ...s, body: between(sit, s.body, a) }, .8).length; while (k[i] > 0 && !ok(k[i])) k[i] = Math.max(0, k[i] - .25); }
  for (let i = 1; i < n; i++) k[i] = Math.min(k[i], k[i - 1] + .06); for (let i = n - 2; i >= 0; i--) k[i] = Math.min(k[i], k[i + 1] + .06);
  return (x, body) => { x = clamp(x, 0, n - 1); const i = Math.min(n - 2, Math.floor(x)), v = lerp(k[i], k[i + 1], x - i); return between(sit, body, Math.min(v, Hands.vec.smooth(v))); };
}
/** The gate: a pose that no person can take does not become a picture */
function gate(s, where = '') { const bad = faults(s, 1.1); if (bad.length) throw new Error(`arms: ${where ? where + ': ' : ''}the ${bad[0].side === 'R' ? 'right' : 'left'} arm cannot do it: ${bad.map(b => `${b.what} by ${b.by}`).join(', ')}`); return s; }
return { giveWay, gate, gapOf, THINGS, read, write, BODY, CAN, TRUNK, HEAD, NEAR, angles, over, solve, faults, turned, seg };
});
