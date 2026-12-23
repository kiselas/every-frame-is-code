// Build the booth once. The actor cues, camera and water all read the same timeline.
function booth(T, W, H) {
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(W,H,false);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,W/H,.1,65);
  const {box,group,actor}=Puppets.kit(T);
  const nika=actor(scene,'host',-2.67),beep=actor(scene,'bot',2.57);
  const wine='#512d48',wall='#88536a',cream='#ffedcc',wood='#c87853',black='#242035',gold='#ffb931';
  scene.background=new T.Color(wall);
  scene.fog=new T.FogExp2('#edb19b',.017);
  const hemi=new T.HemisphereLight('#fff3ef','#ffe1ec',1.72);
  scene.add(hemi);
  const key=new T.DirectionalLight('#fff1dd',2.13);
  key.position.set(-5.3,9,6.2);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:28});
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.021;key.shadow.bias=-.00015;scene.add(key);
  const rim=new T.DirectionalLight('#ffbb93',1.95);
  rim.position.set(3.2,5,-4);scene.add(rim);
  const back=group(scene,0,0,-4);
  box(back,wall,0,3,-.6,28,17,.4);
  for(let i=0;i<42;i++)box(back,i%2?'#773e54':'#693b53',-10+i*.49,2.4,-.23,.412,13,.44);
  box(back,'#542c46',0,.35,.08,24,1.3,.46);
  // Dusk outside the high studio window.
  const windowFrame=group(back,-5.7,3.8,.13);
  box(windowFrame,wine,0,0,0,7.86,6.4,.37);
  box(windowFrame,'#efad79',0,0,.19,7.58,6.15,.16);
  const sunset=['#9279bc','#b685bd','#ce85b0','#e695a9','#f8a298','#ffb18a','#ffca87','#ffdf9a'];
  sunset.forEach((c,i)=>box(windowFrame,c,0,2.51-i*.72,.295,7.3,.73,.02,true));
  for(let i=0;i<13;i++){
    const h=.5+((i*71)%19)*.114;
    box(windowFrame,'#765076',-3.33+i*.55,-2.86+h/2,.35,.55,h,.07,true);
    for(let j=0;j<3;j++)if(h>j*.34+.3)box(windowFrame,'#ffd392',-3.41+i*.55,-2.64+j*.34,.41,.13,.16,.03,true);
  }
  for(const x of [-2.27,.1,2.15])box(windowFrame,'#653950',x,0,.45,.125,5.9,.15);
  box(windowFrame,'#653950',0,.52,.45,7.42,.156,.15);
  const shelf=group(back,5.62,0,.41);
  for(const y of [1,3.62,6.24])box(shelf,wood,0,y,0,6.4,.19,1.36);
  for(let i=0;i<12;i++){
    const h=1.1+(i*83%10)*.103;
    const c=['#366572','#e29358','#e8af78','#2e8582',wine,'#d26052'][i%6];
    box(shelf,c,-2.62+i*.42,1.1+h/2,.08,.395,h,1.02);
    box(shelf,cream,-2.62+i*.42,1.45,.608,.28,.078,.031);
  }
  for(const x of [-1.76,1.21]){
    const radio=group(shelf,x,4.81,0);
    box(radio,black,0,0,0,1.42,2.13,1.09);
    for(const y of [-.35,.57]){
      const size=y<0?.95:.48;
      box(radio,wine,0,y,.594,size,size,.11);
      box(radio,y<0?'#ea9653':cream,0,y,.678,size*.56,size*.56,.09);
      box(radio,black,0,y,.752,size*.29,size*.29,.08);
    }
  }
  for(const s of [-1,1]){
    const plant=group(scene,s*6.23,0,-.7);
    box(plant,'#e17647',0,.51,0,1.12,1.4,1);
    box(plant,'#ffd289',0,1.2,0,1.32,.25,1.16);
    for(let i=-2;i<=2;i++){
      const leaf=group(plant,0,1.31,0);
      leaf.rotation.z=i*.475;
      box(leaf,i%2?'#2a886b':'#6da047',0,1,.15*i,.43,2.5-Math.abs(i)*.45,.5);
    }
  }
  box(scene,wood,0,-.37,.54,20,.73,5.6);
  box(scene,'#804034',0,-.21,3.34,20,.16,.05);
  for(let i=0;i<5;i++)box(scene,'#af5a42',0,.003,2.72-i*.95,20,.011,.021);
  // Inward-facing microphones leave the sight lines and splash clear.
  for(const s of [-1,1]){
    const mic=group(scene,s*4.29,0,1.47);
    box(mic,black,0,.08,0,.896,.155,.73);
    box(mic,black,0,.63,0,.11,1.02,.12);
    const capsule=group(mic,0,1.23,0);capsule.rotation.z=s*.62;
    box(capsule,black,0,0,0,.535,1.08,.54);
    for(let i=0;i<6;i++)box(capsule,'#53455e',0,.061+i*.086,0,.566,.037,.58);
    box(capsule,gold,0,-.11,0,.566,.089,.58);
    box(capsule,'#72ffbd',0,-.308,.29,.118,.082,.022,true);
  }
  const mixer=group(scene,0,.08,2.47);
  mixer.rotation.y=-.09;
  box(mixer,black,0,0,0,3.86,.24,1);
  for(let i=0;i<11;i++){
    const x=-1.63+i*.32;
    box(mixer,'#664c5c',x,.13,0,.08,.018,.8);
    box(mixer,i%3===0?gold:cream,x,.19,.28*Math.sin(i*2),.198,.108,.166);
  }
  // A solid cloud with a five-segment storage meter.
  const cloud=group(scene,0,4.77,-.74);
  const cloudColor='#c7f0ff';
  for(const [x,y,w,h,d] of [[0,0,2.56,.75,.91],[-.65,.3,.76,.61,.8],[.13,.53,.93,.84,.93],[.74,.34,.7,.5,.75]]){
    box(cloud,cloudColor,x,y,0,w,h,d);
  }
  box(cloud,'#29617b',0,0,.47,1.86,.338,.11);
  const meter=Array.from({length:5},(_,i)=>box(cloud,i<4?'#71fff1':'#ff5842',-.68+.34*i,0,.542,.284,.202,.04,true));
  const drop=box(scene,'#59d9ff',0,0,0,.227,.334,.212,true);
  box(drop,'#e5ffff',-.15,.165,.53,.26,.39,.04,true);
  const splash=Array.from({length:7},()=>box(scene,'#96edff',0,0,0,.117,.127,.123,true));
  const puddle=box(scene,'#72d4ed',0,.021,1.1,1,.035,.49);
  const ease=(t,x,y)=>{const u=Math.max(0,Math.min(1,(t-x)/(y-x)));return u*u*(3-2*u)};
  const pulse=(t,x,w)=>Math.exp(-(((t-x)/w)**2));
  function water(t,b,d,land,second){
    const first=t<d.end-.36, hit=first?land:second;
    const u=(t-hit+.57)/.57, v=(t-hit)/.39;
    drop.visible=u>=0&&u<1;
    drop.position.set(0,4.34*(1-u*u)+.1,-.35+1.45*u);
    drop.scale.y=.235+.285*u;
    puddle.visible=t>=land;
    puddle.scale.x=.8*ease(t,land,land+.25)+.38*ease(t,second,second+.21);
    splash.forEach((m,i)=>{
      m.visible=v>=0&&v<1;
      const theta=2*Math.PI*i/splash.length;
      m.position.set(Math.cos(theta)*v*.98,.045+(2.2+i%3)*v*(1-v),1.1+Math.sin(theta)*v*.61);
      m.scale.setScalar(.127*(1-v));
    });
    meter[4].visible=t>=b.end-.32 && (t-b.end+.32)%.66<.45;
    cloud.position.y=4.67+.056*Math.cos(t*2.35)-.137*pulse(u,.01,.189);
  }
  return function draw(t,cast,drops) {
    const [a,b,c,d]=cast.takes;
    const [land,second]=drops;
    const {actor:pose}=cast.at(t), n=pose('nika'), r=pose('beep');
    const hold=(start,end,fade=.21)=>Dialogue.windowAt(t,start,end,fade);
    const sink=hold(land-.21,land+.43,.13),up=hold(land+.23,c.start+.93,.24);
    const lift=hold(b.end-.92,land+.05);
    const ending=hold(d.start,d.end+2,.28);
    const question=hold(c.start-.18,c.end+.1);
    const surprise=pulse(t,land+.13,.158);
    const glance=hold(d.end+.28,d.end+2,.19);
    nika({...n, blink:Puppets.blink(t,[1.09,b.start+.17,land+.04,c.end+.36,d.end+.33]),
      look:.77, up:up+.58*lift-sink-glance,
      yaw:.55+.055*question+.037*Math.sin(t*2.4),
      pitch:.084-.355*up-.174*lift+.23*(sink+glance)+.069*pulse(t,a.start+.56,.15),
      roll:.085*question+.065*hold(a.start,a.end)-.048*ending,
      raise:.39*n.emphasis+.9*up+.5*glance,tilt:.47*question-.36*ending,
      lift:.027*Math.sin(t*3)+.118*surprise,smile:.58-.94*hold(land,c.end+7),
      right:.67*hold(a.start+.1,a.end+.14,.29)+.85*question,
      left:.087*n.emphasis});
    beep({...r, blink:Puppets.blink(t,[a.end-.12,3.22,land+.11,c.end+.13,d.end+.28]),
      look:-.86,up:lift+up-sink-glance,
      yaw:-.575-.14*lift+.205*ending+.047*Math.sin(t*2),
      pitch:-.03-.32*(up+lift)+.257*(sink+glance)+.165*pulse(t,b.start+.136,.115)+.125*ending,
      roll:-.055+.16*ending,smile:.95-1.6*hold(land,d.end+3),
      raise:.5*lift+.86*surprise,tilt:-.89*ending,droop:-1.12*ending,
      lift:.047*Math.sin(t*3.4)+.213*surprise-.105*ending,
      left:.87*hold(b.end-1.03,b.end+.14,.29)+.34*question,right:.118*r.emphasis});
    water(t,b,d,land,second);
    // Hold each speaker in a three-quarter view. The camera resets on the splash.
    let x=0,y=2.33,z=13.22;
    if(t>=b.start-.04&&t<b.end-.16){x=2.735;y=2.369;z=8.27-.37*ease(t,b.start,b.end)}
    else if(t>=c.start+.1&&t<c.end+.115){x=-3.03;y=2.685;z=8.13-.36*ease(t,c.start,c.end)}
    else if(t>=d.start-.056&&t<d.end-.05){x=2.725;y=2.186;z=7.95-.4*ease(t,d.start,d.end)}
    camera.position.set(x*.62,3.585,z);
    camera.lookAt(x,y,0);
    renderer.render(scene,camera);
    return renderer.domElement;
  };
}
