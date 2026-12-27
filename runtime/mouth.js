// The mouth of a doll (61-mouth.md): built like a real one. The upper teeth belong to the skull and never move on the face, the lower ones go down with the jaw,
// the lips are a window over them, and behind the window there is a hollow. The maths loads in plain Node; build() needs the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Mouth = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], gauss = x => Math.exp(-x * x);
const PIVOT = .16, CURL = 11.5, OPEN = .62, SEEN = .8;
/** The movement of a mouth M on a surface S(side, up) in radians. All angles outside are degrees: side 0 is the front, up 0 the middle of the head.
 *  set(state) first; then up(u), low(u): the edges of the lips for u -1..1; on(side, up, out, w): a point of the living face; w: how much of the jaw is in it */
function shape(M, S) {
  const st = { open: 0, smile: 0, grin: 0, round: 0, x: 0, side: 0, press: 0 }, cy = M.at, curve = M.curve || 1, R = Math.hypot(...S(0, cy * RAD)), hinge = [S(Math.PI / 2, -4 * RAD)[1], -.02], full = M.jaw ?? 19, half = M.w;
  const W = () => half * (1 + .3 * Math.max(0, st.smile)) * (1 - .42 * st.round) * (1 - .1 * st.open), tilt = () => ((M.skew || 0) + 7 * st.side) * curve, bend = () => st.smile * CURL * curve * clamp(half / 26, .62, 1), mid = u => bend() * (u * u - PIVOT) + tilt() * u;
  const open = () => st.open * (M.tall || 26) * OPEN, grin = () => st.grin * (M.grin || 15), raise = () => open() * .27 + grin() * .44, drop = () => open() * .5 + grin() * .5, arc = u => Math.max(0, 1 - Math.abs(u) ** 2.4) ** .62, gap = () => raise() + drop();
  const up = u => cy + mid(u) + raise() * arc(u), low = u => cy + mid(u) - drop() * arc(u);
  /** 0: the skull, 1: the jaw. Between the lips it changes at once, beside the mouth slowly: this is the cheek */
  const weight = (a, e, z) => { const u = (a - st.x) / W(), k = Math.abs(u), far = 1.5 + 5 * Math.min(1, k) ** 8 + clamp((k - 1) / .9) * 27; return smooth(.5 + (cy + mid(clamp(u, -1, 1)) - e) / (2 * far)) * smooth((z + .15 * R) / (.5 * R)); };
  const move = (p, w) => { const t = st.open * full * RAD * w; if (!t) return p; const c = Math.cos(t), s = Math.sin(t), y = p[1] - hinge[0], z = p[2] - hinge[1]; return [p[0], hinge[0] + y * c - z * s, lerp(p[2], hinge[1] + y * s + z * c, .4)]; }; // the jaw also slides forward when it opens, so the chin goes down more than back
  /** What a smile and a kiss do to the skin around */
  const swell = (a, e) => { let k = 0; const g = Math.max(0, st.smile); if (g) for (const s of [-1, 1]) k += .055 * R * g * gauss(Math.hypot(a - st.x - s * (W() + 13), (e - cy - 19 - 4 * g) * 1.1) / 15); if (st.round) k += .09 * R * st.round * gauss(Math.hypot(a - st.x, e - cy) / (half * .8 + 8)); return k; };
  const live = (p, a, e, out = 0, w) => { const d = dirOf(a * RAD, e * RAD), o = out + swell(a, e); return move(o ? p.map((v, i) => v + d[i] * o) : p, w ?? weight(a, e, p[2])); }, on = (a, e, out, w) => live(S(a * RAD, e * RAD), a, e, out, w);
  /** A point behind the lips, on the bone: no skin moves it */
  const bone = (a, e, deep, w) => { const p = S(a * RAD, e * RAD), d = dirOf(a * RAD, e * RAD); return move(p.map((v, i) => v - d[i] * deep * R), w); };
  // the teeth: how wide the arch is, where each one begins, how long it is
  const n = Math.max(2, Math.round((M.count || 8) / 2)), arch = M.arch ?? Math.min(66, half * 1.4 + 6), wide = [1.24, 1, 1.04, .92, .88, .84, .8, .8].slice(0, n), long = [1, .93, .97, .92, .88, .84, .8, .8], sum = wide.reduce((a, b) => a + b), H = M.tooth ?? clamp(arch * .35, 8.5, 14), bounds = [0], sunk = 5 * Math.sin(-cy * RAD) + Math.max(0, .5 * Math.max(...[].concat(M.lip || .035).flat()) / R / RAD - 1); /* the rows stand deeper than the lips, and on a face that looks down deeper means higher; full lips hide more of them */ wide.forEach(w => bounds.push(bounds[bounds.length - 1] + w / sum * arch));
  const TEETH = Array.from({ length: 2 * n }, (_, i) => { const s = i < n ? -1 : 1, j = i < n ? n - 1 - i : i - n; return { from: s < 0 ? -bounds[j + 1] : bounds[j], to: s < 0 ? -bounds[j] : bounds[j + 1], long: long[j], fang: j === 2 }; });
  /** The line where the rows meet: it bends with the lips a little, all of it together, so the row never breaks. lower: the edge of the lower row */
  const bite = (a, lower) => { const u = clamp(a / arch, -1, 1), b = (M.bite ?? -.52) * H - sunk; return cy + (lower ? Math.min(b - .4, .12 * H - sunk - drop()) : b) + .5 * bend() * u * u + .3 * tilt() * u; };
  return { st, R, W, H, n, arch, TEETH, mid, up, low, raise, drop, gap, bend, tilt, weight, move, swell, live, on, bone, bite, shows: () => gap() > SEEN,
    set(s = {}) { Object.assign(st, { open: clamp(s.mouth || 0), smile: clamp(s.smile || 0, -1.2, 1.4), grin: clamp(s.grin || 0), round: clamp(s.round || 0), x: s.mouthX || 0, side: clamp(s.side || 0, -1, 1), press: clamp(s.press || 0) }); return st; } };
}
/** The angles of a net over a head, closer to each other around the mouth: [side of every column], [up of every row] */
function net(M, nu, nv) { const line = (n, a, b, c, r, k) => { const D = [0]; const m = 720; for (let i = 0; i < m; i++) { const x = lerp(a, b, (i + .5) / m); D.push(D[i] + 1 + (k - 1) * smooth((r + 8 - Math.abs(x - c)) / 8)); } let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * D[m]; while (j < m - 1 && D[j + 1] < t) j++; return lerp(a, b, (j + (t - D[j]) / (D[j + 1] - D[j])) / m); }); }; return M ? { A: line(nu, -180, 180, 0, M.w * 1.2 + 4, 2), E: line(nv, -90, 90, M.at - 3, 15, 2.8) } : { A: line(nu, -180, 180, 0, 0, 1), E: line(nv, -90, 90, 0, 0, 1) }; }

/** The opening between the lips as a shader sees it: the same line as up() and low(). The depth pass of light.js has a copy (a test compares them) */
const CUT = 'float u=(AE.x-cutA.x)/cutA.y,k=abs(u);if(cutB.z+cutB.w>.8&&k<1.){float m=cutA.z+cutB.x*(u*u-.16)+cutB.y*u,q=pow(1.-pow(k,2.4),.62);if(AE.y<m+cutB.z*q&&AE.y>m-cutB.w*q)discard;}';
const XS = [-1, -.93, -.62, 0, .62, .93], ROWS = [[.62, 1], [.06, 1], [0, .45], [.07, .08], [.3, 0], [.6, .02], [1, .1]]; // the profile of a tooth from behind over the edge to the gum: [how far from the edge, how deep]
/** K: the kit of dolls.js ({ sheet, tube, mat, lin }); skull: the head, whose points were laid by net(). -> speak(state) */
function build(K, head, skull, S, M, skin, soft = []) {
  const { sheet, tube, mat, lin } = K, F = shape(M, S), { st, R } = F, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), inside = [], hide = (m, r = false) => { m.castShadow = false; m.receiveShadow = r; inside.push(m); return m; };
  const D = lin(M.dark || '#4a141a');
  // the skin has a real opening: what is between the lips is not drawn
  const cut = { a: { value: [0, 1, 0, 0] }, b: { value: [0, 0, 0, 0] } }, open = m => { const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.cutA = cut.a; s.uniforms.cutB = cut.b; s.uniforms.within = { value: D.map(v => v * .3) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ae;varying vec2 AE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nAE=ae;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 AE;uniform vec4 cutA,cutB;uniform vec3 within;').replace('#include <opaque_fragment>', 'if(!gl_FrontFacing)outgoingLight=within;\n#include <opaque_fragment>').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{${CUT}}`); }; m.customProgramCacheKey = () => 'mouth' + key.call(m); return m; };
  const own = skull.material, copy = own.clone(); copy.onBeforeCompile = own.onBeforeCompile; copy.customProgramCacheKey = own.customProgramCacheKey; copy.side = 2; copy.shadowSide = 1; skull.material = open(copy); // through the opening the head is dark from inside skull.children.forEach(c => c.isMesh && open(c.material));
  // the pass of light.js that writes the depth has one material for everything: tell it about the opening while the head is drawn
  const tell = (m, a, b) => { if (m.uniforms && m.uniforms.cutA) { m.uniforms.cutA.value = a; m.uniforms.cutB.value = b; m.uniformsNeedUpdate = true; } }, none = [[0, 1, 0, 0], [0, 0, 0, 0]];
  skull.onBeforeRender = (r, s, c, g, m) => tell(m, cut.a.value, cut.b.value); skull.onAfterRender = (r, s, c, g, m) => tell(m, ...none);
  const { A, E, rest } = skull.net;
  // the hollow, the gums, the teeth, the tongue
  const side = Math.min(80, Math.max(M.w * 1.25, F.arch) + 9), wall = hide(sheet(head, mat('matt', null, { side: 2 }), 36, 8, () => [0, 0, 0], { paint: (u, v) => mix(D, [0, 0, 0], .2 + .75 * smooth(v * 1.3)) })), wallAt = (u, v) => { const t = u * 2 * Math.PI, r = 1 - v, sq = x => Math.sign(x) * Math.abs(x) ** .62, e = sq(Math.sin(t)) * r * (F.H + 12); return F.bone(sq(Math.cos(t)) * r * side, M.at + e, lerp(.07, (e < 0 ? .23 : .34) * (M.deep || 1), Math.sqrt(Math.max(0, 1 - r * r))), smooth(.5 - e / 14)); }; // a bag behind the lips: it also hides the neck, which goes into the head
  const nu = F.TEETH.length * XS.length, enamel = lin(M.teeth || '#efe6cf'), root = mix(enamel, lin('#b98a5a'), .45), slit = mix(enamel, lin('#6a4030'), .55), gumC = lin(M.gum || '#c4625f'), T = i => { const t = F.TEETH[Math.min(F.TEETH.length - 1, Math.floor(i / XS.length))], x = i === nu ? 1 : XS[i % XS.length]; return { t, x, a: lerp(t.from, t.to, (x + 1) / 2) }; };
  const row = lower => { const L = lower ? ROWS.slice().reverse() : ROWS, h = F.H * (lower ? .84 : 1), s = lower ? -1 : 1, at = (u, v, i, j) => { const { t, x, a } = T(i), [q, back] = L[j], k = Math.abs(x), lift = h * ((1 - t.long) * .5 + (t.fang && !lower ? .09 * k : .05 * k ** 6)), e = F.bite(a, lower) + s * (lift + q * (h - lift)); return F.bone(a, e, .075 + .02 * k ** 7 * (1 - back) + .1 * back + (lower ? .018 : 0), lower ? 1 : 0); };
    const m = hide(sheet(head, mat('gloss', null), nu, L.length - 1, at, { wrap: false, paint: (u, v) => { const { x } = T(Math.round(u * nu)), [q, back] = L[Math.round(v * (L.length - 1))]; return mix(mix(enamel, root, .8 * smooth((q - .35) / .65) + (lower ? .12 : 0)), slit, Math.abs(x) > .9 ? .8 : back > .9 ? .6 : 0); } }));
    const g = hide(sheet(head, mat('gloss', null), nu, 5, () => [0, 0, 0], { wrap: false, paint: (u, v) => mix(gumC, D, .15 + .3 * (lower ? 1 - v : v)) })), gum = (u, v, i) => { const { x, a } = T(i), q = lower ? 1 - v : v, line = h * (.9 - .16 * x * x), e = F.bite(a, lower) + s * lerp(line, h + 13, q); return F.bone(a, e, (q === 0 ? .1 : .058 + .05 * q) + (lower ? .018 : 0), lower ? 1 : 0); }; return () => { m.put(at); g.put(gum); }; };
  const rows = M.toothless ? [] : M.upper ? [row(false)] : [row(false), row(true)], pink = lin(M.tongue || '#c8505a'), tongue = hide(sheet(head, mat('gloss', null), 18, 12, () => [0, 0, 0], { wrap: false, paint: (u, v) => mix(pink, D, .5 * smooth((v - .45) / .5) + .35 * gauss((u - .5) * 16) * smooth(v * 3)) })), tongueAt = (u, v) => { const x = u * 2 - 1, w = Math.min(F.arch * .8, M.w * .95), k = Math.sqrt(Math.max(0, 1 - x * x)), base = F.bite(0, true) - F.H * .9, deep = v < .3 ? .2 - .02 * Math.sin(v / .3 * Math.PI / 2) : lerp(.18, .24, (v - .3) / .7); return F.bone(st.x + x * w * (.75 + .25 * k), base + (v < .3 ? smooth(v / .3) * .7 : .7 + .4 * Math.sin((v - .3) / .7 * Math.PI)) * F.H * .8 * k - .5 * gauss(x * 5) * smooth(v * 3), deep, 1); };
  // the lips
  const thick = [].concat(M.lip || .035), lipM = M.lips ? mat('latex', M.lips) : skin, U = [-1, -.97, -.88, -.7, -.36, 0, .36, .7, .88, .97, 1], lips = [1, 0].map(() => tube(head, lipM, U.map(u => F.on(u * M.w, M.at, .01)), M.lip || .035, { seg: [12, 34] })), seam = M.part ? tube(head, mat('matt', '#4a1f1c'), U.map(u => F.on(u * M.w, M.at, .02)), [.003, .011, .012, .011, .003], { seg: [6, 24] }) : null;
  const bow = (u, i) => M.part ? (i ? -1 : 1) * M.part * (1 - .55 * st.press) * (1 - .3 * clamp(st.smile)) * Math.max(0, 1 - u * u) ** .5 * (i ? 1 : 1 - .3 * gauss(u / .16)) : 0;
  // beards and other things on the chin go down with it
  const line = S(0, M.at * RAD)[1] - .03, chin = soft.map(m => { const p = m.geometry.attributes.position; return { p, was: Float32Array.from(p.array), fold: m.fold }; }); let last = '';
  return s => {
    F.set(s); const key = JSON.stringify(st); if (key === last) return; last = key; const shows = F.shows(), n = A.length;
    cut.a.value = [st.x, F.W(), M.at, 0]; cut.b.value = [F.bend(), F.tilt(), F.raise(), F.drop()]; skull.put((u, v, i, j) => { const q = (j * n + i) * 3; return F.live([rest[q], rest[q + 1], rest[q + 2]], A[i], E[j]); });
    for (const c of chin) { for (let i = 0; i < c.was.length; i += 3) { let p = [c.was[i], c.was[i + 1], c.was[i + 2]]; const a = Math.atan2(p[0], p[2]) / RAD, e = Math.asin(clamp(p[1] / Math.hypot(...p), -1, 1)) / RAD, u = (a - st.x) / F.W(), out = F.swell(a, e);
      const side = c.fold ? Math.sign(a) * Math.max(0, F.W() + 6 - Math.abs(a - st.x)) * gauss((e - M.at - F.bend() * .8) / 17) : 0, down = c.fold || e > M.at ? 0 : Math.max(0, M.at - F.low(clamp(u, -1, 1))) * gauss(Math.max(0, Math.abs(u) - .8) * 2) * clamp(1 - (M.at - e - 12) / 30); // a fold goes aside, a beard makes room for the lip
      if (side || down) { const q = S((a + side) * RAD, (e - down) * RAD), o = S(a * RAD, e * RAD); p = p.map((v, k) => v + q[k] - o[k]); } if (out) { const d = dirOf(a * RAD, e * RAD); p = p.map((v, k) => v + d[k] * out * 1.3); }
      F.move(p, smooth((line - p[1]) / (.2 * R) + .5) * smooth((p[2] + .15 * R) / (.5 * R))).forEach((v, k) => { c.p.array[i + k] = v; }); } c.p.needsUpdate = true; }
    inside.forEach(m => { m.visible = shows; }); if (shows) { wall.put(wallAt); rows.forEach(f => f()); tongue.visible = st.open > .12; if (tongue.visible) tongue.put(tongueAt); }
    const thin = 1 - .3 * clamp(st.smile) * clamp(F.gap() / 6); // a wide smile stretches the lips, and they get thinner
    lips.forEach((l, i) => l.move(U.map(u => { const e = (shows ? (i ? F.low(u) : F.up(u)) : (F.low(u) + F.up(u)) / 2) + bow(u, i); return F.on(st.x + u * F.W(), e, M.part ? .004 + .022 * (1 - u * u) : i ? .02 : .012, undefined); }), M.part ? thick.map(r => r * thin) : undefined));
    if (seam) { seam.visible = !shows; if (!shows) seam.move(U.map(u => F.on(st.x + u * .97 * F.W(), M.at + F.mid(u * .97), .02 + .014 * (1 - u * u), .5))); }
  };
}
return { shape, net, build, CUT };
});
