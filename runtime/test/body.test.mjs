// The common skeleton (64-body.md) and the drawn people who live on it (65-drawn.md)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { lintSpec } from '../../render/spec-lib.mjs';
const need = createRequire(import.meta.url), Body = need('../body.js'), Play = need('../blocks-play.js'), Drawn = need('../drawn.js'), Block = need('../blocks-drawn.js'), Blocks = need('../blocks.js'), Styles = need('../styles.js');
const words = o => Object.keys(o), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), read = n => fs.readFileSync(new URL('../../' + n, import.meta.url), 'utf8');
// three very different bodies: an ordinary one, a child with a big head, a stout one on short legs
const FORMS = { plain: Body.form(), kid: Body.form({ ...Drawn.PEOPLE.kid.body }), boss: Body.form({ ...Drawn.PEOPLE.boss.body }) };

test('every stance, walk and gesture passes its own check on every body', () => {
  for (const [who, form] of Object.entries(FORMS)) {
    const clean = (name, script, start) => assert.deepEqual(Body.compile(script, form, start).check().bad, [], `${who}: ${name}`);
    for (const g of words(Body.GESTURES)) clean(g, [[0, 'easy'], [.6, g, g === 'point' ? { at: [3, 1] } : {}]]); for (const s of words(Body.STANCES)) if (s !== 'seat') clean(s, [[0, s], [6, 'easy']]);
    for (const m of words(Body.MANNERS)) clean('walk ' + m, [[0, 'easy'], [.5, 'walk', { to: [0, 6], manner: m }]]); clean('sit', [[0, 'easy'], [.5, 'sit'], [3, 'rise']]); clean('turn', [[0, 'easy'], [.5, 'turn', { face: 170 }]]);
  }
});
test('a foot on the floor does not move, and a leg keeps its length', () => {
  const b = FORMS.plain, B = Body.compile([[0, 'easy'], [.4, 'walk', { to: [3, 5] }]], b); let was = null, planted = 0;
  for (let t = 0; t < B.end + .5; t += 1 / 60) { const j = Body.joints(B.at(t), b); for (const s of ['L', 'R']) { const l = far(j['hip' + s], j['knee' + s]) + far(j['knee' + s], j['ankle' + s]); assert.ok(Math.abs(l - b.leg) < .03 * b.leg, `the leg is ${l} at ${t}`); if (was && j['ankle' + s][1] < .012 && was['ankle' + s][1] < .012) { planted++; assert.ok(far(j['ankle' + s], was['ankle' + s]) < .03, `the foot slides at ${t}`); } } was = j; }
  assert.ok(planted > 60); const end = B.at(B.end + .5); assert.ok(far([end.x, end.z], [3, 5]) < .1);
});
test('the same second gives the same body, in any order', () => { const B = Body.of([[0, 'easy'], [1, 'explain'], [4, 'walk', { to: [2, 0] }]], FORMS.plain), a = JSON.stringify(B.at(2.3)); B.at(5); B.at(.1); assert.equal(JSON.stringify(B.at(2.3)), a); });
test('a script may begin long before the shot: a film cuts from one body to another in the middle of a walk', () => { const s = [[-20, 'walk', { to: [0, 4] }], [1, 'bow']], c = Body.compile(s, FORMS.plain, {}); assert.deepEqual(c.check().bad, []); assert.ok(Math.abs(c.at(0).z - 4) < .1); });
test('a wrong word is named together with the right ones', () => { const run = (...s) => () => Body.compile(s, FORMS.plain); assert.throws(run([0, 'moonwalk']), /nobody can "moonwalk" \(easy/); assert.throws(run([0, 'easy'], [1, 'walk', { to: [1, 1], manner: 'swimming' }]), /nobody walks "swimming" \(plain/); assert.throws(run([2, 'easy'], [1, 'nod']), /back in time/); });
test('a figure and a person get the same body in their own words', () => { const s = Body.of([[0, 'easy'], [.5, 'wave']], FORMS.plain).at(1.6); for (const f of [Body.toFigure, Body.toPerson]) { const q = f(s, FORMS.plain); for (const [k, v] of Object.entries(q)) for (const x of [v].flat(3)) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${f.name}: ${k}`); } });

const film = (picture, dur = 3) => ({ id: 'x', title: 'X', lang: 'en', genre: 'remake', thesis: 'One sentence about it.', hook: 'What?', format: { W: 1080, H: 1080, FPS: 30 }, tempo: 120, voice: null, style: { mix: 'cut-paper' }, hud: { kind: 'none' }, shots: [{ id: 'a', dur, in: 'cut', picture }] });
const told = (picture, dur) => { const r = lintSpec(film(picture, dur)); return [...r.errors.map(q => ['error', q]), ...r.warnings.map(q => ['warn', q])].filter(([, q]) => ['play', 'drawn'].includes(q.rule)).map(([l, q]) => `${l} ${q.message}`).join('\n'); };
test('the linter reads the scripts of bodies in both blocks', () => {
  for (const [block, as] of [['play', 'biker'], ['drawn', 'clerk']]) {
    const say = (body, more = {}, dur) => told({ block, who: [{ as, body, ...more }] }, dur); assert.equal(say([[0, 'easy'], [.3, 'shrug']]), '', block); assert.match(say([[0, 'levitate']]), /error.*nobody can "levitate"/s); assert.match(say([[0, 'easy'], [1, 'walk', { to: 'nobody' }]]), /error.*called "nobody"/s);
    assert.match(say([[0, 'easy'], [1.6, 'bow']], {}, 2), /warn.*"bow" at 1\.6 s needs until/s); assert.equal(say([[0, 'easy'], [1.6, 'bow']], { cut: true }, 2), '');
  }
  assert.match(told({ block: 'play', who: [{ as: 'corgi', body: [[0, 'easy']] }] }), /has no body/); assert.match(told({ block: 'play', who: [{ as: 'biker', do: 'walk', body: [[0, 'easy']] }] }), /move the same legs/); assert.match(told({ block: 'drawn', way: 'oil', who: [{ as: 'clerk' }] }), /unknown way of drawing "oil"/);
});
test('drawn: every person stands, and every parameter has a word about it', () => {
  for (const [n, d] of Object.entries(Drawn.PEOPLE)) { assert.ok(d.doc, n); const [q] = Block.castOf({ who: [{ as: n, body: [[0, 'easy'], [.5, 'laugh']] }] }, 0); assert.deepEqual(q.body.check().bad, [], n); }
  for (const [n, p] of Object.entries(Blocks.get ? Blocks.get('drawn').params : {})) assert.ok(p.doc, n); assert.deepEqual(words(Drawn.WAYS).sort(), ['paper', 'pencil', 'shadow']);
});
test('drawn: a hinge keeps the length of its bones as far as card can, and does not jump', () => {
  let was = null; for (let i = 0; i <= 80; i++) { const c = [Math.cos(i * .05) * 1.2, -Math.sin(i * .05) * .9], e = Drawn.hinge([0, 0], c, [.4, -.6], .7, .7); assert.ok(e.every(Number.isFinite)); if (was) assert.ok(far(e, was) < .25, `the elbow jumps at ${i}`); was = e; }
});
test('three mixtures draw: the way of drawing comes with them', () => { const b = { shots: [{ picture: { block: 'drawn', who: [] } }] }; for (const [m, way] of [['cut-paper', 'paper'], ['sketchbook', 'pencil'], ['shadow-theatre', 'shadow']]) assert.equal(Styles.vary(b, Styles.MIXES[m], true).shots[0].picture.way, way); });
test('the chapters name everything there is', () => {
  const a = read('64-body.md'), b = read('65-drawn.md'), looks = read('46-looks.md'); for (const [k, o] of Object.entries({ HANDS: Body.HANDS, STANCES: Body.STANCES, MANNERS: Body.MANNERS, GESTURES: Body.GESTURES, MOVES: Body.MOVES })) for (const n of words(o)) assert.ok(a.includes('`' + n + '`'), `64-body.md: ${k} ${n}`);
  for (const k of ['PEOPLE', 'PLACES', 'HELD', 'WAYS']) for (const n of words(Drawn[k])) assert.ok(b.includes('`' + n + '`'), `65-drawn.md: ${n}`); for (const m of words(Styles.MIXES)) assert.ok(looks.includes('`' + m + '`'), `46-looks.md: ${m}`);
});
