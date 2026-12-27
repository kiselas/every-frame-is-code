// What a feeling does to the skin of a doll (57-mimic.md): brows that bend, and lines and colour that come and go on the forehead, by the eyes, by the nose and on the cheeks.
// A brow is a curve with three places that move by themselves: the inner end, the middle, the outer end. The lines are in the shader, so they are fine and cost no points.
// The maths loads in plain Node; build() needs the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Expression = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** Up to top as it is said, over it less and less: a brow does not go into the hair */
const soft = (v, top) => v <= top * .6 ? v : top * .6 + top * .4 * (1 - Math.exp(-(v - top * .6) / (top * .4)));
/** A brow B of a design on the side s (-1 left of the picture, 1 right): k 0 at the nose .. 1 at the temple -> [side, up, how far out] in degrees and units.
 *  brow -1 worried .. 1 angry, raise 0..1, oneBrow: this side alone goes up (1 right, -1 left) */
function browAt(B, s, k, st) {
  const [a0, a1, e0] = B.at, w = clamp(-(st.brow || 0), 0, 1.3), g = clamp(st.brow || 0, 0, 1.3), r = st.raise || 0, one = clamp((st.oneBrow || 0) * s, -1, 1), I = (1 - k) ** 1.4, O = k ** 1.4, M = Math.sin(k * Math.PI);
  const in_ = Math.min(a0 * .55, 4.5 * g + 2 * w) * I, rise = r * (r > 0 ? 8 + 4 * M : 6) + (one > 0 ? one * (5 + 7 * M + 3 * O) : one * 2.5 * (I + .5 * M)) + w * (9 * I - 5.5 * O) + g * (-8.5 * I - 1.5 * M + 4 * O);
  return [s * (lerp(a0, a1, k) - in_), e0 + (B.arch || 0) * M + soft(rise, B.room || 13), (B.out ?? .03) + .0035 * Math.max(0, -rise)];
}
/** How strong every line of the skin is: 0..1. D: the design; what it has as a sculpted fold is not drawn twice */
function lines(D, st) {
  const p = v => clamp(v || 0), g = p(st.brow), w = p(-(st.brow || 0)), r = p(st.raise), glad = p(st.smile), under = p(st.under), one = st.oneBrow || 0, sneer = p(st.sneer);
  const age = D.lines ?? 1 /* how deep this face folds: a young one less */;
  return { forehead: age * smooth((r - .25) / .6), worry: w * smooth(.35 + r), one: clamp(one, -1, 1), frown: smooth((g + .5 * sneer) / .9), crow: D.eyes && D.eyes.r > .175 ? 0 /* a big comic eye has no room for them */ : age * smooth((glad * 1.1 + under - .75) / .7), fold: D.folds ? 0 : age * clamp(.85 * smooth(glad * 1.1) + .8 * sneer), nose: sneer, blush: clamp(st.blush || 0) };
}
/** Where the red of the cheeks is: the middle, in degrees. Every surface that lies on the cheek (the skin, the lids, the ring round the eye) asks here */
function cheek(S, D) { const E = D.eyes, N = D.nose || {}, R = Math.hypot(...S(E.at[0] * RAD, E.at[1] * RAD)); return [clamp((N.width || .12) / R / RAD * 1.15 + 2, 9, 20) + 15, (N.down ?? -6) + 1]; }
/** What the colour of the skin at (a, e), in degrees, is multiplied by when the cheeks are red by k: the same sum as in the shader below */
function flush([x, y], a, e, k) { const p = (Math.abs(a) - x) * .075, q = (e - y) * .09, b = .8 * clamp(k) * Math.exp(-p * p - q * q); return [1.02, .5, .46].map(v => lerp(1, v, b)); }
// AE: side and up in degrees. A line is a valley with a soft bank; ln() is its depth, seg() the same for a stroke from a to b
const SKIN = `uniform vec4 fA,fB,fC,fD,fE;
float ln(float d,float w){d/=w;return exp(-d*d)-.32*exp(-(abs(d)-2.1)*(abs(d)-2.1)*1.2);}
float seg(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;float t=dot(p-a,d)/dot(d,d),k=clamp(t,0.,1.);return ln(length(p-a-d*k),w*(1.-.55*abs(k*2.-1.)))*smoothstep(-.12,.2,t)*smoothstep(1.12,.75,t);}
float creases(vec2 q){float x=abs(q.x),s=sign(q.x),h=0.,b=fC.x,y=q.y-b;
 float up=max(fA.x,s*fA.z>0.?abs(fA.z)*smoothstep(2.,14.,x):0.);
 if(y>2.&&y<34.){for(int i=0;i<3;i++){float f=float(i),c=9.+7.*f+(1.1+.5*f)*cos(q.x*.16+f*1.7)+1.6*fA.z*s*smoothstep(4.,20.,x);h+=ln(y-c,1.25)*(up*smoothstep(fC.z+4.,fC.z*.55,x)+fA.y*smoothstep(17.,7.,x)*step(f,1.5))*(1.-.22*f);}}
 if(x<12.)h+=1.15*fA.w*seg(vec2(x,q.y),vec2(3.1,b-9.),vec2(4.4,b+5.),1.15);
 if(fB.x>0.){vec2 p=vec2(x,q.y)-fD.xy;h+=.5*fB.x*(.7*seg(p,vec2(2.5,3.),vec2(11.,7.5),.8)+seg(p,vec2(2.5,-.6),vec2(13.,.2),.85)+.8*seg(p,vec2(2.5,-4.4),vec2(11.,-8.),.8));}
 if(fB.y>0.){float t=clamp((fE.y-q.y)/(fE.y-fE.w),-.1,1.15),c=mix(fE.x,fE.z,pow(max(t,0.),.75))+3.4*sin(3.14*clamp(t,0.,1.));/* a bracket and not a scratch *//* a valley, and only on its outer side the cheek that is pushed over it */float d=(x-c)*.86;h+=fB.y*(.5*exp(-d*d/7.)-.75*smoothstep(-1.,3.,d)*exp(-max(d-3.,0.)*max(d-3.,0.)/40.))*smoothstep(-.1,.22,t)*smoothstep(.8,.25,t);}
 if(fB.z>0.&&x<18.)h+=fB.z*(seg(vec2(x,q.y),vec2(3.,fD.z+7.),vec2(11.,fD.z+3.),1.)+seg(vec2(x,q.y),vec2(4.5,fD.z+2.5),vec2(12.,fD.z-1.5),1.));
 return h;}`;
/** K: the kit of dolls.js; the head must have its mouth already (mouth.js gives AE to the shader). -> move(state) */
function build(K, head, skull, S, D) {
  const { tube, mat } = K, B = D.brows, E = D.eyes, on = (a, e, out = 0) => { const p = S(a * RAD, e * RAD); return p.map((v, i) => v + [Math.sin(a * RAD) * Math.cos(e * RAD), Math.sin(e * RAD), Math.cos(a * RAD) * Math.cos(e * RAD)][i] * out); };
  const PLACES = [0, .25, .5, .75, 1], at = (s, st) => PLACES.map(k => on(...browAt(B, s, k, st))), key = st => [st.brow, st.raise, st.oneBrow, st.browed].map(v => Math.round((v || 0) * 200)).join();
  const brows = B ? [-1, 1].map(s => { const m = tube(head, mat(B.kind || 'hair', B.color, { n: [16, 40] }), at(s, {}), B.r, { seg: [14, 18] }); m.castShadow = true; return { m, s }; }) : [];
  const U = { fA: { value: [0, 0, 0, 0] }, fB: { value: [0, 0, 0, 0] }, fC: { value: [B ? B.at[2] : 34, 0, B ? B.at[1] : 34, 0] }, fD: { value: [0, 0, 0, 0] }, fE: { value: [0, 0, 1, 1] } }, bare = !D.fur && D.mouth && skull.material.customProgramCacheKey && E;
  if (bare) {
    const R = Math.hypot(...S(E.at[0] * RAD, E.at[1] * RAD)), wide = Math.asin(clamp(E.r * Math.sqrt(1 - (E.deep ?? .35) ** 2) / R)) / RAD, N = D.nose || {}, down = N.down ?? -6, M = D.mouth; U.fD.value = [E.at[0] + wide * 1.12, E.at[1] - 1, E.at[1] - 8, 0];
    const red = cheek(S, D); U.fE.value = [red[0] - 15, red[1] + 2, M.w + 8, M.at + 2];
    const m = skull.material, was = m.onBeforeCompile, key_ = m.customProgramCacheKey;
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('void main() {', `${SKIN}\nvoid main() {`).replace('{float h=', '{float h=-.0135*creases(AE)+').replace('#include <roughnessmap_fragment>', `{float k=creases(AE);diffuseColor.rgb*=1.-vec3(.3,.42,.46)*clamp(k,0.,.72);vec2 q=vec2(abs(AE.x)-fE.x-15.,AE.y-fE.y+2.);float b=fB.w*exp(-dot(q*vec2(.075,.09),q*vec2(.075,.09)));diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.5,.46),.8*b);}\n#include <roughnessmap_fragment>`); };
    m.customProgramCacheKey = () => 'feel' + key_.call(m); m.needsUpdate = true;
  }
  // a tear follows the skin from the lower lid to the jaw and grows on its way
  const tears = E ? [-1, 1].map(s => { const path = q => on(s * (E.at[0] + 3 + 2 * q), E.at[1] - (E.r > .16 ? 15 : 10) - 34 * q, .012 + .012 * q), pts = q => [0, .06, .12, .16].map(d => path(q + d)), m = tube(head, mat('gloss', '#a9dcff'), pts(0), .02, { seg: [10, 12] }); m.visible = false; m.name = 'tear'; m.castShadow = false; return { m, pts, s }; }) : [];
  const weep = st => tears.forEach(({ m, pts, s }) => { const k = st.tear || 0; m.visible = k > .1; if (!m.visible) return; const q = ((st.clock || 0) * .55 + (s > 0 ? .45 : 0)) % 1, r = .034 * Math.min(1, k) * smooth(q * 6) * smooth((1 - q) * 8); m.move(pts(q * q * .85), [.25 * r, .7 * r, r, .8 * r].map(v => Math.max(.001, v))); });
  let last = '';
  return st => {
    const k = key(st); if (k !== last) { last = k; brows.forEach(b => { if (!B.quiet) return b.m.move(at(b.s, st)); /* the brows of an animal are there only when they say something; browed: it feels something in this shot, so they stay for all of it and do not blink on and off */ const h = Math.max(clamp(st.browed || 0), smooth((Math.abs(st.brow || 0) + Math.max(0, st.raise || 0) * .8 + Math.abs(st.oneBrow || 0) - .12) / .4)); b.m.visible = h > .02; b.m.move(at(b.s, st), B.r * h); }); }
    weep(st); if (!bare) return; const L = lines(D, st), W = D.mouth.w * (1 + .3 * clamp(st.smile || 0)) * (1 - .3 * clamp(st.round || 0)); U.fA.value = [L.forehead, L.worry, L.one, L.frown]; U.fB.value = [L.crow, L.fold, L.nose, L.blush]; U.fC.value[0] = (B ? B.at[2] : 34) + 5 * clamp(st.raise || 0) - 3 * clamp(st.brow || 0); U.fE.value = [U.fE.value[0], U.fE.value[1], W + 8, D.mouth.at + 2 + 4 * clamp(st.smile || 0)];
  };
}
return { browAt, lines, cheek, flush, build, SKIN };
});
