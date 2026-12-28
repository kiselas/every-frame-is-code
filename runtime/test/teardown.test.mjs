// The pure parts of runtime/blocks-teardown.js, the genre card of a teardown, its template and its example. The drawing: teardown.check.mjs (a browser).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { blockFiles, lintSpec, loadBlocksMeta } from '../../render/spec-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const BLOCKS = loadBlocksMeta();                       // before the file itself is required: it notes which file registers which block
const Teardown = require('../blocks-teardown.js'), Anatomy = require('../anatomy.js');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const example = () => read('examples/teardown/spec.json'), sample = BLOCKS.find(b => b.name === 'teardown').sample;
const objects = { example: example().shots[0].picture.parts, sample: sample.parts, template: read('render/templates/genres/teardown.json').shots[0].picture.parts };
const { plan, pose } = Teardown;

test('the recipe file registers the block and the linter finds it', () => {
  const file = blockFiles().find(b => b.file === 'blocks-teardown.js');
  assert.deepEqual(file.blocks, ['teardown']);
  assert.deepEqual(file.needs, ['three-classic.js', 'vendor/three-0.160.1/three.min.js', 'light.js', 'teardown-3d.js']);
});

// (a slice of a cone is a step, so two walls that slide along each other may overlap by a fraction of a unit: the tolerance)
// a part in thin slices, each with its own radii, so that a cone and its guests are compared where they really are
const slices = q => Array.from({ length: 12 }, (_, j) => {
  const f = (j + .5) / 12, outer = Teardown.radiusAt(q, f);
  return { id: q.id, z: q.z + (f - .5) * q.h, depth: q.h / 12, outer, inner: Teardown.isHollow(q) ? outer * q.bore : 0 };
});
for (const [name, parts] of Object.entries(objects)) {
  test(`${name}: no part passes through another at any moment of the opening`, () => {
    const P = plan(parts);
    for (let i = 0; i <= 200; i++) {
      const hits = Anatomy.intersections(pose(P, i / 200).flatMap(slices), .35).filter(([a, b]) => a !== b);
      assert.deepEqual(hits, [], `at ${i / 200}`);
    }
  });
  test(`${name}: open, the parts are in the order of the list and clear of each other`, () => {
    const open = pose(plan(parts), 1);
    for (let i = 1; i < open.length; i++) assert.ok(open[i - 1].z - open[i - 1].h / 2 > open[i].z + open[i].h / 2, open[i].id);
  });
}
test('closed, a guest is inside its host and the outer parts touch', () => {
  const at = Object.fromEntries(pose(plan(objects.example), 0).map(q => [q.id, q]));
  for (const q of Object.values(at)) if (q.inside) assert.ok(Math.abs(q.z - at[q.inside].z) <= (at[q.inside].h - q.h) / 2 + 1e-9, q.id);
  assert.ok(Math.abs((at.head.z - at.head.h / 2) - (at.body.z + at.body.h / 2)) < 1e-9);
});
test('the part being named grows, its neighbours make room, the order stays', () => {
  const P = plan(objects.example), open = pose(P, 1);
  for (const q of open) {
    const out = Teardown.swell(P, open, new Map([[q.id, 1]])), s = Teardown.spans(out), s0 = Teardown.spans(open);
    assert.ok(out[q.i].m > 1 && out[q.i].m <= 1.9, q.id);
    assert.ok(s.top - s.bottom <= s0.top - s0.bottom + P.extra + 1e-9, `${q.id}: within the height kept free for it`);
    for (let i = 1; i < out.length; i++) assert.ok(out[i - 1].z - out[i - 1].h * out[i - 1].m / 2 > out[i].z + out[i].h * out[i].m / 2, `${q.id}: ${out[i].id}`);
  }
});
test('a bad object is refused with the name of the part', () => {
  const tube = { id: 'case', shape: 'tube', d: 40, h: 50 }, core = { id: 'core', shape: 'disc', d: 30, h: 10, inside: 'case' };
  const bad = (parts, re) => assert.throws(() => plan(parts), re);
  bad([tube], /at least two/);
  bad([tube, { ...tube }], /"case".*twice/);
  bad([{ ...core, shape: 'blob' }, tube], /"core".*unknown shape/);
  bad([{ ...core, d: 0 }, tube], /"core".*positive/);
  bad([{ ...core, tone: 'accent' }, tube], /"core".*tone/);
  bad([{ ...core, inside: 'nope' }, tube], /"core".*not a part/);
  bad([{ ...core, d: 39 }, tube], /"core".*wide/);
  bad([{ ...core, h: 60 }, tube], /"case".*high together/);
  bad([core, { ...tube, shape: 'disc' }], /"core".*not hollow/);
  bad([{ ...tube, shape: 'cap', flip: true }, core], /"core".*top only/);
});
test('calls: the default order, plain ids, and a part that is not there', () => {
  const P = plan(sample.parts);
  assert.deepEqual(Teardown.callTimes(P, {}, 0, 2).map(c => c.part), ['lid', 'cell', 'spring', 'case']);
  assert.deepEqual(Teardown.callTimes(P, {}, null, 2), [], 'a closed object has no labels');
  assert.ok(Teardown.callTimes(P, {}, 0, 2)[0].at >= 2, 'after it is open');
  assert.deepEqual(Teardown.callTimes(P, { calls: [{ part: 'case', at: 5 }, { part: 'lid', at: 3 }] }, 0, 2).map(c => c.part), ['lid', 'case']);
  assert.throws(() => Teardown.callTimes(P, { calls: ['nope'] }, 0, 2), /nope/);
  assert.throws(() => Teardown.callTimes(P, { calls: ['foot'] }, 0, 2), /no "name"/);
});

const lint = spec => lintSpec(spec, { blocks: BLOCKS });
test('the example lints clean', () => {
  const r = lint(example());
  assert.deepEqual([r.errors, r.warnings], [[], []]);
});
test('the template has placeholders and nothing else to fix', () => {
  const r = lintSpec(read('render/templates/genres/teardown.json'), { blocks: BLOCKS, voiceText: fs.readFileSync(path.join(root, 'render/templates/genres/teardown.voice.txt'), 'utf8') });
  assert.deepEqual([[...new Set(r.errors.map(e => e.rule))], r.warnings], [['todo'], []]);
});
test('the genre card', () => {
  const found = (change, rule, re) => { const s = example(); change(s); const r = lint(s); assert.ok([...r.errors, ...r.warnings].some(f => f.rule === rule && re.test(f.message)), `${re}: ${JSON.stringify([...r.errors, ...r.warnings])}`); };
  const apart = s => s.shots[1].picture;
  found(s => s.shots.forEach(x => { x.picture = { block: 'plate', title: 'X' }; }), 'genre-card', /no teardown block/);
  found(s => s.shots.forEach(x => { x.picture.open = false; }), 'genre-card', /never comes apart/);
  found(s => { delete s.shots[0].picture.open; }, 'genre-card', /not the closed one/);
  found(s => { apart(s).parts[0].d = 30; }, 'genre-card', /differ between the shots/);
  found(s => s.shots.forEach(x => { x.picture.parts[0].d = 60; }), 'teardown-parts', /"lens".*wide/);
  found(s => s.shots.slice(1).forEach(x => { x.picture.calls = x.picture.calls.filter(c => c.part !== 'spring'); }), 'teardown-calls', /"spring".*never called out/);
  found(s => { apart(s).calls[0].part = 'bulb'; }, 'teardown-calls', /"bulb".*not in/);
  found(s => { apart(s).calls[0].at = 1; }, 'teardown-calls', /before the object is open/);
  found(s => { apart(s).calls[1].at = { $beat: 7 }; }, 'teardown-calls', /0\.5 s apart/);
});
