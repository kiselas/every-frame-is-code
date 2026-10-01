// Sound effects from sample files, placed on the film's timeline and set against the voice.
// The page synthesizes its effects (stamp, whoosh, tick ...); a spec can replace a kind with a recording:
//
//   "sfx": { "stamp": { "file": "sfx/stamp.mp3", "under": 12 } }          (path relative to the spec)
//
//   under   how many dB the sample's peak sits BELOW the voice's loudest peak (default 12): the effect is heard but never louder than a word
//   gainDb  instead of "under": a fixed gain in dB
//   hit     seconds into the sample where the sound "lands" (default: found, the first peak above 70% of the loudest); that moment
//           is put on the event's time, so a stamp lands on its word and not a tenth of a second after it
//
// buildSfx({ events: [{ t, file, under, gainDb, hit }], duration, voice, out }) writes one stereo 48 kHz WAV of the film's length.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const ffmpeg = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a]); if (r.status) throw new Error('ffmpeg: ' + r.stderr); };

export function peakDb(file) {
  const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString();
  const m = /Peak:\s+(-?[\d.]+) dBFS/.exec(t.slice(t.lastIndexOf('Summary:')));
  if (!m) throw new Error('could not measure the peak of ' + file);
  return parseFloat(m[1]);
}
// where the sound lands: the first 10 ms window whose peak reaches 70% of the file's loudest
export function hitOf(file) {
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }).stdout;
  const x = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 4)), w = 80;
  let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v));
  for (let i = 0; i + w <= x.length; i += w) { let m = 0; for (let j = i; j < i + w; j++) m = Math.max(m, Math.abs(x[j])); if (m >= 0.7 * mx) return i / 8000; }
  return 0;
}

export function buildSfx({ events, duration, voice = null, out }) {
  if (!events.length) return null;
  const voicePeak = voice ? peakDb(voice) : -3, meta = new Map(), args = [], parts = [];
  events.forEach((e, k) => {
    if (!meta.has(e.file)) meta.set(e.file, { peak: peakDb(e.file), hit: hitOf(e.file) });
    const m = meta.get(e.file), hit = e.hit ?? m.hit;
    const gain = e.gainDb !== undefined ? e.gainDb : (voicePeak - (e.under ?? 12)) - m.peak;
    const ms = Math.max(0, Math.round((e.t - hit) * 1000));
    args.push('-i', e.file);
    parts.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${gain.toFixed(2)}dB,adelay=${ms}|${ms}[s${k}]`);
  });
  const filter = parts.join(';') + ';' + events.map((_, k) => `[s${k}]`).join('') + `amix=inputs=${events.length}:normalize=0:duration=longest,apad,atrim=0:${duration.toFixed(3)}[o]`;
  ffmpeg(...args, '-filter_complex', filter, '-map', '[o]', '-c:a', 'pcm_s16le', '-ar', '48000', out);
  return { events: events.length, voicePeak, files: [...meta].map(([f, m]) => ({ file: f, peak: m.peak, hit: +m.hit.toFixed(3) })) };
}
