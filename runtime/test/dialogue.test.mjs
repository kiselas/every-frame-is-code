import test from 'node:test';
import assert from 'node:assert/strict';
import Dialogue from '../dialogue.js';
import Puppets from '../puppets.js';

const track={duration:1,cues:[{start:0,end:1,value:'D',open:1}]};
const lines=[{who:'n',text:'Question?',gap:.5,track},{who:'b',text:'Answer!',gap:.5,track}];

test('the first speaker releases the floor before a reply and re-seeks identically',()=>{
  const cast=Dialogue.cast(lines);
  const a=cast.at(.8);
  assert.equal(a.actor('n').mouth.open,1);
  assert.ok(a.actor('b').listening);
  assert.equal(a.actor('b').mouth.open,0);
  assert.equal(cast.at(1.5).actor('n').mouth.open,0);
  assert.equal(cast.at(1.8).caption,undefined);
  assert.equal(cast.at(2).actor('b').mouth.open,1);
  assert.deepEqual(cast.at(.8).actor('n'),a.actor('n'));
  assert.throws(()=>Dialogue.cast([{...lines[0],gap:-1}]));
});

test('one re-dub moves the response and effects without adding a mouth cue',()=>{
  const samples=new Float32Array(8000);
  const next=Dialogue.compile(lines.map(({who,text,gap},i)=>({
    who,text,gap,samples:i?samples:new Float32Array(12000)
  })),{rate:8000,tail:1,drops:[{after:0,delay:.1}]});
  const data=Buffer.from(next.audio,'base64');
  assert.equal(data.readUInt32LE(24),8000);
  assert.equal(data.readUInt32LE(40),next.duration*8000*2);
  assert.equal(next.takes[1].start,2.5);
  assert.equal(next.drops[0],2.1);
  assert.ok(data.subarray(44+16800*2).some(Boolean));
  assert.equal(Dialogue.cast(next.takes).at(2.15).index,-1);
});

test('arm IK retains link lengths throughout a reach, including singular and distant targets',()=>{
  const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const shoulder=[0,0,0];
  for(const goal of [[1,0,0],[.01,0,0],[0,20,0],[-.65,-.33,1]]){
    const {wrist,elbow}=Puppets.solve(shoulder,goal,[1,0,0],1,.85);
    assert.ok(Math.abs(length(shoulder,elbow)-1)<1e-8);
    assert.ok(Math.abs(length(elbow,wrist)-.85)<1e-8);
    if(length(goal,shoulder)>.15&&length(goal,shoulder)<1.85)
      assert.ok(length(goal,wrist)<1e-8);
  }
  assert.equal(Puppets.blink(2,[1,2]),1);
  assert.equal(Puppets.blink(2.2,[1,2]),0);
});
