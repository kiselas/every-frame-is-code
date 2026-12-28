// The finish of a whole film and the backgrounds that live (46-looks.md). Two words in the style of a spec:
//   "style": { "pack": "riso", "look": "vhs", "backdrop": "rays" }        or { "name": "vhs", "amount": .6 } for less of it; a shot can have its own "backdrop", or false
// A look is a shader over the finished frame: it takes the place of the grain and the vignette of the theme. A backdrop is drawn behind everything, in the
// colours of the theme, never further from the background than the text allows, and moves with the beat. Both are functions of the time of the frame.
//
//   Look.post(look) -> (ctx, T, f)          Look.backdrop(backdrop) -> (ctx, T, f, t)          Look.palette(T) -> { a, b, c }: how far a backdrop may go
//   Look.problems(style, shots) -> [{ shot?, level, message, fix }]
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Look = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const LOOKS = {
  film: 'colour film: warm lights, cool shadows, a red glow around what is bright, fine grain, the frame breathes a little',
  vhs: 'a tape of the nineties: colours that bleed to the side, scanlines, a band of noise that wanders. The letters stay sharp',
  print: 'a printed page: the inks are a hair off, half-tones are dots, the paper has fibres',
  clay: 'everything is pressed out of modelling clay: small detail melts into dabs, light falls from the upper left',
  neon: 'tubes of light in the dark: whatever is bright and coloured glows. For dark themes',
};
const BACKDROPS = {
  aurora: 'slow liquid colour', rays: 'beams of light from above, they open on the beat', fog: 'fog that drifts along the ground',
  water: 'the net of light on the bottom of a pool', bokeh: 'soft lights out of focus that rise and swell on the beat', horizon: 'a floor of lines that comes one row nearer with every beat',
};
const nameOf = v => typeof v === 'string' ? v : v && v.name, amountOf = v => Math.min(1.5, Math.max(0, v && typeof v === 'object' && v.amount !== undefined ? +v.amount : 1));

// ---------------------------------------------------------------- colours
const rgb = h => [1, 3, 5].map(i => parseInt(String(h).slice(i, i + 2), 16) / 255);
const lum = c => { const [r, g, b] = c.map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Three colours a backdrop may reach: from the background towards accent, ok and muted, as far as every text of the theme stays readable on them. */
function palette(T) {
  const bg = rgb(T.bg), texts = [['ink', 5.5], ['hud', 4], ['muted', 2.8], ['accent', 2.4]].filter(([k]) => T[k]).map(([k, min]) => [rgb(T[k]), Math.min(min, contrast(rgb(T[k]), bg) * .82)]);
  const reach = (c, max) => { let k = max; while (k > .02 && texts.some(([t, min]) => contrast(t, mix(bg, c, k)) < min)) k -= .02; return mix(bg, c, Math.max(0, k)); };
  return { bg, a: reach(rgb(T.accent), .5), b: reach(rgb(T.ok || T.accent), .45), c: reach(rgb(T.muted || T.ink), .5) };
}

// ---------------------------------------------------------------- shaders
const HEAD = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s,b,w;uniform vec2 R;uniform float t,n,K,beat;uniform vec3 A,B,C,G;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return v;}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 S(vec2 v){return texture(s,clamp(v,vec2(0.),vec2(1.))).rgb;}
float grain(vec2 p){return h1(p+n*vec2(17.3,9.1))+h1(p*1.3+n*vec2(3.7,21.9)+40.)-1.;}
float vig(){vec2 d=(u-.5)*vec2(min(1.,R.x/R.y*1.25),min(1.,R.y/R.x*1.25));return smoothstep(.3,.86,length(d)*1.25);}
`;
const VERT = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const PASS = {
  // what is bright, a quarter of the size; then two blurs of different width
  bright: 'void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=S(u+(vec2(x,y)-.5)*2./R)/4.;float m=max(c.r,max(c.g,c.b)),sat=m-min(c.r,min(c.g,c.b));o=vec4(c*smoothstep(.55,.95,m)*mix(1.,smoothstep(.12,.5,sat)*1.35+.12,K),1.);}',
  blur: 'uniform vec2 d;void main(){vec4 q=vec4(0.);float k=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/26.);q+=texture(s,u+d*float(i))*g;k+=g;}o=q/k;}',
  // the mean of the calmest of four corners: detail melts, edges stay (Kuwahara)
  dabs: `void main(){vec3 best=S(u);float low=1e9;float r=1.05*R.x/1080.;for(int q=0;q<4;q++){vec2 e=vec2(q%2*2-1,q/2*2-1);vec3 m=vec3(0.),v=vec3(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++){vec3 c=S(u+vec2(x,y)*e*r/R);m+=c;v+=c*c;}m/=16.;v=abs(v/16.-m*m);float k=v.r+v.g+v.b;if(k<low){low=k;best=m;}}o=vec4(best,1.);}`,
};
const FINISH = {
  film: `void main(){vec2 v=u+vec2(sin(t*2.1)+.5*sin(t*5.3),cos(t*1.7)+.4*sin(t*4.1))*.55*K/R;vec3 c=S(v),g=texture(b,v).rgb*.55+texture(w,v).rgb*.75;float k=K;
c=mix(c,1.-(1.-c)*(1.-g*vec3(.34,.12,.05)),k);float l=L(c);c=mix(c,smoothstep(vec3(-.03),vec3(1.02),c),.45*k);c*=mix(vec3(1.),mix(vec3(.93,1.,1.07),vec3(1.045,1.,.915),smoothstep(.1,.8,l)),k);c=mix(c,c*.95+vec3(.022,.024,.03),k);
c*=1.-.2*k*vig();vec2 p=floor(gl_FragCoord.xy/(1.35*max(1.,min(R.x,R.y)/1080.)));c+=grain(p)*.046*k*(1.15-.8*abs(l*2.-1.));
float dust=h1(vec2(n,3.));if(dust>.9){vec2 q=(u-vec2(h1(vec2(n,5.)),h1(vec2(n,7.))))*R/min(R.x,R.y)*70.;q.x+=.5*sin(q.y*2.+n);c=mix(c,vec3(.1),.4*k*smoothstep(.16,.05,abs(q.x))*smoothstep(1.,.7,abs(q.y)));}o=vec4(c,1.);}`,
  vhs: `void main(){vec2 v=u;float line=floor(gl_FragCoord.y/(3.*R.y/1920.)),band=fract(t*.13+.2),d=abs(v.y-(band*1.3-.15)),tr=smoothstep(.035,0.,d)*K;v.x+=((h1(vec2(line,n))-.5)*.7+tr*6.*(vn(vec2(line*.12,n))-.35))/R.x;v.x+=.6*K*sin(v.y*9.+t*1.3)/R.x;
float foot=smoothstep(.016,.004,v.y)*K;v.x+=foot*(.03+.02*vn(vec2(line,n)));vec3 c=S(v);float y=L(c),e=L(S(v-vec2(2.4/R.x,0.))),r=L(S(v+vec2(2.4/R.x,0.)));vec3 m=vec3(0.);float k=0.;for(int i=0;i<12;i++){float x=float(i)-3.5,g=exp(-x*x/22.);m+=S(v-vec2(x*2.6*K*R.x/1080./R.x,1.5/R.y))*g;k+=g;}m/=k;
y+=(y-(e+r)*.5)*.35*K;vec3 q=vec3(y)+(m-L(m))*(1.+.22*K);q=mix(c,q,min(1.,K));q=mix(q,q*.94+vec3(.03,.026,.045),K);
q*=1.-.085*K*(.5+.5*sin(gl_FragCoord.y*6.2832/(5.*R.y/1920.)));q+=(h1(vec2(floor(gl_FragCoord.x/3.),line)+n*7.)-.5)*.055*K;q=mix(q,vec3(.85),tr*.3*step(.78,vn(vec2(gl_FragCoord.x*.045+n*31.,line*.8))));q=mix(q,vec3(vn(vec2(gl_FragCoord.x*.06,line+n))),foot*.45);q*=1.-.25*K*vig();o=vec4(q,1.);}`,
  print: `float dotp(float a,vec2 p,float v){float z=7.2*min(R.x,R.y)/1080.;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p/z;q=fract(q)-.5;float r=sqrt(clamp(v,0.,1.)/3.1416)*1.12;return smoothstep(.1,-.1,length(q)-r);}
void main(){vec2 e=min(R.x,R.y)/1080./R*K;vec3 c=vec3(S(u+vec2(1.5,.6)*e).r,S(u+vec2(-.5,-1.1)*e).g,S(u+vec2(-1.1,1.)*e).b),i=1.-c;vec2 p=gl_FragCoord.xy;vec3 d=1.-vec3(dotp(.26,p,i.r),dotp(1.31,p,i.g),dotp(0.,p,i.b));
float mid=smoothstep(.03,.16,L(i))*smoothstep(.97,.72,L(i));c=mix(c,c+(d-c)*.2,mid*K);float f=vn(p*vec2(.9,.12))*.5+vn(p*vec2(.14,.8)+9.)*.5,spot=smoothstep(.9,.96,vn(p*.33+3.))*L(i);c*=1.-.09*(f-.35)*K;c=mix(c,vec3(1.)*max(c,vec3(.8)),spot*.5*K);c=mix(c,c*vec3(1.,.985,.95),.6*K);c*=1.-.12*K*vig();o=vec4(c,1.);}`,
  clay: `float H(vec2 v){vec3 c=S(v);vec2 p=v*R/min(R.x,R.y);return L(c)*.55+fbm(p*46.)*.16+(sin((p.x*.8+p.y+fbm(p*9.)*.12)*620.)*.5+.5)*.035*smoothstep(.5,.62,vn(p*13.));}
void main(){vec2 e=1.5*min(R.x,R.y)/1080./R;vec3 c=S(u);float x=H(u+vec2(e.x,0.))-H(u-vec2(e.x,0.)),y=H(u+vec2(0.,e.y))-H(u-vec2(0.,e.y));vec3 m=normalize(vec3(-x*2.1*K,-y*2.1*K,1.)),l=normalize(vec3(-.5,.62,.75));float f=dot(m,l)/l.z,sp=pow(max(0.,dot(m,normalize(l+vec3(0.,0.,1.)))),38.);c*=mix(1.,clamp(f,.45,1.4),.85);c+=.045*K*(sp-.35);c*=1.-.22*K*vig();o=vec4(c,1.);}`,
  neon: `void main(){vec2 q=u-.5;float k=.0016*K*dot(q,q)*4.;vec3 c=vec3(S(u+q*k).r,S(u).g,S(u-q*k).b),g=texture(b,u).rgb,f=texture(w,u).rgb;float l=L(c);c=mix(c,c*c*(1.6-.6*c),.4*K*(1.-l));c=mix(vec3(l),c,1.+.25*K);vec3 a=(g*.9+f*1.25)*K;c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(a,0.,.95));c*=1.-.05*K*(.5+.5*sin(gl_FragCoord.y*6.2832/(4.*R.y/1920.)));c*=1.-.4*K*vig();c+=grain(floor(gl_FragCoord.xy/1.5))*.018*K;o=vec4(c,1.);}`,
};
const BACK = {
  aurora: 'vec2 q=vec2(fbm(p*1.3+t*.07),fbm(p*1.3+4.+t*.05)),r=vec2(fbm(p*1.1+q*2.4+t*.06),fbm(p*1.1+q*2.4+9.-t*.045));c=mix(c,C,smoothstep(.35,.75,r.y)*.7);c=mix(c,A,smoothstep(.42,.78,r.x)*(.75+.25*kick));c=mix(c,B,smoothstep(.5,.8,q.x+r.y*.35-.1)*.8);',
  rays: 'vec2 d=p-vec2(asp*.78,1.18*P);float a=atan(d.x,-d.y),l=length(d);float z=vn(vec2(a*9.+t*.11,t*.17))*.6+vn(vec2(a*21.-t*.16,3.+t*.1))*.4;z=smoothstep(.42-.07*kick,.86,z)*smoothstep(2.3*P,.1,l);c=mix(c,mix(A,C,.35),z*(.7+.3*kick));c=mix(c,C,.45*smoothstep(1.1,.0,l)*(.8+.2*kick));',
  fog: 'float y=u.y;float z=fbm(vec2(p.x*1.5-t*.09,p.y*2.6+t*.02))*.6+fbm(vec2(p.x*2.6+t*.13,p.y*4.2-t*.03)+5.)*.4;z=smoothstep(.3,.72,z+(.5-y)*.42);c=mix(c,C,z*.95);c=mix(c,A,z*z*.3*smoothstep(.75,.1,y)*(.8+.2*kick));',
  water: 'vec2 q=p*5.2;q.y*=1.25;float w1=0.;for(int k=0;k<3;k++){vec2 g=q*(1.+float(k)*.35)+vec2(sin(q.y*.9+t*.5+float(k)*2.),cos(q.x*.8-t*.43+float(k)*1.7))*.7+float(k)*5.,f=floor(g);float m=9.,m2=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 e=f+vec2(x,y),o2=vec2(h1(e),h1(e+31.));o2=.5+.42*sin(t*.7+6.28*o2);float l=length(e+o2-g);if(l<m){m2=m;m=l;}else if(l<m2)m2=l;}w1+=pow(smoothstep(.34,.0,m2-m),1.6)*(k==0?.7:.36);}float deep=fbm(p*1.6+t*.05),net=smoothstep(.0,1.05,w1)*(.85+.15*kick);if(L(G)<.4){c=mix(c,C,.35*deep);c=mix(c,B,net);}else{c=mix(c,B,.62+.38*deep);c=mix(c,mix(G,vec3(1.),.55),net*.95);}',
  bokeh: 'for(int k=0;k<26;k++){float f=float(k),r1=h1(vec2(f,1.)),r2=h1(vec2(f,2.)),r3=h1(vec2(f,3.));float r=(.035+.1*r1*r1)*(1.+.16*kick*step(.5,r3));vec2 q=vec2(r2*asp*1.2-.1*asp+.04*sin(t*.3+f),mod(h1(vec2(f,4.))*1.4*P+t*(.012+.03*r1),1.4*P)-.2*P);float d=length(p-q);float m=smoothstep(r,r*.86,d)*(.45+.55*smoothstep(r*.4,r,d));vec3 e=k%3==0?B:k%3==1?A:C;c=mix(c,e,m*(.35+.5*r3)*(.75+.25*sin(t*.9+f*2.)+.2*kick));}',
  horizon: 'float hz=.36*P;if(p.y<hz){float z=.2/(hz-p.y+.004),x=(p.x-asp*.5)*z;vec2 g=abs(fract(vec2(x*3.,z*1.4+beat))-.5);vec2 fw=vec2(z*3.,z*z*7.)*1.5/min(R.x,R.y);float l=max(smoothstep(.02+fw.x,.02,.5-g.x),smoothstep(.02+fw.y,.02,.5-g.y))*smoothstep(8.,.8,z);c=mix(c,A,l*(.8+.2*kick));}c=mix(c,C,exp(-abs(p.y-hz)*7.)*(.6+.3*kick));float q=length(p-vec2(asp*.5,hz+.2)),sl=smoothstep(.42,.5,abs(fract((p.y-hz)*22.-t*.12)-.5)+.12*smoothstep(0.,.3,p.y-hz));if(p.y>hz)c=mix(c,mix(A,B,clamp((p.y-hz)*2.2,0.,1.)),smoothstep(.2,.194,q)*mix(1.,.25,sl)*.9);',
};
const backShader = k => `uniform float kick;void main(){float P=R.y/min(R.x,R.y),asp=R.x/min(R.x,R.y);vec2 p=u*vec2(asp,P);vec3 c=G,G0=G;${BACK[k]}c=mix(G0,c,min(1.,K));c+=(h1(gl_FragCoord.xy+n)-.5)*.014;o=vec4(c,1.);}`;

// ---------------------------------------------------------------- one canvas of WebGL for both
let E = null;
function engine(W, H) {
  if (E && E.W === W && E.H === H && !E.gl.isContextLost()) return E;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) throw new Error('look: this browser has no WebGL 2');
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; };
  const target = (w, h) => { const t = texture(w, h), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h }; };
  const programs = new Map(), targets = new Map(), at = k => { const q = { half: [W, H], q1: [W >> 2, H >> 2], q2: [W >> 2, H >> 2], e1: [W >> 3, H >> 3], e2: [W >> 3, H >> 3] }[k]; if (!targets.has(k)) targets.set(k, target(...q)); return targets.get(k); };
  function program(key, body) {
    if (programs.has(key)) return programs.get(key);
    const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + body]]) { const q = gl.createShader(type); gl.shaderSource(q, src); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(`look: ${key}: ${gl.getShaderInfoLog(q)}`); gl.attachShader(p, q); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`look: ${key}: ${gl.getProgramInfoLog(p)}`);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } const q = { p, u }; programs.set(key, q); return q;
  }
  /** One pass: a shader over a target (null: the canvas, or its lower left part `size`). */
  function run(key, body, to, uniforms, textures = {}, size = null) {
    const { p, u } = program(key, body), [w, h] = size || (to ? [to.w, to.h] : [W, H]); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, w, h);
    Object.entries(textures).forEach(([k, t], i) => { if (!u[k]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], i); });
    for (const [k, v] of Object.entries({ R: [w, h], ...uniforms })) if (u[k]) { if (Array.isArray(v)) gl[`uniform${v.length}f`](u[k], ...v); else gl.uniform1f(u[k], v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const source = texture();
  E = { W, H, gl, canvas, run, at, source, load(from) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, source); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); return source; } };
  return E;
}

/** The finish of a frame that is already drawn on ctx. */
function post(look) {
  const name = nameOf(look), K = amountOf(look); if (!LOOKS[name]) throw new Error(`look: no look "${name}" (${Object.keys(LOOKS).join(', ')})`);
  return (ctx, T, f) => {
    if (K <= 0) return;
    const { width: W, height: H } = ctx.canvas, g = engine(W, H), base = { t: f.t || 0, n: (f.frame || 0) % 997, K }, tex = { s: g.load(ctx.canvas) };
    if (name === 'film' || name === 'neon') {
      const q1 = g.at('q1'), q2 = g.at('q2'), e1 = g.at('e1'), e2 = g.at('e2'), step = 1 / Math.max(q1.w, q1.h), wide = 1.9 / Math.max(e1.w, e1.h), ax = [q1.h > q1.w ? q1.h / q1.w : 1, q1.w > q1.h ? q1.w / q1.h : 1];
      g.run('bright', PASS.bright, q1, { K: name === 'neon' ? 1 : 0, R: [W, H] }, { s: tex.s }); g.run('blur', PASS.blur, q2, { d: [step * ax[0], 0] }, { s: q1.t }); g.run('blur', PASS.blur, q1, { d: [0, step * ax[1]] }, { s: q2.t });
      g.run('blur', PASS.blur, e1, { d: [wide * ax[0], 0] }, { s: q1.t }); g.run('blur', PASS.blur, e2, { d: [0, wide * ax[1]] }, { s: e1.t }); tex.b = q1.t; tex.w = e2.t;
    }
    if (name === 'clay') { const h = g.at('half'); g.run('dabs', PASS.dabs, h, base, { s: tex.s }); tex.s = h.t; }
    g.run(name, FINISH[name], null, base, tex);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(g.canvas, 0, 0); ctx.globalCompositeOperation = 'source-over';
  };
}
/** A background that lives. It is smooth, so it is drawn at half the size. */
function backdrop(spec) {
  const name = nameOf(spec), K = amountOf(spec); if (!BACKDROPS[name]) throw new Error(`backdrop: no backdrop "${name}" (${Object.keys(BACKDROPS).join(', ')})`);
  const colours = new Map();
  return (ctx, T, f, t = f.t || 0) => {
    const { width: W, height: H } = ctx.canvas, g = engine(W, H), key = [T.bg, T.accent, T.ok, T.muted, T.ink, T.hud].join(); if (!colours.has(key)) colours.set(key, palette(T));
    const c = colours.get(key), beat = f.beat ? f.beat(t) : t * 2, size = name === 'horizon' ? [W, H] : [W >> 1, H >> 1];
    g.run('back-' + name, backShader(name), null, { t, n: (f.frame || 0) % 997, K, beat, kick: Math.pow(1 - (((beat % 1) + 1) % 1), 3), G: c.bg, A: c.a, B: c.b, C: c.c }, {}, size);
    ctx.drawImage(g.canvas, 0, H - size[1], size[0], size[1], 0, 0, W, H);
  };
}

/** What is wrong with the look and the backdrops of a spec. themes: the token sets the film uses, when they are known. */
function problems(style = {}, shots = [], themes = []) {
  const out = [], check = (v, all, what, shot) => {
    if (v === undefined || v === false || v === null || v === 'none') return;
    if (!Object.hasOwn(all, nameOf(v) ?? '')) out.push({ level: 'error', shot, message: `unknown ${what} ${JSON.stringify(nameOf(v) ?? v)}`, fix: `one of: ${Object.keys(all).join(', ')}` });
    else if (typeof v === 'object' && v.amount !== undefined && !(v.amount >= 0 && v.amount <= 1.5)) out.push({ level: 'error', shot, message: `the amount of the ${what} is ${JSON.stringify(v.amount)}`, fix: 'a number from 0 to 1.5; 1 is the look as it was made' });
  };
  check(style.look, LOOKS, 'look'); check(style.backdrop, BACKDROPS, 'backdrop'); shots.forEach(s => s && check(s.backdrop, BACKDROPS, 'backdrop', s.id));
  if (nameOf(style.look) === 'neon' && themes.length && themes.some(T => T && /^#[0-9a-f]{6}$/i.test(T.bg) && lum(rgb(T.bg)) > .18)) out.push({ level: 'warn', message: 'the look "neon" glows in the dark, and a theme of the film is light', fix: 'a dark pack (terminal, observatory, blackboard, archive), or the look "film"' });
  return out;
}
const on = v => !!v && nameOf(v) !== 'none';
return { LOOKS, BACKDROPS, post, backdrop, palette, problems, contrast, on };
});
