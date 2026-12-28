(function(){
'use strict';
const $=id=>document.getElementById(id);
const render=new URLSearchParams(location.search).has('render');
const template=render?null:document.documentElement.cloneNode(true);
const stage=moonCafe(THREE,1280,720),g=$('screen').getContext('2d',{alpha:false});
const ids=['lika','tiko'],rate=24000;
const names={lika:'Лика',tiko:'Тико',sora:'Сора',kai:'Кай',nika:'Ника',uno:'Уно',pico:'Пико',beep:'Бип'};
const make=id=>({...Puppets.presets[id],name:names[id],preset:id,intensity:1});
let bank=VoiceBank, plan, launch, sound;
const profiles=bank.profiles||{lika:make('lika'),tiko:make('tiko')};
for(const id of ids)stage.dress(id,profiles[id]);
const captions=()=>!new URLSearchParams(location.search).has('clean')&&(bank.captions??true);
function schedule(){
  plan=Director.plan(bank,ids,profiles);
  launch=bank.takes.find(t=>t.action==='launch')?.end??Infinity;
  window.__shots=plan.shots;
  window.__meta={W:1280,H:720,FPS:bank.fps,DURATION:bank.duration};
}
// Keep the master clean for editing. Add the cue only to the monitoring/export copy.
function mix(){
  if(!Number.isFinite(launch))return bank.audio;
  const bytes=Uint8Array.from(atob(bank.audio),c=>c.charCodeAt(0));
  const pcm=new Int16Array(bytes.buffer,44);
  const a=Math.round(launch*rate);
  for(let i=0;i<rate*1.35&&a+i<pcm.length;i++){
    const t=i/rate, wave=f=>Math.sin(2*Math.PI*f*t);
    const bell=Math.exp(-6*t)*(wave(1174.66)+.36*wave(1760));
    const glide=Math.sin(Math.PI*t/1.35)**2*wave(315+t*328);
    const fx=(3100*bell+1080*glide)*Math.min(1,t*280);
    pcm[a+i]=Math.min(32767,Math.max(-32768,pcm[a+i]+fx));
  }
  let str='';
  for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(str);
}
function draw(t,focus){
  const beat=plan.at(t);
  if(focus){beat.shot={target:focus};beat.progress=.25}
  g.drawImage(stage.draw(t,beat,launch,bank.takes.at(-1).end),0,0);
  const line=beat.caption;
  if(captions()&&line&&!focus){
    g.font='bold 30px Arial';
    const name=profiles[line.who].name,n=g.measureText(name).width;
    const w=Math.min(1180,n+g.measureText(line.text).width+86),x=(1280-w)/2;
    g.fillStyle='rgba(12,21,43,.94)';g.beginPath();g.roundRect(x,618,w,68,17);g.fill();
    g.fillStyle=line.who==='lika'?'#ffbf74':'#82f8db';g.fillText(name,x+24,662);
    g.fillStyle='#7792ae';g.fillRect(x+n+43,636,2,32);
    g.fillStyle='#fff9ea';g.fillText(line.text,x+n+62,662,w-n-86);
  }
  if(!render){
    $('time').value=t;
    $('clock').value=t.toFixed(1)+' / '+bank.duration.toFixed(1)+' с';
  }
}
schedule();sound=mix();
window.__draw=t=>draw(t);
window.__renderAudio=async()=>sound;
if(render)document.body.classList.add('render');
else edit();
draw(0);window.__ready=true;

function edit(){
  const panel=document.querySelector('aside'),audio=new Audio();
  document.querySelector('nav').hidden=false;
  const portable=!template.querySelector('script[src]');
  const fields=['skin','hair','outfit','accent','trim','iris'];
  const labels={skin:'Основа',hair:'Волосы',outfit:'Одежда',accent:'Акцент',trim:'Отделка',iris:'Глаза',
    classic:'Классика',suit:'Скафандр',apron:'Фартук',jacket:'Куртка',none:'Нет',headphones:'Наушники',
    star:'Звезда',studs:'Серьги',antenna:'Антенна',beret:'Берет',visor:'Козырёк',beanie:'Шапка',
    bob:'Каре',sweep:'Чёлка',quiff:'Хохолок',puffs:'Пучки',crop:'Короткая',bun:'Гулька',bald:'Лысина',vest:'Жилет',uniform:'Форма',coat:'Халат',cardigan:'Кардиган',courier:'Курьер',
    cap:'Фуражка',snapback:'Кепка',ushanka:'Ушанка',headscarf:'Платок',helmet:'Каска',medcap:'Медицинская шапочка',glasses:'Очки',moustache:'Усы',beard:'Борода',auto:'Авто',speaker:'Говорящий',listener:'Слушатель',wide:'Общий'};
  const gestures='Слушает|Спрашивает|Объясняет|Согласие|Отказ|Просит|Предлагает|Заказывает|Шепчет|Перебивает|Успокаивает|Настаивает|Любопытство|Думает|Сомнение|Недоумение|Догадка|Удивление|Изумление|Восхищение|Взгляд вверх|Ищет|Рассматривает|Подозрение|Радость|Смех|Гордость|Благодарность|Смущение|Облегчение|Волнение|Ликование|Игривость|Ухмылка|Скука|Тревога|Отпрянул|Паника|Ловит|Неловкость|Извинение|Грусть|Гнев|Пожимает плечами'.split('|');
  Acting.names.forEach((name,i)=>labels[name]=gestures[i]);
  const fill=(id,keys,fn=k=>labels[k])=>$(id).replaceChildren(...keys.map(k=>new Option(fn(k),k)));
  for(const key of fields){
    const l=document.createElement('label'),color=document.createElement('input');
    l.textContent=labels[key];color.type='color';color.id=key;l.append(color);$('palette').append(l);
  }
  fill('preset',Object.keys(names),k=>names[k]);
  for(const key of ['acting','react'])fill(key,['auto',...Acting.names]);
  fill('shot',['auto','wide','speaker','listener']);
  let frame,stop=Infinity,index=0,role='lika';
  const unpack=()=>{
    const pcm=new Int16Array(Uint8Array.from(atob(bank.audio),c=>c.charCodeAt(0)).buffer,44);
    return bank.takes.map(({start,end,track,...line})=>{
      const a=Math.round(start*rate);
      return {...line,samples:Float32Array.from(pcm.subarray(a,a+Math.round(track.duration*rate)),x=>x/32767)};
    });
  };
  const lines=unpack();
  function load(){
    audio.src='data:audio/wav;base64,'+sound;
    $('time').max=bank.duration;
  }
  function pause(){
    audio.pause();cancelAnimationFrame(frame);stop=Infinity;$('play').textContent='▶ Смотреть';
  }
  function seek(t,focus){
    pause();audio.currentTime=Math.max(0,Math.min(bank.duration,t));draw(audio.currentTime,focus);
  }
  function tick(){
    if(audio.currentTime>=stop){seek(stop);return}
    draw(audio.currentTime);
    if(!audio.paused)frame=requestAnimationFrame(tick);
  }
  function toggle(){
    if(!audio.paused){pause();return}
    if(audio.ended||audio.currentTime>=bank.duration-.01)seek(0);
    audio.play().catch(()=>{$('play').textContent='Повторить'});
  }
  audio.onplay=()=>{cancelAnimationFrame(frame);$('play').textContent='Ⅱ Пауза';tick()};
  audio.onended=()=>{pause();$('play').textContent='↺ Ещё раз'};
  load();
  $('play').onclick=$('screen').onclick=toggle;
  $('again').onclick=()=>{seek(0);toggle()};
  $('sub').ariaPressed=String(captions());
  $('sub').onclick=()=>{bank.captions=!captions();$('sub').ariaPressed=String(captions());draw(audio.currentTime)};
  $('time').oninput=()=>seek($('time').valueAsNumber);
  function menus(){
    fill('role',ids,k=>(k==='lika'?'Слева · ':'Справа · ')+profiles[k].name);
    $('role').value=role;
    fill('who',ids,k=>profiles[k].name);
    fill('take',lines.map((_,i)=>i),i=>(i+1)+' · '+profiles[lines[i].who].name+' — '+lines[i].text);
    $('take').value=index;
  }
  function person(){
    const p=profiles[role];
    for(const [key,values] of Object.entries({face:['none'],...Puppets.options[p.type]}))fill(key,values);
    for(const key of ['name','preset','intensity','costume','accessory','haircut','face',...fields])$(key).value=p[key]??'none';
    $('haircut').disabled=$('face').disabled=p.type==='bot';
    seek(0,role);
  }
  function line(){
    const l=lines[index],take=bank.takes[index];
    for(const k of ['who','text','gap','acting','react','shot','action'])$(k).value=l[k]??(k==='action'?'':'auto');
    $('remove').disabled=lines.length===1;
    const peak=Acting.peak(plan.cues[index].names[0]);
    seek(take.start+peak*take.track.duration);
  }
  function tab(people){
    menus();$('msg').textContent='';
    $('person').hidden=!people;$('line').hidden=people;
    $('people').setAttribute('aria-selected',people);
    $('lines').setAttribute('aria-selected',!people);
    if(people)person();else line();
  }
  $('edit').onclick=()=>{
    if(!panel.hidden){$('close').click();return}
    index=Math.max(0,bank.takes.findLastIndex(l=>l.start<=audio.currentTime));
    panel.hidden=false;tab(true);
  };
  $('close').onclick=()=>{panel.hidden=true;draw(audio.currentTime)};
  $('people').onclick=()=>tab(true);$('lines').onclick=()=>tab(false);
  $('person').onchange=e=>{
    const {id,value}=e.target;
    if(id==='role')role=value;
    else if(id==='preset')profiles[role]=make(value);
    else if(id==='intensity')profiles[role].intensity=+value;
    else if(value.trim())profiles[role][id]=value.trim();
    stage.dress(role,profiles[role]);schedule();menus();person();
  };
  function rebuild(){
    pause();
    const next=Dialogue.compile(lines,{rate,fps:bank.fps,tail:2.45});
    bank={...next,captions:captions()};schedule();sound=mix();load();menus();line();
  }
  $('line').onchange=async e=>{
    const {id,value}=e.target,l=lines[index];
    $('msg').textContent='';
    if(id==='take'){index=+value;line();return}
    if(id==='file'){
      if(!e.target.files.length)return;
      const file=e.target.files[0];e.target.value='';$('line').disabled=true;
      try{
        const ac=new OfflineAudioContext(1,1,rate);
        const data=await ac.decodeAudioData(await file.arrayBuffer());
        const mono=new Float32Array(data.length);
        for(let c=0;c<data.numberOfChannels;c++){
          const src=data.getChannelData(c);
          for(let j=0;j<mono.length;j++)mono[j]+=src[j]/data.numberOfChannels;
        }
        l.samples=mono;delete l.spoken;delete l.edits;
      }catch{$('msg').textContent='Не удалось прочитать аудиофайл.';return}
      finally{$('line').disabled=false}
    }else if(id==='action'){
      if(value)for(const entry of lines)delete entry.action;
      l.action=value;
    }else if(id==='gap'&&value!=='')l.gap=Math.min(30,Math.max(0,+value));
    else if(value.trim())l[id]=value.trim();
    rebuild();
  };
  $('duplicate').onclick=()=>{
    const copy={...lines[index]};delete copy.action;
    lines.splice(++index,0,copy);rebuild();
  };
  $('remove').onclick=()=>{
    if(lines.length===1)return;
    lines.splice(index,1);index=Math.min(index,lines.length-1);rebuild();
  };
  $('preview').onclick=()=>{
    const i=$('person').hidden?index:lines.findIndex(l=>l.who===role);
    if(i<0){$('msg').textContent='У этого героя пока нет реплик.';return}
    seek(Math.max(0,bank.takes[i].start-.19));stop=bank.takes[i].end+.26;toggle();
  };
  if(!portable)$('save').textContent='Скачать voice.js';
  $('save').onclick=()=>{
    const data=JSON.stringify({...bank,profiles}).replaceAll('<','\\u003c');
    const script='window.VoiceBank = '+data+';';
    template.querySelector('#voices').textContent=script;
    const content=portable?'<!doctype html>\n'+template.outerHTML:script;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([content],{type:portable?'text/html':'text/javascript'}));
    link.download=portable?'orbit.html':'voice.js';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    $('msg').textContent=portable?'Откройте скачанную копию для продолжения.':'Замените voice.js в копии проекта.';
  };
}
})();
