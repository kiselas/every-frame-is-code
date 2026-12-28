// Two bodies that touch (66-together.md): in numbers, before anything is drawn
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { lintSpec } from '../../render/spec-lib.mjs';
const need = createRequire(import.meta.url), Together = need('../together.js'), Body = need('../body.js'), Drawn = need('../drawn.js'); need('../blocks-play.js'); need('../blocks-drawn.js');
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), form = n => Body.form(Drawn.PEOPLE[n].body || {}), pair = (a, b, acts, more = {}) => Together.plan([{ id: 'a', body: form(a), start: { x: -2.6, face: 60, seed: 1, until: 12 }, ...more.a }, { id: 'b', body: form(b), start: { x: .8, face: -20, seed: 2, until: 12 }, ...more.b }], acts);
const act = (is, more) => ({ at: 4.6, is, who: 'a', to: 'b', ...(Together.ACTS[is].go ? { go: is === 'pull' ? [-4, 1.5] : [3.5, 2] } : {}), ...more });

// equals, a tall one with a child, a child with a tall one, a stout one with a small one: every act has to hold for all of them
for (const [a, b] of [['clerk', 'lady'], ['builder', 'kid'], ['kid', 'lady'], ['boss', 'granny']]) test(`every act is clean between ${a} and ${b}: the hands reach, nobody goes into anybody, nothing jumps`, () => {
  for (const is of Together.NAMES) { const p = pair(a, b, [act(is)]); assert.deepEqual([...p.problems.map(q => q.message), ...p.check().bad], [], is); }
});
test('nobody is where they are not: before the contact the two do not touch, in it they do', () => {
  for (const is of Together.NAMES) { const p = pair('clerk', 'lady', [act(is)]), t = q => Math.max(p.at(0, q).touch, p.at(1, q).touch); assert.equal(t(1), 0, is); assert.ok(t(4.65) > .9, is); assert.ok(t(11.5) < .01, is); }
});
test('hand in hand they walk with one step, and the hands stay in each other', () => {
  for (const [a, b] of [['clerk', 'lady'], ['builder', 'kid']]) { const p = pair(a, b, [act('hands', { go: [5, 3] })]), c = p.contacts[0], walk = i => p.script(i).filter(q => q[1] === 'walk').pop()[2]; assert.equal(walk(0).steps, walk(1).steps); assert.equal(walk(0).beat, walk(1).beat); assert.notEqual(walk(0).lead, walk(1).lead, 'the inner feet go together'); let n = 0;
    for (let t = c.at + .1; t < c.at + c.hold - .1; t += .05, n++) { const A = p.joints(0, t), B = p.joints(1, t), d = Math.min(...['L', 'R'].flatMap(x => ['L', 'R'].map(y => far(A['wrist' + x], B['wrist' + y])))); assert.ok(d < .2, `${a} and ${b}: the hands are ${d.toFixed(2)} apart at ${t.toFixed(2)}`); } assert.ok(n > 40); }
});
test('a push moves the one who is pushed, as far as it is strong, and not the one who pushes', () => {
  const away = force => { const p = pair('clerk', 'lady', [act('push', { force })]), at = (i, t) => { const s = p.at(i, t); return [s.x, s.z]; }; assert.ok(far(at(1, 4.5), at(1, 4.6)) < .02, 'nobody flies before they are touched'); assert.ok(far(at(0, 4.5), at(0, 6)) < .1); return far(at(1, 4.6), at(1, 6.4)); };
  const [little, some, much] = [.3, 1, 1.6].map(away); assert.ok(little < .1 && some > 1 && much > some * 1.4, `${little} ${some} ${much}`);
});
test('a frame does not depend on the frames before it', () => { const make = () => pair('builder', 'granny', [act('hug'), act('push', { at: 9 })]), p = make(), q = make(); for (const t of [11, 9.05, 4.7, 9.1, 2]) q.at(0, t); for (const t of [2, 4.7, 9.05, 9.1]) for (const i of [0, 1]) assert.equal(JSON.stringify(p.at(i, t)), JSON.stringify(q.at(i, t))); });
test('one act after another, and names in a script mean where somebody is by then', () => {
  const p = pair('clerk', 'lady', [act('shake', { at: 4 }), act('arm', { at: 7.4, go: [4, 2] })]); assert.deepEqual([...p.problems, ...p.check().bad], []);
  const goes = where => { const q = where && where('b', 10); return [[0, 'easy'], ...(q ? [[10, 'walk', { to: [q[0], q[2]] }]] : [])]; }, r = Together.plan([{ id: 'c', body: form('kid'), script: goes, start: { x: -4, z: 3, until: 19 } }, { id: 'a', body: form('clerk'), start: { x: -2, face: 60 } }, { id: 'b', body: form('lady'), start: { x: .6 } }], [act('push', { force: 1.6 })]), b = r.at(2, 10), c = r.at(0, 18.5); assert.ok(b.x > 1.5, 'she was pushed'); assert.ok(far([b.x, b.z], [c.x * r.people[0].k, c.z]) < .3, 'the child comes to where she is now');
});
test('the way to somebody on the other side goes round them', () => { const p = pair('clerk', 'lady', [act('pull', { at: 6, go: [5, .3] })]); let low = 9; for (let t = 0; t < 6; t += .05) { const a = p.at(0, t), b = p.at(1, t); low = Math.min(low, far([a.x, a.z], [b.x, b.z])); } assert.ok(low > .6, `they pass at ${low.toFixed(2)}`); assert.deepEqual(p.check().bad, []); });
test('a size and a seat are respected', () => { const p = pair('clerk', 'kid', [act('hug')], { b: { size: .7 } }); assert.deepEqual(p.check().bad, []); const q = pair('clerk', 'granny', [act('pat')], { b: { script: [[0, 'seat']], start: { x: .8, face: -60, seat: 1.1, until: 12 } } }); assert.ok(far([q.at(1, 0).x, q.at(1, 0).z], [q.at(1, 5).x, q.at(1, 5).z]) < .05, 'who sits stays'); });
test('two who touch are one drawing: an arm goes in front of one and behind the other', () => {
  const said = [], pen = { group: (n, z, L) => said.push(...L.map(q => n + ':' + q.id)) }, one = (name, z, arms) => ({ name, z, pts: [], L: [...arms, { id: name + 'trunk', z: z + .1 }] }), at = n => said.indexOf(n);
  Drawn.entwine(pen, one('a', 0, [{ id: 'arm', z: .4, limb: .6, mine: true }, { id: 'far', z: -.4, limb: -.5, mine: false }]), one('b', .2, [{ id: 'arm', z: .7, limb: -.3, mine: true }]));
  assert.ok(at('a:far') < at('a:atrunk') && at('a:atrunk') < at('b:btrunk') && at('b:btrunk') < at('a:arm'), said.join(' ')); assert.ok(at('b:arm') < at('b:btrunk'));
});
const film = (picture, dur) => ({ id: 'x', title: 'X', lang: 'en', genre: 'remake', thesis: 'One sentence about it.', hook: 'What?', format: { W: 1080, H: 1080, FPS: 30 }, tempo: 120, voice: null, style: { mix: 'cut-paper' }, hud: { kind: 'none' }, shots: [{ id: 'a', dur, in: 'cut', picture }] }), told = (picture, dur = 7) => { const r = lintSpec(film(picture, dur)); return [...r.errors.map(q => 'error ' + q.message), ...r.warnings.filter(q => ['play', 'drawn'].includes(q.rule)).map(q => 'warn ' + q.message)].join('\n'); };
test('the linter reads the acts in both blocks, and nobody needs a "body" for them', () => {
  for (const [block, a, b] of [['play', 'wife', 'man-blue'], ['play', 'cashier', 'klodik'], ['drawn', 'clerk', 'lady']]) {
    const say = (o, dur) => told({ block, who: [{ as: a, id: 'a', x: -2 }, { as: b, id: 'b', x: .8 }], acts: [{ at: 3, is: 'hug', who: 'a', to: 'b', ...o }] }, dur); assert.equal(say({}), '', a); assert.match(say({ is: 'tickle' }), /error.*"tickle"/); assert.match(say({ to: 'eve' }), /error.*"eve"/); assert.match(say({ at: .6 }), /warn "hug" at 0\.6 s: "a" needs/); assert.match(say({ is: 'arm', go: [9, 3] }, 4), /warn.*"walk".*the shot ends/);
  }
  assert.match(told({ block: 'play', who: [{ as: 'corgi', id: 'a' }, { as: 'wife', id: 'b', x: 2 }], acts: [{ at: 3, is: 'hug', who: 'a', to: 'b' }] }), /error.*has no body/);
});
test('every act is in the chapter', () => { const text = fs.readFileSync(new URL('../../66-together.md', import.meta.url), 'utf8'); for (const n of Together.NAMES) assert.ok(text.includes('`' + n + '`'), n); });
