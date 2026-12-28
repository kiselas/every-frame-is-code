// What falls and flies in a realistic world (67-real.md): rain with its splashes, flakes, snow that runs over the ground, and what a wheel or a foot throws up.
//
//   const F = Falling.build(THREE, U, L)            L: the uniforms of the lamps, the same names as in the haze of lens.js
//   F.scene                                         goes to world.falling: it is drawn after the haze, against the depth of the picture
//   F.set({ t, eye, speed, exposure, emit })        every moment
//
// All of it is computed on the graphics card from the number of a drop and the second. A drop lives in a box around the eye that repeats: one box at the nose,
// one for the street, one for the distance, so near drops are few, large and soft and far ones are a veil.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./air.js')); else root.Falling = factory(root.Air);
})(typeof self !== 'undefined' ? self : this, function (Air) {
'use strict';
const LAMPS = 14, EMITTERS = 4;
const PARS = `precision highp sampler3D;uniform sampler3D N3;uniform vec3 sunD,sunC,zen,hor,see,run_;uniform float T,wind,flash,lampK,expo,px,floorY;uniform vec4 lp[${LAMPS}],ld[${LAMPS}];uniform vec3 lc[${LAMPS}];
float h1(float n){return fract(sin(n*127.1+11.7)*43758.5453);}float hg(float m,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*m,1.5));}
// the light in a drop: a little of the sky, much of a lamp behind it
vec3 lightAt(vec3 p,float g,float sun){vec3 d=normalize(p-see),L=(hor*.62+zen*.3)*(1.+flash*3.)+sunC*(hg(dot(d,sunD),g)*1.6+.05)*sun;if(lampK>.01)for(int i=0;i<${LAMPS};i++){vec3 e=lp[i].xyz-p;float r2=dot(e,e);if(lp[i].w<=0.||r2>900.)continue;vec3 k=e/sqrt(r2);float c=ld[i].w<-.99?1.:smoothstep(ld[i].w,ld[i].w+.2,dot(-k,ld[i].xyz));L+=lc[i]*lp[i].w*lampK*c/(r2+.4)*(hg(dot(d,k),g)*.8+.03);}return L;}
`;
const FRAG = body => `varying vec4 col;varying vec2 q;varying float kind;uniform sampler2D dep;uniform vec2 dres;uniform mat4 projI;float zed(float z){vec4 p=projI*vec4(0.,0.,z*2.-1.,1.);return -p.z/p.w;}
void main(){float z=texture2D(dep,gl_FragCoord.xy/dres).x,gap=z>=1.?9.:zed(z)-zed(gl_FragCoord.z);if(gap<0.)discard;float a=1.;${body}a*=col.a;if(a<.002)discard;gl_FragColor=vec4(col.rgb*a,a);}`;
const BOX = 'attribute vec4 seed;uniform vec3 box;uniform float amount;varying vec4 col;varying vec2 q;varying float kind;vec3 inBox(vec3 v){return see+mod(seed.xyz*box+v*T-see,box)-box*.5;}';
// a drop is a line along its way through the air as the eye sees it, as long as the shutter is open
const RAIN = `${PARS}${BOX}void main(){float s=.8+.4*h1(seed.w*91.);vec3 v=vec3(wind*(.75+.2*sin(T*.7))*s,-8.6*s,wind*.22*s),p=inBox(v);vec3 w=v-run_,ax=normalize(w),e=p-see;float d=length(e),size=.0014+.0014*seed.w,wide=max(size+abs(1./d-1./7.)*.0055*d,px*d*.55),len=length(w)*expo*(.75+.5*seed.w);vec3 side=normalize(cross(ax,e/d));q=position.xy*2.;
vec3 g=p+ax*position.y*len+side*position.x*wide*2.;kind=0.;float thin=size/wide;col=vec4(lightAt(p,.62,.6)*1.5,(.3+.5*thin)*thin*smoothstep(.4,1.3,d)*smoothstep(box.x*.5,box.x*.34,d)*step(floorY,p.y)*step(seed.w,amount));gl_Position=projectionMatrix*viewMatrix*vec4(g,1.);}`;
const RAINF = FRAG('a=(1.-q.x*q.x)*smoothstep(1.,.3,abs(q.y));');
// a splash: a crown of five droplets that go up and come down again, each time at another place
const SPLASH = `${PARS}${BOX}void main(){float life=.24+.12*seed.w,u=T/life+seed.w*7.,f=fract(u),j=floor(u),k=mod(float(gl_InstanceID),5.),id=floor(float(gl_InstanceID)/5.);vec2 c=vec2(h1(id*1.3+j*3.7),h1(id*2.1+j*5.3))*box.xz;vec2 o=see.xz+mod(c-see.xz,box.xz)-box.xz*.5;float a=k*1.2566+id,up=.035+.05*h1(id+j);vec3 p=vec3(o.x+cos(a)*f*.05,floorY+up*4.*f*(1.-f)*(.7+.5*h1(k+id)),o.y+sin(a)*f*.05);
float d=distance(p,see),z=max(.0024*(1.-.4*f),px*d*.6);q=position.xy*2.;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),t=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);kind=0.;col=vec4(lightAt(p,.5,.6)*1.5,.75*(1.-f)*min(1.,.0024/z*1.5)*smoothstep(box.x*.5,box.x*.3,length(p.xz-see.xz))*step(h1(id*3.3),amount));gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*position.x*(1.+.3*f)+t*position.y*(1.+1.4*(1.-f)))*z*2.,1.);}`;
const DOT = 'float l=dot(q,q);if(l>1.)discard;';
// a flake sways, turns and shines; near the eye it is out of focus: larger and paler
const SNOW = `${PARS}${BOX}void main(){float s=.75+.5*h1(seed.w*37.),gust=wind*(.8+.35*sin(T*.9+seed.x*2.)),id=float(gl_InstanceID);vec3 v=vec3(gust*0.+wind*.9*s,-(1.05+.02*wind)*s,wind*.2*s),p=inBox(v);float fl=.22/(1.+wind*.25);p+=vec3(sin(T*(1.1+s)+id),.3*sin(T*2.1*s+id*1.7),cos(T*(.9+s)+id*2.3))*fl;
vec3 w=v-run_,e=p-see;float d=length(e),size=(.0055+.0085*seed.w*seed.w),blur=abs(1./d-1./7.)*.011*d,z=max(size+blur*.55,px*d*.7),k=size/z;q=position.xy*2.;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),t=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
vec2 m=vec2(dot(w,r),dot(w,t));float ml=length(m)*expo*.5,st=1.+ml/z;vec2 ax=length(m)>.01?normalize(m):vec2(0.,1.),o=vec2(position.x,position.y*st);o=ax*o.y+vec2(ax.y,-ax.x)*o.x;kind=k;col=vec4(lightAt(p,.45,.9)*(1.5+.4*sin(T*3.*s+id)*k),min(1.,k*k*1.5+.05*step(k,.3))/pow(st,.7)*smoothstep(.3,.8,d)*smoothstep(box.x*.5,box.x*.36,d)*step(floorY-.02,p.y)*step(h1(id*1.9),amount));gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*o.x+t*o.y)*z*2.,1.);}`;
const SNOWF = FRAG(`${DOT}a=mix(smoothstep(1.,.75,l)*(.75+.25*l),smoothstep(1.,.15,l),smoothstep(.3,.8,kind));`);
// what a wheel throws: clouds that swell and fade, clods that fly in an arc. An emitter goes on evenly, so the place of a birth is known from its speed
const PUFF = `${PARS}attribute vec4 seed;uniform vec4 em[${EMITTERS}],ev_[${EMITTERS}];uniform vec3 stuff;uniform float ground;varying vec4 col;varying vec2 q;varying float kind;varying float turn;
void main(){int n=int(mod(float(gl_InstanceID),${EMITTERS}.));vec4 E=em[n],W=ev_[n];float id=float(gl_InstanceID),clod=step(.34,seed.w),life=mix(1.5+1.3*seed.x,.5+.4*seed.x,clod),u=T/life+seed.y*9.,f=fract(u),j=floor(u),a=f*life,r1=h1(id+j*1.7),r2=h1(id*1.3+j*2.9),r3=h1(id*2.7+j*.7);
vec3 b=E.xyz-W.xyz*a;vec3 v=W.xyz*mix(.22,.5,clod)*r3+vec3((r1-.5)*mix(1.6,2.6,clod)+wind*.25*f,mix(.75,3.2,clod)*(.4+.8*r2),(r2-.5)*1.2);float drag=mix((1.-exp(-a*1.7))/1.7,a,clod);vec3 p=b+v*drag;p.y-=clod*4.9*a*a;if(clod<.5)p+=(textureLod(N3,p*.12+T*.02,0.).rga-.5)*2.2*f;p.y=max(p.y,ground+(1.-clod)*.05);
float z=mix(.16+.95*sqrt(f)*(.6+.6*r1),.0022+.0075*r3*r3*r3,clod),d=distance(p,see);vec3 w=W.xyz*0.+v-vec3(0.,clod*9.8*a,0.)-run_;q=position.xy*2.;turn=id+a*(r1-.5)*1.5;kind=clod;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),t=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
col=vec4(stuff*mix(lightAt(p,.55,.9),(hor*.7+zen*.4)+sunC*.1+min(lightAt(p,.0,.0),vec3(1.5))*.4,clod),E.w*mix(.17*smoothstep(0.,.1,f)*pow(1.-f,1.5),.95*step(ground+.012,p.y),clod)*smoothstep(.3,1.4,d));vec2 m=vec2(dot(w,r),dot(w,t));float ml=length(m),st=1.+clod*ml*expo*.5/z;z=max(z,px*d*.6);vec2 ax=ml>.01?m/ml:vec2(0.,1.),o=ax*position.y*st+vec2(ax.y,-ax.x)*position.x;col.a/=pow(st,.35);gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*o.x+t*o.y)*z*2.,1.);}`;
const PUFFF = `precision highp sampler3D;uniform sampler3D N3;varying float turn;${FRAG(`${DOT}if(kind<.5){float c=cos(turn),s=sin(turn);vec2 k=mat2(c,-s,s,c)*q;float v=textureLod(N3,vec3(k*.17,turn*.13),0.).r;float v2=textureLod(N3,vec3(k*.41+.3,turn*.21),0.).a;a=smoothstep(1.,.2,l)*smoothstep(.42,.78,v*.6+v2*.5+.22*(1.-l))*1.5*min(1.,gap*2.2);}else a=smoothstep(1.,.6,l);`)}`;

function build(T3, U, L, { rain = [900, 11000, 42000], snow = [200, 7000, 32000], splash = 9000, puff = 2600 } = {}) {
  const scene = new T3.Scene(), N = (v = 0) => ({ value: v }), base = { ...U, ...L, see: { value: new T3.Vector3() }, run_: { value: new T3.Vector3() }, expo: N(.018), px: N(.001), floorY: N(0), dep: N(null), dres: { value: new T3.Vector2(1, 1) }, projI: { value: new T3.Matrix4() } }, parts = [];
  const cloud = (n, vert, frag, extra, s0, when) => {
    const g = new T3.InstancedBufferGeometry(), a = new Float32Array(n * 4); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); for (let i = 0; i < a.length; i++) a[i] = Air.hash(i * 1.37 + s0); g.setAttribute('seed', new T3.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new T3.Mesh(g, new T3.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...base, amount: N(1), ...extra }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, side: T3.DoubleSide })); m.frustumCulled = false; scene.add(m); parts.push({ m, when }); return m;
  };
  const box = (x, y) => ({ box: { value: new T3.Vector3(x, y, x) } });
  [[46, 22], [17, 12], [5, 6]].forEach((b, i) => { cloud(rain[2 - i], RAIN, RAINF, box(...b), 3 + i * 71, s => s.rain); cloud(snow[2 - i], SNOW, SNOWF, box(...b), 9 + i * 53, s => s.snow); });
  cloud(splash, SPLASH, FRAG(DOT + 'a=1.-l*l;'), box(15, 1), 77, s => s.rain); const drift = cloud(5200, SNOW, SNOWF, { box: { value: new T3.Vector3(34, .7, 34) } }, 401, s => s.snow * Math.max(0, s.wind - 4) / 7), dust = cloud(puff, PUFF, PUFFF, { em: { value: Array.from({ length: EMITTERS }, () => new T3.Vector4()) }, ev_: { value: Array.from({ length: EMITTERS }, () => new T3.Vector4()) }, stuff: { value: new T3.Vector3(1, 1, 1) }, ground: N(0) }, 505, () => 0);
  // the snow that runs over the ground has a box that stays on the ground
  drift.material.vertexShader = drift.material.vertexShader.replace('vec3 inBox(vec3 v){return see+mod(seed.xyz*box+v*T-see,box)-box*.5;}', 'vec3 inBox(vec3 v){v.y*=.1;vec3 c=vec3(see.x,floorY+.35,see.z);return c+mod(seed.xyz*box+v*T-c,box)-box*.5;}');
  scene.userData.see = (dep, cam, w, h) => { base.dep.value = dep; base.dres.value.set(w, h); base.projI.value.copy(cam.projectionMatrixInverse); base.see.value.setFromMatrixPosition(cam.matrixWorld); base.px.value = 2 / (h * cam.projectionMatrix.elements[5]); };
  return {
    scene, dust,
    /** s: the weather of the second; run: how the eye goes, metres a second [x, y, z]; emit: [{ at, speed, power }], up to four; stuff: the colour of what flies */
    set(s, { run = [0, 0, 0], exposure = .018, emit = [], stuff = [.9, .93, 1], ground = 0 } = {}) {
      base.run_.value.set(...run); base.expo.value = exposure; base.floorY.value = ground; for (const { m, when } of parts) { const v = when(s); m.visible = v > .001; m.material.uniforms.amount.value = v; }
      const D = dust.material.uniforms; dust.visible = emit.some(e => e.power > 0); D.stuff.value.set(...stuff); D.ground.value = ground; for (let i = 0; i < EMITTERS; i++) { const e = emit[i]; D.em.value[i].set(...(e ? e.at : [0, -99, 0]), e ? e.power : 0); D.ev_.value[i].set(...(e ? e.speed : [0, 0, 0]), 0); }
    },
  };
}
return { build, EMITTERS };
});
