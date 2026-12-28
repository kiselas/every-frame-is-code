// Card tricks as pieces that are put together (63-hands.md): every piece says where the cards are and what both hands do, frame by frame; a routine is a list of them.
// Pure functions of time over deck.js and hands.js. runtime/test/tricks.test.mjs checks that no hand jumps, nothing goes under the table and the cards are always held.
//
//   const r = Tricks.routine(['bridge', 'spring', { do: 'aces', cards: ['AC', 'AD'] }, { do: 'rest', for: 1.5 }, 'waterfall'])
//   r.dur                       seconds
//   r.at(2.4)                   -> { cards, R: { p, q, shape }, L, faces, look: the point the eyes follow, piece }
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hands.js'), require('./arms.js'), require('./deck.js')); else root.Tricks = factory(root.Hands, root.Arms, root.Deck);
})(typeof self !== 'undefined' ? self : this, function (Hands, Arms, D) {
'use strict';
const { lerp, clamp, smooth, step, add } = Hands.vec, Q = D.q, PI = Math.PI, F = Q.facing, AT = [0, 0, .4], TOP = D.HALF * D.TH, FPS = 30;
/** A smooth line through keys [[frame, [numbers]], ...] that never runs over them: the speed is nought where the direction changes */
function curve(keys) {
  const n = keys.length, m = keys[0][1].length, G = keys.map(() => new Float64Array(m)); for (let c = 0; c < m; c++) { const d = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1][c] - keys[i][1][c]) / (keys[i + 1][0] - keys[i][0])); for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; G[i][c] = (a + b) / (a / d[i - 1] + b / d[i]); } }
  return f => { if (f <= keys[0][0]) return keys[0][1].slice(); if (f >= keys[n - 1][0]) return keys[n - 1][1].slice(); let i = 0; while (f >= keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B] = keys[i + 1], h = b - a, u = (f - a) / h, u2 = u * u, u3 = u2 * u; return A.map((v, c) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * G[i][c] + (3 * u2 - 2 * u3) * B[c] + (u3 - u2) * h * G[i + 1][c]); };
}
const num = k => { const c = curve(k.map(([f, v]) => [f, [v]])); return f => c(f)[0]; };
/** The way of a pack: keys [frame, place, turn] */
const way = keys => { let p = null; const own = keys, c = curve(keys.map(([f, a, q]) => { if (p && q.reduce((s, v, i) => s + v * p[i], 0) < 0) q = q.map(v => -v); p = q; return [f, [...a, ...q]]; })); return Object.assign(f => { const v = c(f), q = v.slice(3), l = Math.hypot(...q); return { p: v.slice(0, 3), q: q.map(x => x / l) }; }, { keys: own }); };
/** a pack turned a little in the world, so that the wrist of its hand is at ease */
const eased = (r, q) => Q.mul(Q.qy(r[1]), Q.qx(r[0]), Q.qz(r[2]), q);
const flat = (yaw = 0, roll = 0, pitch = 0) => Q.mul(Q.qy(yaw), Q.qx(pitch), Q.qz(roll));
const packs = (a, b) => { const cards = [], R = D.pack(cards, 0, 26, a.p, a.q), L = D.pack(cards, 26, 52, b.p, b.q); return { cards, R, L }; }, whole = (a, o = {}) => { const cards = [], R = D.pack(cards, 0, 52, a.p, a.q, o); return { cards, R, L: R }; };
const HALVES = { A: [-.62, 0, .4], B: [.62, 0, .4], qa: flat(-.1), qb: flat(.1) };

// ---------------------------------------------------------------- what a hand does, by name. c: the piece at this moment { now, f }
const DECK = { p: AT, q: flat(), h: D.N * D.TH }, top = c => s => D.hold('over', c.now[s], s), square = c => s => D.hold('over', c.now.R === c.now.L ? c.now[s] : DECK, s);
/** the hands do not follow a deck that they have let go */
const letGo = c => c.f > 56.5 ? cardsOf(PIECES.bridge, 56.5) : c.now;
/** an open palm: the whole deck lies on it until frame `off`, then it goes on alone to where the first card will fall */
const palm = off => c => s => D.hold('tray', c.f > off && c.f < c.ends[0] ? { ...c.k.palm(c.f), h: D.TH } : c.now[s], s);
/** A piece starts and ends either as one squared deck in both hands ('whole') or as two packs side by side ('halves'), so any piece goes after any other */
const PIECES = {
  split: { doc: 'the deck is cut into two packs side by side', from: 'whole', to: 'halves', dur: 12,
    cards(f) { const k = this.k; return packs(k.A(f), k.B(f)); }, k: { A: way([[6.5, AT, flat()], [12, HALVES.A, HALVES.qa]]), B: way([[1.5, add(AT, [0, TOP, 0]), flat()], [6, [.503, .349, .442], [-.024, .047, -.042, .998]], [11.5, HALVES.B, HALVES.qb]]) }, R: [{ at: 0, by: 6.499, open: .252, pose: top, arc: [-.172, .078, .003] }], L: [{ at: 0, by: 1.5, open: 0, pose: top, arc: [-.01, -.022, .002] }] },
  join: { doc: 'the two packs are put on one another', from: 'halves', to: 'whole', dur: 12,
    cards(f) { const k = this.k; return packs(k.A(f), k.B(f)); }, k: { A: way([[0, HALVES.A, HALVES.qa], [6, AT, flat()]]), B: way([[0, HALVES.B, HALVES.qb], [5, [.461, -.029, .507], [-.055, .024, .088, .994]], [9, add(AT, [0, TOP, 0]), flat()]]) }, R: [{ at: 6.387, by: 11.839, open: 0.344, pose: square, arc: [-0.247, 0.122, -0.024] }], L: [{ at: 8.35, by: 11.999, open: 0.774, pose: square, arc: [-0.017, -0.07, -0.034] }] },
  riffle: { doc: 'the ends are bent up and fall into each other card by card, then the deck is pushed square', from: 'halves', to: 'whole', dur: 42,
    k: { fall: num([[14, 0], [30, 1]]), bend: num([[3, 0], [8, .25], [13, 2.05], [29, 1.95]]), gap: num([[0, .62], [8, .62], [14, .46], [30, .455], [33, .4], [39, 0]]) },
    cards(f) { const k = this.k, gap = k.gap(f); return f < 39 ? D.riffle({ fall: k.fall(f), bend: k.bend(f), gap, at: AT, yaw: .1 * smooth(gap / .4) }) : whole({ p: AT, q: flat() }); },
    R: [{ at: 1, by: 6, pose: c => s => D.hold('riffle', c.now[s], s), arc: [-.03, .05, -.03], until: 39 }, { at: 26.768, by: 38.992, open: .968, pose: c => s => D.hold('over', c.now[s], s), arc: [-.308, .295, .107] }], L: [{ at: 1.5, by: 6.5, pose: c => s => D.hold('riffle', c.now[s], s), arc: [.03, .05, -.03], until: 39 }, { at: 27.212, by: 38.943, open: 1.1, pose: c => s => D.hold('over', c.now[s], s), arc: [.211, .098, .185] }] },
  bridge: { doc: 'a riffle that ends in an arch: the meshed deck stands up and falls together', from: 'halves', to: 'whole', dur: 66, drop: [56.5, 62],
    k: { fall: num([[14, 0], [30, 1]]), bend: num([[3, 0], [8, .25], [13, 2.05], [29, 1.95]]), gap: num([[0, .62], [8, .62], [14, .46], [30, .455], [34, .2], [35, .17]]), arch: num([[35, 0], [44.5, -.1], [47.5, .3], [51, 1.5], [53.5, 1.55], [58, 1.4]]), down: num([[51.5, 0], [57, 1.02]]), close: num([[35, .17], [48, .11], [52, .1], [58, 0]]), up: num([[34.5, 0], [38, .46], [58, .44], [61.5, 0]]) },
    cards(f) { const k = this.k; if (f < 35) { const gap = k.gap(f); return D.riffle({ fall: k.fall(f), bend: k.bend(f), gap, at: AT, yaw: .1 * smooth(gap / .4) }); } return f < 58 ? D.bridge({ arch: k.arch(f), fall: clamp(k.down(f)), gap: k.close(f), at: AT, y: k.up(f) }) : whole({ p: add(AT, [0, k.up(f), 0]), q: flat() }); },
    R: [{ at: 1, by: 6, pose: c => s => D.hold('riffle', c.now[s], s), arc: [-.03, .05, -.03] }, { at: 29.082, by: 34.416, open: 0.225, pose: c => s => D.hold('over', c.now[s], s), arc: [0.061, 0.042, 0.067] }, { at: 41.678, by: 47.91, open: 0.277, pose: c => s => D.hold('arch', letGo(c)[s], s), arc: [-0.122, 0.087, -0.078] }, { at: 56.504, by: 64.986, open: .656, pose: square, arc: [-.283, .198, .086] }],
    L: [{ at: 1.5, by: 6.5, pose: c => s => D.hold('riffle', c.now[s], s), arc: [.03, .05, -.03] }, { at: 28.644, by: 34.542, open: 0.349, pose: c => s => D.hold('over', c.now[s], s), arc: [0.125, -0.041, 0.112] }, { at: 34.55, by: 41.245, open: 0.255, pose: c => s => D.hold('arch', letGo(c)[s], s), arc: [-0.074, 0.164, 0.11] }, { at: 56.501, by: 64.989, open: .631, pose: square, arc: [.303, .198, .085] }] },
  cut: { doc: 'a running cut: the top half swings out and lands in front, the other one goes over it', from: 'whole', to: 'whole', dur: 32,
    k: { A: way([[6.5, AT, flat()], [11, [-.332, .062, .387], [-.173, .088, -.006, .981]], [16, [-.4, .239, .299], [.021, .041, .053, .998]], [21, [-.44, .583, .516], [-.08, -.012, -.084, .993]], [27, [-.174, .344, .335], [-.13, .023, .007, .991]], [29, add(AT, [0, TOP, 0]), flat()]]), B: way([[2, add(AT, [0, TOP, 0]), flat()], [7, [.717, .49, .228], [-.152, .021, -.008, .988]], [13, [.721, .706, .474], [-.093, .059, .056, .992]], [18, [.573, .223, .995], [-.002, .063, .161, .985]], [22, [.259, .001, .677], [.053, .077, .167, .982]], [28, AT, flat()]]) },
    cards(f) { return packs(this.k.A(f), this.k.B(f)); }, R: [{ at: 0, by: 6.5, open: .66, pose: top, arc: [-.157, .388, .059] }, { at: 28.999, by: 31.998, open: .701, pose: square, arc: [-.011, .069, -.12] }], L: [{ at: -.002, by: 1.498, open: 0, pose: top, arc: [-.025, .106, -.014] }, { at: 22.501, by: 31.499, open: 0, pose: square, arc: [.327, .482, -.114] }] },
  spring: { doc: 'the deck is laid on the right palm, the left hand takes it by its ends, and the cards fly in a stream from it down to the right one', from: 'whole', to: 'whole', dur: 100, give: 'L', fly: [33, 74.5, 9], stream: { air: 9, sag: [-.02, .34, .16], curl: 1.05, spin: .16 }, press: [28, 33], ends: [26, 75],
    k: (() => { const ease = [-.34, -.08, -.04], up = eased(ease, F([-.06, -.6, .8], [.62, .6, .5])), low = eased([-.01, .05, -.11], F([.16, -.06, .97], [.12, .95, .26])), first = eased(ease, F([-.03, -.4, .9], [.45, .75, .45])), across = F([.88, -.04, .47], [.04, .98, .12]);
      const to = way([[26, [-.62, .98, .6], low], [35, [-.74, .82, .7], low], [43, [-.78, .9, .68], low], [69, [-.72, .8, .72], low], [76, [-.68, .74, .72], low]]);
      return { lift: way([[1, AT, flat()], [7, [.082, .956, .306], [-.298, -.054, -.046, .952]], [12, [-.288, 1.024, .479], [-.249, -.108, -.027, .962]], [19, [-.429, 1.08, .745], [-.17, -.584, -.083, .79]], [26, [.6, 1.25, .4], first]]), palm: way([[19, [-.429, 1.08, .745], [-.17, -.584, -.083, .79]], [26, to(26).p, low]]), from: way([[26, [.6, 1.25, .4], first], [30, [.74, 1.32, .42], up], [33, [1, 1.62, .4], up], [47, [1.16, 1.78, .38], up], [63, [1.12, 1.7, .4], up], [75, [1.2, 1.84, .36], up]]), to, back: way([[75, to(75).p, low], [81, [-.178, .89, .397], [-.05, -.175, .043, .982]], [85, [-.103, 1.087, .279], [-.253, -.167, -.016, .953]], [92, [-.08, .66, .207], [-.029, -.101, -.107, .989]], [97, AT, flat()]]) }; })(),
    R: [{ at: 1.999, by: 11.996, open: 1.1, pose: palm(19), arc: [-.794, .182, .071] }, { at: 84.498, by: 99.5, open: .88, pose: square, arc: [-.657, .002, .043] }], L: [{ at: 12.113, by: 18.976, open: 0.07, pose: c => s => D.hold('spring', c.gave || c.now[s], s), arc: [0.366, 0.174, -0.191] }, { at: 75.001, by: 83.999, open: .658, pose: square, arc: [.226, .204, -.001] }] },
  waterfall: { doc: 'the same from the raised right hand, longer and higher', from: 'whole', to: 'whole', dur: 98, give: 'R', fly: [37, 71.5, 13], stream: { air: 13, sag: [-.1, .12, .3], curl: .8, spin: .13 }, press: [29, 36], ends: [26, 74],
    k: (() => { const ease = [-.38, .08, .07], turned = q => Q.mul(q, Q.qy(PI)), up = turned(eased(ease, F([.05, -.66, .75], [-.3, .7, .6]))), low = turned(eased([-.01, -.05, .11], F([-.14, -.06, .97], [-.06, .95, .28]))), first = turned(eased(ease, F([.05, -.5, .86], [-.4, .8, .4]))), across = turned(F([-.88, -.04, .47], [-.04, .98, .12]));
      const to = way([[26, [.42, .95, .7], low], [38, [.6, .84, .82], low], [48, [.66, .92, .8], low], [68, [.6, .82, .84], low], [74, [.56, .78, .84], low]]);
      return { lift: way([[1, AT, flat()], [7, [-.053, 1.372, .457], [-.376, .045, -.091, .922]], [12, [.794, .583, .516], [.158, -.054, -.079, -.984]], [19, [.682, 1.161, .89], [.106, -.685, .02, -.72]], [26, [-.7, 1.4, .42], first]]), palm: way([[19, [.682, 1.161, .89], [.106, -.685, .02, -.72]], [26, to(26).p, low]]), from: way([[26, [-.7, 1.4, .42], first], [31, [-.98, 2, .46], up], [37, [-1.2, 2.62, .46], up], [50, [-1.28, 2.86, .42], up], [64, [-1.2, 2.74, .46], up], [74, [-1.3, 2.92, .42], up]]), to, back: way([[74, to(74).p, low], [80, [.184, .917, .439], [.013, -.213, .051, -.976]], [84, [.318, .993, .392], [-.119, .135, .035, .983]], [91, [-.082, .58, .311], [.035, .074, .119, .99]], [96, AT, flat()]]) }; })(),
    R: [{ at: 12.046, by: 18.812, open: 0.054, pose: c => s => D.hold('raised', c.gave || c.now[s], s, { flip: 1 }), arc: [-0.315, 0.107, -0.457] }, { at: 73.999, by: 83, open: .584, pose: square, arc: [-.11, .13, -.166] }], L: [{ at: 0.498, by: 11.843, open: 0.867, pose: palm(19), arc: [0.789, 0.293, -0.011] }, { at: 83.5, by: 97.501, open: .914, pose: square, arc: [.699, .04, .008] }] },
  aces: { doc: 'the deck opens into two packs and shows two cards. cards: ["AC", "AD"]', from: 'whole', to: 'halves', dur: 36,
    k: (() => { const show = [-.56, .095, -.25, .784], R = (a, b = 0) => Q.mul(Q.qz(a), Q.qx(b), show), L = (a, b = 0) => D.q.mirrorQ(R(a, b)), r1 = Q.slerp(flat(.2, .3), R(0), .42), l1 = Q.slerp(flat(-.2, -.3), L(0), .42);
      return { A: way([[6.5, AT, flat()], [9.5, [-.425, .423, .762], [-.094, -.089, -.087, .988]], [12.5, [-.688, 1.702, .482], [-.641, .23, -.297, .669]], [16.5, [-.728, 2.934, .246], [-.624, .113, -.157, .757]], [19, [-.66, 2.664, .567], [-.653, .103, -.214, .719]], [25, [-.694, 2.421, .153], [-.637, .178, -.243, .709]], [29.3, [-.952, 1.126, .334], [-.227, .016, -.352, .908]], [32.6, [-.848, .197, .324], [.043, -.015, -.166, .985]], [36, HALVES.A, HALVES.qa]]), B: way([[1.5, add(AT, [0, TOP, 0]), flat()], [6.5, [.678, .547, .677], [-.009, .283, -.127, .951]], [10.5, [.974, 1.566, .7], [-.121, .113, .082, .983]], [15, [.784, 3.115, .342], [-.682, -.103, .133, .711]], [18, [.567, 2.344, .439], [-.704, -.175, .207, .656]], [25, [.846, 2.62, .303], [-.683, .038, .043, .728]], [28.5, [.6, 1.392, .428], [-.297, -.053, .107, .948]], [32.4, [1.146, .205, .249], [.087, .127, .071, .986]], [36, HALVES.B, HALVES.qb]]) }; })(),
    cards(f) { return packs(this.k.A(f), this.k.B(f)); }, R: [{ at: 0, by: 6.501, open: .177, pose: top, arc: [-.169, .102, .013] }], L: [{ at: -.001, by: 1.5, open: .172, pose: top, arc: [.001, -.01, .006] }] },
  rest: { doc: 'the hands lie on the deck; two or three times the fingers of the left one drum on it. for: seconds', from: 'whole', to: 'whole', dur: 45, cards() { return whole({ p: AT, q: flat() }); }, R: [], L: [] },
};
const START = { whole: square, halves: top };

/** The cards of a piece at its own frame. A spring and a waterfall are a lift, a stream and a way back */
function cardsOf(P, f) {
  if (!P.fly) return P.cards(f); const k = P.k, [a, b] = P.ends, G = P.give, T = G === 'R' ? 'L' : 'R'; if (f < a) return whole(k.lift(f)); if (f >= b) return whole(k.back(f));
  const go = clamp((f - P.fly[0]) / (P.fly[1] - P.fly[0]), 0, 1) * 1.001, s = D.stream({ from: k.from(f), to: k.to(f), go, squeeze: .7 * step(...P.press, f), ...P.stream }); return { cards: s.cards, [G]: s.from, [T]: s.to, solids: s.solids };
}
/** The giving hand snaps shut on the last cards, the taking one gives way under them */
function flex(P, f, s, h) {
  if (!P.fly) return h; const [a, b] = P.fly;
  if (s === P.give) { if (f < a || f > b + 6) return h; const buzz = f < b ? .006 * Math.sin(f * 2.7) + .004 * Math.sin(f * 4.3) : 0, done = step(b - .5, b + 2.5, f) * step(b + 6, b + 2.5, f); return { ...h, p: add(h.p, [0, buzz, buzz * .6]), shape: Hands.shape(h.shape, 'relaxed', done * .85) }; }
  const w = step(a + 3, a + 8, f) * step(b + 4, b, f), d = w * (.014 * Math.sin(f * 2.2) + .01 * Math.sin(f * 3.7 + 1)); return w ? { ...h, p: add(h.p, [0, d, 0]), shape: { f: h.shape.f.map(v => [v[0] + .12 * w + d * 2, v[1], v[2] + .18 * w, v[3] + .1 * w]), t: h.shape.t } } : h;
}
function drum(v, f, dur) { for (const a of [dur * .12, dur * .55]) { const w = step(a, a + 3, f) * step(a + 20, a + 16, f); if (w) v.touch = v.touch.map((p, i) => p && i ? add(p, [0, .2 * w * Math.max(0, Math.sin((f - a) / 9 * 2 * PI - i * .75)) ** 2, .02 * w]) : p); } return v; }
const SIT = { lean: .07 };
/** One piece at its own frame f: { cards, R, L, miss } */
function pieceAt(P, f, dur = P.dur, body = SIT) {
  const now = cardsOf(P, f), c = { now, f, k: P.k, ends: P.ends, gave: P.fly && f >= P.ends[1] ? { ...P.k.from(f), h: D.TH } : null }, out = { cards: now.cards, miss: 0, gapTo: D.gapTo, things: Arms.THINGS, solids: now.solids || [...new Set([now.R, now.L])] };
  for (const s of ['R', 'L']) {
    // once a hold is left behind for good nobody asks for it: the pack it needs may not exist any more
    // (and the hand that lets the deck go first leaves the place where it let go: it does not follow the turns of the deck in the other hand)
    const left = P.fly && s !== P.give ? P[s][0].at + 1 : 1e9, first = f > left ? () => side => D.hold('over', { ...P.k.lift(left), h: D.N * D.TH }, side) : START[P.from], list = [{ at: -99, by: -99, pose: first }, ...P[s]], moves = list.map(m => ({ ...m, pose: () => { const v = m.pose(c)(s); return P === PIECES.rest && s === 'L' ? drum(v, f, dur) : v; } })), h = D.hands(f, moves, s, body); out.miss = Math.max(out.miss, h.miss); out[s] = { ...flex(P, f, s, h), miss: h.miss };
  }
  // cards in the air are held by somebody, lie on another pack, or have just been let go
  const aloft = k => k.p[1] > .05 && !(P.drop && f >= P.drop[0] && f <= P.drop[1]) && ![now.R, now.L].some(o => o !== k && Hands.vec.len(Hands.vec.sub(k.p, add(o.p, Hands.vec.rot(o.q, [0, o.h, 0])))) < .06); const held = k => out.R.on === k || out.L.on === k || k.one && [now.R, now.L].some(o => o.one && (out.R.on === o || out.L.on === o)); out.loose = [...new Set([now.R, now.L])].filter(k => k && (P.fly && f >= P.ends[0] && f < P.ends[1] ? k.h > .5 * D.TH * D.N : 1) && aloft(k) && !held(k)).length;
  return out;
}

/** The whole act. list: names or { do, speed: 1, for: seconds (rest), cards: [name, name] (aces) }. Where a piece needs two packs and there is one deck, or the other way round, "split" or "join" comes by itself */
function routine(list) {
  const bad = problems(list); if (bad.length) throw new Error('tricks: ' + bad[0].message); let t = 0, state = 'whole', faces = {}; const run = [], put = o => { const P = PIECES[o.do], dur = o.do === 'rest' && o.for ? o.for * FPS : P.dur, sec = dur / FPS / (o.speed || 1); if (o.cards) faces = Object.fromEntries(o.cards.map((n, i) => [i * D.HALF, n])); run.push({ ...o, P, dur, start: t, end: t + sec, faces: { ...faces } }); t += sec; state = P.to; };
  for (const x of list) { const o = typeof x === 'string' ? { do: x } : { ...x }, P = PIECES[o.do]; if (o.do === 'aces' && !o.cards) o.cards = ['AC', 'AD']; if (P.from !== state) put({ do: state === 'whole' ? 'split' : 'join' }); put(o); }
  return { dur: t, pieces: run.map(r => ({ do: r.do, start: r.start, end: r.end })), ends: state,
    at(sec) { let r = run[0]; for (const x of run) if (sec >= x.start) r = x; const f = clamp((sec - r.start) / (r.end - r.start)) * r.dur, s = pieceAt(r.P, f, r.dur), up = Math.max(s.R.p[1], s.L.p[1]), c = [0, 1, 2].map(i => (s.R.p[i] + s.L.p[i]) / 2); let look = [c[0] * .6, Math.max(.1, c[1] - .4), .5]; if (r.P.fly) { const w = step(r.P.fly[0] - 4, r.P.fly[0], f) * step(r.P.fly[1] + 4, r.P.fly[1], f), u = clamp((f - r.P.fly[0]) / (r.P.fly[1] - r.P.fly[0])), a = r.P.k.from(f).p, b = r.P.k.to(f).p; look = look.map((v, i) => lerp(v, lerp(a[i], b[i], smooth(u)), w)); } return { ...s, faces: r.faces, look, up, piece: r.do, flying: !!r.P.fly && f > r.P.fly[0] && f < r.P.fly[1] }; },
    /** what is heard: [{ at, kind, for }] kind: riffle, stream, knock, show */
    heard() { const o = []; for (const r of run) { const k = (r.end - r.start) / r.dur, at = f => r.start + f * k; if (r.do === 'riffle' || r.do === 'bridge') o.push({ at: at(14), kind: 'riffle', for: 16 * k }); if (r.do === 'bridge') o.push({ at: at(51.5), kind: 'riffle', for: 6 * k }, { at: at(60.5), kind: 'knock' }); if (r.P.fly) o.push({ at: at(r.P.fly[0]), kind: 'stream', for: (r.P.fly[1] - r.P.fly[0]) * k }); if (r.do === 'spring') o.push({ at: at(97), kind: 'knock' }); if (r.do === 'cut') o.push({ at: at(22), kind: 'knock' }, { at: at(26), kind: 'knock' }); if (r.do === 'aces') o.push({ at: at(13), kind: 'show' }); } return o.sort((a, b) => a.at - b.at); } };
}
function problems(list) {
  const out = [], add = (message, fix) => out.push({ message, fix }); if (!Array.isArray(list) || !list.length) return [{ message: '"tricks" is a list of pieces', fix: '["bridge", "spring", "aces", "waterfall"]' }];
  list.forEach((x, i) => { const o = typeof x === 'string' ? { do: x } : x || {}; if (!Object.hasOwn(PIECES, o.do)) add(`trick ${i + 1}: there is no piece "${o.do}"`, `one of: ${Object.keys(PIECES).join(', ')}`); if (o.speed !== undefined && !(o.speed >= .4 && o.speed <= 1.8)) add(`trick ${i + 1}: speed ${o.speed} does not look like a hand`, 'from 0.4 to 1.8'); if (o.for !== undefined && !(o.for >= .3)) add(`trick ${i + 1}: "for" is ${o.for}`, 'at least 0.3 of a second'); for (const n of o.cards || []) if (D.cardIndex(n) < 0) add(`trick ${i + 1}: there is no card "${n}"`, 'A, 2..10, J, Q, K and S, H, C, D: "AC", "10H"'); });
  return out;
}
return { SIT, PIECES, cardsOf, routine, pieceAt, problems, curve, num, way, flat, AT, FPS };
});
