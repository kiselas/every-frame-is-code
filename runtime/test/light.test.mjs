// The light module without a browser: every mood is complete, and in every theme of every style pack the text stays readable on the lit wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lintSpec, loadBlocksMeta } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url), Light = require('../light.js');
const packs = fs.readdirSync(path.join(root, 'styles')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(root, 'styles', f), 'utf8')));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');

test('every mood names all its lights', () => {
  for (const [name, m] of Object.entries(Light.MOODS)) { assert.ok(m.doc, name); for (const k of ['key', 'sky', 'ground', 'fill', 'rim', 'face', 'wall', 'pool', 'lamp', 'shade']) assert.ok(m[k] !== undefined, `${name}: ${k}`); assert.ok(m.face[1] >= .3, `${name}: a face is lit in every mood`); }
});
test('ink and accent stay readable on the shaded and on the lit wall, in every mood and every theme', () => {
  let seen = 0;
  for (const p of packs) for (const [id, T] of Object.entries(p.themes)) for (const mood of Object.keys(Light.MOODS)) {
    const b = Light.bounds(mood, T), m = Light.MOODS[mood];
    for (const wall of [mix(T.bg, m.wall[0], b.wall), mix(T.bg, m.pool[0], b.pool)]) {
      const least = (c, need) => Math.min(need, Light.contrast(c, T.bg) * .92) - .08;                       // .08: colours are rounded to 8 bits here
      assert.ok(Light.contrast(T.ink, wall) >= least(T.ink, 5), `${p.id}/${id} ${mood}: ink`); assert.ok(Light.contrast(T.accent, wall) >= least(T.accent, 3), `${p.id}/${id} ${mood}: accent`); seen++;
    }
  }
  assert.ok(seen >= 200, `${seen} walls`);
});
test('an unknown mood is an error of the linter that lists the moods', () => {
  const s = JSON.parse(fs.readFileSync(path.join(root, 'examples/sketch/spec.json'), 'utf8')); s.shots[1].picture.light = 'disco';
  const found = lintSpec(s, { blocks: loadBlocksMeta() }).errors.filter(e => /disco/.test(e.message));
  assert.equal(found.length, 1); for (const m of Object.keys(Light.MOODS)) assert.ok(found[0].fix.includes(m), m);
});
test('the block worlds and the teardown know the same moods, and an unknown one is an error of the linter', () => {
  assert.deepEqual(['day', ...Object.keys(require('../voxel.js').LIGHT)].sort(), Object.keys(Light.MOODS).sort());
  const blocks = loadBlocksMeta(), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), found = s => lintSpec(s, { blocks }).errors.filter(e => e.rule === 'light');
  const t = read('examples/teardown/spec.json'), v = read('examples/voxel/spec.json'); assert.equal(found(t).length + found(v).length, 0);
  t.shots[0].picture.light = 'disco'; assert.equal(found(t).length, 1); v.shots[1].picture.moves.push({ do: 'light', to: 'disco', at: 0 }); assert.equal(found(v).length, 1);
});
test('every material of the light module can be given to a part, and an unknown one names the part', () => {
  const { plan } = require('../blocks-teardown.js'), { matOf } = require('../teardown-3d.js'), parts = mat => [{ id: 'a', shape: 'disc', d: 10, h: 4, mat }, { id: 'b', shape: 'spring', d: 10, h: 9 }];
  for (const m of Object.keys(Light.MATERIALS)) assert.equal(matOf(plan(parts(m)).items[0]), m);
  assert.equal(matOf(plan(parts()).items[1]), 'steel'); assert.throws(() => plan(parts('cheese')), /"a".*cheese/);
});
