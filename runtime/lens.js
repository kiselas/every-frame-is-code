// The camera of a realistic scene (67-real.md): it takes a world of air.js and surface.js in linear light and develops it like a film.
//
//   Lens.render(THREE, renderer, world, { W, H, moments: [t, ...], skip: ['bloom'] })   -> the renderer's canvas
//   world: { scene, camera, U, pose(t), sun?, lamps?: [{ at, color, power, dir?, cone? }], mirror?: { y, hide: [mesh] }, falling?: Scene, grade, ev }
//
// For every moment of the shutter: the sky -> the world in the mirror of the ground -> the world -> contact shade -> haze with the shadow of the sun and the
// cones of the lamps in it -> what falls. The moments are added in linear light, then the film: the glow of what is bright, the curve, the colour, the grain.
// Nothing is kept between frames. WebGL 2, Three.js r160.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./air.js')); else root.Lens = factory(root.Air);
})(typeof self !== 'undefined' ? self : this, function (Air) {
'use strict';
const LAMPS = 14;                                                   // how many lamps shine in the haze at once: the nearest ones
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const VIEW = 'varying vec2 u;uniform mat4 I,C;uniform vec3 eye;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}vec3 rayOf(vec2 q){vec4 p=I*vec4(q*2.-1.,1.,1.);return normalize((C*vec4(p.xyz/p.w,0.)).xyz);}';
const SKYF = `${VIEW}${Air.SKY}uniform float disc;void main(){gl_FragColor=vec4(sky(rayOf(u),ign(gl_FragCoord.xy),disc),1.);}`;

// contact shade from the depth alone: 16 points on a spiral over the surface, the pattern of the spiral is blurred away
const AO = `varying vec2 u;uniform sampler2D dep;uniform mat4 I,P;uniform vec2 px;uniform float R;
vec3 at(vec2 q){vec4 p=I*vec4(q*2.-1.,textureLod(dep,q,0.).x*2.-1.,1.);return p.xyz/p.w;}
void main(){float z=texture2D(dep,u).x;if(z>=1.){gl_FragColor=vec4(1.);return;}vec3 p=at(u),l=at(u-vec2(px.x,0.)),r=at(u+vec2(px.x,0.)),d=at(u-vec2(0.,px.y)),t=at(u+vec2(0.,px.y));
vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(t.z-p.z)?p-d:t-p,n=normalize(cross(dx,dy));vec2 q=mod(floor(gl_FragCoord.xy),4.);float turn=(q.x*4.+q.y+mod(q.x+q.y,2.)*7.)*.3927,sum=0.;
vec2 size=min(vec2(P[0][0],P[1][1])*.5*R/-p.z,vec2(.12));for(int i=0;i<16;i++){float k=(float(i)+.5)/16.,a=turn+k*21.;vec3 v=at(u+vec2(cos(a),sin(a))*size*k)-p;float e=length(v);sum+=max(0.,dot(n,v)/(e+1e-4)-.1-.002*-p.z)*smoothstep(R*1.4,R*.25,e);}
gl_FragColor=vec4(pow(clamp(1.-sum/16.*5.2,0.,1.),1.35));}`;
const AOBLUR = 'varying vec2 u;uniform sampler2D a,dep;uniform vec2 px;uniform mat4 I;float zed(vec2 q){vec4 p=I*vec4(0.,0.,textureLod(dep,q,0.).x*2.-1.,1.);return p.z/p.w;}void main(){float d=zed(u),s=0.,w=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 q=u+(vec2(float(x),float(y))-1.5)*px;float k=1./(1.+40.*abs(zed(q)-d)/max(1.,-d*.2));s+=textureLod(a,q,0.).x*k;w+=k;}gl_FragColor=vec4(s/w);}';

// the haze: a walk from the eye to the surface. The shadow map says where the sun gets in, every lamp has a cone. rgb: the light that the air adds, a: what is left of the picture
const HAZE = `${VIEW}
#include <packing>
${Air.SKY}
uniform sampler2D dep,sh;uniform mat4 shM;uniform vec4 hz,lp[${LAMPS}],ld[${LAMPS}];uniform vec3 lc[${LAMPS}];uniform float shOn,steps,lampK,beams;
float sunAt(vec3 p){if(shOn<.5)return 1.;vec4 q=shM*vec4(p,1.);vec3 s=q.xyz/q.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;return step(s.z-.0006,unpackRGBAToDepth(textureLod(sh,s.xy,0.)));}
float hg(float m,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*m,1.5));}
void main(){float z=texture2D(dep,u).x;vec4 p=I*vec4(u*2.-1.,z*2.-1.,1.);vec3 w=(C*vec4(p.xyz/p.w,1.)).xyz,d=w-eye;float D=length(d);d/=D;if(z>=1.)D=6000.;
float m=dot(d,sunD),g=min(hz.z,.78),near=min(D,170.),tr=1.,j=ign(gl_FragCoord.xy);vec3 flat_=normalize(vec3(d.x,.03,d.z)),amb=mix(bare(flat_),mix(zen,hor,.6),.35)*.92*mix(1.,.3+.7*(1.-cl.z*.86),smoothstep(.6,1.,cl.x)),sun=sunC*(min(hg(m,g),1.1)*.5+.012),sum=vec3(0.);
float a0=0.;for(int i=0;i<40;i++){if(float(i)>=steps)break;float k=(float(i)+1.)/steps,b=near*k*k,dt=b-a0,t=a0+dt*j;a0=b;vec3 q=eye+d*t;float v=hz.x*(exp(-max(q.y,0.)/hz.y)+hz.w*exp(-max(q.y,0.)*1.5)*smoothstep(3.,14.,t))*(.55+.9*textureLod(N3,q*.017+vec3(T*wind*.01,T*.004,0.),0.).a);
vec3 L=amb*(1.+flash*1.5)+sun*mix(1.,sunAt(q),beams);if(lampK>.01)for(int n=0;n<${LAMPS};n++){vec3 e=lp[n].xyz-q;float r2=dot(e,e);if(lp[n].w<=0.||r2>1600.)continue;float r=sqrt(r2),c=ld[n].w<-.99?1.:smoothstep(ld[n].w,ld[n].w+.22,dot(-e/r,ld[n].xyz));L+=lc[n]*lp[n].w*lampK*c*beams/(r2+.35)*(.05+.35*hg(dot(d,e/r),.6));}
float a=1.-exp(-v*dt);sum+=tr*a*L;tr*=1.-a;}
if(D>near){float y0=eye.y+d.y*near,y1=eye.y+d.y*D,o=abs(y1-y0)<.5?exp(-max(y0,0.)/hz.y)*(D-near):hz.y*(exp(-max(y0,0.)/hz.y)-exp(-max(y1,0.)/hz.y))/max(abs(d.y),1e-4);float a=1.-exp(-hz.x*abs(o));sum+=tr*a*(amb+sun*.5);tr*=1.-a;}
if(z>=1.){float k=mix(mix(1.,.22,smoothstep(.0,.22,d.y)),1.,smoothstep(.012,.028,hz.x));sum*=k;tr=mix(1.,tr,k);}gl_FragColor=vec4(sum,tr);}`;
const HAZEBLUR = 'varying vec2 u;uniform sampler2D a,dep;uniform vec2 px;uniform mat4 I;float zed(vec2 q){vec4 p=I*vec4(0.,0.,textureLod(dep,q,0.).x*2.-1.,1.);return min(6000.,-p.z/p.w);}void main(){float d=zed(u),w=0.;vec4 s=vec4(0.);for(int y=0;y<5;y++)for(int x=0;x<5;x++){vec2 q=u+(vec2(float(x),float(y))-2.)*px;float k=1./(1.+8.*abs(zed(q)-d)/(1.+d*.05));s+=textureLod(a,q,0.)*k;w+=k;}gl_FragColor=s/w;}';
// colour, contact shade and haze together; the haze is half as large, so it is taken from those of its neighbours that lie at the same depth
const COMP = 'varying vec2 u;uniform sampler2D c,ao,h,dep,hd;uniform vec2 px;uniform mat4 I;uniform float aoK;float zed(sampler2D t,vec2 q){vec4 p=I*vec4(0.,0.,textureLod(t,q,0.).x*2.-1.,1.);return min(6000.,-p.z/p.w);}void main(){vec4 s=texture2D(c,u);float z=texture2D(dep,u).x,d=zed(dep,u),w=0.;vec4 q=vec4(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 v=u+(vec2(float(x),float(y))-.5)*px;float k=1./(.02+abs(zed(dep,v)-d)/(1.+d*.05));q+=textureLod(h,v,0.)*k;w+=k;}q/=w;vec3 b=min(s.rgb,vec3(60.));if(z<1.)b*=mix(vec3(1.),mix(vec3(.05,.055,.08),vec3(1.),texture2D(ao,u).x),aoK);gl_FragColor=vec4(b*q.a+q.rgb,1.);}';
// the depth of the picture: every point is as large as it is out of focus, and what lies in front spreads over what lies behind
const FOCUS = `varying vec2 u;uniform sampler2D c,dep,half_;uniform vec2 size;uniform mat4 I;uniform float focus,open;float zed(vec2 q){vec4 p=I*vec4(0.,0.,textureLod(dep,q,0.).x*2.-1.,1.);return min(3000.,-p.z/p.w);}float coc(float d){return min(abs(1./focus-1./d)*open*size.y,size.y*.028);}
void main(){float d=zed(u),k=coc(d),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.9;vec3 s=textureLod(c,u,0.).rgb;float w=1.,R=size.y*.028;for(int i=0;i<64;i++){float r=sqrt((float(i)+.5)/64.)*R,a=float(i)*2.39996+j;vec2 q=u+vec2(cos(a),sin(a))*r/size;float e=zed(q),m=coc(e);if(e>d)m=min(m,k*1.6);float g=smoothstep(r-2.,r+2.,m);s+=mix(s/w,min(mix(textureLod(c,q,0.).rgb,textureLod(half_,q,0.).rgb,smoothstep(1.5,4.,m)),vec3(24.)),g);w+=1.;}gl_FragColor=vec4(s/w,k);}`;
// what the points left between them is filled from the neighbours, as far as the place is out of focus
const FILL = 'varying vec2 u;uniform sampler2D c;uniform vec2 size;void main(){vec4 a=textureLod(c,u,0.);float r=min(a.a*.13,size.y*.0032),w=1.;vec3 s=a.rgb;if(r>.4)for(int i=0;i<12;i++){float q=float(i),t=q*2.39996,e=sqrt((q+.5)/12.)*2.2*r;vec4 b=textureLod(c,u+vec2(cos(t),sin(t))*e/size,0.);float k=smoothstep(a.a*.4,a.a*.8,b.a);s+=b.rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}';
const COPY = 'varying vec2 u;uniform sampler2D c;uniform float k;void main(){gl_FragColor=vec4(texture2D(c,u).rgb*k,1.);}';
// the glow: the picture gets smaller six times and comes back, so a lamp has a hard core and a halo as wide as the street
const DOWN = 'varying vec2 u;uniform sampler2D c;uniform vec2 px;uniform float first;vec3 s(float x,float y){vec3 v=min(texture2D(c,u+vec2(x,y)*px).rgb,vec3(40.));return first>.5?v/(1.+max(v.r,max(v.g,v.b))*.04):v;}void main(){vec3 a=s(0.,0.)*.125;a+=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125;a+=(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625;a+=(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125;gl_FragColor=vec4(a,1.);}';
const UP = 'varying vec2 u;uniform sampler2D c,b;uniform vec2 px;uniform float k;void main(){vec3 a=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)a+=texture2D(c,u+vec2(float(x),float(y))*px).rgb*float((2-abs(x))*(2-abs(y)))/16.;gl_FragColor=vec4(texture2D(b,u).rgb+a*k,1.);}';
// the film: exposure, glow, the AgX curve (Troy Sobotka; the polynomial is by Benjamin Wrensch), contrast, colour of light and shade, edges of the glass, grain
const FILM = `varying vec2 u;uniform sampler2D c,b;uniform vec2 size;uniform float ev,glow,T,grain;uniform vec4 gr;uniform float vig;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.);vec3 a=v*v,q=a*a;v=15.5*q*a-40.14*q*v+31.96*q-6.868*a*v+.4298*a+.1191*v-.00232;
return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;}
void main(){vec2 q=u-.5;vec3 x=texture2D(c,u).rgb,g=texture2D(b,u).rgb/3.4;x=mix(x,g,glow)*ev;x*=1.-vig*smoothstep(.25,1.05,dot(q*vec2(1.,1.15),q*vec2(1.,1.15))*2.6);
x=clamp(agx(x*1.18),0.,1.);x=pow(x,vec3(1.+.42*(gr.x-1.)));float l=dot(x,vec3(.2126,.7152,.0722));x=mix(x,mix(x*x*(3.-2.*x),x,.35),clamp(gr.x-1.,0.,1.)*2.2);l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,gr.y*1.12);
x+=gr.z*vec3(.13,.045,-.13)*l*l*(1.15-l);x+=gr.w*vec3(-.05,-.004,.075)*(1.-l)*(1.-l)*smoothstep(0.,.12,l+.03);
vec2 f=gl_FragCoord.xy;float n=h12(f+fract(T*7.13)*917.)+h12(f*1.3+fract(T*3.7)*311.)-1.;x+=n*grain*(.35+.65*(1.-l));x+=(h12(f+.5)-.5)/255.;gl_FragColor=vec4(clamp(x,0.,1.),1.);}`;

const benches = new WeakMap();
function bench(T3, R, W, H) {
  let b = benches.get(R); if (b && b.W === W && b.H === H) return b; if (b) b.free();
  const all = [], target = (w, h, o = {}) => { const t = new T3.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); all.push(t); return t; };
  const deep = (w, h, o = {}) => { const t = target(w, h, { depthBuffer: true, ...o }); t.depthTexture = new T3.DepthTexture(t.width, t.height, T3.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = T3.NearestFilter; return t; };
  const h = Math.round(W / 2), v = Math.round(H / 2), t = {
    sky: target(h, v), main: deep(W, H, { samples: 4 }), ao: target(h, v), aob: target(h, v), hz: target(h, v), hzb: target(h, v), hdr: target(W, H), foc: target(W, H), fil: target(W, H), acc: target(W, H),
    msky: target(h / 2, v / 2), mir: deep(h, v), mhz: target(h / 2, v / 2), mout: target(h, v, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }),
    down: Array.from({ length: 6 }, (_, i) => target(W / 2 ** (i + 1), H / 2 ** (i + 1))), up: Array.from({ length: 6 }, (_, i) => target(W / 2 ** (i + 1), H / 2 ** (i + 1))),
  };
  const mats = [], pass = (f, u, o = {}) => { const m = new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, blending: T3.NoBlending, toneMapped: false, uniforms: u, ...o }); mats.push(m); return m; };
  const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)), stage = new T3.Scene(), eye = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; stage.add(quad);
  const run = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(stage, eye); };
  const V = (x = 0, y = 0) => ({ value: new T3.Vector2(x, y) }), N = (x = 0) => ({ value: x }), view = () => ({ I: { value: null }, C: { value: null }, P: { value: null }, eye: { value: new T3.Vector3() } });
  b = { W, H, t, run, pass, V, N, view, worlds: new WeakMap(), free() { all.forEach(x => { if (x.depthTexture) x.depthTexture.dispose(); x.dispose(); }); mats.forEach(m => m.dispose()); quad.geometry.dispose(); } };
  b.m = {
    ao: pass(AO, { ...view(), dep: N(null), px: V(2 / W, 2 / H), R: N(1.5) }), aob: pass(AOBLUR, { ...view(), a: N(null), dep: N(null), px: V(2 / W, 2 / H) }), hzb: pass(HAZEBLUR, { ...view(), a: N(null), dep: N(null), px: V(2 / W, 2 / H) }),
    comp: pass(COMP, { ...view(), c: N(null), ao: N(null), h: N(null), dep: N(null), px: V(), aoK: N(1) }), focus: pass(FOCUS, { ...view(), c: N(null), half_: N(null), dep: N(null), size: V(W, H), focus: N(5), open: N(0) }), fill: pass(FILL, { c: N(null), size: V(W, H) }), copy: pass(COPY, { c: N(null), k: N(1) }), add: pass(COPY, { c: N(null), k: N(1) }, { blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor }),
    down: pass(DOWN, { c: N(null), px: V(), first: N(0) }), up: pass(UP, { c: N(null), b: N(null), px: V(), k: N(1) }),
    film: pass(FILM, { c: N(null), b: N(null), size: V(W, H), ev: N(1), glow: N(.06), T: N(0), grain: N(.03), gr: { value: new T3.Vector4() }, vig: N(.2) }),
  };
  benches.set(R, b); return b;
}
/** The passes that read the uniforms of one world */
function own(T3, B, world) {
  let o = B.worlds.get(world); if (o) return o; const U = world.U, { pass, N, view } = B, list = n => ({ value: Array.from({ length: LAMPS }, () => new T3[n]()) });
  o = { sky: pass(SKYF, { ...U, ...view(), disc: N(1) }), haze: pass(HAZE, { ...U, ...view(), dep: N(null), sh: N(null), shM: { value: new T3.Matrix4() }, shOn: N(0), steps: N(30), beams: N(1), lp: list('Vector4'), ld: list('Vector4'), lc: list('Vector3') }) };
  // the sky stands behind everything: a sheet that covers the picture, so that the edges of things are smoothed against it
  const back = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D c;uniform vec2 res,tx;void main(){vec2 u=gl_FragCoord.xy/res;vec3 s=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=textureLod(c,u+vec2(float(x),float(y))*tx,0.).rgb;gl_FragColor=vec4(s/9.,1.);}', uniforms: { c: N(null), res: { value: new T3.Vector2() }, tx: { value: new T3.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false }));
  back.frustumCulled = false; back.renderOrder = -1000; world.scene.add(back); o.back = back; o.mc = new T3.PerspectiveCamera(); o.mc.matrixAutoUpdate = false; o.flip = new T3.Matrix4().makeScale(-1, 1, 1); B.worlds.set(world, o); return o;
}
const aim = (m, cam) => { const u = m.uniforms; u.I.value = cam.projectionMatrixInverse; u.C.value = cam.matrixWorld; u.P.value = cam.projectionMatrix; u.eye.value.setFromMatrixPosition(cam.matrixWorld); return u; };

/** All programs of a world at once, before one of them is asked for: the card compiles them side by side, and not one after another */
function warm(T3, R, B, world, o) {
  const s = new T3.Scene(), g = new T3.PlaneGeometry(2, 2), eye = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); for (const m of [...Object.values(B.m), o.sky, o.haze]) s.add(new T3.Mesh(g, m)); R.setRenderTarget(B.t.main); R.compile(s, eye); R.compile(world.scene, world.camera); if (world.falling) R.compile(world.falling, world.camera); o.warm = true;
}
/** The nearest lamps of the world into the haze */
function lampsOf(world, eye, u) {
  const L = world.near ? world.near.map(l => ({ l })) : (world.lamps || []).filter(l => l.power > 0).map(l => ({ l, d: Math.hypot(l.at[0] - eye.x, l.at[1] - eye.y, l.at[2] - eye.z) })).sort((a, b) => a.d - b.d);
  for (let i = 0; i < LAMPS; i++) { const q = L[i] && L[i].l; if (!q) { u.lp.value[i].set(0, 0, 0, 0); continue; } u.lp.value[i].set(...q.at, q.power * (q.haze ?? 1)); u.lc.value[i].set(...q.color); u.ld.value[i].set(...(q.dir || [0, -1, 0]), q.cone === undefined ? -1 : q.cone); }
}
/** One moment: the world from a camera into a picture. small: for the mirror */
function shoot(T3, R, B, world, o, cam, small, has) {
  const { t, m, run } = B, sky = small ? t.msky : t.sky, main = small ? t.mir : t.main, hz = small ? t.mhz : t.hz, out = small ? t.mout : t.hdr, S = aim(o.sky, cam); S.disc.value = 1; run(o.sky, sky);
  const b = o.back.material.uniforms; b.c.value = sky.texture; b.res.value.set(main.width, main.height); b.tx.value.set(1 / sky.width, 1 / sky.height); R.setRenderTarget(main); R.clear(); R.render(world.scene, cam); R.shadowMap.autoUpdate = false;
  const dep = main.depthTexture, h = aim(o.haze, cam), sun = world.sun; h.dep.value = dep; h.steps.value = small ? 12 : 32; h.beams.value = has('beams') ? 1 : 0; h.shOn.value = 0; if (sun && sun.shadow.map) { h.sh.value = sun.shadow.map.texture; h.shM.value.copy(sun.shadow.matrix); h.shOn.value = 1; }
  lampsOf(world, world.camera.position, h); const keep = world.U.hz.value.x; if (!has('haze')) world.U.hz.value.x = 0; run(o.haze, hz); world.U.hz.value.x = keep; let haze = hz;
  if (!small) { const q = aim(m.hzb, cam); q.a.value = hz.texture; q.dep.value = dep; run(m.hzb, t.hzb); haze = t.hzb; if (has('ao')) { const a = aim(m.ao, cam); a.R.value = world.reach || 1.5; a.dep.value = dep; run(m.ao, t.ao); const c = aim(m.aob, cam); c.a.value = t.ao.texture; c.dep.value = dep; run(m.aob, t.aob); } }
  const c = aim(m.comp, cam); c.c.value = main.texture; c.ao.value = t.aob.texture; c.h.value = haze.texture; c.dep.value = dep; c.px.value.set(1 / haze.width, 1 / haze.height); c.aoK.value = !small && has('ao') ? .92 : 0; run(m.comp, out);
  const lens = world.view && world.view.cam; let res = out; if (!small && lens && lens.open > 0 && has('focus')) { const f = aim(m.focus, cam); f.c.value = out.texture; f.dep.value = dep; f.focus.value = lens.focus; f.open.value = lens.open; const d = m.down.uniforms; d.c.value = out.texture; d.px.value.set(1 / out.width, 1 / out.height); d.first.value = 0; run(m.down, t.down[0]); f.half_.value = t.down[0].texture; run(m.focus, t.foc); m.fill.uniforms.c.value = t.foc.texture; run(m.fill, t.fil); res = t.fil; }
  return res;
}
/** What falls is drawn once for a picture, with the whole line that it leaves while the shutter is open: many short lines would look like a comb */
function fall(R, world, cam, main, to) { const f = world.falling.userData.see; if (f) f(main.depthTexture, cam, main.width, main.height); const a = R.autoClear; R.autoClear = false; R.setRenderTarget(to); R.render(world.falling, cam); R.autoClear = a; }
/** The world from under the ground: the same camera mirrored in the plane y, and mirrored again from left to right to keep the faces outside */
function mirrored(T3, o, cam, y) {
  const c = o.mc, S = new T3.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * y, 0); c.matrix.copy(S).multiply(cam.matrixWorld).multiply(o.flip); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(true); return c;
}

/**
 * Take a picture. moments: the seconds that the shutter is open for (one: a sharp frame). skip: what is left out, to see what it does:
 * haze, beams, ao, mirror, inside (the light that goes through snow, needles, wax), focus, falling, bloom, grade.
 */
function render(T3, R, world, { W = R.domElement.width, H = R.domElement.height, moments = [0], skip = [], grain = .02 } = {}) {
  const B = bench(T3, R, W, H), { t, m, run } = B, o = own(T3, B, world), has = k => !skip.includes(k), n = moments.length, auto = R.shadowMap.autoUpdate, cam = world.camera; let state, last; world.U.deepK.value = has('inside') ? 1 : 0;
  // the middle of the shutter comes last: its depth and its places serve for what falls
  const order = n > 1 ? [...moments.filter((_, i) => i !== n >> 1), moments[n >> 1]] : moments;
  order.forEach((u, i) => {
    state = world.pose(u); cam.updateMatrixWorld(); const P = cam.projectionMatrix;
    if (n > 1) { const jx = ((i * .7548777) % 1) - .5, jy = ((i * .5698403) % 1) - .5; P.elements[8] += 2 * jx / W; P.elements[9] += 2 * jy / H; } cam.projectionMatrixInverse.copy(P).invert(); if (!o.warm) warm(T3, R, B, world, o);
    R.shadowMap.autoUpdate = true; R.shadowMap.needsUpdate = true; const M = world.mirror, on = M && has('mirror') && M.on !== false; world.U.mirK.value = 0;
    if (on) { const mc = mirrored(T3, o, cam, M.y), hide = (M.hide || []).filter(q => q.visible); hide.forEach(q => { q.visible = false; }); world.U.clipY.value = M.y - .01; shoot(T3, R, B, world, o, mc, true, has); world.U.clipY.value = -1e4; hide.forEach(q => { q.visible = true; }); world.U.mirK.value = 1; world.U.mir.value = t.mout.texture; }
    world.U.res.value.set(W, H); const shot = shoot(T3, R, B, world, o, cam, false, has); last = shot; R.shadowMap.autoUpdate = auto;
    if (n > 1) { const q = i ? m.add : m.copy; q.uniforms.c.value = shot.texture; q.uniforms.k.value = 1 / n; const a = R.autoClear; R.autoClear = !i; run(q, t.acc); R.autoClear = a; }
  });
  world.U.mir.value = null; const pic = n > 1 ? t.acc : last; if (world.falling && has('falling')) fall(R, world, cam, t.main, pic); const f = m.film.uniforms, g = has('grade') ? state.grade : [1, 1, 0, 0, 0];
  if (has('bloom')) { let from = pic; t.down.forEach((d, i) => { const u = m.down.uniforms; u.c.value = from.texture; u.px.value.set(1 / from.width, 1 / from.height); u.first.value = i ? 0 : 1; run(m.down, d); from = d; }); for (let i = 4; i >= 0; i--) { const u = m.up.uniforms, big = i === 4 ? t.down[5] : t.up[i + 1]; u.c.value = big.texture; u.b.value = t.down[i].texture; u.px.value.set(1 / big.width, 1 / big.height); u.k.value = [.95, .85, .8, .75, .7][i]; run(m.up, t.up[i]); } f.b.value = t.up[0].texture; }
  f.c.value = pic.texture; if (!has('bloom')) f.b.value = pic.texture; f.glow.value = has('bloom') ? .06 + .1 * (state.lamps || 0) + (state.haze ? Math.min(.1, state.haze[0] * 4) : 0) : 0; f.ev.value = state.ev; f.T.value = moments[n >> 1]; f.grain.value = has('grade') ? grain : 0; f.gr.value.set(g[0], g[1], g[2], g[3]); f.vig.value = g[4]; run(m.film, null); return R.domElement;
}
/** The seconds inside a frame. shutter: how long it is open, as a part of a frame (.5 is a film camera); n: how many moments */
const momentsOf = (t, { fps = 30, shutter = .5, n = 1 } = {}) => n <= 1 ? [t] : Array.from({ length: n }, (_, i) => Math.max(0, t + ((i + .5) / n - .5) * shutter / fps));

return { render, momentsOf, LAMPS };
});
