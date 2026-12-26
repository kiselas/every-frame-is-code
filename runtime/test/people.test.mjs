// Real people, their mimic and the performance taken from a video (56-57), and what a thing in a hand may do
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import * as Lib from '../../render/motion-lib.mjs';
const need = createRequire(import.meta.url), Mimic = need('../mimic.js'), Motion = need('../motion.js'), Avatar = need('../avatar.js'), Tracks = need('../tracks.js'), Play = need('../blocks-play.js'), Dolls = need('../dolls.js'), Light = need('../light.js'); need('../people.js');

test('a feeling is a sum of known muscles, and an unknown one is an error with the list', () => {
  for (const [n, f] of Object.entries(Mimic.FEELINGS)) { assert.ok(f.doc, n); for (const m of Object.keys(f.face)) assert.ok(m === 'blink' || Mimic.MUSCLES.includes(m), `${n}: ${m}`); }
  assert.ok(Mimic.feel('anger').brow > .8); assert.ok(Math.abs(Mimic.feel({ anger: .5 }).brow - Mimic.feel('anger').brow / 2) < 1e-9); const both = Mimic.feel({ anger: 1, joy: 1 }); assert.ok(Math.abs(both.smile - Mimic.feel('anger').smile - Mimic.feel('joy').smile) < 1e-9); assert.throws(() => Mimic.feel('hungry'), /no feeling "hungry".*anger/);
});
test('a real smile closes the eyes a little, a polite one does not', () => { assert.ok(Mimic.feel('joy').under > .5); assert.ok(!(Mimic.feel('polite').under > .1)); });
test('the shapes for a model stay between nothing and a little too much, and an eye shuts exactly', () => {
  for (const n of Object.keys(Mimic.FEELINGS)) for (const [k, v] of Object.entries(Mimic.shapes(Mimic.face({ feel: { [n]: 1.4 }, mouth: 1, blink: 1 })))) if (typeof v === 'number') { assert.ok(v >= 0 && v <= 1.35 + 1e-9, `${n} ${k} ${v}`); if (/EYE_Close/.test(k)) assert.ok(v <= 1, `${n} ${k} ${v}`); }
});
test('every ready person has a doc and a baked model that says it is CC0', () => {
  assert.ok(Object.keys(Avatar.PEOPLE).length >= 10);
  for (const [n, p] of Object.entries(Avatar.PEOPLE)) { assert.ok(p.doc, n); const model = p.model || p.base; if (model) assert.ok(fs.existsSync(new URL(`../avatars/${model}.js`, import.meta.url)), `${n}: ${model}`); }
  for (const f of fs.readdirSync(new URL('../avatars/', import.meta.url))) assert.equal(need('../avatars/' + f).licence, 'CC0', f);
});
test('moves of people: every one keeps at least one foot on the floor and never breaks', () => {
  for (const n of Object.keys(Avatar.MOVES)) { assert.ok(Avatar.MOVES[n].doc, n); for (let t = 0; t < 3; t += .05) { const m = Avatar.moveAt(n, t, 2.2), y = [m.footL[1], m.footR[1]]; for (const v of [...m.footL, ...m.footR]) assert.ok(Number.isFinite(v), n); if (n !== 'run' && n !== 'bounce') assert.ok(Math.min(...y) < -2.2 + .24 + .12, `${n} at ${t.toFixed(2)}: ${y}`); } }
  assert.throws(() => Avatar.moveAt('moonwalk', 0, 2), /moonwalk/);
});
test('a performance: gaps are filled, the shake goes, and the clip says when it is not there', () => {
  assert.deepEqual(Lib.fill([null, 1, null, 3, null]), [1, 1, 2, 3, 3]); const noise = Array.from({ length: 60 }, (_, i) => (i % 2 ? .02 : -.02)), calm = Lib.smooth(noise, 30); assert.ok(Math.max(...calm.slice(10).map(Math.abs)) < .012);
  const same = Lib.turn([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); for (const v of Object.values(same)) assert.ok(Math.abs(v) < 1e-9); assert.throws(() => Motion.at('nobody', 0), /no performance "nobody"/);
});
test('key frames that go back in time are named, not swallowed', () => { assert.throws(() => Tracks.at([[0, 1], [2, 5, 'over'], [1, 3, 'over']], .5), /go back in time: 1 comes after 2/); assert.deepEqual(Tracks.at([[3, 4], [1, 2]], 0), [[3, 4], [1, 2]]); });
test('play knows people, the new dolls and places', () => {
  assert.deepEqual(Play.problems({ set: 'lounge', light: 'window', who: [{ as: 'santa-girl' }, { as: 'bully' }, { as: 'prankster' }, { as: 'tomcat' }], props: [{ is: 'shot' }, { is: 'decanter' }] }), []);
  for (const s of ['mall', 'sofa', 'feast', 'lounge']) assert.ok(Play.PLACES.includes(s), s); assert.ok(Light.MOODS.window.doc);
});
test('a cat of the kit on four legs or on two is a doll with a coat for every part', () => {
  for (const n of ['dancer', 'tomcat']) { const D = Dolls.DOLLS[n]; for (const part of ['head', 'torso', 'arm', 'leg', 'tail', 'nose', 'ear', 'foot']) for (const [a, b] of part === 'head' ? [[0, 0], [120, -40]] : [[0, 0], [.3, .9], [1, 1]]) { const c = D.paint(part, a, b); assert.equal(c.length, 3); for (const v of c) assert.ok(v >= 0 && v <= 1, `${n} ${part} ${c}`); } } assert.equal(Dolls.DOLLS.tomcat.four, true);
});
