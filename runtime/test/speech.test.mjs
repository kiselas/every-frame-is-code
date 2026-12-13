import test from 'node:test';
import assert from 'node:assert/strict';
import SpeechTrack from '../speech.js';

const { at, analyze, fromRhubarb, override } = SpeechTrack;
const idle = { value:'X', open:0, round:0, wide:0 };
const cue = (start,end,value) => ({start,end,value});

test('equal RMS, different spectra yield rounded, open and teeth poses with silent gaps', () => {
  for (const rate of [8000,16000,22050,48000]) {
    const tones = [260,450,780,1500,3300];
    const pcm = Float32Array.from({ length:rate*2 }, (_,i) => {
      const t = i/rate, k = Math.floor(t/.4);
      return t-.4*k < .22 ? .38*Math.sin(2*Math.PI*tones[k]*t) : 0;
    });
    const track = analyze(pcm,rate);
    assert.equal(track.duration,2);
    const poses = tones.map((_,k)=>at(track,.4*k+.1));
    assert.deepEqual(poses.map(p=>p.value),['F','E','D','C','B']);
    assert.ok(poses[0].round > poses[1].round && poses[2].open > poses[3].open);
    assert.ok(poses[4].wide > poses[4].open);
    for (let k=0;k<tones.length;k++) assert.deepEqual(at(track,.4*k+.31),idle);
    assert.deepEqual(analyze(pcm,rate),track);
  }
});

test('opening follows level, closes at rest and covers a partial last frame', () => {
  const pcm = Float32Array.from({length:16007},(_,i)=>
    (i<4800 ? .08 : i<9600 ? .56 : 0)*Math.sin(2*Math.PI*1400*i/16000));
  const track = analyze(pcm,16000);
  assert.ok(at(track,.16).open < at(track,.45).open);
  assert.deepEqual(at(track,.8),idle);
  assert.equal(track.cues.at(-1).end,pcm.length/16000);
  assert.deepEqual(analyze(new Float32Array(),16000),{ duration:0,cues:[] });
  assert.deepEqual(at(analyze(new Float32Array(32000).fill(.25),16000),.5),idle);
  const quiet = new Float32Array(32000);
  quiet[300] = .028;
  for (const c of analyze(quiet,16000).cues) assert.ok(c.open>=0 && c.open<=1);
});

test('Rhubarb symbols survive JSON, exact closure boundaries, gaps and reverse seeks', () => {
  const symbols = [...'ABCDEFGHX'];
  const source = { metadata:{duration:11}, mouthCues:symbols.map((s,i)=>cue(i+1,i+2,s)) };
  const track = fromRhubarb(JSON.stringify(source));
  assert.deepEqual(track,fromRhubarb(source));
  const poses = symbols.map((_,i)=>at(track,i+1.5));
  assert.deepEqual(poses.map(p=>p.value),symbols);
  assert.equal(poses[0].open,0);
  for (const t of [-1,.5,9,10,11,12]) assert.deepEqual(at(track,t),idle);
  assert.equal(at(track,1.999).open,0);
  assert.ok(at(track,2).open>0);
  assert.ok(Math.abs(at(track,3).open-at(track,2.99999).open)<.001);
  for (let i=8;i>=0;i--) assert.deepEqual(at(track,i+1.5),poses[i]);
});

test('overrides split original spans, cross gaps and preserve the source', () => {
  const track = fromRhubarb({mouthCues:[cue(0,1,'D'),cue(1.2,2,'C')]});
  const before = JSON.stringify(track);
  const patched = override(track,[cue(.2,.3,'A'),cue(.4,.6,'X'),{...cue(.9,1.3,'H'),open:.48}]);
  assert.equal(JSON.stringify(track),before);
  assert.deepEqual(patched.cues.map(c=>[c.start,c.end,c.value]),[
    [0,.2,'D'],[.2,.3,'A'],[.3,.4,'D'],[.4,.6,'X'],[.6,.9,'D'],[.9,1.3,'H'],[1.3,2,'C'],
  ]);
  assert.equal(at(patched,1.1).open,.48);
  assert.deepEqual(at(patched,.5),idle);
  assert.deepEqual(at(track,1.1),idle);
});

test('invalid input cannot silently produce broken mouth cues', () => {
  assert.throws(()=>analyze(new Float32Array(32),0),TypeError);
  assert.throws(()=>analyze(Float32Array.of(NaN),16000),TypeError);
  for (const bad of [[cue(0,1,'Z')],[cue(0,.7,'A'),cue(.6,1,'G')],[cue(.1,.1,'D')],
    [{...cue(0,1,'X'),open:.6}], [cue(0,1.1,'C')]]) {
    assert.throws(()=>fromRhubarb({metadata:{duration:1},mouthCues:bad}),RangeError);
  }
});
