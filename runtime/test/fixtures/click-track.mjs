// A synthetic track with a known beat, for the tests of the beat map and of the sync: kick on every beat (louder on "one"), a snare on two and
// four, a hat on the offbeats, a bass note per bar. Everything is computed, so the true time of every beat is known.
//   clickTrack({ tempo: [{ beats: 32, bpm: 123.4 }, ...], lead: 0.4, sr: 11025 }) -> { x: Float32Array, sr, beats: [seconds] }
export function clickTrack({ tempo, lead = 0.4, tail = 1, sr = 11025, bpb = 4, level = () => 1 }) {
  const beats = [lead];
  for (const s of tempo) for (let i = 0; i < s.beats; i++) beats.push(beats[beats.length - 1] + 60 / s.bpm);
  const x = new Float32Array(Math.ceil((beats[beats.length - 1] + tail) * sr));
  let seed = 7; const noise = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  const add = (t, d, f) => { const a = Math.ceil(t * sr), b = Math.min(x.length, Math.ceil((t + d) * sr)); for (let i = a; i < b; i++) x[i] += f(i / sr - t); };
  for (let i = 0; i < beats.length - 1; i++) {
    const t = beats[i], len = beats[i + 1] - t, k = i % bpb, g = level(i);
    add(t, .22, u => g * (k ? .45 : .8) * Math.sin(2 * Math.PI * (50 * u + 3.5 * (1 - Math.exp(-u * 30)))) * Math.exp(-u * 16));
    if (k % 2) add(t, .14, u => g * .3 * noise() * Math.exp(-u * 30));
    add(t + len / 2, .05, u => g * .15 * noise() * Math.exp(-u * 90));
    if (!k) add(t, len * 3.5, u => g * .14 * Math.sin(2 * Math.PI * 82 * u) * Math.min(1, u * 80) * Math.exp(-u));
  }
  return { x, sr, beats: beats.slice(0, -1) };
}
