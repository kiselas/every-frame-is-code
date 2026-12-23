import { test } from 'node:test';
import assert from 'node:assert/strict';
import Studio from '../studio.js';
import PixelLight from '../pixel-light.js';
import { compare, measure } from '../../render/compare.mjs';

test('motion samples scale with travel and stay within the shot', () => {
  const options = { fps: 30, speed: 900, start: 2, end: 4 };
  assert.deepEqual(Studio.exposure(2,{...options,speed:0}),[2]);
  assert.deepEqual(Studio.exposure(3,{...options,shutter:0}),[3]);
  const times = Studio.exposure(3,options);
  assert.equal(times.length,10);
  assert.equal(times[0]+times.at(-1),6);
  assert.equal(Studio.exposure(3,{...options,speed:1e6}).length,12);
  for(const time of [2,3.999])
    assert.ok(Studio.exposure(time,options).every(t=>t>=2 && t<4));
  assert.throws(()=>Studio.exposure(4,options),RangeError);
});

test('nearest beat retains the signed error and uses the track origin once', () => {
  const map={offset:.125,beats:[0,.5,1.1],hits:[.25]};
  assert.deepEqual(Studio.music(map).nearest(.375),{index:1,time:.5,delta:-.125});
  const full=Studio.music(map,{trimmed:false});
  assert.equal(full.nearest(.625).delta,0);
  assert.equal(full.nearest(20).index,2);
  assert.equal(full.hits[0],.375);
  assert.throws(()=>Studio.music({beats:[.2,.1]}));
});

test('graphics preserve baseline, area, scale and shares', () => {
  const claims=[
    {id:'bars', type:'bars',values:[1,2,3],marks:[85,70,55],baseline:100},
    {id:'bubbles',type:'circles',values:[1,4],marks:[12,24]},
    {id:'trend',type:'line',values:[-2,0,1],marks:[100,50,25],domain:[-2,2],range:[100,0]},
    {id:'sectors',type:'share',values:[2,1],marks:[240,120]},
  ];
  assert.ok(Studio.check(claims).every(c=>c.ok));
  assert.ok(Studio.check(claims.map(c=>({...c,marks:c.marks.map((m,i)=>i?m:m+8)}))).every(c=>!c.ok));
  assert.throws(()=>Studio.check([]));
  assert.throws(()=>Studio.check([{...claims[1],values:[0,0]}]));
  assert.throws(()=>Studio.check([{...claims[0],marks:[0,NaN,2]}]));
});

test('palette, contrast, edges and grain have distinct controls, crop ignores outside changes', () => {
  function frame(fn) {
    const rgb = new Uint8Array(64*64*3);
    for(let i=0;i<64*64;i++) rgb.set(fn(i%64,i>>6),3*i);
    return {width:64,height:64,rgb};
  }
  const grey=v=>[v,v,v], base=frame(()=>grey(130));
  const hue=frame(x=>x<32?grey(130):[255,96,96]);
  const noise=frame((x,y)=>grey((x+y)%2?125:135));
  const hatch=frame((x,y)=>grey((x+y)%6<3?10:230));
  assert.equal(compare(base,base).ok,true);
  assert.ok(compare(base,hue).failed.includes('palette'));
  assert.ok(compare(base,hue,{crop:[0,0,32,64]}).ok);
  assert.ok(compare(base,noise).failed.includes('grain'));
  assert.ok(['contrast','lines','diagonal'].every(k=>compare(base,hatch).failed.includes(k)));
  assert.throws(()=>measure(hue,[50,0,32,64]));
  assert.throws(()=>compare(base,hue,{limits:{color:0}}));
});

test('indexed light is seekable, respects occlusion and supports rectangular character cells', () => {
  const light=PixelLight.create(4,4,[[0,1],[0,2]]);
  const ids=new Uint8Array(16);ids[6]=1;
  const draw=()=>{light.reset(0);light.lamp(2,1,3,3,1,x=>x>=2?1:0);return light.shade(ids).slice()};
  const a=draw();
  assert.equal(a[6],2);assert.equal(a[5],0);
  light.reset(.8);assert.deepEqual(draw(),a);
  const rows=PixelLight.ascii({w:4,h:4,dx:2,dy:4,pixels:a,palette:[[0,0,0],[255,255,255],[255,255,255]]});
  assert.equal(rows.length,1);assert.equal(rows[0].length,2);
  assert.equal(rows[0][0],' ');assert.notEqual(rows[0][1],' ');
  assert.throws(()=>light.lamp(0,0,-1,2));
});
