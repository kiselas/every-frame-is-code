// What is done with things, cats and dogs, ready jokes and their sounds, without a browser (49-pets.md, 50-things.md, 51-gags.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { SFX_KINDS } from '../../render/spec-lib.mjs';
const require = createRequire(import.meta.url), Stage = require('../blocks-stage.js'), Handling = require('../handling.js'), Pets = require('../pets.js'), { THINGS } = require('../things.js'), Gags = require('../gags.js'), Foley = require('../foley.js'), Sketch = require('../blocks-sketch.js'), { STAGINGS } = require('../staging.js'), { GROUND } = require('../sets.js');
const cast = { bob: 'guard', ann: 'cashier', tom: 'cat' }, scene = (acts, more = {}) => ({ cast, staging: 'stand', acts, ...more }), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const build = p => { assert.deepEqual(Stage.problems(p), []); return Stage.compile(p); }, thing = (b, id, u) => Handling.thingAt(b, b.things.findIndex(T => T.id === id), u), end = b => b.length + 1;
/** Nothing in the scene jumps from one place to another between two frames, and every number is a number. */
function smooth(name, b) {
  let was = null; for (let u = 0; u < end(b); u += 1 / 60) {
    const now = [...b.cast.map((_, k) => { const q = Stage.bodyAt(b, k, u); assert.ok([...q.head, ...q.hip, ...q.hand.flat()].every(Number.isFinite), `${name}: a body at ${u}`); return q.head; }), ...b.things.map((T, i) => { const q = T.pet === undefined && Handling.thingAt(b, i, u); if (!q || ['gone', 'broken', 'face', 'free'].includes(q.state)) return null; assert.ok(q.pos.every(Number.isFinite), `${name}: ${T.id} at ${u}`); assert.ok(q.pos[1] > GROUND - .2, `${name}: ${T.id} is under the floor at ${u}`); return q.pos; })];
    if (was) now.forEach((q, i) => { if (q && was[i]) assert.ok(dist(q, was[i]) < .75, `${name}: ${i < b.cast.length ? b.cast[i].id : b.things[i - b.cast.length].id} jumps ${dist(q, was[i]).toFixed(2)} at ${u.toFixed(2)}`); }); was = now;
  }
}
test('every act with a thing works for a person and for a pet, without a jump', () => {
  for (const [v, V] of Object.entries(Handling.VERBS)) for (const who of ['bob', 'tom']) {
    if (who === 'tom' && Handling.PET_CANNOT.includes(v)) { assert.ok(Stage.problems(scene([{ who, do: v, what: 'ball', to: 'ann' }])).some(p => /no hands/.test(p.message)), v); continue; }
    const pre = who === 'tom' && ['give', 'drop', 'put', 'tease'].includes(v) ? [{ who, do: 'take', what: 'fish' }] : []; smooth(`${who} ${v}`, build(scene([...pre, { who, do: v, what: v === 'stroke' ? 'tom' : 'fish', ...(V.to ? { to: 'ann' } : {}) }])));
  }
});
test('a thing ends where the act says', () => {
  let b = build(scene([{ who: 'bob', do: 'give', what: 'ball', to: 'ann' }])); assert.equal(thing(b, 'ball', 0).k, 0); assert.equal(thing(b, 'ball', end(b)).k, 1);
  b = build(scene([{ who: 'bob', do: 'throw', what: 'ball', to: 'ann' }])); assert.equal(thing(b, 'ball', end(b)).k, 1); assert.equal(thing(b, 'ball', end(b)).state, 'held');
  b = build(scene([{ who: 'bob', do: 'throw', what: 'pie', to: 'ann', hit: true }])); assert.equal(thing(b, 'pie', end(b)).state, 'face'); assert.ok(b.noises.some(n => n.kind === 'splat'));
  b = build(scene([{ who: 'bob', do: 'drop', what: 'cup' }])); assert.equal(thing(b, 'cup', end(b)).state, 'broken'); assert.ok(b.noises.some(n => n.kind === 'crash'));
  b = build(scene([{ who: 'bob', do: 'drop', what: 'book' }])); assert.equal(thing(b, 'book', end(b)).state, 'rest');
  b = build(scene([{ who: 'bob', do: 'eat', what: 'sausage' }])); assert.equal(thing(b, 'sausage', end(b)).state, 'gone');
  b = build(scene([{ who: 'tom', do: 'snatch', what: 'fish', from: 'ann', to: 'off-left' }])); assert.equal(thing(b, 'fish', end(b)).k, 2);
  b = build(scene([{ who: 'bob', do: 'put', what: 'cup' }], { staging: 'table' })); const [, h] = STAGINGS.table.tops.table; assert.equal(thing(b, 'cup', end(b)).state, 'rest'); assert.ok(thing(b, 'cup', end(b)).pos[1] > GROUND + h);
  b = build({ cast: { ann: 'granny', tom: 'cat' }, staging: 'table', acts: [{ who: 'tom', do: 'knock', what: 'vase', to: 'ann' }] }); assert.ok(Stage.bodyAt(b, 1, end(b)).y > 1.5, 'the cat is on the table'); assert.equal(thing(b, 'vase', end(b)).state, 'broken');
  b = build(scene([{ who: 'bob', do: 'take', what: 'tom' }, { who: 'bob', do: 'walk', to: 'left' }, { who: 'bob', do: 'put', what: 'tom' }])); assert.ok(Stage.bodyAt(b, 2, end(b)).x < -.5, 'the cat was carried'); assert.ok(Math.abs(Stage.bodyAt(b, 2, end(b)).y) < .1);
});
test('whoever falls lets go, and what a ready character holds can be taken away', () => {
  let b = build(scene([{ who: 'bob', do: 'show', what: 'vase' }, { who: 'bob', do: 'slip' }])); assert.equal(thing(b, 'vase', end(b)).state, 'broken');
  b = build(scene([{ who: 'ann', do: 'snatch', what: 'radio' }])); assert.equal(b.cast[0].holds, null); assert.equal(thing(b, 'radio', end(b)).k, 1);
  b = build({ cast: { a: 'granny', b: 'courier' }, acts: [{ who: 'a', do: 'give', what: 'phone', to: 'b' }] }); assert.equal(thing(b, 'phone', 0).k, 0, 'the phone of the other one is another phone'); assert.equal(thing(b, 'phone', end(b)).k, 1);
});
test('a frame does not know the frame before it', () => {
  const p = { cast: { ann: 'granny', tom: 'cat' }, staging: 'table', acts: [{ gag: 'knock-off', who: 'tom', to: 'ann' }] }, b = build(p), at = u => JSON.stringify([Stage.bodyAt(b, 0, u), Stage.bodyAt(b, 1, u).head, thing(b, 'vase', u).pos]), list = [.4, 3, 4.6, 1.2], a = list.map(at); assert.deepEqual([...list].reverse().map(at).reverse(), a);
});
test('every ready joke plays in a cast of its kind', () => {
  for (const [name, g] of Object.entries(Gags.GAGS)) for (const pet of ['cat', 'dog', 'kitten']) { const own = g.who === 'pet' ? { x: pet, y: 'granny' } : { x: 'courier', y: name === 'fetch' ? pet : 'granny' }; for (const staging of ['stand', 'table', 'sofa', 'bench']) smooth(`${name}, ${pet}, ${staging}`, build({ cast: own, staging, acts: [{ gag: name, who: 'x', ...(g.to ? { to: 'y' } : {}) }] })); }
  assert.ok(Stage.problems(scene([{ gag: 'knock-off', who: 'bob', to: 'ann' }])).some(p => /cat or a dog/.test(p.message))); assert.ok(Stage.problems(scene([{ gag: 'banana', who: 'bob' }])).some(p => /banana/.test(p.message)));
});
test('every cat and dog does every move with the paws on the floor', () => {
  for (const name of Object.keys(Pets.PETS)) { const S = Pets.sizes(Pets.profile(name)); for (const [m, M] of Object.entries(Pets.MOVES)) { const T = Pets.timeline({ x: 0, z: 0, face: 0 }, [{ at: .3, move: m, ...(M.travel ? { to: [3, 1] } : {}) }]); for (let t = 0; t < 3; t += .1) { const q = T.at(t), j = Pets.joints(q.pose, S, q, 0); assert.ok([...j.head, ...j.mouth].every(Number.isFinite) && j.head[1] > 0 && j.head[1] < 7, `${name} ${m} at ${t}: ${j.head}`); } if (M.travel) assert.ok(Math.abs(T.at(9).x - 3) < .7, `${name} ${m} arrives`); } }
  for (const w of Object.keys(Pets.WEAR)) assert.ok(Stage.compile({ cast: { a: { preset: 'cat', wear: w } }, acts: [] }));
});
test('mistakes with things and pets are named', () => {
  const say = (p, re) => assert.ok(Stage.problems(p).some(x => re.test(x.message)), `${re}: ${JSON.stringify(Stage.problems(p))}`);
  say(scene([{ who: 'bob', do: 'take', what: 'anvil' }]), /anvil/); say(scene([], { things: { a: 'anvil' } }), /anvil/); say(scene([{ who: 'bob', do: 'give', what: 'cup' }]), /needs "to"/); say(scene([{ who: 'tom', do: 'topple2' }]), /does not know/);
  say(scene([{ who: 'bob', do: 'drop', what: 'cup' }, { who: 'ann', do: 'take', what: 'cup' }]), /broken/); say(scene([{ who: 'bob', do: 'eat', what: 'fish' }, { who: 'tom', do: 'take', what: 'fish' }]), /eaten/);
  assert.throws(() => Sketch.castOf({ a: 'cat', b: 'granny' }), /scene/);
});
test('every sound is a finite wave of a sane level, and the scene asks only for sounds that exist', () => {
  for (const k of Foley.KINDS) { const d = Foley.samples(k, 24000, {}), a = Array.from(d.length ? d : d[0]); assert.ok(a.length > 200 && a.every(Number.isFinite), k); const top = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0); assert.ok(top > .05 && top <= 1.6, `${k}: ${top}`); assert.ok(SFX_KINDS.includes(k), k); }
  const p = { cast: { ann: 'granny', tom: 'cat' }, staging: 'table', acts: [{ who: 'tom', say: 'Good evening' }, { gag: 'knock-off', who: 'tom', to: 'ann' }] }, s = Stage.sounds(p, 14); for (const e of s) assert.ok(SFX_KINDS.includes(e.kind), e.kind); assert.ok(s.some(e => e.kind === 'meow') && s.some(e => e.kind === 'crash'));
});
test('every thing has a size, and every top of a staging is in the picture', () => {
  for (const [n, T] of Object.entries(THINGS)) assert.ok(T.half.length === 3 && T.half.every(v => v > 0) && typeof T.build === 'function' && T.doc, n);
  for (const [n, S] of Object.entries(STAGINGS)) for (const [t, q] of Object.entries(S.tops || {})) assert.ok(q.length === 5 && Math.abs(q[0]) < 5 && q[1] > .4 && q[1] < 3, `${n}: ${t}`);
});
