import {test} from 'node:test';
import assert from 'node:assert/strict';
import Dialogue from '../dialogue.js';
import Director from '../director.js';

const ids=['left','right'];
const line=(who,seconds,fields={})=>({who,text:'Привет!',gap:.3,...fields,
  samples:Float32Array.from({length:seconds*24000},(_,i)=>.3*Math.sin(i*.22))});
const compile=lines=>Dialogue.compile(lines,{tail:2});

test('coverage follows the voice clock, including reaction and closing hold',()=>{
  const bank=compile([line('left',1),line('right',4.2,{text:'Почему?'})]);
  const {shots,cues,at}=Director.plan(bank,ids);
  assert.deepEqual(shots.map(s=>s.target),['wide','right','left','right','wide']);
  assert.deepEqual(cues[1].names,['ask','think']);
  assert.equal(shots[0].start,0);
  assert.equal(shots.at(-1).end,bank.duration);
  for(const [i,s] of shots.entries()){
    if(i)assert.equal(shots[i-1].end,s.start);
    assert.equal(at(s.start).shot,s);
    assert.ok(s.end-s.start>=.78);
  }
  const speech=Dialogue.cast(bank.takes),time=shots[2].start+.1;
  const first=at(time).actor('right');
  assert.deepEqual(first.mouth,speech.at(time).actor('right').mouth);
  assert.ok(at(time).actor('left').listening);
  assert.equal(at(.1).actor('left').mouth.open,0);
  at(0).actor('right');
  assert.deepEqual(at(time).actor('right'),first);
});
test('retime explicit beats without losing the reaction',()=>{
  const plan=length=>Director.plan(compile([line('left',length,{shot:'speaker'}),
    line('left',1,{shot:'listener',react:'catch'}),line('right',1,{action:'launch'})]),ids);
  const a=plan(1),b=plan(2);
  assert.deepEqual(a.shots.map(s=>s.target),['left','right','wide']);
  assert.equal(b.cues[1].names[1],'catch');
  assert.ok(Math.abs(b.shots[1].start-a.shots[1].start-1)<1e-8);
});
test('reject an unknown actor, shot, gesture or duration',()=>{
  const bank=compile([line('left',1)]);
  for(const invalid of [{who:'other'},{acting:'notDefined'},{shot:'extreme'}])
    assert.throws(()=>Director.plan({...bank,takes:[{...bank.takes[0],...invalid}]},ids));
  assert.throws(()=>Director.plan({...bank,duration:.01},ids));
});
