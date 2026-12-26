// The performance taken from a video by render/motion.mjs, played by a character of the kit: spec "motion": { "her": "motion.json" }, then "act": "her" at somebody of the block play (57-mimic.md).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mimic.js')); else root.Motion = factory(root.Mimic);
})(typeof self !== 'undefined' ? self : this, function (Mimic) {
'use strict';
const D = 180 / Math.PI, clips = new Map(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a) || 1e-6, unit = a => { const l = len(a); return a.map(v => v / l); }, mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const set = all => { for (const [n, m] of Object.entries(all || {})) clips.set(n, m); }, has = n => clips.has(n);
const num = (a, q) => { if (!a) return 0; const i = clamp(Math.floor(q), 0, a.length - 1), j = Math.min(a.length - 1, i + 1); return a[i] + (a[j] - a[i]) * clamp(q - i); };
/** What the actor does at second t of the clip: muscles of the face, the head in degrees, the trunk and the directions of the arms and the legs. Left is the left of the picture */
function at(name, t) {
  const m = clips.get(name); if (!m) throw new Error(`motion: no performance "${name}" (${[...clips.keys()].join(', ') || 'the spec has no "motion"'})`); const q = (t - (m.from || 0)) * m.fps, out = {};
  if (m.head) { out.face = Mimic.real(Object.fromEntries(Object.entries(m.face).map(([k, a]) => [k, num(a, q)])), m.rest); out.head = { yaw: num(m.head.yaw, q), pitch: num(m.head.pitch, q), roll: num(m.head.roll, q) }; }
  if (m.body && m.body.shoulderL) {
    const P = n => { const w = m.body[n].world; return [num(w[0], q), -num(w[1], q), -num(w[2], q)]; }, sl = P('shoulderR'), sr = P('shoulderL'), hip = mid(P('hipL'), P('hipR')), top = mid(sl, sr), up = unit(sub(top, hip)), across = sub(sr, sl), face = Math.atan2(-across[2], Math.abs(across[0]) + .02), c = Math.cos(face), s = Math.sin(face), turn = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c], u = turn(up); out.trunk = { face: face * D, bend: Math.atan2(u[2], u[1]) * D, lean: Math.atan2(u[0], u[1]) * D };
    const limb = (a, b, e) => { const A = P(a), B = P(b), C = P(e); return [unit(turn(sub(B, A))), unit(turn(sub(C, B)))]; }; out.arms = [limb('shoulderR', 'elbowR', 'wristR'), limb('shoulderL', 'elbowL', 'wristL')]; out.legs = [limb('hipR', 'kneeR', 'ankleR'), limb('hipL', 'kneeL', 'ankleL')]; out.seen = m.body.wristL.seen ? [num(m.body.wristR.seen, q), num(m.body.wristL.seen, q)] : [1, 1];
  }
  return out;
}
/** Somebody `w` of a play with "act": the tracks of the spec are added to the performance. reach: { at: the right shoulder, len: [arm, forearm] } of the body that plays */
function perform(w, s, t, reach) {
  const A = typeof w.act === 'string' ? { of: w.act } : w.act, p = at(A.of, t + (A.from || 0)), use = A.use || ['face', 'head', 'trunk', 'arms'], o = { ...s }, k = n => (A.amount && A.amount[n]) ?? (typeof A.amount === 'number' ? A.amount : 1);
  if (use.includes('face') && p.face) { for (const [n, v] of Object.entries(p.face)) if (typeof v === 'number') o[n] = (s[n] || 0) + v * k('face'); o.shut = p.face.shut; o.look = [0, 1].map(i => p.face.look[i] * k('look') + ((s.look || [0, 0])[i])); o.blink = s.blink || 0; o.real = true; }
  if (use.includes('head') && p.head) for (const n of ['yaw', 'pitch', 'roll']) o[n] = (s[n] || 0) + p.head[n] * k('head'); o.headFree = use.includes('head');
  if (use.includes('trunk') && p.trunk) { for (const n of ['face', 'bend', 'lean']) o[n] = (s[n] || 0) + p.trunk[n] * k('trunk'); if (A.lie) { o.rollAll = (s.rollAll || 0) - p.trunk.lean * k('trunk'); o.lean = s.lean || 0; } }
  if (use.includes('arms') && p.arms && reach) [['left', 'elbowL', -1], ['right', 'elbowR', 1]].forEach(([side, el, q], i) => { if (s[side]) return; const q0 = -(o.rollAll || 0) / D, flat = v => [v[0] * Math.cos(q0) - v[1] * Math.sin(q0), v[0] * Math.sin(q0) + v[1] * Math.cos(q0), v[2]], [u, f] = p.arms[i].map(flat), S = [q * reach.at[0], reach.at[1], reach.at[2]]; o[side] = S.map((v, j) => v + u[j] * reach.len[0] * .98 + f[j] * reach.len[1] * .98); o[el] = u; });
  return o;
}
return { set, has, at, perform };
});
