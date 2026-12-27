// Timing of a spoken short: the spec's shots, laid on the voice-over's phrases and words. Pure functions, no DOM: used by runtime/short.js in the
// browser and by render/make.mjs, lint-spec.mjs, qa.mjs and post.mjs in Node. Format of the spec and of the anchors: 37-short-factory.md.
//
//   const T = Timing.resolve(spec, voice)      voice: { words: [...], phrases: [...] } from render/voice.mjs, or null for a silent film
//   T.duration                                  seconds
//   T.bpm, T.beat                               tempo and the length of a beat in seconds (shots are laid on a constant tempo)
//   T.shots[i] = { id, i, start, end, dur, beats, b0, phrases: [a, b], words: [i0, i1) }       film seconds
//   T.anchor(i, a)                              an anchor in shot i -> seconds LOCAL to the shot (number | { $word, n, off } | { $phrase, at, off } | { $beat } | { $bar } | { $hit } | { $shot, off })
//   T.resolveDeep(i, obj)                       a copy of obj with every anchor object replaced by its local seconds
//   T.wordTime(word, n, from)                   film seconds of the n-th occurrence of a spoken word (throws if there is none)
//   T.grid                                      the beats of a real track, when the spec has them: { bpb, down, hits, time(beat), index(seconds) }, else null
//
// A film that follows a track ("music": { "file", "sync" }, 41-beat-sync.md) has its beats in spec.music.grid, put there by render/beat-sync.mjs. Then
// "beats" and $beat count the beats of the track, a silent shot ends on one, and a spoken cut takes the beat inside its pause when there is one.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Timing = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const norm = w => String(w).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
  const isAnchor = o => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).some(k => k[0] === '$');

  // The beats of a track in film seconds, as a line one can read between and beyond its points: time(3.5) is halfway between beats 3 and 4.
  function gridFrom(g) {
    const b = g.beats, n = b.length - 1, first = b[1] - b[0], last = b[n] - b[n - 1];
    return {
      bpb: g.bpb || 4, down: g.down || 0, hits: g.hits || [], end: g.end, beats: b,
      time: k => { if (k <= 0) return b[0] + k * first; if (k >= n) return b[n] + (k - n) * last; const i = Math.floor(k); return b[i] + (b[i + 1] - b[i]) * (k - i); },
      index: t => { if (t <= b[0]) return (t - b[0]) / first; if (t >= b[n]) return n + (t - b[n]) / last; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m] <= t) lo = m; else hi = m; } return lo + (t - b[lo]) / (b[hi] - b[lo]); },
    };
  }
  // How a statement's words are spaced so that its payoff (word number iP) lands on its anchor: beats between the words, and the gap before the payoff.
  // exact: the gap takes what the even spacing cannot, so the payoff keeps its beat when the words before it are few.
  function pace(start, payoff, iP, beat, exact) {
    const total = (payoff - start) / beat, per = Math.min(.7, Math.max(.1, total / (iP + 1)));
    return exact ? { per, gap: Math.max(.05, total - iP * per) } : { per };
  }

  function resolve(spec, voice) {
    const track = spec.music && spec.music.grid, G = track && track.beats && track.beats.length > 1 ? gridFrom(track) : null;
    const fps = (spec.format && spec.format.FPS) || 30, onFrame = t => Math.round(t * fps) / fps;
    const bpm = (G && track.bpm) || spec.tempo || 120, beat = 60 / bpm, words = voice && voice.words || [], phrases = voice && voice.phrases || [];
    const offset = (spec.voice && spec.voice.offset) || 0;
    const wtime = (w) => ({ ...w, start: w.start + offset, end: w.end + offset, n: norm(w.word) });
    const W = words.map(wtime), P = phrases.map(p => ({ ...p, start: p.start + offset, end: p.end + offset }));
    const shots = spec.shots, out = [];
    let cursor = 0;
    for (let i = 0; i < shots.length; i++) {
      const sh = shots[i], ph = sh.phrases ? (sh.phrases.length > 1 ? sh.phrases : [sh.phrases[0], sh.phrases[0]]) : null;
      let end;
      if (ph) {
        if (!P[ph[0]] || !P[ph[1]]) throw new Error(`shot "${sh.id}": phrase ${ph[1]} does not exist (the voice has ${P.length})`);
        const next = shots[i + 1], nph = next && next.phrases;
        if (nph) {
          // the cut goes into the pause between this shot's last phrase and the next shot's first one
          const a = P[ph[1]].end, b = P[nph[0]].start; end = b >= a ? (a + b) / 2 : a;
          // the words decide the cut; inside the pause they leave, the beat does
          if (G) { const k = Math.round(G.index(end)), c = [k - 1, k, k + 1].map(G.time).filter(t => t > a + .03 && t < b - .03).sort((p, q) => Math.abs(p - end) - Math.abs(q - end)); if (c.length) end = c[0]; }
        } else {
          end = P[ph[1]].end + (sh.tail ?? spec.tail ?? 1.2);
          if (G) { const t = G.time(Math.round(G.index(end))); if (t > P[ph[1]].end + .1) end = t; }
        }
        end += sh.hold || 0;
      } else if (G) {                                                       // a silent shot starts and ends on beats of the track; seconds become the nearest number of them
        const k = Math.round(G.index(cursor));
        end = sh.dur === undefined && sh.beats && !sh.hold ? G.time(k + sh.beats) : G.time(Math.max(k + 1, Math.round(G.index((sh.dur ?? (sh.beats ? G.time(k + sh.beats) - cursor : 2)) + cursor + (sh.hold || 0)))));
      } else end = cursor + (sh.dur ?? (sh.beats ? sh.beats * beat : 2)) + (sh.hold || 0);
      if (G) end = onFrame(end) - (i < shots.length - 1 ? 1e-4 : 0);       // the frame nearest the beat is the first of the new shot (a hair early, so that rounding never makes it the next one)
      if (end <= cursor) throw new Error(`shot "${sh.id}" would end at ${end.toFixed(2)} s, before it starts (${cursor.toFixed(2)} s): check its phrases`);
      const w0 = ph ? W.findIndex(w => w.start >= P[ph[0]].start - 1e-6) : -1, w1 = ph ? W.reduce((m, w, k) => w.end <= P[ph[1]].end + 1e-6 ? k + 1 : m, 0) : -1;
      out.push({ id: sh.id, i, start: cursor, end, dur: end - cursor, beats: (end - cursor) / beat, b0: cursor / beat, phrases: ph, words: ph ? [w0, w1] : null });
      cursor = end;
    }
    const duration = cursor;

    function wordTime(word, n = 1, from = -1, to = Infinity) {
      const k = norm(word); let c = 0;
      for (const w of W) if (w.n === k && w.start >= from - 1e-6 && w.start < to && ++c === n) return w.start;
      throw new Error(`the word "${word}" (occurrence ${n}) is not in the voice-over${from >= 0 ? ' after ' + from.toFixed(2) + ' s' : ''}`);
    }
    function anchor(i, a) {
      const sh = out[i];
      if (typeof a === 'number') return a;
      if (!isAnchor(a)) throw new Error(`shot "${sh.id}": not an anchor: ${JSON.stringify(a)}`);
      const off = a.off || 0;
      if ('$word' in a) {
        // first look inside this shot, then anywhere in the film
        let t; try { t = wordTime(a.$word, a.n || 1, sh.start - 1e-6, sh.end); } catch (e) { t = wordTime(a.$word, a.n || 1); }
        return t - sh.start + off;
      }
      if ('$phrase' in a) {
        const p = P[a.$phrase]; if (!p) throw new Error(`shot "${sh.id}": phrase ${a.$phrase} does not exist`);
        const at = a.at === 'end' ? p.end : typeof a.at === 'number' ? p.start + a.at : p.start;
        return at - sh.start + off;
      }
      if (G && ('$beat' in a || '$bar' in a)) {                             // beat 0 of a shot is the first beat at or after its cut, bar 0 the first downbeat
        const b0 = Math.ceil(G.index(sh.start) - .15);
        return G.time('$beat' in a ? b0 + a.$beat : G.down + (Math.ceil((b0 - G.down) / G.bpb) + a.$bar) * G.bpb) - sh.start + off;
      }
      if ('$beat' in a) return a.$beat * beat + off;
      if ('$bar' in a) return (Math.ceil(sh.start / beat / 4 - .04) + a.$bar) * 4 * beat - sh.start + off;
      if ('$hit' in a) {                                                    // 1 is the strongest hit of the track inside the shot, away from its edges: the cut itself is already an accent
        if (!G) throw new Error(`shot "${sh.id}": $hit needs a track the film follows ("music": { "file": ..., "sync": "beats" })`);
        const h = G.hits.filter(([t]) => t > sh.start + .25 && t < sh.end - .2).sort((p, q) => Math.round(q[1] * 10) - Math.round(p[1] * 10) || p[0] - q[0]);
        if (!h[a.$hit - 1]) throw new Error(`shot "${sh.id}": the track has ${h.length} strong hit(s) here, not ${a.$hit}: anchor on a $beat or a $bar`);
        return h[a.$hit - 1][0] - sh.start + off;
      }
      if ('$shot' in a) return (a.$shot === 'end' ? sh.dur : 0) + off;
      throw new Error(`shot "${sh.id}": unknown anchor ${JSON.stringify(a)}`);
    }
    function resolveDeep(i, o) {
      if (Array.isArray(o)) return o.map(x => resolveDeep(i, x));
      if (isAnchor(o)) return anchor(i, o);
      if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, resolveDeep(i, v)]));
      return o;
    }
    // where a statement without a "start" begins: with the first word of the shot
    const firstWord = i => out[i].words ? W[out[i].words[0]].start - out[i].start : 0.1;
    return { duration, bpm, beat, grid: G, shots: out, anchor, resolveDeep, wordTime, firstWord, words: W, phrases: P, norm };
  }
  // ---------------------------------------------------------------- one scene for the whole film (48-scene.md)
  // "scene" of the spec holds what every picture of it shares: the place, the staging, the cast, the acts, the light. A picture says only what is its own.
  const SHARED = { sketch: ['cast', 'set', 'light', 'finish', 'weather', 'sign', 'prop'] };
  /** A copy of the spec whose pictures know the scene. A picture without a block, { "camera": "close" }, is a shot of the scene. */
  function staged(spec) { return worded(staged_(shared(spec))); }
  /** "play", "toon" and "cardtable" at the top of a spec: what all its pictures of that block have in common */
  function shared(spec) {
    if (!spec || !Array.isArray(spec.shots) || !['play', 'toon', 'cardtable'].some(k => spec[k] && typeof spec[k] === 'object')) return spec; const one = p => p && typeof p === 'object' && ['play', 'toon', 'cardtable'].includes(p.block) && spec[p.block] ? { ...spec[p.block], ...p } : p;
    return { ...spec, shots: spec.shots.map(s => !s || typeof s !== 'object' || !s.picture ? s : { ...s, picture: Array.isArray(s.picture) ? s.picture.map(one) : one(s.picture) }) };
  }
  /** "words" at the top of a spec: they lie over every picture, on the clock of the film */
  function worded(spec) {
    if (!spec || !Array.isArray(spec.words) || !spec.words.length || !Array.isArray(spec.shots)) return spec; const over = { block: 'words', clock: 'film', items: spec.words };
    return { ...spec, words: undefined, shots: spec.shots.map(s => !s || typeof s !== 'object' ? s : { ...s, picture: [...(s.picture === undefined ? [] : [].concat(s.picture)), over] }) };
  }
  function staged_(spec) {
    const S = spec && spec.scene; if (!S || typeof S !== 'object' || Array.isArray(S) || !Array.isArray(spec.shots)) return spec;
    const one = p => {
      if (!p || typeof p !== 'object') return p; const block = p.block || 'scene'; if (block !== 'scene' && !SHARED[block]) return p;
      const from = SHARED[block] ? Object.fromEntries(Object.entries(S).filter(([k]) => SHARED[block].includes(k))) : S; return { block, ...from, ...p };
    };
    return { ...spec, shots: spec.shots.map(s => !s || typeof s !== 'object' ? s : { ...s, picture: s.picture === undefined ? one({}) : Array.isArray(s.picture) ? s.picture.map(one) : one(s.picture) }) };
  }
  /** Where every shot of a scene starts when it does not say: where the one before it has stopped. A replay, a shot that goes back, does not move the clock.
   *  pictures: per shot, a picture or a list, with the anchors resolved -> copies with "from" */
  function follow(pictures, durs) {
    let clock = 0; return pictures.map((pic, i) => {
      const many = Array.isArray(pic), list = (many ? pic : [pic]).map(p => { if (!p || p.block !== 'scene') return p; const from = p.from ?? clock, speed = p.speed ?? 1, held = p.freeze && p.freeze.at >= from ? (p.freeze.hold ?? 1) * speed : 0; if (from >= clock - .01) clock = from + Math.max(0, durs[i] * speed - held); return { ...p, from }; });
      return many ? list : list[0];
    });
  }
  return { resolve, pace, norm, isAnchor, staged, follow };
});
