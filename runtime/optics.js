// A camera with a real lens and a real shutter (70-flight.md): each frame is the mean of several pictures taken while the shutter is open, each from another
// point of the lens. So what moves is smeared along its way, what is out of focus melts, and the edges are smooth: one method for all three, with no masks to go wrong.
//
//   const canvas = Optics.shoot(THREE, renderer, { samples: 12, seed: frame, glass, at: u => ({ scene, camera, focus: 4.2, lens: .03 }), look: { glow: .5, vignette: .35 } })
//   u is -.5 .. .5 of the open shutter: at(u) puts everything where it is at that moment and returns the camera
//
// The light is added up before it is turned into colours of a screen, so a spark stays a bright line and does not become grey. A pure function of what it was given.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Optics = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const GOLD = Math.PI * (3 - Math.sqrt(5)), frac = x => x - Math.floor(x);
/** the points of the lens and of the pixel for sample i of n: even over the disc, never in rows. -> [x, y] of the lens in -1..1, [x, y] of the pixel in -.5..+.5, u of the shutter */
function sample(i, n, seed = 0) { const r = Math.sqrt((i + .5) / n), a = i * GOLD + seed * 2.39996, u = (frac(i * .754877666 + .5) * n | 0); return { lens: n < 2 ? [0, 0] : [Math.cos(a) * r, Math.sin(a) * r], pixel: n < 2 ? [0, 0] : [frac(i * .754877666 + .25) - .5, frac(i * .569840291 + .25) - .5], u: n < 2 ? 0 : (i + .5) / n - .5, order: u }; }
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COPY = 'varying vec2 u;uniform sampler2D c;uniform float k;void main(){vec3 v=texture2D(c,u).rgb;gl_FragColor=vec4(min(v,vec3(40.))*k,k);}';
const DOWN = 'varying vec2 u;uniform sampler2D c;uniform vec2 px;uniform float cut;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)s+=texture2D(c,u+vec2(x,y)*px).rgb;s*=.25;if(cut>0.){float m=max(s.r,max(s.g,s.b));s*=clamp((m-cut)/max(m,1e-4),0.,1.);}gl_FragColor=vec4(s,1.);}';
const UP = 'varying vec2 u;uniform sampler2D c;uniform vec2 px;uniform float k;void main(){vec3 s=texture2D(c,u).rgb*4.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;s+=texture2D(c,u+vec2(x,y)*px).rgb*((x==0||y==0)?2.:1.);}gl_FragColor=vec4(s/16.*k,1.);}';
// the tone keeps the hue: the print stays its own colour, and only what is brighter than the screen goes to white
const FINAL = `varying vec2 u;uniform sampler2D c,b;uniform float glow,vig,fringe,grain,seed,flash,fade;
vec3 tone(vec3 v){float m=max(v.r,max(v.g,v.b));if(m<1e-5)return v;float a=.62,t=m<a?m:a+(1.-a)*tanh((m-a)/(1.-a));vec3 o=v*t/m;return mix(o,vec3(t),clamp((m-1.4)*.16,0.,.85));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 d=u-.5;float r=dot(d,d);vec2 e=d*r*fringe;vec3 v=vec3(texture2D(c,u+e).r,texture2D(c,u).g,texture2D(c,u-e).b);v+=texture2D(b,u).rgb*glow;v*=1.-vig*smoothstep(.08,.62,r);v=v*(1.+flash*3.)+flash*.25;v=tone(v)*(1.-fade);
v=mix(v*12.92,1.055*pow(max(v,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,v));v+=(hash(gl_FragCoord.xy+seed*61.7)-.5)*grain;gl_FragColor=vec4(v,1.);}`;
const benches = new WeakMap();
function bench(T3, R, W, H) {
  let b = benches.get(R); if (b && b.W === W && b.H === H) return b; if (b) b.all.forEach(t => t.dispose());
  const half = (w, h, depth = false) => new T3.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: depth, generateMipmaps: false }), one = half(W, H, true), sum = half(W, H), behind = half(W / 2, H / 2, true), levels = [2, 4, 8, 16, 32, 64].map(k => half(W / k, H / k));
  const pass = (f, u, add) => new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, transparent: !!add, blending: add ? T3.CustomBlending : T3.NoBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendEquation: T3.AddEquation, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) });
  const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)), flat = new T3.Scene(), eye = new T3.Camera(); quad.frustumCulled = false; flat.add(quad); const V = () => new T3.Vector2();
  b = { W, H, one, sum, behind, levels, all: [one, sum, behind, ...levels], m: { add: pass(COPY, { c: null, k: 1 }, true), down: pass(DOWN, { c: null, px: V(), cut: 0 }), up: pass(UP, { c: null, px: V(), k: 1 }, true), final: pass(FINAL, { c: null, b: null, glow: .5, vig: .3, fringe: 0, grain: 0, seed: 0, flash: 0, fade: 0 }) }, run(m, target, clear) { quad.material = m; R.setRenderTarget(target); if (clear) R.clear(); R.render(flat, eye); } };
  benches.set(R, b); return b;
}
/** the camera moved to a point of its lens; what is at the distance of the focus stays where it was */
function through(camera, { lens = [0, 0], pixel = [0, 0] }, { focus = 4, radius = 0, W, H }) {
  camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const e = camera.matrixWorld.elements, x = lens[0] * radius, y = lens[1] * radius, P = camera.projectionMatrix.elements; camera.position.x += e[0] * x + e[4] * y; camera.position.y += e[1] * x + e[5] * y; camera.position.z += e[2] * x + e[6] * y; camera.updateMatrixWorld();
  P[8] += -P[0] * x / focus + 2 * pixel[0] / W; P[9] += -P[5] * y / focus + 2 * pixel[1] / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); return camera;
}
function shoot(T3, R, { samples = 12, seed = 0, at, glass = [], look = {} }) {
  const W = R.domElement.width, H = R.domElement.height, B = bench(T3, R, W, H), { m } = B, auto = R.autoClear, shadow = R.shadowMap.autoUpdate; R.autoClear = false; const n = Math.max(1, Math.round(samples));
  // what is seen through ice and drink: the scene without them, once, from the middle of the shutter
  const first = glass.length ? at(0) : null, seen = glass.filter(g => g.visible !== false); if (seen.length) { const s = first; seen.forEach(g => { g.visible = false; }); through(s.camera, {}, { W, H }); R.setRenderTarget(B.behind); R.clear(); R.render(s.scene, s.camera); seen.forEach(g => { g.visible = true; }); }
  R.setRenderTarget(B.sum); R.clear(); m.add.uniforms.c.value = B.one.texture; m.add.uniforms.k.value = 1 / n;
  for (let i = 0; i < n; i++) { const q = sample(i, n, seed), s = at(q.u, i); through(s.camera, q, { focus: s.focus, radius: s.lens || 0, W, H }); R.setRenderTarget(B.one); R.clear(); R.render(s.scene, s.camera); R.shadowMap.autoUpdate = false; B.run(m.add, B.sum); }
  R.shadowMap.autoUpdate = shadow; const L = B.levels, D = m.down.uniforms, U = m.up.uniforms; let from = B.sum; L.forEach((l, i) => { D.c.value = from.texture; D.px.value.set(.5 / from.width, .5 / from.height); D.cut.value = i ? 0 : look.cut ?? .85; B.run(m.down, l, true); from = l; });
  for (let i = L.length - 1; i > 0; i--) { U.c.value = L[i].texture; U.px.value.set(1 / L[i].width, 1 / L[i].height); U.k.value = .85; B.run(m.up, L[i - 1]); }
  const F = m.final.uniforms; F.c.value = B.sum.texture; F.b.value = L[0].texture; F.glow.value = look.glow ?? .3; F.vig.value = look.vignette ?? .4; F.fringe.value = look.fringe ?? .012; F.grain.value = look.grain ?? .03; F.seed.value = frac(seed * .618034); F.flash.value = look.flash || 0; F.fade.value = look.fade || 0; B.run(m.final, null); R.autoClear = auto; return R.domElement;
}
const behind = (T3, R) => bench(T3, R, R.domElement.width, R.domElement.height).behind.texture;
return { sample, through, shoot, behind };
});
