import test from 'node:test';
import assert from 'node:assert/strict';
import Pixel from '../pixel.js';
import Diorama from '../diorama.js';
import Garden from '../../examples/diorama/garden.js';

test('orthographic camera preserves depth and inverts screen projection', () => {
  for (const yaw of [-.9,0,.4]) {
    const cam = Diorama.camera({width:460,height:240,yaw,target:[1,2,-3]});
    const p = [-2,.3,1], [x,y,z] = cam.project(p);
    const q = cam.project(p.map((c,i) => c + cam.normal[i]));
    assert.ok(Math.hypot(q[0]-x,q[1]-y,q[2]-z-1)<1e-10);
    cam.unproject(x,y,z).forEach((value,i) => assert.ok(Math.abs(value-p[i])<1e-10));
  }
});

test('depth hides geometry behind a set and the moving shadow leaves no trail', () => {
  const stage = Diorama.scene({
    yaw:0,pitch:Math.PI/2,span:6,light:{yaw:Math.PI/2,pitch:Math.PI/4},
    build({box}) { box([0,-.1,0],[6,.2,6],'#ffffff'); },
    animate({box},t) { box([0,t-1,0],[.5,.5,.5],'#ee2211'); }
  });
  const clean = stage.frame(120,120,0).pixels.slice();
  const top = stage.frame(120,120,2);
  assert.equal(top.depth[60*120+60],1.25);
  assert.notEqual(top.pixels[60*120+60],clean[60*120+60]);
  assert.ok((top.pixels[60*120+40]&255)<(clean[60*120+40]&255));
  assert.deepEqual(stage.frame(120,120,0).pixels,clean);
});

test('garden action stays on its axle and empties before returning to the stop', () => {
  const start = Garden.pose(0), c = Garden.cue;
  assert.ok(c.spill<c.splash && c.splash<c.empty && c.empty<c.return && c.return<c.knock);
  for (let i=0; i<=240; i++) {
    const pose = Garden.pose(i/30);
    assert.deepEqual(pose.point(0),start.point(0));
    const length = Math.hypot(...pose.outlet.map((p,j)=>p-pose.tail[j]));
    assert.ok(Math.abs(length-3.5)<1e-10);
    assert.ok(pose.outlet[1]>.6 && pose.tail[1]>=start.tail[1]-1e-10);
  }
  assert.deepEqual(Garden.pose(c.knock).tail,start.tail);
  assert.ok(Garden.pose(c.splash).outlet[1]<Garden.pose(0).outlet[1]-1.5);
});

test('garden seeks and wraps in each finish, including after a resolution change', () => {
  const palette = Pixel.palette('sweetie16');
  const stage = Diorama.scene({...Garden,span:10.58,yaw:-.44,pitch:.50,target:[0,2.06,0],pixelWidth:160});
  const read = (finish,t) => stage.frame(320,180,t,finish).pixels.slice();
  const seen = new Set();
  for (const finish of Diorama.finishes) {
    const first = read(finish,0), spill = read(finish,3.75);
    assert.notDeepEqual(first,spill);
    assert.deepEqual(read(finish,8),first);
    assert.deepEqual(read(finish,-4.25),spill);
    if (finish==='pixel') {
      const colors = new Set(palette.u32.slice(0,palette.size));
      assert.equal(first.length,160*90);
      assert.ok(first.every(value => colors.has(value)));
    }
    seen.add(first[0]);
  }
  assert.equal(seen.size,4);
  const a=read('blueprint',3.75);
  read('pixel',1.125);
  assert.deepEqual(read('blueprint',3.75),a);
  assert.throws(()=>read('unknown',0),RangeError);
});
