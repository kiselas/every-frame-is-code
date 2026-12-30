// What a realistic world is made of (67-real.md): surfaces that know the weather. One material of Three.js, and over it a function in GLSL that says for a point
// of the world its colour, how rough it is, how it bends the light, how much of it is a mirror and how deep the light goes in.
//
//   const mat = Surface.maker(THREE, U)             U: the shared uniforms of the world (Air.uniforms)
//   mat('asphalt'), mat('paint', { color: '#b3261e' }), mat('needles', { map })
//
// Rain darkens and polishes everything (U.wet), snow lies on what looks up (U.cover), puddles stand where the ground is low and mirror the world (U.mir).
// The noise is in the world and not on the thing: two boxes side by side are never the same.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Surface = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// what a kind may set: c colour, r roughness, mt metal, e own light, N the normal in the world, gMir mirror 0..1, gMirR how blurred it is, gSub colour and gDeep depth (m) of the light inside, gSky how much of the sky it sees
// ready for it: wp the place, wn the bare normal, V to the eye, far the distance, iv four numbers of the copy, lane, n(p) soft noise, bump(gradient)
const KINDS = {
  paint: { doc: 'car paint: a deep coat over a colour, dust below, drops in the rain', soak: 0, snow: .75, coat: 1, code: 'float dirt=smoothstep(.75,.1,wp.y-floorY)*n(wp*1.7)*(1.-wet);c=mix(c,vec3(.16,.13,.1),dirt*.5);r=mix(.34,.75,dirt);' },
  plastic: { doc: 'moulded plastic: a fine grain, a soft shine', soak: 0, snow: .6, code: 'r=.42+.1*n(wp*14.);bump(wp,.00006*n(wp*900.));c*=.95+.1*n(wp*3.);' },
  enamel: { doc: 'enamel, glazed china, lacquer: a hard coat over a colour', soak: 0, snow: .6, coat: 1, code: 'r=.22+.08*n(wp*8.);c*=.97+.06*n(wp*5.);' },
  leather: { doc: 'leather: grains and folds', soak: .2, snow: .5, code: 'float g=n(wp*90.);r=.5+.2*n(wp*9.);bump(wp,.0011*g+.003*n(wp*7.));c*=.78+.3*g+.12*n(wp*2.6);' },
  fabric: { doc: 'woven cloth: threads, a dull surface', soak: .8, snow: .7, code: 'float g=n(wp*160.);r=.96;bump(wp,.0012*g+.004*n(wp*5.));c*=.72+.38*g+.14*n(wp*2.);' },
  wood: { doc: 'polished wood: the grain goes along the longest way of the thing', soak: .4, snow: .6, code: 'vec3 q=wp*vec3(9.,46.,3.);float a=n(q*.5+n(wp*2.)*2.2),b=n(q*vec3(2.,3.4,1.)+7.);c*=mix(vec3(.55,.46,.4),vec3(1.12,1.05,.98),smoothstep(.2,.8,a))*(.86+.24*b);r=.36+.22*b;bump(wp,.0003*b);' },
  steel: { doc: 'brushed steel, tin, cast metal', soak: 0, snow: .4, code: 'mt=1.;r=.3+.14*n(wp*vec3(240.,5.,5.))+.08*n(wp*7.);c*=.86+.14*n(wp*4.);' },
  alloy: { doc: 'cast wheels, cameras, laptops: metal with a fine matt coat', soak: 0, snow: .4, code: 'mt=.55;r=.34+.06*n(wp*30.);' },
  gap: { doc: 'the dark between two parts', soak: 0, snow: 0, code: 'c=vec3(.009);r=.9;gSky*=.35;' },
  lens: { doc: 'coloured glass of a lamp: deep, with ribs, lit from behind when it has power', soak: 0, snow: .3, coat: 1, code: 'float k=.5+.5*sin(wp.x*260.);e=c*power*(.25+.75*k)*.5;c*=.35+.3*k;r=.12;' },
  print: { doc: 'a word or a picture printed on a skin', soak: 0, snow: .4, code: 'r=.45;' },
  chrome: { doc: 'polished metal', soak: 0, snow: .3, code: 'mt=1.;r=.09+.1*n(wp*6.);' },
  glass: { doc: 'dark glass of a car or a shop', soak: 0, snow: .25, code: 'r=.04;c=vec3(.012,.015,.018);' },
  rubber: { doc: 'a tyre', soak: .3, snow: .3, code: 'c=vec3(.018)+.02*n(wp*9.);r=.85;' },
  metal: { doc: 'a painted pole, a rail', soak: .2, snow: .5, code: 'float ru=smoothstep(.6,.75,n(wp*vec3(2.,.7,2.)+3.));c=mix(c,vec3(.16,.07,.03),ru*.7);r=mix(.45,.9,ru);mt=.5*(1.-ru);' },
  floor: { doc: 'a grey floor without an end, for a studio', soak: .6, snow: 1, floor: 0, code: 'c=vec3(.36,.36,.365)*(.96+.08*n(wp*1.3));r=.62+.1*n(wp*3.);gMir=wet*smoothstep(.45,.62,n(wp*.3+.3))*.8;gMirR=.3;' },
  concrete: { doc: 'slabs of a pavement', soak: 1, snow: 1, sky: .62, code: 'vec2 g=wp.xz/vec2(1.2,1.2),q=abs(fract(g)-.5);float id=h2(floor(g)),seam=smoothstep(.485,.497,max(q.x,q.y));c=vec3(.21,.2,.19)*(.8+.3*id)*(.72+.5*n(wp*.9))*(1.-.6*seam);r=.86;bump(wp,seam*-.004+.0025*n(wp*7.));gMir=wet*smoothstep(.53,.66,n(wp*.21+.3))*.75;gMirR=.35;' },
  asphalt: {
    doc: 'a road: stones in tar, patches, cracks, lines, puddles in the low places, slush between the tracks in the snow', floor: 1, soak: 1, snow: 0, sub: 'vec3(.52,.68,1.)', sky: .66,
    code: `float a=abs(lane.x),pt=n(vec3(wp.x*.13,.2,wp.z*.05)),track=exp(-pow((abs(abs(a-1.8))-.0)/.45,2.))+exp(-pow((a-5.2)/.5,2.)),gr=n(wp*31.)*.6+n(wp*13.)*.4;c=vec3(.052,.052,.055)*(.62+.75*pt)*(.65+.7*gr);c=mix(c,vec3(.03),.35*track);
float cr=abs(n(wp*.55+n(wp*1.9)*.12)-.5);c*=.55+.45*smoothstep(.0,.012,cr);r=.9-.12*track;
float wear=smoothstep(.32,.5,n(wp*1.6)+.2*gr),mid=smoothstep(.075,.06,abs(a-.16)),dash=smoothstep(.075,.06,abs(a-3.55))*step(fract(lane.y/9.),.38),edge=smoothstep(.08,.065,abs(a-6.75)),zeb=lineK*step(abs(lane.y-crossZ),1.9)*step(fract(lane.x/1.1),.52)*step(a,6.6);
float ln=max(max(mid,edge),max(dash,zeb))*wear;ln*=1.-lineK*step(abs(lane.y-crossZ),2.6)*(1.-step(.01,zeb));c=mix(c,mix(vec3(.62,.6,.55),vec3(.62,.42,.06),mid),ln*.85);r=mix(r,.6,ln);
float low=n(vec3(wp.x*.085,.6,wp.z*.04))*.62+n(wp*.33+.4)*.3+.1*track+.12*smoothstep(5.6,6.9,a),pud=smoothstep(.475,.525,low);c*=1.-.45*wet*(1.-cover);bump(wp,(.004*gr+.002*n(wp*60.))*(1.-pud*wet));
gMir=wet*mix(.5,1.,pud);gMirR=mix(.62,.02,pud);if(pud*wet>.02)N=normalize(mix(N,vec3(0.,1.,0.),pud*wet)+ripples(wp)*pud);
if(cover>.01){float s=cover*(.62+.5*n(vec3(wp.x*.7,.1,wp.z*.18))+.25*n(wp*3.))-.42*track+.25*smoothstep(4.8,6.6,a),sn=smoothstep(.42,.62,s),sl=smoothstep(.2,.5,s);c=mix(c,vec3(.17,.18,.2),sl*.6);r=mix(r,.35,sl*(1.-sn));c=mix(c,vec3(.84,.87,.92)*(.8+.2*n(wp*5.)),sn);r=mix(r,.85,sn);gDeep=sn*.3;bump(wp,sn*(.02*n(wp*3.)+.012*n(wp*9.)));gMir*=1.-sl;}else gDeep=0.;`,
  },
  land: {
    doc: 'a road through a forest: grass and earth in the summer, drifts and polished ruts in the snow', floor: 1, soak: .8, snow: 0, sky: 1, sub: 'vec3(.52,.68,1.)',
    code: `float a=abs(lane.x),wob=(n(vec3(wp.z*.045,.3,.1))-.5)*.9,b=abs(abs(a-1.7+wob*.3)-.78),rut=exp(-b*b*28.),road=smoothstep(4.1,3.1,a+.9*(n(wp*.24)-.5)),hil=n(wp*.9)*.6+n(wp*3.1)*.3+n(wp*11.)*.1;
float peb=smoothstep(.62,.7,n(wp*23.))*smoothstep(30.,8.,far);vec3 gras=mix(vec3(.045,.062,.018),vec3(.12,.115,.035),smoothstep(.35,.7,n(wp*.3)))*(.6+.8*n(wp*vec3(9.,3.,9.))),dirt=mix(vec3(.105,.078,.052),vec3(.2,.16,.115),n(wp*1.4))*(.55+.5*n(wp*17.)+.4*n(wp*47.))*(1.-.35*rut);dirt=mix(dirt,vec3(.19,.17,.145)*(.5+.9*n(wp*9.)),peb*.45);c=mix(gras,dirt,clamp(road*(.72+.4*rut)-.35*smoothstep(.22,0.,a)*n(wp*.8),0.,1.));r=.94;
float tr=0.,sn=cover*smoothstep(.12,.34,cover*1.2-.5*rut*(1.-cover)+.3*hil),fresh=n(vec3(wp.x*.6,.1,wp.z*.21));
if(cover>.01){float s=lane.y*7.5,x=(abs(a-1.7+wob*.3)-.78)/.17;tr=smoothstep(1.,.86,abs(x))*(.5+.5*sin(s*6.283+abs(x)*4.))*smoothstep(.3,.55,fresh)*smoothstep(.45,.12,fwidth(s));vec3 w=vec3(.86,.89,.94)*(.93+.1*hil);float ice=rut*smoothstep(.36,.6,n(vec3(wp.x*2.,.4,wp.z*.16)));w=mix(w,vec3(.5,.58,.68),ice*.65);w=mix(w,vec3(.7,.68,.66),.22*road*n(wp*2.3));c=mix(c,w,sn);r=mix(r,mix(.82,.17,ice),sn);
float far_=smoothstep(70.,8.,far);bump(wp,sn*(.05*(1.-road)*n(wp*vec3(.9,1.,.55))+.028*n(wp*2.7)*(1.-.6*rut)+.009*n(wp*9.)*far_-.05*rut-.016*tr*far_)+(1.-sn)*(.03*hil));gDeep=sn*(1.-ice)*.55;
float sp=h2(floor(wp.xz*190.)+floor(wp.y*190.));e+=sn*(1.-ice)*sunC*smoothstep(.9985,1.,sp)*pow(max(0.,sin(sp*9e4+dot(V,vec3(91.,57.,73.))*3.)),12.)*.5*smoothstep(16.,3.,far)*litSun;}
else bump(wp,.05*hil+.03*n(wp*8.)*(1.-road)-.05*rut+road*(.004*peb+.006*n(wp*19.)+.004*n(wp*45.)));
float low=n(vec3(wp.x*.35,.2,wp.z*.11))*.85+.2*n(wp*.9)+.17*rut*road-.5*(1.-road),pud=smoothstep(.66,.71,low)*(1.-cover);gMir=wet*pud*smoothstep(.5,1.,wet);gMirR=.03;if(gMir>.02){N=normalize(mix(N,vec3(0.,1.,0.),pud)+ripples(wp)*pud);c=mix(c,vec3(.03,.024,.016),gMir*.8);}`,
  },
  ice: {
    doc: 'a frozen lake: clear dark ice with cracks, swept snow, scratches', soak: 0, snow: 0, sub: 'vec3(.45,.7,1.)',
    code: `float s=n(vec3(wp.x*.05,.2,wp.z*.022))*.62+n(wp*.27+.7)*.28+n(wp*1.3)*.1,sw=smoothstep(.5,.62,s)*cover,wd=.0009+.00012*far,cr=abs(n(wp*.13+n(wp*1.3)*.03)-.5),c2=abs(n(wp*.29+3.+n(wp*2.1)*.03)-.5),c3=abs(n(wp*.71+7.)-.5),ln=.8*smoothstep(wd*2.,.0,cr)+.55*smoothstep(wd*2.4,.0,c2)*smoothstep(.42,.55,n(wp*.09))+.4*smoothstep(wd*4.,0.,c3)*smoothstep(.5,.62,n(wp*.17+2.));ln+=.22*smoothstep(.035,0.,cr)*n(wp*2.3)*n(wp*7.);
float scr=smoothstep(.62,.75,n(vec3(wp.x*3.+wp.z*.4,.5,wp.z*.13)));c=mix(vec3(.02,.05,.065),vec3(.1,.17,.2),n(wp*.4)*n(wp*2.))+.3*vec3(.8,.93,1.)*clamp(ln,0.,1.)+vec3(.1,.13,.14)*smoothstep(.66,.8,n(wp*vec3(6.,1.,6.)))*smoothstep(.45,.6,n(wp*.5));c+=.05*scr;r=.1+.2*scr;gMir=(1.-sw)*(1.-.6*clamp(ln,0.,1.));gMirR=.05+.22*scr+.12*n(wp*.8);
c=mix(c,vec3(.86,.89,.94),sw);r=mix(r,.85,sw);gDeep=sw*.4;bump(wp,sw*(.03*n(wp*2.)+.03*s)+.0012*n(wp*5.)+.002*ln);`,
  },
  water: { doc: 'a lake in the wind', soak: 0, snow: 0, code: 'c=vec3(.008,.02,.022);r=.05;vec3 q=wp*.35;float w1=n(vec3(q.x+T*.05,T*.04,q.z*2.2)),w2=n(vec3(q.x*3.1-T*.09,T*.07+.4,q.z*5.3+T*.05));bump(wp,(.05*w1+.016*w2)*(.35+.12*wind));N=normalize(N+ripples(wp));gMir=1.;gMirR=.03+.012*wind;' },
  bark: { doc: 'the trunk of a spruce', soak: .8, snow: .8, code: 'c=vec3(.085,.06,.045)*(.5+1.*n(vec3(wp.x*4.,wp.y*.9,wp.z*4.)));c=mix(c,vec3(.7,.74,.8),cover*.7*smoothstep(1.2,2.6,wp.y-floorY));r=.95;bump(wp,.05*n(vec3(wp.x*5.,wp.y*1.2,wp.z*5.)));' },
  needles: { doc: 'a branch of needles: light shines through against the sun', soak: .5, snow: 1.25, sub: 'vec3(.42,.6,.12)', deep: 1.6, leaf: 1, code: 'c*=mix(vec3(.62,.8,.62),vec3(1.1,1.05,.8),iv.x)*(.65+.6*n(wp*.8));r=.75;' },
  grass: { doc: 'blades of grass', soak: .4, snow: .9, sub: 'vec3(.42,.5,.14)', deep: .8, leaf: 1, code: 'c*=mix(vec3(.7,.75,.6),vec3(1.15,.95,.6),iv.x)*(.35+.75*lane.x);r=.8;' },
  slab: { doc: 'a worn stone table', soak: .8, snow: 1, code: 'float v=n(wp*4.+n(wp*11.)*.5),cr=0.;c=mix(vec3(.2,.18,.155),vec3(.34,.31,.27),v)*(.75+.5*n(wp*60.))*(1.-.45*cr);r=.8;bump(wp,.0015*n(wp*30.)+.0006*n(wp*110.)-.001*cr);gMir=0.;' },
  stone: { doc: 'a rock, a mountain far away', soak: .8, snow: 1.3, code: 'c=vec3(.16,.15,.145)*(.55+.9*n(wp*.05+n(wp*.21)*.2));r=.95;' },
  skin: { doc: 'skin: red light in the edge of the shade', soak: 0, snow: 0, sub: 'vec3(1.,.28,.14)', deep: .012, code: 'gWrap=.55;r=.48+.1*n(wp*30.);c*=.95+.1*n(wp*9.);bump(wp,.0006*n(wp*50.));' },
  wax: { doc: 'a candle, marble, a grape', soak: 0, snow: 0, sub: 'vec3(1.,.55,.25)', deep: .024, code: 'gWrap=.95;r=.38;' },
  grape: { doc: 'a berry, a drop of juice: the light gathers on the far side', soak: 0, snow: 0, sub: 'vec3(.75,1.,.2)', deep: .012, code: 'gWrap=.95;r=.22+.2*n(wp*60.);c*=.8+.3*n(wp*40.);' },
  leaf: { doc: 'a leaf: veins, and against the sun it is a lamp', soak: .3, snow: .5, sub: 'vec3(.75,.95,.12)', deep: .01, leaf: 1, code: 'gWrap=1.;float v=min(abs(lane.x),abs(fract(lane.y*7.-abs(lane.x)*5.)-.5)*.35+.02*step(.02,abs(lane.x)));float ve=smoothstep(.03,.008,v);c*=mix(1.,1.5,ve)*(.8+.4*n(wp*30.));gSub*=1.-.55*ve;r=.42;bump(wp,-.0006*ve);' },
  lamp: { doc: 'what shines by itself: power is how strong', soak: 0, snow: 0, code: 'e=c*power*mix(1.,lampK,byLamp);c*=.1;r=.4;' },
  facade: {
    doc: 'a wall with windows: behind the lit ones there is a room', soak: .5, snow: .4, sky: .5,
    code: `float side=step(.5,abs(wn.x));vec2 f=side>.5?vec2(wp.z,wp.y):vec2(wp.x,wp.y),cs=vec2(2.3+iv.x*1.6,3.1+iv.y*.5);float shop=step(wp.y,4.2);if(shop>.5)cs=vec2(4.6+iv.z*2.,4.2);vec2 g=f/cs+vec2(iv.z*7.,0.),id=floor(g),q=fract(g);float hh=h2(id+iv.xy*91.),h=h2(id*1.7+iv.zw*37.);
vec3 wall=mix(vec3(.16,.09,.065),mix(vec3(.2,.19,.18),vec3(.085,.09,.1),step(.66,iv.w)),step(.33,iv.w))*(.65+.55*n(wp*.35))*(.75+.4*n(wp*4.));wall*=1.-.35*smoothstep(.45,.7,n(vec3(wp.x*1.2,wp.y*.12,wp.z*1.2)));
float brick=step(iv.w,.33)*smoothstep(26.,9.,far);vec2 bq=vec2(f.x/.42+.5*mod(floor(f.y/.14),2.),f.y/.14),bf=abs(fract(bq)-.5);float joint=max(smoothstep(.43,.48,bf.x),smoothstep(.34,.45,bf.y));wall*=1.+brick*(.4*(h2(floor(bq))-.5)-.35*joint);c=wall;r=.92;
vec2 w0=shop>.5?vec2(.06,.1):vec2(.2,.2),w1=shop>.5?vec2(.94,.78):vec2(.8,.84);float in_=step(w0.x,q.x)*step(q.x,w1.x)*step(w0.y,q.y)*step(q.y,w1.y)*step(abs(wn.y),.5);float fr=in_*(1.-step(w0.x+.03,q.x)*step(q.x,w1.x-.03)*step(w0.y+.025,q.y)*step(q.y,w1.y-.025)*step(.012,abs(q.x-.5)+shop));
bump(wp,brick*-.012*joint);if(in_>.5){N=wn;vec3 v=-V;vec3 dl=side>.5?vec3(v.z,v.y,-v.x*sign(wn.x)):vec3(v.x,v.y,-v.z*sign(wn.z));dl/=vec3(cs,cs.x*(shop>.5?1.1:.9));vec3 o=vec3(q,0.);vec3 tt=(step(0.,dl)-o)/dl;tt.z=1./max(dl.z,1e-3);float tm=min(min(tt.x,tt.y),tt.z);vec3 k=o+dl*tm;
vec3 warm=mix(vec3(1.,.58,.26),mix(vec3(1.,.82,.6),vec3(.55,.78,1.),step(.72,h)),step(.35,h));float on=max(step(1.-.42*(.6+iv.y*.8),hh),shop*step(.12,hh))*lampK;vec3 room=tm==tt.z?vec3(.62,.58,.52)*(.7+.5*step(.5,h2(id+3.))*step(.3,k.x)*step(k.x,.62)*step(k.y,.66)):tm==tt.y?(k.y>.5?vec3(1.15):vec3(.3,.22,.16)):vec3(.5,.46,.42);
if(shop>.5&&tm==tt.z){vec2 s=vec2(k.x*9.,k.y*5.);float it=h2(floor(s)+id*5.);room=mix(vec3(.16),.35+.65*cos(6.28*(it+vec3(0.,.33,.67))),step(.2,fract(s.y))*step(.12,fract(s.x)));}
float cur=step(shop,.5)*step(.45,h2(id+9.));float cl=cur*step(1.-h2(id+5.)*.8,q.y);room*=exp(-k.z*.55)*(.45+.75*k.y);room=mix(room,vec3(.75)*(.75+.2*sin(q.x*70.)),cl*.85);vec3 day=vec3(.022)+room*.03;e=mix(day*.0,room*warm*(shop>.5?1.5:1.05)*(.55+.9*h),on)*(1.-fr);c=mix(vec3(.012,.015,.018),wall*.5,fr);r=mix(.05,.6,fr);}`,
  },
  sign: { doc: 'a lit sign: the picture shines', soak: 0, snow: .3, code: 'e=c*power*(.12+.88*lampK)*(.94+.06*sin(T*9.+iv.x*40.)*step(.86,iv.y));c*=.35;r=.35;' },
};
const HEAD = `precision highp sampler3D;varying vec3 wp;varying vec3 wq;varying vec4 iv;varying vec2 lane;varying vec3 camP;
uniform sampler3D N3;uniform sampler2D mir;uniform vec3 sunD,sunC,zen,hor;uniform vec2 res;uniform float T,wind,wet,cover,rainK,lampK,mirK,clipY,deepK,flash,power,byLamp,floorY,lineK,crossZ;uniform vec4 under[4];uniform vec2 sunW;
vec3 gN,gE,gSub,wn,V,gMirC;float gGlass=0.,gR,gM,gMir,gMirR,gDeep,gWrap,gSky,far,litSun;
float n(vec3 p){return texture(N3,p*.25).a*.62+texture(N3,p*.61+.37).a*.38;}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// a height in metres bends the normal; what is smaller than a pixel is left out, or the ground would boil
void bump(vec3 p,float h){vec3 sx=dFdx(p),sy=dFdy(p),a=cross(sy,gN),b=cross(gN,sx);float d=dot(sx,a);gN=normalize(abs(d)*gN-sign(d)*(dFdx(h)*a+dFdy(h)*b)*smoothstep(90.,25.,far));}
// the dark place under a car: how much of the sky its body takes away from the ground (x, z, sine and cosine of its turn)
float shade(vec3 p){float k=1.;for(int i=0;i<4;i++){vec2 d=p.xz-under[i].xy;if(dot(d,d)>16.)continue;vec2 q=abs(vec2(d.x*under[i].w-d.y*under[i].z,d.x*under[i].z+d.y*under[i].w))-vec2(.72,2.02);float b=length(max(q,0.))+min(max(q.x,q.y),0.);k*=1.-.88*smoothstep(.62,-.3,b);}return k;}
// rings of the drops: in every cell one drop after another, each at its own place
vec3 ripples(vec3 p){if(rainK<.01||far>45.)return vec3(0.);vec2 s=vec2(0.);for(int k=0;k<3;k++){float z=2.1+float(k)*1.3;vec2 q=p.xz*z+float(k)*17.3,i=floor(q);float u=T*(1.1+.25*float(k))+h2(i+float(k)*7.)*9.,f=fract(u),j=floor(u);if(h2(i+j*3.1)>rainK)continue;vec2 o=vec2(h2(i+j*1.7),h2(i+j*2.3+5.))*.5+.25,d=fract(q)-o;float l=length(d),w=l-f*.42;s+=d/(l+1e-3)*sin(w*62.)*exp(-w*w*420.)*(1.-f)*smoothstep(.5,.36,l);}return vec3(s.x,0.,s.y)*.34*smoothstep(45.,12.,far);}
`;
// a thing from its drawings (blueprint.js) knows its corners (iv.x: how much of the sky a point sees) and its edges (iv.y): dust stays in the first, hands polish the second
const OWN = 'float sees=clamp(iv.x,0.,1.);gSky*=sees;c*=mix(.4,1.,sees);c=mix(c,vec3(.2,.17,.14),(1.-sees)*.22*n(wo*11.)*(1.-wet));r=mix(r,r*.8,smoothstep(.62,.95,iv.y));';
const LIGHT = `
#ifdef DEEP
// the light that goes in on one side and comes out on the other: against the lamp a thin edge glows, and the edge of the shade is soft and coloured
void inside(vec3 light,vec3 raw,vec3 L,vec3 N,vec3 V,inout ReflectedLight q){float w=(gWrap<0.?clamp(gDeep*1.6,0.,1.):gWrap)*deepK,nl=dot(N,L),a=max(0.,nl),b=clamp((nl+w*.55)/(1.+w*.55),0.,1.);vec3 soft=mix(vec3(a),vec3(b*b*(.6+.4*b)),gSub*w);q.directDiffuse+=light*max(soft-a,0.)*diffuseIn*.3183;
float back=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.5)*(LEAF>.5?1.4:.8)+.16;q.directDiffuse+=raw*gSub*back*w*diffuseIn*.3183*(LEAF>.5?1.:clamp(.9-nl,0.,1.)*1.7);}
#endif
`;
// a shadow that is sharp at the foot of a thing and soft at its top: first how far the thing is, then as many looks around as the light is wide
const SOFT = `float blockT(sampler2D m,vec2 uv,float z,vec2 g,float w,float j,out float cnt){float s=0.;cnt=0.;for(int i=0;i<12;i++){float a=(float(i)+j)*2.39996,r=sqrt((float(i)+.5)/12.)*w;vec2 o=vec2(cos(a),sin(a))*r;float d=unpackRGBAToDepth(textureLod(m,uv+o,0.));if(d<z+dot(g,o)){s+=d;cnt+=1.;}}return s/max(cnt,1.);}
float getShadow(sampler2D m,vec2 size,float bias,float rad,vec4 k){vec3 s=k.xyz/k.w,dx=dFdx(s),dy=dFdy(s);float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)>1e-14?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det,-2.5,2.5):vec2(0.);s.z+=bias;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),cnt,w=rad/size.x;float b=blockT(m,s.xy,s.z,g,w*14.,j,cnt);if(cnt<.5)return 1.;float e=clamp((s.z-b)*rad*.95,1.2/size.x,w*16.),q=0.;for(int i=0;i<20;i++){float a=(float(i)+j)*2.39996,r=sqrt((float(i)+.5)/20.)*e;vec2 o=vec2(cos(a),sin(a))*r;q+=step(s.z+dot(g,o)-r*.12,unpackRGBAToDepth(textureLod(m,s.xy+o,0.)));}return q/20.;}
// how much sun comes through a thing: the map of the shadow knows where the light went in, so it knows how thick the thing is here (thick: metres of the whole map, wide: a metre in the map)
float through(sampler2D m,vec4 k,float depth){vec3 s=k.xyz/k.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),q=0.;for(int i=0;i<14;i++){float a=(float(i)+j)*2.39996,r=sqrt((float(i)+.5)/14.)*depth*.55*sunW.x;q+=exp(-max(0.,s.z-unpackRGBAToDepth(textureLod(m,s.xy+vec2(cos(a),sin(a))*r,0.)))*sunW.y/depth);}return q/14.;}
`;
/** The world in the mirror of the ground: the taps go up and down, because a rough wet road pulls every light into a stripe */
const MIRROR = `if(mirK>.5&&gMir>.005){vec2 s=gl_FragCoord.xy/res;s.x=1.-s.x;vec3 t=gN-vec3(0.,1.,0.);float calm=1./(1.+far*.06);s+=vec2(-t.x,t.z)*vec2(.22,.3)*(.35+calm);vec3 sum=vec3(0.);float w=0.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;for(int i=0;i<13;i++){float k=(float(i)+j-6.)/6.,g=exp(-k*k*2.2);vec2 q=s+vec2(sin(k*17.)*.0025,k*.125)*gMirR*(1.4-.5*calm);sum+=min(textureLod(mir,clamp(q,.002,.998),gMirR*4.2).rgb,vec3(24.))*g;w+=g;}
float f=.022+.978*pow(1.-clamp(dot(mix(gN,vec3(0.,1.,0.),.5),V),0.,1.),5.);f=clamp(f*1.45+.055*(1.-gMirR),0.,1.)*gMir;outgoingLight=mix(outgoingLight,sum/w,clamp(f,0.,1.));}`;

/** -> mat(kind, { color, map, side, power, byLamp, ... }): one material for the same words */
function maker(T3, U) {
  const made = new Map(), chunk = T3.ShaderChunk, soft = chunk.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?\n\t\treturn shadow;\s*\n\t}/, SOFT);
  if (!soft.includes('blockT')) throw new Error('surface: the shadow of this Three.js is written in another way');
  const own = { sunW: { value: new T3.Vector2(.01, 419) }, floorY: { value: 0 }, crossZ: { value: -1e4 }, lineK: { value: 0 }, under: { value: Array.from({ length: 4 }, () => new T3.Vector4(1e4, 1e4, 0, 1)) } };
  function mat(kind, o = {}) {
    const K = KINDS[kind]; if (!K) throw new Error(`surface: no kind "${kind}" (${Object.keys(KINDS).join(', ')})`);
    const key = JSON.stringify([kind, { ...o, map: o.map ? o.map.uuid : 0 }]); if (made.has(key)) return made.get(key);
    const deep = K.sub && (o.deep ?? K.deep ?? 1), m = new T3.MeshPhysicalMaterial({ color: o.color || '#ffffff', map: o.map || null, roughness: .8, metalness: 0, clearcoat: K.coat || 0, clearcoatRoughness: .05, side: o.side || (K.leaf ? T3.DoubleSide : T3.FrontSide), alphaTest: K.leaf && o.map ? .32 : o.clear ? .5 : 0, envMapIntensity: 1 }), P = { power: { value: o.power ?? 1 }, byLamp: { value: o.byLamp ? 1 : 0 } };
    if (K.leaf) { m.alphaToCoverage = true; m.shadowSide = T3.DoubleSide; } else if (K.sub) m.shadowSide = T3.FrontSide; // the map has to know where the light goes in: with the far side in it every solid thing is as thin as a leaf
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, own, P);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp,wq,camP;varying vec4 iv;varying vec2 lane;attribute vec4 ivA;attribute vec2 laneA;' + (o.rest ? 'attribute vec3 restA;varying vec3 wo;' : ''))
        .replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 k=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;mat3 im=mat3(instanceMatrix);k=im*(k/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));\n#endif\nwp=(modelMatrix*q).xyz;wq=normalize(mat3(modelMatrix)*k);iv=ivA;lane=laneA;camP=cameraPosition;${o.rest ? 'wo=restA;' : ''}}`);
      let f = s.fragmentShader.replace('#include <common>', `#include <common>\n#define LEAF ${K.leaf ? '1.' : '0.'}\n${deep ? '#define DEEP\nvec3 diffuseIn;' : ''}\n${o.rest ? 'varying vec3 wo;' : ''}${HEAD}`)
        .replace('#include <shadowmap_pars_fragment>', `${soft}\n${LIGHT}`)
        .replace('#include <alphatest_fragment>', o.clear ? 'if(diffuseColor.a<.5)discard;' : K.leaf && o.map ? 'diffuseColor.a=clamp((diffuseColor.a-.32)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<.06)discard;' : '#include <alphatest_fragment>')
        .replace('#include <roughnessmap_fragment>', `wn=normalize(wq)*(gl_FrontFacing?1.:-1.);${K.leaf ? 'wn=normalize(wq);' : ''}gN=wn;gE=vec3(0.);gR=roughness;gM=metalness;gMir=0.;gMirR=0.;gDeep=${deep ? Number(deep).toFixed(3) : '0.'};gSub=${K.sub || 'vec3(0.)'};gSky=${Number(K.sky ?? 1).toFixed(2)};V=camP-wp;far=length(V);V/=far;litSun=1.;gWrap=-1.;
if(wp.y<clipY)discard;
{vec3 c=diffuseColor.rgb;\n#define N gN\n#define r gR\n#define mt gM\n#define e gE\n${o.rest ? K.code.replace(/\bwp\b/g, 'wo').replace(/bump\(wo,/g, 'bump(wp,') /* a thing that moves takes its grain with it */ : K.code}\n${o.rest ? OWN : ''}\n#undef N\n#undef r\n#undef mt\n#undef e
float so=wet*${(+K.soak).toFixed(2)}*(1.-cover);c*=mix(vec3(1.),vec3(.42,.44,.47),so*(1.-gMir*.3));gR=mix(gR,gR*.42,so);
${K.snow ? `float sn=cover*clamp((gN.y*1.25+.75*n(wp*.9)+.35*n(wp*4.)-${K.leaf ? '1.12' : '1.05'})*${K.leaf ? '2.6' : '3.2'},0.,1.)*${Math.min(1, K.snow).toFixed(2)}*step(.2,${Number(K.snow).toFixed(2)})*(1.-.75*gGlass);${K.snow > 1 ? '' : 'sn*=smoothstep(-.02,.06,wp.y-floorY-.02+gN.y*.02);'}c=mix(c,vec3(.86,.89,.94),sn);gR=mix(gR,.86,sn);gSub=mix(gSub,vec3(.6,.72,.95),sn);gDeep*=1.-.6*sn;gM*=1.-sn;gMir*=1.-sn;` : ''}
${K.floor ? 'float un=shade(wp);gSky*=un;c*=.45+.55*un;gDeep*=un;' : ''}diffuseColor.rgb=c;}\nfloat roughnessFactor=clamp(gR,.03,1.);`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
        .replace('#include <lights_fragment_maps>', `${chunk.lights_fragment_maps}\niblIrradiance*=gSky;radiance*=gSky*(1.-gMir*mirK);`)
        .replace('#include <opaque_fragment>', `${MIRROR}\n#include <opaque_fragment>`);
      let L = chunk.lights_fragment_begin;
      if (deep) {
        const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', parts = L.split(call), light = 'inside(directLight.color,raw_,directLight.direction,geometryNormal,geometryViewDir,reflectedLight);';
        // what is thinner than its depth does not stand in its own light: the sun is looked for once more from a little nearer to it
        L = parts[0].replace('getPointLightInfo( pointLight, geometryPosition, directLight );', '$& vec3 raw_=directLight.color;').replace(/vec3 raw_/, '{vec3 raw_') + call + light + '}' + parts[1].replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', '$& {vec3 raw_=directLight.color;') + call + light + '}' + parts[2].replace('getDirectionalLightInfo( directionalLight, directLight );', '$& {vec3 raw_=directLight.color;').replace(/(directLight\.color \*= [^;]*;)/, `$1 raw_*=through(directionalShadowMap[ i ],vDirectionalShadowCoord[ i ],max(gDeep*deepK,.0004)*${K.leaf ? '1.6' : '1.'});`) + call + light + '}' + parts.slice(3).join(call);
        L = `diffuseIn=diffuseColor.rgb;\n${L}`;
      }
      s.fragmentShader = f.replace('#include <lights_fragment_begin>', L);
    };
    m.customProgramCacheKey = () => `surface:${kind}:${deep ? 1 : 0}:${o.map ? 1 : 0}:${o.rest ? 1 : 0}:${o.clear ? 1 : 0}`; made.set(key, m); return m;
  }
  mat.own = own; return mat;
}

return { KINDS, maker };
});
