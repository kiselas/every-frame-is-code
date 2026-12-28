// Light and shaders for the Three.js scenes of the kit (44-light.md): a mood instead of a list of lamps, and one finishing pass that a bare Three.js
// render lacks: contact shade where things meet, crisp edges, glow around what shines, light and shadow on the page behind the scene.
//
//   const rig = Light.rig(THREE, scene, { mood: 'evening', theme: T, lamps: [{ at: [2, 4, -2], color: '#ffd9a0', power: 1 }] })
//   rig.set({ on: 1, focus: .5, x: -2 })            every frame: how far the lamps are on, how much the light closes in, and on whom
//   const canvas = Light.render(THREE, renderer, scene, camera, rig, { x, y, r })     the pool of light on the wall, in pixels
//
// The scene stays transparent: the page (paper, grid, chalk) shows behind it, and the wall only gets shade and light laid over it, as strong as the
// text of the theme can bear (Light.bounds). Everything is a pure function of what rig.set() was given: no clock, no random. WebGL 2, Three.js r160.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Light = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const rgb = h => { let s = String(h).replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255); };
const lum = c => { const [r, g, b] = c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// key: [colour, power, from]; sky / ground / fill: the light from everywhere; rim: from behind ('accent' takes the theme's colour);
// face: a soft light from the camera, because a face has to be read in every mood and in every skin;
// wall: the shade laid over the page [colour, amount]; pool: the light on the wall [colour, amount, size]; lamp: how much the set's own lamps count
const MOODS = {
  day: { doc: 'a clear room, soft shadows: the default', key: ['#fff3df', 2.1, [-4.5, 9, 8]], sky: '#ffffff', ground: '#c9c4cf', fill: 1.6, rim: ['accent', 1.1], wall: ['#2a2440', .05], pool: ['#fff6e2', .3, 1], lamp: .5, shade: .2, face: ['#ffffff', .35] },
  evening: { doc: 'a low warm sun from the side, long shadows, cool shade', key: ['#ffb877', 2.8, [-7, 5, 6.5]], sky: '#b9b4e6', ground: '#8a6f86', fill: 1.15, rim: ['#ff8a5c', 1.5], wall: ['#5a2f5e', .2], pool: ['#ffc98a', .5, .95], lamp: 1, shade: .34, face: ['#ffe9d6', 1.15] },
  night: { doc: 'moonlight, and the lamps of the set do the rest', key: ['#9db8ff', 1.35, [-5, 9, 6]], sky: '#8fa4e8', ground: '#3d3a63', fill: .95, rim: ['#8fb4ff', 1.6], wall: ['#0d1230', .5], pool: ['#8ea6f2', .16, .8], lamp: 2, shade: .4, face: ['#f1ecff', 1.25] },
  neon: { doc: 'two coloured lights from the sides, dark between them', key: ['#ff5fa8', 1.9, [-7, 5, 5]], sky: '#a79bff', ground: '#3a2a66', fill: .95, rim: ['#38e0ff', 3.2], wall: ['#1c0f3c', .42], pool: ['#ff6fb4', .28, .8], lamp: 1.4, shade: .34, face: ['#fff0f4', 1.35] },
  window: { doc: 'the light comes from a window behind: a bright edge, a dim soft front', key: ['#fff1dc', 1.5, [3.5, 9, -6]], sky: '#d6d3cc', ground: '#8f8478', fill: 1.0, rim: ['#fff4e2', 2.2], wall: ['#2a2622', .22], pool: ['#fff2dc', .3, .8], lamp: .8, shade: .42, face: ['#fff3e6', .55] },
  stage: { doc: 'a theatre spot on the one who matters, the room falls away', key: ['#fff0d2', 2.7, [-1.5, 11, 7]], sky: '#c3bfe0', ground: '#5b5470', fill: .75, rim: ['#ffe2b0', 1.3], wall: ['#120e1f', .46], pool: ['#ffeccb', .55, .62], lamp: .7, shade: .46, face: ['#fff4e4', .7] },
};

/** How strong the shade and the light on the wall may be before the text of the theme gets hard to read: ink at 5:1, the accent (large type) at 3:1, or as close to
 *  what the bare theme gives. -> { wall, pool } */
function bounds(mood, T) {
  const m = MOODS[mood], bg = rgb(T.bg), texts = [[rgb(T.ink), 5], [rgb(T.accent), 3]];
  const most = (color, want, under) => { for (let k = want; k > .01; k -= .01) if (texts.every(([c, need]) => contrast(c, mix(under, color, k)) >= Math.min(need, contrast(c, bg) * .92))) return k; return 0; };
  const wall = most(rgb(m.wall[0]), m.wall[1], bg);
  return { wall, pool: most(rgb(m.pool[0]), m.pool[1], bg) };
}

/**
 * Materials by name for a scene that has a studio around it (scene.environment = Light.studio(...)): what shines needs something to mirror.
 * color: the material's own colour; without one it takes the colour it is given.
 */
const MATERIALS = {
  matte: { doc: 'paint, paper, clay', metalness: 0, roughness: .9 },
  plastic: { doc: 'a smooth shell with soft highlights', metalness: 0, roughness: .36, coat: .35 },
  rubber: { doc: 'dark and dull: a grip, a tyre, a seal', metalness: 0, roughness: .82 },
  metal: { doc: 'brushed aluminium: takes a colour, like an anodised part', metalness: .9, roughness: .34 },
  steel: { doc: 'polished steel: a spring, a screw, a blade', metalness: 1, roughness: .2, color: '#c9ced6' },
  brass: { doc: 'a warm yellow metal: a contact, a valve', metalness: 1, roughness: .26, color: '#d9ab52' },
  copper: { doc: 'a red metal: a wire, a coil', metalness: 1, roughness: .28, color: '#d07a4c' },
  glass: { doc: 'clear, with bright reflections', metalness: 0, roughness: .06, coat: 1, opacity: .42 },
  glow: { doc: 'a lamp: it shines when it is named', metalness: 0, roughness: .5, color: '#ffe9a8' },
};
function material(T3, name, color = '#ffffff') {
  const m = MATERIALS[name]; if (!m) throw new Error(`light: no material "${name}" (${Object.keys(MATERIALS).join(', ')})`);
  return new T3.MeshPhysicalMaterial({ color: m.color || color, metalness: m.metalness, roughness: m.roughness, clearcoat: m.coat || 0, clearcoatRoughness: .18, transparent: !!m.opacity, opacity: m.opacity || 1, side: m.opacity ? T3.FrontSide : T3.DoubleSide, envMapIntensity: 1 });
}
/** A small photo studio to be mirrored: a room, a big soft window on the left, a strip on the right, a light above, in the colours of the mood. */
const studios = new WeakMap();
function studio(T3, renderer, mood = 'day') {
  let own = studios.get(renderer); if (!own) studios.set(renderer, own = new Map()); if (own.has(mood)) return own.get(mood);
  const m = MOODS[mood], s = new T3.Scene(), flat = (c, k) => new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(k), side: T3.DoubleSide }), rim = m.rim[0] === 'accent' ? '#ffffff' : m.rim[0], k = clamp(m.fill / 1.6, .5, 1);
  s.add(new T3.Mesh(new T3.BoxGeometry(20, 20, 20), [m.sky, m.sky, m.sky, m.ground, m.sky, m.sky].map((c, i) => flat(c, (i === 3 ? .22 : .42) * k))));
  const panel = (c, p, w, h, x, y, z) => { const q = new T3.Mesh(new T3.PlaneGeometry(w, h), flat(c, p)); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
  panel(m.key[0], 5 * k, 6, 11, -8, 3, 4); panel(rim, 3.6 * k, 2, 12, 8.5, 1, 2); panel(m.key[0], 2.4 * k, 9, 5, 0, 9, 1); panel(m.face[0], 1.1 * k, 3, 9, 3, 1, 9);
  const g = new T3.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); own.set(mood, t); return t;
}

/** The lights of a scene. theme needs bg, ink, accent. lamps: what shines in the set, each { at, color, power }.
 *  studio: the scene has a studio around it, which gives light too, so the lamps are weaker. */
function rig(T3, scene, { mood = 'day', theme, lamps = [], span = 9, studio = false, wall: wallAt = -3.46 } = {}) {
  const named = MOODS[mood], m = named && studio ? { ...named, fill: named.fill * .3, key: [named.key[0], named.key[1] * .62, named.key[2]], face: [named.face[0], named.face[1] * .4], rim: [named.rim[0], named.rim[1] * .7], shade: named.shade * .55 } : named; if (!m) throw new Error(`light: no mood "${mood}" (${Object.keys(MOODS).join(', ')})`);
  const colour = c => c === 'accent' ? theme.accent : c, dark = lum(rgb(theme.bg)) < .16;
  const tint = (c, k) => new T3.Color(c).lerp(new T3.Color(dark ? theme.ink : theme.bg), k);              // the room takes a little of the page's colour
  const hemi = new T3.HemisphereLight(tint(m.sky, .25), tint(m.ground, .25), m.fill); scene.add(hemi);
  const key = new T3.DirectionalLight(m.key[0], m.key[1]); key.position.set(...m.key[2]); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span * .75, near: .5, far: 34 }); key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .03; key.shadow.radius = 5; scene.add(key);
  const rim = new T3.DirectionalLight(colour(m.rim[0]), m.rim[1]); rim.position.set(5, 5, -5); scene.add(rim);
  const side = new T3.DirectionalLight(colour(m.rim[0]), m.rim[1] * .45); side.position.set(8, 3, 3); scene.add(side);
  const face = new T3.DirectionalLight(m.face[0], m.face[1]); face.position.set(1.5, 4.5, 14); scene.add(face);
  const spot = new T3.SpotLight(m.key[0], 0, 40, .34, .7, 0); spot.position.set(0, 13, 10); scene.add(spot, spot.target);
  const points = lamps.map(l => { const p = new T3.PointLight(l.color, 0, l.reach || 14, 1.6); p.position.set(...l.at); scene.add(p); return { p, always: !!l.always, power: (l.power || 1) * 16 * Math.max(m.lamp, l.always ? .5 : 0) }; });
  const cap = bounds(mood, theme), state = { on: 0, focus: 0, x: 0 };
  // the page behind the scene takes the shadow of the key light
  const wall = new T3.Mesh(new T3.PlaneGeometry(80, 60), new T3.ShadowMaterial({ color: m.wall[0], opacity: m.shade * (dark ? 1.5 : 1) })); wall.position.z = wallAt; wall.receiveShadow = true; scene.add(wall);
  return {
    mood, m, cap, state, wall, dark,
    set({ on = 0, focus = 0, x = 0, y = 1.8 } = {}) {
      Object.assign(state, { on, focus, x });
      const k = 1 - .34 * focus;
      hemi.intensity = m.fill * k; key.intensity = m.key[1] * k; rim.intensity = m.rim[1] * (1 + .35 * focus); face.intensity = m.face[1] * (1 - .15 * focus);
      spot.intensity = 1.5 * focus; spot.position.x = x * .55; spot.target.position.set(x, y, 0);
      for (const { p, power, always } of points) p.intensity = power * (always ? 1 : on);              // always: a fire burns by itself
    },
  };
}

// ---------------------------------------------------------------- the finishing pass
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
// a body with bones, a face with shapes and a cloud of copies stand here as they stand in the picture
const GBUF = { v: '#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nattribute vec3 corner;attribute vec2 ae;uniform float round_;varying vec3 n;varying float d;varying vec2 AE;void main(){AE=ae;\n#include <beginnormal_vertex>\n#include <morphnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\nmat4 M=modelMatrix;mat3 Q=mat3(1.);\n#ifdef USE_INSTANCING\nM=modelMatrix*instanceMatrix;Q=mat3(instanceMatrix);\n#endif\nvec3 S=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz));bool box=dot(corner,corner)>.5;float r=min(round_,.42*min(S.x,min(S.y,S.z)));vec4 p=viewMatrix*M*vec4(box?corner*.5-corner*r/S+normal*r/S:transformed,1.);n=normalMatrix*(Q*(box?normal*S:objectNormal));d=-p.z;gl_Position=projectionMatrix*p;}', f: 'varying vec3 n;varying float d;varying vec2 AE;uniform vec4 cutA,cutB;void main(){{float u=(AE.x-cutA.x)/cutA.y,k=abs(u);if(cutB.z+cutB.w>.8&&k<1.){float m=cutA.z+cutB.x*(u*u-.16)+cutB.y*u,q=pow(1.-pow(k,2.4-.4*cutA.w),.62-.12*cutA.w);if(AE.y<m+cutB.z*q&&AE.y>m-cutB.w*q)discard;}}gl_FragColor=vec4(normalize(n),d);}' };
// contact shade: 14 points on a spiral over the surface; the spiral turns from pixel to pixel in a 4x4 pattern, and the blur takes the pattern out
const AO = `varying vec2 u;uniform sampler2D g;uniform mat4 P,I;uniform vec2 px;uniform float R,ortho;
vec3 at(vec2 q,float d){vec4 r=I*vec4(q*2.-1.,-1.,1.);vec3 v=r.xyz/r.w;return ortho>.5?vec3(v.xy,-d):v*(d/-v.z);}
void main(){vec4 c=texture2D(g,u);if(c.w<=0.){gl_FragColor=vec4(1.);return;}
vec3 p=at(u,c.w),n=c.xyz;vec2 q=mod(floor(gl_FragCoord.xy),4.);float turn=(q.x*4.+q.y+mod(q.x+q.y,2.)*7.)*.3927,sum=0.;
vec2 size=vec2(P[0][0],P[1][1])*.5*R/(ortho>.5?1.:c.w);
for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=turn+k*21.;vec2 s=u+vec2(cos(a),sin(a))*size*k;float d=texture2D(g,s).w;if(d<=0.)continue;
vec3 v=at(s,d)-p;float l=length(v);sum+=max(0.,dot(n,v)/(l+1e-4)-.12)*smoothstep(R*1.35,R*.25,l);}
gl_FragColor=vec4(clamp(1.-sum/14.*2.5,0.,1.));}`;
const AOBLUR = `varying vec2 u;uniform sampler2D a,g;uniform vec2 px;void main(){float d=texture2D(g,u).w,s=0.,w=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 q=u+(vec2(float(x),float(y))-1.5)*px;float k=1./(1.+60.*abs(texture2D(g,q).w-d));s+=texture2D(a,q).x*k;w+=k;}gl_FragColor=vec4(s/w);}`;
const BRIGHT = 'varying vec2 u;uniform sampler2D c;void main(){vec4 s=texture2D(c,u);float m=max(s.r,max(s.g,s.b));gl_FragColor=vec4(min(s.rgb,vec3(4.))*smoothstep(1.45,2.1,m),1.);}';
const BLUR = 'varying vec2 u;uniform sampler2D c;uniform vec2 d;void main(){vec3 s=texture2D(c,u).rgb*.1964;s+=(texture2D(c,u+d*1.41).rgb+texture2D(c,u-d*1.41).rgb)*.2969;s+=(texture2D(c,u+d*3.29).rgb+texture2D(c,u-d*3.29).rgb)*.0945;s+=(texture2D(c,u+d*5.18).rgb+texture2D(c,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(s,1.);}';
const FINAL = `varying vec2 u;uniform sampler2D c,g,a,b;uniform vec2 px,size;uniform vec3 pool,poolC,shadeC,aoC;uniform float poolK,shadeK,edge,glow,aoK,soft;uniform mat4 P,I;uniform vec3 mirror,eye,top;
vec3 enc(vec3 x){x=max(x,0.);return mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 s=texture2D(c,u),n=texture2D(g,u);float ao=texture2D(a,u).x,bl=0.;
// what is far is out of focus; the taps do not reach what stands in front
if(soft>0.&&(n.w>soft||n.w<=0.)){bl=n.w<=0.?1.:smoothstep(soft,soft*1.55,n.w);vec4 q=vec4(0.);float k=0.;for(int i=0;i<20;i++){float f=float(i),r=sqrt((f+.5)/20.)*7.5*bl;vec2 v=u+vec2(cos(f*2.4),sin(f*2.4))*r*px/1.6;float d=texture2D(g,v).w,w=d<=0.||d>soft?1.:0.;q+=min(texture2D(c,v),vec4(6.))*w;k+=w;}if(k>0.)s=q/k;ao=mix(ao,1.,bl*.6);}
// a wet or polished surface that looks up: a ray goes from it over the picture until it meets something nearer than itself
float wet=n.w>mirror.z?mirror.y:mirror.x;
if(wet>0.&&n.w>0.&&dot(n.xyz,top)>.9){vec4 f=I*vec4(u*2.-1.,-1.,1.);vec3 p=f.xyz/f.w;p*=n.w/-p.z;vec3 e=normalize(p),h=p+eye,m=normalize(top+vec3(sin(h.x*7.+sin(h.z*3.)*2.)*.012+sin(h.x*23.+h.z*5.)*.006,0.,sin(h.z*9.+sin(h.x*4.)*1.6)*.02)),v=reflect(e,m);
float go=.05*(1.+.8*hash(gl_FragCoord.xy)),far=0.;vec3 q=p,hit=vec3(0.);float got=0.;for(int i=0;i<30;i++){q+=v*go;far+=go;go*=1.135;vec4 w=P*vec4(q,1.);vec2 z=w.xy/w.w*.5+.5;if(z.x<0.||z.x>1.||z.y>1.||q.z>-1.)break;float d=texture2D(g,z).w;if(d>0.&&-q.z>d+.01&&-q.z-d<.35+go*1.6){vec4 k=texture2D(c,z);hit=min(k.rgb,vec3(3.));got=k.a*smoothstep(0.,.06,min(z.x,1.-z.x))*exp(-far*.16);break;}}
float a=1.-clamp(dot(-e,m),0.,1.),k=wet*(.25+.75*a*a);s.rgb=mix(s.rgb*(1.-.22*wet),hit,got*k);}
float al=clamp(s.a,0.,1.);
vec4 l=texture2D(g,u-vec2(px.x,0.)),r=texture2D(g,u+vec2(px.x,0.)),d=texture2D(g,u-vec2(0.,px.y)),t=texture2D(g,u+vec2(0.,px.y));
float same=step(abs(l.w-n.w)+abs(r.w-n.w)+abs(d.w-n.w)+abs(t.w-n.w),.5),bend=clamp((r.x-l.x)+(t.y-d.y),-1.,1.)*same*(1.-bl);
vec3 x=al>0.?s.rgb/al:vec3(0.);x*=mix(aoC,vec3(1.),mix(1.,ao,aoK));x*=1.+edge*bend;x/=max(1.,max(x.r,max(x.g,x.b)));
x=enc(x);x=mix(x,x*x*(3.-2.*x),.22);
vec4 o=vec4(x*al,al);
float open=1.-al;vec2 q=(vec2(u.x,1.-u.y)*size-pool.xy)/pool.z;float k=exp(-dot(q,q));
float sh=shadeK*(1.-k*.85)+(1.-ao)*.34*aoK;o+=vec4(shadeC*sh,sh)*open;
float li=poolK*k;o=vec4(o.rgb*(1.-li*open)+poolC*li*open,o.a+li*open*(1.-o.a));
vec3 w=enc(texture2D(b,u).rgb)*glow;float m=max(w.r,max(w.g,w.b));if(m>.002){vec3 h=w/m;m=min(m,.8);o=vec4(o.rgb*(1.-m)+h*m,o.a+m*(1.-o.a));}
o.rgb+=(hash(gl_FragCoord.xy)-.5)/255.*o.a;o.rgb=clamp(o.rgb,0.,o.a);gl_FragColor=o;}`;

const benches = new WeakMap();
function bench(T3, renderer, W, H) {
  let b = benches.get(renderer); if (b && b.W === W && b.H === H) return b;
  if (b) b.free();
  const target = (w, h, o = {}) => new T3.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
  const near = { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
  const t = { color: target(W, H, { depthBuffer: true, samples: 4 }), g: target(W, H, { depthBuffer: true, ...near }), ao: target(W / 2, H / 2), aob: target(W / 2, H / 2), b1: target(W / 4, H / 4), b2: target(W / 4, H / 4) };
  const pass = (f, uniforms) => new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, blending: T3.NoBlending, toneMapped: false, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) });
  const V = (x, y) => new T3.Vector2(x, y), C = () => new T3.Vector3();
  const m = {
    ao: pass(AO, { g: t.g.texture, P: null, I: null, px: V(2 / W, 2 / H), R: .95, ortho: 0 }), aob: pass(AOBLUR, { a: t.ao.texture, g: t.g.texture, px: V(2 / W, 2 / H) }),
    bright: pass(BRIGHT, { c: t.color.texture }), blur: pass(BLUR, { c: null, d: V(0, 0) }),
    final: pass(FINAL, { c: t.color.texture, g: t.g.texture, a: t.aob.texture, b: t.b1.texture, px: V(1.6 / W, 1.6 / H), size: V(W, H), pool: C(), poolC: C(), shadeC: C(), aoC: C(), poolK: 0, shadeK: 0, soft: 0, P: null, I: null, mirror: C(), eye: C(), top: new T3.Vector3(0, 1, 0), edge: .2, glow: .55, aoK: 1 }),
  };
  const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), m.final), stage = new T3.Scene(), eye = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; stage.add(quad);
  const gbuf = new T3.ShaderMaterial({ vertexShader: GBUF.v, fragmentShader: GBUF.f, blending: T3.NoBlending, uniforms: { round_: { value: 0 }, /* the opening of a mouth (mouth.js) */ cutA: { value: [0, 1, 0, 0] }, cutB: { value: [0, 0, 0, 0] } } });
  const run = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(stage, eye); };
  b = { W, H, t, m, run, gbuf, free() { Object.values(t).forEach(x => x.dispose()); Object.values(m).forEach(x => x.dispose()); gbuf.dispose(); quad.geometry.dispose(); } };
  benches.set(renderer, b); return b;
}

/** Draw the scene with its rig and finish it. pool: { x, y, r } in pixels. Returns the renderer's canvas (transparent, premultiplied). */
function render(T3, renderer, scene, camera, rig, pool, { ao = 1, edge = .2, glow = .55 } = {}) {
  const W = renderer.domElement.width, H = renderer.domElement.height, B = bench(T3, renderer, W, H), { t, m, run } = B, U = m.final.uniforms;
  renderer.setRenderTarget(t.color); renderer.clear(); renderer.render(scene, camera);
  const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;                                  // the light has not moved since the pass above
  // rig.skip: glass, rays, rain: they are in the picture and not in its geometry
  const seen = (rig.skip || []).filter(o => o.visible); seen.forEach(o => { o.visible = false; }); B.gbuf.uniforms.round_.value = rig.round || 0;
  scene.overrideMaterial = B.gbuf; renderer.setRenderTarget(t.g); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; seen.forEach(o => { o.visible = true; }); renderer.shadowMap.autoUpdate = shadows;
  m.ao.uniforms.P.value = camera.projectionMatrix; m.ao.uniforms.I.value = camera.projectionMatrixInverse; m.ao.uniforms.ortho.value = camera.isOrthographicCamera ? 1 : 0;
  run(m.ao, t.ao); run(m.aob, t.aob); run(m.bright, t.b1);
  for (const k of [1, 2.4]) { m.blur.uniforms.c.value = t.b1.texture; m.blur.uniforms.d.value.set(k * 4 / W, 0); run(m.blur, t.b2); m.blur.uniforms.c.value = t.b2.texture; m.blur.uniforms.d.value.set(0, k * 4 / H); run(m.blur, t.b1); }
  const f = rig.state.focus, L = rig.m;
  U.pool.value.set(pool.x, pool.y, pool.r * L.pool[2] * (1 - .22 * f)); U.poolC.value.set(...rgb(L.pool[0])); U.shadeC.value.set(...rgb(L.wall[0])); U.aoC.value.set(...mix(rgb(L.wall[0]), [.1, .08, .16], .4).map(v => v * v * .6));
  U.P.value = camera.projectionMatrix; U.I.value = camera.projectionMatrixInverse; U.eye.value.copy(camera.position); U.top.value.set(0, 1, 0).applyQuaternion(camera.quaternion.clone().invert()); U.mirror.value.set(...(camera.isOrthographicCamera ? [0, 0, 0] : rig.mirror || [0, 0, 0]));      // [how wet, how wet behind the distance, the distance]
  U.soft.value = rig.soft || 0; U.poolK.value = rig.cap.pool; U.shadeK.value = rig.cap.wall; U.aoK.value = ao; U.edge.value = edge; U.glow.value = glow;
  run(m.final, null);
  return renderer.domElement;
}

return { MOODS, MATERIALS, material, studio, bounds, rig, render, contrast: (a, b) => contrast(rgb(a), rgb(b)) };
});
