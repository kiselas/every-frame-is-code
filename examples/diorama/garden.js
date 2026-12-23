// The bamboo clock. Each dimension is in garden units, with the surface at y = .32.
(function(global){
'use strict';
const TAU = Math.PI*2;
const cue = {cut:2.5, tip:2.82, spill:3.26, splash:3.5, empty:4.22, return:4.5, knock:5, refill:5.7};
const pivot = [-1.52,1.84,1.32], rim = 2.18, heel = -1.32;
const clamp = p => Math.max(0,Math.min(1,p));
function ease(t,a,b) {
  const p = clamp((t-a)/(b-a));
  return .5-.5*Math.cos(Math.PI*p);
}
function pose(t) {
  const bounce = t<cue.knock ? 0 : .074*Math.abs(Math.sin((t-cue.knock)*17))*Math.exp(-6*(t-cue.knock));
  const fall = clamp((t-cue.return)/(cue.knock-cue.return));
  const angle = .335-.86*(ease(t,cue.tip,cue.spill)-fall*fall)-bounce;
  const point = (r,d=0) => [pivot[0]+r*Math.cos(angle),pivot[1]+r*Math.sin(angle),pivot[2]+d];
  return {point,angle,outlet:point(rim),tail:point(heel)};
}

const peach = ['#ea6b70','#fc9692','#ec798b','#faa1a2','#f6a9ae','#ffd0b6'];
const leaves = ['#4e905c','#8ca346','#628940','#bac350','#57885d'];
const granite = ['#708180','#90988b','#839598','#a2afa1','#6c8387'];
const red = '#dd3c24', vermilion = '#fa6032', charcoal = '#283642', wood = '#663b38';
const pond = [1.32,.32,1.74], rx=3.45, rz=2.27;

function build({face,box,rod,oval}) {
  const rand = global.Pixel.mulberry32(31);
  const pick = colors => colors[Math.floor(rand()*colors.length)];
  function outline(x,y,z,w,d,n,noise=0) {
    return Array.from({length:n},(_,i) => {
      const t = TAU*i/n, r = 1+noise*(rand()-.5);
      return [x+w*r*Math.cos(t),y,z+d*r*Math.sin(t)];
    });
  }
  // Polygonal shoreline, stacked layers of shale and a turf cap.
  const lawn = outline(0,.22,0,7.23,4.52,52,.065);
  for (let i=0; i<lawn.length; ++i) {
    const a=lawn[i], b=lawn[(i+1)%lawn.length];
    const down = ([x,y,z],h,k) => [x*k,h,z*k];
    const c=down(a,-.08,1.007), d=down(b,-.08,1.007);
    face([a,b,[0,.22,0]],'#aabe60');
    face([a,b,d,c],pick(['#7c9349','#9cad58','#8ca453']));
    face([c,d,down(b,-.48,.974),down(a,-.48,.974)],pick(['#8b7362','#8a705e','#735955']));
    face([down(a,-.48,.974),down(b,-.48,.974),down(b,-.57,.96),down(a,-.57,.96)],wood);
  }
  // A sparse, shallow slope at the rear keeps a clear channel behind the lever.
  for(let i=0; i<42; ++i) {
    const t=i*.27;
    oval([5.62*Math.cos(t),.1,-2.58+.91*Math.cos(2*t)+rand()*.45],
      [.7+rand()*.7,.32+rand()*.48,.6+rand()*.3],pick(leaves),9);
  }
  for(let i=0; i<750; ++i) {
    const a=rand()*TAU,r=Math.sqrt(rand())*.97;
    const x=7*r*Math.cos(a),z=4.45*r*Math.sin(a);
    const h=.025+rand()*.09;
    face([[x,.23,z],[x+.075,.23,z],[x-.025,.23+h,z-.02]],pick(leaves));
  }
  const bank = outline(...pond,rx,rz,56);
  face(bank,'#45babe');
  for(let i=0; i<bank.length; i++) {
    const a=bank[i],b=bank[(i+1)%bank.length];
    const inset = ([x,y,z]) => [pond[0]+(x-pond[0])*.88,y+.003,pond[2]+(z-pond[2])*.88];
    face([a,b,inset(b),inset(a)],'#3ea2a4');
    const r=.15+.19*rand();
    oval([a[0],.25,a[2]],[r*1.35,r*(.5+rand()),r],pick(granite),7);
  }
  for(let i=0;i<76;i++) {
    const a=rand()*TAU,r=Math.sqrt(rand())*.82;
    const x=pond[0]+r*rx*Math.cos(a), z=pond[2]+r*rz*Math.sin(a);
    const w=rand()*.24+.05;
    face([[x,.33,z],[x+w,.33,z+.022],[x+w-.04,.33,z+.044],[x-.03,.33,z+.018]],pick(['#50c3bc','#9addcf','#5bc8c2']));
  }
  for(const [x,z,r] of [[3,2.55,.29],[3.6,2.2,.22],[3.39,2.9,.2],[.6,3,.24],[-.25,2.8,.18],[3.6,1.25,.25]]) {
    const rim = outline(x,.36,z,r,r,14);
    for(let i=0; i<13; i++) face([rim[i],rim[i+1],[x,.36,z]],i%2?'#80a94c':'#94ba4f');
    if(r>.28 || r===.24) for(let j=0;j<7;j++){
      const a=j*TAU/7;
      rod([x,.36,z],[x+.14*Math.cos(a),.48,z+.14*Math.sin(a)],.064,'#ffb1ab',.008,5);
    }
  }

  // Each hipped roof has four bowed eaves. Tile ribs run up the fall line.
  function roof(x,y,z,w,h,color,tiles) {
    const edge=(u,k) => [u*w*(1-.79*k), h*k*k+.15*w*u*u*(1-k), w*(1-.79*k)];
    for(let side=0;side<4;side++) {
      const point=(u,k,dy=0) => {
        const [a,b,c]=edge(u,k);
        return [x+[a,c,-a,-c][side],y+b+dy,z+[c,-a,-c,a][side]];
      };
      for(let i=0; i<tiles;i++) {
        const u=2*i/tiles-1,v=2*(i+1)/tiles-1;
        for(let j=0;j<3;j++) {
          const a=j/3,b=(j+1)/3;
          face([point(u,a),point(v,a),point(v,b),point(u,b)],color);
          rod(point(u,a),point(u,b),w*.014,'#475967',w*.01,5);
        }
        face([point(u,0),point(v,0),point(v,0,-.08),point(u,0,-.08)],charcoal);
        rod(point(u,0,-.09),point(v,0,-.09),.026,'#e6ae5d',.026,5);
        if(tiles>8) rod(point(u,0,-.14),point(v,0,-.14),.053,red,.053,5);
      }
    }
    box([x,y+h-.022,z],[w*.43,.05,w*.43],color);
  }
  function pagoda(x,z) {
    for(let i=0;i<3;i++) box([x,.42+i*.18,z],[3.25-i*.26,.22,3.25-i*.26],granite[i]);
    for(let i=0;i<5;i++) box([x,.72-i*.098,z+1.43+i*.17],[1.32,.14,.21],'#c1bb9c');
    for(let layer=0;layer<3;layer++) {
      const y=.86+layer*1.12, w=1.07-layer*.16;
      box([x,y+.56,z],[1.84*w,1.05,1.84*w],'#efcc8d');
      box([x,y+.08,z],[2.43*w,.18,2.43*w],wood);
      for(const s of [-1,1]) {
        for(let j=-2;j<=2;j++) {
          const r=j*w*.5;
          for(const [xx,zz] of [[r,s*w],[s*w,r]]) {
            rod([x+xx,y,z+zz],[x+xx,y+1.05,z+zz],.063,red);
            box([x+xx,y+.92,z+zz],[.21,.15,.21],vermilion);
          }
        }
        for(const h of [.26,.68,.85]) {
          box([x,y+h,z+s*w],[w*2.15,.048,.095],wood);
          box([x+s*w,y+h,z],[.095,.048,w*2.15],wood);
        }
        for(let j=-1;j<=1;j++){
          box([x+.12*j,y+.5,z+s*w],[.06,.76,.045],wood);
          box([x+s*w,y+.5,z+.12*j],[.045,.76,.06],wood);
        }
      }
      roof(x,y+1.12,z,1.55-layer*.18,.58,charcoal,16);
    }
    rod([x,4.76,z],[x,5.64,z],.085,'#db9240',.008);
    for(let i=0;i<5;i++) rod([x,4.83+.12*i,z],[x,4.89+.12*i,z],.18-.02*i,'#ffb945',.08);
  }
  pagoda(3.75,-1.7);

  function lantern(x,z) {
    const stone='#899586';
    box([x,.39,z],[.79,.25,.79],stone);
    rod([x,.48,z],[x,1.24,z],.26,stone,.15);
    box([x,1.27,z],[.72,.13,.72],stone);
    box([x,1.55,z],[.48,.54,.48],'#ffd875');
    for(const a of [-.24,.24]) for(const b of [-.24,.24])
      box([x+a,1.56,z+b],[.1,.54,.1],stone);
    roof(x,1.87,z,.55,.31,stone,6);
    oval([x,2.22,z],[.12,.15,.12],stone);
  }
  lantern(-4.3,1.35);
  lantern(5.58,.08);
  // Cherry limbs fork from common knots. Puffs sit on twigs with small bright florets.
  function cherry(x,z,s) {
    const p=(u,v,w)=> [x+u*s,.2+v*s,z+w*s];
    const trunk=[p(0,0,0),p(.16,1.27,0),p(-.34,2.19,0),p(-.23,3.27,-.21)];
    for(let i=0; i<3;i++) rod(trunk[i],trunk[i+1],s*(.28-.06*i),wood,s*(.22-.06*i));
    for(let i=0;i<12;i++){
      const a=i*2.4, r=1.83-(i/12)**1.85*1.81;
      const X=Math.cos(a)*r, Z=Math.sin(a)*r*.82, y=2.48+i*.148;
      const joint=p(X*.65,y-.91,Z*.55),tip=p(X,y,Z);
      rod(trunk[i<4?1:2],joint,s*.14,wood,s*.095,6);
      rod(joint,tip,s*.095,wood,s*.044,6);
      oval(tip,[.87*s,.55*s,.78*s],pick(peach),9,5);
      for(let k=0;k<16;k++){
        const angle=rand()*TAU;
        const size=(rand()*.29+.14)*s;
        const flower=p(X+Math.cos(angle)*.76,y+.78*(rand()-.4),Z+.66*Math.sin(angle));
        oval(flower,[size,size*.86,size],pick(peach),6,3);
      }
    }
  }
  cherry(-4.26,-1.17,1.02);
  cherry(.08,-2.82,.77);

  // Around the garden, a winding stone path and rough bands of moss.
  for(let i=0;i<15;i++) {
    const a=.27+i*.125;
    oval([6.17*Math.cos(a),.245,3.78*Math.sin(a)],[.36,.063,.22],'#d2c49c');
  }
  for (const [x,z,r] of [[-5.8,-1.3,1.1],[-5.48,1,.83],[-3.8,2.4,.74],[-2.2,-1.68,.64],
    [5.67,-1,.87],[4.92,1.2,.7],[1.72,-1.03,.82],[-1.85,2.86,.52],[-.98,3.76,.36]]) {
    for(let i=0;i<16;i++){
      const a=rand()*TAU, w=r*(.22+rand()*.28);
      oval([x+r*.62*Math.cos(a),.27+r*.45*rand(),z+r*.5*Math.sin(a)],[w,w*.93,w],pick(leaves),7);
    }
  }
  for(let i=0;i<90;i++) {
    const a=rand()*TAU, r=Math.sqrt(rand());
    oval([-3.87+r*2.24*Math.cos(a),.24,-.58+r*2.24*Math.sin(a)],[.06,.025,.048],pick(peach),5,2);
  }

  // Pegs sandwich the moving tube. The rear post stays visibly behind it.
  for(const z of [.92,1.72]){
    rod([-1.52,.23,z],[-1.52,2.07,z],.097,'#a29446');
    rod([-1.52,1.71,z],[-1.52,1.93,z],.11,wood);
  }
  rod([-1.52,1.84,.77],[-1.52,1.84,1.89],.067,charcoal);
  const {tail,angle}=pose(0);
  // The lowest point on the slanted heel meets the stone at the knock cue.
  oval([tail[0]+.255*Math.sin(angle),.62,tail[2]],[.68,tail[1]-.255*Math.cos(angle)-.62,.61],'#656868',9,6);
  const feed=pose(0).outlet;
  rod([feed[0],.2,-.26],[feed[0],3.54,-.26],.154,'#7c8c42');
  for(let i=0;i<5;i++) rod([feed[0],.57+i*.69,-.26],[feed[0],.63+i*.69,-.26],.172,'#cdbe6d');
  rod([feed[0],3.29,-.45],[feed[0],3.29,feed[2]],.14,'#acb757');
  rod([feed[0],3.29,feed[2]],[feed[0],3.29,feed[2]+.01],.108,'#3b4633');
  for(const z of [-.36,-.17,.77,1.09]) rod([feed[0],3.29,z],[feed[0],3.29,z+.047],.157,wood);
}

function animate({rod,oval,face},t) {
  const {point,outlet} = pose(t);
  const gold = '#ffbd3e', honey = '#d76c1e', ice = '#cbffff';
  rod(point(heel),outlet,.255,gold,.272,16);
  for(let i=0;i<5;i++){
    const r=heel+.21+i*.747;
    rod(point(r),point(r+.07),.282,i===2?wood:honey,.282,16);
    rod(point(r+.07),point(r+.093),.281,'#ffda70',.281,16);
  }
  for(const r of [-.13,-.055,.02,.095]) rod(point(r),point(r+.052),.279,wood,.279,16);
  rod(point(rim),point(rim+.005),.201,'#624730',.201,16);
  const origin=pose(0).outlet;
  const flow = 1-ease(t,2.3,cue.cut)+ease(t,cue.refill,cue.refill+.25);
  if(flow>0) {
    const [x,y,z]=origin;
    rod([x,3.29,z],[x,y,z],.056*flow,'#91e4f2',.046*flow);
    for(let i=0;i<4;i++) {
      const u=(i/4+t*2)%1;
      oval([x+.028,3.28-u*u*(3.28-y),z+.025],[.043*flow,.081*flow,.042*flow],ice,5,3);
    }
  }
  const impact=[1.49,.34,1.32];
  const stream=u=>outlet.map((c,k)=>c+(impact[k]-c)*(k===1?u*u:u));
  const fall=cue.splash-cue.spill;
  const head=clamp((t-cue.spill)/fall), tail=clamp((t-cue.empty)/fall);
  if(head>tail) {
    for(let i=0;i<10;i++) {
      const u=tail+(head-tail)*i/10;
      rod(stream(u),stream(u+(head-tail)/10),.126-u*.043,'#9be9f5');
    }
  }
  const splash=t-cue.splash;
  for(let i=0;i<18;i++) {
    const u=(splash-i*.055)/.46;
    if(u<0 || u>1) continue;
    const angle=i*2.4, r=.062*Math.sin(Math.PI*u);
    oval([impact[0]+.68*u*Math.cos(angle),impact[1]+2.57*u*(1-u),impact[2]+.68*u*Math.sin(angle)],[r,r*1.6,r],ice,5,3);
  }
  for(let i=0;i<4;i++) {
    const u=(splash-i*.32)/2.62;
    if(u<=0 || u>=1) continue;
    const r=.1+1.49*(1-(1-u)**1.5), w=.051*(1-u);
    const ring=(a,d) => [impact[0]+d*Math.cos(a),.344,impact[2]+d*Math.sin(a)];
    for(let j=0;j<40;j++) {
      const a=TAU*j/40,b=TAU*(j+1)/40;
      face([ring(a,r),ring(b,r),ring(b,r+w),ring(a,r+w)],ice);
    }
  }
  for(let i=0;i<27;i++) {
    const p=(t/4+i*.381)%1;
    const x=-5.81+(i*1.29)%3.22+Math.sin(4*p+i)*.51+2.35*p;
    const z=-1.26+(i*1.33)%3.49;
    const r=.083*clamp((1-p)*9);
    oval([x,3.42-3.18*p,z],[r,.025,r*.76],peach[i%6],5,2);
  }
}
global.Garden={build,animate,pose,cue};
if(typeof module!=='undefined' && module.exports) module.exports=global.Garden;
})(typeof window!=='undefined'?window:globalThis);
