// Masks and beats (57-mimic.md): every one is made of known feelings, has time enough, looks somewhere, and the linter says when nobody can see a feeling
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), Beats = need('../beats.js'), Alive = need('../alive.js'), Mimic = need('../mimic.js'), Play = need('../blocks-play.js');
const chapter = fs.readFileSync(new URL('../../57-mimic.md', import.meta.url), 'utf8');
const scene = (mood, o = {}, cam) => ({ set: 'kitchen', who: [{ as: 'sulky', id: 'she', mood, see: 'he', ...o }, { as: 'sleepy', id: 'he', x: 3 }], props: [{ is: 'cup', id: 'cup' }], ...(cam ? { cam } : {}) });

test('every mask and beat is known to the stage, has a doc, a Russian name and a line in the chapter', () => {
  for (const [n, m] of [...Object.entries(Beats.MASKS), ...Object.entries(Beats.BEATS)]) { assert.ok(m.doc && m.ru, n); assert.ok(chapter.includes('`' + n + '`'), `57-mimic.md does not say "${n}"`); assert.ok(!Mimic.FEELINGS[n], `${n} is a feeling already`); assert.ok(Alive.moodOf([[0, 'calm'], [1, n, 1, { on: 'cup' }]]).length >= 2, n); assert.deepEqual(Play.problems(scene([[0, 'calm'], [1, n, 1, { on: 'cup' }]])), [], n); }
});
test('no two masks are the same face, and none is a plain feeling', () => {
  const at = mood => { const f = Alive.feel(Alive.moodOf(mood), 3).face; return Mimic.MUSCLES.map(m => f[m] || 0); }, all = Object.fromEntries([...Object.keys(Beats.MASKS), ...Object.keys(Mimic.FEELINGS)].map(n => [n, at([[0, 'calm'], [1, n]])])); for (const a of Object.keys(Beats.MASKS)) for (const b of Object.keys(all)) if (a !== b) assert.ok(Math.hypot(...all[a].map((v, i) => v - all[b][i])) > .3, `${a} and ${b}`);
});
test('under a mask the brows tell the truth and the mouth lies', () => { const f = n => Alive.feel(Alive.moodOf([[0, 'calm'], [1, n]]), 3).face; assert.ok(f('brave-face').brow < -.4 && f('brave-face').smile > .4); assert.ok(f('forced-smile').brow > .3 && f('forced-smile').smile > .4); });
test('a double take looks, looks away, and comes back with another face', () => {
  const mood = [[0, 'calm'], [1, 'double-take', 1, { on: 'cup', then: 'anger' }]]; assert.deepEqual(Alive.sight('he', mood).map(l => [l[0], l[1]]), [[0, 'he'], [1, 'cup'], [1.5, 'he'], [2.2, 'cup']]); assert.deepEqual(Alive.moodOf(mood).map(e => e.name), ['calm', 'calm', 'surprise', 'anger']);
});
test('what is said by hand is stronger than a beat', () => { assert.deepEqual(Alive.moodOf([[0, 'smile-dies'], [1.5, 'rage']]).map(e => e.name), ['joy', 'polite', 'rage']); const s = Alive.sight([[0, 'he'], [1.3, 'camera']], [[.5, 'double-take', 1, { on: 'cup' }]]).map(l => l[1]); assert.equal(s[s.length - 1], 'camera'); assert.equal(Alive.sight('he', [[0, 'joy']]), 'he'); });
test('a beat without its thing, without time, or with a word nobody knows is told', () => {
  const say = p => Play.problems(p).map(b => b.message).join('\n'); assert.match(say(scene([[0, 'calm'], [1, 'double-take']])), /what is it about/); assert.match(say(scene([[0, 'calm'], [1, 'double-take', 1, { on: 'cup' }], [2, 'joy']])), /takes 2\.6 s and has 1\.0/); assert.match(say(scene([[0, 'offendd']])), /no feeling "offendd".*brave-face.*double-take/); assert.match(say(scene([[0, 'joy', 1, { face: { nose: 1 } }]])), /no muscle "nose"/); assert.match(say(scene([[0, 'calm'], [1, 'double-take', 1, { on: 'dog' }]])), /looks at "dog"/);
});
test('the linter says when a head is too small for what it feels', () => {
  const say = (mood, cam, dur = 4) => Play.review([{ id: 'a', dur, pictures: [scene(mood, {}, cam)] }]).map(r => `${r.level} ${r.message} | ${r.fix}`).join('\n'), wide = { at: [0, 2, 0], dist: 40, fov: 30 };
  assert.match(say([[0, 'calm'], [1, 'shame']], { ...wide, dist: 60 }), /warn "she": shame at 1 s is played with a head of \d+ px of 1080, and it is read from 120/); assert.equal(say([[0, 'calm'], [1, 'laugh']], { ...wide, dist: 60 }), ''); assert.match(say([[0, 'calm'], [1, 'laugh']], { ...wide, dist: 120 }), /read from 60/); assert.equal(say([[0, 'calm'], [1, 'shame']], { to: 'she' }), ''); assert.match(say([[0, 'calm'], [1, 'shame']], { to: 'she', fill: .08 }), /fill/); assert.match(say([[0, 'calm'], [1, 'smile-dies']], { to: 'she' }, 2.5), /takes 3 s and has 1\.5/);
});
test('a head counted by the close-up and by the distance is the same head', () => { const w = { as: 'sulky', id: 'she' }, a = Play.headPx({ cam: { to: 'she', fill: .5 } }, w, 0, 0), high = Play.headHigh('sulky'); assert.equal(a, 540); const dist = high[0] / (540 / 1920) / 2 / Math.tan(13 * Math.PI / 180), b = Play.headPx({ cam: { at: [0, high[1], 0], dist, fov: 26, pitch: 1 } }, w, 0, 0); assert.ok(Math.abs(a - b) < 2, `${a} ${b}`); assert.equal(Play.headPx({ cam: { at: [30, 4, 0], dist: 5 } }, w, 0, 0), null); });
