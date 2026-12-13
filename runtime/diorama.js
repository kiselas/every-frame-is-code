// Orthographic miniatures. All meshes and the depth buffer live in JS, including in Node.
// The two drawing callbacks use the same world coordinates in every finish.
(function (global) {
'use strict';

const finishes = Object.freeze(['mini', 'pixel', 'blueprint', 'halftone']);
const TAU = Math.PI * 2;
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => { const length = Math.hypot(...a) || 1; return a.map(x => x / length); };
const byte = v => Math.min(255,Math.max(0,Math.round(v)));
const pack = (r,g,b) => (255<<24 | byte(b)<<16 | byte(g)<<8 | byte(r)) >>> 0;
const rgb = hex => {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) throw new TypeError('Expected #rrggbb');
  const v = parseInt(hex.slice(1),16);
  return [v >> 16, v >> 8 & 255, v & 255];
};

// y up. The camera faces the origin along -normal and stores larger z closer.
function camera({ width, height, span = 10, yaw = Math.PI/4, pitch = Math.asin(1/Math.sqrt(3)), target = [0,0,0] }) {
  const scale = height / span;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const normal = [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)];
  const down = cross(right,normal);
  function project(p) {
    const d = sub(p,target);
    return [width/2 + scale*dot(d,right), height/2 + scale*dot(d,down), dot(d,normal)];
  }
  const unproject = (x,y,z) => target.map((value,i) =>
    value + (x-width/2)*right[i]/scale + (y-height/2)*down[i]/scale + z*normal[i]);
  return { normal, project, unproject };
}

function mesh() {
  const triangles = [];
  function face(points, color) {
    const c = rgb(color);
    for (let i=2; i<points.length; i++) triangles.push([points[0],points[i-1],points[i],c]);
  }
  function join(a,b,color) {
    for(let i=0; i<a.length; ++i) {
      const j = (i+1)%a.length;
      face([a[i],a[j],b[j],b[i]],color);
    }
  }
  function box([x,y,z],[w,h,d],color) {
    const corners = t => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [x+u*w/2,y+t*h/2,z+v*d/2]);
    const lo = corners(-1), hi = corners(1);
    join(lo,hi,color); face(lo,color); face(hi,color);
  }
  function rod(a,b,r,color,end = r, sides = 8) {
    const axis = unit(sub(b,a));
    const u = unit(cross(axis, Math.abs(axis[1])<.95 ? [0,1,0] : [1,0,0]));
    const v = cross(axis,u);
    const ring = (p,radius) => Array.from({length:sides},(_,i) => {
      const t = TAU*i/sides;
      return p.map((c,k) => c+radius*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));
    });
    const lo = ring(a,r), hi = ring(b,end);
    join(lo,hi,color); face(lo,color); face(hi,color);
  }
  function oval([x,y,z],[w,h,d],color,sides=8,bands=4) {
    let last;
    for (let j=0; j<=bands; ++j) {
      const t = Math.PI*(j/bands-.5);
      const ring = Array.from({length:sides},(_,i) => {
        const a = TAU*i/sides;
        return [x+w*Math.cos(t)*Math.cos(a), y+h*Math.sin(t), z+d*Math.cos(t)*Math.sin(a)];
      });
      if (last) join(last,ring,color);
      last = ring;
    }
  }
  return { triangles, face, box, rod, oval };
}

// Triangle coverage at pixel centres. Barycentric increments are constant across a scanline.
function raster(width,height,depth,a,b,c,paint) {
  const left = Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5));
  const top = Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
  const right = Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
  const bottom = Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
  const dx = b[0]-a[0], dy = b[1]-a[1], ex = c[0]-a[0], ey = c[1]-a[1];
  const det = dx*ey-dy*ex;
  if (Math.abs(det)<1e-8) return;
  const du = ey/det, dv = -dy/det;
  for(let y=top; y<=bottom; y++) {
    let u = (left+.5-a[0])*du-(y+.5-a[1])*ex/det;
    let v = (left+.5-a[0])*dv+(y+.5-a[1])*dx/det;
    for(let x=left, i=y*width+left; x<=right; x++, i++, u+=du, v+=dv) {
      if (u < -1e-8 || v < -1e-8 || u+v > 1+1e-8) continue;
      const z = a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
      if (z <= depth[i]) continue;
      depth[i] = z;
      if (paint) paint(i,u,v);
    }
  }
}

function bakeSun(objects, settings) {
  const size = 1024;
  const sun = camera({width:size,height:size,...settings});
  const depth = new Float32Array(size*size).fill(-Infinity);
  for (const [a,b,c] of objects) raster(size,size,depth,sun.project(a),sun.project(b),sun.project(c));
  function occlusion([x,y,z],u,v,s,t) {
    const i = Math.floor(x+u*s[0]+v*t[0]), j = Math.floor(y+u*s[1]+v*t[1]);
    if (i<0 || i>=size-1 || j<0 || j>=size-1) return 0;
    const k = i+j*size;
    const limit = z+u*s[2]+v*t[2]+settings.span*2/size;
    return ((depth[k]>limit)+(depth[k+1]>limit)+(depth[k+size]>limit)+(depth[k+size+1]>limit))*.25;
  }
  return { ...sun, occlusion, size, bias:settings.span*2/size };
}

// Link each light texel to the visible static pixels it can shadow. A moving
// twig then touches only receivers under its silhouette, even at full HD.
function shadowReceivers(view,sun,w,h,depth) {
  const {size,project,bias} = sun;
  const head = new Int32Array(size*size).fill(-1), next = new Int32Array(w*h);
  const distance = new Float32Array(w*h), map = new Float32Array(size*size);
  const at = (x,y,z) => project(view.unproject(x+.5,y+.5,z));
  const origin = at(0,0,0);
  const dx = sub(at(1,0,0),origin), dy = sub(at(0,1,0),origin), dz = sub(at(0,0,1),origin);
  for (let y=0,i=0; y<h; y++) {
    const u = origin[0]+y*dy[0], v = origin[1]+y*dy[1], d = origin[2]+y*dy[2];
    for (let x=0; x<w; x++,i++) {
      const z=depth[i];
      if (z===-Infinity) continue;
      const a = Math.floor(u+x*dx[0]+z*dz[0]), b = Math.floor(v+x*dx[1]+z*dz[1]);
      if (a<0 || a>=size || b<0 || b>=size) continue;
      const cell=b*size+a;
      next[i]=head[cell]; head[cell]=i;
      distance[i]=d+x*dx[2]+z*dz[2]+bias;
    }
  }
  return (triangles,base,pixels,dirty) => {
    map.fill(-Infinity);
    function shade(cell) {
      for (let i=head[cell]; i>=0; i=next[i]) {
        if (map[cell]<=distance[i]) continue;
        const color=base[i];
        pixels[i]=pack((color & 255)*.66, ((color>>8)&255)*.74, ((color>>16)&255)*.86);
        dirty[i]=1;
      }
    }
    for (const [a,b,c] of triangles) raster(size,size,map,project(a),project(b),project(c),shade);
  };
}

function paintMesh(objects,view,sun,w,h,depth,pixels,dirty) {
  for (const [a,b,c,[red,green,blue]] of objects) {
    const normal = unit(cross(sub(b,a),sub(c,a)));
    const side = dot(normal,view.normal)<0 ? -1 : 1;
    const warm = Math.max(0,dot(normal,sun.normal)*side);
    const sky = normal[1]*side;
    const A = sun.project(a), B = sub(sun.project(b),A), C = sub(sun.project(c),A);
    const ramp = [];
    for (let i=0; i<5; i++) {
      const ambient = .62+.1*sky;
      const key = .47*warm*(1-i*.25);
      ramp.push(pack(red*(ambient+key*1.12),green*(ambient+.035+key),blue*(ambient+.14+key*.69)+5));
    }
    raster(w,h,depth,view.project(a),view.project(b),view.project(c),(i,u,v) => {
      pixels[i] = ramp[warm ? 4*sun.occlusion(A,u,v,B,C) : 0];
      if (dirty) dirty[i]=1;
    });
  }
}

function print(pixels,depth,w,h,finish,palette,dirty,base) {
  if (finish==='mini') return;
  const pitch = Math.max(4,Math.round(h/138));
  const grid = pitch*4;
  const line = Math.max(1,Math.round(h/520));
  for (let y=0,i=0; y<h; y++) for (let x=0; x<w; x++, i++) {
    if (dirty && !dirty[i]) {
      // Blueprint contours can change just outside a moving silhouette.
      if (finish!=='blueprint' || !(dirty[i-line] || dirty[i+line] || dirty[i-line*w] || dirty[i+line*w])) continue;
      pixels[i]=base[i];
    }
    const c = pixels[i], r = c & 255, g = (c>>8)&255, b = (c>>16)&255;
    if (finish==='pixel') {
      const d = (global.Pixel.bayer4(x,y)-.5)*29;
      pixels[i] = palette.u32[palette.nearest(r+d,g+d,b+d)];
      continue;
    }
    const tone = (r*2+g*5+b)/2040;
    if (finish==='blueprint') {
      if (depth[i]===-Infinity) {
        pixels[i] = x%grid===0 || y%grid===0 ? 0xff975527 : 0xff82441a;
      } else {
        const edge = x<line || x>=w-line || y<line || y>=h-line ||
          Math.max(Math.abs(depth[i]-depth[i-line]),Math.abs(depth[i]-depth[i+line]),
            Math.abs(depth[i]-depth[i-line*w]),Math.abs(depth[i]-depth[i+line*w])) > .085;
        pixels[i] = edge ? 0xfffaffde : pack(10+40*tone,33+102*tone,82+113*tone);
      }
    } else {
      if (depth[i]===-Infinity) { pixels[i] = 0xffcbefff; continue; }
      const u = (x+y)%pitch/pitch-.5, v = ((x-y)%pitch+pitch)%pitch/pitch-.5;
      const coverage = (1-tone)*.39;
      const ink = Math.max(0,Math.min(1,(coverage-u*u-v*v)*pitch+.45));
      pixels[i] = pack(255-218*ink,239-191*ink,203-151*ink);
    }
  }
}

function scene({build,animate, duration=8, span=10, yaw, pitch, target, light={}, background='#faf5ec',
                pixelWidth=320, palette='sweetie16'}) {
  if (!(duration>0 && span>0 && pixelWidth>0)) throw new RangeError('Invalid duration, span or pixel width');
  const fixed = mesh();
  if (build) build(fixed);
  const sun = bakeSun(fixed.triangles,{yaw:-1.1,pitch:.94,target,span:span*2,...light});
  let cache, surface;
  function frame(width,height,t,finish='mini') {
    if (!finishes.includes(finish)) throw new RangeError('Unknown diorama finish');
    const pixel = finish==='pixel';
    if (pixel && !global.Pixel) throw new Error('Load runtime/pixel.js to use the pixel finish');
    const w = pixel ? pixelWidth : width, h = pixel ? Math.max(1,Math.round(height*w/width)) : height;
    if (!cache || cache.w!==w || cache.h!==h) {
      const view = camera({width:w,height:h,span,yaw,pitch,target});
      const backdrop = new Uint32Array(w*h).fill(pack(...rgb(background)));
      const base = new Float32Array(w*h).fill(-Infinity);
      paintMesh(fixed.triangles,view,sun,w,h,base,backdrop);
      cache = {w,h,view,backdrop,base,pixels:new Uint32Array(w*h),depth:new Float32Array(w*h),
        printed:new Uint32Array(w*h),dirty:new Uint8Array(w*h),
        cast:animate && shadowReceivers(view,sun,w,h,base)};
      surface = null;
    }
    const {view,depth,pixels,dirty,printed} = cache;
    if (cache.finish!==finish) {
      printed.set(cache.backdrop);
      if (pixel) cache.palette=global.Pixel.palette(palette);
      print(printed,cache.base,w,h,finish,cache.palette);
      cache.finish=finish;
    }
    depth.set(cache.base);
    pixels.set(printed);
    if (animate) {
      const moving = mesh();
      animate(moving,((t%duration)+duration)%duration);
      dirty.fill(0);
      cache.cast(moving.triangles,cache.backdrop,pixels,dirty);
      paintMesh(moving.triangles,view,sun,w,h,depth,pixels,dirty);
      print(pixels,depth,w,h,finish,cache.palette,dirty,cache.backdrop);
    }
    return { width:w, height:h, pixels, depth, project:view.project };
  }
  function draw(ctx,t,finish='mini') {
    const {width,height} = ctx.canvas;
    const f = frame(width,height,t,finish);
    if (!surface) {
      const canvas = document.createElement('canvas');
      canvas.width = f.width; canvas.height = f.height;
      surface = {canvas, g:canvas.getContext('2d'),
        data:new ImageData(new Uint8ClampedArray(f.pixels.buffer), f.width, f.height)};
    }
    surface.g.putImageData(surface.data,0,0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(surface.canvas,0,0,width,height);
    ctx.restore();
  }
  return { frame, draw };
}

global.Diorama = { scene, camera, mesh, finishes };
if (typeof module!=='undefined' && module.exports) module.exports = global.Diorama;
})(typeof window!=='undefined' ? window : globalThis);
