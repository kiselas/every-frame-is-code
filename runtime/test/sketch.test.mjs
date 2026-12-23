// The sketch block without a browser: the lines on the clock, the staging, the bubbles, the acting, the linter's rules, the example and the template.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lintSpec, loadBlocksMeta, blockFiles } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const blocks = loadBlocksMeta(), Sketch = require('../blocks-sketch.js'), Puppets = require('../puppets.js');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const cast = { ann: 'lika', bob: 'uno' }, A = Sketch.castOf(cast);
const joke = [{ who: 'ann', text: 'I talk to my plant every day.' }, { who: 'bob', text: 'Does it help?' }, { who: 'ann', text: 'It asked for a transfer.', punch: true }];

test('the file is a recipe block: its needs exist and it adds one block', () => {
  const r = blockFiles().find(r => r.file === 'blocks-sketch.js');
  assert.deepEqual(r.blocks, ['sketch']);
  assert.ok(r.needs.indexOf('three-classic.js') < r.needs.findIndex(n => n.endsWith('three.min.js')));
});

test('lines follow one another when they have been read, and the punchline waits for the still beat', () => {
  const L = Sketch.plan({ lines: joke }, 12);
  for (const [i, l] of L.entries()) {
    assert.ok(l.up >= l.need - 1e-9, `${l.text}: up ${l.up}, needs ${l.need}`);
    assert.ok(l.need >= 1.5 && l.need >= l.text.split(' ').length / 3);
    if (i) assert.ok(l.at > L[i - 1].end, 'one bubble at a time');
  }
  assert.ok(Math.abs(L[2].at - L[1].end - Sketch.BEAT) < 1e-9);
  assert.equal(L[2].end, 12, 'the last line stays to the cut');
  assert.equal(Sketch.plan({ lines: [{ who: 'ann', text: 'Hi', at: 2 }] }, 5)[0].at, 2, 'an explicit time is kept');
  assert.deepEqual(joke[0], { who: 'ann', text: 'I talk to my plant every day.' }, 'the spec is not changed');
});

const place = (cast, lines, focus, t, dur = 12) => Sketch.stage({ W: 1080, H: 1920, rect: { x: 0, y: 0, w: 1080, h: 1920 }, zone: { x: 76, y: 192, w: 928, h: 0 }, full: true, cast, focus, lines, t, dur });
const measure = (s, size) => s.length * size * .6;                         // a wide face
test('every bubble is inside the frame\'s text zone and above both heads, for every pair, framing and time', () => {
  const names = Object.keys(Puppets.presets);
  for (const a of names) for (const b of names) {
    const pair = Sketch.castOf({ ann: a, bob: b }), lines = Sketch.plan({ lines: joke }, 12);
    for (const focus of ['two', 'ann', 'bob']) for (let t = 0; t < 12; t += .5) {
      const st = place(pair, lines, focus, t), l = lines.find(l => t >= l.at && t < l.end); if (!l) continue;
      const k = l.who === 'ann' ? 0 : 1, w = Sketch.wrap(l.text, measure, 760, st.room.h - 57), q = Sketch.bubble(st, k, w.width, w.height, 38);
      assert.ok(w.fits && w.size >= 54, `${l.text}: ${w.size} px`);
      assert.ok(q.x >= 76 && q.x + q.w <= 1004 + 1e-6 && q.y >= 192, `${a}/${b} ${focus} ${t}: ${JSON.stringify(q)}`);
      for (const h of st.heads) assert.ok(q.y + q.h < h.y0, `${a}/${b} ${focus} ${t}: the bubble covers a head`);
      const head = st.heads[k]; assert.ok(q.tail.tipX > head.x0 && q.tail.tipX < head.x1 && q.tail.tipY <= head.y0, 'the tail points at the speaker');
    }
  }
});
test('the room for text does not change during a shot, and the speaker is in the frame', () => {
  const lines = Sketch.plan({ lines: [joke[2], { who: 'bob', text: 'I see.' }] }, 8), rooms = new Set();
  for (let t = 0; t < 8; t += .25) rooms.add(JSON.stringify(place(A, lines, 'two', t).room));
  assert.equal(rooms.size, 1);
  const wide = place(A, lines, 'two', 0), punch = place(A, lines, 'two', lines[0].at + .1), answer = place(A, lines, 'two', lines[1].at + .5);
  assert.ok(punch.scale > wide.scale * 1.2, 'the camera comes closer for the punchline');
  assert.ok(answer.heads[1].x1 <= 1080 + 40 && answer.heads[0].x0 >= -40, 'both are back in the frame for the answer');
});
test('wrap: breaks after a sentence, never after a lonely letter, shrinks a long text', () => {
  assert.deepEqual(Sketch.wrap("It's me. I live here.", measure, 760, 400, { max: 96 }).lines, ["It's me.", 'I live here.']);
  assert.ok(Sketch.wrap('one two three four five six seven eight nine ten', measure, 760, 300).size < 78);
  assert.equal(Sketch.wrap('incomprehensibilities '.repeat(9), measure, 500, 200).fits, false);
});

test('acting: the same time gives the same pose, the speaker\'s mouth moves, the scene stops before the punchline', () => {
  const L = Sketch.plan({ lines: joke }, 12), pose = (k, t) => Sketch.poseAt(L, A, k, t);
  assert.deepEqual(pose(0, 1.3), pose(0, 1.3));
  const open = (k, from, to) => { let m = 0; for (let t = from; t < to; t += .03) m = Math.max(m, pose(k, t).mouth?.open || 0); return m; };
  assert.ok(open(0, L[0].at, L[0].end) > .4 && open(1, L[0].at, L[0].end) === 0);
  const move = (k, a, b) => ['yaw', 'lift', 'breath', 'roll'].reduce((s, c) => s + Math.abs((pose(k, a)[c] || 0) - (pose(k, b)[c] || 0)), 0);
  const p = L[2].at;
  for (const k of [0, 1]) { assert.ok(move(k, p - .5, p - .25) < 1e-6, 'still'); assert.ok(move(k, .1, .35) > .01, 'alive'); }
  assert.ok(pose(0, 0).yaw > 0 && pose(1, 0).yaw < 0, 'they look at each other');
});
test('every reaction works on both sides and stays finite', () => {
  for (const act of [...Object.keys(Sketch.ACTS), 'smug']) {
    const L = Sketch.plan({ lines: [{ who: 'ann', text: 'One two three.', act, react: act }] }, 4);
    for (const k of [0, 1]) for (let t = 0; t <= 4; t += .2) for (const [c, v] of Object.entries(Sketch.poseAt(L, A, k, t))) if (c !== 'mouth') assert.ok(Number.isFinite(v), `${act}.${c}`);
  }
  const L = Sketch.plan({ lines: [{ who: 'bob', text: 'Your password has expired.', react: 'viewer' }] }, 5);
  assert.ok(Math.abs(Sketch.poseAt(L, A, 0, 2).yaw) < .1, 'the listener looks at the viewer');
});
test('the mouth of a line is a track of speech.js, also in Cyrillic', () => {
  for (const text of ['Password?', 'Пароль устарел.', '...']) { const m = Sketch.mouthTrack(text, 1); assert.ok(m.duration <= 1 && m.cues.every(c => c.end <= m.duration + 1e-9)); assert.equal(m.cues.length > 0, text !== '...'); }
});

// ---------------------------------------------------------------- the linter
const example = read('examples/sketch/spec.json'), lint = s => lintSpec(s, { blocks });
const changed = fn => { const s = structuredClone(example); fn(s); return lint(s); };
const pic = (s, i) => s.shots[i].picture;
test('the example lints with no errors and no warnings', () => {
  const r = lint(example); assert.deepEqual([r.errors, r.warnings], [[], []]);
});
test('the template has only TODOs to fill, and is clean when they are filled', () => {
  const t = read('render/templates/genres/sketch.json'), r = lint(t);
  assert.ok(r.errors.length && r.errors.every(e => e.rule === 'todo'), JSON.stringify(r.errors)); assert.deepEqual(r.warnings, []);
  const filled = JSON.parse(JSON.stringify(t).replace(/TODO: first line/g, 'Name?').replace(/TODO: (?:accepts it|premise)/g, 'Fine').replace(/TODO(?:: [^"|]*)?/g, 'It is all right now'));
  const f = lint(filled); assert.deepEqual([f.errors, f.warnings], [[], []]);
});
test('the genre card', () => {
  const has = (r, level, rule, text) => assert.ok(r[level].some(f => f.rule === rule && text.test(f.message)), `${rule} ${text}: ${JSON.stringify(r[level])}`);
  has(changed(s => s.shots.forEach(x => { x.picture = { block: 'type', lines: [{ text: 'HI' }] }; })), 'errors', 'genre-card', /no sketch block/);
  has(changed(s => s.shots.forEach(x => x.picture.lines.forEach(l => { l.who = 'lock'; }))), 'errors', 'genre-card', /only one/);
  has(changed(s => { delete pic(s, 3).lines[0].punch; }), 'errors', 'genre-card', /punchline/);
  has(changed(s => { s.shots[2].beats = 5; }), 'errors', 'sketch-read', /takes/);
  has(changed(s => { pic(s, 2).lines[0].text = 'one two three four five six seven eight nine ten eleven'; }), 'errors', 'sketch-line', /11 words/);
  has(changed(s => { pic(s, 1).lines[0].who = 'nobody'; }), 'errors', 'sketch', /not in the cast/);
  has(changed(s => { pic(s, 1).lines[0].act = 'moonwalk'; }), 'errors', 'sketch', /unknown act/);
  has(changed(s => { pic(s, 1).set = 'volcano'; }), 'errors', 'sketch', /unknown set/);
  has(changed(s => { pic(s, 1).cast = { owner: 'kai' }; }), 'errors', 'sketch', /exactly two/);
  has(changed(s => { pic(s, 1).cast = { lock: 'uno', owner: 'kai' }; }), 'warnings', 'sketch-scene', /differs/);
  has(changed(s => { pic(s, 4).lines[0].text = 'Your password has just expired again, my friend.'; }), 'warnings', 'genre-card', /last line/);
});
