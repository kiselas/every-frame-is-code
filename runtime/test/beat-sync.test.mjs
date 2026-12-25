// A film that follows a track (41-beat-sync.md): the beat map on tracks whose beats are known, the grid in film seconds, the timing and the anchors on it,
// the report of what misses its beat, the lint rules, the example. No ffmpeg and no browser, except the last test, which needs ffmpeg and skips without it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beatMap, decodePCM } from '../../render/audio-analysis.mjs';
import { gridOf, parseSync, syncLine, syncReport } from '../../render/beat-sync.mjs';
import { lintSpec, loadBlocksMeta } from '../../render/spec-lib.mjs';
import { clickTrack } from './fixtures/click-track.mjs';

const Timing = createRequire(import.meta.url)('../timing.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} is not within ${tol} of ${b}`);
const worst = (found, real) => Math.max(...real.map(t => Math.min(...found.map(b => Math.abs(b - t)))));

// ---------------------------------------------------------------- the beat map
const TRACKS = {
  'steady 120': [{ beats: 96, bpm: 120 }],
  'not a round number, 123.4': [{ beats: 120, bpm: 123.4 }],
  'a jump, 110 to 132': [{ beats: 48, bpm: 110 }, { beats: 64, bpm: 132 }],
  'a big jump, 90 to 140': [{ beats: 32, bpm: 90 }, { beats: 48, bpm: 140 }],
  'a glide, 100 to 130': Array.from({ length: 120 }, (_, i) => ({ beats: 1, bpm: 100 + i * .25 })),
};
for (const [name, tempo] of Object.entries(TRACKS)) {
  test(`beat map: ${name}: every beat within 15 ms, the first downbeat found`, () => {
    const { x, sr, beats } = clickTrack({ tempo }), m = beatMap(x, sr);
    const w = worst(m.beats, beats); assert.ok(w < .015, `the worst beat is ${(w * 1000).toFixed(1)} ms off`);
    assert.ok(m.beats.length <= beats.length + 2, `${m.beats.length} beats for ${beats.length}: none in between`);
    near(m.beats[m.phase], beats[0], .015, 'the first downbeat');
  });
}
test('beat map: the tempo of 123.4 is read as 123.4, over the whole minute', () => {
  const { x, sr } = clickTrack({ tempo: TRACKS['not a round number, 123.4'] }), m = beatMap(x, sr), n = m.beats.length - 1;
  near(60 * n / (m.beats[n] - m.beats[0]), 123.4, .1);
});
test('beat map: the lift is the bar where the track gets fuller; a level track has none; noise and silence have no map', () => {
  const tempo = [{ beats: 64, bpm: 118 }], lifted = clickTrack({ tempo, level: i => i < 32 ? .25 : 1 });
  assert.equal(beatMap(lifted.x, lifted.sr).lift, 8);
  const flat = clickTrack({ tempo }); assert.equal(beatMap(flat.x, flat.sr).lift, null);
  assert.equal(beatMap(new Float32Array(11025 * 2), 11025), null);
  assert.equal(beatMap(new Float32Array(11025 * 20), 11025), null, 'silence');
  let q = 3; const rnd = () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  assert.equal(beatMap(Float32Array.from({ length: 11025 * 20 }, () => rnd() * .4 - .2), 11025), null, 'noise');
});

// ---------------------------------------------------------------- the grid: exact, made by hand, with a jump of tempo at beat 16
const at = i => i <= 16 ? .5 + i * .6 : .5 + 16 * .6 + (i - 16) * .45;                      // 100 bpm, then 133.3; the first downbeat at 0.5 s
const MAP = { duration: 40, bpb: 4, phase: 0, beats: Array.from({ length: 60 }, (_, i) => at(i)), bars: [], lift: 4, hits: [{ t: at(9), s: 1.3 }, { t: at(10.5), s: 2 }, { t: at(16), s: 3 }] };
const shot = (id, o) => ({ id, claim: 'typographic', ...o });
const film = (shots, sync = 'beats', voice = null, extra = {}) => { const s = { id: 'x', voice, music: { file: 't.wav', sync }, shots, ...extra }; s.music.grid = gridOf(MAP, s, voice && voice.data); return s; };
const frame = 1 / 30;

test('sync: the forms, and errors that say what is wrong', () => {
  assert.deepEqual(parseSync('beats'), { bar: 0, on: null, shift: 0, beatsPerBar: 4 });
  assert.equal(parseSync({ bar: 'lift', on: 'drop' }).on, 'drop');
  for (const bad of ['beat', 3, { bar: -1 }, { bar: 1.5 }, { start: 3 }, { on: 7 }, { shift: .5 }, { beatsPerBar: 1 }]) assert.throws(() => parseSync(bad), /sync/);
});
test('timing: cuts land on the beats of the track before and after its tempo changes', () => {
  const s = film([shot('a', { beats: 4 }), shot('b', { beats: 8 }), shot('c', { beats: 8 }), shot('d', { beats: 4 })]), T = Timing.resolve(s, null);
  assert.equal(s.music.grid.start, .5, 'the film starts on the first downbeat, not at the start of the file');
  [4, 12, 20].forEach((b, i) => near(T.shots[i + 1].start, at(b) - .5, frame / 2 + 2e-4, `cut ${i + 1}`));
  near(T.duration, at(24) - .5, frame / 2 + 1e-9);
  // a constant tempo would be late here by more than a second
  assert.ok(Math.abs(Timing.resolve({ ...s, tempo: 100, music: null }, null).shots[3].start - (at(20) - .5)) > .5);
});
test('timing: a cut is on the frame nearest its beat, and that frame belongs to the new shot', () => {
  const T = Timing.resolve(film([shot('a', { beats: 3 }), shot('b', { beats: 5 }), shot('c', { beats: 10 }), shot('d', { beats: 6 })]), null);
  for (const [i, b] of [[1, 3], [2, 8], [3, 18]]) { const f = Math.round((at(b) - .5) * 30); assert.ok(T.shots[i].start <= f / 30 && T.shots[i].start > (f - 1) / 30, `cut ${i}`); }
});
test('timing: seconds become the nearest number of beats, at least one', () => {
  const T = Timing.resolve(film([shot('a', { dur: 1.7 }), shot('b', { dur: .1 }), shot('c', { beats: 2, hold: .5 }), shot('d', {})]), null);
  [3, 4, 7].forEach((b, i) => near(T.shots[i + 1].start, at(b) - .5, frame / 2 + 2e-4));
});
test('anchors: $beat, $bar and $hit land on the track, also across the change of tempo and in a shot that starts inside a bar', () => {
  const T = Timing.resolve(film([shot('a', { beats: 6 }), shot('b', { beats: 14 }), shot('c', { beats: 4 })]), null), b = T.shots[1], abs = a => b.start + T.anchor(1, a);
  near(abs({ $beat: 0 }), at(6) - .5, 1e-6); near(abs({ $beat: 2.5 }), at(8.5) - .5, 1e-6); near(abs({ $beat: 12 }), at(18) - .5, 1e-6);
  near(abs({ $bar: 0 }), at(8) - .5, 1e-6, 'the first downbeat after the cut'); near(abs({ $bar: 2 }), at(16) - .5, 1e-6); near(abs({ $bar: 2, off: -.1 }), at(16) - .6, 1e-6);
  near(abs({ $hit: 1 }), at(16) - .5, 1e-3, 'the strongest'); near(abs({ $hit: 2 }), at(10.5) - .5, 1e-3); near(abs({ $hit: 3 }), at(9) - .5, 1e-3);
  assert.throws(() => T.anchor(1, { $hit: 4 }), /3 strong hit/);
  assert.throws(() => T.anchor(0, { $hit: 1 }), /shot "a"/);
});
test('anchors without a track: $bar counts the bars of the constant tempo, $beat is what it was, $hit is an error', () => {
  const T = Timing.resolve({ tempo: 120, shots: [shot('a', { beats: 6 }), shot('b', { beats: 8 })] }, null);
  assert.equal(T.anchor(0, { $bar: 1 }), 2); assert.equal(T.anchor(1, { $bar: 0 }), 1); assert.equal(T.anchor(1, { $beat: 3 }), 1.5);
  assert.throws(() => T.anchor(1, { $hit: 1 }), /needs a track/);
});
test('sync.on: a shot starts on the bar that was asked for; a bar that comes too early names one that works', () => {
  const shots = [shot('a', { beats: 5 }), shot('b', { beats: 4 }), shot('drop', { beats: 8 })];
  const s = film(shots, { bar: 'lift', on: 'drop' }), T = Timing.resolve(s, null);
  near(s.music.grid.start + T.shots[2].start, at(16), frame / 2 + 2e-4);
  near(T.shots[2].start + T.anchor(2, { $bar: 1 }) + s.music.grid.start, at(20), 1e-3, 'the bars are still the bars of the track');
  assert.throws(() => film(shots, { bar: 1, on: 'drop' }), /use bar 3/);
  assert.throws(() => film(shots, { bar: 4, on: 'nope' }), /no shot "nope"/);
  assert.throws(() => film([shot('a', { dur: 2 }), shot('b', { beats: 4 })], { bar: 4, on: 'b' }), /"a" has not/);
  assert.throws(() => film(shots, { bar: 99 }), /15 bars/);
  near(film(shots, { bar: 1, shift: 2 }).music.grid.start, at(6), 1e-3, 'shift moves "one"');
});

// ---------------------------------------------------------------- a voice and a track
const VOICE = { words: [{ word: 'one', start: .1, end: .5 }, { word: 'two', start: .6, end: 2 }, { word: 'now', start: 3, end: 3.4 }, { word: 'go', start: 3.5, end: 5 }, { word: 'end', start: 5.1, end: 6 }], phrases: [{ start: .1, end: 2 }, { start: 3, end: 5 }, { start: 5.1, end: 6 }] };
const spoken = sync => { const s = { voice: { engine: 'none' }, music: { file: 't.wav', sync }, shots: [shot('a', { phrases: [0] }), shot('b', { phrases: [1] }), shot('c', { phrases: [2] })] }; s.music.grid = gridOf(MAP, s, VOICE); return s; };
test('a voice decides the cut: the beat is taken inside the pause, and never outside it', () => {
  const s = spoken('beats'), T = Timing.resolve(s, VOICE), plain = Timing.resolve({ ...s, music: null }, VOICE);
  near(T.shots[1].start, 2.4, frame / 2 + 2e-4, 'beat 4 is at 2.4 s, in the pause 2.0 .. 3.0');
  near(T.shots[2].start, plain.shots[2].start, frame / 2 + 2e-4, 'the pause 5.0 .. 5.1 holds no beat: its middle stays');
  assert.equal(T.anchor(1, { $word: 'now' }) + T.shots[1].start, 3);
  const r = syncReport(s, T); assert.equal(r.cuts[1].spoken, true); assert.match(syncLine(r), /1 of 2.*1 set by the words/);
});
test('sync.on a word: the bar of the track meets it, or the error says which bar can', () => {
  const s = spoken({ bar: 2, on: { $word: 'now' } });
  near(s.music.grid.start + 3, at(8), 1e-3);
  near(Math.min(...s.music.grid.beats.map(b => Math.abs(b - 3))), 0, 1e-3);
  assert.throws(() => spoken({ bar: 1, on: { $word: 'now' } }), /use bar 2/);
});

// ---------------------------------------------------------------- what misses its beat
test('the report: cuts by their frame, accents by what they are anchored on, a payoff where the page puts it', () => {
  const s = film([
    shot('a', { beats: 8, say: { text: 'ONE|*TWO*', start: 0, payoff: { $beat: 4 } }, sfx: [{ kind: 'stamp', at: { $beat: 4, off: .12 } }, { kind: 'riser', at: 2.6, dur: 1 }, { kind: 'whoosh', at: .17 }], picture: { block: 'type', lines: [{ text: 'A', at: { $bar: 1 } }] } }),
    shot('b', { beats: 4, say: { text: 'A B C D E|*F*', start: { $beat: 1.9 }, payoff: { $beat: 2 } } }),
  ]), T = Timing.resolve(s, null), r = syncReport(s, T), of = w => r.accents.find(a => a.what.startsWith(w));
  assert.ok(r.cuts.every(c => Math.abs(c.ms) <= 17));
  assert.equal(of('payoff "TWO"').ms, 0, 'one word before it, four beats of room: the gap takes the rest');
  assert.equal(of('sfx stamp').ms, 120);
  assert.equal(of('riser').ms, 0, 'a riser is measured where it ends: 3.6 s is beat 6');
  assert.equal(of('picture.lines[0].at').ms, 0);
  assert.ok(!of('sfx whoosh'));
  assert.ok(of('payoff "F"').ms > 100, 'five words do not fit in a tenth of a beat');
});
test('pace: with a track the payoff lands exactly, without one the spacing is what it was', () => {
  assert.deepEqual(Timing.pace(0, 2, 1, .5, false), { per: .7 });
  const p = Timing.pace(0, 2, 1, .5, true); near((p.per + p.gap) * .5, 2, 1e-9);
});

// ---------------------------------------------------------------- the lint
const lintable = (shots, sync) => ({ title: 't', thesis: 't', hook: 'h', genre: 'beat-cut', ...film(shots, sync) });
const rules = (r, rule) => [...r.errors, ...r.warnings].filter(f => f.rule === rule);
test('lint: an accent off its beat is a warning with the miss in milliseconds; a track that is too short is an error', () => {
  const s = lintable([shot('a', { beats: 4, sfx: [{ kind: 'stamp', at: { $beat: 1, off: .12 } }] }), shot('b', { beats: 6 })]);
  const f = rules(lintSpec(s), 'beat-sync'); assert.equal(f.length, 1); assert.equal(f[0].shot, 'a'); assert.match(f[0].message, /120 ms after its beat/);
  delete s.shots[0].sfx; assert.equal(rules(lintSpec(s), 'beat-sync').length, 0);
  s.music.grid.end = 3; assert.ok(lintSpec(s).errors.some(e => e.rule === 'beat-sync'));
});
test('lint: the form of sync, the anchors, the genre card', () => {
  const s = lintable([shot('a', { beats: 4 }), shot('b', { beats: 6 })]), but = fn => { const c = JSON.parse(JSON.stringify(s)); fn(c); return lintSpec(c); };
  assert.equal(rules(but(c => { c.music.sync = 'bars'; }), 'music-sync').length, 1);
  assert.equal(rules(but(c => { delete c.music.file; }), 'music-sync').length, 1);
  assert.equal(rules(but(c => { c.music.start = 4; }), 'music-sync').length, 1);
  assert.ok(rules(but(c => { delete c.music.sync; }), 'genre-card').length);
  assert.ok(rules(but(c => { c.shots[0].sfx = [{ kind: 'stamp', at: { $hit: 0 } }]; }), 'anchor-syntax').length);
  assert.ok(rules(but(c => { c.shots[0].sfx = [{ kind: 'stamp', at: { $hit: 1 } }]; }), 'anchor').length, 'no strong hit in the first shot');
  const blind = but(c => { delete c.music.grid; c.shots[0].sfx = [{ kind: 'stamp', at: { $hit: 1 } }]; });
  assert.equal(rules(blind, 'anchor').length, 0); assert.ok(blind.info.some(f => f.rule === 'beat-sync'), 'without the map the lint says that it did not look');
});

// ---------------------------------------------------------------- the example
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
test('the example: its track is read within 15 ms of the score it was made from, every cut is on a beat, the lint is clean', { skip: !hasFfmpeg && 'needs ffmpeg' }, async () => {
  const { TEMPO } = await import('../../examples/beat/track.mjs'), spec = readJson('examples/beat/spec.json');
  const bpmAt = b => { const i = TEMPO.findLastIndex(s => s.bar * 4 <= b), s = TEMPO[i], n = TEMPO[i + 1]; return s.ramp ? s.bpm + (n.bpm - s.bpm) * (b - s.bar * 4) / ((n.bar - s.bar) * 4) : s.bpm; };
  const real = [0]; for (let b = 0; b < 71; b++) { let t = 0; for (let k = 0; k < 200; k++) t += .3 / bpmAt(b + (k + .5) / 200); real.push(real[b] + t); }
  const map = beatMap(await decodePCM(path.join(root, 'examples/beat/track.mp3')), 11025);
  const w = worst(map.beats, real); assert.ok(w < .015, `the worst beat is ${(w * 1000).toFixed(1)} ms off`);
  assert.equal(map.lift, 8);
  spec.music.grid = gridOf(map, spec); const T = Timing.resolve(spec, null), r = lintSpec(spec, { blocks: loadBlocksMeta() });
  assert.deepEqual([...r.errors, ...r.warnings], []);
  T.shots.slice(1).forEach(s => { const t = Math.ceil(s.start * 30 - 1e-6) / 30 + spec.music.grid.start; near(Math.min(...real.map(b => Math.abs(b - t))), 0, .03, `the cut into "${s.id}" against the score`); });
  near(T.shots.find(s => s.id === 'drop').start + spec.music.grid.start, real[32], .03, 'the drop');
});
