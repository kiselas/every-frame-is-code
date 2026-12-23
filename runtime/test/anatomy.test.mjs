import test from 'node:test';
import assert from 'node:assert/strict';
import Anatomy from '../anatomy.js';
import Lens from '../../examples/anatomy/lens.js';

const position = Anatomy.stack(Lens.sections, 'iris1');
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+' != '+b);

test('multi-axis assembly carries a child, then frees it laterally', () => {
  const base = {id:'base',center:[0,0,0],size:[3,1,2]};
  const lid = {...base,id:'lid',center:[0,1,0],travel:[0,2,0],end:.5};
  const tab = {id:'tab',parent:'lid',size:[1,1,1],center:[0,2,0],travel:[2,0,0],start:.5};
  const pose = Anatomy.assembly([tab,lid,base]);
  const child = t => pose(t).find(p=>p.id==='tab').center;
  assert.deepEqual(child(.5),[0,4,0]);
  assert.deepEqual(child(1),[2,4,0]);
  assert.deepEqual(child(0),[0,2,0]);
  for(let i=0;i<=60;i++) assert.deepEqual(Anatomy.boxIntersections(pose(i/60)),[]);
  assert.throws(()=>Anatomy.assembly([tab]));
  assert.throws(()=>Anatomy.assembly([tab,{...lid,parent:'tab'}]));
  const wrong = Anatomy.assembly([base,{...lid,travel:[0,-2,0]}]);
  assert.deepEqual(Anatomy.boxIntersections(wrong(.25)),[['base','lid']]);
});

test('lens carrier stays pinned, every joint clears and all groups seat again', () => {
  const assembled = position(0);
  const expanded = position(1);
  const halfway = position(Lens.pose(2.7).spread);
  const open = expanded.filter(p => p.clearance > 0);
  assert.equal(open.length,7);
  for (const part of open) near(part.clearance, part.gap.distance);
  for (let frame=0; frame<=300; frame++) {
    const pose = Lens.pose(frame/30);
    const parts = position(pose.spread);
    assert.deepEqual(Anatomy.intersections(parts),[]);
    near(parts.find(p=>p.id === 'iris1').z,0);
    for (let i=1; i<parts.length; i++) {
      const prev = parts[i-1], part = parts[i];
      const gap = part.z - prev.z - (part.depth + prev.depth)/2;
      near(gap,part.clearance);
      if (part.group === prev.group || frame>=270 || frame<=60) near(gap,0);
    }
  }
  assert.deepEqual(Lens.pose(0),Lens.pose(10));
  assert.deepEqual(position(0),assembled);
  assert.deepEqual(position(Lens.pose(2.7).spread),halfway);
  position(Lens.pose(8.3).spread).forEach((part,i) => near(part.z,halfway[i].z));
});

test('the eight blade edges meet each other and pivot around fixed pins', () => {
  for (let i=0; i<=100; i++) {
    const { pin,radius,step,angle,tip,halfEdge } = Lens.iris(i/100);
    near(radius*Math.cos(angle)+tip*Math.sin(angle),pin);
    near(-radius*Math.sin(angle)+tip*Math.cos(angle),0);
    near(radius*Math.cos(step)+halfEdge*Math.sin(step),radius);
    near(radius*Math.sin(step)-halfEdge*Math.cos(step),halfEdge);
    assert.ok(tip>halfEdge && halfEdge>0);
  }
});

test('a shaft inside a bore clears, solid contact clears, penetration is reported', () => {
  const sleeve = {id:'sleeve',z:0,depth:5,inner:4,outer:5};
  const spindle = {id:'spindle',z:0,depth:12,outer:4};
  const cap = {id:'cap',z:7,depth:2,outer:8};
  assert.deepEqual(Anatomy.intersections([sleeve,spindle,cap]),[]);
  assert.deepEqual(Anatomy.intersections([sleeve,{...spindle,outer:4.1},{...cap,z:6.9}]),
    [['sleeve','spindle'],['spindle','cap']]);
});

test('orthographic camera preserves distances in screen units plus depth at every angle', () => {
  for (const yaw of [0,.45,Math.PI/2,2.1,Math.PI]) {
    const cam = Anatomy.camera({x:100,y:-33,scale:3,roll:.34,yaw});
    const [x,y,z] = cam.project(7,-2,9);
    near(Math.hypot((x-100)/3,(y+33)/3,z),Math.hypot(7,-2,9));
    const [ax,ay,az] = cam.project(0,0,10);
    near(Math.hypot(ax-100,ay+33),30*Math.sin(yaw));
    near(az,10*Math.cos(yaw));
  }
});

test('reject ambiguous ids, invalid profiles and malformed release windows', () => {
  const p = {id:'a',depth:1,outer:4};
  assert.throws(()=>Anatomy.stack([p,p]),/duplicate/);
  assert.throws(()=>Anatomy.stack([p],'b'),/fixed/);
  assert.throws(()=>Anatomy.stack([{...p,inner:5}]),RangeError);
  assert.throws(()=>Anatomy.stack([p,{...p,id:'b',gap:{start:.5,end:.2}}]),RangeError);
  assert.throws(()=>Anatomy.stack([{...p,gap:{distance:1}}]),RangeError);
  assert.throws(()=>position(NaN),TypeError);
  assert.throws(()=>Anatomy.camera({yaw:-1}),RangeError);
});
