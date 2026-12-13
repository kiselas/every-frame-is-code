// A shared speech clock for both the live player and frame-by-frame export.
(function(root) {
  'use strict';
  const speech = typeof module !== 'undefined' && module.exports ? require('./speech.js') : root.SpeechTrack;
  const smooth = v => (v = Math.min(1, Math.max(0, v)), v*v*(3-2*v));
  function windowAt(t, a, b, fade=.16) {
    return smooth((t-a)/fade)*smooth((b-t)/fade);
  }

  function cast(lines) {
    let end = 0;
    const takes = lines.map(line => {
      const {who, text, gap=.3, track} = line;
      if (!who || !text || !Number.isFinite(gap) || gap < 0 ||
          !(track.duration > 0) || !Number.isFinite(track.duration))
        throw new TypeError('Expected a speaker, text, a nonnegative gap and a timed voice track');
      const start = end + gap;
      end = start + track.duration;
      return {...line, start, end};
    });
    if (!takes.length) throw new RangeError('No dialogue');
    function at(t) {
      const index = takes.findIndex(line => t >= line.start && t < line.end);
      const line = takes[index];
      const mouth = line && speech.at(line.track, t - line.start);
      const caption = takes.find((line,i) => t >= line.start-.06 &&
        t < Math.min(line.end+.18, (takes[i+1]?.start ?? Infinity)-.06));
      function actor(id) {
        const speaking = line?.who === id;
        const u = speaking ? (t-line.start)/line.track.duration : 0;
        return {speaking, u, mouth: speaking ? mouth : {value:'X',open:0,round:0,wide:0},
          listening: !!line && !speaking,
          emphasis: speaking ? windowAt(u,0,1,.12) : 0};
      }
      return {actor, index, line, caption};
    }
    return {takes, end, at};
  }

  // Write signed 16-bit mono PCM. One WAV is used for listening, seeking and MP4 audio.
  function wav(samples, rate) {
    const bytes = new Uint8Array(44 + samples.length*2), dv = new DataView(bytes.buffer);
    for(const [i,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
      for(let j=0;j<s.length;j++)bytes[i+j]=s.charCodeAt(j);
    for(const [i,n] of [[4,bytes.length-8],[16,16],[24,rate],[28,rate*2],[40,bytes.length-44]])
      dv.setUint32(i,n,true);
    for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])dv.setUint16(i,n,true);
    for(let i=0;i<samples.length;i++)
      dv.setInt16(44+2*i,Math.round(32767*Math.max(-1,Math.min(1,samples[i]))),true);
    let s='';
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(s);
  }

  function compile(lines, {rate=24000, fps=30, tail=.75, effects, drops=[]}={}) {
    if (!Number.isInteger(rate) || rate<8000 || !(fps>0) || !Number.isFinite(fps) ||
        !Number.isFinite(tail) || tail<0) throw new RangeError('Check rate, fps and tail');
    const timeline = cast(lines.map(({samples, alignment, edits, ...line}) => {
      if (!(samples instanceof Float32Array) || !samples.length) throw new TypeError('Missing mono PCM');
      let track = alignment ? speech.fromRhubarb(alignment) : speech.analyze(samples,rate);
      const duration = samples.length/rate;
      if (Math.abs(track.duration-duration)>.05) throw new Error('Alignment duration differs from voice');
      if (edits) track = speech.override(track,edits);
      return {...line,track:{...track,duration}};
    }));
    const duration=Math.ceil((timeline.end+tail)*fps)/fps;
    const mix=new Float32Array(Math.ceil(duration*rate));
    timeline.takes.forEach((take,i)=>mix.set(lines[i].samples,Math.round(take.start*rate)));
    // Effects enter after voice analysis, so nobody talks during a splash.
    const hits=drops.map(({after,delay})=>timeline.takes[after].end+delay);
    for (const hit of hits) {
      const start=Math.round(hit*rate);
      if (!Number.isInteger(start) || start<0 || start>=mix.length) throw Error('Drop outside the film');
      for (let i=0; i<rate*.34 && start+i<mix.length; i++) {
        const t=i/rate;
        const phase=2*Math.PI*(680*t+1200*t*t);
        mix[start+i]+=.25*(1-Math.exp(-700*t))*Math.exp(-19*t)*(Math.sin(phase)+.36*Math.sin(phase*1.72));
      }
    }
    effects?.(mix,rate,timeline.takes);
    return {takes:timeline.takes, duration, fps, audio:wav(mix,rate),drops:hits};
  }
  const api={cast, compile, windowAt};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.Dialogue=api;
})(globalThis);
