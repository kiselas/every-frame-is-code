// The eyelids and lashes of a doll (55-dolls.md): two lids with a thickness round the eyeball, a rounded rim with a wet edge and a line of lashes, a fold above the
// upper one, lashes that grow from the rim, the shadow of the lid on the eye and a pink corner by the nose. Everything is a pure function of the state of the frame.
// The maths loads in plain Node; build() needs the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Eyelids = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// elevations in degrees round the axis that goes through the eye from side to side: the middle of the open rims, of the closed line and the corners
const UP = 58, DOWN = -58, RAISED = -12, CLOSE = -16, CORNER = -4, SIDE = 89 * RAD;
/** A point of the ball of radius p: a to the side, b up; radians */
const point = (a, b, p) => [p * Math.sin(a), p * Math.cos(a) * Math.sin(b), p * Math.cos(a) * Math.cos(b)];
/** The rims of an eye E on the side s (-1 left of the picture, 1 right). set({ lid, under, brow }) first; then up(a), low(a) in radians for a, the angle to the side */
function shape(E, s = 1) {
  const wide = (E.almond ?? clamp(Math.acos(clamp((E.deep ?? .35) * .9)) / RAD, 58, 80)) * RAD, tilt = E.tilt ?? 2.5, st = { lid: .2, under: .1, brow: 0 };
  const arch = a => Math.max(0, 1 - (a / wide) ** 2) ** .62, corner = a => CORNER + tilt * s * clamp(a / wide, -1, 1), shut = () => smooth((st.lid - .7) / .3);
  const up = a => corner(a) + (lerp(UP, CLOSE, st.lid) - CORNER) * arch(a) - 18 * st.brow * s * Math.sin(a) * (1 - clamp(st.lid) ** 3);
  const low = a => Math.min(up(a), corner(a) + (lerp(lerp(DOWN, RAISED, st.under), CLOSE, shut()) - CORNER) * arch(a));
  return { wide, set(v) { st.lid = clamp(v.lid ?? .2, -.2, 1); st.under = clamp(v.under ?? .1); st.brow = v.brow || 0; }, up: a => up(a) * RAD, low: a => low(a) * RAD, corner: a => corner(a) * RAD, /** 0 open .. 1 closed */ closed: () => smooth(st.lid) };
}
// a lid from its inner edge outwards and away from the opening: [degrees from the rim, radius in eyes, the dark line, the wet pink, the shade of the fold]
const UPPER = fold => { const c = fold.at, d = fold.deep; return [[5, 1.04, 0, 1], [1.4, 1.056, 0, 1], [-.5, 1.09, .5, .55], [-.2, 1.132, 1, 0], [1.7, 1.158, 1, 0], [4.4, 1.164, .3, 0], [c * .6, 1.155, 0, 0], [c - 2.6, 1.158 - .02 * d, 0, 0, .25 * d], [c, 1.162 - .1 * d, 0, 0, d], [c + 2.4, 1.166 - .012 * d, 0, 0, .15 * d], [c + 11, 1.17], [c + 26, 1.15], [c + 46, 1.12], [c + 66, 1.09], [c + 92, 1.05], [c + 110, 1.0]]; };
const LOWER = [[5, 1.032, 0, 1], [1.4, 1.046, 0, 1], [-.4, 1.072, .3, .7], [-.1, 1.098, .7, .25], [1.6, 1.114, .35, .1], [4.5, 1.116], [10, 1.094], [15, 1.084, 0, 0, .16], [21, 1.09], [36, 1.08], [54, 1.06], [72, 1.03]];
/** Where lash number i of n grows: the angle to the side in radians (the outer corner is at s * wide), how long it is (0..1) and which tuft it belongs to */
function seat(S, s, i, n, from = -.62, to = .9) { const k = (i + .5) / n, a = s * S.wide * lerp(from, to, k), long = lerp(.5, 1, smooth(k * 1.25)) * (1 - .18 * smooth((k - .82) / .18)), g = Math.min(Math.ceil(n / 3) - 1, Math.floor(i / 3)), mid = s * S.wide * lerp(from, to, (Math.min(n - 1, g * 3 + 1) + .5) / n); return { a, long: long * (i % 3 === 1 ? 1 : .86), mid }; }
/** The root of a lash on the rim and its frame: x along the lid, y up the lid, z out of the eye */
function root(S, a, r, low) { const b = low ? S.low(a) - 1.2 * RAD : S.up(a) + .6 * RAD, p = r * (low ? 1.108 : 1.15), x = [Math.cos(a), -Math.sin(a) * Math.sin(b), -Math.sin(a) * Math.cos(b)], y = [0, Math.cos(b), -Math.sin(b)], z = point(a, b, 1); return { at: point(a, b, p), x, y, z }; }

/** kit: { T3, sheet, tube, ball, group, mat, lin } of dolls.js; g: the group of one eye; o: { r, s, color: of the lid, kind, corner: false for a cat } */
function build({ T3, sheet, tube, ball, group, mat, lin }, g, E, o) {
  const { r, s } = o, L = E.lashes, S = shape(E, s), big = E.lens ? 1.1 : 1, skin = lin(o.color), line = E.line ?? (L ? 1 : .42), dark = lin(L?.color || '#2a1610'), pink = [skin[0] * .8, skin[1] * .42, skin[2] * .42], M = mat(o.kind, null), N = 48;
  /* past the corners there is no rim: no line and no wet edge there */ const tone = (q, weight, a) => { const edge = 1 - smooth((Math.abs(a) - S.wide * .9) / (S.wide * .14)), inner = 1 - .85 * smooth((-a * s / S.wide - .4) / .4) /* the line thins out to the nose: dark there, it reads as a frown */; return skin.map((v, i) => lerp(lerp(v * (1 - .28 * (q[4] || 0)), pink[i], .8 * (q[3] || 0) * edge), dark[i], (q[2] || 0) * weight * edge * inner)); };
  const lid = (rows, rim, sign, weight) => { const G = group(g), nv = rows.length - 1, f = P => (u, v, i, j) => { const a = (u - .5) * 2 * SIDE * sign, q = P[j]; return point(a, clamp(rim(a) + sign * q[0] * RAD, -115 * RAD, 122 * RAD), q[1] * r * big); }, m = sheet(G, M, N, nv, f(rows), { wrap: false, paint: (u, v) => tone(rows[Math.round(v * nv)], weight, (u - .5) * 2 * SIDE) }); return P => m.put(f(P)); };
  S.set({}); const fold = () => ({ at: lerp(15, 30, S.closed()), deep: (E.crease ?? .85) * (1 - .9 * S.closed() ** 2) }), up = lid(UPPER(fold()), S.up, 1, line), low = lid(LOWER, S.low, -1, E.lineLow ?? (L ? .45 : .12));
  // lashes: every hair is made once and its root is carried with the rim
  const hairs = [];
  if (L && !E.lens) {
    const hairM = mat('matt', L.color || '#1a0f0c'), n = L.n ?? 16, len = (L.long ?? .55) * r, curl = L.curl ?? 1, spread = L.spread ?? 1, thick = (L.thick ?? .042) * r;
    const grow = (seat_, under) => { const { a, long, mid } = seat_, l = len * long * (under ? .38 : 1), k = a * s / S.wide, gather = (mid - a) * r * 1.16 * .8, lean = s * spread * l * (.12 + .42 * k), up_ = under ? -1 : 1, G = group(g), c = under ? .5 : curl;
      const m = tube(G, hairM, [[0, 0, -.02 * r], [lean * .22, -.04 * l * up_, .42 * l], [lean * .6 + gather * .4, .1 * c * l * up_, .76 * l], [lean + gather, .52 * c * l * up_, .93 * l]], [thick * (under ? .5 : 1), thick * .8, thick * .48, thick * .1], { seg: [5, 9] }); m.castShadow = false; hairs.push({ G, a, under }); };
    for (let i = 0; i < n; i++) grow(seat(S, s, i, n), false); for (let i = 0; i < (L.low || 0); i++) grow(seat(S, s, i, L.low, -.1, .82), true);
  }
  const corner = o.corner !== false && !E.lens ? ball(g, mat('vinyl', '#' + [1, 3, 5].map((i, c) => Math.round(parseInt(o.color.slice(i, i + 2), 16) * [.88, .62, .6][c]).toString(16).padStart(2, '0')).join('')), 0, 0, 0, [r * .09, r * .055, r * .06], { seg: [12, 8] }) : null; if (corner) corner.castShadow = false;
  const Mx = new T3.Matrix4(), X = new T3.Vector3(), Y = new T3.Vector3(), Z = new T3.Vector3(), turnX = new T3.Quaternion(), AXIS = new T3.Vector3(1, 0, 0);
  // the white, the iris and the pupil, darkened under the upper lid: painted anew, in the frame of the lid, for the way the eye looks
  const painted = [], v = new T3.Vector3();
  const shade = turn => { turn.updateMatrix(); for (const { m, base } of painted) { m.updateMatrix(); const P = m.geometry.attributes.rest.array, C = m.geometry.attributes.color; for (let i = 0; i < C.count; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m.matrix).applyMatrix4(turn.matrix); const l = v.length() || 1, a = Math.asin(clamp(v.x / l, -1, 1)), b = Math.atan2(v.y, v.z), w = Math.abs(a) / S.wide, under = 1 - smooth((S.up(a) - b) / (L ? 30 * RAD : 24 * RAD)), k = (1 - (L ? .66 : .56) * under) * (1 - .12 * (1 - smooth((b - S.low(a)) / (10 * RAD)))) * (1 - .22 * smooth((w - .45) / .6)); C.setXYZ(i, base[0] * k, base[1] * k * (1 - .03 * under), base[2] * k); } C.needsUpdate = true; } };
  return { shape: S,
    /** a part of the eyeball of one colour: it gets the shadow of the lid */
    shaded(mesh, color) { mesh.material = mat('gloss', null); const n = mesh.geometry.attributes.position.count, c = lin(color), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(c, i * 3); mesh.geometry.setAttribute('color', new T3.BufferAttribute(C, 3)); painted.push({ m: mesh, base: c }); return mesh; },
    set(state, turn) {
      S.set(state); up(UPPER(fold())); low(LOWER); const shut = S.closed();
      for (const h of hairs) { const q = root(S, h.a, r * big, h.under); h.G.position.set(...q.at); h.G.quaternion.setFromRotationMatrix(Mx.makeBasis(X.set(...q.x), Y.set(...q.y), Z.set(...q.z))); h.G.quaternion.multiply(turnX.setFromAxisAngle(AXIS, (h.under ? lerp(24, 6, shut) : lerp(-4, 58, shut)) * RAD)); }
      if (corner) { const a = -s * S.wide * .9; corner.position.set(...point(a, (S.up(a) + S.low(a)) / 2, r * 1.0)); corner.rotation.y = a; }
      shade(turn);
    } };
}
return { shape, seat, root, point, build, UPPER, LOWER };
});
