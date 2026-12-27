// The search behind hold.mjs (63-hands.md): a hold and a way of a hand are found, not drawn by eye.
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), H = need('../runtime/hands.js'), A = need('../runtime/arms.js'), V = H.vec, { add, sub, rot, inv, len } = V;

/** The smallest cost(x), by a cloud of guesses that learns its own shape (CMA-ES). x0: where to begin, sd: how far each number may well be from it.
 * Options: ms time, seed, spread of the first cloud, min: stop at this cost. -> { x, cost, first, evals } */
export function search(cost, x0, sd, { ms = 20000, seed = 1, spread = .5, min = -Infinity } = {}) {
  let r = seed * 7919 + 3; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.28318 * rnd()), N = x0.length, end = Date.now() + ms, row = v => Array(N).fill(v);
  const lam = 4 + Math.floor(3 * Math.log(N)), mu = lam >> 1, W = Array.from({ length: mu }, (_, i) => Math.log(mu + .5) - Math.log(i + 1)), sw = W.reduce((a, b) => a + b), w = W.map(v => v / sw), me = 1 / w.reduce((a, b) => a + b * b, 0);
  const cs = (me + 2) / (N + me + 5), ds = 1 + cs, cc = (4 + me / N) / (N + 4 + 2 * me / N), c1 = 2 / ((N + 1.3) ** 2 + me), cm = Math.min(1 - c1, 2 * (me - 2 + 1 / me) / ((N + 2) ** 2 + me)), chi = Math.sqrt(N) * (1 - 1 / (4 * N));
  let m = x0.slice(), s = spread, ps = row(0), pc = row(0), C = x0.map((_, i) => x0.map((_, j) => +(i === j))), L = C.map(a => a.slice()), g = 0, evals = 1; const first = cost(x0); let best = [first, x0.slice()];
  while (Date.now() < end && s > 1e-4 && best[0] > min) {
    const P = []; for (let k = 0; k < lam; k++) { const z = x0.map(gauss), y = L.map((q, i) => { let v = 0; for (let j = 0; j <= i; j++) v += q[j] * z[j]; return v; }), x = m.map((a, i) => a + s * sd[i] * y[i]); P.push([cost(x), z, y, x]); evals++; } P.sort((a, b) => a[0] - b[0]); if (P[0][0] < best[0]) best = [P[0][0], P[0][3]];
    const mean = n => m.map((_, i) => w.reduce((q, a, k) => q + a * P[k][n][i], 0)), zm = mean(1), ym = mean(2); m = m.map((a, i) => a + s * sd[i] * ym[i]); ps = ps.map((a, i) => (1 - cs) * a + Math.sqrt(cs * (2 - cs) * me) * zm[i]);
    const np = Math.hypot(...ps), hs = np / Math.sqrt(1 - (1 - cs) ** (2 * ++g)) < (1.4 + 2 / (N + 1)) * chi ? 1 : 0; pc = pc.map((a, i) => (1 - cc) * a + hs * Math.sqrt(cc * (2 - cc) * me) * ym[i]);
    for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { let q = 0; for (let k = 0; k < mu; k++) q += w[k] * P[k][2][i] * P[k][2][j]; C[i][j] = (1 - c1 - cm) * C[i][j] + c1 * pc[i] * pc[j] + cm * q; } s *= Math.exp(cs / ds * (np / chi - 1));
    if (g % 4 === 0) for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { let q = C[i][j]; for (let k = 0; k < j; k++) q -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(q, 1e-14)) : q / L[j][j]; }
  }
  return { x: best[1], cost: best[0], first, evals };
}

const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g], turn = ([x, y, z]) => { const l = Math.hypot(x, y, z), s = l > 1e-9 ? Math.sin(l / 2) / l : .5; return [x * s, y * s, z * s, Math.cos(l / 2)]; };
/** how far a point is from a thing, in its own axes: { box: [half, half, half] }, { can: [radius, half of its height] }, { ball: radius } */
export const gapIn = (o, w) => { if (o.ball) return len(w) - o.ball; const d = o.can ? [Math.hypot(w[0], w[2]) - o.can[0], Math.abs(w[1]) - o.can[1]] : w.map((v, i) => Math.abs(v) - o.box[i]); return Math.hypot(...d.map(v => Math.max(0, v))) + Math.min(0, Math.max(...d)); };
const outIn = (o, w) => { const e = 1e-4, g = [0, 1, 2].map(i => { const a = w.slice(), b = w.slice(); a[i] += e; b[i] -= e; return gapIn(o, a) - gapIn(o, b); }); return V.unit(g); }, onto = (o, w) => { for (let i = 0; i < 4; i++) w = sub(w, outIn(o, w), gapIn(o, w)); return w; };
const strain = (n, x) => { const C = n ? H.CAN.f : H.CAN.t; let c = 0; x.forEach((v, i) => c += 40 * (Math.max(0, C[i][0] - v) ** 2 + Math.max(0, v - C[i][1]) ** 2)); return n ? c + .12 * x[1] ** 2 + .25 * (x[3] - .55 * x[2]) ** 2 + .3 * Math.max(0, x[0] - 1.1) ** 2 + .1 * Math.max(0, x[2] - 1.2) ** 2 : c + .08 * x.reduce((a, v) => a + v * v, 0); };

/** Checks a job in words: [] is fine */
export function problems(job) {
  const out = [], T = job && job.thing; if (!T || [T.box, T.can, T.ball].filter(Boolean).length !== 1) return ['"thing" is one of { "box": [half, half, half] }, { "can": [radius, half of the height] }, { "ball": radius }, with "p": where its middle is']; if (!Array.isArray(T.p)) out.push('"thing.p" is where the middle of the thing is, [x, y, z]; the table top is at 0');
  if (!Array.isArray(job.touch) || job.touch.length !== 5 || !job.touch.some(Boolean)) out.push('"touch" is five places on the thing in its own axes: thumb, index, middle, ring, little; null for a finger that does not hold'); if (job.side && !'RL'.includes(job.side)) out.push('"side" is R or L'); if (job.start && !H.SHAPES[job.start]) out.push(`"start" is one of ${Object.keys(H.SHAPES).join(', ')}`); return out;
}
/** A hold that a living hand can have. job: { thing, side, touch, slide: how far a finger may move from its place .12, start: a shape, body } -> { p, q, touch, out, shape, faults, cost, local: the wrist in the axes of the thing } */
export function findHold(job, { ms = 20000, seed = 1 } = {}) {
  const bad = problems(job); if (bad.length) throw new Error('hold: ' + bad.join('; ')); const T = { q: [0, 0, 0, 1], ...job.thing }, side = job.side || 'R', L = side === 'L', flip = v => [-v[0], v[1], v[2]], thing = L ? { ...T, p: flip(T.p), q: [T.q[0], -T.q[1], -T.q[2], T.q[3]] } : T, want = job.touch.map(v => v && (L ? flip(v) : v)), slide = job.slide ?? .12, S = H.shape(job.start || 'cup'), body = job.body || { lean: .07 }, bodyR = L ? { ...body, turn: -(body.turn || 0), roll: -(body.roll || 0), x: -(body.x || 0) } : body;
  const world = v => add(rot(thing.q, v), thing.p), used = want.map((v, i) => v ? i : -1).filter(i => i >= 0), mid = used.reduce((a, i) => add(a, want[i], 1 / used.length), [0, 0, 0]);
  // the wrist, its turn, the joints, where each finger went along the surface
  const read = v => ({ p: v.slice(0, 3), r: v.slice(3, 6), t: v.slice(6, 10), f: [0, 1, 2, 3].map(i => v.slice(10 + i * 4, 14 + i * 4)), u: v.slice(26) }), base = [0, 0, 0, 1];
  const spots = o => want.map((v, i) => { if (!v) return null; const k = used.indexOf(i) * 3, w = onto(thing, add(v, o.u.slice(k, k + 3))); return { w, n: outIn(thing, w), far: len(sub(w, v)) }; });
  const cost = v => {
    const o = read(v), q = mul(turn(o.r), base), h = { p: o.p, q, shape: { t: o.t, f: o.f } }, a = A.solve(h, 'R', { body: bodyR }), home = w => rot(inv(q), sub(w, o.p)); let c = a.cost + 1.2 * a.over.ease; if (!(c < 1e6)) return 1e6;
    spots(o).forEach((s, i) => { const x = i ? o.f[i - 1] : o.t; c += strain(i, x); if (!s) return; const at = world(s.w), n = rot(thing.q, s.n); c += 90 * len(sub(H.padOf(i, x, 0), home(at))) ** 2 + 45 * len(sub(H.coreOf(i, x), home(add(at, n, H.rad(i) * 1.06)))) ** 2 + 200 * Math.max(0, s.far - slide) ** 2 + .5 * s.far ** 2; });
    for (let i = 1; i < 4; i++) c += .5 * (o.f[i][0] - o.f[i - 1][0]) ** 2 + .3 * (o.f[i][2] - o.f[i - 1][2]) ** 2;
    for (const r of H.rods(h, 'R')) { for (const u of [0, .33, .66, 1]) c += 60 * Math.max(0, r.r - gapIn(thing, rot(inv(thing.q), sub(add(r.a, sub(r.b, r.a), u), thing.p))) - .005) ** 2; c += 60 * (Math.max(0, .02 + r.r - r.a[1]) ** 2 + Math.max(0, .02 + r.r - r.b[1]) ** 2); } return c;
  };
  let best = null; const around = [[0, 0, 0], [0, 0, -1.5], [0, 0, 1.5], [-.6, 0, 0], [0, -.9, -.8], [0, 0, 3]]; around.forEach((r, i) => { const from = add(world(mid), rot(turn(r), [0, .25, -.8])), x0 = [...from, ...r, ...S.t, ...S.f.flat(), ...used.flatMap(() => [0, 0, 0])], sd = [...Array(3).fill(.3), ...Array(3).fill(.5), ...Array(20).fill(.35), ...used.flatMap(() => [.06, .06, .06])], b = search(cost, x0, sd, { ms: ms / around.length, seed: seed + i }); if (!best || b.cost < best.cost) best = b; });
  const o = read(best.x), q = mul(turn(o.r), base), g = spots(o), back = v => L ? flip(v) : v, h = { p: back(o.p), q: L ? [q[0], -q[1], -q[2], q[3]] : q, shape: { t: o.t, f: o.f }, touch: g.map(s => s && back(world(s.w))), out: g.map(s => s && back(rot(thing.q, s.n))) }, solved = H.solve(h, side), other = { p: [L ? -2.4 : 2.4, .6, -.4], q: [0, 0, 0, 1], shape: 'relaxed' };
  const faults = A.faults({ [side]: { ...h, miss: solved.miss }, [L ? 'R' : 'L']: other, body, solids: [T], gapTo: (k, w) => gapIn(k, rot(inv(k.q), sub(w, k.p))) }).filter(f => f.side === side), round = v => Array.isArray(v) ? v.map(round) : typeof v === 'number' ? +v.toFixed(4) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v;
  return { ...round({ ...h, miss: solved.miss, cost: best.cost, local: { w: rot(inv(T.q), sub(h.p, T.p)), q: mul(inv(T.q), h.q) } }), faults };
}

/** Every trick of the kit, ten moments in a frame: { piece: { moments, bad, worst: { "wrist R": [by, frame] } } } */
export function checkTricks(names, step = .1) {
  const T = need('../runtime/tricks.js'), out = {}; for (const [k, P] of Object.entries(T.PIECES)) { if (names && names.length && !names.includes(k)) continue; const o = out[k] = { moments: 0, bad: 0, worst: {} }; for (let i = 0; i * step <= P.dur + 1e-6; i++) { const f = i * step, F = A.faults({ ...T.pieceAt(P, f), body: T.SIT }); o.moments++; if (F.length) o.bad++; for (const x of F) { const n = `${x.what} ${x.side}`; if (!o.worst[n] || x.by > o.worst[n][0]) o.worst[n] = [x.by, +f.toFixed(1)]; } } } return out;
}
