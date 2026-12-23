import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../vendor/three-0.160.1/three.min.js';
import Puppets from '../puppets.js';

const kit=Puppets.kit(T);
const make=spec=>kit.actor(new T.Scene(),spec,-2.65);
const get=(pose,name)=>pose.root.getObjectByName(name);
const point=(pose,name)=>get(pose,name).getWorldPosition(new T.Vector3());
const mouth={open:.56,round:.18,wide:.65};
const acting={look:.7,up:.9,raise:.5,tilt:-.14,smile:.36,yaw:.45,pitch:-.19,roll:.13,
  blink:.28,lean:.34,breath:.66,left:.74,right:.33,leftIn:.52,rightReach:.69,brow:.34,mouth};

function snapshot(pose) {
  const meshes=[];
  pose.root.updateMatrixWorld(true);
  pose.root.traverse(node=>{
    if (!node.isMesh) return;
    assert.ok(node.matrixWorld.elements.every(Number.isFinite));
    meshes.push([node.material.color.getHexString(),node.visible,...node.matrixWorld.elements]);
  });
  return meshes;
}

test('classic strings resolve to Nika and Beep with the original eyes and head heights',()=>{
  for (const [type,id,eyeColor,headY] of [['host','nika','251c32',2.85],['bot','beep','8bffea',2.38]]) {
    const original=make(type), named=make(Puppets.presets[id]);
    assert.equal(original.root.position.x,-2.65);
    assert.equal(original.root.name,named.config.name);
    assert.equal(get(original,'leftIris').children[0].material.color.getHexString(),eyeColor);
    assert.ok(Math.abs(original.head.getWorldPosition(new T.Vector3()).y-headY)<1e-8);
    original(acting); named(acting);
    assert.deepEqual(snapshot(original),snapshot(named));
  }
});

test('all profiles have distinct silhouettes and restore a pose after an extreme reaction',()=>{
  const outlines=new Set();
  for (const name of Object.keys(Puppets.presets)) {
    const pose=make(name);
    const idle=snapshot(pose);
    outlines.add(JSON.stringify(idle.map(mesh=>mesh.slice(2))));
    pose(acting);
    const key=snapshot(pose);
    pose({blink:1,yaw:-.71,roll:.4,droop:-1,lean:-1,breath:-1,brow:-1,left:1,right:1});
    pose(acting);
    assert.deepEqual(snapshot(pose),key);
    pose();
    assert.deepEqual(snapshot(pose),idle);
  }
  assert.equal(outlines.size,Object.keys(Puppets.presets).length);
});

test('gaze, breathing, leaning, brow and hand targets work without a speaking cue',()=>{
  for (const name of ['lika','tiko']) {
    const pose=make(name);
    const eye=point(pose,'leftIris'), hand=point(pose,'rightHand');
    pose({look:1,up:1,brow:1});
    const looking=point(pose,'leftIris');
    assert.ok(looking.x>eye.x && looking.y>eye.y);
    assert.ok(get(pose,'leftBrow').rotation.z<0 && get(pose,'rightBrow').rotation.z>0);
    assert.equal(get(pose,'mouth').scale.y,.058);
    pose({rightIn:1,leftReach:1});
    assert.ok(point(pose,'rightHand').x<hand.x-.6);
    assert.ok(point(pose,'leftHand').z>hand.z+.1);
    pose({lean:1,breath:1});
    assert.ok(point(pose,'leftIris').x>eye.x+.3 && point(pose,'leftIris').y>eye.y);
  }
});

test('editor options compose and changing a colour keeps other actors intact',()=>{
  const scene=new T.Scene();
  for (const [type,choices] of Object.entries(Puppets.options)) {
    for (const haircut of choices.haircut) for (const costume of choices.costume)
      for (const accessory of choices.accessory) {
        const pose=kit.actor(scene,{type,haircut,costume,accessory,iris:'#07b3d2'},1.3);
        pose(acting);
        assert.equal(get(pose,'rightIris').children[0].material.color.getHexString(),'07b3d2');
        scene.remove(pose.root);
      }
  }
  assert.equal(scene.children.length,0);
  const original=make('lika'), variant=make({...original.config,accent:'#21cc90'});
  assert.notDeepEqual(snapshot(variant),snapshot(original));
  assert.ok(Object.isFrozen(Puppets.presets.lika));
  assert.notEqual(original.config.accent,variant.config.accent);
  for (const bad of ['missing',{type:'host',accessory:'beret'},{type:'bot',skin:'red'}])
    assert.throws(()=>kit.actor(scene,bad));
  assert.equal(scene.children.length,0);
});
