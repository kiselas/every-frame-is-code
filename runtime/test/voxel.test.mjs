// node --test runtime/test/voxel.test.mjs
// The voxel engine without a browser: the model parser, the visible faces of small models, the generators, time, light, and the example's spec.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { blockFiles, lintSpec, loadBlocksMeta } from '../../render/spec-lib.mjs';
import { loadPacks } from '../../render/styles.mjs';
import path from 'node:path';
const recipes = blockFiles();                                              // before anything loads the block itself: the factory names what each file adds
const require = createRequire(import.meta.url), Voxel = require('../voxel.js'), Styles = require('../styles.js'), { rides } = require('../blocks-voxel.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const one = (...parts) => Voxel.build({ parts }), spec = read('examples/voxel/spec.json');

test('layers: letters become cubes, bottom layer first, rows go along z', () => {
  const m = one({ id: 'a', make: 'layers', at: [2, 0, 5], legend: { b: 'brick', g: 'glass' }, layers: [['bb', 'b.'], ['g ']] });
  assert.equal(m.count, 4); assert.deepEqual(m.size, [2, 2, 2]);
  assert.equal(m.at(2, 0, 5), 'brick'); assert.equal(m.at(3, 0, 5), 'brick'); assert.equal(m.at(2, 0, 6), 'brick'); assert.equal(m.at(3, 0, 6), null); assert.equal(m.at(2, 1, 5), 'glass');
  assert.equal(m.at(99, 0, 0), null);
});
test('a later part replaces cubes, air removes them, one id can have several parts and places', () => {
  const m = one({ id: 'a', make: 'box', size: [3, 1, 1], of: 'stone' }, { id: 'b', make: 'box', at: [1, 0, 0], size: [1, 1, 1], of: 'water' }, { id: 'c', make: 'box', at: [2, 0, 0], size: [1, 1, 1], of: 'air' }, { id: 'a', make: 'box', at: [[0, 2, 0], [0, 4, 0]], size: [1, 1, 1], of: 'wood' });
  assert.equal(m.at(1, 0, 0), 'water'); assert.equal(m.at(2, 0, 0), null); assert.equal(m.parts[m.partOf('a')].cells.length, 3); assert.equal(m.parts[m.partOf('c')].cells.length, 0);
});
test('mistakes in a world are named', () => {
  const bad = (w, re) => assert.throws(() => Voxel.build(w), re);
  bad({}, /"parts"/); bad({ parts: [{ make: 'blob' }] }, /no generator "blob"/); bad({ parts: [{ make: 'box', size: [1, 1, 1], of: 'cheese' }] }, /no material "cheese"/);
  bad({ parts: [{ make: 'box', size: [1, 0, 1], of: 'stone' }] }, /needs "size"/); bad({ parts: [{ make: 'box', size: [1, 1, 1] }] }, /needs "of"/);
  bad({ parts: [{ id: 'q', make: 'layers', legend: {}, layers: [['x']] }] }, /the letter "x"/); bad({ parts: [{ make: 'tree', at: [0, .5, 0] }] }, /whole cubes/);
  bad({ parts: [{ make: 'box', size: [100, 100, 100], of: 'stone' }] }, /at most/); bad({ materials: { stone: 'red' }, parts: [{ make: 'tree' }] }, /#rrggbb/);
  assert.throws(() => one({ make: 'tree' }).partOf('nope'), /no part "nope"/);
});
test('materials: the palette can be recoloured and extended', () => {
  const m = Voxel.build({ materials: { stone: '#102030', jam: { color: '#aa1133', kind: 'soft' } }, parts: [{ make: 'box', size: [1, 1, 1], of: 'stone' }, { make: 'box', at: [1, 0, 0], size: [1, 1, 1], of: 'jam' }] });
  assert.equal(m.mats[1].color, '#102030'); assert.equal(m.mats[1].kind, 'stone'); assert.equal(m.mats[2].kind, 'soft');
  assert.throws(() => Voxel.build({ materials: { x: { color: '#fff', kind: 'fur' } }, parts: [{ make: 'tree' }] }), /unknown kind/);
});

test('visible faces: a cube has 6, two in a row 10, a 3 x 3 x 3 box 54', () => {
  const n = (size, of = 'stone') => Voxel.faces(one({ make: 'box', size, of })).length;
  assert.equal(n([1, 1, 1]), 6); assert.equal(n([2, 1, 1]), 10); assert.equal(n([3, 3, 3]), 54);
  const dirs = Voxel.faces(one({ make: 'box', size: [2, 1, 1], of: 'stone' })).map(f => f.dir).sort();
  assert.deepEqual(dirs, ['x+', 'x-', 'y+', 'y+', 'y-', 'y-', 'z+', 'z+', 'z-', 'z-']);
});
test('visible faces: what stands behind glass is seen, glass inside glass is not', () => {
  const f = Voxel.faces(one({ id: 's', make: 'box', size: [1, 1, 1], of: 'stone' }, { id: 'g', make: 'box', at: [1, 0, 0], size: [2, 1, 1], of: 'glass' }));
  assert.equal(f.filter(q => q.mat === 'stone').length, 6);
  assert.equal(f.filter(q => q.mat === 'glass').length, 9, 'ten of the pair, less the one against the stone');
});

test('generators: their shapes', () => {
  const count = p => one({ of: 'stone', ...p }).count;
  assert.equal(count({ make: 'shell', size: [4, 3, 4], floor: false }), 36); assert.equal(count({ make: 'shell', size: [4, 3, 4] }), 40); assert.equal(count({ make: 'shell', size: [4, 3, 4], lid: true }), 44);
  assert.equal(count({ make: 'pyramid', size: [5, 3, 5] }), 25 + 9 + 1); assert.equal(count({ make: 'column', r: 1, h: 2 }), 10);
  assert.ok(count({ make: 'column', r: 3, h: 1, hollow: true }) < count({ make: 'column', r: 3, h: 1 }));
  const hill = one({ make: 'hill', size: [15, 6, 15], of: 'grass', under: 'earth' }); assert.ok(hill.count > 100 && hill.at(7, 0, 7) && !hill.at(0, 0, 0));
  const isle = one({ make: 'island', size: [12, 10] }); assert.equal(isle.max[1], -1, 'the ground ends under y = 0'); assert.equal(isle.at(6, -1, 5), 'grass'); assert.equal(isle.at(0, -1, 0), null, 'a rounded corner');
  const house = one({ make: 'house', size: [7, 4, 5] }); assert.equal(house.at(3, 0, 4), 'wood'); assert.equal(house.at(3, 1, 2), null, 'hollow'); assert.ok([...house.list].some(i => house.mats[house.grid[i]].name === 'glass'));
  for (const shape of ['round', 'pine']) { const t = one({ make: 'tree', shape, h: 6 }); assert.equal(t.at(0, 0, 0), 'wood'); assert.ok(t.count > 20, shape); }
  assert.deepEqual(Voxel.GENERATORS, ['box', 'shell', 'pyramid', 'column', 'tree', 'hill', 'house', 'island', 'layers']);
});
test('the same data gives the same world and the same light; another seed gives another hill', () => {
  const w = s => ({ parts: [{ make: 'hill', size: [14, 6, 14], of: 'grass', seed: s }, { make: 'tree', at: [7, 6, 7], seed: s }] });
  const a = Voxel.build(w(1)), b = Voxel.build(w(1)); assert.deepEqual(a.grid, b.grid); assert.deepEqual(Voxel.bake(a).data, Voxel.bake(b).data);
  assert.notDeepEqual([...a.grid], [...Voxel.build(w(2)).grid]);
});

test('the camera: y is up, 45 degrees shows the corner in the middle', () => {
  const c = Voxel.camera(45, 30), [x, y] = c.project([1, 0, 1]); assert.ok(Math.abs(x) < 1e-9 && y > 0, 'the near corner is lower on the screen'); assert.ok(c.project([0, 1, 0])[1] < 0);
  assert.ok(c.project([1, 0, 0])[0] > 0 && c.project([0, 0, 1])[0] < 0);
  const e = Voxel.extent(one({ make: 'box', size: [2, 1, 2], of: 'stone' }), c); assert.ok(Math.abs(e.x1 - e.x0 - 2 * Math.SQRT2) < 1e-6);
});
test('the outline of a box is the six edges of its silhouette', () => {
  const m = one({ id: 'b', make: 'box', size: [2, 3, 2], of: 'stone' }), len = Voxel.outline(m, Voxel.camera(45, 30), ['b']).reduce((s, [a, b]) => s + Math.hypot(...a.map((v, k) => v - b[k])), 0);
  assert.equal(len, 2 * (2 + 3 + 2));
});

test('presence: a build is absent, then partly there, then whole; layers come from the bottom', () => {
  const m = one({ id: 'g', make: 'box', at: [0, -1, 0], size: [3, 1, 3], of: 'grass' }, { id: 't', make: 'box', size: [1, 5, 1], of: 'brick' }), mv = [{ do: 'build', part: 't', at: 1, dur: 2 }];
  const at = (t, y, moves = mv, hide = []) => Voxel.presence(m, moves, hide, t).prog[m.idx(0, y, 0)];
  assert.equal(at(.5, 0), 0); assert.equal(at(.5, -1), 1, 'the ground was always there'); assert.equal(at(3, 4), 1); assert.ok(at(1.5, 0) === 1 && at(1.5, 4) === 0);
  assert.equal(at(0, 0, [], ['t']), 0, 'hidden');
  const back = [...mv, { do: 'clear', part: 't', at: 5, dur: 1 }]; assert.equal(at(4, 4, back), 1); assert.equal(at(5.55, 4, back), 0); assert.equal(at(5.55, 0, back), 1, 'the top goes first'); assert.equal(at(6.1, 0, back), 0);
  assert.throws(() => at(1, 0, [{ do: 'build', part: 't', order: 'magic' }]), /no order/);
});
test('presence and paint are functions of time, whatever was asked before', () => {
  const m = Voxel.build(spec.worlds.town, ['water']), mv = [{ do: 'build', part: 'houses', at: 0, dur: 2, order: 'sweep' }, { do: 'paint', part: 'main', of: 'water', at: 0, dur: 2 }];
  const a = Voxel.presence(m, mv, [], 1).prog, p = Voxel.painted(m, mv, 1); Voxel.presence(m, mv, [], 1.7); Voxel.presence(m, mv, [], .2);
  assert.deepEqual(Voxel.presence(m, mv, [], 1).prog, a); assert.deepEqual(Voxel.painted(m, mv, 1), p);
  const w = m.matOf('water'), on = [...m.parts[m.partOf('main')].cells].filter(i => p[i] === w).length; assert.ok(on > 0 && on < m.parts[m.partOf('main')].cells.length);
  assert.equal(p[m.idx(8, 7, 4)], w, 'water starts at the first cube of the part'); assert.equal(p[m.idx(9, 0, 15)], 0);
});
test('rides: by, path, loop, swing', () => {
  const at = (m, t) => rides([{ do: 'ride', part: 'c', ...m }], t).c; assert.deepEqual(at({ by: [4, 0, 0], dur: 2 }, 9), [4, 0, 0]); assert.deepEqual(at({ by: [4, 0, 0], dur: 2, loop: true }, 3), [2, 0, 0]);
  assert.deepEqual(at({ path: [[2, 0, 0], [2, 0, 2]], dur: 4, ease: 'lin' }, 3), [2, 0, 1]); assert.ok(at({ by: [4, 0, 0], dur: 2, swing: true }, 4)[0] < 1e-9);
});
test('light: a cube on the ground throws a shadow, and only the cube that throws it is named', () => {
  const m = one({ id: 'g', make: 'box', at: [0, -1, 0], size: [9, 1, 9], of: 'grass' }, { id: 't', make: 'box', at: [4, 0, 4], size: [1, 3, 1], of: 'stone' }), b = Voxel.bake(m), t = m.partOf('t');
  const dark = [...b.dark].filter(i => i >= 0); assert.ok(dark.length > 0 && dark.every(i => m.part[i] === t)); assert.ok([...Voxel.bake(m, { loose: ['t'] }).dark].every(i => i < 0), 'a part that rides throws no baked shadow');
});

test('the recipe is found by the factory, with what it needs', () => {
  const r = recipes.find(q => q.file === 'blocks-voxel.js'); assert.deepEqual(r.blocks, ['voxel']); assert.deepEqual(r.needs, ['light.js', 'voxel.js']);
});
test('the example: no findings, its worlds build, its moves name real parts, its pack is clean', () => {
  const packs = loadPacks(path.join(root, 'examples/voxel/styles')), r = lintSpec(spec, { blocks: loadBlocksMeta(), packs }); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
  assert.deepEqual(Styles.lint(packs.toybox, packs.toybox.__file), []);
  for (const s of spec.shots) { const m = Voxel.build(spec.worlds[s.picture.world]); for (const id of [...(s.picture.hide || []), ...s.picture.moves.flatMap(q => q.part || [])]) m.partOf(id); }
});
test('the template lints with TODO errors only', () => {
  const r = lintSpec(read('render/templates/genres/process-voxel.json'), { blocks: loadBlocksMeta() });
  assert.ok(r.errors.length && r.errors.every(e => e.rule === 'todo'), JSON.stringify(r.errors)); assert.deepEqual(r.warnings, []);
});
test('the linter names a world that the spec does not have', () => {
  const s = JSON.parse(JSON.stringify(spec)); s.shots[1].picture.world = 'nowhere';
  const found = lintSpec(s, { blocks: loadBlocksMeta() }).errors.filter(e => e.rule === 'block-params');
  assert.equal(found.length, 1); assert.match(found[0].message, /no world "nowhere"/); assert.match(found[0].fix, /town/);
});
test('new.mjs --genre process --look voxel writes the voxel template; a look a genre does not have is refused', async () => {
  const { spawnSync } = await import('node:child_process'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-new-')), run = (...a) => spawnSync(process.execPath, [path.join(root, 'render/new.mjs'), ...a], { encoding: 'utf8' });
  try {
    const made = run('town', '--genre', 'process', '--look', 'voxel', '--dir', dir); assert.equal(made.status, 0, made.stderr);
    const out = JSON.parse(fs.readFileSync(path.join(dir, 'town', 'spec.json'), 'utf8')); assert.equal(out.id, 'town'); assert.equal(out.genre, 'process'); assert.ok(out.worlds);
    assert.ok(out.shots.some(q => q.picture && q.picture.block === 'voxel'));
    const bad = run('x', '--genre', 'loop', '--look', 'voxel', '--dir', dir); assert.equal(bad.status, 1); assert.match(bad.stderr, /--genre process --look voxel/);
    assert.match(run('--genres').stdout, /--genre process --look voxel/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('light: a lamp lights the cubes around it, not those behind a wall; day has no lamps', () => {
  const world = { parts: [{ id: 'floor', make: 'box', at: [0, 0, 0], size: [15, 1, 5], of: 'stone' }, { id: 'wall', make: 'box', at: [9, 1, 0], size: [1, 5, 5], of: 'stone' }, { id: 'lamp', make: 'box', at: [6, 1, 2], size: [1, 1, 1], of: 'light' }] };
  const M = Voxel.build(world), night = Voxel.bake(M, { light: 'night' }), day = Voxel.bake(M, {}), top = x => M.idx(x, 0, 2) * 6 + 2;
  assert.equal(night.lamps.length, 1); assert.equal(day.lamps.length, 0); assert.equal(night.by[top(4)], 0); assert.equal(night.by[top(11)], -1, 'behind the wall'); assert.equal(day.by[top(4)], -1);
  const mean = (B, tile) => { let s = 0; const ox = (tile % B.cols) * Voxel.TEXELS, oy = Math.floor(tile / B.cols) * Voxel.TEXELS; for (let v = 0; v < Voxel.TEXELS; v++) for (let u = 0; u < Voxel.TEXELS; u++) s += B.data[((oy + v) * B.width + ox + u) * 4]; return s; };
  const at = night.tiles[top(4)]; assert.ok(mean(night, at + 3) > mean(night, at) * 1.3, 'lit by the lamp'); assert.ok(mean(night, at) < mean(day, day.tiles[top(4)]), 'night is darker');
  assert.deepEqual([...Voxel.bake(M, { light: 'day' }).data], [...day.data]); assert.throws(() => Voxel.bake(M, { light: 'disco' }), /disco/);
  assert.equal(Voxel.bake(M, { light: 'night', loose: ['lamp'] }).lamps.length, 0, 'a lamp that rides is not baked');
});
