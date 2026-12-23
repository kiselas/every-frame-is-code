import test from 'node:test';
import assert from 'node:assert/strict';
import Acting from '../acting.js';
import Dialogue from '../dialogue.js';
import Puppets from '../puppets.js';
import Three from '../vendor/three-0.160.1/three.min.js';

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' and '+b+' differ');
const neutral = pose => Object.values(pose).every(v=>v===0);
const lifts = ['blink','left','right','leftReach','rightReach','leftIn','rightIn'];

test('all performances have distinct poses, finite bounds and a fully relaxed seam',()=>{
  const peaks = new Set();
  for (const name of Acting.names) {
    const at = Acting.peak(name);
    assert.ok(at>0 && at<1);
    const apex = Acting.pose(name,at);
    assert.ok(!neutral(apex), name);
    peaks.add(JSON.stringify(apex));
    for (const u of [-1,0,1,1.5]) assert.ok(neutral(Acting.pose(name,u)),name);
    assert.ok(neutral(Acting.pose(name,at,{intensity:0})));
    for (let i=0;i<47;i++) {
      const state=Acting.pose(name,i/47,{side:-1,intensity:1.55,duration:1.4});
      assert.ok(!('mouth' in state));
      for (const v of Object.values(state)) assert.ok(Number.isFinite(v) && Math.abs(v)<=1,name);
      for (const k of lifts) assert.ok(state[k]>=0,k+' for '+name);
    }
    assert.deepEqual(Acting.pose(name,at),apex);
  }
  assert.equal(peaks.size,44);
  assert.equal(peaks.size,Acting.names.length);
});

test('mirroring swaps both wrists, keeps vertical attitude and reverses the eye line',()=>{
  for (const name of Acting.names) for (const t of [.18,.43,.7]) {
    const a=Acting.pose(name,t), b=Acting.pose(name,t,{side:-1});
    for (const k of ['yaw','roll','lean','tilt','look']) near(a[k],-b[k]);
    for (const k of ['pitch','lift','up','raise','brow','blink','smile','breath','droop']) near(a[k],b[k]);
    for (const k of ['','In','Reach']) {
      near(a['left'+k],b['right'+k]);
      near(a['right'+k],b['left'+k]);
    }
  }
});

test('the eye leads the chin and the reach lands on the requested frame',()=>{
  const gaze=Acting.pose('trackUp',.43);
  assert.ok(gaze.up>.9 && Math.abs(gaze.pitch)<.18);
  const anticipate=Acting.pose('catch',.20);
  assert.ok(anticipate.lean<0);
  for (const at of [.27,.44,.72]) {
    const hand=Acting.pose('catch',at,{peak:at});
    near(hand.rightReach,1);
    near(hand.right,1);
    assert.ok(Acting.pose('catch',at-.1,{peak:at}).rightReach<hand.rightReach);
    assert.ok(Acting.pose('catch',at+(1-at)*.4,{peak:at}).rightIn>.55);
  }
});

test('same blink timing in seconds on short and long lines, within the cue',()=>{
  for (const duration of [1.25,5,12]) {
    const ctrl=delta=>Acting.pose('listen',.68+delta/duration,{duration});
    near(ctrl(0).blink,1);
    near(ctrl(-.029).blink,.5);
    near(ctrl(-.07).blink,0);
    near(ctrl(.12).blink,0);
  }
  assert.ok(neutral(Acting.pose('listen',0,{duration:.07})));
  assert.ok(neutral(Acting.pose('listen',1,{duration:.07})));
});

test('applying a cue to real speech leaves the mouth, caption timing and base untouched',()=>{
  const track={duration:1,cues:[{start:0,end:1,value:'D',open:1}]};
  const cast=Dialogue.cast([{who:'guest',gap:0,text:'One please',track}]);
  const actor=cast.at(.46).actor('guest');
  const base=Object.freeze({...actor,yaw:.33,look:.72,right:.8,blink:.88});
  const state=Acting.apply(base,'order',actor.u);
  near(state.yaw,.44);
  near(state.right,1);
  near(state.look,1);
  near(state.blink,.88);
  assert.strictEqual(state.mouth,actor.mouth);
  assert.equal(state.mouth.open,1);
  assert.deepEqual(Acting.apply(base,'order',1),base);
  assert.equal(cast.at(.46).caption.text,'One please');
});

test('bad names and clocks fail before producing NaN poses',()=>{
  for(const name of ['missing','__proto__','constructor']) assert.throws(()=>Acting.pose(name,0),RangeError);
  for(const opts of [{duration:0},{peak:1},{peak:NaN},{side:0},{intensity:-1}])
    assert.throws(()=>Acting.pose('happy',.5,opts),RangeError);
  assert.throws(()=>Acting.pose('catch',NaN),RangeError);
});

test('both puppet types land the leading hand at the same point after a seek',()=>{
  const kit=Puppets.kit(Three);
  for (const [type,side] of [['host',1],['bot',-1]]) {
    const actor=kit.actor(new Three.Group(),type);
    const point=name=>{
      actor(Acting.pose(name,Acting.peak(name),{side}));
      actor.root.updateMatrixWorld(true);
      actor.root.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite),name));
      const hand=actor.root.getObjectByName(side===1?'rightHand':'leftHand');
      return hand.getWorldPosition(new Three.Vector3());
    };
    const caught=point('catch');
    for (const name of Acting.names) point(name);
    assert.ok(caught.y>point('listen').y+.9);
    assert.ok(caught.x*side>1.3);
    assert.deepEqual(caught,point('catch'));
  }
});
