// The nose and the ears of a doll (62-features.md): sculpted, each one surface that grows out of the head, not balls and pipes stuck to it.
// In a design: nose: { long, width, tip, ... }, ears: { size, out, ... }. They are built once. The maths loads in plain Node; nose() and ears() need the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Features = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const RAD = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, gauss = x => Math.exp(-x * x);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
/** A point of the face: side and up in degrees, out along the look of the head */
const onto = S => (a, e, out = 0) => add(S(a * RAD, e * RAD), dirOf(a * RAD, e * RAD), out);

// ---------------------------------------------------------------- the front of the head as a height over x, y: for a distance to it, and for the angles (the colour) under a point
const X0 = -1.1, Y0 = -.9, CELL = .01, NX = 221, NY = 181;
function front(S) {
  const Z = new Float32Array(NX * NY).fill(-9), A = new Float32Array(NX * NY), E = new Float32Array(NX * NY), na = 100, ne = 84, P = [];
  for (let j = 0; j <= ne; j++) for (let i = 0; i <= na; i++) { const a = -82 + 164 * i / na, e = -66 + 132 * j / ne; P.push([...S(a * RAD, e * RAD), a, e]); }
  const tri = (p, q, r) => { const d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]); if (Math.abs(d) < 1e-12) return; const lo = (k, o) => Math.max(0, Math.ceil((Math.min(p[k], q[k], r[k]) - o) / CELL)), hi = (k, o, n) => Math.min(n - 1, Math.floor((Math.max(p[k], q[k], r[k]) - o) / CELL));
    for (let y = lo(1, Y0); y <= hi(1, Y0, NY); y++) for (let x = lo(0, X0); x <= hi(0, X0, NX); x++) { const px = X0 + x * CELL, py = Y0 + y * CELL, u = ((q[1] - r[1]) * (px - r[0]) + (r[0] - q[0]) * (py - r[1])) / d, v = ((r[1] - p[1]) * (px - r[0]) + (p[0] - r[0]) * (py - r[1])) / d, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const z = u * p[2] + v * q[2] + w * r[2], k = y * NX + x; if (z > Z[k]) { Z[k] = z; A[k] = u * p[3] + v * q[3] + w * r[3]; E[k] = u * p[4] + v * q[4] + w * r[4]; } } };
  for (let j = 0; j < ne; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; tri(P[a], P[a + 1], P[b]); tri(P[b], P[a + 1], P[b + 1]); }
  const read = (G, x, y) => { const fx = clamp((x - X0) / CELL, 0, NX - 1.001), fy = clamp((y - Y0) / CELL, 0, NY - 1.001), i = Math.floor(fx), j = Math.floor(fy), k = j * NX + i, u = fx - i, v = fy - j; return lerp(lerp(G[k], G[k + 1], u), lerp(G[k + NX], G[k + NX + 1], u), v); };
  const z = (x, y) => read(Z, x, y), normal = (x, y) => unit([z(x - .012, y) - z(x + .012, y), z(x, y - .012) - z(x, y + .012), .024]);
  return { z, normal, angles: (x, y) => [read(A, x, y), read(E, x, y)], /** how far a point is in front of the face, about */ off: p => (p[2] - z(p[0], p[1])) * normal(p[0], p[1])[2] };
}

// ---------------------------------------------------------------- distances (below 0: inside)
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
/** The same, but it leaves the other surface without a corner: the edge of a nose on the face is not seen */
const melt = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * h * k / 6; };
const cone = (p, a, b, ra, rb, flat = 1) => { const d = sub(b, a), q = sub(p, a); q[0] /= flat; const t = clamp(dot(q, d) / dot(d, d)); return (Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - lerp(ra, rb, t)) * Math.min(1, flat); };
const oval = (x, y, z, r) => { const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r); };
const toLine = (p, a, b) => { const d = sub(b, a), q = sub(p, a), t = clamp(dot(q, d) / dot(d, d)); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t); };

/** A nose on a head S(side, up) in radians. o, all optional: up, down: the height of the root of the bridge and of the tip, degrees; long: how far the tip stands from the face; width: of the bridge; tip: its size; lift: the tip goes up;
 *  hump; wings: 0..1.5; nostrils: 0..1.5; crooked: -1..1; mouth: the height of the mouth, the nose stays above it. -> point(u, v): u goes round, v from the tip (0) to the edge (1) */
function noseShape(S, o = {}) {
  const { up = 14, down = -6, long = .18, width = .12, tip = .13, lift = 0, hump = 0, wings = 1, nostrils = 1, crooked = 0, mouth = -36 } = o;
  const on = onto(S), F = front(S), R = Math.hypot(...S(0, down * RAD)), r = tip * .76;
  const top = on(0, up, -width * .3), mid = add(on(0, lerp(up, down, .52), long * .46 + hump), [crooked * .035, 0, 0]), T = add(on(0, down, long), [crooked * .05, lift, 0]);
  const rw = [tip * .42 * wings, tip * .44 * wings, tip * .6 * wings], W = [-1, 1].map(s => add(T, [s * tip * .72, -tip * .2, -tip * .68])), comic = smooth((long - .28) / .14);
  const crease = W.map((c, i) => { const s = i ? 1 : -1; return [add(c, [s * rw[0] * .05, rw[1] * 1.05, rw[2] * .25]), add(c, [s * rw[0] * .85, rw[1] * .6, -rw[2] * .2]), add(c, [s * rw[0] * 1.08, -rw[1] * .25, -rw[2] * .35])]; });
  const holes = [-1, 1].map(s => ({ c: add(T, [s * r * .52, -r * .8, -r * .1]), s })), hr = [r * .27 * nostrils, r * .42 * nostrils, r * .46 * nostrils], turn = 28 * RAD;
  const hole = p => { let k = 9; if (!nostrils) return k; for (const { c, s } of holes) { const q = sub(p, c), cs = Math.cos(s * turn), sn = Math.sin(s * turn); k = Math.min(k, oval(q[0] * cs - q[2] * sn, q[1], q[0] * sn + q[2] * cs, hr)); } return k; };
  const long_ = long > .35, C0 = on(0, long_ ? lerp(down, up, .3) : down, -.05), knee = add(mix(C0, T, .42), [0, hump, 0]);
  const field = p => {
    let n = long_ ? smin(smin(cone(p, C0, knee, width * .6, width * .38), cone(p, knee, T, width * .38, tip * .5), .03), cone(p, top, knee, width * .26, width * .3), .04) : smin(cone(p, top, mid, width * .27, width * .34 + hump * .25, .92), cone(p, mid, T, width * .34 + hump * .25, tip * .55, .95), .03); n = smin(n, oval(p[0] - T[0], p[1] - T[1], p[2] - T[2], [r * 1.03, r * .93, r]), long_ ? .03 : .05);
    if (wings) for (let i = 0; i < 2; i++) n = smin(n, oval(p[0] - W[i][0], p[1] - W[i][1], p[2] - W[i][2], rw), .016);
    if (!long_) n = smin(smin(n, cone(p, on(0, lerp(down, up, .5), -.03), mid, width * .26, width * .28), .03), cone(p, on(0, down, -.03), T, Math.max(tip * .5, width * .34), r * .8), .025);
    let f = melt(F.off(p), n, .085); if (wings) for (const c of crease) f += .011 * Math.min(1, wings) * gauss(Math.min(toLine(p, c[0], c[1]), toLine(p, c[1], c[2])) / .017);
    return -smin(-f, hole(p), .016);
  };
  // the edge of the nose on the face: an oval, narrow at the top, above the mouth
  const base = lerp(Math.max(tip * 1.3, width * 1.2), width * 1.25, comic), wide = Math.asin(Math.min(.9, base / R)) / RAD + 8, deg = x => Math.asin(Math.min(.9, x / R)) / RAD, midE = down + 1, hi = up + 7, lo = Math.max(mouth + 7.5, down - deg(lerp(r, width * .6, comic) + Math.max(0, -lift)) - 9);
  const edge = f => { const c = Math.cos(f), s = Math.sin(f); return [s * wide * (c > 0 ? 1 - .42 * c : 1), c >= 0 ? midE + (hi - midE) * c : midE + (midE - lo) * c]; };
  // rays go out from inside. A short nose is seen whole from one point under the skin; a long one is a tip, then a stem, then it opens onto the face
  const Z = long_ ? [0, 0, 1] : unit(sub(T, C0)), Xa = unit(cross([0, 1, 0], Z)), Ya = cross(Z, Xa), PART = .36, STEM = .36;
  /** From inside: the first place that is outside */
  const meet = (q, d) => { let a = 0, b = .012; while (field(add(q, d, b)) < 0 && b < 1.2) { a = b; b += .012; } for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (field(add(q, d, m)) < 0) a = m; else b = m; } return add(q, d, (a + b) / 2); };
  /** Sideways from the stem, more and more forward near the face, so that a ray does not run off inside the head */
  const lean_ = (d, k) => unit(add(d, [0, 0, 1], .85 * k ** 3));
  /** From the direction d (k 0) towards e (k 1) */
  const turned = (d, e, k) => { const t = Math.acos(clamp(dot(d, e), -1, 1)); return t < 1e-4 ? d : unit(add(d.map(x => x * Math.sin(t * (1 - k))), e, Math.sin(t * k))); };
  const cast = (u, v) => {
    const f = u * TAU, radial = add(Xa.map(x => x * Math.sin(f)), Ya, Math.cos(f)), [a, e] = edge(f), at = on(a, e), goal = unit(sub(at, C0)); let p, sunk = 0, s = 0;
    if (!long_) { s = v; p = meet(C0, turned(Z, goal, v)); }
    else if (v <= PART) { const t = v / PART * Math.PI / 2; p = meet(T, unit(add(Z.map(x => x * Math.cos(t)), radial, Math.sin(t)))); }
    else if (v < PART + STEM) { const k = (v - PART) / STEM; p = meet(mix(T, C0, k), lean_(radial, k)); }
    else { s = (v - PART - STEM) / (1 - PART - STEM); p = meet(C0, turned(lean_(radial, 1), goal, s)); }
    return s >= 1 - 1e-9 ? at : p;
  };
  // the net is pulled even over the surface: what a ray missed (under a wing, inside a nostril) is taken by the points around it
  const nu = 104, nv = 76, W1 = nu + 1, G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) G.push(cast(i / nu, j / nv));
  const onSkin = p => { const e = .0015, f = field(p); const g = [field([p[0] + e, p[1], p[2]]) - f, field([p[0], p[1] + e, p[2]]) - f, field([p[0], p[1], p[2] + e]) - f], n = dot(g, g); if (!n) return p; let k = f * e / n; const far = Math.abs(k) * Math.sqrt(n) / e; if (far > .012) k *= .012 / far; return add(p, g, -k); };
  for (let turn_ = 0; turn_ < 14; turn_++) { const was = G.slice(); for (let j = long_ && turn_ > 2 ? Math.round(nv * .56) : 1; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * nu + i, l = was[j * nu + (i + nu - 1) % nu], r = was[j * nu + (i + 1) % nu], d = was[q - nu], t = was[q + nu]; G[q] = onSkin(mix(was[q], [0, 1, 2].map(c => (l[c] + r[c] + d[c] + t[c]) / 4), .7)); }
    if (!long_ || turn_ < 3) { const pole = onSkin([0, 1, 2].map(c => G.slice(nu, 2 * nu).reduce((a, p) => a + p[c], 0) / nu)); for (let i = 0; i < nu; i++) G[i] = pole; } }
  for (let j = 0; j <= nv; j++) { const s = j / nv; for (let i = 0; i < nu; i++) { const q = j * nu + i; let p = G[q]; if (j < nv && j) p = onSkin(p); /* where there is no nose the sheet goes just under the skin of the head, so the two never fight */ const h = F.off(p), k = .0011 * Math.max(smooth((s - .9) / .1), 1 - smooth(h / .008)); G[q] = k ? add(p, F.normal(p[0], p[1]), -k) : p; } }
  const point = (u, v) => { const x = clamp(u) * nu, y = clamp(v) * nv, i = Math.floor(x), j = Math.min(nv - 1, Math.floor(y)), a = j * nu + i % nu, b = j * nu + (i + 1) % nu, fx = x - i, fy = y - j; return mix(mix(G[a], G[b], fx), mix(G[a + nu], G[b + nu], fx), fy); };
  return { nu, nv, pole: Z, point, field, hole, F, T, W, tip: r, edge, on };
}

// ---------------------------------------------------------------- an ear. In its own plane: x to the back of the head, y up, z away from the head
/** o, all optional: y: its height on the head, degrees; size; w, h: half of the width and of the height; out: how far its back edge stands off, degrees; lift: the whole ear off the head; lean: the top goes back, degrees; lobe: 0..1.5; point: 0..1;
 *  side: -1 the doll's right, 1 its left. -> point(u, v): u goes round, v from the hollow (0) over the rim to the root on the head (1) */
function earShape(S, o = {}, side = 1) {
  const { y = 2, size = 1, out = 24, lift = .022, lean = 10, lobe = 1, point = 0 } = o, w = (o.w ?? .125) * size, h = (o.h ?? .185) * size, thick = .042 * Math.sqrt(size);
  const on = onto(S), at = on(90, y), N = [1, 0, 0], t = out * RAD, l = lean * RAD, Xp = [Math.sin(t), 0, -Math.cos(t)], Zp = [Math.cos(t), 0, Math.sin(t)], Xa = add(Xp.map(v => v * Math.cos(l)), [0, 1, 0], -Math.sin(l)), Ya = add([0, Math.cos(l), 0], Xp, Math.sin(l));
  const O = add(add(at, N, lift + Math.sin(t) * w * .55), Xp, w * .12), world = (x, yy, z) => add(add(add(O, Xa, x), Ya, yy), Zp, z);
  const skinAt = p => { const d = Math.hypot(...p), a = Math.atan2(p[0], p[2]), e = Math.asin(p[1] / d), q = S(a, e); return { q, gap: d - Math.hypot(...q), a: a / RAD, e: e / RAD }; };
  /** The outline: a wide round top, a narrower lobe */
  const outline = f => { const c = Math.cos(f), s = Math.sin(f), low = Math.max(0, -s); let x = w * c * (1 + .1 * s - .2 * low * low), yy = h * s * (1 + .12 * (lobe - 1) * low ** 4); const p = point * gauss((f - 1.05) / .32); return [x + p * w * .22, yy * (1 + p * .34)]; };
  const sector = f => { const s = Math.sin(f), c = Math.cos(f); return { rim: clamp(.35 + .75 * smooth((s + .5) / .9) + .3 * c) * smooth((c + .99) / .35 + Math.max(0, s) * .9), lobe: smooth((-s - .55) / .3), front: smooth((-c - .6) / .35) * (1 - .6 * smooth(Math.abs(s) * 1.4 - .5)) }; };
  /** The front of the ear over (rho, angle): the hollow, the inner ridge with its fork, the groove, the little flap before the hole */
  const relief = (rho, f) => {
    const Q = sector(f), [ox, oy] = outline(f), x = ox * rho, yy = oy * rho, soft = 1 - Q.lobe;
    let z = .016 - .048 * size * gauss(Math.hypot((x + w * .16) / (w * .36), (yy + h * .08) / (h * .3))); // the hollow
    z += .034 * size * gauss((rho - .52) / .11) * soft * clamp(.3 + Math.cos(f) * .9 + Math.sin(f) * .5); // the inner ridge
    z -= .012 * size * gauss((rho - .72) / .09) * soft * Q.rim; // the groove under the rim
    z += .022 * size * smooth((rho - .7) / .16) * Q.rim; // the rim stands up
    z += .046 * size * gauss(Math.hypot((x + w * .66) / (w * .24), (yy + h * .15) / (h * .17))); // the flap before the hole
    z += .008 * Q.lobe * gauss((rho - .7) / .22);
    return z - .03 * Q.front * rho * rho;
  };
  const F1 = .52, F2 = .7;
  const local = (u, v) => {
    const f = -u * TAU, Q = sector(f), [ox, oy] = outline(f), R = .85, th = thick * (.55 + .45 * Q.rim + .25 * Q.lobe);
    if (v <= F1) { const rho = v / F1 * R, k = 1 - rho / R; return { x: ox * rho - w * .14 * k * k, y: oy * rho - h * .06 * k * k, z: relief(rho, f), rho, f, side: 0, Q }; }
    const zr = relief(R, f);
    if (v <= F2) { const b = (v - F1) / (F2 - F1) * Math.PI, rho = R + (1 - R) * Math.sin(b) * (1 + .15 * Q.rim); return { x: ox * rho, y: oy * rho, z: zr - th / 2 + th / 2 * Math.cos(b), rho, f, side: b / Math.PI, Q }; }
    const s = (v - F2) / (1 - F2), rho = lerp(R, .5, s); return { x: ox * rho, y: oy * rho, z: zr - th - .012 * Math.sin(s * Math.PI), rho, f, side: 1, back: s, Q };
  };
  const right = (u, v) => {
    const L = local(u, v); let p = world(L.x, L.y, L.z);
    if (L.back !== undefined) { const root = skinAt(world(L.x, L.y, 0)).q, q = add(root, unit(root), -.022); p = mix(p, q, smooth(L.back)); }
    else if (L.side === 0 && L.rho < .75) { const g = skinAt(p), least = .008 + L.z * .25 + .03 * size * L.rho * L.rho; if (g.gap < least) p = add(p, unit(p), (least - g.gap) * (1 - smooth((L.rho - .55) / .2))); }
    return p;
  };
  const fn = side > 0 ? right : (u, v) => { const p = right(1 - u, v); return [-p[0], p[1], p[2]]; };
  const lobeAt = (() => { const p = right(.25, F1 + (F2 - F1) * .5); return [side * (p[0] + .006), p[1] + .008, p[2]]; })();
  return { w, h, point: fn, local: (u, v) => local(side > 0 ? u : 1 - u, v), lobe: lobeAt, at: [side * at[0], at[1], at[2]], skinAt };
}

// ---------------------------------------------------------------- on a doll. K: what dress() of dolls.js gets ({ sheet, mat, lin, head, S, skin, D, ball })
const painted = new WeakMap();
/** The skin of this head, coloured point by point: the same stuff as the head itself, so no step of colour shows at the edge */
function flesh(K) {
  const { D, mat, lin, skin } = K, tone = D.head.tone; if (tone) return { m: mat(D.skinKind || 'latex', null), base: tone };
  let m = painted.get(skin); if (!m) { m = skin.clone(); m.vertexColors = true; m.color.set('#ffffff'); m.onBeforeCompile = skin.onBeforeCompile; m.customProgramCacheKey = () => 'flesh' + skin.customProgramCacheKey(); painted.set(skin, m); } const c = lin(D.skin); return { m, base: () => c };
}
function nose(K, o = {}) {
  const { sheet, lin, S, D } = K, N = noseShape(S, { mouth: D.mouth ? D.mouth.at : -45, ...o }), { m, base } = flesh(K), red = lin(o.redden || '#bf5f4a'), dark = lin('#2c0d09'), blush = o.red ?? .22;
  const mesh = sheet(K.under || K.head, m, N.nu, N.nv, (u, v) => N.point(u, v), { paint: (u, v, p) => { const [a, e] = N.F.angles(p[0], p[1]); let c = base(a, e); const q = sub(p, N.T), k = Math.max(gauss(Math.hypot(...q) / (N.tip * 1.5)), ...N.W.map(w => .8 * gauss(Math.hypot(...sub(p, w)) / (N.tip * .8)))); c = mix(c, red, blush * k * smooth(N.F.off(p) / .04)); const h = N.hole(p); return mix(c, dark, .94 * smooth((.02 - h) / .018)); } });
  const normals = mesh.geometry.attributes.normal; for (let i = 0; i <= N.nu; i++) normals.setXYZ(i, ...N.pole);
  mesh.name = 'nose'; mesh.userData = { S, shape: N }; return mesh;
}
function ears(K, o = {}) {
  const { sheet, lin, S, mat, ball } = K, { m, base } = flesh(K), red = lin(o.redden || '#bd5a48'), deep = lin('#713023');
  return [-1, 1].map(side => {
    const E = earShape(S, o, side), mesh = sheet(K.under || K.head, m, 64, 50, (u, v) => E.point(u, v), { paint: (u, v, p) => {
      const L = E.local(u, v), g = E.skinAt(p); let c = base(g.a, g.e); const soft = L.back === undefined ? 1 : 1 - smooth(L.back * 1.3);
      c = mix(c, red, .34 * soft * clamp(smooth((L.rho - .7) / .25) * (.4 + .6 * L.Q.rim) + L.Q.lobe * smooth((L.rho - .4) / .4)));
      if (L.side === 0) c = mix(c, deep, clamp(.66 * gauss(Math.hypot((L.x + E.w * .18) / (E.w * .3), (L.y + E.h * .08) / (E.h * .24))) + .22 * gauss((L.rho - .71) / .09) * L.Q.rim * (1 - L.Q.lobe)));
      return c; } });
    mesh.name = 'ear'; mesh.userData = { S, shape: E, side };
    if (o.ring) { const b = ball(K.under || K.head, mat('light', o.ring, { lit: 2.2 }), ...E.lobe, .032); b.castShadow = false; }
    return mesh;
  });
}
/** What the design asks for */
function build(K, D) { if (D.nose) nose(K, D.nose); if (D.ears) ears(K, D.ears); }
return { front, noseShape, earShape, nose, ears, build };
});
