// The places of a sketch (43-sketch.md, 45-places.md): everything behind, under and around the two actors. Built of boxes from the theme's tokens and from
// natural colours that lean towards the theme, so a forest stays green and still belongs to the pack.
//
//   SETS[name] = { doc, moves, build(tools) -> move(on, g), front?(tools), lamps?, wall?, span?, far? }
//     on 0..1: the moving part of the set. g: the time of the film in seconds: what lives in the background (people, water, steps) is a function of it
//     front: what stands before the actors and hides that a puppet has no legs; its top is y = 0. Without it: a counter
//     wall: where the page is, for the shadows (behind everything outdoors); far: from this distance to the camera on the picture gets soft
//     water: [how much what looks up mirrors the scene, from this distance on]
//   tools: { group, box, cyl, ball, clear, sign, scene, c, n(hex, away) }. The actors stand at x = -1.9 and 1.9, z = 0, up to y = 4.75; the camera is at
//   y = 3.4, z = 15. The ground outdoors is y = GROUND. Keep the picture calm above y = 8 at z = -8: the statement stands there.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Sets = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2, GROUND = -1.2;
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mod = (a, b) => ((a % b) + b) % b;
const rnd = (i, k = 0) => { let h = Math.imul((i | 0) * 374761393 + (k | 0) * 668265263 | 0, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const rgb = h => { let s = String(h).replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const light = c => { const [r, g, b] = rgb(c); return (.2126 * r + .7152 * g + .0722 * b) / 255; };
function paletteOf(T) {
  const dark = light(T.bg) < .4;
  return { dark, line: dark ? mix(T.bg, T.ink, .55) : mix(T.ink, T.bg, .15), wood: mix(T.bg, T.muted, dark ? .55 : .75), pale: dark ? mix(T.bg, T.ink, .28) : mix(T.bg, T.card, .6),
    deep: dark ? mix(T.bg, T.ink, .14) : mix(T.muted, T.ink, .45), accent: T.accent, ok: T.ok, glow: dark ? mix(T.ink, T.accent, .25) : mix(T.card, T.accent, .12), ink: T.ink, bg: T.bg };
}
/** A natural colour in this theme; away 0..1 fades it into the page, as air does. */
const natural = (T, dark) => (hex, away = 0) => mix(mix(hex, T.bg, dark ? .34 : .12), T.bg, away);

// ---------------------------------------------------------------- pieces that several places use
/** A small counter with drawers or panels: top y = 0. */
function counter({ box, scene }, top, edge, body, seam, step = 1.15) {
  box(scene, top, 0, -.16, .3, 16, .32, 4.2); box(scene, edge, 0, -.42, .3, 16, .2, 4.1); box(scene, body, 0, -4.6, .1, 16, 8.3, 4);
  if (seam) for (let i = -7; i <= 7; i++) box(scene, seam, i * step, -4.6, 2.1, .07, 8.2, .04);
}
const SKIN = ['#f0c29b', '#c98a5e', '#8a5a3c', '#f6d3b5', '#6b4530'], CLOTH = ['#d9574a', '#3f7fb5', '#e3a93c', '#5a9367', '#7d5ba6', '#e8e0d2', '#344056', '#e58fa3'], HAIR = ['#2b2220', '#6b4226', '#d9a441', '#1d1d26', '#a33b2a'];
/** A passer-by of a few boxes, feet at y = 0, about 5 high. -> walk(phase, mood): the legs and the arms at a phase of the step */
function person({ group, box, n }, parent, i, { away = 0, sit = false, bag = rnd(i, 5) > .45 } = {}) {
  const g = group(parent), skin = n(SKIN[Math.floor(rnd(i, 1) * 5)], away), top = n(CLOTH[Math.floor(rnd(i, 2) * 8)], away), low = n(['#2f3a52', '#5c4a3d', '#3c3c44', '#6d7f94'][Math.floor(rnd(i, 3) * 4)], away), hair = n(HAIR[Math.floor(rnd(i, 4) * 5)], away), legs = [], arms = [];
  for (const s of [-1, 1]) { const l = group(g, s * .32, 1.55, 0); if (sit) l.rotation.x = -1.5; box(l, low, 0, -.7, 0, .5, 1.45, .55); box(l, n('#2a2a30', away), 0, -1.45, .1, .52, .24, .8); legs.push(l); }
  const b = group(g, 0, 1.5, 0); box(b, top, 0, .8, 0, 1.35, 1.7, .8); box(b, n('#ffffff', away), 0, 1.62, .05, .5, .12, .74);
  for (const s of [-1, 1]) { const a = group(b, s * .84, 1.5, 0); box(a, top, 0, -.55, 0, .36, 1.2, .46); box(a, skin, 0, -1.25, 0, .34, .3, .42); arms.push(a); }
  const h = group(b, 0, 1.72, 0); box(h, skin, 0, .62, 0, 1.25, 1.12, 1.05); box(h, hair, 0, 1.22, -.05, 1.36, .34, 1.18); box(h, hair, 0, .75, -.5, 1.36, .9, .22);
  for (const s of [-1, 1]) box(h, n('#2a2024', away), s * .27, .62, .54, .13, .2, .04);
  if (rnd(i, 6) > .65) box(h, n(CLOTH[Math.floor(rnd(i, 7) * 8)], away), 0, 1.42, .02, 1.42, .26, 1.24);
  if (bag) { const q = group(arms[1], .05, -1.4, 0), col = n(CLOTH[Math.floor(rnd(i, 8) * 8)], away); box(q, col, 0, -.55, 0, .22, .85, .8); box(q, n('#ffffff', away), 0, -.5, .42, .24, .3, .02); }
  return Object.assign(g, { walk(p) { if (sit) return; const s = Math.sin(p * TAU); legs[0].rotation.x = s * .5; legs[1].rotation.x = -s * .5; arms[0].rotation.x = -s * .4; arms[1].rotation.x = s * .22; b.position.y = 1.5 + .06 * Math.abs(Math.cos(p * TAU)); }, head: h, arms });
}
/** Passers-by on one line: they cross the picture and come back, never in step. -> move(g) */
function crowd(tools, { z, n, speed = 1.5, seed = 1, size = 1, away = 0, half = 9, y = GROUND }) {
  const all = Array.from({ length: n }, (_, i) => { const p = person(tools, tools.scene, seed * 31 + i, { away }); p.scale.setScalar(size * (.92 + rnd(i, seed + 9) * .16)); return p; });
  return g => all.forEach((p, i) => {
    const dir = rnd(i, seed) > .5 ? 1 : -1, v = speed * (.8 + rnd(i, seed + 1) * .5), way = half * 2, x = mod((i + rnd(i, seed + 2) * .7) / n * way + dir * v * g, way) - half;
    p.position.set(x, y, z + (rnd(i, seed + 3) - .5) * .9); p.rotation.y = dir * 1.25; p.walk(g * v * .52 + rnd(i, seed + 4));
  });
}
function car({ group, box, cyl, c, n }, parent, color, long = 0) {
  const g = group(parent), w = 5.4 + long, wheels = [];
  box(g, color, 0, 1.05, 0, w, 1.05, 2.4); if (long) { box(g, color, 0, 2.6, 0, w, 2.4, 2.4); } else { box(g, color, -.15, 1.95, 0, 3.2, .95, 2.1); }
  const glass = n('#9cc4d8', .1); if (long) for (let i = 0; i < 5; i++) box(g, glass, -w / 2 + 1.05 + i * (w - 1.4) / 5, 2.75, 1.2, (w - 1.4) / 5 - .22, 1.3, .06); else for (const x of [-.95, .65]) box(g, glass, x, 1.97, 1.06, 1.38, .7, .06);
  box(g, n('#33363f'), 0, .62, 0, w + .12, .24, 2.44); box(g, c.glow, w / 2, 1.15, .7, .08, .3, .45, true); box(g, n('#c8413a'), -w / 2, 1.15, .7, .08, .3, .45);
  for (const x of [-w * .31, w * .31]) { const a = group(g, x, .5, 1.12); cyl(a, n('#23242a'), 0, 0, 0, .55, .34).rotation.x = Math.PI / 2; const hub = group(a, 0, 0, .19); box(hub, n('#d5d8dc'), 0, 0, 0, .56, .12, .04); box(hub, n('#d5d8dc'), 0, 0, 0, .12, .56, .04); wheels.push(hub); }
  return Object.assign(g, { roll(x) { wheels.forEach(w => { w.rotation.z = -x / .55; }); } });
}
/** A tree of blocks: a trunk and a crown of clumps. -> sway(g) */
function tree({ group, box, n }, parent, x, z, h, i, { away = 0, pine = false, y = GROUND, leaf = pine ? '#3b7259' : '#5b9a4b' } = {}) {
  const g = group(parent, x, y, z), crown = group(g, 0, h * .5, 0), w = .28 + h * .045; box(g, n('#7a5238', away), 0, h * .32, 0, w, h * .66, w);
  if (pine) for (let k = 0; k < 5; k++) { const s = 1 - k / 5.6; const b = box(crown, n(mix(leaf, '#ffffff', k * .035), away), 0, -h * .2 + k * h * .155, 0, h * .46 * s, h * .13, h * .46 * s); b.rotation.y = k * .5; }
  else for (let k = 0; k < 7; k++) { const a = k / 6 * TAU, r = k ? h * .17 : 0; const b = box(crown, n(mix(leaf, k % 2 ? '#d8e07a' : '#2f5f3c', .16 + rnd(k, i) * .14), away), Math.cos(a) * r, h * .16 + Math.sin(a * 2 + i) * h * .07, Math.sin(a) * r * .8, h * .26, h * (k ? .22 : .36), h * .26); b.rotation.y = rnd(k, i + 3); }
  return t => { crown.rotation.z = .018 * Math.sin(t * .9 + i * 1.7); };
}
/** Three soft clouds high over a place, drifting. -> move(g) */
function clouds({ group, box, scene, n }, z, y, away = .55) {
  const all = [0, 1, 2].map(i => { const g = group(scene); for (let k = 0; k < 5; k++) box(g, n(k % 2 ? '#ffffff' : '#e3edf0', away), (k - 2) * 1.5, (k % 2) * .5 + rnd(k, i) * .3, rnd(k, i + 2) * .2, 2.3, 1.1 + rnd(k, i + 1) * .7, .3).castShadow = false; return g; });
  return g => all.forEach((q, i) => { q.position.set(mod(i * 15 + 4 + g * .3, 44) - 22, y + (i % 2) * 2.6, z); });
}
function bush({ group, box, n }, parent, x, y, z, s, i, away = 0, leaf = '#4f8a4a') {
  const g = group(parent, x, y, z); for (let k = 0; k < 6; k++) { const b = box(g, n(mix(leaf, k % 2 ? '#c9d870' : '#2c5a3a', .12 + rnd(k, i) * .16), away), (rnd(k, i + 1) - .5) * 1.7 * s, .3 * s + rnd(k, i + 2) * .6 * s, (rnd(k, i + 3) - .5) * .8 * s, .85 * s, .75 * s, .8 * s); b.rotation.set(rnd(k, i) * .3, rnd(k, i + 4) * 1.5, 0); } return g;
}

// ---------------------------------------------------------------- the places. every set has one part that works
const SETS = {
  plain: { doc: 'a counter and nothing behind it', moves: 'nothing', build: () => () => {} },
  door: {
    doc: 'a front door behind the right actor, a window and a lamp', moves: 'the door opens', lamps: [{ at: [2.3, 3.6, -2.1], power: .9 }],
    build({ group, box, scene, c }) {
      const g = group(scene, 2.45, 0, -3.2);
      box(g, c.line, 0, 2.6, -.1, 4.5, 8.2, .3); box(g, c.glow, 0, 2.5, .08, 3.8, 7.7, .1, true);
      const leaf = group(g, 1.9, 0, .2);
      box(leaf, c.wood, -1.9, 2.5, 0, 3.8, 7.7, .2);
      for (const [y, h] of [[4.7, 2.4], [1.6, 2.6]]) for (const x of [-2.75, -1.05]) { box(leaf, c.deep, x, y, .1, 1.3, h, .06); box(leaf, c.wood, x, y, .14, 1.02, h - .3, .06); }
      box(leaf, c.accent, -3.5, 2.7, .3, .2, .62, .3);
      const w = group(scene, -2.6, 4.3, -3.2);
      box(w, c.line, 0, 0, 0, 3.3, 3.5, .2); box(w, c.pale, 0, 0, .1, 2.9, 3.1, .1); box(w, c.line, 0, 0, .2, .16, 3.1, .1); box(w, c.line, 0, 0, .2, 2.9, .16, .1); box(w, c.wood, 0, -1.85, .3, 3.7, .24, .7);
      for (const [x, y] of [[-.1, 1.4], [-4.6, .7], [-4.1, 6.9], [-.2, 7.2]]) for (let i = 0; i < 2; i++) box(scene, c.pale, x + i * .38, y - i * .42, -3.3, .72, .3, .12);
      return on => { leaf.rotation.y = 1.35 * on; };
    },
  },
  office: {
    doc: 'a screen on the wall, a shelf with files and a plant', moves: 'the screen turns on', lamps: [{ at: [2.5, 4.4, -2.2], power: .8 }],
    build({ group, box, scene, c }) {
      const s = group(scene, 2.5, 4.5, -3.2);
      box(s, c.line, 0, 0, 0, 4.2, 2.9, .2); box(s, c.deep, 0, 0, .1, 3.8, 2.5, .1);
      const lit = group(s, 0, 0, .18);
      box(lit, c.glow, 0, 0, 0, 3.8, 2.5, .06, true);
      for (let i = 0; i < 5; i++) box(lit, i === 4 ? c.accent : c.wood, -1.3 + i * .65, -.9 + (.4 + i * .33) / 2, .06, .4, .4 + i * .33, .05, true);
      const b = group(scene, -2.6, 0, -3.2);
      for (const y of [2.6, 4.9]) { box(b, c.line, 0, y, 0, 3.8, .2, .9); for (let i = 0; i < 7; i++) { const h = 1 + ((i * 37 + y * 10) % 5) * .13; if ((i + Math.round(y)) % 5) box(b, [c.wood, c.pale, c.deep, c.accent, c.wood, c.deep, c.pale][i], -1.5 + i * .48, y + .1 + h / 2, .1, .38, h, .6); } }
      return on => { lit.visible = on > .02; lit.scale.y = Math.max(.02, on); };
    },
  },
  cafe: {
    doc: 'a shelf with bottles and two hanging lamps', moves: 'the lamps turn on', lamps: [{ at: [-2.6, 5.7, -1], power: .8 }, { at: [2.6, 5.7, -1], power: .8 }],
    build({ group, box, scene, c }) {
      const b = group(scene, 0, 0, -3.4), lit = [];
      for (const y of [2.5, 4.7]) { box(b, c.line, 0, y, 0, 9.4, .2, .9); for (let i = 0; i < 13; i++) { const h = .7 + ((i * 53 + y * 10) % 7) * .1, x = -4.2 + i * .7; box(b, [c.wood, c.deep, c.pale, c.ok, c.wood, c.accent, c.pale][(i * 3 + Math.round(y)) % 7], x, y + .1 + h / 2, .1, .42, h, .5); if (i % 2) box(b, c.line, x, y + .2 + h, .1, .17, .3, .2); } }
      for (const s of [-1, 1]) { const l = group(scene, s * 2.6, 6.5, -1.6); box(l, c.line, 0, 2.3, 0, .08, 4, .08); box(l, c.accent, 0, .1, 0, 1.5, .5, 1.3); box(l, c.deep, 0, -.2, 0, 1.2, .12, 1); lit.push(box(l, c.glow, 0, -.32, 0, .9, .2, .8, true)); }
      return on => lit.forEach(m => { m.visible = on > .02; m.scale.y = .2 * Math.max(.05, on); });
    },
  },
  kitchen: {
    doc: 'a kitchen: tiles, cupboards, a stove with a pan, a window, a fridge', moves: 'the fridge opens and shines', lamps: [{ at: [3.7, 3.6, -1.6], power: .9 }],
    front: t => counter(t, t.n('#e9e3d8'), t.c.line, t.n('#7f9a9b'), t.c.line, 2.3),
    build(t) {
      const { group, box, cyl, scene, c, n } = t, z = -3.3, tile = n('#dfe9e6');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 20; i++) box(scene, (i * 7 + r * 3) % 11 === 0 ? n('#8fb7b3') : tile, -7.8 + i * .78, 1.5 + r * .78, z - .05, .74, .74, .08);
      const wood = n('#5f8583'), up = group(scene, -3.1, 6.2, z + .35); box(up, wood, 0, 0, 0, 4.2, 2.5, 1.1); for (const x of [-1.04, 1.04]) { box(up, mix(wood, '#ffffff', .12), x, 0, .58, 1.92, 2.3, .1); box(up, n('#d9b25a'), x * .32, -.75, .68, .1, .42, .1); }
      const w = group(scene, .35, 5.6, z); box(w, n('#f5efe2'), 0, 0, 0, 2.6, 3.3, .24); box(w, n('#a9d3e6'), 0, 0, .1, 2.2, 2.9, .1, true); box(w, n('#f5efe2'), 0, 0, .18, .12, 2.9, .08); box(w, n('#f5efe2'), 0, .3, .18, 2.2, .12, .08);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(w, i % 2 ? n('#e07a5f') : n('#f0957a'), s * (1.28 - i * .22), .1, .3 + (i % 2) * .06, .22, 3.3, .1); box(w, c.line, 0, 1.85, .34, 3.3, .1, .1);
      const s = group(scene, -3.1, 1.5, z + .5); box(s, n('#d7dbdf'), 0, 0, 0, 3, .24, 1.4); for (const x of [-.75, .75]) cyl(s, n('#2d2f36'), x, .16, .1, .5, .1); cyl(s, n('#c5503f'), -.75, .5, .1, .56, .62); box(s, n('#2d2f36'), -.75, .95, .1, .22, .16, .22); cyl(s, n('#3a3d45'), .75, .3, .1, .62, .22); box(s, n('#5a3a2a'), 1.75, .34, .3, 1.1, .12, .16);
      const hood = group(scene, -3.1, 4.55, z + .5); box(hood, n('#cfd4d9'), 0, 0, 0, 2.7, .34, 1.5);
      box(scene, n('#a6784e'), .35, 3.62, z + .4, 2.9, .14, .7); ['#e3a93c', '#c5503f', '#7d9f5a', '#e8dcc0'].forEach((q, i) => { cyl(scene, n(q), -.65 + i * .66, 4, z + .4, .25, .6); cyl(scene, n('#a6784e'), -.65 + i * .66, 4.36, z + .4, .27, .12); });
      const steam = Array.from({ length: 4 }, (_, i) => box(scene, n('#ffffff', .1), -3.85, 3, z + .6, .2, .2, .2)); steam.forEach(m => { m.castShadow = false; });
      const f = group(scene, 3.75, 0, z + .3), pale = n('#e36f5a'); box(f, mix(pale, '#000000', .18), 0, 3.3, -.45, 3.1, 7.4, .9); const inside = group(f, 0, 3.3, .06); box(inside, c.glow, 0, 0, 0, 2.7, 7, .08, true);
      for (const y of [-1.9, -.2, 1.5]) box(inside, n('#cfe3ea'), 0, y, .3, 2.7, .1, .6); [['#7dab5a', -.8, -1.5, .5], ['#e3a93c', .1, -1.55, .4], ['#d9574a', .8, -1.4, .6], ['#ffffff', -.7, .35, .9], ['#f0c24a', .3, .1, .5], ['#8a5a3c', .85, .15, .6], ['#e58fa3', -.5, 1.85, .5], ['#5a9367', .5, 1.95, .7]].forEach(([q, x, y, h]) => box(inside, n(q), x, y, .32, .5, h, .4));
      const leaf = group(f, 1.55, 3.3, .2); box(leaf, pale, -1.55, 0, .1, 3.1, 7.4, .3); box(leaf, mix(pale, '#000000', .25), -1.55, 1.55, .27, 3.1, .06, .04); for (const y of [.75, 2.5]) box(leaf, n('#e6e9ec'), -2.85, y, .4, .14, y > 1 ? 1 : 1.6, .16); [['#e3a93c', -1.9, 2.6], ['#3f7fb5', -1.2, 2.3], ['#f5efe2', -1.5, .5]].forEach(([q, x, y], i) => { box(leaf, n(q), x, y, .28, i === 2 ? 1 : .4, i === 2 ? 1.2 : .4, .03); });
      const clock = group(scene, 1.0, 8.1, z), hand = group(clock, 0, 0, .3), slow = group(clock, 0, 0, .26); cyl(clock, c.line, 0, 0, 0, .62, .2).rotation.x = Math.PI / 2; cyl(clock, n('#fbf6ea'), 0, 0, .08, .52, .2).rotation.x = Math.PI / 2; box(hand, c.accent, 0, .2, 0, .05, .44, .03); box(slow, c.line, 0, .14, 0, .08, .32, .03);
      return (on, g) => { leaf.rotation.y = 1.5 * on; inside.visible = on > .01; hand.rotation.z = -Math.floor(g) / 60 * TAU; slow.rotation.z = -1.9; steam.forEach((m, i) => { const k = mod(g * .35 + i / 4, 1); m.position.set(-3.85 + Math.sin(g + i * 2) * .1, 2.75 + k * 1.3, z + .6); m.scale.setScalar(.12 + .16 * Math.sin(k * Math.PI)); m.visible = k < .92; }); };
    },
  },
  mall: {
    doc: 'a shopping mall: two floors of shops, an escalator, people with bags', moves: 'the big sign over the hall lights up and the banners come down', wall: -15, span: 13, far: 20, lamps: [{ at: [0, 8.2, -5], power: 1.1, reach: 14 }],
    front: t => { const { box, scene, c, n } = t; counter(t, n('#f1ece2'), n('#cfc6b6'), n('#dcd3c4')); for (let i = -4; i <= 4; i++) { box(scene, n('#c3b8a5'), i * 1.9, -3, 2.12, 1.7, 3.6, .06); box(scene, n('#e6dfd2'), i * 1.9, -3, 2.15, 1.5, 3.4, .06); } box(scene, c.glow, 0, -.68, 2.16, 16, .1, .06, true); },
    build(t) {
      const { group, box, cyl, ball, clear, sign, scene, c, n } = t, wall = n('#efe6d8'), stone = n('#ded5c6');
      box(scene, n('#e8dfd0'), 0, GROUND - .1, -8, 26, .2, 14); for (let i = 0; i < 8; i++) box(scene, n('#d3c8b6'), -8.4 + i * 2.4, GROUND + .01, -7.5, .06, .03, 9); for (let i = 0; i < 3; i++) box(scene, n('#d3c8b6'), 0, GROUND + .01, -4.5 - i * 2.2, 26, .03, .06);
      box(scene, wall, 0, 3, -12.6, 28, 9, .4); box(scene, n('#e7ddcd', .1), 0, 9.6, -13.6, 28, 6, .4);
      // the shops of the ground floor
      [[-5.6, '#3f7fb5'], [.3, '#e3a93c'], [6.2, '#5a9367']].forEach(([x, col], i) => {
        const s = group(scene, x, GROUND, -11.6); box(s, n(col), 0, 5.1, .4, 5.4, 1.1, .7); box(s, mix(n(col), '#000000', .25), -2.6, 2.4, .3, .3, 5, .6); box(s, mix(n(col), '#000000', .25), 2.6, 2.4, .3, .3, 5, .6);
        box(s, mix(c.glow, n('#fff2d8'), .5), 0, 2.4, -.3, 5, 4.6, .1, true); box(s, n('#c9b796'), 0, .35, .1, 5, .7, .7);
        for (let k = 0; k < 3; k++) { const m = group(s, -1.6 + k * 1.6, .7, .1), q = n(CLOTH[(i * 3 + k * 2) % 8]); if (i === 1) { for (let r = 0; r < 3; r++) { box(m, n('#b98f5d'), 0, .2 + r * 1.15, 0, 1.4, .1, .6); for (let a = 0; a < 3; a++) box(m, n(CLOTH[(r * 3 + a + k) % 8]), -.42 + a * .42, .5 + r * 1.15, 0, .3, .5 - .1 * (a % 2), .36); } } else { box(m, q, 0, 1.55, 0, .95, 1.3, .5); box(m, mix(q, '#000000', .3), 0, .5, 0, .7, .95, .42); box(m, n('#f3e9dc'), 0, 2.6, 0, .5, .6, .46); for (const a of [-1, 1]) box(m, n('#f3e9dc'), a * .62, 1.5, 0, .2, 1.2, .24); } }
        for (let k = 0; k < 4; k++) box(s, n('#ffffff'), -1.3 + k * .86, 5.1, .78, .55 - .12 * (k % 2), .34, .06);
      });
      // the upper floor
      box(scene, stone, 0, 5.45, -9.3, 28, .6, 6.2); box(scene, n('#c9bda9'), 0, 5.1, -6.2, 28, .16, .2); box(scene, c.glow, 0, 5.45, -6.17, 28, .12, .04, true);
      clear(scene, '#bfe0ea', 0, 6.45, -6.3, 28, 1.3, .06, .3); box(scene, n('#a9825a'), 0, 7.16, -6.3, 28, .14, .26); for (let i = 0; i < 9; i++) box(scene, n('#b9bfc4'), -11 + i * 2.75, 6.45, -6.3, .08, 1.4, .1);
      for (let i = 0; i < 4; i++) { const s = group(scene, -7.6 + i * 5, 5.75, -11.8), col = n(['#c8615a', '#6e8fb0', '#8f78b0', '#4f9a8c'][i], .16); box(s, col, 0, 3.5, .2, 4.4, .7, .5); box(s, mix(c.glow, n('#fff2d8'), .5), 0, 1.6, 0, 4.2, 3, .1, true); box(s, mix(col, '#000000', .2), -.9, 1.5, .2, .2, 3, .3); for (let k = 0; k < 3; k++) box(s, n(CLOTH[(i + k * 3) % 8], .15), .1 + k * .75, 1, .2, .5, 1.5 - .3 * (k % 2), .4); }
      for (let i = 0; i < 3; i++) box(scene, n('#e0d6c6', .1), -8 + i * 8, 6, -9, .8, 14, .8);
      // the escalator: the steps run, two people ride up
      const e = group(scene, 2.2, GROUND, -5.7), L = 7.6, a = .72, dx = Math.cos(a), dy = Math.sin(a), at = d => [d * dx, d * dy];
      for (const z of [-.95, .95]) { const s = group(e, ...at(L * .5), z); s.rotation.z = a; box(s, n('#8b949c'), 0, -.1, 0, L + .4, .55, .12); clear(s, '#bfe0ea', 0, .7, 0, L, 1.1, .05, .32); box(s, n('#33363f'), 0, 1.32, 0, L + .3, .16, .24); }
      const steps = Array.from({ length: 15 }, () => { const g = group(e); box(g, n('#6f7880'), 0, 0, 0, .52, .42, 1.7); box(g, n('#e3c23c'), .24, .22, 0, .05, .03, 1.7); return g; }), riders = [41, 47].map(i => { const p = person(t, e, i); p.scale.setScalar(.82); p.rotation.y = 1.2; return p; });
      // what hangs from the roof
      const big = group(scene, 0, 9.9, -5.8), text = sign(big, 'SALE', 0, 0, .16, 5, 1.8); box(big, c.line, 0, 0, 0, 5.3, 2.05, .2); for (const s of [-1, 1]) box(big, c.line, s * 2.2, 9, 0, .05, 16, .05);
      const banners = [-5.2, 5.2].map((x, i) => { const b = group(scene, x, 10.9, -6.4); box(b, i ? c.accent : c.ok, 0, -1.3, 0, 1.5, 2.6, .06); cyl(b, c.pale, 0, -1.1, .05, .5, .05).rotation.x = Math.PI / 2; box(b, c.pale, 0, -2.1, .05, .9, .16, .04); return b; });
      for (const [x, s] of [[-6.6, 1], [7.4, 1.2]]) { const p = group(scene, x, GROUND, -4.4); box(p, n('#b9ae9c'), 0, .5, 0, 1.5 * s, 1, 1.4); for (let k = 0; k < 7; k++) { const l = group(p, 0, 1, 0); l.rotation.set((k % 3 - 1) * .4, k * .9, .2 + (k % 4) * .16); box(l, n(k % 2 ? '#4f8a4a' : '#6fa858'), 0, 1.1 * s, 0, .3, 2.2 * s, .1); } }
      const near = crowd(t, { z: -4.6, n: 3, speed: 1.35, seed: 3, size: .95 }), far = crowd(t, { z: -9, n: 4, speed: 1, seed: 8, size: .9, away: .06, half: 11 }), above = crowd(t, { z: -7.6, n: 4, speed: .9, seed: 5, size: .8, away: .12, half: 12, y: 5.75 });
      return (on, g) => {
        near(g); far(g); above(g); text.lit(on); big.rotation.x = .02 * Math.sin(g * .8);
        steps.forEach((s, i) => { const d = mod(i / 15 * L + g * .75, L), [x, y] = at(d); s.position.set(x, y - .1, 0); }); riders.forEach((p, i) => { const d = mod(g * .75 + 2.2 + i * 3.4, L), [x, y] = at(d); p.position.set(x, y + .12, i ? .15 : -.15); });
        banners.forEach((b, i) => { b.scale.y = Math.max(.03, clamp(on * 1.3 - i * .3)); b.rotation.z = .02 * Math.sin(g * 1.1 + i); });
      };
    },
  },
  street: {
    doc: 'a busy street: houses with shops, cars and a bus, people, a traffic light', moves: 'the traffic light turns green and the windows light up', wall: -26, span: 14, far: 21, lamps: [{ at: [5.2, 5.6, -4.2], power: .9, reach: 14 }, { at: [-4.6, 4, -4.4], power: .5 }],
    front: t => { const { box, scene, c, n } = t; box(scene, n('#d8d2c6'), 0, -.18, .3, 16, .36, 4.3); box(scene, n('#b3aa9b'), 0, -.44, .3, 16, .18, 4.1); box(scene, n('#a9584a'), 0, -4.6, .1, 16, 8.3, 4); for (let r = 0; r < 9; r++) for (let i = 0; i < 10; i++) if (rnd(i, r) > .35) box(scene, n(['#b9664f', '#9c4b3f', '#c27a5c'][Math.floor(rnd(r, i) * 3)]), -7 + i * 1.55 + (r % 2) * .77, -.85 - r * .56, 2.1, 1.42, .46, .08); box(scene, n('#f3ead6'), 2.5, -2.4, 2.2, 1.7, 2.3, .04); box(scene, c.accent, 2.5, -2, 2.23, 1.3, .9, .03); for (const y of [-2.8, -3.1]) box(scene, c.line, 2.5, y, 2.23, 1.2, .1, .03); },
    build(t) {
      const { group, box, cyl, ball, sign, scene, c, n } = t, lit = [];
      box(scene, n('#74777f'), 0, GROUND - .12, -8, 40, .2, 9); box(scene, n('#c9c2b4'), 0, GROUND, -13.4, 40, .3, 2.6); box(scene, n('#c9c2b4'), 0, GROUND + .02, -3.7, 40, .24, 1.9); for (let i = 0; i < 9; i++) box(scene, n('#f2ecdc'), -12 + i * 3, GROUND, -8.4, 1.5, .03, .16); for (let i = 0; i < 6; i++) box(scene, n('#f2ecdc'), -3.6, GROUND, -5.4 - i * 1.15, 2.6, .03, .6);
      // the houses: every one has its own window, roof and shop
      [[-10.2, 5.6, 9.6, '#d98a6a'], [-4.3, 5.8, 11.4, '#e8cf9a'], [1.6, 5.6, 9.2, '#8fb0b5'], [7.2, 5.2, 11, '#c9a0a8'], [12.6, 5.2, 9, '#b7bd8f']].forEach(([x, w, h, q], i) => {
        const b = group(scene, x, GROUND, -16), col = n(q, .1), trim = mix(col, '#ffffff', .35), low = mix(col, '#000000', .16); box(b, col, 0, h / 2, 0, w, h, 3); box(b, trim, 0, h + .12, .1, w + .3, .34, 3.3); box(b, low, 0, h + .5, 0, w - .6, .5, 2.6);
        if (i % 2) for (const s of [-1.4, 1.2]) { box(b, low, s, h + 1, .6, .6, 1, .6); box(b, trim, s, h + 1.55, .6, .8, .14, .8); }
        for (let r = 0; r < Math.floor((h - 4.4) / 2.1); r++) for (let k = 0; k < 3; k++) { const wx = (k - 1) * (w / 3.1), wy = 5.3 + r * 2.1; box(b, trim, wx, wy, 1.5, 1.2, 1.6, .14); box(b, n('#6d8ea3', .1), wx, wy, 1.56, .92, 1.32, .08); const l = box(b, c.glow, wx, wy, 1.6, .92, 1.32, .06, true); if (rnd(r * 3 + k, i) > .3) lit.push([l, rnd(k + r, i + 4)]); else l.visible = false; box(b, trim, wx, wy, 1.65, .08, 1.32, .05); if (i % 3 === 1) { box(b, low, wx, wy - .95, 1.8, 1.4, .12, .6); box(b, n('#5a9367', .1), wx, wy - .72, 1.95, 1.2, .3, .3); } }
        box(b, low, 0, 1.8, 1.5, w - .4, 3.5, .2); box(b, mix(c.glow, n('#fff2d8'), .4), .5, 1.8, 1.62, w - 2, 2.5, .06, true); box(b, n('#4a3a34'), -w / 2 + .85, 1.6, 1.64, 1.05, 3.1, .1);
        const aw = n(['#d9574a', '#3f7fb5', '#5a9367', '#e3a93c', '#7d5ba6'][i]); for (let k = 0; k < 6; k++) { const s = box(b, k % 2 ? n('#f7f0e2') : aw, -w / 2 + .9 + k * (w - 1.2) / 5.6, 3.55, 2.15, (w - 1.2) / 5.6, .14, 1.5); s.rotation.x = .42; } box(b, aw, 0, 4.25, 1.66, w - .8, .6, .16); for (let k = 0; k < 3; k++) box(b, n('#f7f0e2'), -.9 + k * .85, 4.25, 1.77, .6 - .14 * (k % 2), .24, .04);
        for (let k = 0; k < 3; k++) box(b, n(CLOTH[(i * 2 + k) % 8]), -.4 + k * 1.05, 1.2, 1.7, .6, 1 + .3 * (k % 2), .1);
      });
      for (let i = 0; i < 6; i++) box(scene, n('#b9c4cc', .62), -13 + i * 5.2, 4 + rnd(i, 2) * 3, -24, 4.2, 14 + rnd(i, 3) * 5, 2);
      const sky = clouds(t, -24, 14.5), sway = [[-8.4, -12.6, 6.2], [4.5, -12.6, 5.6], [10.4, -12.6, 6.4]].map(([x, z, h], i) => tree(t, scene, x, z, h, i));
      // the kerb: a lamp, the traffic light, a bin, a hydrant
      const lamp = group(scene, 5.2, GROUND, -4.2); cyl(lamp, n('#3d4650'), 0, 3.4, 0, .1, 6.8); box(lamp, n('#3d4650'), 0, .3, 0, .5, .6, .5); box(lamp, n('#3d4650'), -.5, 6.8, 0, 1.3, .14, .16); box(lamp, n('#3d4650'), -1, 6.7, 0, .8, .24, .5); lit.push([box(lamp, c.glow, -1, 6.53, 0, .64, .12, .4, true), 0]);
      const tl = group(scene, -4.6, GROUND, -4.1); cyl(tl, n('#3d4650'), 0, 2.2, 0, .1, 4.4); box(tl, n('#2d333b'), 0, 5.2, 0, .9, 2.3, .6); const lights = ['#e8463c', '#f0b93a', '#4fc46a'].map((q, i) => { const y = 5.95 - i * .72; box(tl, n('#1d2127'), 0, y, .3, .62, .6, .1); box(tl, n('#2d333b'), 0, y + .34, .42, .66, .08, .3); return cyl(tl, q, 0, y, .37, .24, .06, true); }); lights.forEach(l => { l.rotation.x = Math.PI / 2; });
      const bin = group(scene, 3.4, GROUND, -3.9); box(bin, n('#4f7a5a'), 0, .75, 0, .8, 1.4, .7); box(bin, n('#3c6047'), 0, 1.5, 0, .95, .16, .85); const hyd = group(scene, -6.3, GROUND, -3.9); cyl(hyd, n('#d9483b'), 0, .6, 0, .3, 1.2); ball(hyd, n('#d9483b'), 0, 1.25, 0, .32); box(hyd, n('#e9c04a'), 0, .8, 0, .95, .22, .22);
      const cars = [['#d9574a', 0, 0], ['#e8e0d2', 0, 11], ['#3f7fb5', 0, 22], ['#e3a93c', 4.6, 33]].map(([q, l, o]) => ({ g: car(t, scene, n(q), l), o })), back = [['#7d9f6a', 5], ['#8a8f98', 20], ['#c9805a', 31]].map(([q, o]) => ({ g: car(t, scene, n(q, .05), 0), o })), walkers = crowd(t, { z: -3.9, n: 2, speed: 1.4, seed: 12, size: .98 }), far = crowd(t, { z: -13.2, n: 6, speed: 1.1, seed: 21, size: .95, away: .05, half: 13 });
      return (on, g) => {
        sway.forEach(f => f(g)); sky(g); walkers(g); far(g); lights[0].visible = on < .5; lights[2].visible = on >= .5; lights[1].visible = on > .15 && on < .85;
        for (const [m, d] of lit) m.visible = on > .02 + d * .9;
        cars.forEach(({ g: m, o }) => { const x = mod(o + g * 4.2, 44) - 22; m.position.set(x, GROUND, -7); m.roll(x); }); back.forEach(({ g: m, o }) => { const x = 22 - mod(o + g * 3.4, 44); m.position.set(x, GROUND, -10.2); m.rotation.y = Math.PI; m.roll(-x); });
      };
    },
  },
  forest: {
    doc: 'a forest: big trunks, a path, a tent, mushrooms on a fallen log', moves: 'a bear looks out from behind them', wall: -30, span: 14, far: 20, lamps: [{ at: [4.6, 1, -7.4], power: .55, reach: 9 }],
    front(t) {
      const { group, box, cyl, scene, n } = t, bark = '#7b5539'; const l = group(scene, 0, -1.62, .5); cyl(l, n(bark), 0, 0, 0, 1.62, 17, false, 18).rotation.z = Math.PI / 2;
      for (let i = 0; i < 46; i++) { const a = -.5 + rnd(i, 1) * 2.6, r = 1.62, g = group(l, -7.6 + rnd(i, 2) * 15.2, 0, 0); g.rotation.x = Math.PI / 2 - a; box(g, n(mix(bark, rnd(i, 3) > .5 ? '#4a3122' : '#a47a52', .45)), 0, r, 0, 1 + rnd(i, 4) * 1.6, .1, .16); }
      for (let i = 0; i < 16; i++) { const g = group(l, -7 + rnd(i, 5) * 14, 0, 0); g.rotation.x = .15 + rnd(i, 6) * .8; box(g, n(rnd(i, 7) > .5 ? '#7fa650' : '#95b95e'), 0, 1.63, 0, .7 + rnd(i, 8), .16, .5 + rnd(i, 9) * .4); }
      for (const [x, s, q] of [[-3.7, 1, '#d9483b'], [-3.15, .7, '#d9483b'], [3.6, .85, '#d98f4a'], [.35, .6, '#d9483b']]) { const m = group(scene, x, -.75, 1.75); m.scale.setScalar(s); cyl(m, n('#f3e8d4'), 0, .3, 0, .16, .7); box(m, n(q), 0, .72, 0, .8, .32, .8); box(m, n(q), 0, .92, 0, .5, .2, .5); for (const [a, b] of [[-.2, .1], [.18, -.1], [.05, .28]]) box(m, n('#fff6e6'), a, .91, b + .16, .13, .06, .13); }
      box(scene, n('#5c4634'), 0, -7.2, -.5, 17, 8, 3.4); for (let i = 0; i < 34; i++) { const f = group(scene, -7.4 + i * .45, -3.6 - rnd(i, 10) * .5, 1.6 + rnd(i, 11) * .8); f.rotation.z = (rnd(i, 12) - .5) * 1.1; box(f, n(i % 3 ? '#4f8a4a' : '#7fae55'), 0, .75, 0, .2, 1.7 + rnd(i, 13) * .7, .1); } for (let i = 0; i < 14; i++) box(scene, n(['#6d5340', '#7a6a4e', '#55704a'][i % 3]), -7 + i * 1.08, -5.4 - rnd(i, 14) * 1.8, 1.35, 1.1, .8, .5).rotation.z = rnd(i, 15) - .5;
    },
    build(t) {
      const { group, box, cyl, clear, scene, c, n } = t, sway = [];
      box(scene, n('#8fae62'), 0, GROUND - .3, -11, 40, .5, 19); for (let i = 0; i < 26; i++) box(scene, n(i % 2 ? '#a3bd6c' : '#7a9d58'), -11 + rnd(i, 1) * 22, GROUND, -3 - rnd(i, 2) * 12, 1.4 + rnd(i, 3) * 1.6, .1, .7 + rnd(i, 4)).rotation.y = rnd(i, 5); for (let i = 0; i < 9; i++) box(scene, n('#d2b98a'), -1.2 + Math.sin(i * .7) * 1.3, GROUND + .02, -3 - i * 1.7, 2.7 - i * .13, .1, 1.9).rotation.y = .2 * Math.sin(i);
      // four rows: the farther, the paler
      for (let i = 0; i < 11; i++) sway.push(tree(t, scene, -14 + i * 2.8 + rnd(i, 6), -24 - rnd(i, 7) * 2, 15 + rnd(i, 8) * 5, i, { pine: true, away: .62 }));
      for (let i = 0; i < 8; i++) sway.push(tree(t, scene, -12.5 + i * 3.6 + rnd(i, 9), -17.5 - rnd(i, 10) * 2, 11.5 + rnd(i, 11) * 4, i + 20, { pine: i % 3 > 0, away: .36 }));
      for (const [x, z, h, p] of [[-8.6, -12, 9.6, 1], [-4.4, -13.4, 7.6, 0], [3.4, -13, 7, 1], [8.8, -11.6, 10, 0]]) sway.push(tree(t, scene, x, z, h, x | 0, { pine: !!p, away: .14 }));
      for (const [x, z, w] of [[-5.5, -5.4, 1.5], [6, -6, 1.8]]) { const g = group(scene, x, GROUND, z); box(g, n('#6f4b33'), 0, 14, 0, w, 29, w); for (let i = 0; i < 26; i++) box(g, n(i % 2 ? '#57392a' : '#8d6545'), (rnd(i, 12) - .5) * w * .8, .6 + rnd(i, 13) * 20, w / 2 + .03, .14, 1.2 + rnd(i, 14) * 1.5, .1); for (const s of [-1, 1]) box(g, n('#6f4b33'), s * w * .62, .2, .1, w * .7, .7, w * .7).rotation.z = -s * .5; const b = box(g, n('#6f4b33'), -Math.sign(x) * 1.2, 7.2, 0, 2.4, .4, .4); b.rotation.z = -Math.sign(x) * .5; for (let i = 0; i < 6; i++) box(g, n(i % 2 ? '#86b356' : '#5f9a4c'), -Math.sign(x) * (.6 + rnd(i, 15) * 2.4), 8 + rnd(i, 16) * 1.8, rnd(i, 17) - .5, 1.3, .9, 1.2).rotation.y = i; box(g, n('#8fb35a'), 0, 1.6, w / 2 + .06, w * .7, .5, .12); }
      const tent = group(scene, 4.3, GROUND, -8.4); for (const s of [-1, 1]) { const p = box(tent, n(s < 0 ? '#e08a3c' : '#c96f2e'), s * .95, 1.25, 0, .12, 3.3, 3.6); p.rotation.z = s * .66; } box(tent, n('#4a3226'), 0, .8, 1.5, 1.9, 1.7, .06); box(tent, c.glow, 0, .55, 1.56, 1.1, 1.1, .05, true);
      const fern = (x, z, s) => { const g = group(scene, x, GROUND, z); for (let k = 0; k < 7; k++) { const l = group(g); l.rotation.set(-.5, (k - 3) * .42, (3 - k) * .3); box(l, n(k % 2 ? '#5f9a4c' : '#86b356'), 0, .9 * s, 0, .26 * s, 1.8 * s, .08); } }; fern(-3.4, -4.4, 1.1); fern(7.6, -4, 1.3); fern(1.6, -5.4, .9); fern(-7.4, -4, 1.3);
      const b = bush(t, scene, -.1, GROUND, -5.6, 1.7, 7), fur = n('#7c5236'), bear = group(scene, .1, 0, -3.4), head = group(bear, 0, 0, 0), eyes = [];
      box(bear, fur, 0, -3.6, -.1, 3.9, 4.6, 1.7); box(bear, n('#a97b52'), 0, -3.4, .76, 2.3, 3, .1); box(head, fur, 0, 0, 0, 3, 2.5, 2); box(head, n('#c79a6b'), 0, -.55, 1.12, 1.35, .95, .5); box(head, '#2a201c', 0, -.25, 1.42, .55, .36, .2); box(head, '#5a2f2a', 0, -.78, 1.4, .5, .1, .06);
      for (const s of [-1, 1]) { box(head, fur, s * 1.15, 1.45, 0, .85, .8, .5); box(head, n('#c79a6b'), s * 1.15, 1.42, .28, .45, .42, .06); box(head, '#fff6e6', s * .68, .36, 1.02, .46, .5, .05); eyes.push(box(head, '#20201c', s * .68, .36, 1.07, .22, .34, .05)); box(head, mix(fur, '#000000', .35), s * .68, .78, 1.06, .56, .12, .06).rotation.z = s * -.14; }
      bush(t, scene, 2.9, GROUND, -10.6, 1.2, 3, .1); bush(t, scene, -8.2, GROUND, -8, 1.8, 4, .06); const rays = [-3.2, .4, 3.4].map((x, i) => { const r = clear(scene, '#fff3c4', x, 5, -9 - i, 1.2 + i * .3, 16, .02, .1); r.rotation.z = -.42; return r; }), bird = group(scene); const wings = [-1, 1].map(s => { const w = group(bird); box(w, n('#3b4a52', .2), s * .34, 0, 0, .68, .07, .26); return w; });
      return (on, g) => {
        sway.forEach(f => f(g)); const look = Math.sin(g * 1.5); bear.visible = on > .01; bear.position.y = lerp(-3.2, 6.15, on) + .05 * Math.sin(g * 2); head.rotation.set(.12, .22 * look * on, .05 * Math.sin(g * .9)); eyes.forEach((e, i) => { e.position.x = (i ? .68 : -.68) + .09 * look; e.scale.y = mod(g, 2.7) < .12 ? .04 : .34; }); b.rotation.z = .05 * Math.sin(on * Math.PI) * Math.sin(g * 31) + .008 * Math.sin(g * 1.3);
        rays.forEach((r, i) => { r.material.opacity = .075 + .035 * Math.sin(g * .5 + i * 2); }); const k = mod(g * .055 + .3, 1); bird.position.set(-13 + k * 26, 7.4 + Math.sin(g * .7) * .5, -15); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * .7 * Math.sin(g * 9); });
      };
    },
  },
  fishing: {
    doc: 'fishing from a boat on a lake: hills, reeds, two rods, another boat', moves: 'the fish bites: the float goes under and the fish comes out over their heads', wall: -40, water: [.75, 17.2], span: 14, far: 21,
    front(t) {
      const { group, box, cyl, scene, c, n } = t, rim = '#c98f56', hull = '#d9674a'; box(scene, n(rim), 0, -.14, 1.5, 17, .28, 1.2); box(scene, n('#a87242'), 0, -.36, 1.3, 17, .2, 1.1); box(scene, n('#8a5c36'), 0, -1.3, -.9, 17, .2, 3);
      for (let r = 0; r < 5; r++) { const b = box(scene, n(r === 1 ? '#f3ead6' : mix(hull, '#7a2f22', r * .09)), 0, -.85 - r * .72, 1.75 - r * .16, 17, .7, .3); b.rotation.x = .22; } for (let i = 0; i < 9; i++) box(scene, n('#8a5c36'), -7.2 + i * 1.8, -.36, 1.92, .22, .3, .1);
      for (const x of [-3.9, 3.9]) { cyl(scene, n('#8d969c'), x, .06, 1.5, .2, .22); cyl(scene, n('#8d969c'), x, .26, 1.5, .1, .3); } const rope = group(scene, -2.9, -.9, 2.15); for (let i = 0; i < 7; i++) box(rope, n('#e3cf9c'), -.9 + i * .3, -.5 * Math.sin(i / 6 * Math.PI), 0, .34, .14, .14).rotation.z = -Math.cos(i / 6 * Math.PI) * .7;
      const tire = group(scene, 2.9, -1.75, 2.1); for (let i = 0; i < 12; i++) { const b = group(tire); b.rotation.z = i / 12 * TAU; box(b, n('#33363f'), 0, .68, 0, .42, .3, .36); } box(tire, n('#e3cf9c'), 0, 1.2, 0, .1, 1, .1);
      box(scene, n('#3f86a8'), 0, -8.3, .4, 17, 8.2, 2.6); t.waves = Array.from({ length: 22 }, (_, i) => box(scene, n(['#6fb0c9', '#a9d6e0', '#2f6f92'][i % 3]), 0, -4.5 - rnd(i, 1) * 3.4, 1.74, 1 + rnd(i, 2) * 2, .1, .06));
    },
    build(t) {
      const { group, box, cyl, ball, scene, c, n } = t, water = '#4f97b5', away = z => clamp((-z - 6) / 34) * .55;
      for (let i = 0; i < 9; i++) { const z = -2.6 - i * 3.4; box(scene, n(mix(water, '#bfe3e8', i * .075), away(z)), 0, GROUND - .3, z - 1.7, 60, .3, 3.5); }
      ball(scene, mix(c.glow, '#ffd98a', .5), 4.6, 10.4, -36, 2.3, true); for (let i = 0; i < 7; i++) box(scene, n(['#8fb0a0', '#7ba08c', '#9dbbb0'][i % 3], .52), -24 + i * 8, 0, -35 - i % 2, 12, 9 + rnd(i, 1) * 9, 3).rotation.z = .16 * (i % 2 ? 1 : -1); const sky = clouds(t, -30, 13.5, .5); box(scene, n('#a9b57e', .3), 0, GROUND, -29, 60, .8, 4);
      const sway = Array.from({ length: 15 }, (_, i) => tree(t, scene, -18 + i * 2.6 + rnd(i, 2), -27.5 - rnd(i, 3) * 2, 6 + rnd(i, 4) * 3.4, i, { pine: i % 4 > 0, away: .32 })), hut = group(scene, -6.6, GROUND + .4, -26); box(hut, n('#c8705a', .2), 0, 1.3, 0, 3.2, 2.6, 2.4); for (const s of [-1, 1]) box(hut, n('#5a4a48', .2), s * .95, 3.1, 0, 2.5, .24, 2.9).rotation.z = -s * .62; box(hut, c.glow, .5, 1.4, 1.22, .8, .8, .06, true); box(hut, n('#5a4a48', .2), 1.1, 3.8, -.4, .5, 1.5, .5);
      const pier = group(scene, -8.6, GROUND, -13); for (let i = 0; i < 9; i++) box(pier, n(i % 2 ? '#b98a5c' : '#a67a50', .06), i * .62, .7, 0, .56, .16, 2.2); for (const x of [0, 2.4, 4.8]) for (const z of [-.9, .9]) cyl(pier, n('#7a583a', .06), x, 0, z, .13, 2);
      const glints = Array.from({ length: 34 }, (_, i) => box(scene, i % 3 ? n('#d9f0f0', .1) : mix(c.glow, '#fff3cf', .5), 0, GROUND - .12, -4 - i * .72, .7 + rnd(i, 5) * 1.5, .03, .07, true));
      const reeds = [[-6.2, -4.6], [-7.3, -5.4], [7, -4.8], [8.1, -6], [6.2, -6.4]].flatMap(([x, z], a) => Array.from({ length: 7 }, (_, i) => { const g = group(scene, x + (rnd(i, a) - .5) * 1.5, GROUND - .3, z + (rnd(i, a + 7) - .5)), h = 2.6 + rnd(i, a + 3) * 2.6; box(g, n(i % 2 ? '#7f9f4c' : '#a3b55e'), 0, h / 2, 0, .12, h, .1); if (i % 2) box(g, n('#7a4a2c'), 0, h, 0, .26, .85, .24); return g; }));
      const other = group(scene, 0, GROUND, -17); box(other, n('#e8e0d2', .1), 0, .3, 0, 5, .8, 1.7); box(other, n('#3f7fb5', .1), 0, .75, 0, 5.3, .2, 1.9); const man = person(t, other, 14, { away: .1, sit: true, bag: false }); man.position.set(-.4, -.2, 0); man.rotation.y = .7; const rodB = group(other, .5, 2.2, .4); rodB.rotation.z = -.9; box(rodB, n('#5a4a3a', .1), 0, 1.7, 0, .07, 3.6, .07);
      const duck = group(scene); box(duck, n('#f7f1e2'), 0, .25, 0, .95, .5, .6); box(duck, n('#3f8a5a'), .42, .72, 0, .42, .5, .4); box(duck, n('#e8a33c'), .74, .66, 0, .3, .14, .26); const small = [1, 2].map(i => { const d = group(duck, -1 - i * .85, 0, .2 * i); box(d, n('#f2d15a'), 0, .16, 0, .5, .32, .36); box(d, n('#f2d15a'), .22, .42, 0, .28, .28, .26); return d; });
      // the rods: they stand in the rowlocks and lean out over the water
      const rods = [-1, 1].map(s => { const base = group(scene, s * 3.9, .1, 1.2); base.rotation.z = -s * .1; base.rotation.x = -.5; const parts = []; let g = base; for (let i = 0; i < 6; i++) { box(g, n(i ? '#3c4a5a' : '#c98f56'), 0, .55, 0, .17 - i * .021, 1.1, .17 - i * .021); if (i === 1) { cyl(g, n('#d9a441'), 0, 0, .18, .22, .2).rotation.z = Math.PI / 2; } const q = group(g, 0, 1.1, 0); parts.push(q); g = q; } return { s, parts, tip: g, line: box(scene, n('#f5f5f0'), 0, 0, 0, 1, .03, .03, true), float: (() => { const f = group(scene); box(f, '#e8463c', 0, .22, 0, .3, .3, .3); box(f, '#fff8ea', 0, 0, 0, .3, .24, .3); box(f, '#33363f', 0, .5, 0, .06, .3, .06); return f; })() }; });
      const fish = group(scene), body = group(fish, 0, -.75, 0); body.rotation.z = 1.35; box(body, n('#7fa8b0'), 0, 0, 0, 1.6, .75, .4); box(body, n('#dfe8e2'), .05, -.24, 0, 1.4, .3, .42); box(body, n('#7fa8b0'), .85, 0, 0, .4, .5, .36); const tail = group(body, -.8, 0, 0); box(tail, n('#e08a5a'), -.3, .18, 0, .55, .3, .12).rotation.z = -.5; box(tail, n('#e08a5a'), -.3, -.18, 0, .55, .3, .12).rotation.z = .5; box(body, '#ffffff', .72, .14, .2, .24, .24, .06); box(body, '#1d1d22', .76, .14, .24, .1, .12, .05); box(body, n('#e08a5a'), 0, .45, 0, .6, .25, .1);
      const V = scene.position.clone();
      return (on, g) => {
        sway.forEach(f => f(g)); sky(g); glints.forEach((m, i) => { const z = -4 - i * .72, k = 15 - z; m.position.x = (i % 3 ? (rnd(i, 6) - .5) * k * .7 : (3.4 * k / 51) * 1 + (rnd(i, 7) - .5) * 1.6) + .35 * Math.sin(g * 1.4 + i * 1.9); m.scale.x = (.5 + rnd(i, 5) * 1.3) * (.6 + .4 * Math.sin(g * 2.1 + i * 2.7)); });
        reeds.forEach((r, i) => { r.rotation.z = .05 * Math.sin(g * 1.1 + i * .6) + (rnd(i, 2) - .5) * .16; }); other.position.x = 4.2 + .5 * Math.sin(g * .16); other.position.y = GROUND + .07 * Math.sin(g * 1.3); other.rotation.z = .02 * Math.sin(g * 1.1);
        duck.position.set(mod(-3 + g * .32, 16) - 8, GROUND - .1 + .04 * Math.sin(g * 2.6), -9.5); small.forEach((d, i) => { d.position.y = .04 * Math.sin(g * 3 + i + 1); }); (t.waves || []).forEach((w, i) => { w.position.x = mod(-8 + rnd(i, 3) * 16 + g * (.25 + rnd(i, 4) * .3), 17) - 8.5; w.position.y = -4.5 - rnd(i, 1) * 3.4 + .05 * Math.sin(g * 1.7 + i); });
        for (const r of rods) {
          const bite = r.s > 0 ? on : 0, up = smooth((bite - .45) / .55), bend = .035 + bite * .12 + (bite > .02 ? bite * .012 * Math.sin(g * 17) : 0); r.parts.forEach((q, i) => { q.rotation.z = -r.s * lerp(bend, -.11, up) * (.4 + i * .25); q.rotation.x = -.05 * (1 - up); }); r.parts[0].parent.rotation.x = lerp(-.5, -.12, up); scene.updateMatrixWorld(true); r.tip.getWorldPosition(V);
          const out = up, dip = smooth(bite / .3) * (1 - out), fx = r.s * 4.1, fz = -6, end = [lerp(fx, V.x - .75 + .22 * Math.sin(g * 2.7), out), lerp(GROUND + .1 + .06 * Math.sin(g * 2 + r.s) - dip * .9, V.y - .3, out), lerp(fz, V.z, out)]; r.float.position.set(...end); r.float.visible = out < .5; r.float.rotation.z = .1 * Math.sin(g * 1.7);
          const d = [end[0] - V.x, end[1] - V.y, end[2] - V.z], len = Math.hypot(...d); r.line.position.set((end[0] + V.x) / 2, (end[1] + V.y) / 2, (end[2] + V.z) / 2); r.line.scale.set(.03, .03, len); r.line.lookAt(V.x, V.y, V.z);
          if (r.s > 0) { fish.position.set(...end); fish.visible = out > .02; fish.rotation.z = out * .16 * Math.sin(g * 5.5); tail.rotation.y = .5 * Math.sin(g * 19) * out; }
        }
      };
    },
  },
  metro: {
    doc: 'inside an underground train: windows on the tunnel, seats, passengers with phones', moves: 'the doors open on a bright platform', wall: -7.5, span: 11, lamps: [{ at: [2.7, 4, -4.4], power: 1, reach: 12 }],
    front: t => { const { box, cyl, scene, c, n } = t; counter(t, n('#c9ced4'), n('#8b949c'), n('#3f6f9a')); for (let i = -3; i <= 3; i++) { box(scene, n('#4c80ad'), i * 2.4, -2.6, 2.14, 2.2, 3.4, .12); box(scene, n('#e3a93c'), i * 2.4, -1.5, 2.22, 1.6, .12, .03); box(scene, n('#39648c'), i * 2.4, -3.2, 2.22, 1.6, 1.4, .04); } },
    build(t) {
      const { group, box, cyl, clear, scene, c, n } = t, z = -4.6, wall = n('#e4e2da'), blue = n('#3f7fb5');
      box(scene, wall, 0, 8.55, z, 24, 2.4, .5); box(scene, wall, 0, .6, z, 24, 2.9, .5); for (const x of [-7.4, -4.35, .55, 4.95, 8]) box(scene, wall, x, 4.7, z, x === -4.35 ? .5 : .7, 5.6, .5); box(scene, blue, -3.6, 2.05, z + .28, 9, .3, .06); box(scene, n('#f3f1ea'), 0, 9.9, -2.4, 24, .3, 4.6); box(scene, c.glow, 0, 9.7, -2.6, 18, .1, .7, true);
      const night = n('#171c2a'); box(scene, night, 0, 5, z - 2.4, 24, 9, .1); const lights = Array.from({ length: 7 }, (_, i) => box(scene, i % 3 ? '#ffd98a' : '#9fd0ff', 0, 0, z - 2.1, 1, .2, .05, true)), pipes = [3.4, 4.1].map(y => box(scene, n('#39405a'), 0, y, z - 2.2, 24, .12, .1)), posts = Array.from({ length: 5 }, () => box(scene, n('#2a3148'), 0, 5, z - 2.25, .5, 9, .1));
      for (const [x, w] of [[-5.9, 2.4], [-1.9, 4.2]]) { box(scene, n('#8b949c'), x, 7.25, z + .12, w, .18, .5); box(scene, n('#8b949c'), x, 2.35, z + .12, w, .18, .5); clear(scene, '#a9c8dc', x, 4.8, z + .1, w, 4.8, .04, .14); }
      // the doors
      const open = group(scene, 2.75, 0, z); box(open, c.glow, 0, 4, -1.8, 5, 8.4, .1, true); box(open, n('#d9674a'), 0, 5.7, -1.7, 5, .7, .06); box(open, n('#fff8ea'), 0, 5.7, -1.64, 2.4, .3, .04); const waiting = [61, 66].map((i, k) => { const p = person(t, open, i); p.scale.setScalar(.95); p.position.set(-.9 + k * 1.7, GROUND + .3, -1.1); return p; });
      const doors = [-1, 1].map(s => { const d = group(scene, 2.75 + s * .93, 0, z + .16); box(d, n('#cdd2d8'), 0, .9, 0, 1.84, 3.4, .2); box(d, n('#cdd2d8'), 0, 7.1, 0, 1.84, .9, .2); for (const q of [-1, 1]) box(d, n('#cdd2d8'), q * .77, 4.6, 0, .3, 4.4, .2); clear(d, '#a9c8dc', 0, 4.6, 0, 1.3, 4.3, .05, .2); box(d, n('#e3c23c'), -s * .88, 4, .11, .06, 7, .03); return { d, s }; });
      box(scene, n('#f7f3e8'), 2.75, 8.4, z + .3, 4, .8, .08); box(scene, c.accent, 2.75, 8.35, z + .36, 3.5, .09, .03); for (let i = 0; i < 7; i++) box(scene, i === 4 ? c.accent : c.line, 1.1 + i * .55, 8.35, z + .39, .2, .2, .04); for (let i = 0; i < 3; i++) { const a = group(scene, -6.1 + i * 2.7, 8.4, z + .3); box(a, n(['#f3c9a8', '#bfe0d0', '#d9c8ea'][i]), 0, 0, 0, 2.3, .95, .08); box(a, n(['#d9574a', '#5a9367', '#7d5ba6'][i]), -.6, 0, .06, .6, .6, .04); for (const y of [.18, -.12]) box(a, c.line, .4, y, .06, 1, .11, .03); }
      // the bench with passengers, the rails, the straps
      box(scene, blue, -3.4, 1.25, z + 1, 6.6, .4, 1.6); box(scene, mix(blue, '#ffffff', .12), -3.4, 2, z + .5, 6.6, 1.3, .3); const sit = [[-5.6, 71], [-3.6, 75], [-1.5, 78]].map(([x, i]) => { const p = person(t, scene, i, { sit: true, bag: false }); p.position.set(x, 0, z + 1.1); p.scale.setScalar(.92); p.arms.forEach((a, k) => { a.rotation.x = -.95; a.rotation.z = (k ? -1 : 1) * .2; }); box(p, n('#22242c'), 0, 2.15, 1.05, .4, .06, .62).rotation.x = .5; box(p, c.glow, 0, 2.2, 1.02, .32, .05, .5, true).rotation.x = .5; p.head.rotation.x = .28; return p; });
      for (const x of [-7, .35, 5.2]) cyl(scene, n('#e3c23c'), x, 4.4, z + 1.9, .09, 11.4); box(scene, n('#c9ced4'), 0, 8, -1.9, 20, .13, .13); const straps = Array.from({ length: 8 }, (_, i) => { const s = group(scene, -6.4 + i * 1.75, 8, -1.9); box(s, n('#4a4f5a'), 0, -.42, 0, .1, .85, .06); for (const [x, y, w, h] of [[0, -.88, .5, .09], [0, -1.32, .5, .09], [-.22, -1.1, .09, .5], [.22, -1.1, .09, .5]]) box(s, n('#e8e0d2'), x, y, 0, w, h, .1); return s; });
      return (on, g) => {
        const v = 1 - smooth(on * 2.2), go = 15 * g; open.visible = on > .01; doors.forEach(({ d, s }) => { d.position.x = 2.75 + s * (.93 + 1.7 * smooth((on - .2) / .8)); });
        lights.forEach((l, i) => { l.position.set(mod(i * 3.6 - (v > .02 ? go : 0), 25) - 12.5, 6 - (i % 3) * .35, z - 2.1); l.scale.x = .5 + 1.9 * v; }); posts.forEach((p, i) => { p.position.x = mod(i * 5 - (v > .02 ? go : 0), 25) - 12.5; }); pipes.forEach((p, i) => { p.position.y = 3.4 + i * .7 + .06 * v * Math.sin(g * 5 + i); });
        straps.forEach((s, i) => { s.rotation.z = v * (.09 * Math.sin(g * 2.1 + i * .25) + .03 * Math.sin(g * 5.3 + i)); }); sit.forEach((p, i) => { p.head.rotation.z = .04 * Math.sin(g * .8 + i * 2); p.position.y = .02 * v * Math.sin(g * 7 + i); }); waiting.forEach((p, i) => { p.head.rotation.y = .25 * Math.sin(g * .6 + i); });
      };
    },
  },
  beach: {
    doc: 'a beach bar: palms, umbrellas, waves, a sail', moves: 'a big wave with a surfer rolls in behind them', wall: -40, water: [.6, 24], span: 14, far: 22,
    front(t) {
      const { box, cyl, scene, n } = t; box(scene, n('#c98f56'), 0, -.14, .3, 16, .28, 4.3); for (const z of [-.6, .7, 1.9]) box(scene, n('#a87242'), 0, .005, z, 16, .02, .05); box(scene, n('#8a5c36'), 0, -.4, .3, 16, .24, 4.1); box(scene, n('#7a4f30'), 0, -4.6, -.1, 16, 8.3, 3.9);
      for (let i = 0; i < 28; i++) cyl(scene, n(['#d9b36a', '#c99c52', '#e3c480'][i % 3]), -7.4 + i * .55, -4.6, 1.95, .27, 8); for (const y of [-1.5, -4.2]) box(scene, n('#8a5c36'), 0, y, 2.25, 16, .22, .12);
      for (const [x, q] of [[-3.1, '#e8563f'], [2.6, '#3f9fb5']]) { const b = t.group(scene, x, -2.85, 2.42); b.rotation.z = x < 0 ? .2 : -.16; box(b, n(q), 0, 0, 0, 1.1, 2.2, .12); box(b, n('#fff6e6'), 0, 0, .07, .18, 2.2, .02); box(b, n(q), 0, 1.25, 0, .7, .4, .12); box(b, n(q), 0, -1.25, 0, .7, .4, .12); }
    },
    build(t) {
      const { group, box, cyl, ball, scene, c, n } = t, away = z => clamp((-z - 8) / 34) * .5, sky = clouds(t, -34, 13, .5);
      box(scene, n('#f0d9a4'), 0, GROUND - .2, -5.5, 40, .4, 8); for (let i = 0; i < 18; i++) box(scene, n(i % 2 ? '#e4c98c' : '#f7e6ba'), -9 + rnd(i, 1) * 18, GROUND + .01, -2.6 - rnd(i, 2) * 6, 1 + rnd(i, 3) * 1.6, .06, .5);
      for (let i = 0; i < 9; i++) { const z = -9.4 - i * 3.2; box(scene, n(mix('#58c4c4', '#2f86b8', i / 8), away(z)), 0, GROUND - .28, z - 1.6, 64, .3, 3.3); } ball(scene, mix(c.glow, '#ffd98a', .5), -5, 11, -36, 2.4, true); for (const [x, w, h] of [[-13, 9, 4.6], [-8, 5, 3], [14, 8, 3.6]]) box(scene, n('#7fa892', .5), x, GROUND + h / 2 - .6, -35, w, h, 3);
      const foam = Array.from({ length: 3 }, (_, r) => Array.from({ length: 11 }, (_, i) => box(scene, n('#ffffff', .04), 0, GROUND + .06, 0, 1.6 + rnd(i, r) * 1.6, .1, .34)));
      const palms = [[-5.7, -5.6, 8.2, .16], [6.3, -6.2, 9, -.14]].map(([x, z, h, lean], a) => { let g = group(scene, x, GROUND, z); const root = g; for (let i = 0; i < 8; i++) { box(g, n(i % 2 ? '#a9794c' : '#956840'), 0, h / 16, 0, .62 - i * .035, h / 8 + .06, .6 - i * .035); const q = group(g, 0, h / 8, 0); q.rotation.z = -lean * .5; g = q; } const leaves = [0, 1, 2, 3, 4, 5, 7].map(i => { const l = group(g); l.rotation.y = i / 8 * TAU; let k = l; for (let j = 0; j < 4; j++) { const q = group(k, j ? .92 : 0, 0, 0); q.rotation.z = j ? -.36 : .32; box(q, n(mix('#4f9a56', '#a9c85a', j * .14 + (i % 2) * .1)), .46, 0, 0, 1, .1, .78 - j * .15); k = q; } return l; }); for (const s of [-1, 0, 1]) ball(g, n('#7a4a2c'), s * .32, -.22, .34, .26); return { root, leaves, a }; });
      for (const [x, z, q] of [[-2.6, -7.4, '#e8563f'], [3.4, -8, '#e3a93c']]) { const g = group(scene, x, GROUND, z); g.rotation.z = x < 0 ? .1 : -.08; cyl(g, n('#f5efe2'), 0, 2.4, 0, .07, 4.8); for (let i = 0; i < 8; i++) { const w = group(g, 0, 4.8, 0); w.rotation.y = i / 8 * TAU; const b = box(w, i % 2 ? n('#fff6e6') : n(q), .95, -.32, 0, 2, .1, 1.05); b.rotation.z = -.32; } box(g, n(q), 1.4, .25, .6, 2.6, .16, 1.1); box(g, n(q), 2.6, .75, .6, .16, 1.1, 1.1).rotation.z = -.4; }
      const ball_ = ball(scene, n('#e8563f'), 5, GROUND + .5, -4.4, .5), boat = group(scene, 0, GROUND, -27); box(boat, n('#fff6e6', .12), 0, .35, 0, 3.4, .7, 1.2); box(boat, n('#7a5238', .15), 0, 3.4, 0, .12, 6, .12); for (let i = 0; i < 6; i++) box(boat, n('#e8563f', .15), .2 + (6 - i) * .17, 1.4 + i * .78, 0, (6 - i) * .34, .74, .06); const gulls = [0, 1, 2].map(i => { const g = group(scene); return { g, w: [-1, 1].map(s => { const w = group(g); box(w, n('#ffffff', .1), s * .4, 0, 0, .8, .07, .24); return w; }), i }; });
      const wave = group(scene, 0, 0, -11); for (let i = 0; i < 26; i++) { const x = -12.5 + i; box(wave, n(mix('#58c4c4', '#2f86b8', .3 + .3 * rnd(i, 1))), x, -2.4, 0, 1.02, 5 + .5 * Math.sin(i * .6), 1.6); box(wave, n('#ffffff', .03), x, .2 + .25 * Math.sin(i * .6), .3, 1.04, .5 + rnd(i, 2) * .4, 1.5); } const surfer = person(t, wave, 33, { bag: false }); surfer.scale.setScalar(.72); const board = box(surfer, n('#e3a93c'), 0, -.1, .1, 3.8, .16, 1.1);
      return (on, g) => {
        sky(g); foam.forEach((row, r) => row.forEach((m, i) => { const k = mod(g * .11 + r / 3, 1); m.position.set(-11 + i * 2.2 + Math.sin(i + g * .4) * .3, GROUND + .06, -15 + k * 6.6 + .25 * Math.sin(i * 1.7)); m.scale.z = .34 * Math.sin(k * Math.PI) + .02; }));
        palms.forEach(({ leaves, a }) => leaves.forEach((l, i) => { l.rotation.z = .07 * Math.sin(g * 1.3 + i * .8 + a); })); ball_.rotation.y = g; boat.position.x = mod(4 + g * .35, 40) - 20; boat.rotation.z = .03 * Math.sin(g * 1.2);
        gulls.forEach(({ g: q, w, i }) => { q.position.set(mod(i * 7 + g * 1.1, 34) - 17, 10.4 + i * 1.3 + .4 * Math.sin(g * .8 + i), -22); w.forEach((v, k) => { v.rotation.z = (k ? 1 : -1) * (.25 + .35 * Math.sin(g * 5 + i * 2)); }); });
        wave.visible = on > .01; wave.position.y = lerp(-3.6, 5.1, on); wave.position.z = lerp(-20, -11, on); surfer.position.set(-.3 + 1.1 * Math.sin(g * .9), .45, .9); surfer.rotation.set(0, .5, .12 * Math.sin(g * 1.8)); surfer.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (1.35 + .2 * Math.sin(g * 3)); }); board.rotation.y = 0;
      };
    },
  },
  gym: {
    doc: 'a gym: a mirror, a dumbbell rack, a runner on a treadmill, a punching bag', moves: 'somebody lifts a huge barbell behind them', lamps: [{ at: [0, 10.4, -2.2], power: .8 }], wall: -5.4, span: 11,
    front: t => { counter(t, t.n('#3a3f4a'), t.n('#2a2d35'), t.n('#4a505c'), t.n('#2a2d35'), 2.3); t.box(t.scene, t.c.accent, 0, -.42, 2.4, 16, .1, .05, true); },
    build(t) {
      const { group, box, cyl, clear, scene, c, n } = t, z = -5.2, dark = n('#2f333d'), steel = n('#aeb6bf');
      box(scene, n('#565c68'), 0, 4.4, z, 26, 11.4, .3); for (let i = 0; i < 9; i++) box(scene, n('#4d535f'), -10 + i * 2.5, 4.4, z + .17, .07, 11.4, .04); box(scene, c.accent, 0, 9.1, z + .2, 26, .22, .06); box(scene, n('#3d424d'), 0, GROUND - .1, -3.4, 26, .2, 4);
      const mir = group(scene, .1, 5.4, z + .2); box(mir, dark, 0, 0, 0, 5.8, 5.6, .1); box(mir, n('#9fb6c4'), 0, 0, .06, 5.5, 5.3, .05); for (const [x, w] of [[-1.5, .5], [-.7, .18], [1.6, .8]]) clear(mir, '#ffffff', x, 0, .12, w, 7, .01, .22).rotation.z = -.5;
      const rack = group(scene, -5.4, 0, z + 1); for (const y of [.6, 2.5, 4.4]) { box(rack, dark, 0, y, 0, 3.9, .16, 1.1); for (let i = 0; i < 4; i++) { const r = .22 + (4.8 - y) * .045, x = -1.35 + i * .9, q = n(['#e8563f', '#e3a93c', '#3f9fb5', '#6fa858'][(i + Math.round(y)) % 4]); for (const s of [-1, 1]) cyl(rack, q, x, y + .12 + r, .3 * s, r, .26, false, 8).rotation.x = Math.PI / 2; } } for (const s of [-1, 1]) box(rack, dark, s * 1.9, 2.6, 0, .14, 6.4, 1.1);
      const tread = group(scene, 5.6, GROUND, z + 1.5); box(tread, dark, 0, .5, 0, 3.4, .4, 1.5); box(tread, dark, 1.6, 2.2, 0, .18, 3.6, 1.3); box(tread, c.glow, 1.45, 4, 0, .1, .7, 1, true); const strips = Array.from({ length: 6 }, () => box(tread, n('#5b616d'), 0, .72, 0, .1, .04, 1.3)), run = person(t, tread, 52, { bag: false }); run.position.set(-.1, .72, 0); run.rotation.y = 1.4;
      const bag = group(scene, -2.95, 11, z + 1.5); box(bag, steel, 0, -1, 0, .06, 4, .06); cyl(bag, n('#c2402f'), 0, -4.6, 0, .62, 3.4); for (const y of [-3.5, -5.6]) cyl(bag, n('#f3ead6'), 0, y, 0, .64, .22);
      for (const s of [-1, 1]) { box(scene, c.glow, s * 3.6, 10.1, -3, 4, .14, .5, true); box(scene, dark, s * 3.6, 10.25, -3, 4.3, .2, .7); } for (const [x, q] of [[-5.4, '#e8563f'], [5.4, '#3f9fb5']]) { const p = group(scene, x, 7.4, z + .2); box(p, n(q), 0, 0, 0, 2.4, 2.4, .08); box(p, n('#fff6e6'), 0, .25, .05, 1.5, .24, .04); for (const s of [-1, 1]) box(p, n('#fff6e6'), s * .62, .25, .06, .24, .95, .04); box(p, n('#fff6e6'), 0, -.7, .05, 1.4, .18, .04); }
      const hero = person(t, scene, 9, { bag: false }), bar = group(hero, 0, 0, 0); cyl(bar, steel, 0, 0, 0, .1, 6.4).rotation.z = Math.PI / 2; for (const s of [-1, 1]) [[1.12, .34, '#e8563f'], [.9, .3, '#e3a93c'], [.62, .26, '#3f9fb5']].forEach(([r, w, q], i) => { cyl(bar, n(q), s * (2.1 + i * .36), 0, 0, r, w, false, 18).rotation.z = Math.PI / 2; }); hero.position.set(.1, 0, -3.3);
      return (on, g) => {
        run.walk(g * 2.1); run.position.y = .72 + .12 * Math.abs(Math.sin(g * 2.1 * TAU)); strips.forEach((s, i) => { s.position.x = 1.6 - mod(i * .55 + g * 3.2, 3.3); }); bag.rotation.z = .07 * Math.sin(g * 2.2);
        hero.visible = on > .01; const up = smooth((on - .45) / .55), shake = up * .035 * Math.sin(g * 23); hero.position.y = lerp(-5.2, 1.6, smooth(on / .6)); hero.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * lerp(.5, 2.95, up); }); bar.position.set(0, lerp(2.4, 4.45, up) + shake, .55); bar.rotation.z = shake * .8;
      };
    },
  },
  school: {
    doc: 'a classroom: a blackboard, a map, a skeleton, windows, a clock', moves: 'the skeleton in the corner waves', lamps: [{ at: [0, 8.6, -2], power: .8 }], wall: -4.6, span: 11,
    front: t => { const { box, scene, n } = t; counter(t, n('#d9ae78'), n('#a87a4a'), n('#c79560'), n('#a87a4a'), 2.6); box(scene, n('#3f7fb5'), -3.3, .1, 1.7, 1.2, .2, .9).rotation.y = .3; box(scene, n('#e8563f'), -3.25, .28, 1.68, 1.05, .16, .8).rotation.y = .1; const p = t.cyl(scene, n('#e3a93c'), 3.4, .07, 1.8, .06, 1.1); p.rotation.set(Math.PI / 2, 0, .9); },
    build(t) {
      const { group, box, cyl, ball, clear, scene, c, n } = t, z = -4.4, wood = n('#a87a4a'), bone = n('#f5efe0');
      box(scene, n('#e9e0c9'), 0, 7, z, 26, 8.6, .3); box(scene, n('#8fae9a'), 0, .9, z, 26, 3.8, .34); box(scene, wood, 0, 2.8, z + .2, 26, .18, .12);
      const b = group(scene, -.2, 6, z + .25); box(b, wood, 0, 0, 0, 6.6, 4.4, .16); box(b, n('#2f5a4a'), 0, 0, .06, 6.2, 4, .1); box(b, wood, 0, -2.3, .3, 6.6, .14, .5); for (const [x, q] of [[-1, '#ffffff'], [-.4, '#f0c24a'], [2, '#e58fa3']]) box(b, n(q), x, -2.18, .4, .42, .1, .1);
      const chalk = n('#eef3ea'), dash = (x, y, w, h, r = 0) => { box(b, chalk, x, y, .13, w, h, .02).rotation.z = r; }; [[-2.2, 1.2, .9], [-2.2, .75, 1.3], [-2.2, .3, .7]].forEach(([x, y, w]) => dash(x, y, w, .1)); dash(1.7, .55, 1.7, .07, 1.05); dash(2.55, .55, 1.7, .07, -1.05); dash(2.12, -.2, 1.75, .07); dash(-.4, 1.2, .5, .08); dash(-.4, .95, .5, .08); dash(.25, 1.08, .4, .08, .8); dash(.25, 1.08, .4, .08, -.8); for (const [x, y] of [[-2, -.9], [-1.5, -.7], [-1, -1], [-.5, -.5], [0, -.75], [.5, -.2]]) dash(x, y, .54, .07, .35 * (x % 1 ? 1 : -1));
      const m = group(scene, -5.7, 6.4, z + .25); box(m, n('#9fcfe0'), 0, 0, 0, 3.2, 3, .06); for (let i = 0; i < 12; i++) box(m, n(['#8fbf6a', '#e3c27a', '#7aa85f'][i % 3]), -1.1 + rnd(i, 1) * 2.2, -.9 + rnd(i, 2) * 1.9, .05, .4 + rnd(i, 3) * .6, .3 + rnd(i, 4) * .5, .04); for (const y of [-1.55, 1.55]) box(m, wood, 0, y, .05, 3.5, .16, .16);
      const w = group(scene, 7.2, 6.2, z + .2); box(w, n('#f5efe2'), 0, 0, 0, 3, 4.6, .2); box(w, n('#a9d3e6'), 0, 0, .08, 2.6, 4.2, .08, true); box(w, n('#f5efe2'), 0, 0, .16, .14, 4.2, .08); box(w, n('#f5efe2'), 0, .5, .16, 2.6, .14, .08); const clock = group(scene, -.2, 9.3, z + .3), hand = group(clock, 0, 0, .22); cyl(clock, c.line, 0, 0, 0, .66, .2).rotation.x = Math.PI / 2; cyl(clock, n('#fbf6ea'), 0, 0, .06, .55, .2).rotation.x = Math.PI / 2; box(hand, c.accent, 0, .2, 0, .06, .46, .03); box(clock, c.line, .14, .06, .2, .34, .08, .03);
      box(scene, wood, -5.5, .5, z + 1.2, 3.4, 3.2, 1.1); for (let i = 0; i < 6; i++) box(scene, n(CLOTH[i]), -6.8 + i * .42, 2.75, z + 1.2, .34, 1.2 + (i % 3) * .2, .8); ball(scene, n('#4f97b5'), -4.35, 2.95, z + 1.3, .62); box(scene, n('#8fbf6a'), -4.2, 3.1, z + 1.82, .5, .4, .2); cyl(scene, wood, -4.35, 2.2, z + 1.3, .35, .16);
      const sk = group(scene, 3.95, GROUND + 1.2, z + 1.7), torso = group(sk, 0, 3.1, 0); box(sk, n('#4a4f5a'), 0, .1, 0, 1.5, .16, 1); box(sk, n('#4a4f5a'), 0, 3, -.35, .1, 6, .1); for (const s of [-1, 1]) { box(sk, bone, s * .32, 1.5, 0, .2, 2.4, .2); box(sk, bone, s * .36, .28, .16, .34, .16, .6); } box(torso, bone, 0, -.35, 0, 1.05, .36, .42); box(torso, bone, 0, .9, -.05, .18, 2.4, .2); for (let i = 0; i < 4; i++) box(torso, bone, 0, .75 + i * .36, .06, 1.25 - Math.abs(i - 2) * .12, .17, .5); const head = group(torso, 0, 2.45, 0); box(head, bone, 0, .5, 0, 1.25, 1, 1); const jaw = box(head, bone, 0, -.16, .08, .85, .26, .8); for (const s of [-1, 1]) box(head, '#2b2622', s * .3, .5, .5, .34, .38, .04); box(head, '#2b2622', 0, .18, .5, .14, .18, .04);
      const arms = [-1, 1].map(s => { const a = group(torso, s * .78, 1.95, 0), e = group(a, 0, -1.2, 0); box(a, bone, 0, -.6, 0, .18, 1.2, .18); box(e, bone, 0, -.5, 0, .16, 1, .16); box(e, bone, 0, -1.15, 0, .36, .4, .16); return { a, e }; }), motes = Array.from({ length: 3 }, (_, i) => { const r = clear(scene, '#fff3c4', 5.2 - i * 1.1, 4.8, z + 1.6 + i * .3, .8, 11, .02, .07); r.rotation.z = -.6; return r; });
      return (on, g) => {
        hand.rotation.z = -Math.floor(g) / 60 * TAU; const wv = on * Math.sin(g * 9); arms[0].a.rotation.z = lerp(-.08, -2.5, on); arms[0].e.rotation.z = on * (-.35 + wv * .35 / Math.max(on, .01)); arms[1].a.rotation.z = .08; head.rotation.set(0, lerp(0, -.35, on), .1 * wv * .6); jaw.position.y = -.16 - on * .1 * Math.abs(Math.sin(g * 6)); torso.rotation.z = .03 * wv; motes.forEach((r, i) => { r.material.opacity = .05 + .025 * Math.sin(g * .6 + i); });
      };
    },
  },
};

// ---------------------------------------------------------------- the weather: one mesh of small quads in front of the set
const WEATHER = {
  none: { doc: 'nothing' }, rain: { doc: 'rain', n: 170, w: .025, h: .62, fall: 15, drift: -1.6, color: '#dcebf5', opacity: .55 }, snow: { doc: 'snow', n: 190, w: .1, h: .1, fall: 1.35, drift: .5, sway: .5, color: '#ffffff', opacity: .92 },
  leaves: { doc: 'falling leaves', n: 34, w: .26, h: .18, fall: 1.15, drift: .9, sway: 1.1, color: '#e08a3c', opacity: 1 }, dust: { doc: 'specks of light in the air', n: 70, w: .05, h: .05, fall: -.16, drift: .12, sway: .5, color: '#fff2c4', opacity: .75 },
};
function weather(T3, scene, name) {
  const q = WEATHER[name]; if (!q || !q.n) return null;
  const at = new Float32Array(q.n * 12), index = []; for (let i = 0; i < q.n; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(at, 3)); g.setIndex(index); const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: q.color, transparent: true, opacity: q.opacity, depthWrite: false, side: T3.DoubleSide })); m.frustumCulled = false; scene.add(m);
  return { mesh: m, move(t) {
    for (let i = 0; i < q.n; i++) {
      const z = 3.2 - rnd(i, 1) * 12, k = (15 - z) / 15, W = 6.2 * k, y = mod(rnd(i, 2) * 14 - q.fall * (.75 + rnd(i, 3) * .5) * t, 14) - 1.4, x = mod(rnd(i, 4) * 2 * W + q.drift * t + (q.sway || 0) * Math.sin(t * (.6 + rnd(i, 5)) + i), 2 * W) - W, a = q.sway && name === 'leaves' ? t * (1 + rnd(i, 6) * 2) + i : q.drift / q.fall * (name === 'rain' ? 1 : 0), c = Math.cos(a) * .5, s = Math.sin(a) * .5;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], j) => { at[i * 12 + j * 3] = x + u * q.w * c - v * q.h * s; at[i * 12 + j * 3 + 1] = y + u * q.w * s + v * q.h * c; at[i * 12 + j * 3 + 2] = z; });
    }
    g.attributes.position.needsUpdate = true;
  } };
}
// what stands on the counter between the actors
const PROPS = {
  cup: ({ box, c }, g) => { box(g, c.pale, 0, .05, 0, 1, .1, .8); box(g, c.accent, 0, .42, 0, .62, .66, .6); box(g, c.line, 0, .76, 0, .5, .03, .48); box(g, c.accent, .42, .44, 0, .2, .3, .14); },
  plant: ({ box, group, c }, g) => { box(g, c.wood, 0, .3, 0, .8, .6, .7); box(g, c.line, 0, .62, 0, .9, .14, .8); for (let i = 0; i < 5; i++) { const l = group(g, 0, .7, 0); l.rotation.z = (i - 2) * .38; box(l, c.ok, 0, .5, (i % 2) * .16, .24, 1.05 - Math.abs(i - 2) * .16, .16); } },
  laptop: ({ box, c }, g) => { box(g, c.line, 0, .06, .1, 1.3, .1, .9); box(g, c.line, 0, .5, -.38, 1.3, .85, .1).rotation.x = -.2; box(g, c.accent, 0, .5, -.44, .22, .22, .08).rotation.x = -.2; },
  box: ({ box, c }, g) => { box(g, c.wood, 0, .5, 0, 1.15, 1, .9); box(g, c.accent, 0, .5, .02, .2, 1.02, .9); box(g, c.pale, .33, .3, .46, .34, .24, .03); },
  phone: ({ box, group, c }, g) => { const p = group(g, 0, .55, 0); p.rotation.x = -.25; box(p, c.line, 0, 0, 0, .6, 1.1, .1); box(p, c.glow, 0, 0, .06, .5, .92, .03, true); box(g, c.deep, 0, .08, 0, .7, .16, .5); },
  coffee: ({ box, cyl, c, n }, g) => { cyl(g, c.pale, 0, .5, 0, .34, 1); cyl(g, n('#8a5a3c'), 0, .5, 0, .37, .42); cyl(g, n('#3a3d45'), 0, 1.03, 0, .37, .12); },
  bag: ({ box, group, c, n }, g) => { for (const [x, q, h] of [[-.42, c.accent, 1.25], [.42, n('#3f7fb5'), 1]]) { box(g, q, x, h / 2, 0, .8, h, .5); box(g, c.pale, x, h * .55, .26, .36, .3, .02); for (const s of [-.18, .18]) box(g, c.line, x + s, h + .16, 0, .05, .34, .05); box(g, c.line, x, h + .32, 0, .41, .05, .05); } },
  fish: ({ box, group, cyl, n }, g) => { cyl(g, n('#8d969c'), 0, .45, 0, .62, .9); cyl(g, n('#4f97b5'), 0, .88, 0, .55, .06); const t = group(g, .1, .95, 0); t.rotation.z = .3; box(t, n('#7fa8b0'), 0, .2, 0, .4, .7, .22); box(t, n('#e08a5a'), -.16, .68, 0, .4, .2, .1).rotation.z = .6; box(t, n('#e08a5a'), .16, .68, 0, .4, .2, .1).rotation.z = -.6; },
  thermos: ({ cyl, c, n }, g) => { cyl(g, n('#4f7a5a'), 0, .6, 0, .3, 1.2); cyl(g, n('#d5d8dc'), 0, 1.28, 0, .27, .3); cyl(g, n('#d5d8dc'), .7, .2, .2, .24, .4); },
};

return { SETS, PROPS, WEATHER, GROUND, paletteOf, natural, mix, counter, weather, rnd };
});
