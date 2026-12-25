// Whole characters without a browser (48-scene.md): the moves on the floor, the stagings, the script on its clock, the cameras, the shared scene of a film, the linter.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lintSpec, loadBlocksMeta, blockFiles } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const Stage = require('../blocks-stage.js'), Figure = require('../figure.js'), Staging = require('../staging.js'), Sketch = require('../blocks-sketch.js'), Timing = require('../timing.js'), Styles = require('../styles.js');
const { CAST, HOLDS } = require('../cast.js'), { SETS } = require('../sets.js'), Puppets = require('../puppets.js');
const blocks = loadBlocksMeta(), example = JSON.parse(fs.readFileSync(path.join(root, 'examples/wet-floor/spec.json'), 'utf8')), copy = o => JSON.parse(JSON.stringify(o));
const cast = { bob: 'guard', ann: 'cashier' }, finite = o => Object.entries(o).every(([k, v]) => k === 'u' || typeof v !== 'number' || Number.isFinite(v));

test('every move keeps the body on the floor and ends where it says', () => {
  const size = Figure.sizes(Stage.compile({ cast }).cast[0].profile);
  for (const [name, m] of Object.entries(Figure.MOVES)) {
    const T = Figure.timeline({ x: 0, z: 0, face: 0 }, [{ at: .5, move: name, ...(m.travel ? { to: [3, 1] } : {}) }]);
    for (let t = 0; t < 4; t += .05) { const q = T.at(t); assert.ok(finite(q) && finite(q.pose), `${name} at ${t}`); const j = Figure.joints(q.pose, size, q, 0); assert.ok(j.head.every(Number.isFinite) && j.head[1] > .2 && j.head[1] < 14, `${name}: the head is at ${j.head[1]}`); }
    if (m.travel) { const q = T.at(9); assert.ok(Math.abs(q.x - 3) < .7 && Math.abs(q.z - 1) < .7, `${name} arrives at ${q.x}, ${q.z}`); }
  }
});
test('a fall lands when it says, and the held thing, the camera and the sound know it', () => {
  const p = { cast, set: 'supermarket', acts: [{ who: 'bob', do: 'slip', at: 1 }] }, b = Stage.compile(p), h = b.hits[0];
  assert.equal(b.hits.length, 1); assert.ok(h.t > 1.3 && h.t < 2);
  assert.ok(Stage.bodyAt(b, 0, h.t).head[1] < Stage.bodyAt(b, 0, .9).head[1] - 1, 'the head comes down');
  const s = Stage.sounds(p, 4).find(e => e.kind === 'impact'); assert.ok(Math.abs(s.at - h.t) < .05, 'the impact is on the landing');
  assert.equal(Stage.sounds({ ...p, from: 2.5 }, 2).filter(e => e.kind === 'impact').length, 0, 'a shot after the fall is silent');
  assert.ok(Math.abs(Stage.sounds({ ...p, from: 1, speed: .5 }, 4).find(e => e.kind === 'impact').at - (h.t - 1) / .5) < .05, 'slow motion moves the sound');
});
test('the clock never runs back, the landing holds the time and a freeze stops it', () => {
  const p = { cast, acts: [{ who: 'bob', do: 'slip', at: 1 }] }, b = Stage.compile(p); let was = -1;
  for (let t = 0; t < 5; t += 1 / 60) { const u = Stage.clock(p, b, t); assert.ok(u >= was - 1e-9 && u <= t + 1e-9); was = u; }
  const q = { ...p, freeze: { at: .5, hold: 1 } }; assert.equal(Stage.clock(q, b, 1.2), .5); assert.ok(Math.abs(Stage.clock(q, b, 1.8) - .8) < 1e-9);
});
test('every place has a staging, every staging has room for four and a camera that sees them', () => {
  for (const set of Object.keys(SETS)) assert.ok(Staging.STAGINGS[Staging.HOME[set] || 'stand'], set);
  for (const [name, S] of Object.entries(Staging.STAGINGS)) {
    assert.ok(S.doc && S.spots.length >= 2, name); const b = Stage.compile({ cast: { a: 'guard', b: 'cashier', c: 'granny', d: 'kai' }, staging: name, acts: [] });
    for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { const A = Stage.bodyAt(b, i, 0), B = Stage.bodyAt(b, j, 0); assert.ok(Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) > 1.4, `${name}: ${i} stands in ${j}`); }
  }
});
test('every shot and every camera move gives a finite camera outside the heads', () => {
  const p = { cast, set: 'supermarket', acts: [{ who: 'bob', do: 'walk', to: [-1, 2] }, { who: 'bob', say: 'Good evening' }, { who: 'bob', do: 'trip' }] }, b = Stage.compile(p);
  for (const shot of Object.keys(Stage.SHOTS)) for (const move of [undefined, ...Object.keys(Stage.CAMERA_MOVES)]) for (const t of [0, 1.5, 4]) {
    const u = Stage.clock(p, b, t), v = Stage.cameraAt({ ...p, camera: { shot, move, on: 'bob' } }, b, t, 5, u, 9 / 16, {});
    assert.ok([...v.pos, ...v.look, v.fov, v.dist].every(Number.isFinite), `${shot} ${move}`); assert.ok(v.pos[1] > -1.2, `${shot} ${move}: the camera is under the floor`);
  }
});
test('the ready characters act in words the kit knows', () => {
  const acts = new Set(Object.keys(Sketch.ACTS)); assert.ok(acts.size > 10);
  for (const [id, c] of Object.entries(CAST)) { if (c.holds) assert.ok(HOLDS[c.holds], `${id} holds ${c.holds}`); assert.ok(Sketch.castOf({ a: id, b: 'kai' })); for (const w of Object.values(c.manner || {})) if (typeof w === 'string') assert.ok(acts.has(w), `${id}: ${w}`); }
});
test('a line is said to the audience, and nobody waits in the picture before the entrance', () => {
  const b = Stage.compile({ cast, staging: 'stand', start: { bob: 'off-right', ann: { x: -2, z: 0, face: 0 } }, acts: [{ who: 'ann', say: 'Quiet evening' }, { who: 'bob', do: 'walk', to: [1, 3] }, { who: 'bob', do: 'turn', face: 180 }, { who: 'bob', say: 'Look over here' }] }), l = b.says[1];
  assert.ok(b.enters[0] > 1 && b.enters[1] === -Infinity); assert.ok(Math.abs(Stage.bodyAt(b, 0, l.at + 1).face) < 75, String(Stage.bodyAt(b, 0, l.at + 1).face));
});
test('mistakes are named', () => {
  const say = (p, re) => assert.ok(Stage.problems({ cast, ...p }).some(x => re.test(x.message)), `${re}: ${JSON.stringify(Stage.problems({ cast, ...p }))}`);
  say({ acts: [{ who: 'eve', do: 'slip' }] }, /eve/); say({ acts: [{ who: 'bob', do: 'moonwalk' }] }, /moonwalk/); say({ staging: 'volcano' }, /volcano/); say({ set: 'volcano' }, /volcano/); say({ camera: 'drone' }, /drone/); say({ acts: [{ who: 'bob', do: 'walk' }] }, /to/);
  assert.deepEqual(Stage.problems({ cast, acts: [{ who: 'bob', do: 'slip' }] }), []);
});
test('one scene for the film: shots without a block film it, a sketch takes the place, others are left alone', () => {
  const s = Timing.staged({ scene: { set: 'yard', cast, acts: [], light: 'night' }, shots: [{ id: 'a' }, { id: 'b', picture: { camera: 'close', light: 'day' } }, { id: 'c', picture: { block: 'sketch', lines: [] } }, { id: 'd', picture: [{ block: 'bars' }] }] });
  assert.equal(s.shots[0].picture.block, 'scene'); assert.deepEqual([s.shots[1].picture.set, s.shots[1].picture.camera, s.shots[1].picture.light], ['yard', 'close', 'day']);
  assert.equal(s.shots[2].picture.set, 'yard'); assert.equal(s.shots[2].picture.acts, undefined); assert.deepEqual(s.shots[3].picture, [{ block: 'bars' }]);
  const plain = { shots: [{ id: 'a' }] }; assert.equal(Timing.staged(plain), plain);
});
test('shots go on from one another, and a replay does not move the clock', () => {
  const S = x => ({ block: 'scene', ...x }), f = Timing.follow([S({}), S({ from: 1, speed: .25 }), S({}), S({ speed: 2 }), S({})], [3, 4, 2, 1, 1]).map(p => p.from);
  assert.deepEqual(f, [0, 1, 3, 5, 7]);
});
test('a fall forwards or backwards goes to the side, and not into the neighbour or the table', () => {
  for (const set of Object.keys(SETS)) for (const who of ['a', 'b']) for (const move of ['trip', 'topple', 'launch']) {
    const b = Stage.compile({ cast: { a: 'courier', b: 'granny' }, set, acts: [{ who, do: move, at: .5 }] }), k = who === 'a' ? 0 : 1, f = Stage.bodyAt(b, k, 3).face;
    assert.ok(Math.abs(Math.sin(f * Math.PI / 180)) > .75, `${set}, ${who} ${move}: ${f.toFixed(0)} degrees`);
  }
  const own = Stage.compile({ cast: { a: 'kai' }, acts: [{ who: 'a', do: 'topple', face: 0, at: .5 }] }); assert.ok(Math.abs(Stage.bodyAt(own, 0, 3).face) < 1);
});
test('a close picture sees the face: nobody stands in front of it, and who has got up turns round to speak', () => {
  const p = { cast: { ann: 'granny', bob: 'courier' }, set: 'yard', start: { bob: 'off-right' }, acts: [{ who: 'bob', do: 'run', to: 'front' }, { who: 'bob', do: 'slip' }, { who: 'bob', do: 'getup' }, { who: 'bob', say: 'It is fine' }, { who: 'ann', say: 'Third today', punch: true }] };
  const b = Stage.compile(p), l = b.says[1], bob = Stage.bodyAt(b, 1, b.says[0].at + .6), near = d => ((d + 180) % 360 + 360) % 360 - 180; assert.ok(Math.abs(near(bob.face)) < 62, `bob speaks at ${near(bob.face)}`);
  const gap = camera => { const v = Stage.cameraAt({ ...p, camera, from: l.at }, b, .5, 2, l.at + .5, 9 / 16), q = Stage.bodyAt(b, 1, l.at + .5).head, d = [0, 2].map(i => v.look[i] - v.pos[i]), n = Math.hypot(...d); return Math.abs((q[0] - v.pos[0]) * d[1] - (q[2] - v.pos[2]) * d[0]) / n; };
  assert.ok(gap({ shot: 'close', on: 'ann' }) > 2, 'the camera steps aside'); assert.ok(gap({ shot: 'close', on: 'ann', az: 5 }) < 2, 'an angle of your own is kept');
});
test('mistakes that drew a wrong picture in silence have a name', () => {
  const said = f => { const s = copy(example); f(s); return lintSpec(s, { blocks }).errors.map(e => e.message).join(' | '); }, P = s => s.shots[1].picture;
  for (const [re, f] of [[/anchor/, s => { s.scene.acts[0].at = { $beat: 2 }; }], [/two numbers/, s => { s.scene.acts[0].to = [1, 0, 2]; }], [/not in the cast/, s => { s.scene.start.bob = 'left'; }], [/unknown pose/, s => { s.scene.start.boy = { x: 1, z: 1, pose: 'zzz' }; }], [/no mark/, s => { s.scene.start.boy = 'left-off'; }],
    [/nobody of that name/, s => { s.scene.acts[8].look = 'nobody'; }], [/"amount" is a number/, s => { P(s).camera = { shot: 'close', on: 'boy', amount: 'big' }; }], [/follow one another/, s => { P(s).camera = [{ shot: 'wide', at: 2 }, { shot: 'close', at: 1 }]; }], [/"freeze" is/, s => { P(s).freeze = true; }], [/"from" is/, s => { P(s).from = -3; }]]) assert.match(said(f), re);
});
test('the example is clean, and the linter sees a cut line and a hidden fall', () => {
  const lint = s => lintSpec(s, { blocks }), r = lint(example); assert.deepEqual([r.errors, r.warnings], [[], []]);
  const cut = copy(example); cut.shots.find(s => s.id === 'bag').beats = 2; assert.ok(lint(cut).errors.some(e => e.rule === 'scene-read'));
  const lost = copy(example); lost.shots.find(s => s.id === 'again').picture.from = 2.6; lost.shots[0].beats = 5; assert.ok(lint(lost).warnings.concat(lint(lost).errors).some(e => /scene/.test(e.rule)));
  const typo = copy(example); typo.scene.acts[1].do = 'fly'; assert.ok(lint(typo).errors.some(e => e.rule === 'scene' && /fly/.test(e.message)));
});
test('the block is a recipe, and a mixture reaches it', () => {
  assert.deepEqual(blockFiles().find(r => r.file === 'blocks-stage.js').blocks, ['scene']);
  const v = Styles.vary({ scene: {}, shots: [{ picture: { block: 'scene' } }] }, { light: 'night', finish: 'clay' }).shots[0].picture; assert.deepEqual([v.light, v.finish], ['night', 'clay']);
});
test('the template has only TODOs to fill, with every ready character in every place', () => {
  const t = JSON.parse(fs.readFileSync(path.join(root, 'render/templates/genres/sketch-scene.json'), 'utf8')), r = lintSpec(t, { blocks });
  assert.ok(r.errors.length && r.errors.every(e => e.rule === 'todo'), JSON.stringify(r.errors)); assert.deepEqual(r.warnings, []);
  const names = Object.keys(CAST), full = JSON.parse(JSON.stringify(t).replace(/TODO: premise/, 'QUIET').replace(/TODO(?:: [^"|]*)?/g, 'It is fine'));
  Object.keys(SETS).forEach((set, i) => { const s = copy(full); s.scene.set = set; s.scene.cast = { ann: names[i % names.length], bob: names[(i + 3) % names.length] }; const f = lintSpec(s, { blocks }); assert.deepEqual([f.errors, f.warnings], [[], []], `${set}: ${JSON.stringify(s.scene.cast)}`); });
});
test('new.mjs puts a sketch together from the pieces, and names a wrong one', async () => {
  const { spawnSync } = await import('node:child_process'), os = await import('node:os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-')), run = (...a) => spawnSync(process.execPath, [path.join(root, 'render/new.mjs'), ...a, '--dir', dir], { encoding: 'utf8' });
  try {
    const ok = run('joke', '--genre', 'sketch', '--look', 'scene', '--cast', 'nurse,plumber', '--set', 'clinic', '--staging', 'sofa', '--mix', 'old-tape'); assert.equal(ok.status, 0, ok.stderr);
    const s = JSON.parse(fs.readFileSync(path.join(dir, 'joke/spec.json'), 'utf8')); assert.deepEqual([Object.values(s.scene.cast), s.scene.set, s.scene.staging, s.style.mix], [['nurse', 'plumber'], 'clinic', 'sofa', 'old-tape']);
    assert.equal(run('talk', '--genre', 'sketch', '--cast', 'granny,janitor', '--set', 'yard').status, 0); assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'talk/spec.json'), 'utf8')).shots.every(x => x.picture.set === 'yard' && Object.values(x.picture.cast)[1] === 'janitor'));
    const bad = run('no', '--genre', 'sketch', '--cast', 'nurse,king'); assert.equal(bad.status, 1); assert.match(bad.stderr, /king[\s\S]*cashier/); assert.ok(!fs.existsSync(path.join(dir, 'no')));
    const list = run('--pieces').stdout; for (const n of ['granny', 'escalator', 'topple', 'cctv', 'felt-evening', 'housing']) assert.ok(list.includes(n), n);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
