// The parts of a teardown as solid things: the same places and sizes as the drawing of blocks-teardown.js, but turned on a lathe, with materials and
// with the light of light.js. The camera is orthographic and looks down by the same angle as the drawing, so labels and leaders fit both.
// Used by the block when a picture has a "light" (40-teardown.md). Three.js is touched only inside draw().
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./light.js')); else root.Teardown3D = factory(root.Light);
})(typeof self !== 'undefined' ? self : this, function (Light) {
'use strict';
const TAU = Math.PI * 2, UNIT = 120;                  // pixels of the film in one unit of the scene
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, p) => a + (b - a) * p;
const BY_SHAPE = { spring: 'steel', screw: 'steel', lens: 'glass' }, BY_TONE = { card: 'plastic', muted: 'metal', ink: 'rubber', glass: 'glass' };
/** The material of a part: its own "mat", or one that suits its shape and tone. */
const matOf = q => q.mat || BY_SHAPE[q.shape] || (q.shape === 'cell' ? 'plastic' : BY_TONE[q.tone]);

// ---------------------------------------------------------------- geometry: every part is centred, `d` wide and `h` high, y is the axis
function merge(T3, list) {                            // one geometry out of several: the finishing pass wants plain meshes
  const flat = list.map(g => g.index ? g.toNonIndexed() : g), n = flat.reduce((a, g) => a + g.attributes.position.count, 0), out = new T3.BufferGeometry();
  for (const k of ['position', 'normal']) { const a = new Float32Array(n * 3); let at = 0; for (const g of flat) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } out.setAttribute(k, new T3.BufferAttribute(a, 3)); }
  return out;
}
/** A profile [[r, y], ...] turned around the axis. Every straight piece gets its own normals, so an edge stays an edge; `soft` marks a run that is one curve. */
function turned(T3, profile, soft = false) {
  const pieces = soft ? [profile] : profile.slice(1).map((p, i) => [profile[i], p]);
  return merge(T3, pieces.filter(p => p.some((q, i) => i && Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-5)).map(p => new T3.LatheGeometry(p.map(q => new T3.Vector2(Math.max(0, q[0]), q[1])), 72)));
}
const arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const f = lerp(a, b, i / n); return [cx + rx * Math.cos(f), cy + ry * Math.sin(f)]; });
const Q = Math.PI / 2;
/** A solid body of revolution with small round edges, from the bottom up. */
function body(T3, r1, r2, y0, y1, e) {
  e = Math.min(e, (y1 - y0) * .3, r1 * .3, r2 * .3);
  return merge(T3, [turned(T3, [[0, y0], [r2 - e, y0]]), turned(T3, arc(r2 - e, y0 + e, e, e, -Q, 0, 5), true), turned(T3, [[r2, y0 + e], [r1, y1 - e]]), turned(T3, arc(r1 - e, y1 - e, e, e, 0, Q, 5), true), turned(T3, [[r1 - e, y1], [0, y1]])]);
}
/** A pipe: r1 at the top, r2 at the bottom, open at both ends. */
function pipe(T3, r1, r2, bore, h, e) {
  const a = r1 * bore, b = r2 * bore, y = h / 2; e = Math.min(e, h * .25, (r1 - a) * .4, (r2 - b) * .4);
  return merge(T3, [turned(T3, [[b, -y], [r2 - e, -y]]), turned(T3, arc(r2 - e, -y + e, e, e, -Q, 0, 5), true), turned(T3, [[r2, -y + e], [r1, y - e]]), turned(T3, arc(r1 - e, y - e, e, e, 0, Q, 5), true), turned(T3, [[r1 - e, y], [a, y]]), turned(T3, [[a, y], [b, -y]])]);
}
function block(T3, w, d, h, e) {
  e = Math.min(e, h * .3, w * .1, d * .1); const x = w / 2 - e, z = d / 2 - e, r = Math.min(w, d) * .06, s = new T3.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new T3.ExtrudeGeometry(s, { depth: h - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -h / 2 + e); g.rotateX(-Q); return g;
}
function coilOf(T3, r, wire, turns, y0, y1) {
  class Helix extends T3.Curve { getPoint(k, o = new T3.Vector3()) { const f = k * turns * TAU; return o.set(r * Math.sin(f), lerp(y1, y0, k), r * Math.cos(f)); } }
  return new T3.TubeGeometry(new Helix(), Math.round(turns * 40), wire, 10, false);
}
function ribs(T3, q, r1, r2, y0, y1) {
  const n = q.grip === true ? 28 : Math.max(4, Math.round(q.grip)), h = y1 - y0, w = TAU * Math.min(r1, r2) / n * .42, list = [];
  for (let i = 0; i < n; i++) { const g = new T3.CylinderGeometry(w, w, h * .68, 8), f = i / n * TAU, lean = Math.atan2(r1 - r2, h); g.rotateZ(-lean); g.translate((r1 + r2) / 2, (y0 + y1) / 2, 0); g.rotateY(f - Q); list.push(g); }
  return merge(T3, list);
}
/** The pieces of a part: [{ geometry, role }]. role: main | dark | bright (the colours of draw()). */
function pieces(T3, q, hollow) {
  const r1 = q.d / 2, r2 = (q.shape === 'cone' ? q.d2 : q.d) / 2, h = q.h, y = h / 2, e = q.d * .025, out = [], put = (geometry, role = 'main') => out.push({ geometry, role });
  let lo = -y, hi = y;
  if (q.shape === 'box' || q.shape === 'plate') put(block(T3, q.d, q.d2, h, e));
  else if (q.shape === 'spring') { const n = Math.max(2, Math.round(q.coils ?? 5)), wire = clamp(h / n * .17, r1 * .03, r1 * .15); put(coilOf(T3, r1 - wire, wire, n, -y + wire, y - wire)); }
  else if (q.shape === 'screw') {
    const rs = r1 * .48, yH = y - h * .2, tip = -y + h * .14, n = Math.max(4, Math.round((yH - tip) / (rs * .5)));
    put(body(T3, r1, r1 * .82, yH, y, e)); put(merge(T3, [turned(T3, [[0, -y], [rs, tip], [rs, yH]]), coilOf(T3, rs, rs * .13, n, tip, yH)]));
    const slot = new T3.BoxGeometry(r1 * 1.3, h * .02, r1 * .2); slot.translate(0, y, 0); put(slot, 'dark');
  } else if (q.shape === 'cell') {
    const top = y - Math.min(h * .07, r1 * .3), band = top - (top + y) * .24;
    put(body(T3, r1, r1, -y, band, e)); put(body(T3, r1, r1, band, top, e), 'bright'); put(body(T3, r1 * .34, r1 * .34, top, y, e), 'bright');
    const m = r1 * .2, at = lerp(band, -y, .42); for (const [a, b] of [[m * 2, r1 * .09], [r1 * .09, m * 2]]) { const g = new T3.BoxGeometry(a, b, r1 * .04); g.translate(0, at, r1 * .995); put(g, 'bright'); }
  } else if (q.shape === 'lens') {
    const rim = y - h * .4; put(merge(T3, [turned(T3, [[0, -y], [r1, -y], [r1, rim]]), turned(T3, arc(0, rim, r1, h * .4 + r1 * .18, 0, Q, 20), true)]));
  } else if (q.shape === 'cap' && !q.flip) {
    const ro = clamp(q.round ?? .4), hs = Math.min(h * .9, r1 * ro * .9), rr = Math.max(e, r1 * ro); hi = y - hs;
    put(merge(T3, [turned(T3, [[0, -y], [r1, -y], [r1, y - hs]]), turned(T3, arc(r1 - rr, y - hs, rr, hs, 0, Q, 18), true), turned(T3, [[r1 - rr, y], [0, y]])]));
  } else if (q.shape === 'cap') {                     // a cup: round below, open above
    const ro = clamp(q.round ?? .4), hs = Math.min(h * .7, r1 * ro * .8), rr = Math.max(e, r1 * ro * .8), a = r1 * q.bore, floor = -y + h * .18; lo = -y + hs;
    put(merge(T3, [turned(T3, [[0, -y], [r1 - rr, -y]]), turned(T3, arc(r1 - rr, -y + hs, rr, hs, -Q, 0, 18), true), turned(T3, [[r1, -y + hs], [r1, y], [a, y], [a, floor], [0, floor]])]));
  } else if (hollow) put(pipe(T3, r1, r2, q.bore, h, e));
  else put(body(T3, r1, r2, -y, y, e));
  if (q.grip && !['box', 'plate', 'spring', 'screw', 'lens'].includes(q.shape)) put(ribs(T3, q, lerp(r2, r1, (hi + y) / h), lerp(r2, r1, (lo + y) / h), lo, hi));
  if (q.button && (hollow || q.shape === 'disc')) {
    const at = lerp(y, -y, .35), r = lerp(r1, r2, .35), w = r * .5, b = Math.min(h * .3, r * .9);
    for (const [k, deep, role] of [[1, .16, 'dark'], [.62, .26, 'bright']]) { const g = block(T3, w * k, b * k, r * deep, r * .04); g.rotateX(Q); g.translate(0, at, r * .985); g.rotateY(-.35); put(g, role); }
  }
  return out;
}

// ---------------------------------------------------------------- one renderer for the page, one scene per object, mood and theme
let renderer = null; const scenes = new WeakMap();
function sceneOf(T3, P, mood, T, hollow) {
  let own = scenes.get(P); if (!own) scenes.set(P, own = new Map());
  const key = [mood, T.bg, T.ink, T.accent].join(); if (own.has(key)) return own.get(key);
  const scene = new T3.Scene(), rig = Light.rig(T3, scene, { mood, theme: T, studio: true, span: 7 }), all = new T3.Group(); scene.add(all); scene.environment = Light.studio(T3, renderer, mood);
  const parts = new Map(P.items.map(q => {
    const g = new T3.Group(), kind = matOf(q), meshes = pieces(T3, q, hollow(q)).map(({ geometry, role }) => { const m = new T3.Mesh(geometry, Light.material(T3, role === 'bright' && q.shape === 'cell' ? 'metal' : role === 'main' ? kind : 'plastic')); m.castShadow = kind !== 'glass'; m.receiveShadow = true; g.add(m); return { m, role, metal: m.material.metalness }; });
    all.add(g); return [q.id, { g, meshes, kind }];
  }));
  const made = { scene, rig, all, parts, camera: new T3.OrthographicCamera() }; own.set(key, made); return made;
}
/**
 * o: { W, H (the canvas), plan, mood, theme, hollow(q), cx, cy (the middle of the object), scale (its bounce), k (how far round faces open), turn, focus,
 *      size (pixels a unit of the plan), parts: [{ q, S (pixels a unit), y (pixels below cy), colors: palette(), cur, recede }], pool: { x, y, r }, u }
 * -> the canvas of the renderer, transparent
 */
function draw(o) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('teardown: Three.js is not loaded (build the page with render/make.mjs)');
  if (!renderer) { renderer = new T3.WebGLRenderer({ antialias: false /* light.js smooths the edges in a target of its own */, alpha: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap; renderer.setClearColor(0, 0); }
  if (renderer.domElement.width !== o.W || renderer.domElement.height !== o.H) renderer.setSize(o.W, o.H, false);
  const S = sceneOf(T3, o.plan, o.mood, o.theme, o.hollow), unit = UNIT * o.u, tilt = Math.asin(clamp(o.k, .02, .9)), c = Math.cos(tilt), cam = S.camera;
  S.all.scale.setScalar(o.scale); S.all.updateMatrix();
  for (const { q, S: size, y, colors, cur, recede } of o.parts) {
    const { g, meshes, kind } = S.parts.get(q.id), m = size / unit; g.position.y = -y / unit / c; g.scale.set(m, m / c, m); g.rotation.y = q.shape === 'box' || q.shape === 'plate' ? o.turn - .5 : o.turn;
    for (const { m: mesh, role, metal } of meshes) {
      const x = mesh.material, own = role === 'main' && Light.MATERIALS[kind].color;
      x.color.set(role === 'dark' ? colors.lo : role === 'bright' ? colors.face : own || colors.base);
      if (own) x.color.lerp(new T3.Color(o.theme.accent), cur * .75).lerp(new T3.Color(o.theme.bg), recede * .5);
      x.color.multiplyScalar(.82);                    // white paint is not a lamp: leave room for the highlights
      x.metalness = metal * (1 - .55 * recede) * (1 - .35 * cur);
      if (kind === 'glow' && role === 'main') { x.emissive.set(own || colors.base); x.emissiveIntensity = .5 + 2.6 * cur; }
    }
  }
  S.rig.set({ on: 1, focus: o.focus, x: 0, y: -(o.pool.y - o.cy) / unit });
  // the wall that takes the shadows stands right behind the widest part
  S.rig.wall.position.z = -o.plan.width / 2 * o.size / unit * 1.25 - .12;
  const far = 20; cam.position.set(0, far * Math.sin(tilt), far * c); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  Object.assign(cam, { left: -o.cx / unit, right: (o.W - o.cx) / unit, top: o.cy / unit, bottom: (o.cy - o.H) / unit, near: 1, far: 50 }); cam.updateProjectionMatrix();
  return Light.render(T3, renderer, S.scene, cam, S.rig, o.pool, { ao: .8, edge: .12, glow: .6 });
}

return { draw, matOf, pieces };
});
