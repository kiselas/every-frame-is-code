// Seekable mouth poses for mono dialogue. Letter names follow Rhubarb Lip Sync.
// The local analyser estimates shapes from sound, without recognizing words.
(function (root) {
  'use strict';
  // Default opening, rounding and horizontal stretch.
  const shapes = {
    A: [0, 0, .12], B: [.18, 0, .95], C: [.57, .04, .7],
    D: [.96, .07, .52], E: [.45, .68, .14], F: [.29, 1, 0],
    G: [.14, 0, .61], H: [.65, .04, .56], X: [0, 0, 0],
  };
  const idle = () => ({ value: 'X', open: 0, round: 0, wide: 0 });

  function normalize(cues, duration) {
    if (!Array.isArray(cues) || !Number.isFinite(duration) || duration < 0)
      throw new TypeError('Expected cues and a non-negative duration in seconds');
    let previous = 0;
    return cues.map(({ start, end, value, open }, i) => {
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < previous ||
          start >= end || end > duration || typeof value !== 'string' || !Object.hasOwn(shapes, value))
        throw new RangeError('Invalid or overlapping mouth cue ' + i);
      if (open === undefined) open = shapes[value][0];
      if (!Number.isFinite(open) || open < 0 || open > 1 || ((value === 'X' || value === 'A') && open !== 0))
        throw new RangeError('Invalid opening in mouth cue ' + i);
      previous = end;
      return { start, end, value, open };
    });
  }

  function fromRhubarb(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const duration = data.metadata?.duration ?? data.mouthCues?.at(-1)?.end ?? 0;
    return { duration, cues: normalize(data.mouthCues, duration) };
  }

  // Replace only the named intervals, splitting any touched cues at both
  // boundaries. A manual closure can straddle multiple acoustic estimates.
  function override(track, edits) {
    const { duration } = track;
    const base = normalize(track.cues, duration);
    const changes = normalize(edits, duration);
    const cues = [];
    let i = 0;
    for (const edit of changes) {
      while (i < base.length && base[i].end <= edit.start) cues.push(base[i++]);
      if (i < base.length && base[i].start < edit.start)
        cues.push({ ...base[i], end: edit.start });
      while (i < base.length && base[i].end <= edit.end) i++;
      if (i < base.length && base[i].start < edit.end) base[i].start = edit.end;
      cues.push(edit);
    }
    while (i < base.length) cues.push(base[i++]);
    return { duration, cues };
  }

  // Half-open intervals. Ease continuous controls across a shared boundary,
  // never carrying an open mouth into a pause, a gap or a lip closure.
  function at(track, t) {
    const { duration, cues } = track;
    if (!Number.isFinite(t) || t < 0 || t >= duration) return idle();
    let lo = 0, hi = cues.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (cues[mid].end <= t) lo = mid + 1;
      else hi = mid;
    }
    const cue = cues[lo];
    if (!cue || t < cue.start) return idle();
    const { value, open, start, end } = cue;
    const [, round, wide] = shapes[value];
    const left = t - start < end - t;
    const next = cues[lo + (left ? -1 : 1)];
    if (!open || !next?.open || (left ? next.end !== start : next.start !== end))
      return { value, open, round, wide };
    const width = Math.min(.025, (end - start)/2, (next.end - next.start)/2);
    const blend = .5 * Math.max(0, 1 - (left ? t - start : end - t) / width);
    const [, r, w] = shapes[next.value];
    return { value, open: open + (next.open-open)*blend,
      round: round + (r-round)*blend, wide: wide + (w-wide)*blend };
  }

  // Constant-Q bandpass biquads, spanning vowel resonances and fricatives.
  // Coefficients and state are local to one offline analysis.
  function filter(hz, rate) {
    const angle = 2*Math.PI*hz/rate;
    const alpha = Math.sin(angle) / 3.2;
    return { b: alpha/(1+alpha), a1: 2*Math.cos(angle)/(1+alpha),
      a2: (alpha-1)/(alpha+1), last: 0, prev: 0, power: 0 };
  }

  function estimate([low, lowMid, mid, upper, high, hiss], level) {
    if (hiss > .45*(low + lowMid + mid + upper + high)) return 'B';
    if (high > .38*(lowMid + mid + upper)) return level < .45 ? 'B' : 'C';
    // Voice fundamentals often dominate even on open vowels. Give the
    // resonances above the fundamental more weight when estimating rounding.
    if (low > 1.5*(lowMid + mid + upper)) return 'F';
    if (lowMid + .23*low > 1.95*mid + 2.85*upper) return 'E';
    return mid >= .65*upper && level > .47 ? 'D' : 'C';
  }

  function analyze(samples, sampleRate) {
    if (!(samples instanceof Float32Array) || !Number.isInteger(sampleRate) || sampleRate < 8000)
      throw new TypeError('Expected mono Float32Array and sample rate >= 8000 Hz');
    const duration = samples.length/sampleRate;
    if (!samples.length) return { duration, cues: [] };
    const filters = [280,500,820,1350,2350,Math.min(4550,.41*sampleRate)]
      .map(hz => filter(hz,sampleRate));
    const frames = [];
    const hop = Math.round(sampleRate*.02);
    let last = 0, prev = 0;
    for (let a = 0; a < samples.length; a += hop) {
      const b = Math.min(samples.length,a+hop);
      let sum = 0, power = 0;
      for (let i = a; i < b; i++) {
        const x = samples[i];
        if (!Number.isFinite(x)) throw new TypeError('Non-finite PCM sample at ' + i);
        sum += x;
        power += x*x;
        for (const f of filters) {
          const y = f.b*(x-prev) + f.a1*f.last + f.a2*f.prev;
          f.prev = f.last;
          f.last = y;
          f.power += y*y;
        }
        prev = last;
        last = x;
      }
      const n = b-a;
      const rms = Math.sqrt(Math.max(0,power/n-(sum/n)**2));
      frames.push({ start: a/sampleRate, end: b/sampleRate, rms,
        bands: filters.map(f => f.power/n) });
      for (const f of filters) f.power = 0;
    }
    const levels = frames.map(v => v.rms).sort((a,b) => a-b);
    const loud = Math.max(levels[Math.floor(.94*levels.length)],.12*levels.at(-1));
    const floor = levels[Math.floor(.1*levels.length)];
    const gate = Math.max(.0005, .038*loud, floor < loud*.22 ? floor*1.9 : 0);
    const poses = [];
    for (let i = 0; i < frames.length; ++i) {
      const { start, end, rms, bands } = frames[i];
      let value = 'X', open = 0;
      if (rms > gate) {
        const level = loud <= gate ? 1 : Math.min(1,Math.sqrt((rms-gate)/(loud-gate)));
        // Share spectral evidence across 60 ms while keeping the 20 ms RMS
        // gate local. A very loud neighbour should not erase a quiet consonant.
        const smooth = bands.map((v,k) => {
          let s = v;
          for (const other of [frames[i-1],frames[i+1]]) {
            if (other && other.rms > gate)
              s += .32*other.bands[k]*Math.min(1,(rms/other.rms)**2);
          }
          return s;
        });
        value = estimate(smooth,level);
        open = Math.round(shapes[value][0]*(.26+.74*level)*100)/100;
      }
      poses.push({ start,end,value,open });
    }
    const cues = [];
    for (let i=0; i<poses.length; i++) {
      let { start,end,value,open } = poses[i];
      const before = poses[i-1], after = poses[i+1];
      // Suppress a single 20 ms flicker inside a held vowel. Preserve rests.
      if (open && before?.open && before.value === after?.value && before.value !== value) {
        value = before.value;
        open = Math.round((before.open+after.open)*50)/100;
      }
      const prevCue = cues.at(-1);
      if (prevCue?.value === value && Math.abs(prevCue.open-open) < .04) prevCue.end = end;
      else cues.push({ start,end,value,open });
    }
    return { duration,cues };
  }

  const api = { analyze, fromRhubarb, override, at };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpeechTrack = api;
})(globalThis);
