// What a scene of boxes is made of (45-places.md): one word turns the puppets and the set into clay, glossy vinyl, felt, cut paper or painted wood.
// The boxes stay boxes for the code that moves them: the round edges, the grain and the fingerprints are made in the shader, in world units, so a long
// plank and a small button get the same edge. Everything is a function of the place on the box: no clock, no random.
//
//   const f = Finish.create(THREE, 'clay'); f.geometry (a unit cube), f.material(color, unlit), f.round (the radius of an edge, for Light.render)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Finish = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// round: the radius of the edges; studio: it mirrors one (Light.studio); mirror: how much of the scene a surface that looks up shows; height: the relief at P (world units from the middle of the box); tint: what it does to a colour
const FINISHES = {
  blocks: { doc: 'clean blocks with a small bevel: the default', round: .035 },
  clay: { doc: 'soft modelling clay with fingerprints', round: .15, studio: true, rough: .72,
    height: '(fbm(P*2.6)*.05+(sin((P.x*.7+P.y+fbm(P*1.7)*.9)*52.)*.5+.5)*.0024*smoothstep(.52,.7,vnoise(P*1.3+4.)))*(1.-.55*smoothstep(3.,9.,max(S.x,S.y)))', tint: 'c*=.95+.1*fbm(P*3.1);' },
  vinyl: { doc: 'a glossy designer toy', round: .12, studio: true, rough: .3, coat: .85, mirror: .5, tint: 'c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.12);' },
  felt: { doc: 'needle-felted wool, soft and warm', round: .11, studio: true, rough: 1, fuzz: 1, height: 'vnoise(P*34.)*.012+fbm(P*8.)*.03', tint: 'c*=.8+.34*vnoise(P*vec3(30.,46.,30.)+fbm(P*6.)*5.);' },
  paper: { doc: 'folded card: matt, with pale cut edges', round: 0, rough: 1, height: 'vnoise(P*40.)*.0025',
    tint: 'c*=.95+.08*fbm(P*vec3(9.,30.,9.));vec3 e=S*.5-abs(P);float a=min(max(e.x,e.y),min(max(e.y,e.z),max(e.x,e.z)));float m=max(min(S.x,S.y),min(max(S.x,S.y),S.z)),k=min(1.,m/.5);c=mix(c,vec3(1.),.36*k*(1.-smoothstep(.01*k,.026*k,a)));' },
  wood: { doc: 'painted wooden toys, the grain shows through', round: .07, studio: true, rough: .48, coat: .25,
    height: '-smoothstep(.55,.95,sin((P.y*.35+P.x+fbm(P*vec3(2.,.5,2.))*1.6)*26.)*.5+.5)*.004', tint: 'float g=sin((P.y*.22+P.x*1.1+P.z*.6+fbm(P*vec3(2.2,.45,2.2))*1.7)*20.)*.5+.5;c=mix(c,c*vec3(.72,.6,.5)+vec3(.05,.03,.01),(.4-.2*smoothstep(3.,9.,max(S.x,S.y)))*g);' },
};
const NOISE = `
float hsh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vnoise(p)*.55+vnoise(p*2.03+7.)*.3+vnoise(p*4.1+3.)*.15;}`;
const SIZE = 'vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))';

/** A unit cube whose corners know that they are corners: `corner` is the corner a point belongs to, `normal` where it looks on a rounded edge. */
function cube(T3, n = 2) {
  const at = [], normal = [], corner = [], index = [], m = 2 * n + 1;
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const base = at.length / 3, a = (axis + 1) % 3, b = (axis + 2) % 3;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) {
      const c = [0, 0, 0], d = [0, 0, 0], one = q => q <= n ? [-1, -Math.tan((1 - q / n) * Math.PI / 4)] : [1, Math.tan((q - n - 1) / n * Math.PI / 4)], [ca, da] = one(i), [cb, db] = one(j);
      c[axis] = s; c[a] = ca; c[b] = cb; d[axis] = s; d[a] = da; d[b] = db; const l = Math.hypot(...d);
      corner.push(...c); normal.push(...d.map(v => v / l)); at.push(...c.map(v => v / 2));
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const q = base + i * (m + 1) + j, r = q + m + 1, f = s > 0 ? [q, r, q + 1, r, r + 1, q + 1] : [q, q + 1, r, r, q + 1, r + 1]; index.push(...f); }
  }
  const g = new T3.BufferGeometry(); for (const [k, v] of [['position', at], ['normal', normal], ['corner', corner]]) g.setAttribute(k, new T3.Float32BufferAttribute(v, 3)); g.setIndex(index); return g;
}

function create(T3, name = 'blocks') {
  const F = FINISHES[name]; if (!F) throw new Error(`finish: no finish "${name}" (${Object.keys(FINISHES).join(', ')})`);
  const geometry = cube(T3);
  function material(color, unlit = false) {
    const m = unlit ? new T3.MeshBasicMaterial({ color }) : name === 'blocks' ? new T3.MeshLambertMaterial({ color })
      : new T3.MeshPhysicalMaterial({ color, roughness: F.rough, metalness: 0, clearcoat: F.coat || 0, clearcoatRoughness: .16, sheen: F.fuzz ? 1 : 0, sheenRoughness: .45, sheenColor: new T3.Color(color).lerp(new T3.Color('#ffffff'), .25), envMapIntensity: F.fuzz ? .65 : .82 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 corner;varying vec3 P;varying vec3 S;')
        .replace('#include <beginnormal_vertex>', `vec3 sz=${SIZE};vec3 objectNormal=dot(corner,corner)<.5?normal:normal*sz;`)
        .replace('#include <begin_vertex>', `S=${SIZE};float rr=min(${F.round.toFixed(3)},.42*min(S.x,min(S.y,S.z)));vec3 transformed=dot(corner,corner)<.5?position:corner*.5-corner*rr/S+normal*rr/S;P=transformed*S;`);
      if (unlit || name === 'blocks') return;
      // a wall is not a toy: however glossy the scene is, it does not mirror the lamps
      s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat wall=smoothstep(9.,14.,min(S.x,S.y));roughnessFactor=mix(roughnessFactor,1.,wall);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-wall;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 P;varying vec3 S;${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;${F.tint || ''}diffuseColor.rgb=c;}`)
        .replace('#include <normal_fragment_maps>', F.height ? `#include <normal_fragment_maps>
{float h=${F.height};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float d=dot(sx,a)*(gl_FrontFacing?1.:-1.);normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*a+dFdy(h)*b));}` : '#include <normal_fragment_maps>');
    };
    m.customProgramCacheKey = () => `finish-${name}-${unlit}`;
    return m;
  }
  return { name, geometry, material, round: F.round, studio: !!F.studio, mirror: F.mirror || 0 };
}
return { FINISHES, create, cube };
});
