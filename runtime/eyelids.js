// The eyelids and lashes of a doll (55-dolls.md): two lids with a thickness round the eyeball, a rounded rim with a wet edge and a line of lashes, a fold above the
// upper one, lashes that grow from the rim, the shadow of the lid on the eye a pink corner by the nose and, on a doll with a skin head, a ring of skin that rounds the lids into the face (eyes: { fillet: false } leaves it off). Everything is a pure function of the state of the frame.
// The maths loads in plain Node; build() needs the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Eyelids = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// elevations in degrees round the axis that goes through the eye from side to side: the middle of the open rims, of the closed line and the corners
const UP = 58, DOWN = -62, RAISED = -12, CLOSE = -16, HAPPY = 14 /* eyes shut by a laugh: the line goes up, the cheeks push it */, CORNER = -4, SIDE = 89 * RAD;
const FLAT = .4 /* how much flatter a shut eye is: without it the lids stand out of the face as a ball */, AROUND = 48, ACROSS = 8 /* the ring of skin round an eye */;
/** A point of the ball of radius p: a to the side, b up; radians */
const point = (a, b, p) => [p * Math.sin(a), p * Math.cos(a) * Math.sin(b), p * Math.cos(a) * Math.cos(b)];
/** The rims of an eye E on the side s (-1 left of the picture, 1 right). set({ lid, under, brow, glee }) first; then up(a), low(a) in radians for a, the angle to the side */
function shape(E, s = 1) {
  const wide = (E.almond ?? clamp(Math.acos(clamp((E.deep ?? .35) * .9)) / RAD, 58, 80)) * RAD, tilt = E.tilt ?? 2.5, st = { lid: .2, under: .1, brow: 0, glee: 0 };
  const arch = a => Math.max(0, 1 - (a / wide) ** 2) ** .62, corner = a => CORNER + tilt * s * clamp(a / wide, -1, 1), shut = () => smooth((st.lid - .7) / .3), meet = () => lerp(CLOSE, HAPPY, st.glee);
  const up = a => corner(a) + (lerp(UP, meet(), st.lid) - CORNER) * arch(a) + 18 * st.brow * s * Math.sin(a) * (1 - clamp(st.lid) ** 3);
  const low = a => Math.min(up(a), corner(a) + (lerp(lerp(DOWN, RAISED, st.under), meet(), shut()) - CORNER) * arch(a));
  return { wide, set(v) { st.lid = clamp(v.lid ?? .2, -.2, 1); st.under = clamp(v.under ?? .1); st.brow = v.brow || 0; st.glee = clamp(v.glee || 0); }, glee: () => st.glee, up: a => up(a) * RAD, low: a => low(a) * RAD, corner: a => corner(a) * RAD, /** 0 open .. 1 closed */ closed: () => smooth(st.lid), /** 0 till the lids are near each other .. 1 they have met */ shut };
}
// a lid from its inner edge outwards and away from the opening: [degrees from the rim, radius in eyes, the dark line, the wet pink, the shade of the fold].
// k 0 open .. 1 shut: shut, the lids lie flatter, the fold is gone and one thin line is left, with no wet edge and no step
const mix = (open, shut, k) => open.map((q, i) => [0, 1, 2, 3, 4].map(c => lerp(q[c] || 0, shut[i][c] || 0, k)));
const UPPER = (fold, k = 0) => { const c = fold.at, d = fold.deep;
  return mix([[5, 1.04, 0, 1], [1.4, 1.056, 0, 1], [-.5, 1.09, .5, .55], [-.2, 1.132, 1], [1.7, 1.158, 1], [4.4, 1.164, .3], [c * .6, 1.155], [c - 2.6, 1.158 - .02 * d, 0, 0, .25 * d], [c, 1.162 - .1 * d, 0, 0, d], [c + 2.4, 1.166 - .012 * d, 0, 0, .15 * d], [c + 11, 1.17], [c + 26, 1.15], [c + 46, 1.12], [c + 66, 1.09], [c + 92, 1.05], [c + 110, 1.0]],
    [[5, 1.04], [1.4, 1.056], [-.6, 1.072, .6], [-.3, 1.09, 1], [2.6, 1.098, 1], [5.4, 1.101, .12], [c * .6, 1.102], [c - 2.6, 1.101], [c, 1.099], [c + 2.4, 1.097], [c + 11, 1.09], [c + 26, 1.075], [c + 46, 1.058], [c + 66, 1.046], [c + 92, 1.032], [c + 110, 1.0]], k); };
const LOWER = (k = 0) => mix([[5, 1.03, 0, 1], [1.4, 1.042, 0, 1], [-.4, 1.062, .3, .7], [-.1, 1.078, .7, .25], [1.6, 1.086, .35, .1], [4.5, 1.084], [10, 1.068], [15, 1.062], [21, 1.056], [36, 1.046], [54, 1.032], [72, 1.01]],
  [[5, 1.03], [1.4, 1.042], [-.4, 1.062], [-.1, 1.078], [1.6, 1.086], [4.5, 1.087], [10, 1.083], [15, 1.079], [21, 1.074], [36, 1.062], [54, 1.042], [72, 1.015]], k);
/** A row more between the rows away from the rim: the join with the skin needs them */
const fine = rows => rows.flatMap((q, i) => i > 4 && i < rows.length - 1 ? [q, q.map((v, c) => (v + rows[i + 1][c]) / 2)] : [q]);
/** Where lash number i of n grows: the angle to the side in radians (the outer corner is at s * wide), how long it is (0..1) and which tuft it belongs to */
function seat(S, s, i, n, from = -.5, to = .9) { const k = (i + .5) / n, a = s * S.wide * lerp(from, to, k), long = lerp(.5, 1, smooth(k * 1.25)) * (1 - .18 * smooth((k - .82) / .18)), g = Math.min(Math.ceil(n / 3) - 1, Math.floor(i / 3)), mid = s * S.wide * lerp(from, to, (Math.min(n - 1, g * 3 + 1) + .5) / n); return { a, long: long * (i % 3 === 1 ? 1 : .86), mid }; }
/** The root of a lash on the rim and its frame: x along the lid, y up the lid, z out of the eye */
function root(S, a, r, low) { const b = low ? S.low(a) - 1.2 * RAD : S.up(a) + .6 * RAD, p = r * (low ? 1.082 : lerp(1.15, 1.095, S.shut())), x = [Math.cos(a), -Math.sin(a) * Math.sin(b), -Math.sin(a) * Math.cos(b)], y = [0, Math.cos(b), -Math.sin(b)], z = point(a, b, 1); return { at: point(a, b, p), x, y, z }; }

/** kit: { T3, sheet, tube, ball, group, mat, lin } of dolls.js; g: the group of one eye; o: { r, s, color: of the lid, kind, corner: false for a cat } */
function build({ T3, sheet, tube, ball, group, mat, lin }, g, E, o) {
  const { r, s } = o, L = E.lashes, S = shape(E, s), big = E.lens ? 1.1 : 1, skin = lin(o.color), line = E.line ?? (L ? 1 : .42), dark = lin(L?.color || '#2a1610'), M = mat(o.kind, null), N = 48;
  /* past the corners there is no rim: no line and no wet edge there */ const tone = (q, weight, a, base) => { const edge = 1 - smooth((Math.abs(a) - S.wide * .9) / (S.wide * .14)), inner = 1 - (.85 + .15 * S.shut()) * smooth((-a * s / S.wide - .4) / .4) /* the line thins out to the nose: dark there, it reads as a frown */; return base.map((v, i) => lerp(lerp(v * (1 - .28 * q[4]), v * [.8, .42, .42][i], .8 * q[3] * edge), dark[i], q[2] * weight * edge * inner)); };
  // the colour is that of the face at the same place, when the head is painted; the line of a shut eye thins out to both corners
  // the painted shadow of the socket is not on what stands out of it: the lid has it where it meets the face and is lighter in front
  const lit = (c, out) => c.map((v, i) => lerp(v, skin[i], .8 * smooth(out)));
  let red = 0; /* the red of the cheeks goes over the lids and the ring too, or they stay as a pale disc */
  const lid = (rim, sign, weight, nv) => { const G = group(g), m = sheet(G, M, N, nv, () => [0, 0, r], { wrap: false, paint: () => skin }), C = m.geometry.attributes.color, R = m.geometry.attributes.rest;
    return (rows, shut) => { let n = 0; m.put((u, v, i, j) => { const a = (u - .5) * 2 * SIDE * sign, q = rows[j], thin = 1 - shut * .8 * smooth((Math.abs(a) / S.wide - .45) / .5), d = q[0] > -1 && q[0] < 6 ? q[0] * lerp(1, thin * (1 + .8 * S.glee()), shut) : q[0], p = point(a, clamp(rim(a) + sign * d * RAD, -115 * RAD, 122 * RAD), q[1] * r * big), h = o.tone ? lit(o.tone(p), (p[2] / (q[1] * r * big) - .3) / .55) : skin, c = tone(q, lerp(weight, sign > 0 ? Math.max(weight, .92) : weight, shut) * thin, a, h) /* a shut eye has to be read from afar: its line is always dark */, w = o.head ? o.head(p) : p; if (red && o.flush) o.flush(w, red).forEach((v, i) => { c[i] *= v; }); R.setXYZ(n, w[0], w[1], w[2]); /* the grain of the skin is that of the head, so the join is not seen */ C.setXYZ(n++, c[0], c[1], c[2]); return p; }); C.needsUpdate = R.needsUpdate = true; }; };
  const fold = () => ({ at: lerp(15, 30, S.closed()), deep: (E.crease ?? .85) * (1 - smooth((S.closed() - .2) / .7)) });
  const up = lid(S.up, 1, line, fine(UPPER({ at: 15, deep: 0 })).length - 1), low = lid(S.low, -1, E.lineLow ?? (L ? .3 : .06), fine(LOWER()).length - 1);
  // lashes: every hair is made once and its root is carried with the rim
  const hairs = [];
  if (L && !E.lens) {
    const hairM = mat('matt', L.color || '#1a0f0c'), paleM = mat('matt', '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt((L.color || '#1a0f0c').slice(i, i + 2), 16), parseInt(o.color.slice(i, i + 2), 16), .42)).toString(16).padStart(2, '0')).join('')), n = L.n ?? 16, len = (L.long ?? .55) * r, curl = L.curl ?? 1, spread = L.spread ?? 1, thick = (L.thick ?? .042) * r;
    const grow = (seat_, under) => { const { a, long, mid } = seat_, l = len * long * (under ? .26 : 1), k = a * s / S.wide, gather = under ? 0 : (mid - a) * r * 1.16 * .8, lean = s * spread * l * (.12 + .42 * k), up_ = under ? -1 : 1, G = group(g), c = under ? .5 : curl;
      const m = tube(G, under ? paleM : hairM, [[0, 0, -.02 * r], [lean * .22, -.04 * l * up_, .42 * l], [lean * .6 + gather * .4, .1 * c * l * up_, .76 * l], [lean + gather, .52 * c * l * up_, .93 * l]], [thick * (under ? .36 : 1), thick * (under ? .28 : .8), thick * (under ? .18 : .48), thick * .08], { seg: [5, 9] }); m.castShadow = false; hairs.push({ G, a, under }); };
    for (let i = 0; i < n; i++) grow(seat(S, s, i, n), false); for (let i = 0; i < (L.low || 0); i++) grow(seat(S, s, i, L.low, .04, .84), true);
  }
  const corner = o.corner !== false && !E.lens ? ball(g, mat('vinyl', '#' + [1, 3, 5].map((i, c) => Math.round(parseInt(o.color.slice(i, i + 2), 16) * [.95, .76, .74][c]).toString(16).padStart(2, '0')).join('')), 0, 0, 0, [r * .17, r * .045, r * .045], { seg: [12, 8] }) : null; if (corner) corner.castShadow = false;
  const Mx = new T3.Matrix4(), X = new T3.Vector3(), Y = new T3.Vector3(), Z = new T3.Vector3(), turnX = new T3.Quaternion(), AXIS = new T3.Vector3(1, 0, 0);
  // the white, the iris and the pupil, darkened under the upper lid: painted anew, in the frame of the lid, for the way the eye looks
  const painted = [], v = new T3.Vector3();
  const shade = turn => { turn.updateMatrix(); for (const { m, base } of painted) { m.updateMatrix(); const P = m.geometry.attributes.rest.array, C = m.geometry.attributes.color; for (let i = 0; i < C.count; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m.matrix).applyMatrix4(turn.matrix); const l = v.length() || 1, a = Math.asin(clamp(v.x / l, -1, 1)), b = Math.atan2(v.y, v.z), w = Math.abs(a) / S.wide, under = 1 - smooth((S.up(a) - b) / (L ? 30 * RAD : 24 * RAD)), k = (1 - (L ? .66 : .56) * under) * (1 - .12 * (1 - smooth((b - S.low(a)) / (10 * RAD)))) * (1 - .22 * smooth((w - .45) / .6)); C.setXYZ(i, base[0] * k, base[1] * k * (1 - .03 * under), base[2] * k); } C.needsUpdate = true; } };
  // a shut lid is a ball that goes into the head, and the two cross in a sharp circle: a ring of skin lies over the crossing, from the lid to the face
  const ring = !o.skin || E.lens || o.corner === false || E.fillet === false ? null : sheet(g.parent, M, AROUND, ACROSS, () => [0, 0, 0], { paint: () => skin }); if (ring) ring.castShadow = false;
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, add = (p, v, k = 1) => p.map((q, i) => q + v[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let was = ''; const edge = [];
  const fillet = (upper, lower, k) => {
    const z = 1 - FLAT * k, o0 = o.head([0, 0, 0]), far = (rows, d) => { let i = 4; while (i < rows.length - 2 && rows[i + 1][0] < d) i++; const a = rows[i], b = rows[i + 1]; return lerp(a[1], b[1], clamp((d - a[0]) / (b[0] - a[0] || 1))); };
    // the lids in the direction th round the eye and ph away from its front: the point (in the frame of the eye and of the head) and how far past a rim it is, in degrees
    const lidAt = (th, ph) => { const d = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)], a = Math.asin(d[0]), b = Math.atan2(d[1], d[2]), u = S.up(a), l = S.low(a), top = b >= (u + l) / 2, past = (top ? b - u : l - b) / RAD, p = d.map(v => v * far(top ? upper : lower, past) * r * big); return { p, q: o.head([p[0], p[1], p[2] * z]), d, past }; };
    const halve = (lo, hi, yes) => { for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; if (yes(m)) hi = m; else lo = m; } return hi; }, margin = lerp(6, -40, k);
    const cols = Array.from({ length: AROUND }, (_, i) => {
      const th = -i / AROUND * 2 * Math.PI, cross_ = halve(.1, 2.3, ph => o.skin.under(lidAt(th, ph).q)), X = lidAt(th, cross_), C = o.skin.at(X.q), step = .3 * r / Math.hypot(...X.p);
      const free = X.past < margin ? cross_ : halve(0, cross_, ph => lidAt(th, ph).past >= margin), room = smooth((cross_ - free) / step);
      // outwards along the face, wider under the brow than under the eye; not past the middle of the face, where the other eye has the other half
      const side = o.head([Math.cos(th), Math.sin(th), 0]).map((v, c) => v - o0[c]), m = unit(add(side, C.n, -dot(side, C.n))), want = r * (.55 + .08 * Math.sin(th)), half = m[0] * s < 0 ? Math.max(0, s * C.p[0]) / Math.max(.2, Math.abs(m[0])) : want, near = smooth(half / want * 2.5), wide = Math.min(want, half) * room;
      const inPh = cross_ - Math.min(step, cross_ - free) * near, I = lidAt(th, inPh), J = lidAt(th, inPh + .03), O = o.skin.at(add(C.p, m, wide)), n0 = unit(o.head([I.d[0], I.d[1], I.d[2] / z]).map((v, c) => v - o0[c])), n1 = O.n;
      const c0 = o.tone ? lit(o.tone(I.p), (I.p[2] / Math.hypot(...I.p) - .3) / .55) : skin, c1 = o.tone && O.paint || skin, P0 = add(I.q, n0, -.025 * r), P1 = add(O.p, n1, -.007 * r), gone = wide < .02 * r || cross_ - inPh < .1 * step, L = .6 * Math.hypot(...P1.map((v, c) => v - P0[c])) /* shorter tangents: a broader hollow */;
      const t0 = unit(J.q.map((v, c) => v - I.q[c])), t1 = unit(add(m, n1, -dot(m, n1)));
      edge[i] = gone ? 9 : inPh;
      return Array.from({ length: ACROSS + 1 }, (_, j) => { const t = j / ACROSS, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, (t3 - 2 * t2 + t) * L, 3 * t2 - 2 * t3, (t3 - t2) * L]; let p = gone ? add(C.p, C.n, -.03 * r) : P0.map((v, c) => h[0] * v + h[1] * t0[c] + h[2] * P1[c] + h[3] * t1[c]);
        // the socket is hollow: where the curve would go under the skin it rides on it, and only its outer edge goes under
        if (!gone && j > 1 && j < ACROSS) { const Q = o.skin.at(p), up_ = dot(add(p, Q.p, -1), Q.n), least = r * .045 * (1 - t2 * t2) - .007 * r; if (up_ < least) p = add(p, Q.n, (least - up_) * smooth((t - .15) / .35)); }
        return { p, c: c0.map((v, c) => lerp(v, c1[c], smooth(t))), n0, n1, gone, t }; });
    });
    ring.put((u, v, i, j) => cols[i % AROUND][j].p);
    const G = ring.geometry.attributes, N = G.normal, C = G.color, R = G.rest;
    for (let j = 0, n = 0; j <= ACROSS; j++) for (let i = 0; i <= AROUND; i++, n++) { const q = cols[i % AROUND][j], a = q.gone ? 0 : 1 - smooth(q.t / .4), b = q.gone ? 1 : smooth((q.t - .5) / .45), v = unit([N.getX(n), N.getY(n), N.getZ(n)].map((g_, c) => lerp(lerp(g_, q.n0[c], a), q.n1[c], b))); N.setXYZ(n, ...v); C.setXYZ(n, ...(red && o.flush ? o.flush(q.p, red).map((v, c) => v * q.c[c]) : q.c)); R.setXYZ(n, ...q.p); }
    C.needsUpdate = R.needsUpdate = N.needsUpdate = true;
    // a lash whose root the ring covers would show as a dot: the tip of it, coming out of the skin
    for (const h of hairs) { const [x, y, q] = h.G.position.toArray(), i = (Math.round(-Math.atan2(y, x) / (2 * Math.PI) * AROUND) + 2 * AROUND) % AROUND; h.G.visible = Math.acos(q / Math.hypot(x, y, q)) < edge[i] + .02; }
  };
  return { shape: S,
    /** a part of the eyeball of one colour: it gets the shadow of the lid */
    shaded(mesh, color) { mesh.material = mat('gloss', null); const n = mesh.geometry.attributes.position.count, c = lin(color), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(c, i * 3); mesh.geometry.setAttribute('color', new T3.BufferAttribute(C, 3)); painted.push({ m: mesh, base: c }); return mesh; },
    set(state, turn) {
      S.set(state); red = state.blush || 0; const shut = S.closed(), k = S.shut(); up(fine(UPPER(fold(), k)), k); low(fine(LOWER(k)), k); if (!E.lens) g.scale.z = 1 - (o.corner === false ? .1 : FLAT) * k; /* a cat's lids would sink into the fur */ /* a shut eye does not stand out as far as an open one */
      for (const h of hairs) { const q = root(S, h.a, r * big, h.under); h.G.position.set(...q.at); h.G.quaternion.setFromRotationMatrix(Mx.makeBasis(X.set(...q.x), Y.set(...q.y), Z.set(...q.z))); h.G.quaternion.multiply(turnX.setFromAxisAngle(AXIS, (h.under ? lerp(24, 6, shut) : lerp(-4, 58, smooth((shut - .08) / .8))) * RAD)); }
      if (corner) { const a = -s * S.wide; corner.position.set(...point(a, (S.up(a) + S.low(a)) / 2, r * .985)); corner.rotation.y = a; corner.visible = k < .5; }
      shade(turn);
      const key = [state.lid, state.under, state.brow, state.glee, red].join(); if (ring && key !== was) { was = key; fillet(fine(UPPER(fold(), k)), fine(LOWER(k)), k); }
    } };
}
return { shape, seat, root, point, build, UPPER, LOWER };
});
