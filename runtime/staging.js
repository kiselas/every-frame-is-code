// The stagings of a scene (48-scene.md): what the characters stand at, sit on or ride in, apart from the place around them. Any staging works in any place;
// a place has the one people expect there (HOME). Built with the tools of sets.js. Loads in plain Node.
//
//   STAGINGS[name] = { doc, spots, build(tools) -> { loose?: [groups that jump when somebody falls], move?(t, on) }, ride?(t), marks?, lamp?, solid? }
//     middle: something stands between them, nobody falls through it; front: the first one stands at a counter
//     many: the spots when there are three or four of them
//     spots: where the cast stands, in the order of the cast: { x, z, face: degrees, 0 looks at the camera, 90 to the right, pose?: 'sit' | 'lounge' | ..., seat?: height over the floor, y? }
//     ride(t) -> { x?, y?, z?, rz? }: the furniture and everybody who has not left their spot move together; on: the group that rides
//     tops: { name: [x, height over the floor, z, width, depth] }: what a thing can lie on and a cat can sit on; the first one is used when nobody names it (50-things.md)
//     marks: names of points an actor can walk to: "to": "door"
//   FLOORS[set] = what is under their feet, up to the camera
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./sets.js')); else root.Staging = factory(root.Sets);
})(typeof self !== 'undefined' ? self : this, function (Sets) {
'use strict';
const { GROUND, rnd, mix } = Sets, TAU = Math.PI * 2, mod = (a, b) => ((a % b) + b) % b, F = GROUND;

// ---------------------------------------------------------------- floors
// [kind, colour, colour of the seams or of the second tone, from z]: from z to the camera. low: a wall that goes down to the floor behind a place that has none
const FLOORS = {
  plain: ['boards', '#c9a97c', '#a8875c', -3.4], door: ['tiles', '#d8cfc0', '#b9ae9c', -3.2], office: ['carpet', '#7f8ea3', '#74839a', -3.4], cafe: ['checks', '#efe6d6', '#5b4a44', -3.4], kitchen: ['checks', '#eef0ea', '#7f9a9b', -3.4],
  mall: ['tiles', '#e8dfd0', '#cdc2ae', -14], street: ['paving', '#b9b4aa', '#9d988e', -14], forest: ['grass', '#7fa35a', '#5e8a48', -28], fishing: ['water'], metro: ['speckle', '#8d8a86', '#b9b5ae', -4], beach: ['sand', '#ecd6a4', '#d9bd82', -14],
  gym: ['speckle', '#3f454f', '#6a7280', -10], school: ['boards', '#cf9f68', '#a97a48', -8], supermarket: ['tiles', '#f0efe9', '#d3d5cf', -16], services: ['tiles', '#e6e1d8', '#c9c1b3', -12], gas: ['asphalt', '#6d7178', '#e8c84a', -14],
  clinic: ['tiles', '#dfeae4', '#b7cbc1', -12], post: ['tiles', '#d9d3c6', '#b8b09f', -12], housing: ['boards', '#a98a66', '#86694a', -12], yard: ['asphalt', '#83868a', '#6f7276', -14],
};
function floor(t, name) {
  const { box, scene, n, group } = t, [kind, a, b, back = -4] = FLOORS[name] || FLOORS.plain;
  if (kind === 'water') {                                                                   // the lake comes up to the camera
    for (let i = 0; i < 9; i++) box(scene, n(i % 2 ? '#4f97b5' : '#4b91af'), 0, F - .3, -1.2 + i * 3, 60, .3, 3.02); const bits = Array.from({ length: 46 }, (_, i) => { const m = box(scene, n(i % 3 ? '#8cc4d6' : '#d9f0f0'), 0, F - .14, -1 + rnd(i, 2) * 14, .6 + rnd(i, 3) * 1.6, .02, .07); m.castShadow = false; return m; });
    return u => bits.forEach((m, i) => { m.position.x = mod(rnd(i, 1) * 22 + u * (.2 + rnd(i, 4) * .3), 22) - 11; m.scale.x = (.6 + rnd(i, 3) * 1.5) * (.6 + .4 * Math.sin(u * 2 + i * 2.7)); });
  }
  const top = F - .012, z0 = back, z1 = 24, W = 44, mid = (z0 + z1) / 2, D = z1 - z0; box(scene, n(a), 0, top - .15, mid, W, .3, D);
  const strip = (x, z, w, d, c, h = .012) => { const m = box(scene, c, x, top + h / 2, z, w, h, d); m.castShadow = false; return m; }, near = Math.max(z0, -6);
  if (kind === 'tiles' || kind === 'paving') { const s = kind === 'paving' ? 1.5 : 1.9; for (let x = -16; x <= 16; x += s) strip(x, (near + z1) / 2, .05, z1 - near, n(b)); for (let z = near; z <= z1; z += s) strip(0, z, W, .05, n(b)); }
  if (kind === 'checks') for (let i = -9; i <= 9; i++) for (let k = 0; near + k * 1.6 < 12; k++) if ((i + k) & 1) strip(i * 1.6, near + k * 1.6 + .8, 1.6, 1.6, n(b));
  if (kind === 'boards') { for (let i = -13; i <= 13; i++) { strip(i * 1.25, (near + z1) / 2, .05, z1 - near, n(b)); for (let k = 0; k < 4; k++) strip(i * 1.25 + .62, near + 1 + ((k * 5 + rnd(i, 3) * 4) % (z1 - near - 1)), 1.2, .05, n(b)); } }
  if (kind === 'carpet') for (let i = -8; i <= 8; i++) if (i & 1) strip(i * 2, (near + z1) / 2, 2, z1 - near, n(b), .006);
  if (kind === 'speckle' || kind === 'asphalt') for (let i = 0; i < 90; i++) strip((rnd(i, 1) - .5) * 20, near + rnd(i, 2) * (z1 - near), .1 + rnd(i, 3) * .16, .08 + rnd(i, 4) * .1, n(kind === 'asphalt' ? mix(a, '#ffffff', .16) : b), .008);
  if (kind === 'asphalt' && name === 'gas') for (const x of [-5.6, 5.6]) strip(x, 1, .22, 14, n(b));
  if (kind === 'grass') for (let i = 0; i < 150; i++) { const z = near + 2 + rnd(i, 2) * 12, s = .1 + rnd(i, 4) * .14; box(scene, n(i % 9 ? mix(b, '#cfe07a', rnd(i, 5) * .45) : '#f4f0d8'), (rnd(i, 1) - .5) * 19, top + s, z, i % 9 ? .07 : .13, i % 9 ? s * 2 : .13, i % 9 ? .07 : .13).castShadow = false; }
  if (kind === 'sand') for (let i = 0; i < 60; i++) strip((rnd(i, 1) - .5) * 20, near + rnd(i, 2) * 14, .5 + rnd(i, 3) * 1.1, .07, n(b), .014);
  if (['plain', 'door', 'office', 'cafe', 'kitchen'].includes(name)) {                      // rooms whose wall is the page: a skirting board says where it ends
    const s = group(scene, 0, F, z0); box(s, n(mix(b, '#ffffff', .35)), 0, .2, .02, W, .4, .12);
    if (name === 'kitchen') { box(s, n('#5f8583'), -3.1, 1.15, .75, 6.2, 2.3, 1.5); for (const x of [-5.2, -3.1, -1]) { box(s, n('#769a98'), x, 1.15, 1.52, 1.9, 1.9, .06); box(s, n('#d9b25a'), x, 1.8, 1.6, .6, .09, .08); } box(s, n('#efe6d6'), -3.1, 2.38, .8, 6.4, .16, 1.7); }
    if (name === 'cafe') { box(s, n('#6b4a38'), 0, 1.35, .5, 9.6, 2.7, 1); for (let i = 0; i < 5; i++) box(s, n('#7d5946'), -3.84 + i * 1.92, 1.35, 1.03, 1.7, 2.2, .06); box(s, n('#d9b98c'), 0, 2.76, .56, 9.9, .16, 1.24); }
    if (name === 'office') { box(s, n('#8a7a68'), -2.6, 1.3, .5, 3.9, 2.6, 1); for (const x of [-3.5, -1.7]) { box(s, n('#9b8b78'), x, 1.3, 1.03, 1.7, 2.3, .06); box(s, n('#d8d2c6'), x, 2, 1.1, .5, .08, .06); } }
  }
}

// ---------------------------------------------------------------- pieces
const goods = ['#d9483b', '#3c9a56', '#f2c12e', '#3f7fb5', '#e8e2d4', '#e58a3c', '#7d5ba6'];
function chair({ group, box, n }, parent, x, z, face, color, { high = .95, back = 1.5, legs = '#3a3d45' } = {}) {
  const g = group(parent, x, F, z); g.rotation.y = face * Math.PI / 180; box(g, n(color), 0, high - .1, 0, 1.75, .2, 1.5); if (back) box(g, n(color), 0, high + back / 2, -.76, 1.75, back, .16);
  for (const a of [-.72, .72]) for (const b of [-.6, .6]) box(g, n(legs), a, (high - .2) / 2, b, .13, high - .2, .13); return g;
}
function trolley({ group, box, cyl, n }, parent, x, z, face, full = 5) {
  const g = group(parent, x, F, z), wire = n('#aeb6bf'), red = n('#d9483b'); g.rotation.y = face * Math.PI / 180;
  for (const y of [1.05, 1.4, 1.75, 2.1]) { for (const s of [-1, 1]) box(g, wire, s * .78, y, 0, .06, .06, 2.1); for (const s of [-1, 1]) box(g, wire, 0, y, s * 1.05, 1.56, .06, .06); }
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) box(g, wire, s * .78, 1.58, -1.05 + i * .42, .05, 1.1, .05); for (let i = 0; i < 4; i++) box(g, wire, -.52 + i * .35, 1.58, s * 1.05, .05, 1.1, .05); } box(g, wire, 0, 1.02, 0, 1.56, .06, 2.1);
  box(g, red, 0, 2.3, -1.3, 1.8, .16, .16); for (const s of [-1, 1]) { box(g, wire, s * .78, 1.7, -1.2, .08, 1.2, .08); box(g, wire, s * .7, .65, 0, .08, .08, 2); for (const q of [-.85, .85]) { box(g, wire, s * .7, .5, q, .08, 1, .08); cyl(g, n('#23262e'), s * .7, .16, q, .16, .12).rotation.z = Math.PI / 2; } }
  for (let i = 0; i < full; i++) { const h = .5 + rnd(i, 3) * .7; box(g, n(goods[i % 7]), -.42 + (i % 3) * .42, 1.08 + h / 2, -.6 + Math.floor(i / 3) * .6, .38, h, .44); } return g;
}
const spot = (x, z, face, more = {}) => ({ x, z, face, ...more });
const pair = more => [spot(-1.9, 0, 42, more), spot(1.9, 0, -42, more), spot(0, -1.9, 0, more), spot(-4.4, -1.3, 55, more)];

const STAGINGS = {
  stand: { doc: 'nothing between them: they stand on the floor', spots: pair({}), many: [spot(-2.9, .3, 48), spot(2.9, .3, -48), spot(0, -.7, 0), spot(-5.4, -.9, 60)], build: () => ({}) },
  counter: {
    doc: 'a counter with one of them behind it', front: true, tops: { counter: [.9, 1.88, .35, 4, 1.6] }, spots: [spot(-2.3, 1.7, 118), spot(1.3, -1.35, -16), spot(-5, 1.4, 90), spot(3.8, -1.3, -20)],
    build(t) { const { box, scene, n, c } = t; box(scene, n('#e9e0d0'), 2.4, F + 1.78, .3, 7.4, .2, 1.7); box(scene, n('#8a6a50'), 2.4, F + .85, .25, 7.1, 1.7, 1.4); for (let i = 0; i < 4; i++) box(scene, n('#9d7b5e'), -.2 + i * 1.75, F + .85, .97, 1.55, 1.35, .06); box(scene, c.accent, 2.4, F + 1.62, 1.16, 7.4, .1, .04); return {}; },
  },
  bench: {
    doc: 'a park bench: they sit side by side', tops: { bench: [0, 1, 0, 6.8, 1.4] }, spots: [spot(-1.75, 0, 16, { pose: 'sit', seat: 1 }), spot(1.75, 0, -16, { pose: 'sit', seat: 1 }), spot(4.4, .5, -50), spot(-4.6, .3, 60)],
    build({ group, box, scene, n }) {
      const g = group(scene, 0, F, -.1), wood = n('#c98a4a'), iron = n('#39404a'); for (let i = 0; i < 4; i++) box(g, i % 2 ? wood : n('#bb7c3e'), 0, .92, -.6 + i * .4, 7.4, .14, .34); for (let i = 0; i < 3; i++) box(g, i % 2 ? wood : n('#bb7c3e'), 0, 1.45 + i * .46, -.98 - i * .07, 7.4, .36, .12).rotation.x = -.14;
      for (const s of [-1, 1]) { box(g, iron, s * 3.1, .45, .5, .2, .9, .2); box(g, iron, s * 3.1, 1.2, -1, .2, 2.4, .18); box(g, iron, s * 3.1, .8, -.2, .2, .12, 1.7); box(g, iron, s * 3.6, 1.5, -.1, .14, .1, 1.5); box(g, iron, s * 3.6, 1.2, .6, .14, .7, .12); }
      const bin = group(scene, -5.2, F, -1.2); box(bin, n('#4f7a5a'), 0, .8, 0, 1.1, 1.5, 1.1); box(bin, n('#3d6148'), 0, 1.58, 0, 1.25, .14, 1.25); box(bin, n('#e8e2d4'), .2, 1.75, .1, .4, .3, .3).rotation.z = .5; return { loose: [bin] };
    },
  },
  checkout: {
    doc: 'a supermarket till: a belt that carries the goods, a cashier behind it, a card terminal, baskets', front: true, tops: { till: [3, 1.42, .35, 2.2, 1.3] }, spots: [spot(-2.5, 1.9, 108), spot(1.95, -1.7, -14), spot(-5.7, 2, 90), spot(4.6, 1.3, -80)], marks: { belt: [-1, 1.9], bags: [3.6, 1.9] },
    build(t) {
      const { group, box, cyl, scene, n, c, sign } = t, g = group(scene, 0, F, 0), red = n('#d3372e'), green = n('#3c9a56'), pale = n('#eceae4'), steel = n('#c3c9cf'), H = 1.55, loose = [];
      box(g, pale, -1.8, H / 2, .1, 6.6, H, 1.9); box(g, red, -1.8, H * .56, 1.07, 6.62, .5, .05); box(g, green, -1.8, H * .56 - .36, 1.07, 6.62, .14, .05); box(g, steel, -1.8, .12, 1.06, 6.62, .24, .06);
      box(g, n('#2c2f36'), -2.1, H + .04, .1, 5.8, .1, 1.5); box(g, steel, -2.1, H + .06, .93, 5.9, .16, .14); box(g, steel, -2.1, H + .06, -.74, 5.9, .16, .14); const ribs = Array.from({ length: 12 }, () => box(g, n('#3d424c'), 0, H + .095, .1, .05, .02, 1.46));
      box(g, pale, 3.5, H / 2 - .12, .1, 3.9, H - .24, 1.9); box(g, red, 3.5, H * .56, 1.07, 3.9, .5, .05); box(g, green, 3.5, H * .56 - .36, 1.07, 3.9, .14, .05); box(g, steel, 3.4, H - .2, .1, 3.7, .08, 1.7);
      box(g, n('#23262e'), 1.05, H + .06, .25, .5, .14, 1); box(g, '#ff5a48', 1.05, H + .14, .25, .3, .02, .7, true);                                       // the scanner
      const till = group(g, 3.5, H - .2, -.5); box(till, n('#2b2f38'), 0, .25, 0, 1.1, .5, .8); const scr = group(till, 0, 1.05, .1); scr.rotation.set(-.12, -.5, 0); box(scr, n('#2b2f38'), 0, 0, 0, 1.3, .9, .12); box(scr, c.glow, 0, 0, .07, 1.14, .74, .02, true); for (let i = 0; i < 3; i++) box(scr, green, -.2, .2 - i * .18, .09, .6 - i * .1, .08, .01); box(scr, red, .3, -.2, .09, .34, .14, .01); box(till, n('#2b2f38'), 0, .55, 0, .16, .4, .16);
      const pin = group(g, .3, H + .1, 1); box(pin, n('#2b2f38'), 0, .3, 0, .12, .6, .12); const face = group(pin, 0, .72, .1); face.rotation.x = -.5; box(face, n('#33383f'), 0, 0, 0, .46, .74, .14); box(face, '#bfe8c8', 0, .2, .08, .34, .22, .02, true); for (let i = 0; i < 9; i++) box(face, n('#d8dce0'), -.11 + (i % 3) * .11, -.02 - Math.floor(i / 3) * .1, .08, .08, .07, .02); loose.push(pin);
      const pole = group(g, 5, 0, -.6); box(pole, steel, 0, 2.4, 0, .14, 4.8, .14); box(pole, green, 0, 4.9, 0, 1.3, 1.3, .3); sign(pole, '3', 0, 4.9, .17, 1.1, 1.1, { color: n('#3c9a56'), fixed: true });
      const item = [g => { box(g, n('#f5f3ec'), 0, .55, 0, .5, 1.1, .5); box(g, n('#3f7fb5'), 0, .5, .01, .52, .4, .52); box(g, n('#f5f3ec'), 0, 1.16, 0, .5, .14, .14); }, g => { const b = cyl(g, n('#c98a4a'), 0, .26, 0, .26, 1.2); b.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) box(g, n('#e8b878'), -.3 + i * .3, .5, 0, .07, .05, .34); }, g => cyl(g, n('#d9483b'), 0, .4, 0, .3, .8), g => { box(g, n('#e9a23b'), 0, .5, 0, .8, 1, .34); box(g, n('#ffffff'), 0, .6, .18, .5, .4, .02); }, g => { cyl(g, n('#3c9a56'), 0, .5, 0, .24, 1); cyl(g, n('#3c9a56'), 0, 1.12, 0, .1, .4); }, g => { box(g, n('#f2c12e'), 0, .14, 0, .9, .28, .6); }];
      const carried = Array.from({ length: 6 }, (_, i) => { const q = group(g); item[i](q); loose.push(q); return q; });
      for (const [x, k] of [[-6.3, 3], [6.5, 4]]) { const b = group(scene, x, F, 1.2); for (let i = 0; i < k; i++) { box(b, i % 2 ? red : n('#c02f27'), 0, .32 + i * .24, 0, 1.6, .5, 1.1); box(b, n('#8f221c'), 0, .58 + i * .24, 0, 1.44, .02, .94); } box(b, n('#23262e'), 0, .3 + k * .24 + .5, 0, .1, .1, 1.1); loose.push(b); }
      const rack = group(g, -5.9, 0, .1); box(rack, green, 0, 1.6, 0, .9, 3.2, 1.7); for (let r = 0; r < 4; r++) { box(rack, pale, .08, .6 + r * .72, .1, .98, .08, 1.7); for (let i = 0; i < 4; i++) box(rack, n(goods[(i + r * 2) % 7]), .1, .84 + r * .72, -.56 + i * .4, .8, .4, .3); box(rack, n('#ffd52e'), .1, .56 + r * .72, .97, .7, .2, .03); }
      return { loose, move(t) { ribs.forEach((m, i) => { m.position.x = -4.95 + mod(i * .5 + t * .42, 5.8); }); carried.forEach((q, i) => { const x = mod(i * 1.03 + t * .42, 6.2); q.position.x = -5 + x; q.position.z = .1 + (rnd(i, 4) - .5) * .5; q.position.y = H + .09; q.rotation.y = (rnd(i, 5) - .5) * .9; q.scale.setScalar(Math.min(1, x * 5, (6.2 - x) * 4)); }); } };
    },
  },
  aisle: {
    doc: 'between the shelves with a trolley: tins that jump off when somebody falls', middle: true, spots: [spot(-2.2, .4, 58), spot(2.4, -.2, -52), spot(0, -2, 0), spot(-5, 0, 80)],
    build(t) {
      const { group, box, cyl, scene, n } = t, loose = []; loose.push(trolley(t, scene, .2, 1.3, 96, 6));
      for (const s of [-1, 1]) { const g = group(scene, s * 6.3, F, -1); g.rotation.y = -s * .85; box(g, n('#dfe3e0'), 0, 3.1, -.5, 5.6, 6.2, .3); box(g, n(s < 0 ? '#d3372e' : '#3c9a56'), 0, 6.4, .1, 5.7, .8, 1.3);
        for (let r = 0; r < 4; r++) { box(g, n('#f3f4f1'), 0, .35 + r * 1.45, .1, 5.6, .14, 1.3); for (let i = 0; i < 9; i++) { const h = .7 + rnd(i, r + s) * .35, q = i % 3 ? null : group(g, -2.4 + i * .6, .42 + r * 1.45, .25), col = n(goods[(i * 3 + r * 2 + (s > 0 ? 3 : 0)) % 7]); if (q) { cyl(q, col, 0, h / 2, 0, .23, h); if (r === 2) loose.push(q); } else box(g, col, -2.4 + i * .6, .42 + r * 1.45 + h / 2, .25, .46, h, .6); } for (let i = 0; i < 4; i++) box(g, n('#ffd52e'), -2.1 + i * 1.4, .35 + r * 1.45, .77, .8, .26, .03); } }
      return { loose };
    },
  },
  boat: {
    doc: 'a rowing boat on the water: one at each end, two rods, everything rocks', water: true, spots: [spot(-1.75, 0, 64, { pose: 'sit', seat: .95, y: .12 }), spot(1.75, 0, -64, { pose: 'sit', seat: .95, y: .12 }), spot(0, -.5, 0, { y: .12, pose: 'sit', seat: .95 })],
    ride: t => ({ y: .08 * Math.sin(t * 1.5) - .26, rz: .035 * Math.sin(t * 1.1 + .6), rx: .02 * Math.sin(t * .9) }),
    build(t) {
      const { group, box, cyl, n, ride } = t, g = group(ride, 0, F, 0), hull = n('#b5643a'), dark = n('#7c4024'), rim = n('#e9d9b8');
      for (let i = -5; i <= 5; i++) { const w = 1.65 * Math.sqrt(1 - (i / 6.1) ** 2), up = .05 * i * i * .55; for (const s of [-1, 1]) { box(g, i % 2 ? hull : n('#ab5c34'), i * .82, .28 + up, s * w, .86, 1.15, .18).rotation.x = s * .16; box(g, rim, i * .82, .9 + up, s * (w + .1), .88, .14, .3); } box(g, dark, i * .82, -.12 + up * .6, 0, .84, .16, w * 2); }
      for (const s of [-1, 1]) { box(g, hull, s * 4.75, 1, 0, .3, 1.5, 1.4).rotation.z = -s * .35; box(g, rim, s * 4.95, 1.72, 0, .4, .16, 1.5); box(g, n('#d6a86a'), s * 1.8, .82, 0, .9, .16, 2.7); }
      for (const s of [-1, 1]) { const o = group(g, s * .1, 1.05, 1.75); o.rotation.set(.35, 0, s * 1.18); cyl(o, n('#c99a5e'), 0, -.7, 0, .07, 4.2); box(o, n('#c99a5e'), 0, -3, 0, .5, 1.1, .08); }
      const pail = group(g, 0, 0, .55); cyl(pail, n('#8d969c'), 0, .45, 0, .45, .8); cyl(pail, n('#4f97b5'), 0, .82, 0, .39, .06); box(pail, n('#e08a5a'), .1, .98, 0, .3, .34, .1).rotation.z = .5;
      return { loose: [pail] };
    },
  },
  train: {
    doc: 'a seat in a train carriage: they sit under the window, the pole and everybody sway', tops: { seat: [0, 1.07, 0, 7, 1.5] }, spots: [spot(-1.86, 0, 14, { pose: 'sit', seat: 1.05 }), spot(1.86, 0, -14, { pose: 'sit', seat: 1.05 }), spot(3.9, .9, -48), spot(-4.1, .8, 40)], ride: t => ({ x: .05 * Math.sin(t * 7.3) * Math.sin(t * 1.3), y: .025 * Math.abs(Math.sin(t * 9.1)), rz: .012 * Math.sin(t * 2.1) }),
    build({ group, box, cyl, scene, n, c, ride }) {
      const g = group(ride, 0, F, -.15), red = n('#b8463c'), steel = n('#c9ced3'); box(g, n('#5b6470'), 0, .4, -.1, 7.6, .8, 1.3); for (let i = 0; i < 4; i++) { const x = -2.79 + i * 1.86; box(g, i % 2 ? red : n('#a93d34'), x, .95, 0, 1.8, .22, 1.7); box(g, i % 2 ? red : n('#a93d34'), x, 1.95, -.95, 1.8, 1.8, .24).rotation.x = -.08; }
      for (const s of [-1, 1]) { cyl(g, steel, s * 3.95, 3.6, .7, .07, 7.2); box(g, steel, s * 3.9, 1.5, 0, .1, 1, 1.7); } cyl(g, steel, 0, 6.6, .75, .06, 8).rotation.z = Math.PI / 2;
      const straps = Array.from({ length: 5 }, (_, i) => { const q = group(g, -2.6 + i * 1.3, 6.55, .75); box(q, n('#3a3d45'), 0, -.35, 0, .1, .7, .06); box(q, n('#e9e4d8'), 0, -.78, 0, .4, .1, .1); box(q, n('#e9e4d8'), 0, -1.1, 0, .4, .1, .1); for (const s of [-1, 1]) box(q, n('#e9e4d8'), s * .17, -.94, 0, .08, .4, .1); return q; });
      return { move(t) { straps.forEach((q, i) => { q.rotation.z = .16 * Math.sin(t * 2.1 + i * .3) + .05 * Math.sin(t * 7.3); }); } };
    },
  },
  escalator: {
    doc: 'an escalator: they ride up one behind the other', spots: [spot(-1.55, 0, 74, { y: -.775 }), spot(1.55, 0, -58, { y: .775 }), spot(-4.65, 0, 74, { y: -2.325 })], ride: t => ({ x: .62 * t, y: .31 * t }), rides: 'cast', wide: 1.2,
    build({ group, box, scene, n, c }) {
      const g = group(scene, 0, F, 0), step = n('#8f979f'), dark = n('#3a3f47'), glass = n('#a9cdd6'), N = 34, a = Math.atan(.5), steps = [];
      for (let i = 0; i < N; i++) { const q = group(g); box(q, step, 0, -.5, 0, 1.56, 1, 3.4); box(q, n('#f2c12e'), .74, .01, 0, .08, .03, 3.4); for (let k = 0; k < 5; k++) box(q, dark, -.5 + k * .25, .012, 0, .04, .02, 3.3); steps.push(q); }
      for (const z of [-1.95, 1.95]) { const r = group(g, 6, 3, z); r.rotation.z = a; const low = z > 0; box(r, dark, 0, low ? -.35 : -.2, 0, 64, low ? .7 : .9, .34); if (!low) { box(r, glass, 0, 1.1, 0, 64, 1.7, .1); box(r, n('#23262e'), 0, 2, 0, 64, .24, .4); } else box(r, n('#c3c9cf'), 0, .04, 0, 64, .1, .44); if (!low) for (let i = -14; i < 14; i++) box(r, n('#c3c9cf'), i * 2.2, 1.05, .08, .08, 1.8, .06); }
      return { move(t) { const s = mod(.62 * t, 1.55); steps.forEach((q, i) => { const x = (i - 10) * 1.55 + s; q.position.set(x, x * .5, 0); }); } };
    },
  },
  chairs: {
    doc: 'a row of waiting chairs with a number in the hand', tops: { chair: [0, .96, 0, 9, 1.4] }, spots: [spot(-1.95, 0, 14, { pose: 'sit', seat: .95 }), spot(1.95, 0, -14, { pose: 'sit', seat: .95 }), spot(4.6, 1, -55), spot(-4.6, .9, 55)],
    build(t) { const { group, box, scene, n } = t; for (let i = -2; i <= 2; i++) chair(t, scene, i * 1.95, 0, 0, i % 2 ? '#3f7fb5' : '#3a72a6'); box(scene, n('#aeb6bf'), 0, F + .5, 0, 9.6, .12, .2); const p = group(scene, -6.2, F, -.6); box(p, n('#c8794a'), 0, .5, 0, 1.1, 1, 1.1); for (let i = 0; i < 7; i++) { const l = group(p, 0, 1, 0); l.rotation.set((rnd(i, 2) - .5) * 1.1, 0, (i - 3) * .24); box(l, n(i % 2 ? '#4f8a4a' : '#69a45c'), 0, .9, 0, .34, 1.8, .1); } return { loose: [p] }; },
  },
  table: {
    doc: 'a table with cups, one at each side', middle: true, tops: { table: [0, 1.81, .2, 2.7, 2.3] }, spots: [spot(-2.55, -.15, 62, { pose: 'sit', seat: 1 }), spot(2.55, -.15, -62, { pose: 'sit', seat: 1 }), spot(0, -2.2, 0), spot(-5.4, 0, 80)],
    build(t) {
      const { group, box, cyl, scene, n, c } = t, g = group(scene, 0, F, .2), top = 1.72, loose = []; cyl(g, n('#d9b98c'), 0, top, 0, 1.55, .16, false, 28); cyl(g, n('#4a4038'), 0, top / 2, 0, .16, top); cyl(g, n('#4a4038'), 0, .06, 0, .85, .12, false, 24);
      for (const s of [-1, 1]) { chair(t, scene, s * 2.65, -.2, -s * 62, '#a5673f', { high: 1, back: 1.7, legs: '#6b4430' }); const q = group(g, s * .75, top + .08, .1); cyl(q, n('#f4f0e6'), 0, .03, 0, .36, .06); cyl(q, s < 0 ? c.accent : n('#3f7fb5'), 0, .28, 0, .22, .42); box(q, s < 0 ? c.accent : n('#3f7fb5'), s * .27, .28, 0, .14, .22, .08); cyl(q, n('#5a3a28'), 0, .485, 0, .18, .02); loose.push(q); }
      if (t.busy) return { loose };                                                                     // the table is needed for the thing of the story
      const v = group(g, 0, top + .08, -.4); cyl(v, n('#e8e2d4'), 0, .3, 0, .2, .6); for (let i = 0; i < 3; i++) { const f = group(v, 0, .6, 0); f.rotation.z = (i - 1) * .35; box(f, n('#5a8a4c'), 0, .3, 0, .05, .6, .05); box(f, n(['#e58fa3', '#f2c12e', '#d9574a'][i]), 0, .68, 0, .26, .26, .26); } loose.push(v); return { loose };
    },
  },
  sofa: {
    doc: 'a sofa in front of the television, a floor lamp, a carpet', tops: { sofa: [0, 1.14, .05, 6.4, 1.8] }, spots: [spot(-1.6, 0, 12, { pose: 'sit', seat: 1.05 }), spot(1.6, 0, -12, { pose: 'sit', seat: 1.05 }), spot(4.9, .7, -55), spot(-4.9, .7, 55)],
    build({ group, box, cyl, scene, n, c }) {
      const g = group(scene, 0, F, -.2), a = n('#4f7a8a'), b = n('#5c8b9b'); box(g, n('#e3d5bd'), 0, .015, 2, 9, .03, 5); box(g, n('#c8684a'), 0, .02, 2, 8.3, .03, 4.4); box(g, a, 0, .5, 0, 7.6, .8, 2.2); box(g, a, 0, 1.75, -1, 7.6, 2.3, .6);
      for (const s of [-1, 1]) { box(g, b, s * 1.62, .98, .15, 3.1, .3, 1.9); box(g, b, s * 1.62, 1.9, -.62, 3.1, 1.6, .34).rotation.x = -.1; box(g, a, s * 3.7, 1.1, 0, .7, 1.6, 2.2); for (const q of [-.8, .8]) box(g, n('#5a3a28'), s * 3.5, .06, q, .2, .14, .2); }
      const p = group(g, 2.7, 1.5, -.1); p.rotation.z = -.3; box(p, c.accent, 0, 0, 0, 1, 1, .34); const l = group(scene, -5.1, F, -1.2); cyl(l, n('#3a3d45'), 0, .06, 0, .7, .12); cyl(l, n('#3a3d45'), 0, 2.6, 0, .06, 5.2); cyl(l, c.glow, 0, 5.2, 0, .8, 1.2, true); return { loose: [l] };
    },
  },
  campfire: {
    doc: 'logs around a fire, sparks go up', middle: true, always: { at: [0, F + 1.4, 1], color: '#ff9a3c', power: 1.5, reach: 12 }, spots: [spot(-2.6, -.2, 58, { pose: 'sit', seat: .85 }), spot(2.6, -.2, -58, { pose: 'sit', seat: .85 }), spot(0, -2.4, 0, { pose: 'sit', seat: .85 })],
    build({ group, box, cyl, scene, n }) {
      const log = (x, z, r) => { const g = group(scene, x, F + .42, z); g.rotation.y = r; cyl(g, n('#7a5238'), 0, 0, 0, .44, 3.2).rotation.z = Math.PI / 2; for (const s of [-1, 1]) cyl(g, n('#d9b07a'), s * 1.6, 0, 0, .38, .04).rotation.z = Math.PI / 2; }; log(-2.7, -.25, 1.02); log(2.7, -.25, -1.02); log(0, -2.5, 0);
      const g = group(scene, 0, F, 1); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; box(g, n(i % 2 ? '#8d8a86' : '#a5a19b'), Math.cos(a) * 1.05, .16, Math.sin(a) * 1.05, .5, .36, .42).rotation.y = -a; } for (let i = 0; i < 3; i++) { const q = group(g); q.rotation.set(.9, i * 2.1, 0); box(q, n('#5a3a28'), 0, .55, 0, .22, 1.5, .22); }
      const fire = Array.from({ length: 9 }, (_, i) => box(g, ['#ff7a2a', '#ffb23c', '#ffe08a'][i % 3], 0, 0, 0, 1, 1, 1, true)), sparks = Array.from({ length: 10 }, () => box(g, '#ffc45a', 0, 0, 0, .07, .07, .07, true));
      return { move(t) { fire.forEach((m, i) => { const k = mod(t * 1.5 + i / 9, 1), s = (1 - k) * .62 + .05; m.position.set(Math.sin(i * 2.4 + t * 2) * .3 * (1 - k), .25 + k * 1.7, Math.cos(i * 2.4) * .3 * (1 - k)); m.scale.set(s, s * 1.3, s); m.rotation.y = i + t; }); sparks.forEach((m, i) => { const k = mod(t * .42 + i / 10, 1); m.position.set(Math.sin(i * 5 + t * 1.6) * .6 * k + Math.sin(i) * .3, .8 + k * 4.4, Math.cos(i * 3) * .5 * k); m.visible = k < .9; }); } };
    },
  },
  car: {
    doc: 'in an open car: a wheel, a windscreen, the road shakes them', tops: { hood: [0, 1.7, 2.7, 5.6, 2.2] }, spots: [spot(-1.7, -.6, 8, { pose: 'drive', seat: 1.05 }), spot(1.7, -.6, -16, { pose: 'sit', seat: 1.05 }), spot(4.9, .4, -70), spot(-5, .4, 70)], ride: t => ({ y: .03 * Math.sin(t * 17) * (.6 + .4 * Math.sin(t * 2.3)), rz: .008 * Math.sin(t * 5.3) }),
    build({ group, box, cyl, clear, n, c, ride }) {
      const g = group(ride, 0, F, 0), red = n('#d9483b'), dark = n('#a8342a'), chrome = n('#d5d8dc'), tyre = n('#23242a');
      box(g, red, 0, 1.15, 2.6, 6.8, .9, 2.6); box(g, n('#e35a4c'), 0, 1.63, 2.5, 6, .12, 2.4); box(g, dark, 0, .62, .6, 6.9, .4, 6.8); for (const s of [-1, 1]) { box(g, red, s * 3.32, 1.25, -.6, .26, 1.1, 4); box(g, chrome, s * 3.34, 1.84, -.6, .3, .08, 4); for (const z of [2.4, -2]) { cyl(g, tyre, s * 3.45, .52, z, .56, .5).rotation.z = Math.PI / 2; cyl(g, chrome, s * 3.72, .52, z, .28, .04).rotation.z = Math.PI / 2; } box(g, c.glow, s * 2.7, 1.3, 3.92, .62, .44, .08, true); const m = group(g, s * 3.8, 2.1, .9); box(m, red, 0, 0, 0, .56, .4, .24); box(m, n('#9cc4d8'), 0, 0, -.13, .46, .3, .03); }
      box(g, chrome, 0, .78, 3.98, 6.8, .3, .24); for (let i = 0; i < 7; i++) box(g, n('#2b2f38'), -.9 + i * .3, 1.24, 3.92, .16, .44, .06); box(g, n('#f4f4ee'), 0, .78, 4.12, 1.3, .3, .04); box(g, red, 0, 1.4, -2.7, 6.8, 1.4, .8);
      for (const s of [-1, 1]) { box(g, n('#e9d9b8'), s * 1.65, .95, -.7, 2.8, .26, 1.7); box(g, n('#e9d9b8'), s * 1.65, 1.9, -1.65, 2.8, 2, .34).rotation.x = -.12; } const w = group(g, 0, 1.68, 1.2); w.rotation.x = -.42; clear(w, '#cfe8f0', 0, .62, 0, 6.2, 1.2, .05, .22); box(w, chrome, 0, 1.24, 0, 6.4, .1, .12); for (const s of [-1, 1]) box(w, chrome, s * 3.16, .62, 0, .12, 1.3, .12);
      const h = group(g, -1.7, 2.02, .62); h.rotation.x = .5; const ring = group(h); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; box(ring, n('#2b2f38'), Math.cos(a) * .56, Math.sin(a) * .56, 0, .38, .13, .13).rotation.z = a + Math.PI / 2; } box(ring, n('#2b2f38'), 0, 0, 0, 1, .12, .08); return { move(t) { ring.rotation.z = .16 * Math.sin(t * 1.4) + .05 * Math.sin(t * 3.7); } };
    },
  },
  gym: {
    doc: 'a treadmill with a runner on it, the other one watches', middle: true, spots: [spot(-1.7, 0, 62, { y: .42, pose: 'jog' }), spot(2.6, .3, -58), spot(-5, -.6, 60)],
    build({ group, box, scene, n, c }) {
      const g = group(scene, -1.7, F, 0); g.rotation.y = -28 * Math.PI / 180; box(g, n('#2b2f38'), 0, .2, 0, 5.4, .4, 2.6); box(g, n('#454b56'), 0, .39, 0, 5, .06, 1.9); const ribs = Array.from({ length: 8 }, () => box(g, n('#5d6470'), 0, .425, 0, .08, .01, 1.86)); for (const s of [-1, 1]) { box(g, n('#c3c9cf'), 2.4, 1.9, s * 1.1, .16, 3.4, .16).rotation.z = -.14; box(g, n('#c3c9cf'), 1.8, 2.6, s * 1.1, 1.6, .14, .14); }
      const d = group(g, 2.75, 3.6, 0); d.rotation.z = .3; box(d, n('#2b2f38'), 0, 0, 0, .2, .9, 2.4); box(d, c.glow, -.11, 0, 0, .02, .6, 1.9, true); const b = group(scene, 4.9, F, -.6); for (const s of [-1, 1]) { box(b, n('#d9483b'), s * .6, .36, 0, .34, .7, .7); box(b, n('#2b2f38'), s * .9, .36, 0, .2, .5, .5); } box(b, n('#c3c9cf'), 0, .36, 0, 1.2, .14, .14); return { loose: [b], move(t) { ribs.forEach((m, i) => { m.position.x = 2.5 - mod(i * .62 + t * 4.4, 5); }); } };
    },
  },
  deckchairs: {
    doc: 'two deck chairs under an umbrella', tops: { table: [0, .81, .7, .9, .9] }, spots: [spot(-1.9, 0, 26, { pose: 'lounge', seat: .8 }), spot(1.9, 0, -26, { pose: 'lounge', seat: .8 }), spot(4.9, .8, -50)],
    build({ group, box, cyl, scene, n, c }) {
      for (const s of [-1, 1]) { const g = group(scene, s * 1.9, F, 0); g.rotation.y = -s * 26 * Math.PI / 180; const cloth = s < 0 ? ['#d9483b', '#f4efe4'] : ['#3f7fb5', '#f4efe4']; for (let i = 0; i < 5; i++) { box(g, n(cloth[i % 2]), -.72 + i * .36, .72, .3, .36, .1, 2.2); const b = box(g, n(cloth[i % 2]), -.72 + i * .36, 1.5, -1.45, .36, 2.3, .1); b.rotation.x = -.72; } for (const q of [-.95, .95]) { box(g, n('#c99a5e'), q, .35, 1.2, .12, .7, .12); box(g, n('#c99a5e'), q, .35, -.7, .12, .7, .12); box(g, n('#c99a5e'), q, .7, .3, .12, .12, 2.3); } }
      const u = group(scene, 0, F, -1.6); cyl(u, n('#efe9df'), 0, 3.4, 0, .1, 6.8); for (let i = 0; i < 8; i++) { const q = group(u, 0, 6.9, 0); q.rotation.y = i / 8 * TAU; const b = box(q, n(i % 2 ? '#f2c12e' : '#f7f1e2'), 0, -.36, 1.5, 2.1, .12, 3.1); b.rotation.x = .24; } const d = group(scene, 0, F, .7); cyl(d, n('#d6a86a'), 0, .4, 0, .5, .8); cyl(d, n('#f0a03c'), 0, 1.15, 0, .2, .7); box(d, n('#d9483b'), .1, 1.65, 0, .06, .7, .06).rotation.z = -.3; return { loose: [d] };
    },
  },
  stage: {
    doc: 'a small stage with a microphone: stand-up', spots: [spot(0, .2, 0, { y: .5 }), spot(3.6, -.4, -40, { y: .5 }), spot(-3.6, -.4, 40, { y: .5 })],
    build({ group, box, cyl, scene, n, c }) { const g = group(scene, 0, F, 0); box(g, n('#5a3a34'), 0, .24, -.6, 12, .48, 5.4); for (let i = -4; i <= 4; i++) box(g, n('#6b4740'), i * 1.3, .488, -.6, .05, .01, 5.4); for (let i = -5; i <= 5; i++) box(g, c.glow, i * 1.1, .3, 2.14, .22, .22, .08, true); const m = group(g, -.95, .5, 1.1); cyl(m, n('#2b2f38'), 0, .05, 0, .5, .1); cyl(m, n('#aeb6bf'), 0, 1.6, 0, .05, 3.2); const q = group(m, 0, 3.2, 0); q.rotation.z = -.9; cyl(q, n('#2b2f38'), 0, .3, 0, .09, .6); cyl(q, n('#aeb6bf'), 0, .7, 0, .17, .3); return { loose: [m] }; },
  },
};
Object.assign(STAGINGS, {
  desk: {
    doc: 'an office desk with a screen and a lamp, one of them behind it', front: true, tops: { desk: [-.2, 1.96, .3, 5.2, 1.7] }, spots: [spot(-.4, -1.25, 0, { pose: 'sit', seat: 1.05 }), spot(-4.1, 1.1, 96), spot(4.3, .9, -70)],
    build(t) {
      const { group, box, cyl, scene, n, c } = t, g = group(scene, 0, F, .3), loose = []; box(g, n('#c99a5e'), 0, 1.87, 0, 6.4, .16, 1.9); for (const s of [-1, 1]) { box(g, n('#b3854c'), s * 2.7, .9, 0, .9, 1.8, 1.7); for (let i = 0; i < 3; i++) { box(g, n('#c99a5e'), s * 2.7, .42 + i * .56, .87, .78, .46, .05); box(g, n('#5b4630'), s * 2.7, .42 + i * .56, .92, .3, .07, .05); } } box(g, n('#a5773f'), 0, 1.35, .7, 4.6, .8, .08); chair(t, scene, -.4, -1.4, 0, '#3f4a5c', { high: 1.02, back: 1.9 });
      const m = group(g, 2.1, 1.95, -.2); m.rotation.y = -.42; box(m, n('#2b2f38'), 0, .05, 0, .8, .08, .5); box(m, n('#2b2f38'), 0, .3, -.05, .16, .5, .1); box(m, n('#2b2f38'), 0, 1.05, 0, 1.8, 1.16, .12); box(m, c.glow, 0, 1.06, .07, 1.64, .98, .02, true); for (let i = 0; i < 4; i++) box(m, i === 1 ? c.accent : n('#5a7d99'), -.24 + (i % 2) * .1, 1.36 - i * .2, .09, .86 - (i * 37 % 40) / 100, .08, .01); loose.push(m);
      const l = group(g, -2.6, 1.95, -.3); cyl(l, n('#d9483b'), 0, .05, 0, .3, .1); box(l, n('#d9483b'), 0, .55, 0, .08, 1, .08).rotation.z = -.18; const q = group(l, .12, 1.1, 0); q.rotation.z = -.7; cyl(q, n('#d9483b'), 0, 0, 0, .32, .34); cyl(q, c.glow, 0, -.18, 0, .25, .03, true); loose.push(l); for (let i = 0; i < 4; i++) box(g, i % 2 ? '#ffffff' : n('#eef0f2'), -1.75, 1.98 + i * .05, .35, .8, .05, 1).rotation.y = (rnd(i, 4) - .5) * .3; return { loose };
    },
  },
  tree: {
    doc: 'a New Year tree with balls, lights and presents. "cue": "on" makes it fall: it stands there for the cat', tops: {}, spots: [spot(-3, 1, 60), spot(3.1, 1.1, -60), spot(-4.6, -.3, 60)], marks: { tree: [0, -.35] }, many: [spot(-3, 1, 60), spot(3.1, 1.1, -60), spot(-4.4, -.5, 60), spot(4.5, -.5, -60)],
    build({ group, box, cyl, ball, scene, n, c }) {
      const foot = group(scene, 0, F, -1.1), g = group(foot), toys = ['#d3372e', '#f2c12e', '#3f7fb5', '#e58fa3', '#f4f0e6'], lights = []; cyl(foot, n('#c9574a'), 0, .3, 0, .6, .6); cyl(g, n('#6b4a2e'), 0, .8, 0, .2, 1);
      for (let r = 0; r < 5; r++) { const w = 3.7 - r * .68, y = 1.35 + r * 1.02; for (const a of [0, Math.PI / 4]) box(g, n(r % 2 ? '#2f7a4a' : '#37894f'), 0, y, 0, w * .8, .62, w * .8).rotation.y = a; box(g, n('#3f9a5b'), 0, y + .42, 0, w * .56, .5, w * .56).rotation.y = .3; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r * .7, q = w * .47; if (i % 2) ball(g, n(toys[(i + r) % 5]), Math.sin(a) * q, y - .24, Math.cos(a) * q, .17); else lights.push([box(g, ['#ffd34a', '#ff6a5a', '#7fd0ff'][(i + r) % 3], Math.sin(a) * q, y + .1, Math.cos(a) * q, .13, .13, .13, true), i + r]); } }
      const s = group(g, 0, 6.5, 0); box(s, '#ffd34a', 0, 0, 0, .9, .26, .2, true); box(s, '#ffd34a', 0, .05, 0, .26, .9, .2, true); box(s, '#fff1b0', 0, .03, .04, .44, .44, .2, true).rotation.z = Math.PI / 4;
      for (const [x, z, w, h, a, b] of [[-1.7, .1, 1, .8, '#3f7fb5', '#f4f0e6'], [1.6, .2, 1.2, .6, '#d3372e', '#ffd34a'], [2.4, -.6, .8, 1.1, '#8a5fb0', '#ffd34a']]) { const q = group(foot, x, 0, z); q.rotation.y = x * .2; box(q, n(a), 0, h / 2, 0, w, h, w * .9); box(q, n(b), 0, h / 2, 0, .18, h + .02, w * .92); box(q, n(b), 0, h / 2, 0, w + .02, h + .02, .18); }
      return { move(t, on = 0) { const k = on * on; g.rotation.z = -k * 1.42 + (on > 0 && on < 1 ? .05 * Math.sin(t * 40) : .008 * Math.sin(t * 1.3)); g.position.set(.5 * k, .1 * k, .5 * k); lights.forEach(([m, i]) => { m.scale.setScalar(.13 * (1 + .5 * Math.max(0, Math.sin(t * 3 + i * 2)))); }); } };
    },
  },
  line: {
    doc: 'a line on the floor between two years: "sign": "2026|2027" writes what stands on each side', tops: {}, spots: [spot(-3, .8, 80), spot(3.2, .6, -70), spot(-4.8, -.8, 60)], marks: { before: [-1.5, .8], after: [1.5, .8] },
    build({ group, box, scene, n, c, sign, word = '' }) { const [a, b] = String(word || '2026|2027').split('|'); for (let i = 0; i < 9; i++) box(scene, i % 2 ? '#ffffff' : n('#d3372e'), 0, F + .015, -2.6 + i * .8, .22, .03, .8); for (const [s, w, q] of [[-1, a, '#59657a'], [1, b, '#c93a30']]) { const g = group(scene, s * 2.35, F, -2.3); for (const x of [-1.2, 1.2]) box(g, n('#6b4a2e'), x, 1.6, -.1, .16, 3.2, .16); box(g, n('#f4efe2'), 0, 3.5, 0, 3.7, 1.7, .14); sign(g, w || '', 0, 3.5, .08, 3.5, 1.5, { color: n(q), fixed: true }); } return {}; },
  },
});
/** What a place has when nobody says it. */
const HOME = { plain: 'sofa', door: 'stand', office: 'table', cafe: 'table', kitchen: 'table', mall: 'escalator', street: 'bench', forest: 'campfire', fishing: 'boat', metro: 'train', beach: 'deckchairs', gym: 'gym', school: 'stand', supermarket: 'checkout', services: 'chairs', gas: 'car', clinic: 'chairs', post: 'counter', housing: 'counter', yard: 'bench' };
/** Points everybody knows. */
const MARKS = { left: [-3.2, .6], right: [3.2, .6], centre: [0, .8], front: [0, 3], back: [0, -2.4], 'off-left': [-9.5, .6], 'off-right': [9.5, .6] };

/** Where it can snow on the ground: in the other places the snow only flies behind the window. */
const OUTSIDE = ['street', 'forest', 'fishing', 'gas', 'yard'];
/** Snow that has been falling for a night: the ground is white, there are drifts behind the actors, and everything with a flat top wears a cap. Call it when the place and the staging are built. */
function snow(t, name) {
  if (!OUTSIDE.includes(name)) return false; const { scene, box, n } = t, white = n('#e9eff5'), shade = n('#cfdae5'), tops = [];
  scene.updateMatrixWorld(true);
  scene.traverse(m => {
    if (!m.isMesh || !m.castShadow || m.geometry.type.startsWith('Cylinder') || m.geometry.type.startsWith('Icosa')) return; for (let q = m.parent; q; q = q.parent) if (q.head) return;      // not the passers-by: they move
    const e = m.matrixWorld.elements, w = Math.hypot(e[0], e[1], e[2]), h = Math.hypot(e[4], e[5], e[6]), d = Math.hypot(e[8], e[9], e[10]), top = e[13] + h / 2; if (e[5] / h > .96 && Math.min(w, d) > .5 && Math.max(w, d) > .8 && h > .1 && top > F + .4) tops.push([m, m.scale.y / h]);
  });
  for (const [m, k] of tops) { const c = box(m.parent, white, 0, 0, 0, m.scale.x * 1.03, .17 * k, m.scale.z * 1.03); c.rotation.copy(m.rotation); c.position.copy(m.position); c.translateY(m.scale.y / 2 + .05 * k); }
  if (name === 'fishing') return true; const back = FLOORS[name][3] ?? -4;
  box(scene, white, 0, F - .06, (back + 24) / 2, 44, .24, 24 - back);                       // the soles go into it
  for (let i = 0; i < 70; i++) box(scene, shade, (rnd(i, 1) - .5) * 20, F + .062, -3 + rnd(i, 2) * 14, .16 + rnd(i, 3) * .3, .012, .12 + rnd(i, 4) * .16).castShadow = false;
  for (let i = 0; i < 26; i++) { const x = (i - 12.5) * .86, far = Math.min(1, Math.abs(x + 1.2) / 3), h = .3 + far * (.5 + rnd(i, 5) * .75); box(scene, i % 3 ? white : shade, x, F + h / 2, -3.5 - rnd(i, 6) * .7, 1 + rnd(i, 7) * .7, h, 1.1 + rnd(i, 8) * .8).rotation.y = (rnd(i, 9) - .5) * .5; }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const h = .35 + rnd(i, 10 + s) * .8; box(scene, i % 3 ? white : shade, s * (5.6 + rnd(i, 12 + s) * 1.6), F + h / 2, -2.6 + i * .8, 1.3, h, 1.1).rotation.y = (rnd(i, 14) - .5) * .6; }
  return true;
}

return { STAGINGS, FLOORS, HOME, MARKS, OUTSIDE, snow, floor, chair, trolley };
});
