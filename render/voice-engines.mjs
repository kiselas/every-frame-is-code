// The voices voice.mjs can speak with. One table: what each engine needs, whether it is ready on this machine, what it costs, how to call it.
// A new engine is one more entry in ENGINES. Everything after the sound (word times, pauses, fitting, subtitles) is shared and lives in voice.mjs.
//
// An engine has:
//   title, group (free | key | local | own | none), needs   for the menu (`node voice.mjs --engines`)
//   keys        names of the environment variables that hold its key (the first one found is used); put them into .env
//   stress      true when it reads a plus before a vowel as a stress mark (з+амок); the others get the text without the marks
//   exact       true when the service returns the time of every word; otherwise voice.mjs works the times out from the audio
//   sends       where the text goes, in words: null when nothing leaves this computer
//   defaults(lang) -> { voice, model }
//   ready(o)    -> null when it can run, else what is missing
//   usd(chars, model) -> the estimated price in USD, or null when the price depends on the plan (then voice.mjs limits the characters)
//   voices(lang) ->       [{ id, note }]                       optional
//   speak(text, o) -> { audio: Buffer, ext, words? }          one sentence; or
//   batch(jobs, o)                                            many sentences at once ({ text, base } -> base.wav): a local model is loaded once
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const keyOf = (engine, env = process.env) => { for (const k of ENGINES[engine].keys || []) if (env[k]) return env[k]; return null; };
const needKey = id => { const k = keyOf(id); if (!k) throw new Error(`put ${ENGINES[id].keys[0]}=... into the kit's .env (or the environment) to use --engine ${id}`); return k; };

/** POST or GET with retries for what can clear by itself (429, 5xx), never for a bad request, a bad key or an empty balance. The key never reaches the message. */
export async function http(label, url, init = {}, { wait = 1000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, init);
    if (res.ok && !/text\/html/.test(res.headers.get('content-type') || '')) return res;
    if (res.ok) throw new Error(`${label}: a web page came back instead of data (${new URL(res.url || url).host}). The service is probably closed for this network or region`);
    if ([429, 500, 502, 503, 524, 529].includes(res.status) && attempt < 4) { await sleep(wait * (parseFloat(res.headers.get('retry-after')) || 2 ** attempt)); continue; }
    throw new Error(`${label} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}
const json = (headers, body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

/** Raw 16-bit little-endian mono samples -> a WAV file. */
export function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
/** "-5%" -> 0.95, "+10%" -> 1.1, "" -> 1 */
export const speedOf = rate => { const m = /^([+-]?\d+(?:\.\d+)?)%$/.exec(String(rate || '0%').trim()); if (!m) throw new Error(`the rate "${rate}" must look like -5% or +10%`); return 1 + m[1] / 100; };
export const clean = w => w.replace(/[.,;:!?…«»"()—–-]+$/g, '').replace(/^[«"(]+/, '');
export const wordsOf = text => text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));   // a lone dash or bullet is punctuation, not a word

/** Times of characters -> times of words (ElevenLabs returns one start and one end per character of the text). */
export function charsToWords({ characters, character_start_times_seconds: a, character_end_times_seconds: b }) {
  const out = []; let w = '', i0 = 0;
  const flush = i => { if (/[\p{L}\p{N}]/u.test(w)) {
    let p = i0, q = i - 1; while (/[^\p{L}\p{N}]/u.test(characters[p])) p++; while (/[^\p{L}\p{N}]/u.test(characters[q])) q--;   // the pause after a comma belongs to the comma
    out.push({ word: clean(w), start: +a[p].toFixed(3), end: +b[q].toFixed(3) }); } w = ''; };
  characters.forEach((c, i) => { if (/\s/.test(c)) flush(i); else { if (!w) i0 = i; w += c; } });
  flush(characters.length);
  return out;
}

/** The script without stress marks: "з+амок" -> "замок". Only a plus right before a Russian vowel inside or at the start of a word is a mark. */
export const plain = text => text.replace(/(^|[\s«"(\p{L}])\+(?=[аеёиоуыэюя])/giu, '$1');

let pythonFound = null;
export const python = (env = process.env) => {
  if (pythonFound) return pythonFound;
  for (const c of [env.VOICE_PYTHON, env.PYTHON, 'python', 'python3', 'py'].filter(Boolean)) if (spawnSync(c, ['--version']).status === 0) return pythonFound = c;
  throw new Error('python not found: set VOICE_PYTHON to the python that has the voice packages, or pick an engine that needs no python');
};
/** The python packages that are missing, in words, or null. */
export const missingModules = names => {
  let py; try { py = python(); } catch (e) { return e.message; }
  const r = spawnSync(py, ['-c', `import importlib.util as u;print(' '.join(m for m in ${JSON.stringify(names)} if not u.find_spec(m)))`], { encoding: 'utf8' });
  const miss = r.status ? names.join(' ') : r.stdout.trim();
  return miss ? `python packages: ${miss}` : null;
};
const modelsDir = () => process.env.VOICE_MODELS || process.env.MK_VOICE_MODELS || '';
const localReady = (packages, model) => {
  const dir = modelsDir();
  return missingModules(['numpy', 'parselmouth', ...packages]) || (!dir ? 'VOICE_MODELS=<folder with the models> in .env' : !fs.existsSync(path.join(dir, model)) ? `${path.join(dir, model)} (see 33-voice-studio.md)` : null);
};

// the local engines share voice-studio.py: one run speaks every sentence, so the model is loaded once
function studio(engine, role) {
  return async (jobs, o) => {
    const dir = path.dirname(jobs[0].base), script = path.join(dir, 'local.json'), speed = speedOf(o.rate);
    const voice = { engine, tempo: +speed.toFixed(3), language: o.lang, ...role(o) };
    fs.writeFileSync(script, JSON.stringify({ voices: { narrator: voice }, lines: jobs.map(j => ({ who: 'narrator', file: path.basename(j.base) + '.wav', text: j.text })) }));
    const r = spawnSync(python(), [path.join(here, 'voice-studio.py'), script, dir, '--models', modelsDir(), '--replace'], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, PYTHONUTF8: '1' } });
    if (r.status) throw new Error(`voice-studio.py: ${(r.stderr || r.error?.message || '').trim().split('\n').slice(-3).join('\n')}`);
  };
}
const onnx = v => /\.onnx$/.test(v) ? v : v + '.onnx';

const GEMINI_USD = m => {                                        // USD per 1M tokens: text in, audio out. The 3.8 prices double on 1 January 2027 (aistudio.google.com/docs/pricing)
  const k = Date.now() >= Date.UTC(2027, 0, 1) ? 2 : 1;
  return /3\.8-flash-lite/.test(m) ? [.5 * k, 6 * k] : /3\.8-flash/.test(m) ? [.5 * k, 9 * k] : null;
};
/** Speech runs about 11-12 characters a second in Russian, about 15 in English: the slower one keeps an estimate on the safe side. */
export const estSeconds = chars => Math.max(1, chars / 11);

/** The line of a Python traceback that says what happened (the last lines may be noise from a closing event loop). */
export const edgeError = stderr => { const l = stderr.trim().split(/\r?\n/).filter(x => /^\S*(Error|Exception|Received|Before\w+|Timeout)\b.*:|^edge-tts|^\w+Error/.test(x)); return (l.find(x => /^(edge_tts|aiohttp|edge-tts)/.test(x)) || l[0] || stderr.trim().slice(-300)).slice(0, 300); };

let elevenVoices = null;
const elevenList = async () => elevenVoices ||= (await (await http('elevenlabs voices', 'https://api.elevenlabs.io/v2/voices?page_size=100', { headers: { 'xi-api-key': needKey('elevenlabs') } })).json()).voices || [];
async function elevenVoice(v) {                                  // an id, a name from the account, or nothing: the first voice of the account
  if (/^[A-Za-z0-9]{20}$/.test(v)) return v;
  const all = await elevenList(), hit = v ? all.find(x => x.name.toLowerCase() === v.toLowerCase()) || all.find(x => x.name.toLowerCase().startsWith(v.toLowerCase())) : all[0];
  if (!hit) throw new Error(v ? `there is no voice "${v}" in this ElevenLabs account (node render/voice.mjs --voices --engine elevenlabs)` : 'this ElevenLabs account has no voices: add one on their site');
  return hit.voice_id;
}

export const ENGINES = {
  edge: {
    group: 'free', title: 'Microsoft Edge voices', needs: 'internet and `pip install edge-tts`', exact: true, sends: 'Microsoft',
    note: 'the quickest start. Not an official public API: for a commercial release take another engine',
    defaults: lang => ({ voice: { ru: 'ru-RU-DmitryNeural', en: 'en-US-GuyNeural' }[lang] || '', model: '' }),
    ready: () => missingModules(['edge_tts']),
    usd: () => 0,
    voices: lang => {
      const r = spawnSync(python(), ['-m', 'edge_tts', '--list-voices'], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } });
      if (r.status) throw new Error(r.stderr || 'pip install edge-tts');
      return r.stdout.split('\n').slice(2).map(l => l.trim().split(/\s{2,}/)).filter(p => p[0] && (!lang || p[0].toLowerCase().startsWith(lang.toLowerCase()))).map(([id, ...n]) => ({ id, note: n.join(', ') }));
    },
    async batch(jobs, o) {
      for (const j of jobs) {
        const tf = j.base + '.txt'; fs.writeFileSync(tf, j.text, 'utf8');
        for (let attempt = 0; ; attempt++) {                       // the free service drops some requests: the same one usually goes through a moment later
          const r = spawnSync(python(), [path.join(here, 'voice.py'), tf, o.voice, o.rate, j.base], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } });
          if (!r.status) break;
          for (const f of [j.base + '.mp3', j.base + '.words.json']) fs.rmSync(f, { force: true });
          const why = edgeError(r.stderr || '');
          if (/ 403\b/.test(why)) throw new Error(`Edge refused the request (403): the installed edge-tts is probably too old. pip install -U edge-tts, or pick another engine (--engines)`);
          if (attempt >= 3 || !/NoAudioReceived|ConnectionClosed|Timeout|Connector|50\d/.test(why)) throw new Error(`edge-tts failed: ${why}\nTry again later, take another --voice, or pick another engine: node render/voice.mjs --engines`);
          await sleep(1500 * 2 ** attempt);
        }
      }
    },
  },
  gemini: {
    group: 'key', title: 'Google Gemini, your own key', needs: 'GEMINI_API_KEY', keys: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'], sends: 'Google', profiles: true,
    note: '30 voices, each speaks many languages; takes a style in words',
    defaults: () => ({ voice: 'Algieba', model: 'gemini-3.8-flash-tts' }),
    usd: (chars, model) => { const p = GEMINI_USD(model); return p && (chars / 2.5 * p[0] + 25 * estSeconds(chars) * p[1]) / 1e6; },   // 25 audio tokens a second
    async speak(text, o) {
      const res = await http('gemini', 'https://generativelanguage.googleapis.com/v1beta/interactions', json({ 'x-goog-api-key': needKey('gemini') }, {
        model: o.model,
        input: [{ type: 'user_input', content: [{ type: 'text', text, ...(o.style ? { annotations: [{ type: 'speech_metadata', style: o.style }] } : {}) }] }],
        response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: o.voice }] },
      }));
      const j = await res.json(), part = (j.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(c => c.type === 'audio').pop();
      if (!part || !part.data) throw new Error(`gemini returned no audio: ${JSON.stringify(j).slice(0, 200)}`);
      const audio = Buffer.from(part.data, 'base64');
      return { audio: audio.subarray(0, 4).toString('latin1') === 'RIFF' ? audio : wav(audio, 24000), ext: '.wav' };
    },
  },
  elevenlabs: {
    group: 'key', title: 'ElevenLabs, your own key', needs: 'ELEVENLABS_API_KEY', keys: ['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], exact: true, sends: 'ElevenLabs',
    note: 'exact word times; a clone of your own voice works by its name or id',
    defaults: () => ({ voice: '', model: 'eleven_multilingual_v2' }),
    usd: () => null,                                               // credits, by plan
    resolveVoice: elevenVoice,
    voices: async () => (await elevenList()).map(v => ({ id: v.voice_id, note: [v.name, v.category].filter(Boolean).join(', ') })),
    async speak(text, o) {
      const speed = Math.min(1.2, Math.max(.7, speedOf(o.rate)));
      const res = await http('elevenlabs', `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(o.voice)}/with-timestamps?output_format=mp3_44100_128`, json({ 'xi-api-key': needKey('elevenlabs') }, {
        text, model_id: o.model, ...(speed !== 1 ? { voice_settings: { speed } } : {}),
      }));
      const j = await res.json();
      if (!j.audio_base64) throw new Error('elevenlabs returned no audio');
      const words = j.alignment ? charsToWords(j.alignment) : [];
      return { audio: Buffer.from(j.audio_base64, 'base64'), ext: '.mp3', words: words.length === wordsOf(text).length ? words : undefined };
    },
  },
  yandex: {
    group: 'key', stress: true, title: 'Yandex SpeechKit, your own key', needs: 'YANDEX_API_KEY', keys: ['YANDEX_API_KEY'], sends: 'Yandex',
    note: 'Russian voices; a plus before a vowel sets the stress (з+амок)',
    defaults: () => ({ voice: 'marina', model: '' }),
    usd: () => null,
    voices: async () => [['marina', 'neutral, whisper, friendly'], ['filipp', ''], ['ermil', 'neutral, good'], ['jane', 'neutral, good, evil'], ['omazh', 'neutral, evil'], ['zahar', 'neutral, good'], ['madi_ru', '']].map(([id, r]) => ({ id, note: r && `style: ${r}` })),
    async speak(text, o) {
      const body = new URLSearchParams({ text, lang: 'ru-RU', voice: o.voice, format: 'lpcm', sampleRateHertz: '48000', speed: String(+speedOf(o.rate).toFixed(2)), ...(o.style ? { emotion: o.style } : {}), ...(process.env.YANDEX_FOLDER_ID ? { folderId: process.env.YANDEX_FOLDER_ID } : {}) });
      const res = await http('yandex', 'https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize', { method: 'POST', headers: { Authorization: `Api-Key ${needKey('yandex')}` }, body });
      return { audio: wav(Buffer.from(await res.arrayBuffer()), 48000), ext: '.wav' };
    },
  },
  openrouter: {
    group: 'key', title: 'OpenRouter, one key for several speech models', needs: 'OPENROUTER_KEY', keys: ['OPENROUTER_KEY', 'OPENROUTER_API_KEY'], sends: 'OpenRouter', profiles: true, align: 'whisper',
    note: 'Gemini voices and others (node render/voice.mjs --models)',
    defaults: () => ({ voice: '', model: '' }),                    // both come from voices.json
    async prepare(o) {                                             // prices from the public list; most models bill characters, Gemini tokens
      const m = ((await (await http('openrouter models', 'https://openrouter.ai/api/v1/models?output_modalities=speech')).json()).data || []).find(x => x.id === o.model);
      if (!m) throw new Error(`${o.model} is not a speech model on OpenRouter now. Try: node render/voice.mjs --models`);
      this.price = { prompt: +m.pricing.prompt || 0, completion: +m.pricing.completion || 0 };
    },
    usd(chars) { const p = this.price; return p.completion ? chars / 2.5 * p.prompt + 25 * estSeconds(chars) * p.completion : chars * p.prompt; },
    async speak(text, o) {
      const res = await http('openrouter speech', 'https://openrouter.ai/api/v1/audio/speech', json({ Authorization: `Bearer ${needKey('openrouter')}` }, { model: o.model, input: text, voice: o.voice, response_format: /^google\/gemini/.test(o.model) ? 'pcm' : 'mp3', ...(o.style ? { instructions: o.style } : {}) }));
      const ct = res.headers.get('content-type') || '', audio = Buffer.from(await res.arrayBuffer());
      if (!/audio/.test(ct) || !audio.length) throw new Error(`openrouter returned ${ct || 'nothing'} instead of audio: ${audio.toString('utf8').slice(0, 200)}`);
      return /pcm/.test(ct) ? { audio: wav(audio, +(/rate=(\d+)/.exec(ct) || [])[1] || 24000), ext: '.wav' } : { audio, ext: /wav/.test(ct) ? '.wav' : '.mp3' };
    },
  },
  server: {
    group: 'key', title: 'Any server with an OpenAI-style /audio/speech', needs: 'VOICE_SERVER_URL', sends: 'the server you name',
    note: 'a local server on this computer or a provider with a token (VOICE_SERVER_KEY, VOICE_SERVER_MODEL, VOICE_SERVER_VOICE)',
    defaults: () => ({ voice: process.env.VOICE_SERVER_VOICE || 'alloy', model: process.env.VOICE_SERVER_MODEL || 'tts-1' }),
    ready: () => process.env.VOICE_SERVER_URL ? null : 'VOICE_SERVER_URL=http://127.0.0.1:8880/v1 in .env',
    isLocal: () => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(process.env.VOICE_SERVER_URL || ''),
    usd() { return this.isLocal() ? 0 : null; },
    async speak(text, o) {
      const key = process.env.VOICE_SERVER_KEY, speed = speedOf(o.rate);
      const res = await http('voice server', process.env.VOICE_SERVER_URL.replace(/\/+$/, '') + '/audio/speech', json(key ? { Authorization: `Bearer ${key}` } : {}, { model: o.model, input: text, voice: o.voice, response_format: 'mp3', ...(speed !== 1 ? { speed } : {}), ...(o.style ? { instructions: o.style } : {}) }));
      const audio = Buffer.from(await res.arrayBuffer());
      if (!audio.length || audio[0] === 0x7b) throw new Error(`the voice server returned no audio: ${audio.toString('utf8').slice(0, 200)}`);
      return { audio, ext: audio.subarray(0, 4).toString('latin1') === 'RIFF' ? '.wav' : '.mp3' };
    },
  },
  piper: {
    group: 'local', title: 'Piper', needs: 'piper-tts and a voice of about 60 MB', sends: null,
    note: 'light, runs on any CPU, many languages; the license depends on the voice',
    defaults: lang => ({ voice: { ru: 'ru_RU-dmitri-medium', en: 'en_US-lessac-medium' }[lang] || '', model: '' }),
    ready: o => localReady(['piper_tts'], onnx(o.voice)), usd: () => 0,
    batch: studio('piper', o => ({ model: onnx(o.voice) })),
  },
  supertonic: {
    group: 'local', title: 'Supertonic 3', needs: 'onnxruntime and the model', sends: null,
    note: 'ten voices on a CPU; write numbers as words',
    defaults: () => ({ voice: 'M1', model: 'supertonic' }),
    ready: o => localReady(['onnxruntime'], o.model), usd: () => 0,
    voices: async () => ['M1', 'M2', 'M3', 'M4', 'M5', 'F1', 'F2', 'F3', 'F4', 'F5'].map(id => ({ id, note: '' })),
    batch: studio('supertonic', o => ({ model: o.model, speaker: o.voice })),
  },
  tera: {
    group: 'local', stress: true, title: 'TeraTTSv2', needs: 'onnxruntime and the model', sends: null, langs: ['ru'],
    note: 'Russian on a CPU; a plus before a vowel sets the stress; write numbers as words',
    defaults: () => ({ voice: 'ru_m1', model: 'tera' }),
    ready: o => localReady(['onnxruntime'], o.model), usd: () => 0,
    voices: async () => ['ru_f1', 'ru_f2', 'ru_m1', 'ru_m5'].map(id => ({ id, note: '' })),
    batch: studio('tera', o => ({ model: o.model, speaker: o.voice })),
  },
  qwen: {
    group: 'local', title: 'Qwen3-TTS', needs: 'PyTorch, qwen-tts and a model of about 4.5 GB; a graphics card helps', sends: null,
    note: 'the most expressive local voice; takes a style in words',
    defaults: () => ({ voice: 'Ryan', model: 'qwen' }),
    ready: o => localReady(['torch', 'qwen_tts'], o.model), usd: () => 0,
    voices: async () => ['Serena', 'Vivian', 'Ryan', 'Aiden', 'Uncle_Fu', 'Ono_Anna', 'Sohee', 'Eric', 'Dylan'].map(id => ({ id, note: '' })),
    batch: studio('qwen', o => ({ model: o.model, speaker: o.voice, ...(o.style ? { instruct: o.style } : {}) })),
  },
  recording: {
    group: 'own', title: 'Your own voice', needs: 'a recording of the script: --recording take.wav', sends: null,
    note: 'any audio file; the subtitles and the pictures follow your pace',
    defaults: () => ({ voice: '', model: '' }), ready: () => null, usd: () => 0,
  },
  none: {
    group: 'none', title: 'No voice', needs: 'nothing', exact: true, sends: null, silent: true,
    note: 'subtitles at a reading pace, with the music at full level; also the fastest way to try a film',
    defaults: () => ({ voice: '', model: '' }), ready: () => null, usd: () => 0,
    async speak(text, o) {                                         // silence as long as the text takes to read, with a time for every word
      const ws = wordsOf(text), k = speedOf(o.rate), words = []; let t = .05;
      for (const w of ws) { const d = Math.max(.16, w.length / 16) / k; words.push({ word: clean(w), start: +t.toFixed(3), end: +(t + d).toFixed(3) }); t += d + .06 + (/[,;:—–]$/.test(w) ? .15 : 0); }
      return { audio: wav(Buffer.alloc(Math.ceil((t + .15) * 24000) * 2), 24000), ext: '.wav', words };
    },
  },
};
export const GROUPS = { free: 'No key', key: 'With your key or token', local: 'On this computer, nothing is sent anywhere', own: 'Your own voice', none: 'Without a voice' };

/** null when the engine can run now, else what is missing. */
export function readiness(id, lang = 'en', asked = {}) {
  const e = ENGINES[id], d = e.defaults(lang), o = { voice: asked.voice || d.voice, model: asked.model || d.model };
  return e.ready ? e.ready(o) : keyOf(id) ? null : `${e.keys[0]}=... in .env`;
}
/** The engine for a run: the one asked for, else VOICE_ENGINE (written by --use), else edge. */
export function pickEngine(asked, env = process.env) {
  const id = asked || env.VOICE_ENGINE || 'edge';
  if (!Object.hasOwn(ENGINES, id)) throw new Error(`unknown engine "${id}". The engines: ${Object.keys(ENGINES).join(', ')}`);
  return id;
}
/** Set KEY=value in the text of a .env file, leaving every other line as it is. */
export function setEnv(text, key, value) {
  const line = `${key}=${value}`, re = new RegExp(`^[ \\t]*${key}[ \\t]*=.*$`, 'm');
  return re.test(text) ? text.replace(re, () => line) : text + (text && !text.endsWith('\n') ? '\n' : '') + line + '\n';
}
/** KEY=value lines of the kit's .env and of the current folder's; values already in the environment win. */
export function loadEnv(env = process.env) {
  for (const f of [path.join(here, '..', '.env'), path.resolve('.env')]) if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(l); if (m && m[2] && !(m[1] in env)) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}
