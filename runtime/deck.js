// A deck of cards that bends (63-hands.md): fifty-two sheets of card, each with its own curve, its own flight and its own place in the pack; tricks as functions of
// time, and holds: how a hand of hands.js takes a pack so that every finger lies on an edge. Pure math; Deck.build makes one mesh of it for Three.js.
//
//   const deck = Deck.build(THREE, scene, { back: '#b3202f' }); deck.set(cards)              cards: 52 x { p, q, k, x0, side, twist }
//   const s = Deck.riffle({ fall: .4, bend: 1.2, gap: .46, at: [0, 0, .5] })                 -> { cards, R: pack, L: pack }
//   R.set({ ...Deck.hold('over', s.R, 'R'), arm })                                           a hand on the pack
//
// One unit is the length of a card. A card lies along its own x, its back is +y. The table is y = 0, the player sits at -z, the viewer is at +z.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hands.js'), require('./arms.js')); else root.Deck = factory(root.Hands, root.Arms);
})(typeof self !== 'undefined' ? self : this, function (Hands, Arms) {
'use strict';
const N = 52, WIDTH = .71, TH = .0046, HALF = N / 2, PI = Math.PI, { add, sub, dot, len, unit, cross, rot, inv, lerp, clamp, smooth, step } = Hands.vec, ID = [0, 0, 0, 1];
const mul = (a, b, ...r) => { const q = [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; return r.length ? mul(q, ...r) : q; };
const qx = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qy = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qz = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function slerp(a, b, k) { let d = a.reduce((s, v, i) => s + v * b[i], 0); const g = d < 0 ? -1 : 1; d *= g; let u = 1 - k, v = k; if (d < .9995) { const o = Math.acos(d), n = Math.sin(o); u = Math.sin((1 - k) * o) / n; v = Math.sin(k * o) / n; } const q = a.map((x, i) => x * u + b[i] * g * v), l = Math.hypot(...q); return q.map(x => x / l); }
/** the turn that takes x to `along` and y as near as it can to `up` */
function facing(along, up) { const x = unit(along), z = unit(cross(x, up)), y = cross(z, x); return Hands.quat(x, y, z); }
const noise = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

// ---------------------------------------------------------------- one card
const card = (p, q = ID, o = {}) => ({ p, q, k: 0, x0: 0, side: 0, twist: 0, ...o });
/** where a point of the card is: s -.5..+.5 along it, z across it, y above it. k: the curve; it is flat up to x0 on one side (side -1 or 1: only that side bends, 0: both); twist: one long edge rises more */
function on(c, s, z, y = 0) {
  let u = s - c.x0, x = u, h = 0, a = 0; const k = c.k * (1 + c.twist * z / WIDTH); if (Math.abs(k) > 1e-4 && (!c.side || u * c.side > 0)) { a = k * u; x = Math.sin(a) / k; h = (1 - Math.cos(a)) / k; }
  return add(rot(c.q, [c.x0 + x - Math.sin(a) * y, h + Math.cos(a) * y, z]), c.p);
}
/** the way out of the back of a card at s */
const upAt = (c, s, z = 0) => unit(sub(on(c, s, z, 1), on(c, s, z, 0)));
/** how far a point is from a pack, curved or not; less than 0: inside of it. A pack is as hard as a brick for a hand: Arms.faults asks here */
function gapTo(k, w) {
  const v = rot(inv(k.q), sub(w, k.p)); let [x, y, z] = v; const c = (k.k || 0) * (1 + (k.twist || 0) * z / WIDTH), x0 = k.x0 || 0; if (Math.abs(c) > 1e-3 && (!k.side || (x - x0) * k.side > 0)) { const X = x - x0, Y = 1 / c - y, g = Math.sign(c); y = 1 / c - g * Math.hypot(X, Y); x = x0 + Math.atan2(X * g, Y * g) / c; }
  const d = [Math.abs(x) - (k.half || .5), Math.max(-y, y - k.h), Math.abs(z) - WIDTH / 2], o = Math.hypot(...d.map(q => Math.max(0, q))); return o > 0 ? o : Math.max(...d);
}
/** a pack: cards a..b, its bottom centre, its turn, its curve. A pack in a hand is never perfectly square */
function pack(cards, a, b, p, q = ID, o = {}) { const n = b - a, loose = o.loose ?? .004; for (let i = 0; i < n; i++) cards[a + i] = card(add(p, rot(q, [noise(a + i) * loose + (o.lean || 0) * (i / n - .5), (i + .5) * TH, noise(a + i, 1) * loose + (o.slope || 0) * (i / n - .5)])), loose ? mul(q, qy(noise(a + i, 2) * loose * .8)) : q, { k: o.k || 0, x0: o.x0 || 0, side: o.side || 0, twist: o.twist || 0 }); return { p, q, h: n * TH, a, b, cards, k: o.k || 0, x0: o.x0 || 0, side: o.side || 0, twist: o.twist || 0 }; }

// ---------------------------------------------------------------- tricks. Every one gives { cards, R, L }: the packs that the hands hold
/** When a card of a riffle comes down, 0..1 of the fall: by ones, by twos, by threes, from both hands by turns */
const LANDS = (() => { const t = []; let x = 0; for (let i = 0; i < N; i++) { x += i % 7 === 3 ? 1.9 : i % 5 === 2 ? .35 : 1; t.push(x); } return t.map(v => v / x * .94); })();
/** Two packs end to end; the inner ends are bent up and let go card by card. fall 0..1, bend: the curve, gap: half of the distance of the middles (.5: end to end), yaw: the inner corners meet */
function riffle({ fall = 0, bend = 1.2, gap = .45, at = [0, 0, .5], yaw = .1, x0 = -.12, lift = [0, 0] }) {
  const cards = [], out = {}, L = { R: [], L: [] }; let down = [0, 0]; for (let i = 0; i < N; i++) if (LANDS[i] < fall) down[i % 2]++;
  for (const s of [0, 1]) { const m = s ? 1 : -1, q = qy(m * yaw), p = [at[0] + m * gap, at[1] + lift[s], at[2]]; let low = null;
    for (let j = 0; j < HALF; j++) { const own = 2 * j + s, i = s * HALF + j, t = clamp((fall - LANDS[own]) / .055), spring = t < 1 ? 1 - t * t : 0, kick = t >= 1 ? Math.max(0, 1 - (fall - LANDS[own] - .055) / .06) * .05 * Math.sin((fall - LANDS[own]) * 160) : 0, waiting = fall < LANDS[own], level = waiting ? down[0] + down[1] + (j - down[s]) + .5 : own + .5, spread = waiting ? (j - down[s]) * .0022 : 0;
      cards[i] = card(add(p, rot(q, [noise(i) * .005 - m * spread, level * TH, noise(i, 1) * .005])), mul(q, qy(noise(i, 2) * .006)), { k: (bend * spring + kick) * (1 + (waiting ? .05 * noise(i, 3) / (1 + j - down[s]) : 0)), x0: -m * x0, side: -m, twist: -.22 }); if (waiting && !low) low = cards[i]; }
    out[s ? 'L' : 'R'] = { p: [p[0], p[1] + 0, p[2]], q, h: (down[0] + down[1] + HALF - down[s]) * TH, low: low || cards[s * HALF + HALF - 1], top: cards[s * HALF + HALF - 1], k: 0, x0: 0, side: 0, twist: 0 }; }
  const n = down[0] + down[1], solids = n ? [{ p: at, q: ID, h: n * TH, k: 0, half: gap + .5 }] : []; for (const s of [0, 1]) if (down[s] < HALF) { const l = out[s ? 'L' : 'R'].low; out[s ? 'L' : 'R'].from = .4 - .1 * clamp(fall); out[s ? 'L' : 'R'].room = on(l, s ? -.4 : .4, 0)[1] - n * TH - at[1]; /* how much air is under the bent corner: a thumb needs some; without it the thumb is at the end */ solids.push({ ...l, p: add(l.p, rot(l.q, [0, -TH / 2, 0])), h: (HALF - down[s]) * TH }); }
  return { cards, ...out, solids };
}
/** The meshed deck stands up in an arch and falls together from the bottom card to the top. arch: the curve, fall 0..1, gap: how far the two halves still stand apart */
function bridge({ arch = 1, fall = 0, gap = 0, at = [0, 0, .5], y = 0 }) {
  const cards = []; let top = 0; for (let i = 0; i < N; i++) { const s = i % 2, m = s ? 1 : -1, j = (i - s) / 2, t = clamp((fall * (N + 9) - i) / 9), k = arch * (1 - t * t), half = .5 + gap, up = k > 1e-3 ? (1 - Math.cos(k * half)) / k : 0; if (i === N - 1) top = up; cards[s * HALF + j] = card([at[0] + m * gap + noise(i) * .004, at[1] + y + (i + .5) * TH + up + (t > 0 && t < 1 ? .012 * Math.sin(t * 9 + i) * (1 - t) : 0), at[2] + noise(i, 1) * .004], mul(ID, qy(noise(i, 2) * .006)), { k: -k, x0: -m * gap }); }
  const c = cards[N - 1], c2 = cards[HALF - 1], p = add(c.p, [0, -N * TH, 0]), own = { one: 1, p, q: ID, h: N * TH, k: c.k, x0: c.x0, side: 0, twist: 0 }; return { cards, R: { ...own, p: [c2.p[0], p[1], p[2]], x0: c2.x0, k: c2.k }, L: own, top, solids: [{ ...own, p: [at[0], p[1], p[2]], x0: 0, half: .5 + gap }] };
}
/** A stream of cards from one pack to another. from, to: { p, q }, go 0..1 (the share that has left; past 1 the last ones land), air: how many are in the air, sag: how the path hangs, fan: how unevenly they fly.
 *  The first to go is the lowest card of the giving pack; it lies at the bottom of the other. */
function stream({ from, to, go = 0, air = 10, sag = [0, .3, .1], squeeze = .5, curl = .9, spin = .1, swap = false }) {
  const cards = [], head = go * (N + air), gone = clamp(Math.floor(head) + 1, 0, N), left = N - gone, got = clamp(head - air, 0, N), press = squeeze * step(0, 6, left);
  const src = { ...from, h: Math.max(1, left) * TH, k: press, x0: 0, side: 0, twist: 0 }, dst = { ...to, h: Math.max(1, Math.floor(got)) * TH, k: to.k || 0, x0: 0, side: 0, twist: 0 };
  for (let i = 0; i < N; i++) {
    const id = swap ? i : i, f = clamp((head - i) / air), lag = f; if (head <= i) { const j = i - gone; cards[id] = card(add(from.p, rot(from.q, [noise(i) * .004, (Math.max(0, j) + .5) * TH, noise(i, 1) * .004])), from.q, { k: press }); continue; }
    const flat = card(add(to.p, rot(to.q, [noise(i) * .016, (i + .5) * TH, noise(i, 1) * .016])), mul(to.q, qy(noise(i, 2) * .03)), { k: to.k || 0 }); if (lag >= 1) { cards[id] = flat; continue; }
    // it leaves with the speed of the snap and is slowed by the air; the middle of the way hangs where sag puts it
    const u = lag, e = lerp(u, 1 - (1 - u) ** 1.6, .55), g = 1 - e, p0 = add(from.p, rot(from.q, [0, .5 * TH, 0])), m = add(add(mix(p0, flat.p, .5), sag), [noise(i, 4) * .035, noise(i, 5) * .03, noise(i, 6) * .03]), p = p0.map((v, c) => g * g * v + 2 * g * e * m[c] + e * e * flat.p[c]), wob = Math.sin(PI * u);
    cards[id] = card(p, mul(slerp(from.q, flat.q, smooth(u)), qx(noise(i, 7) * spin * wob), qy(noise(i, 8) * spin * .9 * wob), qz(noise(i, 9) * spin * wob)), { k: lerp(press, flat.k, smooth(u)) - curl * wob * (1 - .25 * u) + .12 * noise(i, 10) * wob, twist: noise(i, 11) * .35 * wob });
  }
  return { cards, from: src, to: dst, left, got, solids: [...(left ? [src] : []), ...(got >= 1 ? [dst] : [])] };
}

// ---------------------------------------------------------------- holds: where the hand is against a pack and what its fingers lie on. Written for R; the pack of L is seen in the mirror
// along: the hand lies along the pack, so the other hand takes it by the same end. w: the wrist against the middle of the pack [x, y, z]; t: the turn of the hand [yaw, pitch, roll]; f: for the thumb and the fingers [along, across, height 0 bottom .. 1 top] or null for a free one; bend: how the fingers are bent then. None of these numbers was made by eye: render/hold.mjs looks for a hold in which the pads touch from outside, nothing goes through anything and the wrist is at ease
const Z = WIDTH / 2, HOLDS = {
  over: { doc: 'from above by its own end: the thumb behind the near long edge, the index finger on the top, the middle one on the far edge, two are free. Two hands have room like this even on one pack', w: [-1.518, .242, -.762], t: [.677, .135, .059], f: [[-.459, -Z, .5], [-.113, .06, 1.02], [-.45, Z, .5], null, null], bend: { f: [[-.31, .3, .6, .09], [-.25, -.01, .83, .78], [-.16, .03, .69, .35], [-.1, .0, .65, .34]], t: [-.09, -.22, .6, -.45] } },
  riffle: { doc: 'the same, with the thumb at the bent inner corner', w: [-.796, .657, -.404], t: [.746, .064, -.241], f: ['low', [.037, Z, .5], [-.189, Z, .5], [-.41, Z, .5], null], bend: { f: [[.77, -.31, .57, .24], [.92, -.3, .89, .39], [1.2, -.3, .69, -.01], [1.16, .02, .68, .38]], t: [-.5, -.18, .26, .25] } },
  spring: { doc: 'the pack across the hand: the thumb on one short end, the fingers on the other', along: true, w: [-.558, .291, .509], t: [2.09, -.048, -.086], f: [[-.5, -.334, .4], [.5, -.305, .4], [.5, -.15, .4], [.5, .105, .4], [.5, .305, .4]], bend: { f: [[.34, -.3, .8, .41], [.37, -.09, 1.21, .64], [.48, -.14, 1.21, .58], [.62, .01, .88, .26]], t: [-.5, .74, .75, .91] } },
  raised: { doc: 'the same for a hand over the shoulder', along: true, w: [-.431, .13, .556], t: [2.195, -.341, -.167], f: [[-.5, -.334, .4], [.5, -.302, .4], [.5, -.103, .4], [.5, .101, .4], [.5, .305, .4]], bend: { f: [[.8, -.3, .68, .35], [.89, -.28, 1.03, .55], [1.02, -.24, .98, .49], [1.21, -.18, .68, .13]], t: [-.5, 1.12, .72, 1.02] } },
  tray: { doc: 'on the open palm; the thumb lies along its side', along: true, w: [-.596, -.11, -.039], t: [1.436, .027, 3.001], f: [null, null, null, null, null], bend: { f: [[.09, .01, .62, .34], [.1, .0, .62, .34], [.1, -.01, .62, .34], [.1, -.0, .62, .34]], t: [-.0, -.01, -.0, .0] } },
  frame: { doc: 'a card is shown: held by its low corner, the thumb in front, two fingers behind', along: true, w: [-.463, -.161, .566], t: [.073, -3.431, -.128], f: [[.442, -.22, 0], [-.298, -.22, 1.02], [-.452, -.18, 1.02], null, null], bend: { f: [[1.33, -.06, 1.47, .81], [1.43, -.09, 1.46, .79], [1.28, .11, 1.33, .71], [1.21, -.1, 1.27, .63]], t: [-.5, .92, .11, .06] } },
  arch: { doc: 'an arch in the air: the thumbs press on its top, the fingers carry the ends', w: [-1.188, .108, -.149], t: [.637, .404, .848], f: [[-.061, -.1, 1.02], [-.289, .2, 0], [-.477, .04, 0], null, null], bend: { f: [[.73, .02, 1.28, .7], [1.09, -.23, 1.26, .17], [1.08, .28, 1.39, .96], [1.01, -.01, 1.43, .71]], t: [-.37, .4, 1.07, -.43] } },
};
const mirrorQ = q => [q[0], -q[1], -q[2], q[3]], mirrorP = p => [-p[0], p[1], p[2]];
/** how high on the side of a pack a finger is: not lower than its own thickness, there is a table under the pack */
const rise = (x, h) => x > .01 && x < .99 ? Math.min(h, Math.max(x * h, .085)) : x * h;
/** the way out of a pack at a place [along, across, height] */
const outOf = (c, f) => f[2] > .99 ? upAt(c, f[0], f[1]) : f[2] < .01 ? upAt(c, f[0], f[1]).map(v => -v) : Math.abs(f[1]) > Z - .05 ? rot(c.q, [0, 0, Math.sign(f[1])]) : unit(sub(on(c, f[0] + .01 * Math.sign(f[0]), f[1]), on(c, f[0], f[1])));
/** where a thumb lifts the bent inner corner of a riffle: on its near edge, from below as soon as there is air under it. The last cards are held farther from the middle: two thumbs meet there */
function under(k, m = 1) { const l = k.low, e = 1 - smooth((k.room - .08) / .12), s = m * (k.from ?? .4), out = rot(l.q, [0, 0, -1]); return { g: on(l, s, -Z, lerp(-TH, Math.max(.085, k.h * .5), e)), n: unit(add(out, upAt(l, s, -Z), -.7 * (1 - e))) }; }
/** A hand on a pack -> what hands.js wants: { p, q, touch, out, shape }. side: 'R' or 'L'; o: small changes { w, t, f }, flip: by the other end */
function hold(name, k, side = 'R', o = {}) {
  const pack0 = k;   const H = HOLDS[name]; if (!H) throw new Error(`deck: no hold "${name}" (${Object.keys(HOLDS).join(', ')})`); const L = side === 'L', A = L && H.along; /* a deck is the same from both ends: the palm takes it by the nearer one */ if (o.flip || name === 'tray' && rot(k.q, [L ? -1 : 1, 0, 0])[0] < 0) k = { ...k, q: mul(k.q, qy(PI)), x0: -(k.x0 || 0), side: -(k.side || 0) }; if (!H.along && rot(k.q, [1, 0, 0])[0] < 0) k = { ...k, q: mul(k.q, qy(PI)), x0: -(k.x0 || 0), side: -(k.side || 0) }; const q = A ? mul(mirrorQ(k.q), qy(PI)) : L ? mirrorQ(k.q) : k.q, p = L ? mirrorP(k.p) : k.p, c = { p, q, k: k.k || 0, x0: L && !A ? -(k.x0 || 0) : k.x0 || 0, side: L && !A ? -(k.side || 0) : k.side || 0, twist: k.twist || 0 }, back = v => v && (L ? mirrorP(v) : v);
  const w = add(H.w, o.w || [0, 0, 0]), t = H.t.map((v, i) => v + (o.t ? o.t[i] : 0)), turn = mul(q, qy(t[0]), qx(t[1]), qz(t[2])), wrist = add(p, rot(q, [w[0], w[1] + (name === 'over' ? Math.max(k.h, .2) : name === 'tray' ? 0 : k.h), w[2]]));
  const out = [], touch = (o.f || H.f).map((f, n) => { if (!f) return null; if (f === 'low') { const u = under(k, L ? -1 : 1); out[n] = u.n; return u.g; } out[n] = back(outOf(c, f)); return back(on(c, f[0], f[1], rise(f[2], k.h))); });
  return { p: back(wrist), q: L ? mirrorQ(turn) : turn, on: pack0, touch, out, shape: o.shape || H.bend };
}

/** A hand that goes from hold to hold. moves: [{ at, by, pose: t => what hold() gives, arc: [x, y, z] }]: from `at` to `by` the hand leaves what it held and takes the next thing; between holds the fingers
 *  open, and the hand goes round and not through. Which way round it turns is not a question: the way is made of the bends of the elbow, the forearm and the wrist, and those of a living arm go only one way (arms.js). Every pose is asked for at the time t, so a hand stays on a pack that moves. -> { p, q, shape } for hands.js */
function hands(t, moves, side = 'R', body) {
  const get = m => { const v = m.pose(t), s = Hands.solve(v, side); return { p: v.p, q: v.q, on: v.on, f: s.s.f, t: s.s.t, miss: s.miss }; }; let i = 0; while (i < moves.length - 1 && t >= moves[i + 1].by) i++; const now = moves[i], next = moves[i + 1], a = get(now); if (!next || t <= next.at) return { p: a.p, q: a.q, shape: { f: a.f, t: a.t }, miss: a.miss, on: a.on, swing: Arms.read(a, side, body).swing };
  const b = get(next), u = (t - next.at) / (next.by - next.at), e = u * u * u * (u * (u * 6 - 15) + 10), g = clamp(u * 1.15 - .15), late = g * g * (3 - 2 * g), w = Math.sin(PI * u) ** 2, arc = next.arc || [0, .12, 0], far = Math.min(1, len(sub(b.p, a.p)) / .5 + .3), open = (next.open ?? .22) * w * far, mixed = (x, y, k) => x.map((v, i) => lerp(v, y[i], k)), A = Arms.read(a, side, body), B = Arms.read(b, side, body), way = { p: add(mixed(a.p, b.p, e), arc, w) }; for (const k of ['swing', 'turn', 'flex', 'side']) way[k] = lerp(A[k], B[k], e);
  return { p: way.p, q: Arms.write(way, side, body).q, swing: way.swing, shape: { f: a.f.map((v, n) => { const m = mixed(v, b.f[n], clamp(late + (n - 1.5) * .05 * w)); m[0] -= open * .7; m[2] -= open; m[3] -= open * .5; return m; }), t: mixed(a.t, b.t, late).map((v, i) => i ? v : v - open * .6) }, miss: 0 };
}

// ---------------------------------------------------------------- the mesh: one for all backs and edges, one for all faces
const SUITS = 'SHCD', RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], cardIndex = n => { const m = /^(A|[2-9]|10|[JQK])([SHCD])$/.exec(String(n).toUpperCase()); return m ? SUITS.indexOf(m[2]) * 13 + RANKS.indexOf(m[1]) : -1; };
const CW = 292, CH = 208;
function suit(g, s, x, y, r) { g.save(); g.translate(x, y); g.scale(r, r); g.beginPath(); if (s === 'D') { g.moveTo(0, -1); g.quadraticCurveTo(.3, -.4, .74, 0); g.quadraticCurveTo(.3, .4, 0, 1); g.quadraticCurveTo(-.3, .4, -.74, 0); g.quadraticCurveTo(-.3, -.4, 0, -1); } else if (s === 'H') { g.moveTo(0, .95); g.bezierCurveTo(-.4, .4, -1, .1, -.95, -.4); g.bezierCurveTo(-.9, -.95, -.2, -1, 0, -.42); g.bezierCurveTo(.2, -1, .9, -.95, .95, -.4); g.bezierCurveTo(1, .1, .4, .4, 0, .95); } else if (s === 'S') { g.moveTo(0, -1); g.bezierCurveTo(.4, -.45, 1, -.15, .95, .3); g.bezierCurveTo(.9, .75, .3, .75, .1, .4); g.quadraticCurveTo(.14, .8, .4, .95); g.lineTo(-.4, .95); g.quadraticCurveTo(-.14, .8, -.1, .4); g.bezierCurveTo(-.3, .75, -.9, .75, -.95, .3); g.bezierCurveTo(-1, -.15, -.4, -.45, 0, -1); } else { for (const [a, b] of [[0, -.5], [-.5, .14], [.5, .14]]) { g.moveTo(a + .46, b); g.arc(a, b, .46, 0, 7); } g.moveTo(.08, 0); g.quadraticCurveTo(.12, .75, .42, .95); g.lineTo(-.42, .95); g.quadraticCurveTo(-.12, .75, -.08, 0); } g.fill(); g.restore(); }
/** the faces, drawn upright and laid on their side: a card lies along x */
function faces() {
  const c = Object.assign(document.createElement('canvas'), { width: CW * 7, height: CH * 8 }), g = c.getContext('2d'); g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, c.width, c.height); const pips = { 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] }; pips[5] = [...pips[4], [0, 0]]; pips[6] = [...pips[4], [-1, 0], [1, 0]]; pips[7] = [...pips[6], [0, -.5]]; pips[8] = [...pips[7], [0, .5]]; const q4 = [-1, 1].flatMap(x => [-1, -.33, .33, 1].map(y => [x, y])); pips[9] = [...q4, [0, 0]]; pips[10] = [...q4, [0, -.66], [0, .66]];
  for (let i = 0; i < N; i++) { const s = SUITS[i / 13 | 0], r = RANKS[i % 13], x = i % 7 * CW, y = (i / 7 | 0) * CH; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.translate(x + CW / 2, y + CH / 2); g.rotate(PI / 2); g.fillStyle = s === 'H' || s === 'D' ? '#c3182b' : '#17171d'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const t of [0, 1]) { g.save(); if (t) g.rotate(PI); g.font = `700 ${r === '10' ? 29 : 34}px Georgia, serif`; g.fillText(r, -CH / 2 + 22, -CW / 2 + 28); suit(g, s, -CH / 2 + 22, -CW / 2 + 58, 11); g.restore(); }
    if (r === 'A') suit(g, s, 0, 0, s === 'S' ? 52 : 44); else if (pips[r]) for (const [a, b] of pips[r]) { g.save(); g.translate(a * 40, b * 88); if (b > 0) g.rotate(PI); suit(g, s, 0, 0, 19); g.restore(); } else { g.lineWidth = 2.5; g.strokeStyle = '#2b4a86'; g.strokeRect(-62, -104, 124, 208); g.globalAlpha = .13; g.fillStyle = '#d8a53a'; g.fillRect(-62, -104, 124, 208); g.globalAlpha = 1; g.fillStyle = s === 'H' || s === 'D' ? '#c3182b' : '#17171d'; g.font = '700 118px Georgia, serif'; g.fillText(r, 0, 4); for (const t of [0, 1]) { g.save(); if (t) g.rotate(PI); suit(g, s, -42, -84, 14); g.restore(); } } g.restore(); }
  return c;
}
/** the back: a border, a lattice of fine lines, two suns */
function backArt(color = '#a8172a', gold = '#f0c98a') { const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 728 }), g = c.getContext('2d'), W = 1024, H = 728; g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, W, H); g.fillStyle = color; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 26); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,240,225,.34)'; g.lineWidth = 3; for (let i = -H; i < W + H; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); } g.restore(); g.strokeStyle = '#fbf3e6'; g.lineWidth = 6; g.beginPath(); g.roundRect(66, 66, W - 132, H - 132, 16); g.stroke(); g.strokeStyle = gold; g.lineWidth = 4; g.beginPath(); g.roundRect(80, 80, W - 160, H - 160, 12); g.stroke();
  for (const x of [W * .3, W * .7]) { g.save(); g.translate(x, H / 2); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 158, 0, 7); g.fill(); g.strokeStyle = gold; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fbf3e6'; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * PI * 2); g.beginPath(); g.moveTo(-15, -62); g.lineTo(0, i % 2 ? -112 : -142); g.lineTo(15, -62); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.fillStyle = gold; g.rotate(PI / 4); g.fillRect(-15, -15, 30, 30); g.restore(); } return c; }
function build(T3, parent, { back = '#a8172a', gold, art } = {}) {
  const R = .055, NS = 26, st = Array.from({ length: NS }, (_, i) => { const e = [0, .008, .022, .04, R]; return i < 5 ? -.5 + e[i] : i >= NS - 5 ? .5 - e[NS - 1 - i] : lerp(-.5 + R, .5 - R, (i - 4) / (NS - 9)); }), wide = s => { const d = Math.max(0, Math.abs(s) - .5 + R); return Z - R + Math.sqrt(Math.max(0, R * R - d * d)); }, NZ = 5, zs = [-1, -.5, 0, .5, 1], per = NS * NZ, rim = NS * 2 * 2;
  const make = (count, uv, faceOf) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('normal', new T3.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('uv', new T3.BufferAttribute(uv, 2)); g.setIndex(faceOf); return g; };
  const bu = new Float32Array(N * per * 2), fu = new Float32Array(N * per * 2), bi = [], fi = [], ri = [], ru = new Float32Array(N * rim * 2);
  for (let i = 0; i < N; i++) { for (let a = 0; a < NS; a++) for (let b = 0; b < NZ; b++) { const v = (i * per + a * NZ + b) * 2, x = st[a] + .5, z = zs[b] * wide(st[a]) / WIDTH + .5; bu[v] = x; bu[v + 1] = 1 - z; const pad = .004; fu[v] = (i % 7 + clamp(x, pad, 1 - pad)) / 7; fu[v + 1] = 1 - ((i / 7 | 0) + clamp(1 - z, pad, 1 - pad)) / 8; if (a && b) { const p = i * per + a * NZ + b, q = p - NZ; bi.push(q - 1, q, p, q - 1, p, p - 1); fi.push(q - 1, p, q, q - 1, p - 1, p); } }
    for (const e of [0, 1]) for (let a = 0; a < NS; a++) { const v = i * rim + e * NS * 2 + a * 2; ru[v * 2] = ru[v * 2 + 2] = a / NS * 1; ru[v * 2 + 1] = i; ru[v * 2 + 3] = i; if (a) e ? ri.push(v - 2, v - 1, v + 1, v - 2, v + 1, v) : ri.push(v - 2, v + 1, v - 1, v - 2, v, v + 1); } }
  const tex = c => { const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 16; return t; }, paper = (o, key) => { const m = new T3.MeshPhysicalMaterial({ roughness: .46, clearcoat: .16, clearcoatRoughness: .42, envMapIntensity: .65, side: T3.DoubleSide, ...o }); if (key) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '{vec2 q=vMapUv*vec2(' + key + ');float fw=1.-smoothstep(.2,.6,max(fwidth(q.x),fwidth(q.y)));float h=(sin(q.x*6.2832)*sin(q.y*6.2832))*.0004*fw;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float d=dot(sx,a)*(gl_FrontFacing?1.:-1.);normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*a+dFdy(h)*b));}'); }; m.customProgramCacheKey = () => 'paper' + key; } return m; };
  const add3 = (g, m) => { const e = new T3.Mesh(g, m); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; parent.add(e); return e; };
  const B = add3(make(N * per, bu, bi), paper({ map: tex(art || backArt(back, gold)) }, '90.,64.')), F = add3(make(N * per, fu, fi), paper({ map: tex(faces()) }, '630.,512.')), E = add3(make(N * rim, ru, ri), paper({ color: '#efe6d6', roughness: .8, clearcoat: 0 }));
  { const c = new Float32Array(N * rim * 3); for (let i = 0; i < N; i++) for (let v = 0; v < rim; v++) { const k = [1, .8, .95, .72][i % 4] * (1 + noise(i, 12) * .05); c.set([k, k * .985, k * .96], (i * rim + v) * 3); } E.geometry.setAttribute('color', new T3.BufferAttribute(c, 3)); E.material.vertexColors = true; } B.receiveShadow = true;
  const P = [B, F, E].map(m => m.geometry.attributes.position.array), Q = [B, F, E].map(m => m.geometry.attributes.normal.array), order = Array.from({ length: N }, (_, i) => i); let shown = '';
  return { meshes: [B, F, E],
    /** which card lies where: names for places in the deck, { 0: 'AC', 26: 'AD' } */
    faces(o = {}) { const key = JSON.stringify(o); if (key === shown) return; shown = key; const f = order.slice(); for (const [at, n] of Object.entries(o)) { const w = cardIndex(n), j = f.indexOf(w); [f[at], f[j]] = [f[j], f[at]]; } const u = F.geometry.attributes.uv; for (let i = 0; i < N; i++) for (let a = 0; a < NS; a++) for (let b = 0; b < NZ; b++) { const v = i * per + a * NZ + b, x = clamp(st[a] + .5, .004, .996), z = clamp(.5 - zs[b] * wide(st[a]) / WIDTH, .004, .996); u.setXY(v, (f[i] % 7 + x) / 7, 1 - ((f[i] / 7 | 0) + z) / 8); } u.needsUpdate = true; },
    set(cards) {
      for (let i = 0; i < N; i++) { const c = cards[i], h = TH * .46;
        for (let a = 0; a < NS; a++) { const s = st[a], w = wide(s), up = upAt(c, s, 0), e = Math.abs(s) > .4999 ? rot(c.q, [Math.sign(s), 0, 0]) : null; for (let b = 0; b < NZ; b++) { const v = (i * per + a * NZ + b) * 3, m = on(c, s, zs[b] * w); for (let x = 0; x < 3; x++) { P[0][v + x] = m[x] + up[x] * h; P[1][v + x] = m[x] - up[x] * h; Q[0][v + x] = up[x]; Q[1][v + x] = -up[x]; } if (b === 0 || b === NZ - 1) { const r = (i * rim + (b ? 1 : 0) * NS * 2 + a * 2) * 3, z = rot(c.q, [0, 0, b ? 1 : -1]), n = e || z; for (let x = 0; x < 3; x++) { P[2][r + x] = m[x] + up[x] * h; P[2][r + 3 + x] = m[x] - up[x] * h; Q[2][r + x] = Q[2][r + 3 + x] = n[x]; } } } } }
      for (const m of [B, F, E]) m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
    } };
}
return { under, rise, gapTo, N, HALF, WIDTH, TH, HOLDS, card, on, upAt, pack, riffle, bridge, stream, hold, hands, build, backArt, cardIndex, noise, LANDS, q: { mul, qx, qy, qz, slerp, facing, mix, mirrorQ, mirrorP, ID } };
});
