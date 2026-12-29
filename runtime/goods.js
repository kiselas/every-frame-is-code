// A product that is exact (69-goods.md): its form in millimetres and its own artwork, wrapped as it is printed. A label never bends, melts or changes from frame
// to frame, because it is the picture itself. The product comes from a file of its own, product.json, and stands in any scene of the kit.
//
//   await Goods.ready()                                        the pictures are decoded (the page does it)
//   const g = Goods.build(THREE, 'not-yet', { size: 1 })       -> { root, parts, height, open(k) }: 1 is the height of the closed product, its middle is at 0
//   Goods.problems(product) -> [message]
//
// Loads in plain Node without a DOM. Everything is a function of its arguments: no clock, no random.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Goods = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const DATA = {}, pics = new Map();
/** what a form needs: size in millimetres, and the pictures of its sides */
const FORMS = {
  can: { hollow: true, doc: 'a drinks can. size: { d, h }. art.wrap: the whole label unrolled, its left edge is the seam; the middle of the front is a quarter of the way. art.glow, if there is one: the same sheet, black, with only what shines in the dark', size: ['d', 'h'], art: ['wrap'] },
  bottle: { doc: 'a bottle with a neck and a cap. size: { d, h, neck, label: [from, to] in millimetres from the bottom }. art.wrap: the label unrolled', size: ['d', 'h'], art: ['wrap'] },
  box: { hollow: true, doc: 'a carton. size: { w, h, d }. art.front, and if there are: back, left, right, top, bottom', size: ['w', 'h', 'd'], art: ['front'] },
};
/** what may be in a product, from the top down: the "inside" of product.json */
const CONTENTS = { foam: 'a soft head of small bubbles', liquid: 'a column of a drink, as if the can were taken off it', ball: 'a hollow ball', slab: 'a block or a bar: w, h, d; rows, cols: it is divided', disc: 'a flat round thing' };
function problems(p) {
  const out = []; if (!p || !p.id) return ['a product needs an "id"']; const F = FORMS[p.form]; if (!F) return [`"${p.id}": no form "${p.form}" (${Object.keys(FORMS).join(', ')})`];
  for (const k of F.size) if (!((p.size || {})[k] > 0)) out.push(`"${p.id}": a ${p.form} needs size.${k} in millimetres`); for (const k of F.art) if (!(p.art || {})[k]) out.push(`"${p.id}": a ${p.form} needs the picture art.${k}`);
  for (const q of p.inside || []) { if (!q.id) out.push(`"${p.id}": everything in "inside" needs an "id"`); if (!CONTENTS[q.is]) out.push(`"${p.id}", "${q.id}": nothing inside is "${q.is}" (${Object.keys(CONTENTS).join(', ')})`); if (!(q.h > 0)) out.push(`"${p.id}", "${q.id}": h, its height in millimetres`); }
  if ((p.inside || []).length && !F.hollow) out.push(`"${p.id}": a ${p.form} does not come apart yet; "inside" is for: ${Object.keys(FORMS).filter(k => FORMS[k].hollow).join(', ')}`);
  const sum = (p.inside || []).reduce((a, q) => a + q.h, 0), room = p.size && p.size.h * .97; if (sum > room) out.push(`"${p.id}": what is inside is ${sum} mm high together, and there are ${Math.round(room)} mm`); return out;
}
function add(p) { const bad = problems(p); if (bad.length) throw new Error('goods: ' + bad.join('; ')); DATA[p.id] = p; }
const ready = () => Promise.all(Object.values(DATA).flatMap(p => Object.entries(p.art).map(async ([k, src]) => { const im = new Image(); im.src = src; await im.decode(); pics.set(p.id + ':' + k, im); })));
/** a plain can without a print, for the sample of the block */
const PLAIN = { id: 'plain', form: 'can', size: { d: 57, h: 146 }, art: {} };
const need = id => { const p = DATA[id] || (id === 'plain' ? PLAIN : null); if (!p) throw new Error(`goods: there is no product "${id}" (${Object.keys(DATA).join(', ') || 'none: name product.json in "goods" of the spec'})`); return p; };

const textures = new WeakMap();
function art(T3, p, side) {
  let own = textures.get(T3); if (!own) textures.set(T3, own = new Map()); const key = p.id + ':' + side; if (own.has(key)) return own.get(key); const im = pics.get(key); if (!im) return null;
  const t = new T3.Texture(im); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.wrapS = T3.RepeatWrapping; t.needsUpdate = true; own.set(key, t); return t;
}
/** a turned body: points [radius, height] from the bottom up; round where they say so */
function turned(T3, pts, mat, seg = 128) { const g = new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(Math.max(r, 0), y)), seg); const m = new T3.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
/** a soft corner between two lines: b is the corner, r how round */
function round(a, b, c, r, n = 6) { const d = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), to = (p, q, l) => { const k = Math.min(.5, l / d(p, q)); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; }, s = to(b, a, r), e = to(b, c, r), out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } return out; }
const path = (pts, r) => pts.flatMap((p, i) => i && i < pts.length - 1 ? round(pts[i - 1], p, pts[i + 1], Array.isArray(r) ? r[i] : r) : [p]);

/** The printed wall: u runs round the body from the seam, v along it. The picture is seen from outside, so it goes the other way round than the lathe */
function printed(T3, map, R, y0, y1, o = {}) {
  const g = new T3.CylinderGeometry(R, R, y1 - y0, 160, 1, true, -Math.PI / 2), m = new T3.MeshPhysicalMaterial({ map, color: new T3.Color(...(o.gain || [1, 1, 1])), roughness: o.rough ?? .5, metalness: o.metal ?? 0, specularIntensity: .4, clearcoat: o.coat ?? .5, clearcoatRoughness: .12, envMapIntensity: o.env ?? .8 }); if (o.glow) { m.emissiveMap = o.glow; m.emissive.set('#ffffff'); m.emissiveIntensity = 0; } const q = new T3.Mesh(g, m); q.position.y = (y0 + y1) / 2; q.castShadow = q.receiveShadow = true; return q;
}
const BUILD = {
  can(T3, p, o) {
    const { d, h } = p.size, R = d / 2, root = new T3.Group(), M = p.materials || {}, alu = new T3.MeshPhysicalMaterial({ color: M.metal || '#d5d8dc', metalness: 1, roughness: .26, envMapIntensity: 1.15 }), foot = alu.clone(), tint = c => new T3.MeshPhysicalMaterial({ color: c, metalness: .85, roughness: .3, envMapIntensity: 1.1 }), inner = new T3.MeshPhysicalMaterial({ color: '#c9c4b8', metalness: .6, roughness: .45, side: T3.BackSide });
    const y = v => v - h / 2, low = 9, neck = 15, lidR = R * .86, body = new T3.Group(), lid = new T3.Group(); root.add(body, lid);
    body.add(printed(T3, art(T3, p, 'wrap'), R, y(low), y(h - neck), { ...M, metal: 0, ...o, glow: art(T3, p, 'glow') }));
    body.add(turned(T3, path([[0, y(5)], [R * .62, y(4)], [R * .74, y(0)], [R * .8, y(0)], [R, y(low)], [R, y(low + .01)]], [0, 4, 1.6, 1.6, 3, 0]), foot)); // the dome, the ring it stands on, the slope
    body.add(turned(T3, path([[R, y(h - neck)], [R, y(h - neck + 2)], [lidR, y(h - 3.4)], [lidR, y(h - 1.6)]], [0, 5, 3, 0]), M.neck ? tint(M.neck) : alu)); const hole = turned(T3, [[R * .98, y(low)], [R * .98, y(h - neck)], [lidR * .97, y(h - 3)]], inner); hole.castShadow = false; body.add(hole);
    // the lid: a rolled rim, a wall that goes down, a flat panel with a mouth and a tab
    const at = y(h - 2.2); lid.position.y = at; lid.add(turned(T3, path([[lidR - 4.6, -4.6], [lidR - 3.2, -5.6], [lidR - 2.2, -4.2], [lidR - 1.9, 1.4], [lidR - .2, 2.2], [lidR + .9, 1], [lidR + .5, -1]], [0, 1, 1, 1.2, 1.2, 1, 0]), alu)); const F = -4.6, panel = turned(T3, [[0, F], [lidR - 4.4, F]], alu); panel.material = alu.clone(); panel.material.side = T3.DoubleSide; panel.material.roughness = .34; lid.add(panel);
    const mouth = new T3.Shape(); mouth.absellipse(0, 0, 8.2, 6.8, 0, TAU); const line = new T3.Mesh(new T3.TorusGeometry(1, .035, 8, 60), alu); line.scale.set(9, 7.4, 9); line.rotation.x = -Math.PI / 2; line.position.set(0, F + .15, lidR * .43); lid.add(line);
    const tabShape = new T3.Shape(); tabShape.absellipse(0, 0, 7.4, 11.5, 0, TAU); const ring = new T3.Path(); ring.absellipse(0, -4.8, 4.6, 3.9, 0, TAU, true); tabShape.holes.push(ring); const tab = new T3.Mesh(new T3.ExtrudeGeometry(tabShape, { depth: .9, bevelEnabled: true, bevelSize: .5, bevelThickness: .4, bevelSegments: 3, curveSegments: 40 }), M.tab ? tint(M.tab) : alu); tab.rotation.x = -Math.PI / 2; tab.position.set(0, F + 1.1, -2.6); tab.castShadow = true; lid.add(tab); const rivet = new T3.Mesh(new T3.SphereGeometry(2, 20, 12), alu); rivet.scale.y = .5; rivet.position.set(0, F + 2.2, 3.2); lid.add(rivet);
    // opened: the tab goes up round its rivet, and under it is a hole
    const hollow = new T3.Mesh(new T3.CircleGeometry(1, 48), new T3.MeshBasicMaterial({ color: '#020302' })); hollow.scale.set(8.2, 6.8, 1); hollow.rotation.x = -Math.PI / 2; hollow.position.set(0, F + .35, lidR * .43); hollow.visible = false; lid.add(hollow);
    const pull = k => { const a = k * .95; tab.position.set(0, F + 1.1 + Math.sin(a) * 5.8, 3.2 - Math.cos(a) * 5.8); tab.rotation.x = a - Math.PI / 2; hollow.visible = k > .02; hollow.scale.set(8.2 * clamp(k * 1.6), 6.8 * clamp(k * 1.6), 1); };
    return { root, foot, parts: { body, lid, tab }, R, wall: [y(low), y(h - neck)], print: body.children[0].material, pull };
  },
  bottle(T3, p, o) {
    const { d, h } = p.size, R = d / 2, n = (p.size.neck || d * .42) / 2, M = p.materials || {}, root = new T3.Group(), body = new T3.Group(), lid = new T3.Group(), y = v => v - h / 2, [a, b] = p.size.label || [h * .12, h * .56]; root.add(body, lid);
    const skin = new T3.MeshPhysicalMaterial({ color: M.body || '#f2f0ea', roughness: M.rough ?? .3, metalness: 0, clearcoat: .6, envMapIntensity: .9 }), top = new T3.MeshPhysicalMaterial({ color: M.cap || '#22252c', roughness: .42, clearcoat: .3 }), cap = Math.min(26, h * .13);
    body.add(turned(T3, path([[0, y(1.5)], [R * .8, y(1)], [R, y(0)], [R, y(h * .66)], [n, y(h * .84)], [n, y(h - cap * .5)]], [0, 3, 6, 22, 14, 0]), skin)); body.add(printed(T3, art(T3, p, 'wrap'), R + .25, y(a), y(b), { metal: 0, rough: .5, coat: .25, ...o }));
    lid.position.y = y(h - cap); lid.add(turned(T3, path([[n + .4, 0], [n + 1.8, 0], [n + 1.8, cap], [0, cap]], [0, .8, 2, 0]), top)); return { root, parts: { body, lid }, R, wall: [y(a), y(b)] };
  },
  box(T3, p, o) {
    const { w, h, d } = p.size, M = p.materials || {}, { gain, ...rest } = o, plain = M.body || '#f4efe4', side = (n, turn) => { const map = art(T3, p, n), m = new T3.MeshPhysicalMaterial({ map, color: map ? new T3.Color(...(gain || [1, 1, 1])) : plain, roughness: M.rough ?? .55, clearcoat: M.coat ?? .25, clearcoatRoughness: .3, envMapIntensity: .8, ...rest }); return m; };
    const root = new T3.Group(), body = new T3.Mesh(new T3.BoxGeometry(w, h, d), ['right', 'left', 'none', 'bottom', 'front', 'back'].map(n => n === 'none' ? new T3.MeshBasicMaterial({ visible: false }) : side(n))), lid = new T3.Mesh(new T3.BoxGeometry(w, .8, d), [0, 0, 1, 0, 0, 0].map(n => side(n ? 'top' : 'plain'))), hole = new T3.Mesh(new T3.BoxGeometry(w * .985, h * .99, d * .985), new T3.MeshStandardMaterial({ color: M.inner || '#e9e2d4', roughness: .8, side: T3.BackSide })); lid.position.y = h / 2 + .4; hole.material = [0, 0, 1, 0, 0, 0].map(n => n ? new T3.MeshBasicMaterial({ visible: false }) : hole.material); hole.receiveShadow = true; const all = new T3.Group(); all.add(body, hole); [body, lid].forEach(m => { m.castShadow = m.receiveShadow = true; }); root.add(all, lid); return { root, parts: { body: all, lid }, R: w / 2, wall: [-h / 2, h / 2] };
  },
};
/** What is inside, made to stand in the product. -> a mesh or a group with its middle at 0 */
function content(T3, p, q) {
  const s = p.size, r = (q.d || (s.d || 40) * .9) / 2, phys = o => new T3.MeshPhysicalMaterial({ color: q.color || '#ffffff', envMapIntensity: .9, ...o }), g = new T3.Group(), h = q.h;
  if (q.is === 'liquid') g.add(turned(T3, path([[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], [0, 5, 3, 0]), phys({ roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 })));
  else if (q.is === 'foam') { g.add(turned(T3, path([[0, -h / 2], [r, -h / 2], [r, h * .3], [r * .5, h / 2], [0, h / 2]], [0, 2, h * .3, 4, 0]), phys({ roughness: .6, sheen: .6 }))); const n = 700, m = new T3.InstancedMesh(new T3.SphereGeometry(1, 12, 9), phys({ roughness: .22, clearcoat: .6, sheen: .4 }), n), o = new T3.Object3D(); for (let i = 0; i < n; i++) { const a = rnd(i + .3) * TAU, side = rnd(i + 5.1) < .4, k = .3 + 2.4 * rnd(i + 9.7) ** 5, R = side ? r - k * .45 : r * Math.sqrt(rnd(i + 2.2)) * .93, u = clamp((R / r - .5) / .5); o.position.set(Math.sin(a) * R, side ? -h * .1 + rnd(i + 7.7) * h * .42 : h / 2 - h * .2 * u * u - k * .35, Math.cos(a) * R); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; g.add(m); }
  else if (q.is === 'ball') { const m = new T3.Mesh(new T3.SphereGeometry(h / 2, 64, 40), phys({ roughness: .28, clearcoat: .8 })), seam = new T3.Mesh(new T3.TorusGeometry(h / 2, .35, 10, 90), phys({ roughness: .4 })), hole = new T3.Mesh(new T3.CylinderGeometry(.9, .9, .5, 24), new T3.MeshStandardMaterial({ color: '#30343c', roughness: .9 })); seam.rotation.x = Math.PI / 2; hole.position.set(0, h * .17, h * .47); hole.rotation.x = Math.PI / 2 - .35; [m, seam].forEach(x => { x.castShadow = x.receiveShadow = true; }); g.add(m, seam, hole); }
  else if (q.is === 'disc') g.add(turned(T3, path([[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], [0, 1, 1, 0]), phys({ roughness: q.rough ?? .5 })));
  else { const C = q.cols || 1, R = q.rows || 1, w = (q.w || (s.w || s.d) * .88), d = q.d || (s.d || 20) * .7, cw = w / C, ch = h / R, mat = phys({ roughness: q.rough ?? .32, clearcoat: .35, clearcoatRoughness: .3 }), base = new T3.Mesh(new T3.BoxGeometry(w, h, d * .55), mat); base.position.z = -d * .2; g.add(base); base.castShadow = true; const f = new T3.Shape(), a = cw * .43, b = ch * .43; f.moveTo(-a, -b); f.lineTo(a, -b); f.lineTo(a, b); f.lineTo(-a, b); f.closePath(); const bev = Math.min(cw, ch) * .1, geo = new T3.ExtrudeGeometry(f, { depth: Math.max(.1, d * .5 - bev), bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4 }); for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) { const m = new T3.Mesh(geo, mat); m.scale.set(.8, .8, 1); m.position.set(-w / 2 + cw * (i + .5), -h / 2 + ch * (j + .5), 0); m.castShadow = m.receiveShadow = true; g.add(m); } }
  return g;
}
/** The product taken apart along its axis: from the top the lid, what is inside, the body. at(k): 0 closed, 1 open. Nobody passes through anybody: they keep the order they stand in.
 *  -> { at(k), top(k), bottom(k), where(id, k) } in the millimetres of the product, 0 is the middle of the closed one */
function apart(T3, b, { gap = 12 } = {}) {
  const p = b.product, H = p.size.h, list = []; let y = -H / 2 + 2; const inside = [...(p.inside || [])].reverse().map(q => { const m = content(T3, p, q), at = y + q.h / 2; y += q.h; b.inside.add(m); return { id: q.id, m, rest: at, h: q.h }; }).reverse(), rest = b.parts.lid ? b.parts.lid.position.y : 0;
  const lidH = 9; if (b.parts.lid) list.push({ id: 'lid', m: b.parts.lid, rest, h: lidH }); list.push(...inside, { id: 'body', m: b.parts.body, rest: 0, h: H, d: b.parts.body.position.y });
  const total = list.reduce((s, q) => s + q.h, 0) + gap * (list.length - 1); let top = total / 2; for (const q of list) { q.open = top - q.h / 2; top -= q.h + gap; } const pos = (q, k) => lerp(q.rest, q.open, k);
  return { list, total, where: (id, k) => { const q = list.find(v => v.id === id); if (!q) throw new Error(`goods: "${p.id}" has no part "${id}" (${list.map(v => v.id).join(', ')})`); return { y: pos(q, k), h: q.h }; }, at: k => { for (const q of list) { q.m.position.y = pos(q, k); if (q !== list[list.length - 1] && q.id !== 'lid') q.m.visible = k > .001; } }, high: k => lerp(H, total, k) };
}
/** The product, size units high, its middle at 0, the front to the camera (+z) */
function build(T3, id, { size = 1, ...o } = {}) { const p = need(id), b = BUILD[p.form](T3, p, o), k = size / p.size.h, root = new T3.Group(); b.root.scale.setScalar(k); root.add(b.root); return { ...b, root, inside: b.root, mm: k, product: p, height: size }; }
/** Cold: drops on the wall, a few large and many small, the same in every frame; some of them run. -> { mesh, at(t) } in the millimetres of the product */
function dew(T3, b, { n = 900, seed = 3, run = 5 } = {}) {
  // a drop is a small lens: it shows the print under it upside down and a little larger, is dark where the light comes in and bright on the other side
  const map = art(T3, b.product, 'wrap'), g = new T3.SphereGeometry(1, 18, 12), m = new T3.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, metalness: 0, envMapIntensity: .55, specularIntensity: 1 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { print: { value: map }, wall: { value: new T3.Vector2(...b.wall) } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 W;varying vec3 L;varying float big;').replace('#include <begin_vertex>', '#include <begin_vertex>\nW=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;L=position;big=length(instanceMatrix[0].xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D print;uniform vec2 wall;varying vec3 W;varying vec3 L;varying float big;').replace('#include <color_fragment>', `#include <color_fragment>\n{float edge=dot(L.xy,L.xy);vec2 p=vec2(atan(W.x,W.z)/6.2831853+.25,(W.y-wall.x)/(wall.y-wall.x)),k=-L.xy*big*1.5*(.4+edge)/vec2(180.,wall.y-wall.x);vec3 c=texture2D(print,p+k).rgb;diffuseColor.rgb=c*mix(1.32,.62,smoothstep(-.75,.8,L.y))*mix(1.,.72,smoothstep(.72,1.,edge))+vec3(.16)*smoothstep(-.35,-.8,L.y)*(1.-edge);}`); }; m.customProgramCacheKey = () => 'dew';
  const q = new T3.InstancedMesh(g, m, n), o = new T3.Object3D(), [y0, y1] = b.wall, L = y1 - y0; q.frustumCulled = false; q.castShadow = false;
  const at = t => { for (let i = 0; i < n; i++) { const e = i * 7.31 + seed * 101, big = i < run ? 1 : rnd(e + 3) ** 7, r = i < run ? 1.5 + rnd(e) * .5 : .22 + 1.5 * big, a = rnd(e + 1) * TAU; let y = y0 + 2 + rnd(e + 2) * (L - 4), long = 1.1 + .2 * rnd(e + 5); if (i < run) { const w = ((t * (.05 + .05 * rnd(e + 6)) + rnd(e + 7)) % 1), s = w + .035 * Math.sin(w * 40); y = y1 - 3 - clamp(s) * (L - 6); long = 1.7; } o.position.set(Math.sin(a) * (b.R + .05), y, Math.cos(a) * (b.R + .05)); o.rotation.set(0, a, 0); o.scale.set(r, r * long, r * .5); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.instanceMatrix.needsUpdate = true; };
  at(0); return { mesh: q, at };
}
return { FORMS, CONTENTS, DATA, add, apart, ready, need, build, dew, problems, art, turned, path };
});
