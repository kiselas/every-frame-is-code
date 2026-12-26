// The remake tools and what they stand on: tracks, words, dolls, Klodik, the cartoon, the stages (52-55)
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import * as L from '../../render/remake-lib.mjs'; import { lintSpec } from '../../render/spec-lib.mjs';
const need = createRequire(import.meta.url), Tracks = need('../tracks.js'), Klodik = need('../klodik.js'), Figure = need('../figure.js'), Dolls = need('../dolls.js'), Stages = need('../stages.js'), Play = need('../blocks-play.js'), Timing = need('../timing.js'), Styles = need('../styles.js'), Blocks = need('../blocks.js'); need('../blocks-toon.js'); need('../blocks-words.js');

test('a track: a number, key frames, a sum, a wave; lists of numbers move together', () => {
  assert.equal(Tracks.at(3, 9, 9), 3); const k = [[0, 0], [1, 10], [2, 10], [2.5, 0, 'cut']];
  assert.equal(Tracks.at(k, -1, 0), 0); assert.equal(Tracks.at(k, 1, 0), 10); assert.equal(Tracks.at(k, 2.49, 0), 10); assert.equal(Tracks.at(k, 2.5, 0), 0); assert.ok(Math.abs(Tracks.at(k, .5, 0) - 5) < 1e-9);
  assert.deepEqual(Tracks.at([[0, [0, 2]], [1, [4, 4]]], 1, 0), [4, 4]); assert.equal(Tracks.at({ sum: [1, 2] }, 0, 0), 3); assert.throws(() => Tracks.at([[0, 1], [1, 2, 'bouncy']], .5, 0), /no ease/);
  for (let t = 0; t < 5; t += .1) assert.ok(Math.abs(Tracks.at({ wave: [2, 1] }, t, t)) <= 2 + 1e-9);
});
test('Klodik: every look is made of known things and is a figure of the kit', () => {
  assert.ok(Object.keys(Klodik.KLODIKS).length >= 10);
  for (const [name, k] of Object.entries(Klodik.KLODIKS)) { for (const w of k.wear) assert.ok(Klodik.WEAR[w], `${name}: ${w}`); const p = Klodik.profile(name); assert.equal(p.type, 'klodik'); assert.match(p.coat, /^#[0-9a-f]{6}$/i); assert.ok(k.says.ru && k.says.en, name); }
  assert.throws(() => Klodik.profile({ preset: 'klodik', wear: ['sombrero'] }), /nobody wears/); assert.throws(() => Klodik.profile('klodik-nobody'), /no Klodik/); assert.ok(Figure.MOVES.walk);
});
test('dolls and stages: a doc for each, and every place of the list exists', () => {
  for (const [n, d] of Object.entries(Dolls.DOLLS)) assert.ok(d.doc && d.head && d.body && d.arms, n); assert.deepEqual(Object.keys(Stages.STAGES).sort(), Object.keys(Stages.DOCS).sort());
  for (const p of Object.keys(Stages.STAGES)) assert.ok(Play.PLACES.includes(p)); for (const p of Object.keys(Stages.SKIES)) assert.ok(Stages.STAGES[p]);
});
test('play: the linter names what does not exist', () => {
  assert.deepEqual(Play.problems({ set: 'neon', who: [{ as: 'cyborg' }, { as: 'klodik-frost' }, { as: 'cat' }], props: [{ is: 'glass' }], bits: [{ is: 'drops' }] }), []);
  const said = Play.problems({ set: 'moonbase', who: [{ as: 'batman' }], props: [{ is: 'sword' }], bits: [{ is: 'lava' }] }).map(q => q.message).join('\n'); for (const w of ['moonbase', 'batman', 'sword', 'lava']) assert.ok(said.includes(w), w); assert.equal(Play.problems({}).length, 1);
});
test('play: the camera looks from the front, from the right at 90, from above with a pitch', () => {
  const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} != ${b}`)); near(Play.cameraOf({ at: [0, 1, 0], dist: 5, pitch: 0 }, 0, 0).from, [0, 1, 5]); near(Play.cameraOf({ at: [0, 1, 0], dist: 5, pitch: 0, yaw: 90 }, 0, 0).from, [5, 1, 0]); near(Play.cameraOf({ at: [0, 1, 0], dist: 5, pitch: 90 }, 0, 0).from, [0, 6, 0]);
});
test('play: a list of moves blends from one into the next and fails with the names', () => {
  const list = [[0, 'stand'], [1, 'sit', .4]], a = Play.moving(Figure, list, .5), b = Play.moving(Figure, list, 1), c = Play.moving(Figure, list, 1.4), end = Figure.moveAt('sit', .4, 0, .4 / (Figure.MOVES.sit.dur || 1));
  for (const k of Object.keys(b)) if (typeof b[k] === 'number' && typeof a[k] === 'number') assert.ok(Number.isFinite(b[k])); for (const k of Object.keys(end)) if (typeof end[k] === 'number') assert.ok(Math.abs(end[k] - c[k]) < 1e-9, k); assert.throws(() => Play.moving(Figure, [[0, 'moonwalk']], 0), /no move/);
});
test('the film: what all pictures share is written once, the words lie over all shots', () => {
  const spec = { genre: 'remake', play: { set: 'yard', step: 12 }, words: [{ text: 'HI', from: 0, to: 9 }], shots: [{ id: 'a', dur: 2, picture: { block: 'play', who: [] } }, { id: 'b', dur: 1, picture: { block: 'play', set: 'door', who: [] } }] }, f = Timing.resolve ? Timing.staged(spec) : Timing.staged(spec), all = JSON.stringify(f);
  const plays = []; (function walk(o) { if (o && typeof o === 'object') { if (o.block === 'play') plays.push(o); Object.values(o).forEach(walk); } })(f.shots); assert.deepEqual(plays.map(p => [p.set, p.step]), [['yard', 12], ['door', 12]]); assert.equal(all.split('"words"').length - 1 >= 2, true); assert.equal(spec.shots[0].picture.set, undefined, 'the spec is not changed');
});
test('the blocks are registered with a doc for every parameter', () => { for (const n of ['play', 'toon', 'words']) { const b = Blocks.meta ? Blocks.meta()[n] || Blocks.get?.(n) : Blocks.get(n); assert.ok(b && b.doc && b.sample, n); for (const [k, v] of Object.entries(b.params)) assert.ok(v.doc, `${n}.${k}`); } });
test('mixes: cartoon, dollhouse and cyberpunk exist', () => { const names = JSON.stringify(Styles); for (const m of ['cartoon', 'dollhouse', 'cyberpunk']) assert.ok(names.includes(m) || (Styles.MIXES && Styles.MIXES[m]), m); });
test('remake: cuts are peaks, a cut in one room is seen by its neighbours', () => {
  const n = 90, diff = Array(n).fill(1), jump = Array(n).fill(.01); diff[30] = 40; jump[30] = .5; assert.deepEqual([...L.cutsOf({ diff, jump })], [30]); const small = Array(n).fill(.004); small[40] = .03; assert.equal(L.jumpAt(small, 40), true); assert.equal(L.jumpAt(small, 60), false);
});
test('remake: another style, cast, place and words in one command, also where they are said once for the whole film', () => {
  const spec = { id: 'a', style: { mix: 'dollhouse', look: 'film' }, play: { set: 'den', light: 'day' }, words: [{ text: 'old words' }], shots: [{ id: 's', dur: 2, picture: { block: 'play', who: [{ as: 'cheery' }, { as: 'grump' }] } }] };
  const { spec: out, did } = L.change(spec, { style: 'cyberpunk', cast: { cheery: 'klodik' }, set: 'neon', text: [['old', 'new']], id: 'b' }); assert.equal(out.style.mix, 'cyberpunk'); assert.equal(out.style.look, undefined); assert.equal(out.play.set, 'neon'); assert.equal(out.play.light, undefined); assert.equal(out.shots[0].picture.who[0].as, 'klodik'); assert.equal(out.words[0].text, 'new words'); assert.equal(did.length, 4);
  assert.equal(spec.play.set, 'den', 'the first spec stays'); assert.throws(() => L.change(spec, { cast: { bob: 'klodik' } }), /nobody here/); assert.throws(() => L.change(spec, { text: [['nothing', 'x']] }), /nowhere/);
});
test('remake: a shot needs no claim, a wrong one is still an error', () => {
  const spec = c => ({ id: 'x', title: 'X', lang: 'en', genre: 'remake', thesis: 'One sentence about it.', hook: 'What?', format: { W: 1080, H: 1920, FPS: 30 }, tempo: 120, voice: null, style: { mix: 'dollhouse' }, shots: [{ id: 'a', dur: 4, ...c, picture: { block: 'play', who: [{ as: 'klodik' }] } }] }), said = c => lintSpec(spec(c)).errors.filter(e => /claim/.test(e.message));
  assert.deepEqual(said({}), []); assert.equal(said({ claim: 'nonsense' }).length, 1);
});
