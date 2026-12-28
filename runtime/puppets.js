// Original block puppets. All joint rotations and mouth controls are absolute.
(function(root) {
'use strict';
const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
const ink='#251c32', cream='#fff5d5', aqua='#1a9f99', gold='#ffc049';
const costumes=Object.freeze(['classic','suit','apron','jacket','vest','uniform','coat','cardigan','courier']);
const options=Object.freeze({
  host:Object.freeze({ haircut:Object.freeze(['bob','sweep','quiff','puffs','crop','bun','bald']), costume:costumes,
    accessory:Object.freeze(['none','headphones','star','studs','cap','snapback','ushanka','headscarf','helmet','medcap']),
    face:Object.freeze(['none','glasses','moustache','beard']) }),
  bot:Object.freeze({ haircut:Object.freeze(['none']), costume:costumes,
    accessory:Object.freeze(['none','antenna','beret','visor','beanie']) }),
});
const nika={type:'host', name:'Nika', skin:'#fbad7c', hair:'#422236', outfit:'#ec6126',
  accent:gold, trim:aqua, iris:ink, haircut:'bob', costume:'classic', accessory:'headphones'};
const beep={type:'bot', name:'Beep', skin:cream, hair:'#194957', outfit:cream,
  accent:'#f5a738', trim:aqua, iris:'#8bffea', haircut:'none', costume:'classic', accessory:'antenna'};
const presets={
  nika,
  lika:{...nika, name:'Lika', skin:'#ffb383', hair:'#72273b', outfit:'#fff3df',
    accent:'#ff702b', trim:'#294758', iris:'#252038', haircut:'sweep', costume:'suit', accessory:'star'},
  kai:{...nika, name:'Kai', skin:'#b96443', hair:'#17274b', outfit:'#31559b',
    accent:'#f6c445', trim:'#162540', iris:'#37263a', haircut:'quiff', costume:'jacket', accessory:'studs'},
  sora:{...nika, name:'Sora', skin:'#87462f', hair:'#382345', outfit:'#3a997f',
    accent:'#ffc793', trim:'#5e2e57', iris:'#22172c', haircut:'puffs', costume:'apron', accessory:'none'},
  beep,
  tiko:{...beep, name:'Tiko', skin:'#fff1d4', hair:'#532936', outfit:'#167b71',
    accent:'#ffaf43', trim:'#5a3031', iris:'#80ffda', costume:'apron', accessory:'beret'},
  uno:{...beep, name:'Uno', skin:'#c6ecff', hair:'#182946', outfit:'#42449a',
    accent:'#ff694c', trim:'#293357', iris:'#ffee98', costume:'jacket', accessory:'visor'},
  pico:{...beep, name:'Pico', skin:'#ffba4b', hair:'#2b384f', outfit:'#7dbbb9',
    accent:'#fc5f36', trim:'#24455a', iris:'#baeeff', costume:'suit', accessory:'beanie'},
};
Object.values(presets).forEach(Object.freeze);
Object.freeze(presets);

const klodik=()=>root.Klodik || (typeof require==='function' ? require('./klodik.js') : null);
function profile(spec) {
  if (spec && spec.type==='klodik') return klodik().profile(spec);
  if (typeof spec==='string') {
    if (spec==='host' || spec==='bot') return presets[spec==='host'?'nika':'beep'];
    if (Object.hasOwn(presets,spec)) return presets[spec];
    throw new RangeError('Unknown puppet: '+spec);
  }
  if (!spec || !Object.hasOwn(options,spec.type)) throw new TypeError('Expected host or bot');
  const p={...(spec.type==='host'?nika:beep),...spec};
  for (const [key,allowed] of Object.entries(options[p.type])) {
    if (key==='face' && p.face===undefined) continue;
    if (!allowed.includes(p[key])) throw new RangeError('Invalid '+key+' for '+p.type);
  }
  for (const key of ['skin','hair','outfit','accent','trim','iris']) {
    if (!/^#[a-f0-9]{6}$/i.test(p[key])) throw new TypeError(key+' must be #RRGGBB');
  }
  if (typeof p.name!=='string' || !p.name.trim()) throw new TypeError('Missing character name');
  return Object.freeze(p);
}
function blink(t, times) {
  let amount = 0;
  for (const at of times) {
    const d = t - at;
    amount = Math.max(amount, 1 - Math.abs(d)/(d<0?.06:.115));
  }
  return amount;
}

// An elbow is on the intersection circle of two spheres. Project the pole
// onto that circle. Clamp unreachable goals instead of stretching the forearm.
function solve(shoulder, goal, pole, arm, forearm) {
  const sub = (a,b) => a.map((v,i)=>v-b[i]);
  const unit = a => a.map(v=>v/Math.hypot(...a));
  const axis = sub(goal,shoulder), dist = Math.hypot(...axis);
  if (!(arm>0 && forearm>0 && dist>0)) throw new RangeError('Degenerate arm');
  const n = unit(axis);
  const length = clamp(dist,Math.abs(arm-forearm)+1e-6,arm+forearm-1e-6);
  const along = (arm*arm-forearm*forearm+length*length)/(2*length);
  const reach = Math.sqrt(Math.max(0,arm*arm-along*along));
  function reject(v) {
    const x = n.reduce((a,c,i)=>a+c*v[i],0);
    return v.map((c,i)=>c-x*n[i]);
  }
  let u = reject(pole);
  if (Math.hypot(...u)<1e-7) u = reject(Math.abs(n[0])<.9?[1,0,0]:[0,1,0]);
  const side = unit(u);
  return {elbow:shoulder.map((v,i)=>v+n[i]*along+side[i]*reach),
          wrist:shoulder.map((v,i)=>v+n[i]*length)};
}

function kit(T, finish = null) {                          // finish: { geometry, material(color, unlit) } of finish.js
  const cube = finish ? finish.geometry : new T.BoxGeometry(), materials = new Map();
  function group(parent,x=0,y=0,z=0) {
    const node = new T.Group();
    node.position.set(x,y,z);parent.add(node);return node;
  }
  function box(parent,color,x,y,z,w,h,d,unlit=false) {
    const key = color+'-'+unlit;
    if (!materials.has(key)) materials.set(key,finish ? finish.material(color,unlit) : unlit ? new T.MeshBasicMaterial({color}) : new T.MeshLambertMaterial({color}));
    const m = new T.Mesh(cube,materials.get(key));
    m.position.set(x,y,z);m.scale.set(w,h,d);
    m.castShadow = m.receiveShadow = !unlit;
    parent.add(m);return m;
  }
  const shade=(color,k)=>'#'+new T.Color(color).multiplyScalar(k).getHexString();
  function face(node, p) {
    const bot=p.type==='bot', color=p.iris;
    const eyeParts=[-1,1].map(s=>{
      const eye=group(node,s*.51,.085,.025);
      if(!bot)box(eye,'#fff5de',0,0,0,.4,.43,.042);
      const iris=group(eye);
      iris.name=s<0?'leftIris':'rightIris';
      box(iris,color,0,0,.04,bot?.24:.246,bot?.36:.4,.045,bot);
      if(!bot){
        box(iris,'#804139',0,-.139,.067,.16,.08,.018);
        box(iris,'#fffaf3',-.045,.09,.07,.092,.1,.02,true);
        box(eye,ink,0,.212,.04,.45,.06,.05);
        box(eye,ink,s*.236,.246,.04,.065,.09,.05);
      }
      const brow=box(node,bot?(color===beep.iris?'#69e7dc':color):p.hair,s*.53,.514,.064,.42,.089,.055,bot);
      brow.name=s<0?'leftBrow':'rightBrow';
      const blush=p.skin===nika.skin?'#f67c61':'#'+new T.Color(p.skin).lerp(new T.Color('#cf4648'),.46).getHexString();
      box(node,bot?'#ef9067':blush,s*.793,-.214,.018,.28,.107,.04,bot);
      if (!bot) for(let j=0;j<3;j++)
        box(node,'#bb5842',s*(.65+j*.114),-.186+.042*(j%2),.049,.044,.04,.012);
      const skin=bot?'#17323a':shade(p.skin,.86), lids=[1,-1].map(()=>{const m=box(eye,skin,0,0,.09,.46,.1,.06);m.visible=false;return m;});
      const red=box(node,'#e2433f',s*.76,-.2,.03,.36,.17,.04,bot);red.visible=false;
      const drop=box(node,'#8fd6ff',s*.51,-.2,.08,.11,.2,.05,true);drop.visible=false;drop.name='tear';
      const arc=[-1,1].map(q=>{const m=box(eye,bot?color:ink,q*.105,0,.125,.25,.055,.03,bot);m.visible=false;return m;});
      return {eye,iris,brow,s,lids,red,drop,arc};
    });
    const lip=group(node,0,-.422,.042);
    const mouth=box(lip,bot?color:'#521e30',0,0,.01,1,1,.028,bot);
    mouth.name='mouth';
    const teeth=box(lip,cream,0,0,.03,1,1,.021);
    const tongue=box(lip,'#ff746d',0,0,.032,1,1,.02);
    const gaps=[-1,0,1].map(i=>{const m=box(lip,'#521e30',i*.12,0,.045,.018,.1,.012);m.visible=false;return m;});
    const corners=[-1,1].map(s=>box(lip,color,0,0,.02,.067,.07,.028,bot));
    // the muscles of 57-mimic.md: lids that come from above and from below, one brow, teeth, one corner of the mouth, red cheeks, tears
    function feel({lid=0,under=0,one=0,side=0,press=0,blush=0,glee=0,wink=0,tear=0,clock=0},{open,round,wide,smile,raise,angle,h}) {
      for(const {eye,iris,brow,s,lids,red,drop,arc} of eyeParts){
        const a=Math.min(1,Math.max(0,lid+(s>0?Math.max(0,wink):0))*.86), u=Math.min(1-a,.4*under+.5*Math.max(0,glee)), H=.46;
        eye.scale.y*=1+.22*Math.max(0,-lid);
        lids.forEach((m,i)=>{const q=(i?u:a)*H;m.visible=q>.03;m.scale.y=q;m.position.y=i?-.225+q/2:.235-q/2;});
        const shut=a+u>.8,bend=glee>.5?-.6:angle<-.5?.3:angle>.5?-.18*s:.12;
        arc.forEach((m,i)=>{const q=i?1:-1;m.visible=shut;m.rotation.z=angle>.5&&glee<=.5?.35*s:q*bend;m.position.y=glee>.5?.02:-.07+(angle>.5?q*s*.035:0);});
        if(shut)eye.scale.y=1;
        brow.scale.set(.46,.105,.075);
        brow.position.y=.5+.17*Math.max(0,raise)-.13*Math.max(0,angle)+(s>0?.2:-.08)*one;
        brow.rotation.z=s*.5*Math.max(-1.2,Math.min(1.2,angle))-(s>0?.15*one:0);
        red.visible=blush>.25;red.scale.x=.26+.14*blush;
        drop.visible=tear>.1;
        if(tear>.1){const q=(clock*.8+(s>0?.5:0))%1;drop.position.set(s*.54,-.14-.5*q*q,.09);drop.scale.y=.14+.12*q;}
      }
      const bare=wide>.3&&open<.85&&tear<.1, w=.45*(1+.55*Math.min(1,Math.abs(smile))+.2*wide)*(1-.32*press), H=bare?Math.max(.17,h*.8):h;
      mouth.scale.set(w,H,.03);
      teeth.visible=!bot&&(bare||open>.095&&round<.64);
      teeth.scale.set(w-.07,bare?H-.05:Math.min(.09,h*.46),.026);teeth.position.y=bare?0:H*.5-teeth.scale.y*.5;
      gaps.forEach((m,i)=>{m.visible=!bot&&bare;m.position.x=(i-1)*w*.24;m.scale.y=H-.05;});
      tongue.visible=!bot&&!bare&&open>.36;
      lip.position.x=.2*side;lip.rotation.z=.12*side;
      corners.forEach((v,i)=>{
        const q=i?1:-1,c=smile+q*side*.9;
        v.visible=Math.abs(c)>.12;v.scale.set(.08,.07+.09*Math.min(1,Math.abs(c)),.028);
        v.position.set(q*(w/2+.02),c>0?H/2+.05*c:-H/2-.05*-c,.023);
      });
    }
    return function express({mouth:m={},blink=0,look=0,up=0,raise=0,tilt=0,smile=0,brow:angle=0,...felt}) {
      for(const {eye,iris,brow,s,lids,red,drop,arc} of eyeParts){
        if(!felt.felt&&eye.userData.felt){for(const m of [...lids,...arc,red,drop])m.visible=false;brow.scale.set(.42,.089,.055);gaps.forEach(m=>{m.visible=false;});lip.position.x=0;lip.rotation.z=0;corners.forEach(v=>v.scale.set(.067,.07,.028));}
        eye.userData.felt=felt.felt;
        eye.scale.y=Math.max(.105,1-blink+.17*raise);
        iris.position.x=look*(bot?.112:.065);
        iris.position.y=up*(bot?.08:.04);
        brow.position.y=.514+.128*raise+s*.097*tilt;
        brow.rotation.z=s*(-.22*tilt+.08*smile+.43*angle);
      }
      const {open=0,round=0,wide=0}=m;
      lip.scale.x=1-.46*round+.31*wide;
      const h=.058+open*.34;
      mouth.scale.set(.45,h,.03);
      teeth.visible=!bot && open>.095 && round<.64;
      teeth.scale.set(.38,Math.min(.079,h*.46),.026);
      teeth.position.y=h*.5-teeth.scale.y*.5;
      tongue.visible=!bot && open>.36;
      tongue.scale.set(.27,h*.29,.02);
      tongue.position.y=-h*.31;
      corners.forEach((v,i)=>{
        v.position.set(i?.237:-.237,smile*.051,.023);
        v.visible=open<.12 && Math.abs(smile)>.2;
      });
      if(felt.felt)feel(felt,{open,round,wide,smile,raise,angle,h});
    };
  }
  function arm(actor,s,config) {
    const {type,costume,skin,outfit,trim,accent}=config;
    const bot=type==='bot', original=costume==='classic', suit=costume==='suit';
    const start=[s*(bot?.825:.864),bot?1.12:1.415,0];
    const upper=box(actor,bot?trim:(original && outfit===nika.outfit?'#e45426':outfit),0,0,0,1,1,1);
    const lower=box(actor,!bot && original && outfit===nika.outfit?'#ff782f':outfit,0,0,0,1,1,1);
    const hand=group(actor);
    hand.name=s<0?'leftHand':'rightHand';
    const glove=bot||suit?trim:skin;
    box(hand,glove,0,0,0,.48,.41,.5);
    const thumb=original && glove===(bot?beep.trim:nika.skin)?(bot?'#205160':'#dc8059'):shade(glove,.7);
    box(hand,thumb,-s*.236,.08,.093,.14,.21,.23);
    const joint=box(actor,original?(bot?'#264454':'#d85224'):trim,0,0,0,.45,.45,.45);
    if (!original) {
      box(lower,accent,0,.298,0,1.05,.14,1.05);
      if (suit) box(upper,accent,0,.22,0,1.035,.13,1.035);
    }
    const dir=new T.Vector3(),y=new T.Vector3(0,1,0);
    function link(m,a,b,w) {
      dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
      m.scale.set(w,dir.length()+.085,w);
      m.quaternion.setFromUnitVectors(y,dir.normalize());
    }
    // free 0..1: how much the hand is where `own` says and not where the gesture puts it (figure.js: a whole body has arms that hang and swing)
    return function gesture(p=0,reach=0,inward=0,free=0,own=null) {
      let goal=[s*(.89+.94*p-.75*inward),.303+p*1.35,1.18-.53*p+.68*reach];
      if(free && own) goal=goal.map((v,i)=>v+(own[i]-v)*free);
      const {elbow,wrist}=solve(start,goal,[s*.85,-1,-.28],bot?.83:1,bot?.79:.94);
      link(upper,start,elbow,bot?.345:.55);link(lower,elbow,wrist,bot?.41:.535);
      joint.position.set(...elbow);hand.position.set(...wrist);hand.rotation.z=s*p*.72;
    };
  }

  // Keep the collar below the neck pivot and the bib in front of the torso.
  function torso(body,p) {
    const {outfit,trim,accent,costume}=p;
    const bot=p.type==='bot';
    if (bot) {
      box(body,'#2c5060',0,.52,0,1.22,1.16,.94);
      box(body,outfit,0,.955,0,1.53,.81,1.075);
      box(body,trim===beep.trim?'#1c9d98':trim,0,1.45,0,.88,.4,.78);
    } else {
      box(body,outfit,0,.734,0,1.76,1.94,1.18);
      box(body,p.skin===nika.skin?'#cb613c':shade(p.skin,.55),0,1.75,0,.81,.45,.81);
    }
    if(costume==='classic'){
      if(bot) {
        box(body,'#256369',0,.942,.55,.88,.28,.08);
        for(let j=0;j<4;j++)box(body,j===3?'#ffc751':'#85e8c5',-.29+.19*j,.94,.606,.112,.12,.028,true);
      } else {
        box(body,outfit===nika.outfit?'#ff8b38':accent,0,1.575,0,1.85,.352,1.36);
        box(body,'#174655',0,.438,.62,1.352,.97,.117);
        for(const s of [-1,1]){
          box(body,'#205465',s*.59,1.177,.642,.24,.81,.119);
          box(body,accent,s*.591,.917,.721,.119,.119,.073);
        }
      }
      return;
    }
    const coat=group(body);
    if (bot) coat.scale.set(.86,.78,.915);
    if (costume==='suit') {
      box(coat,trim,0,1.57,0,1.84,.29,1.36);
      box(coat,accent,0,1.46,0,1.87,.11,1.39);
      box(coat,trim,0,.8,.632,1.11,.8,.19);
      box(coat,'#d7e9e9',0,.81,.751,.95,.63,.094);
      box(coat,trim,-.135,.892,.814,.52,.234,.05);
      for (let i=0;i<3;i++) box(coat,i===2?accent:'#8bf8eb',-.29+.15*i,.89,.848,.092,.121,.023,true);
      box(coat,accent,.282,.891,.827,.18,.18,.08);
      box(coat,trim,-.077,.599,.815,.634,.064,.045);
      for (const s of [-1,1]) {
        box(coat,'#d7e9e9',s*.746,1.018,0,.23,.69,1.239);
        box(coat,accent,s*.754,1.189,.651,.204,.139,.05);
      }
    } else if (costume==='apron') {
      box(coat,trim,0,.593,.614,1.464,1.23,.114);
      box(coat,shade(trim,.62),0,.237,.682,1.09,.44,.053);
      box(coat,accent,0,.472,.712,1.12,.052,.04);
      for (const s of [-1,1]) {
        box(coat,trim,s*.551,1.399,.624,.214,.634,.113).rotation.z=-s*.18;
        box(coat,accent,s*.503,1.159,.703,.129,.125,.061);
      }
      // Coffee cup, handle and saucer stitched into the apron.
      box(coat,cream,-.036,.853,.693,.476,.296,.045);
      box(coat,cream,.248,.875,.694,.165,.146,.043);
      box(coat,trim,.246,.883,.72,.083,.061,.017);
      box(coat,accent,0,.631,.692,.674,.066,.048);
    } else if (costume==='vest') {
      // A work vest over the clothes: two bright bands around, two over the shoulders.
      box(coat,accent,0,.76,0,1.87,1.72,1.29);
      box(coat,outfit,0,1.34,.62,.52,.66,.1);
      for (const y of [.36,.8]) box(coat,'#e6eef0',0,y,0,1.9,.15,1.32);
      for (const s of [-1,1]) {
        box(coat,'#e6eef0',s*.6,1.02,0,.17,1.24,1.32);
        box(coat,shade(accent,.72),s*.32,1.34,.66,.12,.68,.06).rotation.z=-s*.2;
      }
      box(coat,trim,0,.52,.675,.05,1.06,.02);
      box(coat,trim,0,1.66,0,1.5,.2,1.24);
    } else if (costume==='uniform') {
      for (const s of [-1,1]) {
        box(coat,cream,s*.27,1.58,.62,.5,.26,.12).rotation.z=s*.34;
        box(coat,trim,s*.72,1.69,0,.4,.1,1.1);
        box(coat,accent,s*.72,1.75,.32,.3,.04,.12);
        box(coat,shade(outfit,.8),s*.52,1.02,.6,.44,.4,.06);
        box(coat,trim,s*.52,1.2,.64,.46,.09,.05);
      }
      box(coat,trim,0,1.02,.64,.24,1.02,.07);
      box(coat,trim,0,1.52,.67,.3,.2,.1);
      box(coat,accent,0,.98,.685,.26,.1,.03);
      box(coat,'#ffffff',.52,1.34,.63,.44,.16,.05);
      box(coat,accent,-.52,1.38,.63,.24,.24,.05);
      box(coat,shade(trim,.7),0,-.02,0,1.82,.26,1.24);
    } else if (costume==='coat') {
      // A white coat, a shirt of the accent colour under it, a stethoscope around the neck.
      box(coat,accent,0,1.32,.6,.62,.74,.06);
      for (const s of [-1,1]) {
        box(coat,shade(outfit,.9),s*.4,1.3,.64,.3,.82,.08).rotation.z=-s*.3;
        box(coat,trim,s*.44,1.34,.71,.09,.8,.07).rotation.z=-s*.16;
        box(coat,shade(outfit,.86),s*.55,.36,.61,.5,.46,.06);
      }
      box(coat,trim,0,1.72,0,1.02,.12,1.1);
      box(coat,trim,.24,.93,.72,.44,.08,.07);
      box(coat,'#c3ccd2',.02,.84,.74,.24,.24,.09);
      box(coat,shade(outfit,.7),0,.42,.62,.04,1,.05);
      box(coat,accent,-.62,.66,.65,.08,.26,.04);
      box(coat,'#d9574a',-.48,.66,.65,.08,.22,.04);
    } else if (costume==='cardigan') {
      box(coat,trim,0,1.1,.58,.5,1,.08);
      for (const s of [-1,1]) {
        box(coat,cream,s*.3,1.6,.6,.52,.24,.14).rotation.z=s*.2;
        box(coat,shade(outfit,.78),s*.31,.78,.63,.13,1.72,.09);
        box(coat,shade(outfit,.84),s*.62,.4,.61,.42,.42,.06);
        box(coat,accent,s*.62,.58,.65,.44,.07,.04);
      }
      for (let i=0;i<4;i++) box(coat,accent,.31,1.34-.36*i,.69,.12,.12,.05);
      box(coat,'#ffffff',-.56,1.26,.62,.42,.22,.05);
      box(coat,accent,-.56,1.26,.65,.28,.06,.03);
    } else if (costume==='courier') {
      // The box on the back is wider than the shoulders: it is the silhouette.
      box(coat,outfit,0,1.05,-1.34,2.9,2.7,1.5);
      box(coat,shade(outfit,.8),0,2.42,-1.34,2.96,.12,1.56);
      box(coat,accent,0,1.05,-.57,2.92,.24,.06);
      for (const s of [-1,1]) {
        box(coat,accent,s*.5,1.02,.61,.26,1.4,.07);
        box(coat,'#e6eef0',s*.5,.72,.65,.27,.14,.04);
        box(coat,accent,s*1.47,1.05,-1.34,.04,.24,1.5);
      }
      box(coat,trim,0,1.58,0,1.5,.32,1.3);
      box(coat,trim,0,.7,.61,.07,1.5,.05);
      box(coat,cream,0,1.02,.63,.56,.12,.05);
    } else {
      box(coat,trim,0,.785,.593,.56,1.51,.101);
      box(coat,trim,0,1.521,-.37,1.666,.48,.786);
      for (const s of [-1,1]) {
        box(coat,accent,s*.365,1.326,.663,.26,.705,.101).rotation.z=-s*.527;
        box(coat,trim,s*.571,.685,.615,.374,.491,.095);
        box(coat,accent,s*.571,.819,.67,.387,.093,.041);
      }
      box(coat,cream,0,.73,.664,.065,1.21,.04);
      box(coat,accent,0,1.012,.707,.162,.204,.078);
    }
  }

  function human(head,p) {
    const {skin,hair,haircut,accessory,accent,trim,outfit}=p;
    const light=hair===nika.hair?'#57293b':shade(hair,1.65);
    const shadow=shade(hair,.63);
    box(head,skin,0,0,0,2.39,2.055,1.94);
    if (haircut==='bob') {
      box(head,hair,0,.04,-.628,2.79,2.53,1.49);
      box(head,hair,0,1.057,.04,2.72,.616,2.25);
      for(let i=0;i<8;i++){
        const h=[.812,.66,.54,.42,.335,.375,.595,.689][i];
        box(head,i%3===0?light:hair,(i-3.5)*.331,1.319-h/2,1.02,.332,h,.344);
      }
      for(const s of [-1,1]) box(head,hair,s*1.164,.13,.61,.296,1.84,.76);
    } else if (haircut==='sweep') {
      // Side part, stepped fringe and a high tied roll behind the left temple.
      box(head,shadow,0,.107,-.739,2.647,2.14,1.03);
      box(head,hair,0,1.08,-.021,2.71,.55,2.19);
      box(head,hair,-.288,1.25,.573,1.925,.44,1.05);
      box(head,light,-.343,1.27,1.081,1.51,.194,.16);
      for(const [i,h] of [.788,.592,.47,.353,.239,.151,.315,.565].entries())
        box(head,i===1||i===4?light:hair,(i-3.5)*.327,1.314-h/2,1.03,.329,h,.317);
      for(const s of [-1,1]){
        box(head,hair,s*1.216,.358,.29,.269,1.507,1.41);
        box(head,shadow,s*1.116,.065,.923,.235,s<0?1.57:1.046,.322);
        box(head,accent,s*1.245,-.489,.687,.176,.26,.167);
      }
      box(head,accent,-.918,1.152,-.916,.688,.591,.611);
      const bun=group(head,-1.166,1.306,-.986);
      bun.rotation.z=.24;
      box(bun,hair,0,0,0,.827,.876,.99);
      box(bun,light,0,.416,.012,.617,.232,.763);
      box(bun,shadow,-.353,-.092,0,.228,.558,.944);
    } else if (haircut==='quiff') {
      box(head,hair,0,.265,-.684,2.535,1.664,.789);
      box(head,hair,0,.997,0,2.551,.443,2.044);
      for (const s of [-1,1]) box(head,shadow,s*1.202,.636,.105,.17,.736,1.632);
      for (let i=0;i<5;i++){
        const h=[.416,.63,.78,.748,.485][i];
        box(head,i%2?light:hair,(i-2)*.478,.79+h/2,.699,.48,h,1.022);
      }
      box(head,light,.816,.872,1.087,.363,.261,.242);
    } else if (haircut==='crop') {
      box(head,hair,0,.22,-.72,2.53,1.7,.7);
      box(head,hair,0,1.03,-.05,2.5,.4,2.03);
      box(head,light,-.2,1.2,.1,1.7,.16,1.5);
      for(const s of [-1,1]) box(head,shadow,s*1.2,.46,.12,.13,.92,1.2);
      for(let i=0;i<6;i++) box(head,i%2?light:hair,(i-2.5)*.39,.96+.05*(i%3),1,.4,.3,.18);
    } else if (haircut==='bun') {
      box(head,hair,0,.25,-.68,2.62,1.92,.9);
      box(head,hair,0,1.03,-.02,2.58,.42,2.14);
      for(const s of [-1,1]){
        box(head,hair,s*1.22,.36,.2,.17,1.14,1.38);
        box(head,s<0?light:hair,s*.62,.94,1,1.26,.34,.2).rotation.z=-s*.16;
      }
      const knot=group(head,0,1.48,-.34);
      box(knot,hair,0,0,0,1.02,.68,.98);
      box(knot,light,0,.28,0,.74,.18,.7);
      box(knot,accent,0,-.24,0,1.08,.13,1.04);
    } else if (haircut==='bald') {
      box(head,hair,0,.05,-.92,2.46,1.1,.24);
      for(const s of [-1,1]){
        box(head,hair,s*1.22,.12,-.3,.17,.86,1.2);
        box(head,skin,s*1.25,-.12,.36,.2,.5,.42);
      }
      box(head,shade(skin,1.12),-.34,1.03,.3,.9,.05,.7);
      box(head,hair,.1,1.1,-.1,.08,.2,.08).rotation.z=.5;
      box(head,hair,-.12,1.08,-.2,.08,.18,.08).rotation.z=-.4;
    } else {
      box(head,hair,0,.422,-.683,2.658,1.851,1.222);
      box(head,hair,0,.997,.14,2.593,.497,1.86);
      for(const s of [-1,1]){
        box(head,hair,s*1.185,.626,.556,.393,1.137,.914);
        box(head,accent,s*1.129,1.083,-.213,.511,.547,.81);
        const puff=group(head,s*1.397,1.125,-.427);
        puff.rotation.z=s*.313;
        box(puff,shadow,0,0,0,.86,1.041,.977);
        box(puff,hair,0,.125,0,1.119,.61,1.172);
        box(puff,light,s*.093,.472,0,.606,.416,.788);
      }
      for (let i=0;i<5;i++)
        box(head,i%2?light:hair,(i-2)*.466,1.026,1.01,.471,i%2?.691:.564,.327);
    }
    if (accessory==='headphones') {
      for(const s of [-1,1]){
        box(head,'#173440',s*1.386,.364,-.095,.187,1.877,.6);
        box(head,trim,s*1.45,0,.032,.476,1.117,1.035);
        box(head,'#79d9be',s*1.665,0,.032,.16,.895,.795);
        box(head,accent,s*1.748,0,.032,.075,.504,.465);
      }
      box(head,'#164d56',0,1.414,-.115,2.933,.23,.62);
      box(head,trim,0,1.536,-.115,2.93,.107,.608);
      box(head,accent,-.887,.755,1.216,.45,.104,.11);
    } else if (accessory==='star') {
      const clip=group(head,-.937,.897,1.222);
      box(clip,accent,0,0,0,.507,.143,.113);
      box(clip,accent,0,0,0,.135,.524,.116);
      box(clip,gold,0,0,.036,.311,.316,.104);
      box(clip,cream,0,0,.1,.152,.152,.066,true);
    } else if (accessory==='studs') {
      for (const s of [-1,1]) {
        box(head,skin,s*1.231,-.158,.213,.233,.615,.525);
        box(head,accent,s*1.305,-.416,.396,.211,.207,.22);
      }
    } else if (accessory==='cap') {
      box(head,shade(trim,.72),0,1.13,0,2.78,.36,2.36);
      box(head,trim,0,1.46,-.04,3.06,.42,2.62);
      box(head,shade(trim,1.25),0,1.7,-.1,2.7,.12,2.2);
      box(head,'#20222a',0,1.02,1.4,2.26,.12,.66);
      box(head,accent,0,1.2,1.2,2.5,.07,.05);
      box(head,accent,0,1.42,1.3,.44,.4,.08);
    } else if (accessory==='snapback') {
      box(head,outfit,0,1.2,-.05,2.72,.6,2.28);
      box(head,outfit,0,1.54,-.1,2.3,.24,1.9);
      box(head,trim,0,1.28,1.1,1.1,.46,.06);
      box(head,accent,0,1.28,1.14,.5,.24,.04);
      box(head,accent,0,.98,1.5,2.1,.12,.9);
      box(head,accent,0,1.7,-.1,.26,.1,.26);
    } else if (accessory==='ushanka') {
      // One ear is tied up, the other one does what it wants.
      const fur=trim, tuft=shade(trim,1.3);
      box(head,outfit,0,1.5,-.06,2.5,.56,2.1);
      box(head,fur,0,1.12,-.04,2.92,.5,2.44);
      box(head,tuft,0,1.36,1.18,2.3,.74,.3);
      box(head,accent,0,1.4,1.35,.3,.3,.05);
      const up=group(head,-1.5,1.2,-.1), down=group(head,1.42,1.02,-.1);
      up.rotation.z=.95;down.rotation.z=.42;
      box(up,fur,-.02,.42,0,.3,1.06,1.2);box(up,tuft,.14,.42,0,.08,.9,1.02);
      box(down,fur,.04,-.5,0,.3,1.16,1.2);box(down,tuft,.2,-.5,0,.06,.96,1);
      box(down,cream,.04,-1.26,.1,.06,.5,.06);
    } else if (accessory==='headscarf') {
      const cloth=accent, fold=shade(accent,.76);
      box(head,cloth,0,.12,-.76,2.86,2.36,1.1);
      box(head,cloth,0,1.16,-.06,2.82,.5,2.3);
      box(head,fold,0,1.1,1.06,2.8,.3,.16);
      for (const s of [-1,1]) {
        box(head,cloth,s*1.34,-.1,.16,.22,2.3,1.6);
        box(head,fold,s*1.3,-.1,.94,.26,2.2,.14);
        box(head,cloth,s*.32,-1.3,1.06,.5,.34,.16).rotation.z=s*.5;
      }
      box(head,fold,0,-1.12,1.02,.42,.34,.3);
      for (let i=0;i<5;i++) box(head,cream,-1+i*.5,1.3+.06*(i%2),1.1,.15,.15,.03);
      for (const s of [-1,1]) for (let i=0;i<3;i++) box(head,cream,s*1.46,.6-i*.62,.1+.3*(i%2),.03,.16,.16);
    } else if (accessory==='helmet') {
      box(head,accent,0,1.26,0,2.86,.56,2.46);
      box(head,accent,0,1.6,0,2.24,.3,1.9);
      box(head,shade(accent,.8),0,1.66,0,.42,.32,2.2);
      box(head,shade(accent,.88),0,.98,.16,3.12,.13,2.86);
      box(head,trim,0,1.34,1.3,.56,.44,.2);
      box(head,'#fff6cf',0,1.34,1.42,.36,.28,.04,true);
    } else if (accessory==='medcap') {
      box(head,'#f7f9f8',0,1.28,-.02,2.7,.6,2.26);
      box(head,'#dfe6e3',0,1.04,-.02,2.76,.16,2.32);
      box(head,accent,0,1.34,1.13,.42,.13,.04);
      box(head,accent,0,1.34,1.13,.13,.42,.04);
    }
    if (p.face==='glasses') {
      for (const s of [-1,1]) {
        for (const k of [-1,1]) {
          box(head,'#2b2a33',s*.51,.09+k*.3,1.17,.68,.07,.06);
          box(head,'#2b2a33',s*.51+k*.32,.09,1.17,.07,.6,.06);
        }
        box(head,'#2b2a33',s*1.04,.2,1.1,.44,.07,.08);
        box(head,'#2b2a33',s*1.22,.2,.62,.06,.08,1);
      }
      box(head,'#2b2a33',0,.14,1.17,.36,.07,.06);
    } else if (p.face==='moustache') {
      for (const s of [-1,1]) {
        box(head,hair,s*.24,-.27,1.09,.5,.17,.16).rotation.z=-s*.14;
        box(head,shadow,s*.5,-.35,1.08,.18,.2,.13).rotation.z=-s*.3;
      }
    } else if (p.face==='beard') {
      box(head,hair,0,-.88,.8,2.3,.46,.62);
      box(head,light,0,-.72,1.06,1.3,.18,.1);
      for (const s of [-1,1]) {
        box(head,hair,s*1.1,-.52,.7,.28,.8,.74);
        box(head,hair,s*.24,-.27,1.06,.5,.11,.1);
        box(head,hair,s*.5,-.42,1.04,.13,.36,.09);
      }
    }
    box(head,skin===nika.skin?'#de885f':shade(skin,.704),0,-.096,1.007,.172,.12,.148);
  }

  function robot(head,p) {
    const {trim,hair,skin,accent,accessory}=p;
    box(head,skin,0,0,0,2.77,1.965,1.75);
    box(head,trim===beep.trim?'#168381':trim,0,0,-.61,2.84,2,.56);
    box(head,trim===beep.trim?'#389e98':trim,0,0,.898,2.54,1.77,.16);
    box(head,'#102937',0,0,.983,2.36,1.598,.132,true);
    for(const s of [-1,1]){
      box(head,hair,s*1.43,0,.01,.28,1.07,1);
      box(head,accent,s*1.58,0,.01,.14,.71,.67);
    }
    if (accessory==='antenna') {
      const aerial=group(head,.71,1,-.32);
      box(aerial,ink,0,.37,0,.088,.8,.084);
      box(aerial,'#ff5035',0,.81,0,.315,.315,.315);
      box(aerial,'#ffe997',-.057,.866,.167,.112,.113,.02,true);
      return droop=>{ aerial.rotation.z=.24+droop; };
    }
    if (accessory==='beret') {
      // The crown and coffee bean pin tilt together above a fixed band.
      box(head,hair,0,1.047,-.044,2.174,.268,1.596);
      box(head,accent,0,1.049,.77,2.171,.087,.073);
      const cap=group(head,.088,1.134,-.128);
      box(cap,p.outfit,.091,.149,-.04,2.526,.376,1.896);
      box(cap,p.outfit,.235,.391,-.052,2.112,.245,1.577);
      box(cap,shade(p.outfit,1.35),.215,.512,-.048,1.448,.153,1.296);
      box(cap,hair,.222,.656,0,.297,.183,.326);
      box(cap,accent,.695,.242,.934,.446,.238,.093);
      box(cap,accent,.695,.242,.939,.323,.337,.093);
      box(cap,hair,.702,.241,.996,.081,.271,.063).rotation.z=-.42;
      return droop=>{ cap.rotation.z=-.127+.082*clamp(droop,-1,1); };
    }
    if(accessory==='visor') {
      box(head,hair,0,1.049,0,2.603,.196,1.559);
      box(head,p.outfit,0,1.208,-.117,2.268,.252,1.323);
      box(head,accent,0,1.062,1.008,2.678,.123,.952);
      box(head,cream,-.69,1.272,.577,.676,.1,.061);
    } else if(accessory==='beanie') {
      box(head,p.outfit,0,1.217,-.128,2.21,.419,1.384);
      box(head,trim,0,1.078,-.087,2.566,.235,1.658);
      box(head,p.outfit,0,1.442,-.128,1.888,.237,1.229);
      for(let i=-4;i<=4;i++) box(head,accent,i*.248,1.077,.779,.124,.195,.089);
      box(head,accent,0,1.717,-.128,.425,.413,.427);
    }
  }

  function actor(parent, spec, x=0) {
    if (spec && spec.type==='klodik') return klodik().actor({group,box},T,parent,spec,x);
    const p=profile(spec), bot=p.type==='bot', root=group(parent,x,0,0);
    root.name=p.name;
    const body=group(root);
    const pivot=group(body,0,bot?1.43:1.73,0);
    const head=group(pivot,0,bot?.95:1.12,0);
    const arms=[arm(body,-1,p),arm(body,1,p)];
    torso(body,p);
    const headwear=bot?robot(head,p):human(head,p);
    const animateFace=face(group(head,0,0,bot?1.06:.978),p);
    function pose(state={}) {
      const lean=state.lean||0;
      body.position.set(.31*lean,.085*(state.breath||0),0);
      body.rotation.z=-.065*lean;
      pivot.rotation.set(state.pitch||0,state.yaw||0,state.roll||0,'YXZ');
      pivot.position.y=(bot?1.43:1.73)+(state.lift||0);
      if(headwear)headwear(state.droop||0);
      animateFace(state);
      arms[0](state.left,state.leftReach,state.leftIn,state.leftFree,state.leftGoal);
      arms[1](state.right,state.rightReach,state.rightIn,state.rightFree,state.rightGoal);
    }
    pose();
    return Object.assign(pose,{root,head,config:p});
  }
  return {group,box,actor};
}
const api={kit,solve,blink,profile,presets,options};
if(typeof module!=='undefined' && module.exports)module.exports=api;
else root.Puppets=api;
})(globalThis);
