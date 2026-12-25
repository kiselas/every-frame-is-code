import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { loadPacks } from '../../render/styles.mjs';
import { lintSpec } from '../../render/spec-lib.mjs';
const require = createRequire(import.meta.url), Look = require('../look.js'), Styles = require('../styles.js'), Light = require('../light.js'), Finish = require('../finish.js'), Sets = require('../sets.js'), Sketch = require('../blocks-sketch.js');
const packs = loadPacks(), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const spec = JSON.parse(require('node:fs').readFileSync(new URL('../../examples/fishing/spec.json', import.meta.url), 'utf8'));

test('a backdrop never goes where the text of a pack cannot be read', () => {
  for (const p of Object.values(packs)) for (const T of Object.values(p.themes)) {
    const P = Look.palette(T); let far = 0;
    for (const k of ['a', 'b', 'c']) {
      const own = Look.contrast(rgb(T.ink), P.bg); assert.ok(Look.contrast(rgb(T.ink), P[k]) >= Math.min(5.5, own * .82) - 1e-9, `${p.id} ${k}: ink`);
      far = Math.max(far, Math.hypot(...P[k].map((v, i) => v - P.bg[i])));
    }
    assert.ok(far > .04, `${p.id}: the backdrop can be seen`);
  }
});
test('every mixture names things that exist and go together', () => {
  assert.ok(Object.keys(Styles.MIXES).length >= 9);
  for (const [id, m] of Object.entries(Styles.MIXES)) {
    assert.ok(m.title && m.use, id); assert.ok(packs[m.pack], `${id}: the pack ${m.pack}`); assert.ok(Light.MOODS[m.light], `${id}: the light`); assert.ok(Finish.FINISHES[m.finish], `${id}: the finish`);
    assert.deepEqual(Look.problems(m, [], [packs[m.pack].themes.main]), [], id);
  }
});
test('vary: changes the pictures that have a light, keeps the original and what the spec says', () => {
  const before = JSON.stringify(spec), v = Styles.vary(spec, Styles.MIXES.arcade);
  assert.equal(JSON.stringify(spec), before); assert.equal(v.style.look, 'neon'); assert.equal(v.shots[1].picture.light, 'neon'); assert.equal(v.shots[1].picture.finish, 'vinyl');
  const own = { style: { look: 'vhs' }, shots: [{ backdrop: 'fog', picture: [{ block: 'sketch', light: 'stage' }, { block: 'bars' }] }] }, kept = Styles.vary(own, Styles.MIXES.arcade, true);
  assert.equal(kept.style.look, 'vhs'); assert.equal(kept.shots[0].picture[0].light, 'stage'); assert.equal(kept.shots[0].picture[0].finish, 'vinyl'); assert.equal(kept.shots[0].picture[1].light, undefined); assert.equal(kept.shots[0].backdrop, 'fog');
  const off = Styles.vary(own, { look: 'none', backdrop: 'none' }); assert.equal(off.style.look, undefined); assert.equal(off.shots[0].backdrop, undefined);
});
test('mistakes are named', () => {
  assert.match(Look.problems({ look: 'vsh' })[0].message, /unknown look "vsh"/); assert.match(Look.problems({}, [{ id: 'a', backdrop: { name: 'fog', amount: 9 } }])[0].message, /amount/); assert.equal(Look.problems({}, [{ id: 'a', backdrop: 'sea' }])[0].shot, 'a');
  assert.equal(Look.problems({ look: 'neon' }, [], [packs.newsprint.themes.main])[0].level, 'warn'); assert.deepEqual(Look.problems({ look: 'none', backdrop: false }), []);
  const rules = s => lintSpec(s).errors.map(e => e.rule); assert.ok(rules({ ...spec, style: { ...spec.style, mix: 'arcad' } }).includes('look')); assert.ok(rules({ ...spec, style: { look: 'x' } }).includes('look')); assert.deepEqual(lintSpec(spec).errors, []);
});
test('places: each says what it is and what works in it; a sketch names a wrong finish or weather', () => {
  for (const [k, s] of Object.entries(Sets.SETS)) { assert.ok(s.doc && s.moves, k); assert.equal(typeof s.build, 'function', k); }
  const p = { cast: { a: 'nika', b: 'uno' }, lines: [{ who: 'a', text: 'Hi.' }] };
  assert.match(Sketch.problems({ ...p, finish: 'gold' })[0].message, /unknown finish "gold"/); assert.match(Sketch.problems({ ...p, weather: 'hail' })[0].message, /unknown weather "hail"/);
  assert.equal(Sketch.problems({ cast: p.cast, frame: 'wide' }).length, 0, 'a wide shot may be silent'); assert.equal(Sketch.problems({ cast: p.cast }).length, 1);
});
test('the wide frame shows smaller actors who stand on the same line', () => {
  const cast = Sketch.castOf({ a: 'nika', b: 'uno' }), at = focus => Sketch.stage({ W: 1080, H: 1920, rect: { x: 0, y: 0, w: 1080, h: 1920 }, zone: { x: 76, y: 192, w: 928, h: 0 }, full: true, cast, focus });
  const two = at('two'), wide = at('wide'); assert.ok(wide.scale < two.scale * .7); assert.ok(Math.abs(wide.py(0) - two.py(0)) < 60); assert.ok(wide.room.h > two.room.h);
});
