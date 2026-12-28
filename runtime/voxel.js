// Voxel: small worlds built of cubes, described as data and drawn on a 2D canvas (42-voxel.md). An orthographic camera, painter's order on the grid
// (exact for cubes, also while they fall or ride), and light baked once per world: every face gets its own tile with the material's pattern, the
// corner darkening and the cast shadow, and a frame only places the tiles. The file loads in plain Node: only paint() touches a canvas.
//
//   Voxel.build(world, extra?)               -> model (extra: names of materials that only a `paint` brings). world: { materials?: { name: colour | { color, kind, alpha } }, parts: [{ id?, make, at, of, ... }] }
//   Voxel.faces(model)                       -> the visible faces of the finished world [{ x, y, z, dir, mat, part }] (dir: 'x+' 'x-' 'y+' 'y-' 'z+' 'z-')
//   Voxel.camera(yaw, pitch)                 -> { right, up, view, project([x, y, z]) -> [sx, sy] } in cubes, angles in degrees, y up in the world and down on the screen
//   Voxel.extent(model, cam, ids?)           -> { x0, y0, x1, y1 } of the world (or of some parts) in the camera's plane
//   Voxel.presence(model, moves, hide, t)    -> how much of every cube is there at second t (Float32Array, 0..1)
//   Voxel.bake(model, opts)                  -> { width, height, data, tile(...) }: the light, a pure function of the model and the theme colours
//   Voxel.painter(model, opts).paint(ctx, view)   draws a frame
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Voxel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const smooth = p => p * p * (3 - 2 * p);
/** A number 0..1 from three integers and a seed: the only source of chance here. */
function hash(x, y, z, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul((seed | 0) + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 1103515245);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** Smooth noise 0..1 on the plane, `step` cubes between its random points. */
function noise(x, z, step, seed) {
  const u = x / step, v = z / step, i = Math.floor(u), j = Math.floor(v), p = smooth(u - i), q = smooth(v - j);
  return lerp(lerp(hash(i, 0, j, seed), hash(i + 1, 0, j, seed), p), lerp(hash(i, 0, j + 1, seed), hash(i + 1, 0, j + 1, seed), p), q);
}

// ---------------------------------------------------------------- materials: a palette of our own. kind: the pattern drawn on a face
const MATERIALS = {
  grass: { color: '#86b552', kind: 'grass' }, moss: { color: '#5f9450', kind: 'grass' }, earth: { color: '#93684a', kind: 'stone' }, sand: { color: '#ead49c', kind: 'plain' },
  stone: { color: '#a9adb0', kind: 'stone' }, rock: { color: '#7a7f88', kind: 'stone' }, wood: { color: '#8f6242', kind: 'planks' }, plank: { color: '#cf9e63', kind: 'planks' },
  leaves: { color: '#4f9455', kind: 'leaves' }, pine: { color: '#35715a', kind: 'leaves' }, blossom: { color: '#eaa0ae', kind: 'leaves' },
  brick: { color: '#bd5f47', kind: 'brick' }, roof: { color: '#c9573f', kind: 'tiles' }, slate: { color: '#586579', kind: 'tiles' }, plaster: { color: '#f3e8d3', kind: 'plain' },
  snow: { color: '#f4f8fb', kind: 'plain' }, cloud: { color: '#ffffff', kind: 'soft' }, metal: { color: '#93a1b1', kind: 'panel' }, dark: { color: '#3b414d', kind: 'plain' }, road: { color: '#6c7079', kind: 'plain' },
  water: { color: '#3e9ad6', kind: 'water' }, glass: { color: '#cfeaf2', kind: 'glass' }, light: { color: '#ffd76a', kind: 'glow' },
  accent: { color: '$accent', kind: 'plain' }, ink: { color: '$ink', kind: 'plain' }, paper: { color: '$card', kind: 'plain' },   // the theme's own colours
};
const KINDS = ['plain', 'soft', 'grass', 'stone', 'planks', 'leaves', 'brick', 'tiles', 'panel', 'water', 'glass', 'glow'];
const rgb = c => {
  let h = String(c).replace('#', ''); if (h.length === 3) h = [...h].map(q => q + q).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Voxel: "${c}" is not a #rrggbb colour`);
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};

// ---------------------------------------------------------------- the generators: put(x, y, z, material) relative to the part's `at`
const need = (p, k, ok) => { if (!ok(p[k])) throw new Error(`Voxel: part "${p.id}" (${p.make}) needs "${k}"`); return p[k]; };
const triple = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isInteger(n) && n > 0);
const whole = v => Number.isInteger(v) && v > 0;
const MAKE = {
  box(p, put) { const [w, h, d] = need(p, 'size', triple); for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) put(x, y, z, p.of); },
  // walls and a floor; lid: true closes it
  shell(p, put) {
    const [w, h, d] = need(p, 'size', triple);
    for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) if (!x || !z || x === w - 1 || z === d - 1 || (!y && p.floor !== false) || (y === h - 1 && p.lid)) put(x, y, z, p.of);
  },
  pyramid(p, put) { const [w, h, d] = need(p, 'size', triple); for (let y = 0; y < h; y++) for (let z = y; z < d - y; z++) for (let x = y; x < w - y; x++) put(x, y, z, p.of); },
  // round, `at` is the middle of its foot; hollow: true leaves the wall
  column(p, put) {
    const r = need(p, 'r', v => v > 0), h = need(p, 'h', whole), R = Math.ceil(r), inside = (x, z) => x * x + z * z <= r * r + .3;
    for (let y = 0; y < h; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (inside(x, z) && !(p.hollow && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inside(x + a, z + b)))) put(x, y, z, p.of);
  },
  // `at` is the foot of the trunk; shape: 'round' | 'pine'
  tree(p, put, seed) {
    const h = p.h ?? 6, pine = p.shape === 'pine', of = p.of || (pine ? 'pine' : 'leaves'), trunk = p.trunk || 'wood';
    for (let y = 0; y < h - 1; y++) put(0, y, 0, trunk);
    if (pine) { for (let y = 2; y <= h; y++) { const r = y === h ? 0 : Math.min(2, ((h - y) % 2) + Math.floor((h - y) / 3)); for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(z) <= r + (r > 1 ? 1 : 0)) put(x, y, z, of); } return; }
    const r = p.r ?? 2, c = h - 1;
    for (let y = -r + 1; y <= r; y++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const q = x * x + z * z + y * y * 1.25; if (q <= r * r + .6 && !(q > r * r - .8 && hash(x, y, z, seed) < .28)) put(x, c + y, z, of); }
  },
  // a mound from smooth noise, highest in the middle; `of` is the skin, `under` what is inside
  hill(p, put, seed) {
    const [w, h, d] = need(p, 'size', triple);
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const u = (x + .5) / w * 2 - 1, v = (z + .5) / d * 2 - 1, fall = clamp(1 - Math.hypot(u, v)), H = Math.round(h * clamp(smooth(fall) * (.8 + .7 * noise(x, z, 3.5, seed))));
      for (let y = 0; y < H; y++) put(x, y, z, y === H - 1 ? p.of : p.under || p.of);
    }
  },
  // walls, a gable roof over its ends, windows on every side, a door towards +z. size: [w, h, d], h is the height of the walls
  house(p, put) {
    const [w, h, d] = need(p, 'size', triple), wall = p.of || 'plaster', roof = p.roof || 'roof', win = p.windows || 'glass', along = p.ridge === 'z' ? 'z' : 'x';
    const door = Math.floor(w / 2), lit = (k, n) => k > 0 && k < n - 1 && k % 2 === 1;
    for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const ex = !x || x === w - 1, ez = !z || z === d - 1; if (!ex && !ez) continue;
      const mid = h < 4 ? y === 1 : y % 3 === 1 || (h >= 4 && y === 2);
      const w1 = !(ex && ez) && mid && (ez ? lit(x, w) : lit(z, d));
      put(x, y, z, z === d - 1 && x === door && y < 2 ? p.door || 'wood' : w1 ? win : wall);
    }
    const span = along === 'x' ? d : w, len = along === 'x' ? w : d;
    for (let k = 0; k < Math.ceil(span / 2); k++) for (let q = -1; q <= len; q++) for (const s of [k, span - 1 - k]) {
      const y = h + k; along === 'x' ? put(q, y, s, roof) : put(s, y, q, roof);
      if (q === 0 || q === len - 1) for (let i = Math.max(0, k + 1); i <= span - 2 - k; i++) along === 'x' ? put(q, y, i, wall) : put(i, y, q, wall);
    }
  },
  // the ground of a scene: its top layer lies at y = -1, so y = 0 is the first cube above it. Rounded corners, a ragged underside
  island(p, put, seed) {
    const [w, d] = need(p, 'size', v => Array.isArray(v) && v.length === 2 && v.every(whole)), deep = p.depth ?? 4, under = p.under || 'earth', n = p.square ? 40 : 4.5;
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const u = Math.abs((x + .5) / w * 2 - 1), v = Math.abs((z + .5) / d * 2 - 1), rim = (u ** n + v ** n) ** (1 / n);
      if (!p.square && rim > .985 + (noise(x, z, 3, seed) - .5) * .1) continue;
      const D = Math.max(1, Math.round(deep * clamp((1.06 - rim) * 2.6) * (.55 + .75 * noise(x, z, 3, seed + 1))));
      put(x, -1, z, p.of || 'grass');
      for (let y = 1; y <= D; y++) put(x, -1 - y, z, y > 2 && p.deep ? p.deep : under);
    }
  },
  // drawn by hand: layers from the bottom up, each a list of rows (z), each row a string (x); legend: { "#": "brick" }; '.' and ' ' are empty
  layers(p, put) {
    const L = need(p, 'layers', Array.isArray), G = need(p, 'legend', v => v && typeof v === 'object');
    L.forEach((rows, y) => (Array.isArray(rows) ? rows : [rows]).forEach((row, z) => [...row].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      if (!G[ch]) throw new Error(`Voxel: part "${p.id}": the letter "${ch}" is not in the legend`);
      put(x, y, z, G[ch]);
    })));
  },
};

// ---------------------------------------------------------------- the model: a dense grid with a margin of one empty cube
const MAX_SIDE = 120, MAX_CELLS = 40000;
const D3 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], DIRS = ['x+', 'x-', 'y+', 'y-', 'z+', 'z-'];
function build(world, extra = []) {
  if (!world || !Array.isArray(world.parts) || !world.parts.length) throw new Error('Voxel: a world is { "parts": [ ... ] } with at least one part');
  const mats = [null], matId = new Map(), table = { ...MATERIALS };
  for (const [k, v] of Object.entries(world.materials || {})) {
    const m = typeof v === 'string' ? { ...(MATERIALS[k] || { kind: 'plain' }), color: v } : { ...(MATERIALS[k] || { kind: 'plain' }), ...v };
    if (!m.color) throw new Error(`Voxel: the material "${k}" has no colour`);
    if (!KINDS.includes(m.kind)) throw new Error(`Voxel: the material "${k}" has an unknown kind "${m.kind}" (${KINDS.join(', ')})`);
    if (m.color[0] !== '$') rgb(m.color);
    table[k] = m;
  }
  const mat = name => {
    if (name === 'air') return 0;
    if (matId.has(name)) return matId.get(name);
    if (!table[name]) throw new Error(`Voxel: no material "${name}" (${Object.keys(table).join(', ')}, or add it to "materials")`);
    const m = { name, ...table[name] }; m.clear = m.kind === 'glass' || m.kind === 'water' || (m.alpha !== undefined && m.alpha < 1);
    mats.push(m); matId.set(name, mats.length - 1); return mats.length - 1;
  };
  const cells = new Map(), parts = [], byId = new Map();
  world.parts.forEach((q, i) => {
    const p = { ...q, id: q.id || `part${i}` }, make = MAKE[p.make];
    if (!make) throw new Error(`Voxel: part "${p.id}": no generator "${p.make}" (${Object.keys(MAKE).join(', ')})`);
    let k = byId.get(p.id); if (k === undefined) { k = parts.length; parts.push({ id: p.id, cells: null, first: null }); byId.set(p.id, k); }   // the same id twice: one part made of two
    const spots = p.at === undefined ? [[0, 0, 0]] : Array.isArray(p.at[0]) ? p.at : [p.at];
    if (['box', 'shell', 'pyramid', 'column', 'hill'].includes(p.make) && !p.of) throw new Error(`Voxel: part "${p.id}" (${p.make}) needs "of", its material`);
    spots.forEach((o, s) => {
      if (!Array.isArray(o) || o.length !== 3 || !o.every(Number.isInteger)) throw new Error(`Voxel: part "${p.id}": "at" is [x, y, z] in whole cubes, or a list of them`);
      const seed = (p.seed ?? 1) * 31 + s;
      make(p, (x, y, z, of) => {
        const X = x + o[0], Y = y + o[1], Z = z + o[2], name = Array.isArray(of) ? of[Math.floor(hash(X, Y, Z, seed) * of.length)] : of, m = mat(name), key = X + ',' + Y + ',' + Z;
        if (!m) cells.delete(key); else { cells.set(key, [X, Y, Z, m, k]); if (!parts[k].first) parts[k].first = [X, Y, Z]; if (cells.size > MAX_CELLS) throw new Error(`Voxel: more than ${MAX_CELLS} cubes at part "${p.id}": a phone cannot show them, make the world smaller (at most ${MAX_CELLS})`); }
      }, seed);
    });
  });
  extra.forEach(mat);                                                     // materials only a move brings (paint)
  if (!cells.size) throw new Error('Voxel: the world is empty');
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const c of cells.values()) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c[a]); hi[a] = Math.max(hi[a], c[a]); }
  const size = hi.map((h, a) => h - lo[a] + 3);
  if (size.some(s => s > MAX_SIDE + 2)) throw new Error(`Voxel: the world is ${size.map(s => s - 2).join(' x ')} cubes, at most ${MAX_SIDE} a side`);
  const [SX, SY, SZ] = size, N = SX * SY * SZ, grid = new Uint8Array(N), part = new Int16Array(N).fill(-1), org = lo.map(v => v - 1);
  const idx = (x, y, z) => (x - org[0]) + SX * ((z - org[2]) + SZ * (y - org[1]));
  const list = new Int32Array(cells.size), pos = new Int16Array(N * 3); let n = 0;
  for (const [x, y, z, m, k] of cells.values()) { const i = idx(x, y, z); grid[i] = m; part[i] = k; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; list[n++] = i; }
  list.sort();
  parts.forEach((p, k) => { p.cells = list.filter(i => part[i] === k); });
  return { size: size.map(s => s - 2), min: lo, max: hi, org, SX, SY, SZ, N, grid, part, pos, list, mats, parts, byId, count: n, step: [1, -1, SX * SZ, -SX * SZ, SX, -SX],
    at: (x, y, z) => { const a = [x, y, z]; for (let k = 0; k < 3; k++) if (a[k] < lo[k] || a[k] > hi[k]) return null; const m = grid[idx(x, y, z)]; return m ? mats[m].name : null; },
    idx, matOf: name => { const m = matId.get(name); if (m === undefined) throw new Error(`Voxel: the material "${name}" is not in this model`); return m; }, partOf: id => { const k = byId.get(id); if (k === undefined) throw new Error(`Voxel: no part "${id}" (${[...byId.keys()].join(', ')})`); return k; } };
}
const hides = (M, a, b) => b && (!M.mats[b].clear || a === b);          // a face of `a` is not seen behind a neighbour `b`: solid, or the same clear stuff
function faces(M) {
  const out = [];
  for (const i of M.list) for (let d = 0; d < 6; d++) if (!hides(M, M.grid[i], M.grid[i + M.step[d]])) out.push({ x: M.pos[i * 3], y: M.pos[i * 3 + 1], z: M.pos[i * 3 + 2], dir: DIRS[d], mat: M.mats[M.grid[i]].name, part: M.parts[M.part[i]].id });
  return out;
}

// ---------------------------------------------------------------- the camera
function camera(yaw = 45, pitch = 32) {
  const a = yaw * Math.PI / 180, b = clamp(pitch, 8, 85) * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  const right = [ca, 0, -sa], up = [-sb * sa, cb, -sb * ca], view = [cb * sa, sb, cb * ca];
  return { yaw, pitch, right, up, view, project: p => [p[0] * right[0] + p[2] * right[2], -(p[0] * up[0] + p[1] * up[1] + p[2] * up[2])] };
}
function extent(M, cam, ids) {
  const { right: r, up: u } = cam, o = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, hx = (Math.abs(r[0]) + Math.abs(r[2])) / 2, hy = (Math.abs(u[0]) + Math.abs(u[1]) + Math.abs(u[2])) / 2;
  const cells = ids ? ids.flatMap(id => [...M.parts[M.partOf(id)].cells]) : M.list;
  for (const i of cells) {
    const x = M.pos[i * 3] + .5, y = M.pos[i * 3 + 1] + .5, z = M.pos[i * 3 + 2] + .5, sx = x * r[0] + z * r[2], sy = -(x * u[0] + y * u[1] + z * u[2]);
    o.x0 = Math.min(o.x0, sx - hx); o.x1 = Math.max(o.x1, sx + hx); o.y0 = Math.min(o.y0, sy - hy); o.y1 = Math.max(o.y1, sy + hy);
  }
  return o;
}

// ---------------------------------------------------------------- time: which cubes are there
const ORDERS = ['layers', 'sweep', 'outward', 'random', 'flow', 'down'];
/** The place of every cube of a part in its build, 0..1. flow: along the part from its first cube, as water runs in a pipe. */
function ranks(M, k, order) {
  M.rankCache = M.rankCache || new Map(); const key = k + order; if (M.rankCache.has(key)) return M.rankCache.get(key);
  const c = M.parts[k].cells, P = i => [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]], h = i => hash(...P(i), 7);
  let mid = [0, 0]; for (const i of c) { mid[0] += M.pos[i * 3] / c.length; mid[1] += M.pos[i * 3 + 2] / c.length; }
  let val;
  if (order === 'flow') {
    const dist = new Map(), start = M.parts[k].first && M.idx(...M.parts[k].first); let q = [start !== undefined && M.part[start] === k ? start : c[0]]; dist.set(q[0], 0);
    let far = 0; const left = new Set(c);
    left.delete(q[0]);
    while (left.size) {
      while (q.length) { const nx = []; for (const i of q) for (const s of M.step) if (left.has(i + s)) { left.delete(i + s); dist.set(i + s, dist.get(i) + 1); far = Math.max(far, dist.get(i + s)); nx.push(i + s); } q = nx; }
      if (left.size) { const i = left.values().next().value; left.delete(i); dist.set(i, ++far); q = [i]; }        // a second piece of the part starts when the first is done
    }
    val = i => dist.get(i);
  } else val = i => { const [x, y, z] = P(i); return order === 'layers' ? y * 4 + h(i) * 3.6 : order === 'down' ? -y * 4 + h(i) * 3.6 : order === 'sweep' ? x - z + y * .35 + h(i) * 1.5 : order === 'outward' ? Math.hypot(x - mid[0], z - mid[1]) + y * .5 + h(i) : h(i); };
  const v = Float64Array.from(c, val), out = new Float32Array(c.length);
  if (order === 'flow') { const mx = Math.max(1, ...v); v.forEach((q, i) => { out[i] = q / (mx + 1); }); }
  else [...v.keys()].sort((a, b) => v[a] - v[b] || a - b).forEach((i, n) => { out[i] = n / v.length; });
  const ys = [...new Set([...c].map(i => M.pos[i * 3 + 1]))].sort((a, b) => a - b);
  const r = { rank: out, layer: Float32Array.from(c, i => ys.indexOf(M.pos[i * 3 + 1]) / ys.length), layers: ys.length };
  M.rankCache.set(key, r); return r;
}
const listOf = x => x === undefined || x === null ? [] : Array.isArray(x) ? x : [x];
/** prog: how much of each cube is there (0..1). how: per part, the way its cubes come ('drop' | 'pop' | 'rise'). A part with a `build` ahead of it is absent until then. */
function presence(M, moves = [], hide = [], t = 0) {
  const prog = new Float32Array(M.N), how = new Array(M.parts.length).fill('drop'), ev = M.parts.map(() => []);
  for (const m of moves || []) if (m.do === 'build' || m.do === 'clear') {
    const ids = m.part === undefined || m.part === 'all' ? M.parts.map(p => p.id) : listOf(m.part);
    if (m.order && !ORDERS.includes(m.order)) throw new Error(`Voxel: no order "${m.order}" (${ORDERS.join(', ')})`);
    if (m.how && !['drop', 'pop', 'rise'].includes(m.how)) throw new Error(`Voxel: a part comes by "drop", "pop" or "rise", not "${m.how}"`);
    ids.forEach(id => ev[M.partOf(id)].push(m));
  }
  const hidden = new Set(listOf(hide).map(id => M.partOf(id)));
  M.parts.forEach((p, k) => {
    const E = ev[k].sort((a, b) => (a.at || 0) - (b.at || 0)); let v0 = hidden.has(k) ? 0 : 1;
    if (E.length && E[0].do === 'build') v0 = 0;
    for (const i of p.cells) prog[i] = v0;
    E.forEach((m, n) => {
      const at = m.at || 0; if (n && t < at) return;
      how[k] = m.how || 'drop';
      const dur = m.dur ?? 1.5, rise = how[k] === 'rise', R = ranks(M, k, m.order || 'layers'), one = rise ? dur / R.layers : Math.min(how[k] === 'pop' ? .28 : .42, dur * .6), run = dur - one;
      p.cells.forEach((i, c) => {
        const r = rise ? (m.do === 'clear' ? (R.layers - 1) / R.layers - R.layer[c] : R.layer[c]) * dur : (m.do === 'clear' && m.order === undefined ? 1 - R.rank[c] : R.rank[c]) * run, q = clamp((t - at - r) / Math.max(1e-6, one));
        if (t >= at + r) prog[i] = m.do === 'build' ? q : Math.min(prog[i], 1 - q);
      });
    });
  });
  return { prog, how };
}

// ---------------------------------------------------------------- light: a tile per face
const T = 12;                                                             // texels along a cube
const SUN = [.62, 1, .3], FACE = [.9, .68, 1.04, .5, .74, .8];            // how bright a side is: x+ x- y+ y- z+ z-. The sun stands on the x+ side
const ALONG = [[4, 3], [4, 3], [0, 4], [0, 4], [0, 3], [0, 3]];           // the directions of a tile's two axes on each side (u, v)
const ORIGIN = [[1, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 1, 0]];
/**
 * The moods (the names are those of light.js, 44-light.md). `day` is the plain light above and has no entry. sun: what the light does to a colour, on the top
 * and on the x+ side; side: the same on the z+ side; shade: where the sun does not reach; from: where it stands (a low one throws long shadows);
 * lamp: how strongly the cubes of a `glow` material light what is around them; halo: the shine around them.
 */
const LIGHT = {
  evening: { sun: [1.2, .93, .68], side: [.93, .72, .76], shade: [.64, .54, .8], from: [.95, .62, .42], lamp: .75, halo: .55 },
  night: { sun: [.5, .62, .95], side: [.36, .45, .78], shade: [.25, .31, .6], from: [.5, 1, .45], lamp: 1.05, halo: 1 },
  neon: { sun: [1.02, .5, .86], side: [.3, .74, 1.06], shade: [.36, .3, .74], from: [.95, .8, .3], lamp: 1.2, halo: 1 },
  window: { sun: [1.02, .97, .88], side: [.7, .66, .62], shade: [.44, .41, .42], from: [-.4, .8, -.5], lamp: .7, halo: .5 },
  stage: { sun: [1.13, 1.02, .84], side: [.66, .6, .6], shade: [.36, .33, .44], from: [.3, 1, .22], lamp: .9, halo: .7 },
};
const REACH = 7.5;                                                        // how far a lamp shines, in cubes
/** The pattern of a material: brightness at texel (u, v) of a face. */
function pattern(kind, d, u, v, s, x, y, z) {
  const h = (a, b, k) => hash(s + a, b, k, 11), blot = (w, amp) => 1 + (h(Math.floor(u / w), Math.floor(v / w), w) - .5) * amp, side = d !== 2 && d !== 3;
  switch (kind) {
    case 'soft': return 1;
    case 'grass': return blot(6, .06) * (d === 2 && h(u >> 1, v >> 2, 5) > .94 ? 1.09 : 1);
    case 'stone': return blot(6, .09) * (h((u + 2) >> 2, v >> 1, 6) > .93 ? .93 : 1);
    case 'leaves': return blot(6, .13) * ((u + v * 2 + (s % 3)) % 9 < 2 && h(u >> 2, v >> 2, 8) > .5 ? .9 : 1);
    case 'planks': { const b = v >> 2; return (v % 4 === 3 ? .8 : 1) * (1 + (h(b, 3, 3) - .5) * .14) * (h(u >> 2, v, 4) > .82 ? .93 : 1); }
    case 'brick': { const r = v >> 2; return v % 4 === 3 || (u + (r % 2 ? 3 : 0)) % 6 === 5 ? 1.2 : 1 + (hash(Math.floor((u + (r % 2 ? 3 : 0)) / 6) + s, r, 1, 2) - .5) * .2; }
    case 'tiles': { const r = v >> 2; return v % 4 === 3 ? .8 : (u + (r % 2 ? 2 : 0)) % 4 === 3 ? .88 : 1 + (h((u + (r % 2 ? 2 : 0)) >> 2, r, 2) - .5) * .12; }
    case 'panel': return (u === 1 || u === 10) && (v === 1 || v === 10) ? .78 : 1 + (side ? .04 * (1 - v / 6) : 0);
    default: return blot(4, .05);
  }
}
/**
 * opts: { colors: { bg, ink, accent, card }, loose: [ids of the parts that ride: they throw no baked shadow] }
 * opts.light: a mood of LIGHT; opts.glowing: ids of the parts that a `paint` move turns into a lamp ({ part: material }).
 * -> { width, height, data (RGBA), tiles: Int32Array (cell * 6 + side -> the first tile of the face, -1: not seen in the finished world), dark: Int32Array (the cube
 *      whose shadow falls on the face, -1), near: Int32Array (the cube that darkens its corners, -1), plain(mat, side, variant) }
 * A face has three tiles in a row: lit, with dark corners, with the shadow. Water has four such rows, for its ripples. A face that a lamp reaches has all of it
 * twice, without the lamp and with it; by[face] is then the strongest lamp, an index into lamps.
 */
function bake(M, opts = {}) {
  const C = opts.colors || {}, theme = { $accent: C.accent || '#e4572e', $ink: C.ink || '#20242c', $card: C.card || '#ffffff' }, loose = new Set((opts.loose || []).map(id => M.partOf(id)));
  const base = M.mats.map(m => m && rgb(theme[m.color] || m.color)), { grid, pos, step } = M, grp = i => loose.has(M.part[i]) ? M.part[i] : -1;
  const solid = (i, g) => grid[i] && !M.mats[grid[i]].clear && grp(i) === g;
  const mood = LIGHT[opts.light] || null; if (opts.light && opts.light !== 'day' && !mood) throw new Error(`Voxel: no light "${opts.light}" (day, ${Object.keys(LIGHT).join(', ')})`);
  // ---- the lamps: cubes that glow, or will after a paint move
  const lamps = [], glowing = opts.glowing || {}, by = new Int32Array(M.N * 6).fill(-1);
  if (mood) for (const i of M.list) {
    const own = M.mats[grid[i]].kind === 'glow', id = M.parts[M.part[i]].id, m = own ? grid[i] : glowing[id] ? M.matOf(glowing[id]) : 0;
    if (!m || loose.has(M.part[i]) || !step.some(s => !solid(i + s, -1))) continue;
    lamps.push({ i, own, color: base[m], p: [pos[i * 3] + .5, pos[i * 3 + 1] + .5, pos[i * 3 + 2] + .5] });
  }
  /** What the lamps give to a point with the normal N: [r, g, b, the strongest lamp, its share]. */
  function shine(p, N) {
    const o = [0, 0, 0, -1, 0];
    lamps.forEach((l, n) => {
      const v = [0, 1, 2].map(k => l.p[k] - p[k]), far = Math.hypot(...v); if (far > REACH || far < .3) return;
      const facing = (v[0] * N[0] + v[1] * N[1] + v[2] * N[2]) / far; if (facing <= .02) return;
      for (let s = .15; s < far - .5; s += .3) { const x = Math.floor(p[0] + v[0] / far * s), y = Math.floor(p[1] + v[1] / far * s), z = Math.floor(p[2] + v[2] / far * s); if (x < M.min[0] || x > M.max[0] || y < M.min[1] || y > M.max[1] || z < M.min[2] || z > M.max[2]) continue; const j = M.idx(x, y, z); if (j !== l.i && solid(j, -1)) return; }
      const k = (1 - far / REACH) ** 2 * (.35 + .65 * facing) * mood.lamp; for (let c = 0; c < 3; c++) o[c] += l.color[c] / 255 * k; if (k > o[4]) { o[4] = k; o[3] = n; }
    });
    return o;
  }
  const lampOn = new Map();
  const tiles = new Int32Array(M.N * 6).fill(-1), dark = new Int32Array(M.N * 6).fill(-1), near = new Int32Array(M.N * 6).fill(-1), todo = [];
  let n = 0;
  const frames = m => M.mats[m].kind === 'water' ? 4 : 1;
  for (const i of M.list) for (let d = 0; d < 6; d++) {
    if (d === 3) continue;                                                // the camera is always above
    const j = i + step[d], b = grid[j] && grp(j) === grp(i) ? grid[j] : 0; if (hides(M, grid[i], b)) continue;
    tiles[i * 6 + d] = n; todo.push([i, d, n]); n += 3 * frames(grid[i]);
    if (lamps.length && grp(i) < 0 && M.mats[grid[i]].kind !== 'glow') {
      const O = ORIGIN[d], A = D3[ALONG[d][0]], C = D3[ALONG[d][1]], N = D3[d], at = [0, 1, 2, 3].map(q => { const a = q & 1 ? .88 : .12, c = q & 2 ? .88 : .12; return shine([0, 1, 2].map(k => pos[i * 3 + k] + O[k] + A[k] * a + C[k] * c + N[k] * .06), N); });
      const most = at.reduce((a, b) => b[4] > a[4] ? b : a); if (most[4] > .015) { by[i * 6 + d] = most[3]; lampOn.set(i * 6 + d, at); n += 3 * frames(grid[i]); }
    }
  }
  const plainAt = n; n += M.mats.length * 6 * 4 * 1;
  const cols = 136, width = cols * T, height = Math.ceil(n / cols) * T, data = new Uint8ClampedArray(width * height * 4);
  const inGrid = i => i >= 0 && i < M.N, from = mood ? mood.from : SUN, len = Math.hypot(...from), L = from.map(q => q / len);
  // the first cube between a point and the sun
  function blocker(px, py, pz, g) {
    let t = .02, x = px + L[0] * t, y = py + L[1] * t, z = pz + L[2] * t;
    let cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z);
    for (let k = 0; k < 200; k++) {
      if (cx > M.max[0] || cy > M.max[1] || cz > M.max[2]) return -1;
      if (cx >= M.min[0] && cy >= M.min[1] && cz >= M.min[2]) { const i = M.idx(cx, cy, cz); if (solid(i, g)) return i; }
      const tx = (cx + 1 - x) / L[0], ty = (cy + 1 - y) / L[1], tz = (cz + 1 - z) / L[2], m = Math.min(tx, ty, tz);
      x += L[0] * m; y += L[1] * m; z += L[2] * m; if (m === tx) { cx++; x = cx; } else if (m === ty) { cy++; y = cy; } else { cz++; z = cz; }
    }
    return -1;
  }
  function tile(at, m, d, s, x, y, z, frame, ao, sh, rim, lamp) {
    const M0 = M.mats[m], c = base[m], ox = (at % cols) * T, oy = Math.floor(at / cols) * T, tone = M0.kind === 'glass' || M0.kind === 'water' || M0.kind === 'glow' ? 1 : 1 + (hash(x, y, z, 3) - .5) * .07;
    for (let v = 0; v < T; v++) for (let u = 0; u < T; u++) {
      let k = FACE[d] * tone, a = (M0.alpha ?? 1) * 255, white = 0;
      if (M0.kind === 'glass') { const edge = (rim[0] && !u) || (rim[1] && u === T - 1) || (rim[2] && !v) || (rim[3] && v === T - 1), shine = ((u + v + x * 5 + y * 3) % 24 + 24) % 24; a = edge ? 215 : shine < 3 ? 120 : 62; white = edge ? .35 : shine < 3 ? .6 : 0; }
      else if (M0.kind === 'water') {
        const w = d === 2 ? Math.sin((x + u / T) * 1.9 + frame * Math.PI / 2) + Math.sin((z + v / T) * 2.3 + (x + u / T) * .9 - frame * Math.PI / 2) : Math.sin((y - v / T) * 5 + (x + z + u / T) * 1.2 + frame * Math.PI / 2) * .8;
        k *= 1 + Math.round(w) * .045; if (w > 1.55) white = .4; a = M0.alpha === undefined ? 240 : a;
      } else {
        k *= pattern(M0.kind, d, u, v, x * 131 + y * 37 + z * 17, x, y, z);
        if (M0.kind !== 'soft' && (u === T - 1 || v === T - 1)) k *= .955;                       // the joint between two cubes
        if (M0.kind === 'glow') { k = 1.02 + .1 * (1 - Math.hypot(u - 5.5, v - 5.5) / 8); white = .12; }
        if ((rim[0] && !u) || (rim[1] && u === T - 1) || (rim[2] && !v)) white = d === 2 ? .3 : .2;   // light catches an outer edge
      }
      let warm = 1;
      if (ao && M0.kind !== 'glow') { const p = (u + .5) / T, q = (v + .5) / T, o = lerp(lerp(ao[0], ao[1], p), lerp(ao[2], ao[3], p), q); k *= 1 - .15 * o; warm -= .12 * o; }
      const hid = sh && sh[(v >> 1) * 6 + (u >> 1)] && M0.kind !== 'glow';
      if (hid) { if (!mood) k *= d === 2 ? .66 : d === 0 ? .74 : .88; warm = 0; white *= .3; }
      const o = ((oy + v) * width + ox + u) * 4, cool = 1 - warm;
      data[o] = lerp(c[0] * k * (1 - .1 * cool), 255, white); data[o + 1] = lerp(c[1] * k * (1 - .02 * cool), 255, white); data[o + 2] = lerp(c[2] * k * (1 + .12 * cool), 255, white); data[o + 3] = a;
      if (mood && M0.kind !== 'glow') {
        const g = hid || d === 1 || d === 5 ? mood.shade : d === 4 ? mood.side : mood.sun, p = (u + .5) / T, q = (v + .5) / T;
        for (let c1 = 0; c1 < 3; c1++) {
          const l = lamp ? lerp(lerp(lamp[0][c1], lamp[1][c1], p), lerp(lamp[2][c1], lamp[3][c1], p), q) : 0, was = data[o + c1];
          data[o + c1] = was * g[c1] + was / Math.max(.6, FACE[d]) * 1.25 * (1 - Math.exp(-l * 1.3)) + 34 * Math.min(1, l);     // the lamp lights the colour, and a little of everything
        }
      }
    }
  }
  for (const [i, d, at] of todo) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], m = grid[i], g = grp(i), out = i + step[d], [ua, va] = ALONG[d], su = step[ua], sv = step[va];
    const isW = j => inGrid(j) && solid(j, g) ? 1 : 0, same = j => inGrid(j) && grid[j] && grp(j) === g && (M.mats[grid[j]].clear === M.mats[m].clear || !M.mats[grid[j]].clear);
    const e = [isW(out - su), isW(out + su), isW(out - sv), isW(out + sv)];
    const corner = (a, b, c) => a && b ? 2 : a + b + c * (a + b ? .5 : 1);
    const ao = [corner(e[0], e[2], isW(out - su - sv)), corner(e[1], e[2], isW(out + su - sv)), corner(e[0], e[3], isW(out - su + sv)), corner(e[1], e[3], isW(out + su + sv))];
    const rim = [-su, su, -sv, sv].map((q, k) => !same(i + q) && !e[k]);
    let hasAo = ao.some(Boolean), sh = null, first = -1;
    if (hasAo) near[i * 6 + d] = [out - su, out + su, out - sv, out + sv, out - su - sv, out + su - sv, out - su + sv, out + su + sv].find(isW);
    if (d === 2 || d === 0 || d === 4) {
      const O = ORIGIN[d], A = D3[ua], B = D3[va], N = D3[d];
      for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) {
        const p = (u + .5) / 6, q = (v + .5) / 6, b = blocker(x + O[0] + A[0] * p + B[0] * q + N[0] * .01, y + O[1] + A[1] * p + B[1] * q + N[1] * .01, z + O[2] + A[2] * p + B[2] * q + N[2] * .01, g);
        if (b >= 0) { sh = sh || new Uint8Array(36); sh[v * 6 + u] = 1; if (first < 0) first = b; }
      }
    }
    dark[i * 6 + d] = first;
    for (let f = 0; f < frames(m); f++) { tile(at + f * 3, m, d, i, x, y, z, f, null, null, rim); tile(at + f * 3 + 1, m, d, i, x, y, z, f, hasAo ? ao : null, null, rim); tile(at + f * 3 + 2, m, d, i, x, y, z, f, hasAo ? ao : null, sh, rim); }
    const lamp = lampOn.get(i * 6 + d), F = frames(m);
    if (lamp) for (let f = 0; f < F; f++) { const a = at + (F + f) * 3; tile(a, m, d, i, x, y, z, f, null, null, rim, lamp); tile(a + 1, m, d, i, x, y, z, f, hasAo ? ao : null, null, rim, lamp); tile(a + 2, m, d, i, x, y, z, f, hasAo ? ao : null, sh, rim, lamp); }
  }
  const none = [0, 0, 0, 0];
  for (let m = 1; m < M.mats.length; m++) for (let d = 0; d < 6; d++) for (let k = 0; k < 4; k++) tile(plainAt + (m * 6 + d) * 4 + k, m, d, k * 7, k * 3, 0, k, M.mats[m].kind === 'water' ? k : 0, null, null, none);
  return { width, height, data, cols, tiles, dark, near, by, lamps, mood, count: n, plain: (m, d, k) => plainAt + (m * 6 + d) * 4 + (k & 3) };
}

// ---------------------------------------------------------------- the painter (needs a canvas)
const easeFall = p => 1 - p * p;                                          // the height left at p: slow at the top, fast at the ground
function painter(M, opts = {}) {
  const B = bake(M, opts), mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const atlas = mk(B.width, B.height), ac = atlas.getContext('2d'); ac.putImageData(new ImageData(B.data, B.width, B.height), 0, 0);
  let faded = null;
  const fadedAtlas = () => {                                              // the same tiles, stepped back towards the field: what is not named
    if (faded) return faded;
    faded = mk(B.width, B.height); const x = faded.getContext('2d'); x.drawImage(atlas, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .42; x.fillStyle = (opts.colors && opts.colors.bg) || '#dfe8ee'; x.fillRect(0, 0, B.width, B.height); return faded;
  };
  const P = 200, K = 1024, orders = new Map();
  const keyOf = (sx, sz) => (x, y, z) => ((sz > 0 ? z - M.min[2] : M.max[2] - z) + P) * K * K + ((sx > 0 ? x - M.min[0] : M.max[0] - x) + P) * K + (y - M.min[1] + P);
  function orderOf(sx, sz) {
    const id = sx * 2 + sz; if (orders.has(id)) return orders.get(id);
    const key = keyOf(sx, sz), k = Float64Array.from(M.list, i => key(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2])), o = [...k.keys()].sort((a, b) => k[a] - k[b]);
    const r = { cells: Int32Array.from(o, q => M.list[q]), keys: Float64Array.from(o, q => k[q]) }; orders.set(id, r); return r;
  }
  /**
   * view: { x, y (where `centre` falls on the canvas), scale (pixels a cube), centre: [x, y, z], cam, prog, how, paint, t, ride: { partId: [dx, dy, dz] }, focus: { ids, q } }
   * -> the number of faces drawn
   */
  function paint(ctx, view) {
    const { cam, scale: S, prog, how, t = 0, paint: PM } = view, { right: r, up: u, view: V } = cam, m0 = ctx.getTransform(), c0 = cam.project(view.centre), { pos, grid, part, step } = M;
    const ride = new Map(Object.entries(view.ride || {}).map(([id, o]) => [M.partOf(id), o])), sx = V[0] >= 0 ? 1 : -1, sz = V[2] >= 0 ? 1 : -1, key = keyOf(sx, sz);
    const sides = [sx > 0 ? 0 : 1, 2, sz > 0 ? 4 : 5].filter(d => Math.abs(D3[d][0] * V[0] + D3[d][1] * V[1] + D3[d][2] * V[2]) > .004), e = .55 / S, wave = ((Math.floor(t * 5) % 4) + 4) % 4;
    const focus = view.focus && view.focus.q > 0 ? { set: new Set(view.focus.ids.map(id => M.partOf(id))), q: view.focus.q } : null, dimA = focus && fadedAtlas();
    // the screen step of one cube along x, y, z, with the canvas's own transform inside
    const ax = [0, 1, 2].map(a => { const px = r[a] * S, py = -u[a] * S; return [m0.a * px + m0.c * py, m0.b * px + m0.d * py]; });
    const X0 = view.x - c0[0] * S, Y0 = view.y - c0[1] * S, OX = m0.a * X0 + m0.c * Y0 + m0.e, OY = m0.b * X0 + m0.d * Y0 + m0.f;
    const sideAx = sides.map(d => { const [a, b] = ALONG[d], A = D3[a], C = D3[b]; return [0, 1].map(k => A[0] * ax[0][k] + A[1] * ax[1][k] + A[2] * ax[2][k]).concat([0, 1].map(k => C[0] * ax[0][k] + C[1] * ax[1][k] + C[2] * ax[2][k])); });
    const A0 = ctx.globalAlpha; let drawn = 0;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    // one side of a box: its corner in the world, its two lengths, the part of the tile it shows
    function put(at, w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, gap, dimmed) {
      const s = sideAx[w], X = OX + wx * ax[0][0] + wy * ax[1][0] + wz * ax[2][0], Y = OY + wx * ax[0][1] + wy * ax[1][1] + wz * ax[2][1], tx = (at % B.cols) * T, ty = Math.floor(at / B.cols) * T;
      ctx.setTransform(s[0], s[1], s[2], s[3], X, Y);
      const go = (img, a) => { ctx.globalAlpha = A0 * a; ctx.drawImage(img, tx + u0 * T + .03, ty + v0 * T + .03, Math.max(.01, (u1 - u0) * T - .06), Math.max(.01, (v1 - v0) * T - .06), -gap, -gap, la + 2 * gap, lb + 2 * gap); drawn++; };
      if (!dimmed) go(atlas, alpha); else { if (focus.q < 1) go(atlas, alpha); go(dimA, alpha * focus.q); }
    }
    // how far a lamp is on: a cube that glows shines when it is there, a painted one when the paint has reached it
    const lampAt = l => PM && PM[l.i] ? (M.mats[PM[l.i]].kind === 'glow' ? prog[l.i] : 0) : l.own ? smooth(clamp(prog[l.i])) : 0;
    // the tiles of a face now: the shadow comes with the cube that throws it
    function side(i, d, w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, dimmed) {
      if (PM && PM[i]) { put(B.plain(PM[i], d, pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2] + (M.mats[PM[i]].kind === 'water' ? wave : 0)), w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, e, dimmed); return; }
      const m = grid[i], q = i * 6 + d, tl = B.tiles[q], gap = M.mats[m].kind === 'glass' || M.mats[m].alpha < 1 ? 0 : e;   // clear faces must not overlap: the seam would show
      if (tl < 0) { put(B.plain(m, d, (hash(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], 1) * 4) | 0), w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, gap, dimmed); return; }
      const water = M.mats[m].kind === 'water', f = tl + (water ? wave * 3 : 0), n = B.near[q], s = B.dark[q], pn = n < 0 ? 1 : prog[n], ps = s < 0 ? 1 : prog[s], l = B.by[q] < 0 ? 0 : lampAt(B.lamps[B.by[q]]), up = water ? 12 : 3;
      const a = pn >= 1 ? 1 : 0, sh = smooth(clamp((ps - .5) * 2));
      const lay = (f, alpha) => {
        if (ps >= 1 && a) put(f + 2, w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, gap, dimmed);
        else { put(f + a, w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha, gap, dimmed); if (sh > 0) put(f + 2, w, wx, wy, wz, la, lb, u0, v0, u1, v1, alpha * sh, gap, dimmed); }
      };
      if (l < 1) lay(f, alpha); if (l > 0) lay(f + up, alpha * l);
    }
    const there = (j, k) => grid[j] && (ride.has(part[j]) ? part[j] === k : !ride.has(k)) ? prog[j] : 0;            // a neighbour that stands still beside this cube
    const covered = (i, d) => { const j = i + step[d]; return there(j, part[i]) >= 1 && hides(M, grid[i], grid[j]) && !(d !== 2 && M.mats[grid[i]].kind === 'water' && topOf(i) > topOf(j)); };
    const topOf = i => M.mats[grid[i]].kind === 'water' && !(grid[i + step[2]] === grid[i] && there(i + step[2], part[i]) > 0) ? .86 : 1;
    // cubes on the move, cut at the borders of the grid so that the order of the cells still holds
    const loose = [];
    function box(i, x, y, z, w, h, d, alpha, skip) {
      const cut = (q, n) => { const a = Math.floor(q + 1e-6), o = [], end = q + n; for (let c = a; c < end - 1e-6; c++) { const s0 = Math.max(q, c), s1 = Math.min(end, c + 1); o.push([c, s0, s1, (s0 - q) / n, (s1 - q) / n, s0 <= q + 1e-9, s1 >= end - 1e-9]); } return o; };
      for (const a of cut(x, w)) for (const b of cut(y, h)) for (const c of cut(z, d)) loose.push({ key: key(a[0], b[0], c[0]), i, a, b, c, alpha, skip });
    }
    function drawBox(q) {
      const { i, a, b, c, alpha } = q, dimmed = focus && !focus.set.has(part[i]);
      if (q.shade) { put2(q); return; }
      sides.forEach((d, w) => {
        if (q.skip && q.skip[d]) return;
        if (d === 2) { if (b[6]) side(i, d, w, a[1], b[2], c[1], a[2] - a[1], c[2] - c[1], a[3], c[3], a[4], c[4], alpha, dimmed); }
        else if (d < 2) { if (d ? a[5] : a[6]) side(i, d, w, d ? a[1] : a[2], b[2], c[1], c[2] - c[1], b[2] - b[1], c[3], 1 - b[4], c[4], 1 - b[3], alpha, dimmed); }
        else if (d === 4 ? c[6] : c[5]) side(i, d, w, a[1], b[2], d === 4 ? c[2] : c[1], a[2] - a[1], b[2] - b[1], a[3], 1 - b[4], a[4], 1 - b[3], alpha, dimmed);
      });
    }
    function put2(q) { const w = sides.indexOf(2), s = sideAx[w]; ctx.setTransform(s[0], s[1], s[2], s[3], OX + q.x * ax[0][0] + q.y * ax[1][0] + q.z * ax[2][0], OY + q.x * ax[0][1] + q.y * ax[1][1] + q.z * ax[2][1]); ctx.globalAlpha = A0 * q.shade; ctx.fillStyle = '#1c2742'; ctx.fillRect(0, 0, q.w, q.d); }
    for (const i of M.list) {
      const p = prog[i], o = ride.get(part[i]); if (p <= 0 || (p >= 1 && !o)) continue;
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], h = how[part[i]];
      if (o) {
        const s = p, k = (1 - s) / 2, skip = [0, 1, 2, 3, 4, 5].map(d => s >= 1 && covered(i, d)); box(i, x + o[0] + k, y + o[1] + k, z + o[2] + k, s, s * topOf(i), s, 1, skip);
        const under = i + step[3];
        if (!(grid[under] && part[under] === part[i])) for (const [cx, x0, x1] of span(x + o[0])) for (const [cz, z0, z1] of span(z + o[2])) {    // its shadow, straight down on what is below
          if (cx < M.min[0] || cx > M.max[0] || cz < M.min[2] || cz > M.max[2]) continue;
          for (let yy = Math.min(M.max[1], Math.floor(y + o[1] - .01)); yy >= M.min[1]; yy--) { const j = M.idx(cx, yy, cz); if (grid[j] && !ride.has(part[j]) && prog[j] >= 1) { loose.push({ key: key(cx, yy, cz) + .5, i: j, shade: s * clamp(.34 - (y + o[1] - yy) * .014, .12, .34), x: x0, y: yy + topOf(j), z: z0, w: x1 - x0, d: z1 - z0 }); break; } }
        }
      } else if (h === 'rise') box(i, x, y, z, 1, Math.min(p, topOf(i)), 1, 1, [0, 1, 2, 3, 4, 5].map(d => d !== 2 && there(i + step[d], part[i]) >= p && grid[i + step[d]] === grid[i]));
      else if (h === 'pop') { const s = clamp(p * (1.25 - .25 * p)), k = (1 - s) / 2; box(i, x + k, y, z + k, s, s, s, 1, null); }
      else box(i, x, y + easeFall(p) * 5, z, 1, topOf(i), 1, clamp(p * 4), null);
    }
    loose.sort((a, b) => a.key - b.key || a.i - b.i);
    const { cells, keys } = orderOf(sx, sz); let L = 0;
    for (let n = 0; n < cells.length; n++) {
      const i = cells[n]; while (L < loose.length && loose[L].key < keys[n]) drawBox(loose[L++]);
      if (prog[i] < 1 || ride.has(part[i])) continue;
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], dimmed = focus && !focus.set.has(part[i]); let top = 0;
      for (let w = 0; w < sides.length; w++) {
        const d = sides[w]; if (covered(i, d) && !(d === 2 && topOf(i) < 1)) continue;
        if (!top) top = topOf(i);
        const O = ORIGIN[d]; side(i, d, w, x + O[0], y + top, z + O[2], 1, d === 2 ? 1 : top, 0, d === 2 ? 0 : 1 - top, 1, 1, 1, dimmed);
      }
    }
    while (L < loose.length) drawBox(loose[L++]);
    // ---- the shine around the lamps that the camera sees
    if (B.mood) {
      ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = true; ctx.setTransform(m0);
      for (const l of B.lamps) {
        const k = lampAt(l) * (focus && !focus.set.has(part[l.i]) ? 1 - .7 * focus.q : 1); if (k <= 0 || !seen(l.i, V, prog)) continue;
        const [px, py] = cam.project([l.p[0] + V[0] * .5, l.p[1] + V[1] * .5, l.p[2] + V[2] * .5]), R = 3.1 * S; ctx.globalAlpha = A0 * k * .4 * B.mood.halo; ctx.drawImage(halo(l.color), X0 + px * S - R, Y0 + py * S - R, 2 * R, 2 * R);
      }
    }
    ctx.restore(); ctx.setTransform(m0);
    return drawn;
  }
  /** Is there nothing between a cube and the camera? */
  function seen(i, V, prog) {
    const p = [0, 1, 2].map(k => M.pos[i * 3 + k] + .5), end = Math.hypot(...M.size);
    for (let s = .9; s < end; s += .35) { const x = Math.floor(p[0] + V[0] * s), y = Math.floor(p[1] + V[1] * s), z = Math.floor(p[2] + V[2] * s); if (x < M.min[0] || x > M.max[0] || y < M.min[1] || y > M.max[1] || z < M.min[2] || z > M.max[2]) return true; const j = M.idx(x, y, z); if (j !== i && M.grid[j] && !M.mats[M.grid[j]].clear && M.mats[M.grid[j]].kind !== 'glow' && prog[j] > .5) return false; }
    return true;
  }
  const halos = new Map();
  function halo(c) {
    const id = c.join(); if (halos.has(id)) return halos.get(id);
    const h = mk(128, 128), x = h.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, a] of [[0, .9], [.18, .55], [.4, .2], [.7, .05], [1, 0]]) g.addColorStop(at, `rgba(${c.join()},${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    halos.set(id, h); return h;
  }
  const span = q => { const a = Math.floor(q + 1e-6), f = q - a; return f < 1e-6 ? [[a, a, a + 1]] : [[a, q, a + 1], [a + 1, a + 1, q + 1]]; };
  return { paint, bake: B, model: M };
}
/** The cubes a `paint` move has reached at second t: Uint8Array of material numbers, 0 where a cube keeps its own; null when there is no such move. */
function painted(M, moves = [], t = 0) {
  let out = null;
  for (const m of [...(moves || [])].filter(q => q.do === 'paint' && t >= (q.at || 0)).sort((a, b) => (a.at || 0) - (b.at || 0))) {
    out = out || new Uint8Array(M.N); const of = M.matOf(m.of), p = (t - (m.at || 0)) / Math.max(1e-6, m.dur ?? 1.5);
    for (const id of listOf(m.part)) { const k = M.partOf(id), R = ranks(M, k, m.order || 'flow').rank; M.parts[k].cells.forEach((i, c) => { if (R[c] < p) out[i] = of; }); }
  }
  return out;
}
/** The outline of some parts as pairs of world points: the edges between what faces the camera and what does not. shift: { partId: [dx, dy, dz] }. */
function outline(M, cam, ids, prog, shift = {}) {
  const set = new Set(ids.map(id => M.partOf(id))), out = [], has = i => i >= 0 && i < M.N && M.grid[i] && set.has(M.part[i]) && (!prog || prog[i] > .5), facing = D3.map(q => q[0] * cam.view[0] + q[1] * cam.view[1] + q[2] * cam.view[2] > .004);
  // a point just outside an edge that the part covers from behind or from the front: the edge is inside its silhouette
  const reach = Math.hypot(...M.size), within = q => {
    for (let s = -reach; s < reach; s += .35) { const x = Math.floor(q[0] + cam.view[0] * s), y = Math.floor(q[1] + cam.view[1] * s), z = Math.floor(q[2] + cam.view[2] * s); if (x >= M.min[0] && x <= M.max[0] && y >= M.min[1] && y <= M.max[1] && z >= M.min[2] && z <= M.max[2] && has(M.idx(x, y, z))) return true; }
    return false;
  };
  for (const id of ids) for (const i of M.parts[M.partOf(id)].cells) {
    if (!has(i)) continue;
    const o = shift[id] || [0, 0, 0];
    for (let d = 0; d < 6; d++) {
      if (!facing[d] || has(i + M.step[d])) continue;
      const [ua, va] = ALONG[d], O = ORIGIN[d], A = D3[ua], C = D3[va], p = [0, 1, 2].map(k => M.pos[i * 3 + k] + O[k] + o[k]);
      for (const [w, a, b] of [[ua ^ 1, 0, 1], [ua, 2, 3], [va ^ 1, 0, 2], [va, 1, 3]]) {                                  // the four edges: the neighbour beyond, and the corners (0 origin, 1 +v, 2 +u, 3 both)
        if (facing[w] || has(i + M.step[w]) || has(i + M.step[w] + M.step[d])) continue;
        const q = n => [0, 1, 2].map(k => p[k] + (n & 2 ? A[k] : 0) + (n & 1 ? C[k] : 0)), e0 = q(a), e1 = q(b);
        if (!within([0, 1, 2].map(k => (e0[k] + e1[k]) / 2 - o[k] + D3[w][k] * .12))) out.push([e0, e1]);
      }
    }
  }
  return out;
}

return { build, faces, camera, extent, presence, painted, bake, painter, outline, hash, noise, MATERIALS, LIGHT, KINDS, ORDERS, GENERATORS: Object.keys(MAKE), TEXELS: T };
});
