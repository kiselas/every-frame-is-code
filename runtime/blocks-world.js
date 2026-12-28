// A real place in real weather (67-real.md): a forest road, a city street or a lake, filmed by a camera with a shutter.
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, air.js, lens.js, surface.js, scatter.js, falling.js, blueprint.js, drawings.js, worlds.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./air.js'), require('./lens.js'), require('./worlds.js'), require('./blueprint.js'), require('./drawings.js')); else root.World = factory(root.Blocks, root.Air, root.Lens, root.Worlds, root.Blueprint, root.Drawings);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Air, Lens, Worlds, Blueprint, Drawings) {
'use strict';
const SKIP = ['haze', 'beams', 'ao', 'mirror', 'inside', 'focus', 'falling', 'bloom', 'grade'];
const CAMS = {
  chase: { doc: 'behind the car', from: [.2, 2.15, 7.4], at: [.1, 1.55, -14], fov: 46 }, low: { doc: 'low behind the car: much of the road', from: [-.9, .62, 5.6], at: [.1, 1.25, -10], fov: 50 },
  side: { doc: 'beside the car, from the front', from: [-4.6, 1.15, -5.2], at: [.3, 1.05, .6], fov: 42 }, high: { doc: 'over the road', from: [0, 6.2, 13], at: [0, .8, -22], fov: 48 }, shore: { doc: 'a person who stands and looks', from: [0, 1.65, 8], at: [2, 3.4, -40], fov: 52 },
  close: { doc: 'close to the things on the table', from: [.03, .19, .62], at: [0, .09, 0], fov: 34, focus: .62, open: .011 },
};
/** A number, a list of them, or a track [[second, value], ...] with soft turns between */
const track = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return v; const i = v.findLastIndex(q => t >= q[0]); if (i < 0) return v[0][1]; const a = v[i], b = v[i + 1]; if (!b) return a[1]; let k = (t - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k); return Array.isArray(a[1]) ? a[1].map((x, j) => x + (b[1][j] - x) * k) : a[1] + (b[1] - a[1]) * k; };
const camOf = (cam, t) => { const c = typeof cam === 'string' ? CAMS[cam] : { ...CAMS.chase, ...cam }; return { from: track(c.from, t), at: track(c.at, t), fov: track(c.fov, t), focus: track(c.focus ?? 8, t), open: track(c.open ?? 0, t) }; };

let renderer = null; const worlds = new Map();
function rendererOf(T3, W, H) {
  if (!renderer) { renderer = new T3.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFShadowMap; renderer.setClearColor(0, 1); }
  if (renderer.domElement.width !== W || renderer.domElement.height !== H) renderer.setSize(W, H, false); return renderer;
}
function render(p, W, H, t, fps) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('world: Three.js is not loaded (build the page with render/make.mjs)'); const R = rendererOf(T3, W, H), key = JSON.stringify([p.place, p.car, p.signs, p.thing]); if (!worlds.has(key)) worlds.set(key, Worlds.build(T3, R, { place: p.place, car: p.car, signs: p.signs, thing: Drawings[p.thing] || p.thing })); const w = worlds.get(key);
  w.view = { weather: p.weather, go: p.go, start: p.start, cam: camOf(p.cam, t), follow: !Worlds.PLACES[p.place].still, aspect: W / H, shutter: p.shutter, fps, dust: p.dust, lamps: p.lamps, turn: p.turn, spin: p.spin }; return Lens.render(T3, R, w, { W, H, moments: Lens.momentsOf(t, { fps, shutter: p.shutter, n: Math.max(1, Math.round(p.moments)) }), skip: p.skip });
}
Blocks.register('world', {
  claim: 'identity, change',
  doc: 'A real place in real weather: light that is scattered in the air and in the snow, wet roads that mirror, rain, flakes, a shutter. For an opening, a place of action, a mood, a change of weather.',
  params: {
    place: { type: 'string', required: true, doc: Object.entries(Worlds.PLACES).map(([k, v]) => `${k} (${v.doc})`).join('; ') },
    weather: { type: 'string', default: 'clear', doc: `a name, or a change [[second, name], ...]: ${Object.entries(Air.WEATHER).map(([k, v]) => `${k} (${v.doc})`).join('; ')}` },
    cam: { type: 'string', default: 'chase', doc: `a name or { from, at, fov, focus, open }, in metres from the car (focus: how far away it is sharp, open: how wide the lens is, 0 is sharp everywhere, .01 for a thing close by, .05 for a street), each a value or a track [[second, value]]: ${Object.entries(CAMS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}` },
    go: { type: 'number', default: 0, doc: 'how fast the car goes, metres a second: 14 is a town, 25 a country road' }, start: { type: 'number', default: 0, doc: 'where on the road the car begins, in metres (minus is further on)' },
    car: { type: 'string or object', default: '#a3231c', doc: 'the colour of the car, #RRGGBB, the name of a kept one (coupe, motorcycle, tram) or the drawings of your own (68-blueprint.md); "" for none' }, signs: { type: 'array', default: [], doc: 'the words on the signs of the street, up to 12' }, lamps: { type: 'number', doc: 'how far the lamps are on, 0 to 1. Not said: as the weather wants it' }, dust: { type: 'number', doc: 'how much the wheels throw up, 0 to 1. Not said: from the speed and the ground' },
    thing: { type: 'string or object', doc: `a thing in the place "studio": its drawings (68-blueprint.md) or a kept one: ${Object.keys(Drawings).join(', ')}` }, turn: { type: 'number', default: 0, doc: 'how the thing in the studio is turned, degrees' }, spin: { type: 'number', default: 0, doc: 'how fast it turns, degrees a second' },
    moments: { type: 'number', default: 1, doc: 'how many moments are added up in a frame: 1 is sharp and quick, 8 to 16 give the blur of a film camera and take as many times longer' }, shutter: { type: 'number', default: .5, doc: 'how long the shutter is open, as a part of a frame: .5 is a film camera' }, clock: { type: 'string', default: 'shot', doc: 'whose seconds: shot, or film (one drive over several shots)' },
    skip: { type: 'array', default: [], doc: `what the camera leaves out, to show what it does: ${SKIP.join(', ')}` },
  },
  sample: { block: 'world', place: 'forest', weather: 'golden', cam: 'chase' },
  draw(ctx, s, f, p) { const bad = problems(p); if (bad.length) throw new Error('world: ' + bad[0].message); ctx.drawImage(render(p, f.W, f.H, p.clock === 'film' ? s.g ?? s.t : s.t, f.FPS || 30), 0, 0, f.W, f.H); },
});
/** What is wrong with a drawing, once for each: a build takes a second */
const seen = new Map(), drawn = o => { const k = JSON.stringify(o); if (!seen.has(k)) seen.set(k, Blueprint.build(o, { bake: false, quality: .3 }).problems.filter(q => q.level === 'error')); return seen.get(k); };
function problems(p) {
  const out = [], add = (message, fix) => out.push({ message, fix }), one = (what, v, all) => { if (v !== undefined && !all.includes(v)) add(`there is no ${what} "${v}"`, `one of: ${all.join(', ')}`); };
  one('place', p.place, Object.keys(Worlds.PLACES)); if (Array.isArray(p.weather)) { p.weather.forEach((q, i) => { if (!Array.isArray(q) || typeof q[0] !== 'number') add('a change of weather is a list of [second, name]', '[[0, "clear"], [4, "storm"]]'); else { one('weather', q[1], Air.NAMES); if (i && q[0] <= p.weather[i - 1][0]) add(`the weather at ${q[0]} s comes before the one in front of it`, 'the seconds go up'); } }); } else one('weather', p.weather, Air.NAMES);
  if (typeof p.cam === 'string') one('camera', p.cam, Object.keys(CAMS)); for (const k of p.skip || []) one('part of the camera', k, SKIP); if (p.car && typeof p.car === 'string' && !Drawings[p.car] && !/^#[0-9a-f]{6}$/i.test(p.car)) add(`the car has the colour "${p.car}"`, `#RRGGBB, or the name of a kept one: ${Object.keys(Drawings).join(', ')}`); if (typeof p.thing === 'string') one('thing', p.thing, Object.keys(Drawings)); if (p.place === 'studio' && !p.thing) add('the studio is empty', 'give it a "thing": its drawings, 68-blueprint.md'); if (p.thing && p.place !== 'studio') add('a "thing" stands in the place "studio"', '"place": "studio"'); for (const o of [p.thing, p.car]) if (o && typeof o === 'object') for (const r of drawn(o)) add(r.message, r.fix); if (p.moments > 32) add(`${p.moments} moments in a frame`, 'at most 32: 16 are enough for a fast drive'); if (p.shutter !== undefined && !(p.shutter > 0 && p.shutter <= 1)) add(`a shutter of ${p.shutter}`, 'between 0 and 1'); if ((p.signs || []).length > 12) add('more than 12 signs', 'the street repeats them by itself'); return out;
}
return { problems, CAMS, SKIP, camOf, track };
});
