// A product shot (69-goods.md): one exact product alone in a coloured studio. It turns, it is cold and wet, the room changes its colour with the side; and it comes
// apart along its axis with a caption to every part. The product is a file of its own (product.json), so another one needs no code.
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, tracks.js, light.js, puppets.js, finish.js, sets.js, cast.js, figure.js, pets.js, blocks-sketch.js, goods.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./tracks.js'), require('./light.js'), require('./blocks-sketch.js'), require('./goods.js'));
  else root.Product = factory(root.Blocks, root.Tracks, root.Light, root.Sketch, root.Goods);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Tracks, Light, Sketch, Goods) {
'use strict';
const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), HIGH = 2, GAIN = [1.2, 1.22, 1.26]; /* what the light of the studio takes away from a print, given back: measured by runtime/test/goods.check.mjs */
const lum = c => rgb(c).reduce((s, v, i) => s + v / 255 * [.3, .59, .11][i], 0);
/** a colour that changes: '#ff5a2b' or [[second, colour], ...] */
const colourAt = (v, t, film) => typeof v === 'string' ? v : '#' + Tracks.at(v.map(([at, c, e]) => e ? [at, rgb(c), e] : [at, rgb(c)]), t, film).map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
/** What a bottle and a can want to be mirrored: a dark room, a tall soft window on each side, a light above. Without the tall edges metal looks like plastic */
const rooms = new WeakMap();
function room(T3, R) { if (rooms.has(R)) return rooms.get(R); const s = new T3.Scene(), flat = k => new T3.MeshBasicMaterial({ color: new T3.Color('#ffffff').multiplyScalar(k), side: T3.DoubleSide }); s.add(new T3.Mesh(new T3.BoxGeometry(30, 30, 30), flat(.16))); const panel = (k, w, h, x, y, z) => { const q = new T3.Mesh(new T3.PlaneGeometry(w, h), flat(k)); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }; panel(5.5, 3.2, 15, -8, 1.5, 2.6); panel(4.2, 1.7, 15, 8.4, 1, .8); panel(2.4, 11, 6, 0, 10, 1); panel(.3, 8, 8, 2, 2, 12); const g = new T3.PMREMGenerator(R), t = g.fromScene(s, .012).texture; g.dispose(); rooms.set(R, t); return t; }
const built = new Map();
function stage(T3, R, p, T) {
  const key = JSON.stringify([p.product, p.light, p.dew, p.stand, T.bg, T.ink, T.accent]); if (built.has(key)) return built.get(key); const scene = new T3.Scene(), skip = [], rig = Light.rig(T3, scene, { mood: p.light, theme: { ...T, accent: '#ffffff' }, studio: true, span: 5 }); rig.wall.visible = false; scene.environment = room(T3, R);
  const paint = new T3.MeshStandardMaterial({ color: '#ffffff', roughness: .95, envMapIntensity: .55 });
  // the sweep: a floor that becomes a wall without an edge
  const g = new T3.PlaneGeometry(60, 1, 1, 240), P = g.attributes.position, B = 4, Z = -5; for (let i = 0; i < P.count; i++) { const k = clamp(.5 - P.getY(i)); let y, z; if (k < .4) { y = B + (.4 - k) / .4 * 22; z = Z - B; } else if (k < .6) { const a = (k - .4) / .2 * Math.PI / 2; y = B - B * Math.sin(a); z = Z - B * Math.cos(a); } else { y = 0; z = Z + (k - .6) / .4 * 22; } P.setY(i, y); P.setZ(i, z); } g.computeVertexNormals(); const sweep = new T3.Mesh(g, paint); sweep.receiveShadow = true; scene.add(sweep);
  let plinth = null; if (p.stand) { plinth = new T3.Mesh(new T3.CylinderGeometry(1.25, 1.25, .5, 96), new T3.MeshPhysicalMaterial({ roughness: .5, clearcoat: .3, envMapIntensity: .6 })); plinth.position.y = .25; plinth.castShadow = plinth.receiveShadow = true; scene.add(plinth); }
  const b = Goods.build(T3, p.product, { size: HIGH, gain: GAIN }), spin = new T3.Group(); spin.add(b.root); scene.add(spin); const parts = Goods.apart(T3, b, { gap: 12 }); let wet = null; if (p.dew) { wet = Goods.dew(T3, b, p.dew === true ? {} : p.dew); b.parts.body.add(wet.mesh); skip.push(wet.mesh); }
  Object.assign(rig, { skip, round: 0, mirror: [0, 0, 0] }); const made = { scene, rig, spin, b, parts, wet, paint, plinth, camera: new T3.PerspectiveCamera() }; built.set(key, made); return made;
}
const V3 = (T3, v) => new T3.Vector3(...v);
/** Draws the product. -> { img, at(id): where the middle of a part is in the frame, [x, y, half of its width] } */
function render3d(p, T, W, H, t, film) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('product: Three.js is not loaded (build the page with render/make.mjs)'); const R = Sketch.rendererOf(T3, W, H), S = stage(T3, R, p, T), q = n => Tracks.at(p[n], t, film), k = ease(clamp(q('open') || 0)), ground = colourAt(p.ground, t, film), mm = S.b.mm, base = p.stand ? .5 : 0, high = S.parts.high(k) * mm;
  S.rig.set({ on: 1 }); S.paint.color.set(ground); if (S.b.foot) S.b.foot.color.set('#d5d8dc').lerp(new T3.Color(ground), .55); if (S.plinth) S.plinth.material.color.set(p.stand === true ? ground : colourAt(p.stand, t, film)); S.parts.at(k); if (S.wet) { S.wet.at(film); S.wet.mesh.visible = k < .02; }
  S.spin.position.set(q('x') || 0, base + high / 2 + (q('y') || 0) + .22 * k, 0); S.spin.rotation.set((q('tilt') || 0) * RAD, (q('turn') || 0) * RAD, (q('roll') || 0) * RAD, 'ZXY'); if (S.plinth) S.plinth.visible = true;
  // the camera stays as far as the product needs, open or closed
  const c = { fill: .6, pitch: 7, yaw: 0, fov: 22, at: [0, 0, 0], shake: 0, ...Tracks.all(p.cam || {}, t, film) }, wide = Math.max(S.b.R * 2 * mm, .1), half = Math.tan(c.fov / 2 * RAD), dist = Math.max(high / c.fill / 2 / half, wide / .72 / 2 / half / (W / H)) + S.b.R * mm, n = (a, b) => Math.sin(film * a + b) * c.shake * .4, e = (c.pitch * (1 - .55 * k) + n(1.1, 1)) * RAD, y = (c.yaw + n(.8, 0)) * RAD, at = [c.at[0], S.spin.position.y - (q('y') || 0) + c.at[1], c.at[2]], C = S.camera;
  C.fov = c.fov; C.aspect = W / H; C.near = .1; C.far = 90; C.position.set(at[0] + Math.sin(y) * Math.cos(e) * dist, at[1] + Math.sin(e) * dist, at[2] + Math.cos(y) * Math.cos(e) * dist); C.up.set(0, 1, 0); C.lookAt(...at); const aside = p.calls && p.calls.length ? .235 * k * W : 0; C.setViewOffset(W, H, aside, 0, W, H); C.updateProjectionMatrix(); C.updateMatrixWorld(); S.scene.updateMatrixWorld(true); S.rig.soft = 0;
  const img = Light.render(T3, R, S.scene, C, S.rig, { x: W / 2, y: H * .4, r: W * .7 }, { glow: .2, edge: .12 }), flat = v => { const s = S.b.inside.localToWorld(V3(T3, v)).project(C); return [(s.x + 1) / 2 * W, (1 - s.y) / 2 * H]; };
  return { img, ground, k, face: (u, v, z) => { const q = S.b.product.size; return flat([(u - .5) * q.w, (v - .5) * q.h, z * q.d / 2]); }, spot: (a, v) => { /* where a point of the print is in the frame: degrees from the front, 0..1 up the wall */ const [y0, y1] = S.b.wall, r = S.b.R; return flat([Math.sin(a * RAD) * r, lerp(y0, y1, v) + S.parts.where('body', k).y, Math.cos(a * RAD) * r]); }, at: id => { const w = S.parts.where(id, k), m = flat([0, w.y, 0]), s = flat([0, w.y + w.h / 2, 0]), item = S.b.product.inside && S.b.product.inside.find(v => v.id === id), r = (item && item.is === 'ball' ? item.h / 2 : S.b.R) * mm / (dist * half) * H / 2; return [m[0], m[1], r, Math.abs(s[1] - m[1])]; } };
}
function lines(ctx, text, max) { const out = ['']; for (const w of String(text).split(' ')) { const s = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w; if (ctx.measureText(s).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = s; } return out; }
/** The captions of the parts: a line from the edge of the part, the name, a few words. Everyone keeps the height of the part, and is moved only when two would touch */
function captions(ctx, f, p, D, t) {
  if (!p.calls || !p.calls.length || D.k < .5) return; const u = f.u, ink = lum(D.ground) > .55 ? '#14161c' : '#ffffff', face = f.type.display, k = clamp((D.k - .5) * 2), right = f.W * .955, L = p.calls.map(c => { const [x, y, r] = D.at(c.part), left = x + r + 78 * u; ctx.font = `700 ${50 * u}px ${face}`; const name = lines(ctx, c.name, right - left); ctx.font = `600 ${36 * u}px ${face}`; const note = c.note ? lines(ctx, c.note, right - left) : []; return { c, x: x + r, y, left, name, note, h: name.length * 56 * u + note.length * 44 * u, to: y }; });
  for (let n = 0; n < 40; n++) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], over = (a.h + b.h) / 2 + 26 * u - (b.to - a.to); if (over > 0) { a.to -= over / 2; b.to += over / 2; } } ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (const q of L) { const a = ease(clamp((t - q.c.at) / .35)) * k; if (a <= 0) continue; ctx.globalAlpha = a; ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineWidth = 3 * u; const end = q.left - 18 * u, x0 = q.x + 8 * u; ctx.beginPath(); ctx.moveTo(x0, q.y); ctx.lineTo(lerp(x0, end, a), lerp(q.y, q.to, a)); ctx.stroke(); ctx.beginPath(); ctx.arc(x0, q.y, 6 * u, 0, 7); ctx.fill(); let y = q.to - q.h / 2 + 42 * u; ctx.font = `700 ${50 * u}px ${face}`; q.name.forEach(s => { ctx.fillText(s, q.left, y); y += 56 * u; }); ctx.font = `600 ${36 * u}px ${face}`; ctx.globalAlpha = a * .92; y -= 6 * u; q.note.forEach(s => { ctx.fillText(s, q.left, y); y += 44 * u; }); } ctx.restore();
}
/** What the linter asks */
function problems(p) {
  const out = [], add = (message, fix) => out.push({ message, fix }); if (!p.product) add('"product" is the id of a product', 'name its file in "goods" of the spec: "goods": ["product.json"] (69-goods.md)'); if (!Light.MOODS[p.light]) add(`unknown light "${p.light}"`, `one of: ${Object.keys(Light.MOODS).join(', ')}`);
  for (const c of p.calls || []) { if (!c.part || !c.name) add('a call is { part, name, note?, at }', '"calls": [{ "part": "lid", "name": "The lid", "at": 2 }]'); } if ((p.calls || []).length && !p.open) add('the captions are for a product that comes apart', 'add "open": [[1, 0], [2.4, 1]]'); return out;
}
Blocks.register('product', {
  claim: 'identity, structure',
  doc: 'One exact product, with its own printed label, alone in a coloured studio: it turns, it is wet and cold, it comes apart with a caption to every part (69-goods.md). The product is described in a file named in "goods" of the spec.',
  params: {
    product: { type: 'string', required: true, doc: 'the id of a product from "goods" of the spec' },
    turn: { type: 'number', default: 0, doc: 'degrees round its axis, a track: 0 is the front, 180 the back' }, tilt: { type: 'number', default: 0, doc: 'to the camera, degrees, a track' }, roll: { type: 'number', default: 0, doc: 'to the side, degrees, a track' }, x: { type: 'number', default: 0, doc: 'to the right, a track: the product is 2 high' }, y: { type: 'number', default: 0, doc: 'up, a track: a jump, a landing' },
    open: { type: 'number', default: 0, doc: '0 closed .. 1 taken apart along the axis, a track. What is inside is in product.json' },
    calls: { type: 'array', doc: '[{ part, name, note, at }]: the captions, from the top part down. part: lid, body or an id from "inside" of product.json' },
    ground: { type: 'string', default: '#e9e2d6', doc: 'the colour of the studio, or a track of colours [[second, "#rrggbb"], ...]' }, stand: { type: 'boolean', default: false, doc: 'a round stand under it: true for the colour of the studio, or a colour' }, dew: { type: 'boolean', default: false, doc: 'drops of a cold product: true, or { n: how many, run: how many of them run }' },
    light: { type: 'string', default: 'day', doc: Object.keys(Light.MOODS).join(', ') }, cam: { type: 'object', doc: '{ fill: .6, how much of the height the product takes, open or closed; pitch, yaw, fov, at: [x, y, z], shake }, tracks' },
  },
  sample: { block: 'product', product: 'plain', turn: 20, ground: '#ff7a4d' },
  draw(ctx, s, f, p) {
    const bad = problems(p); if (bad.length) throw new Error('product: ' + bad[0].message); const film = s.g ?? s.t, D = render3d(p, s.T, f.W, f.H, s.t, film), g = ctx.createLinearGradient(0, 0, 0, f.H); g.addColorStop(0, D.ground); g.addColorStop(1, D.ground); ctx.fillStyle = g; ctx.fillRect(0, 0, f.W, f.H); ctx.drawImage(D.img, 0, 0, f.W, f.H); captions(ctx, f, p, D, s.t);
  },
});
return { problems, colourAt, render3d };
});
