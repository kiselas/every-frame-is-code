// Two-person coverage. All cuts and gestures are functions of the voice clock.
(function(root){
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const dialogue=node?require('./dialogue.js'):root.Dialogue;
  const acting=node?require('./acting.js'):root.Acting;
  const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
  function infer({delivery,text},i){
    if(delivery==='whisper')return ['whisper','curious'];
    if(delivery==='surprised')return ['surprised','puzzled'];
    if(delivery==='deadpan')return ['shrug','doubt'];
    if(delivery==='ask'||text.includes('?'))return ['ask','think'];
    if(delivery==='bright'||text.includes('!'))return ['excited','happy'];
    return i%2?['explain','agree']:['request','listen'];
  }
  function plan(bank,ids,options={}){
    if(!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1]||ids.some(x=>!x||x==='wide'))
      throw Error('Expected two distinct actor IDs');
    const {duration}=bank, cast=dialogue.cast(bank.takes);
    if(!Number.isFinite(duration)||duration<cast.end-1e-6)throw Error('Missing or truncated timeline');
    const shots=[], cues=[];
    function cut(start,target,force=false){
      const last=shots.at(-1);
      if(last&&(target===last.target||(!force&&start-last.start<.78)))return;
      if(last)last.end=start;
      shots.push({id:'cut-'+(shots.length+1),target,start,end:duration});
    }
    cast.takes.forEach((take,i)=>{
      const {who,text,start,end,shot='auto',track}=take;
      if(!ids.includes(who))throw Error('Unknown speaker '+who);
      const other=ids[1-ids.indexOf(who)];
      const [lead,reply]=infer(take,i);
      const choose=(x,fallback)=>!x||x==='auto'?fallback:x;
      const names=[choose(take.acting,lead),choose(take.react,reply)];
      if(!names.every(n=>acting.names.includes(n)))throw Error('Unknown gesture '+names);
      const next=cast.takes[i+1];
      const pre=Math.min(.18,take.gap/2), post=Math.min(.28,(next?.gap??.56)/2);
      cues.push({who,text,names,start:start-pre,end:end+post});
      const explicit=shot!=='auto';
      if(!['auto','wide','speaker','listener'].includes(shot))throw Error('Unknown shot '+shot);
      const target=shot==='wide'||(!explicit&&(!i||take.action))?'wide':shot==='listener'?other:who;
      if(explicit||!i||track.duration+(next?.gap??0)>=.64)cut(i?start-pre*.5:0,target,explicit);
      if(!explicit&&track.duration>=3.8){
        cut(start+track.duration*.52,other);
        cut(end-1,target==='wide'?who:target);
      }
      if((next?.gap??duration-end)>1.35)cut(end+.12,'wide');
    });
    function at(t){
      const speech=cast.at(t),shot=shots.find(s=>t<s.end)||shots.at(-1);
      const cue=cues.find(c=>t>=c.start&&t<c.end);
      function actor(id){
        const index=ids.indexOf(id);
        if(index<0)throw Error('Unknown actor '+id);
        const side=index?-1:1, style=options[id]||{}, intensity=style.intensity??1;
        const beat=t*(index?3.14:2.68)+index*1.7;
        const phase=(t+index*1.71+1.93)%(index?3.53:3.17);
        const base={...speech.actor(id),yaw:side*.53+.031*Math.sin(beat*.68),
          look:side*.68,pitch:style.pitch??(index?-.045:.078),
          roll:.028*Math.sin(beat*.73),blink:smooth(1-Math.abs(phase-.1)/.095),
          smile:style.smile??.27,lift:.029*Math.sin(beat),breath:.48*Math.sin(beat)};
        if(!cue)return base;
        const lead=cue.who===id,duration=cue.end-cue.start,delay=lead?0:Math.min(.15,duration*.18);
        return acting.apply(base,cue.names[lead?0:1],(t-cue.start-delay)/(duration-delay),
          {side,intensity:lead?intensity:intensity*.78,duration:duration-delay});
      }
      return {actor,shot,caption:speech.caption,line:speech.line,
        progress:smooth((t-shot.start)/(shot.end-shot.start))};
    }
    return {shots,cues,at};
  }
  const api={plan};
  if(node)module.exports=api;
  else root.Director=api;
})(globalThis);
