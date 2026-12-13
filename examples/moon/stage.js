// The matte is static. All foreground objects, shadows and the travelling cup are in 3D.
function moonCafe(T,W,H){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(W,H,false);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,W/H,.1,65);
  const {group,box,actor}=Puppets.kit(T);
  scene.add(new T.HemisphereLight('#fff8f1','#ffd7d9',1.72));
  const key=new T.DirectionalLight('#ffedcd',2.08);
  key.position.set(-5.3,9,6.2);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:28});
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.021;key.shadow.bias=-.00015;scene.add(key);
  const rim=new T.DirectionalLight('#81dfff',2.37);
  rim.position.set(3.2,5,-4);scene.add(rim);

  scene.background=new T.Color('#142552');
  const matte=document.createElement('canvas');
  matte.width=2400;matte.height=1200;
  const g=matte.getContext('2d');
  const sky=g.createLinearGradient(0,20,0,945);
  ['#090e31','#122052','#246390','#ffc2a3'].forEach((c,i)=>sky.addColorStop([0,.44,.77,1][i],c));
  g.fillStyle=sky;g.fillRect(0,0,2400,1200);
  let seed=176;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<630;i++){
    const x=random()*2400,y=random()*900,r=1+3*random();
    g.fillStyle=['#ffffff','#95cbff','#ffdbb0'][i%3];
    g.globalAlpha=.35+random()*.65;
    g.fillRect(x,y,r,r);
    if(i%18===0){g.fillRect(x-r*2,y,5*r,r);g.fillRect(x,y-r*2, r,5*r)}
  }
  g.globalAlpha=1;
  g.translate(1200,447);g.rotate(-.27);
  const glow=g.createRadialGradient(0,0,137,0,0,228);
  glow.addColorStop(0,'#ffb18d53');glow.addColorStop(1,'#ff957d00');
  g.fillStyle=glow;g.fillRect(-240,-240,480,480);
  function rings(a,b){
    for(const [x,w,c] of [[255,4,'#ffcf88'],[234,20,'#ffe9b2'],[215,9,'#eb867d'],[202,4,'#ffc586']]){
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(0,0,x,x*.23,0,a,b);g.stroke();
    }
  }
  rings(Math.PI,2*Math.PI);
  g.save();g.beginPath();g.arc(0,0,137,0,7);g.clip();
  g.fillStyle='#ffae6e';g.fillRect(-155,-155,310,310);
  for(const [y,h,c] of [[-140,53,'#ffdd8f'],[-77,18,'#ffca85'],[-50,6,'#ffe8b1'],[-32,34,'#f7835e'],[28,16,'#ffe5a0'],[63,60,'#fb825a']]){
    g.fillStyle=c;g.fillRect(-155,y,310,h);
  }
  const shade=g.createRadialGradient(-78,-83,46,-46,-44,178);
  shade.addColorStop(0,'#fff78922');shade.addColorStop(.58,'#dc464500');shade.addColorStop(1,'#8e386cbe');
  g.fillStyle=shade;g.fillRect(-140,-140,280,280);g.restore();rings(0,Math.PI);
  const texture=new T.CanvasTexture(matte);texture.colorSpace=T.SRGBColorSpace;
  const skyPanel=new T.Mesh(new T.PlaneGeometry(42,21),new T.MeshBasicMaterial({map:texture}));
  skyPanel.position.set(0,3,-16);scene.add(skyPanel);
  const cream='#ffe5bc', teal='#137675', red='#e34428', gold='#ffa827',dark='#21384d';
  for(let row=0;row<2;row++)for(let i=-13;i<=13;i++){
    const h=1.35+random()*1.5+Math.abs(i)*.12;
    const rock=group(scene,i*1.03,-1.7,-10+row*3);
    rock.rotation.z=(random()-.5)*.51;
    box(rock,row?'#556384':'#91b1c9',0,h*.5,0,1.35,h,1.34);
    box(rock,row?'#9badbd':'#c3d6e4',0,h,0,1.36,.18,1.35);
  }
  box(scene,teal,0,.14,-3.9,22,.86,.54);
  box(scene,cream,0,.65,-3.88,22,.16,.71);
  for(const s of [-1,1]){
    for(const [x,w,c] of [[7.7,2.4,teal],[6.58,.22,cream],[6.38,.13,gold],[9,1,cream]]){
      box(scene,c,s*x,3.8,-3.9,w,8.5,w<1?.73:w===1?.69:.65);
    }
    const lamp=group(scene,s*5.99,4.77,-.95);
    box(lamp,dark,0,1.68,0,.085,3.2,.085);
    box(lamp,gold,0,.34,0,.31,.52,.33);
    box(lamp,red,0,0,0,1.18,.5,1.2);
    box(lamp,gold,0,-.235,0,1.43,.16,1.39);
    box(lamp,'#ffffc6',0,-.37,0,.94,.13,.91,true);
    const light=new T.PointLight('#ffb95b',3,5);
    light.position.set(s*5.99,4.18,-.95);scene.add(light);
  }
  box(scene,teal,0,-.6,.64,22,1.15,5.1);
  box(scene,'#eeaa70',0,-.09,.64,22,.18,5.17);
  box(scene,gold,0,-.23,3.205,22,.075,.05);
  for(let i=-12;i<=12;i++)box(scene,cream,i*.65,-.43,3.201,.32,.32,.05);
  // Diner details at the edges, clear silhouettes in the centre.
  for(const s of [-1,1]){
    const tray=group(scene,s*4.85,0,1.28);
    tray.rotation.y=-s*.32;
    box(tray,cream,0,.065,0,1.46,.13,.97);
    if(s<0){
      for(let j=0;j<3;j++){
        const jar=group(tray,.39*j-.39,.12,0);
        const h=[.72,.92,.57][j];
        box(jar,[teal,red,gold][j],0,h*.5,0,.34,h,.41);
        box(jar,cream,0,h,0,.36,.15,.43);
        box(jar,cream,0,h*.56,.221,.19,.18,.024);
      }
    }else{
      for(let j=0;j<3;j++){
        const cake=group(tray,0,.22+j*.21,0);cake.rotation.y=Math.sin(j)*.34;
        box(cake,'#bd6637',0,0,0,1.01,.22,.69);
        box(cake,j===2?'#ff8b89':'#ffce87',0,.1,0,1.03,.071,.71);
      }
      box(tray,red,.12,.87,0,.21,.23,.21);
      box(tray,teal,.19,1,0,.21,.074,.11).rotation.z=.62;
    }
  }
  const saucer=group(scene,0,0,1.49);
  box(saucer,teal,0,.065,0,1.64,.12,1.23);
  box(saucer,cream,0,.139,0,1.71,.09,1.29);
  const cup=group(scene);
  box(cup,red,0,.02,0,.9,.93,.9);
  box(cup,cream,0,-.47,0,.824,.12,.824);
  box(cup,cream,0,.46,0,1.07,.145,1.07);
  box(cup,cream,0,.57,0,.944,.124,.944);
  box(cup,dark,-.24,.636,.24,.21,.02,.094);
  for(const side of [0,1,2,3]){
    const badge=group(cup);badge.rotation.y=side*Math.PI/2;
    box(badge,gold,0,0,.46,.39,.39,.028).rotation.z=.785;
    box(badge,cream,0,0,.485,.68,.069,.026).rotation.z=.33;
  }
  const steam=Array.from({length:3},()=>box(scene,'#fff1c9',0,0,0,.057,.12,.061,true));
  const ease=(v,a,b)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
  const actors={};
  function dress(id,spec){
    if(actors[id])scene.remove(actors[id].root);
    actors[id]=actor(scene,spec,id==='lika'?-2.68:2.68);
  }
  function draw(t,beat,launch,ending){
    const age=t-launch, rise=ease(age,-.12,1.36),away=ease(age,.78,1.74);
    const orbit=Math.max(0,age-1.6)*1.13;
    cup.position.set(.13*Math.sin(t*4)*rise*(1-away)+away*3.04*Math.sin(orbit),
      .713+5.23*rise+away*(1.16*Math.sin(orbit)-.68*Math.cos(orbit)-.79),
      1.49+away*(-14+2.25*Math.cos(orbit)));
    cup.rotation.set(.16*rise, .06+.34*rise+.72*orbit, -.35*rise-.89*orbit);
    cup.scale.setScalar(1-.1*away);
    steam.forEach((m,i)=>{
      const u=(t*.91+i/3)%1;
      m.visible=age<-.09;
      m.position.set(Math.sin(u*6+i)*.14-.13,1.41+u*.58,1.58);
      m.scale.y=.019+.19*Math.sin(u*Math.PI);
    });
    for(const id of ['lika','tiko']){
      const p=beat.actor(id),lag=id==='lika'?.11:0;
      const follow=ease(age-lag,-.42,-.01)*(1-ease(age-lag,1.89,2.54));
      const up=ease(age-lag,.14,1.04);
      const lookBack=Number.isFinite(launch)?ease(t,Math.max(launch+2.6,ending-.06),Math.max(launch+3.1,ending+.44)):0;
      const lerp=(a,b,f)=>a+(b-a)*f;
      p.pitch=lerp(lerp(p.pitch,.29-.74*up,follow),-.29,lookBack);
      p.up=lerp(lerp(p.up??0,up*2-1,follow),.82,lookBack);
      p.raise=(p.raise||0)+follow*.5+lookBack*.21;
      p.yaw+=((id==='lika'?1:-1)*.14)*(follow+lookBack);
      actors[id].root.visible=beat.shot.target==='wide'||beat.shot.target===id;
      actors[id](p);
    }
    const {target}=beat.shot,wide=target==='wide';
    const x=wide?0:target==='lika'?-2.9:2.9;
    const y=wide?2.36:actors[target].config.type==='bot'?2.29:2.69;
    const z=wide?13.84-.26*beat.progress:8.87-.42*beat.progress;
    camera.position.set(x*.47,3.57,z);camera.lookAt(x,y,0);
    renderer.render(scene,camera);
    return renderer.domElement;
  }
  return {draw,dress};
}
