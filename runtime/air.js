// The air of a realistic scene (67-real.md): one word of weather sets the sun, the sky, the clouds, the haze, what falls, how wet or snowed the world is, and the colour of the film.
//
//   const s = Air.at('golden', t)                   or Air.at([[0, 'clear'], [4, 'storm']], t): the state at a second, all numbers
//   Air.fill(U, s, t)                               the state into the shared uniforms (Air.uniforms(THREE))
//
// The sky is a function of a direction (SKY, GLSL), so the picture, the mirror in a puddle and the light on the things come from the same sky.
// Everything is a function of the second: clouds, lightning and drops know nothing of the frame before. WebGL 2, Three.js r160.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Air = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// sun: [to the right of straight ahead, over the horizon] in degrees, its colour and power. zen / hor: the sky above and at the horizon, sky: how bright. glow: the sky around the sun.
// cloud: [how much of the sky, how thick, how dark below, thin high veil]. haze: [how thick per metre, how high it stands, how much it shines towards the sun].
// rain / snow: how much falls. wind: metres a second. wet / cover: how wet and how snowed the world is. lamps: how far they are on. ev: exposure.
// grade: [contrast, saturation, warmth of the lights, cold of the shadows, vignette]
const BASE = { sun: [40, 35], sunC: '#fff1dc', sunI: 4, zen: '#2f6fc4', hor: '#b9d3ea', sky: 1, glow: '#fff0d8', glowK: .5, gnd: '#77756f', cloud: [.4, .8, .2, .3], haze: [.002, 70, .6], rain: 0, snow: 0, wind: 2, wet: 0, cover: 0, lamps: 0, stars: 0, flash: 0, ev: 1, grade: [1.12, 1.1, .1, .08, .18] };
const WEATHER = {
  clear: { doc: 'a clear day, white clouds, sharp shadows', sun: [48, 38], sunI: 4.6, sky: .8, cloud: [.42, 1, .15, .35], haze: [.0011, 90, .5], ev: .92, grade: [1.15, 1.18, .06, .06, .16] },
  golden: { doc: 'the last hour of the sun: long shadows, warm light, blue shade', sun: [9, 8], sunC: '#ffb97c', sunI: 6.4, zen: '#3a66ac', hor: '#e2c3ac', sky: .66, glow: '#ffae66', glowK: 1.15, gnd: '#6a6258', cloud: [.42, .8, .25, .6], haze: [.0046, 34, .8], ev: 1.2, grade: [1.22, 1.14, .1, .12, .24] },
  overcast: { doc: 'a grey lid of cloud, soft light without a sun', sun: [30, 50], sunC: '#e9eef5', sunI: .5, zen: '#8693a3', hor: '#bcc5ce', sky: .72, glow: '#ffffff', glowK: .12, gnd: '#6c6c69', cloud: [.9, .9, .45, .4], haze: [.0034, 70, .4], ev: 1.5, grade: [1.1, .92, .02, .1, .2] },
  rain: { doc: 'steady rain: everything is wet, the far end dissolves', sun: [30, 50], sunC: '#dfe7f0', sunI: .22, zen: '#5b6878', hor: '#97a3ae', sky: .5, glow: '#ffffff', glowK: .06, gnd: '#4c4e50', cloud: [.97, 1.1, .65, .2], haze: [.0095, 60, .35], rain: .7, wind: 3, wet: 1, lamps: .35, ev: 1.25, grade: [1.14, .95, .06, .2, .26] },
  storm: { doc: 'a black sky, a downpour in the wind, lightning', sun: [30, 40], sunC: '#c9d6ea', sunI: .08, zen: '#28323f', hor: '#5e6b76', sky: .3, glow: '#ffffff', glowK: .03, gnd: '#2c2f33', cloud: [1, 1.5, .85, 0], haze: [.013, 60, .35], rain: 1, wind: 9, wet: 1, lamps: .8, flash: 1, ev: 1.5, grade: [1.22, .9, .05, .28, .34] },
  snowfall: { doc: 'quiet snow in large flakes', sun: [24, 30], sunC: '#eef2fa', sunI: .55, zen: '#8f9bad', hor: '#c6cdd8', sky: .62, glow: '#ffffff', glowK: .1, gnd: '#a9adb8', cloud: [.96, .8, .3, .3], haze: [.0085, 60, .4], snow: .6, wind: .8, cover: 1, lamps: .25, ev: 1.4, grade: [1.2, .98, .05, .14, .18] },
  blizzard: { doc: 'snow that flies sideways, the world ends after thirty metres', sun: [24, 24], sunC: '#e4ebf6', sunI: .25, zen: '#8391a5', hor: '#b4bfcd', sky: .5, glow: '#ffffff', glowK: .05, gnd: '#98a0ad', cloud: [1, 1, .3, 0], haze: [.034, 40, .3], snow: 1, wind: 12, cover: 1, lamps: .7, ev: 1.35, grade: [1.2, .9, .04, .2, .24] },
  frost: { doc: 'a low sun over fresh snow: gold on the crests, blue in the shade', sun: [9, 9], sunC: '#ffc894', sunI: 5.8, zen: '#3b66a8', hor: '#dcc4b6', sky: .64, glow: '#ffac6c', glowK: 1.05, gnd: '#8286a4', cloud: [.3, .55, .2, .7], haze: [.0056, 26, .8], cover: 1, wind: 1, ev: .9, grade: [1.22, 1.14, .08, .12, .22] },
  fog: { doc: 'a white morning: things come out of nothing', sun: [18, 14], sunC: '#ffe9cf', sunI: 5.5, zen: '#93a3b4', hor: '#c9c9c6', sky: .5, glow: '#fff0da', glowK: .5, gnd: '#77797a', cloud: [.2, .4, .1, .6], haze: [.024, 20, .75], wind: .6, wet: .4, ev: 1.05, grade: [1.2, 1., .1, .12, .2] },
  dusk: { doc: 'the sun is gone, the sky still burns, the lamps come on', sun: [12, 1.5], sunC: '#ff9068', sunI: .4, zen: '#24407e', hor: '#c3909a', sky: .34, glow: '#ff8a4e', glowK: .95, gnd: '#262a3c', cloud: [.5, .7, .4, .8], haze: [.0048, 40, .7], lamps: 1, stars: .15, ev: 1.35, grade: [1.2, 1.1, .1, .28, .3] },
  night: { doc: 'a clear night: a moon, stars, pools of light under the lamps', sun: [-34, 36], sunC: '#a9c2ff', sunI: .34, zen: '#0a1430', hor: '#26365c', sky: .2, glow: '#b9ccff', glowK: .16, gnd: '#0f1119', cloud: [.25, .5, .5, .3], haze: [.0009, 34, .6], lamps: 1, stars: 1, ev: 1.7, grade: [1.2, 1.12, .16, .3, .34] },
  nightfog: { doc: 'fog at night: every lamp has a cone, every sign a halo', sun: [-34, 50], sunC: '#a9c2ff', sunI: .06, zen: '#0c1220', hor: '#232c3c', sky: .16, glow: '#ffffff', glowK: 0, gnd: '#0c0d12', cloud: [.4, .6, .5, .2], haze: [.019, 24, .7], wind: .8, wet: .5, lamps: 1, ev: 1.6, grade: [1.24, 1.12, .08, .28, .34] },
  nightrain: { doc: 'a wet night: every lamp is there twice', sun: [-34, 50], sunC: '#9db4e6', sunI: .05, zen: '#0a0f1c', hor: '#20293a', sky: .15, glow: '#ffffff', glowK: 0, gnd: '#0b0c11', cloud: [1, 1, .8, 0], haze: [.0068, 40, .55], rain: .8, wind: 3, wet: 1, lamps: 1, ev: 1.75, grade: [1.28, 1.22, .1, .3, .36] },
};
// not a weather: a photo studio, for one thing on a grey floor. The lamps with their large white sheets are in worlds.js
WEATHER.studio = { doc: 'a photo studio: large soft lamps, a light grey room (for the place "studio")', sun: [212, 46], sunC: '#fff6ea', sunI: 2.2, zen: '#a9adb3', hor: '#c4c6c9', sky: .6, glow: '#ffffff', glowK: 0, gnd: '#6f7073', cloud: [0, 0, 0, 0], haze: [.0025, 70, 0], wind: 0, ev: .8, grade: [1.2, 1.12, .03, .04, .2] };
const NAMES = Object.keys(WEATHER);

const flat = name => { if (!WEATHER[name]) throw new Error(`air: no weather "${name}" (${NAMES.join(', ')})`); const w = { ...BASE, ...WEATHER[name] }, o = {}; for (const [k, v] of Object.entries(w)) if (k !== 'doc') o[k] = typeof v === 'string' ? lin(v) : Array.isArray(v) ? v.slice() : v; return o; };
/** The weather at a second. what: a name, or a list [[second, name], ...]: it goes over from one to the next between their seconds */
function at(what, t = 0) {
  if (typeof what === 'string') return { ...flat(what), key: what };
  const i = Math.max(0, what.findLastIndex(q => t >= q[0])), a = what[i], b = what[i + 1]; if (!b) return { ...flat(a[1]), key: a[1] };
  const k = smooth((t - a[0]) / (b[0] - a[0])), A = flat(a[1]), B = flat(b[1]), o = { key: k <= 0 ? a[1] : `${a[1]}>${b[1]}@${k.toFixed(3)}` };
  for (const n of Object.keys(A)) o[n] = Array.isArray(A[n]) ? A[n].map((v, j) => lerp(v, B[n][j], k)) : lerp(A[n], B[n], k);
  return o;
}
const dirOf = ([az, el]) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
/** How bright the lightning is at a second: a stroke every six to nine seconds, two or three flickers each */
function flashAt(t, power = 1) {
  if (!power) return 0; let v = 0; const n = Math.floor(t / 7);
  for (let i = n - 1; i <= n; i++) { const d = t - (i * 7 + .8 + 2.2 * hash(i + 3)); if (d >= 0 && d < 1.2) v += Math.exp(-d * 16) + .8 * (d > .13 ? Math.exp(-(d - .13) * 20) : 0) + .45 * (d > .34 ? Math.exp(-(d - .34) * 9) : 0); }
  return v * power;
}

// ---------------------------------------------------------------- one block of noise for clouds, haze and ground
/** 64 x 64 x 64 of noise that repeats: r billows, g and b cells (fine, finer), a soft waves. The same numbers on every machine. */
let grain = null;
function noise(T3) {
  if (grain) return grain; const N = 64, px = new Uint8Array(N * N * N * 4), h3 = (x, y, z, s) => { let n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const table = (F, s, k) => { const a = new Float32Array(F * F * F * k); for (let i = 0; i < a.length; i++) { const c = Math.floor(i / k); a[i] = h3(c % F, Math.floor(c / F) % F, Math.floor(c / F / F), s + i % k); } return a; };
  const waves = (F, s) => { const g = table(F, s, 3).map(v => v * 2 - 1), f = q => q * q * q * (q * (q * 6 - 15) + 10); return (x, y, z) => { x *= F; y *= F; z *= F; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z; let r = 0; for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, c = i >> 2, q = ((X + a) % F + (Y + b) % F * F + (Z + c) % F * F * F) * 3; r += (a ? f(u) : 1 - f(u)) * (b ? f(v) : 1 - f(v)) * (c ? f(w) : 1 - f(w)) * (g[q] * (u - a) + g[q + 1] * (v - b) + g[q + 2] * (w - c)); } return r; }; };
  const cells = (F, s) => { const p = table(F, s, 3); return (x, y, z) => { x *= F; y *= F; z *= F; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = ((X + a + F) % F + (Y + b + F) % F * F + (Z + c + F) % F * F * F) * 3, dx = X + a + p[q] - x, dy = Y + b + p[q + 1] - y, dz = Z + c + p[q + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const w = [4, 8, 16].map((F, i) => waves(F, 11 + i * 7)), c = [4, 8, 16].map((F, i) => cells(F, 101 + i * 7));
  for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) {
    const x = i / N, y = j / N, z = k / N, soft = clamp(.5 + (w[0](x, y, z) * .58 + w[1](x, y, z) * .28 + w[2](x, y, z) * .14) * 1.15), a = c[0](x, y, z), b = c[1](x, y, z), d = c[2](x, y, z), bill = a * .625 + b * .25 + d * .125;
    px[q] = 255 * clamp((soft - (1 - bill) * .55) / (1 - (1 - bill) * .55) * .75 + bill * .3); px[q + 1] = 255 * (b * .7 + d * .3); px[q + 2] = 255 * d; px[q + 3] = 255 * soft;
  }
  grain = new T3.Data3DTexture(px, N, N, N); grain.format = T3.RGBAFormat; grain.wrapS = grain.wrapT = grain.wrapR = T3.RepeatWrapping; grain.magFilter = T3.LinearFilter; grain.minFilter = T3.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.unpackAlignment = 4; grain.needsUpdate = true; return grain;
}

// ---------------------------------------------------------------- the sky as a function of a direction
const SKY = `precision highp sampler3D;
uniform sampler3D N3;uniform vec3 sunD,sunC,zen,hor,glo,gnd;uniform vec4 cl;uniform float glowK,T,wind,stars,flash,moon;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// the sky without a cloud: deep above, pale at the horizon, and around the sun the light that the air scatters forward
vec3 bare(vec3 d){float y=max(d.y,0.),m=dot(d,sunD),low=exp(-y*3.2),up=max(m,0.);float k=pow(1.-y,3.4);vec3 mid=mix(zen,hor,.5);mid=dot(mid,vec3(.3,.6,.1))*vec3(.86,1.02,1.12);vec3 c=k<.5?mix(zen,mid,k*2.):mix(mid,hor,k*2.-1.);
c=mix(c,glo*dot(hor,vec3(.33))*1.7,glowK*.34*pow(.5+.5*m,3.)*low);c+=glo*glowK*(.2*pow(up,7.)*low+.34*pow(up,40.)+.9*pow(up,420.));return mix(c,gnd*dot(hor,vec3(.33)),smoothstep(0.,-.06,d.y));}
float thick(vec3 p,float h,float lod){vec3 q=p*.000115+vec3(T*wind*.0000055,0.,T*wind*.0000025);vec4 n=textureLod(N3,q+vec3(0.,.13,0.),0.);float big=textureLod(N3,q*.23+.4,0.).a;
float base=n.r*.72+big*.42,low=smoothstep(0.,.14,h)*smoothstep(1.,.35+.3*n.a,h);float v=base*low-(1.-cl.x)*.92-.04;if(v<=0.)return 0.;
if(lod<.5){vec4 f=textureLod(N3,q*5.3+vec3(0.,T*.0009,0.),0.);v-=(f.g*.5+f.b*.25)*.24*(1.-v);}return clamp(v*3.2,0.,1.)*cl.y;}
// clouds: a slab of air between 900 and 2100 m, walked through; each step looks at the sun through the cloud
vec4 clouds(vec3 d,vec3 sky,float jit){if(d.y<.012||cl.x<.02)return vec4(0.);const float R=300000.,A=900.,B=2100.;float b=R*d.y,t0=sqrt(b*b+2.*R*A+A*A)-b,t1=sqrt(b*b+2.*R*B+B*B)-b,dt=min((t1-t0)/44.,230.),t=t0+dt*jit,tr=1.;
float m=dot(d,sunD),ph=.55*(1.-.36)/pow(1.36-1.2*m,1.5)*.5+.45*(.75/pow(1.0625+.5*m,1.5))*.5+.12;vec3 sum=vec3(0.),top=mix(zen,hor,.45)*1.5+hor*.25,lit=sunC*(.34+.0*m);
for(int i=0;i<44;i++){vec3 p=d*t;float h=(length(p+vec3(0.,R,0.))-R-A)/(B-A);float v=thick(p,h,0.);if(v>.004){float s=0.,l=70.;for(int k=0;k<5;k++){vec3 q=p+sunD*l;s+=thick(q,(q.y-A)/(B-A)+dot(q.xz,q.xz)/(2.*R*(B-A)),1.)*l*.55;l*=1.75;}
float beer=max(exp(-s*.0062),exp(-s*.0016)*.32),powder=1.-.6*exp(-v*6.);vec3 L=lit*beer*ph*3.4*powder+top*mix(1.-cl.z*.86,1.,clamp(h*1.1,0.,1.))*mix(1.,.25+1.5*smoothstep(.3,.72,textureLod(N3,p*vec3(.00033,.0002,.00033)+vec3(T*wind*.000012,.2,0.),0.).a*.7+.3*textureLod(N3,p*.0013+vec3(T*wind*.00003,0.,.4),0.).a),cl.z)*.62+vec3(.8,.88,1.)*flash*(.5+.5*h)*1.6;
float a=1.-exp(-v*dt*.0105);sum+=tr*a*L;tr*=1.-a;if(tr<.02)break;}t+=dt;if(t>t1)break;}
float far=exp(-t0*.000055);return vec4(mix(sky*(1.-tr),sum,far),(1.-tr));}
vec3 sky(vec3 d,float jit,float disc){vec3 c=bare(d);float up=smoothstep(0.,.12,d.y);
if(stars>.01&&d.y>0.){vec3 q=d*210.,i=floor(q);float r=h31(i);vec3 o=fract(q)-.5-.35*(vec3(h31(i+7.),h31(i+13.),h31(i+23.))-.5);c+=stars*step(.9965,r)*smoothstep(.2,.02,length(o))*up*vec3(.8,.9,1.)*(.25+.75*h31(i+3.))*(.8+.2*sin(T*5.*h31(i+1.)+r*40.));}
if(disc>.5){float m=dot(d,sunD);if(moon>.5){float k=smoothstep(.99962,.99972,m);c+=k*vec3(.95,.97,1.)*1.5*(.72+.5*textureLod(N3,d*4.,0.).a);}else c+=sunC*smoothstep(.99992,.99996,m)*38.*smoothstep(-.01,.02,d.y);}
if(cl.w>.01&&d.y>.01){vec2 q=d.xz/(d.y+.09);float v=textureLod(N3,vec3(q*vec2(.07,.21)+T*wind*.00012,.3),0.).a*.6+textureLod(N3,vec3(q*vec2(.23,.61)+textureLod(N3,vec3(q*.11,.7),0.).a*.4,.6),0.).a*.4;v=smoothstep(.5,.8,v)*cl.w*smoothstep(.01,.2,d.y)*.7;c=mix(c,(sunC*(.1+.3*pow(max(dot(d,sunD),0.),5.))+hor*.95),v);}
vec4 k=clouds(d,bare(vec3(d.x,max(d.y,.02),d.z)),jit);c=c*(1.-k.a)+k.rgb;return c+vec3(.7,.8,1.)*flash*.12*(1.-.6*max(d.y,0.));}`;

/** The uniforms that the sky, the haze, the surfaces and what falls share: one object of { value } for a scene */
function uniforms(T3) {
  const v = () => ({ value: new T3.Vector3() }), n = x => ({ value: x });
  return { N3: { value: noise(T3) }, sunD: v(), sunC: v(), zen: v(), hor: v(), glo: v(), gnd: v(), cl: { value: new T3.Vector4() }, hz: { value: new T3.Vector4() }, glowK: n(0), T: n(0), wind: n(0), stars: n(0), flash: n(0), moon: n(0), wet: n(0), cover: n(0), rainK: n(0), snowK: n(0), lampK: n(0), mir: n(null), mirK: n(0), clipY: n(-1e4), deepK: n(1), res: { value: new T3.Vector2(1, 1) } };
}
/** The state of a second into the uniforms */
function fill(U, s, t) {
  const k = s.sky, set = (n, a, q = 1) => U[n].value.set(a[0] * q, a[1] * q, a[2] * q); set('sunC', s.sunC, s.sunI); set('zen', s.zen, k); set('hor', s.hor, k); set('glo', s.glow, k); set('gnd', s.gnd); U.sunD.value.set(...dirOf(s.sun));
  U.cl.value.set(...s.cloud); U.hz.value.set(s.haze[0], s.haze[1], s.haze[2], s.rain * s.rain * 2.2 + s.snow * Math.max(0, s.wind - 4) * .3); for (const n of ['glowK', 'wind', 'stars', 'wet', 'cover']) U[n].value = s[n]; U.rainK.value = s.rain; U.snowK.value = s.snow; U.lampK.value = s.lamps;
  U.T.value = t; U.flash.value = flashAt(t, s.flash); U.moon.value = s.stars > .5 ? 1 : 0; return U;
}

return { WEATHER, NAMES, SKY, at, fill, uniforms, noise, dirOf, flashAt, lin, hash };
});
