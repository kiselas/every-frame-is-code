// Text to a voice-over and the timing of every word, for films that speak.
// Usage: node voice.mjs --engines                             the voices you can pick from, and which are ready on this computer (--json for a tool)
//        node voice.mjs --use gemini                          make an engine the default (VOICE_ENGINE in the kit's .env)
//        node voice.mjs <script.txt> <out-base> [options]     writes <out-base>.wav, .words.json, .phrases.json
//        node voice.mjs --voices [ru] [--engine NAME]         lists the voices of an engine
//        node voice.mjs --transcribe take.wav voice.txt       a free recording -> its script (a pause makes a new paragraph)
//
// The script is plain text: one paragraph = one phrase (a subtitle group, a unit of timing), a blank line between paragraphs.
// Each sentence is synthesized on its own (so a changed sentence is the only one that is re-synthesized: results are cached),
// and the sentences are joined with a pause. Write numbers and years as words if the voice reads digits badly.
// Every engine gives the same three files, so a film can change its voice without being redone. See 38-voice-over.md.
//
// Options:  --engine NAME              edge | gemini | elevenlabs | yandex | openrouter | server | piper | supertonic | tera | qwen | recording | none
//                                      (render/voice-engines.mjs). Default: VOICE_ENGINE, else edge
//           --recording take.wav       your own voice reading the script (the same as --engine recording)
//           --profile NAME             gemini, openrouter: a KIND of voice from voices.json (documentary, explainer, assertive, warm, energetic, default);
//                                      the tool resolves the voice name, so a genre is not tied to one voice. --voice, --model, --style override it
//           --voice NAME               a voice of the engine (--voices lists them)
//           --model NAME               a model of the engine. `--models` lists the speech models of OpenRouter and their prices
//           --style TEXT               how to speak, sent apart from the text (gemini, openrouter, qwen, server: words; yandex: neutral, good, whisper...)
//           --align MODE               word times when the engine gives none: local (faster-whisper on this computer), whisper (a transcription by OpenRouter:
//                                      the audio is sent there, about 0.07 cent per 10 s), letters (free, spread by letter count between the pauses, marked
//                                      approx). Default: whisper with openrouter; else local when it is installed, else letters
//           --lang ru|en|...           language of the script (default: ru if the script has Cyrillic, else en)
//           --max-cost 0.25            stop BEFORE spending if the estimate for the sentences that are not cached exceeds this (USD)
//           --max-chars 5000           the same guard for engines billed by a plan or by credits: the most characters one run may send
//           --rate -5%                 speaking rate (edge, elevenlabs, yandex, server and the local engines). Default: -5% for edge, 0% for the others
//           --gap 0.45                 seconds of silence between phrases (paragraphs)
//           --sentence-gap 0.22        seconds of silence between sentences inside a phrase
//           --max-words 4              longest subtitle group (the phrases.json "groups")
//           --fit 58                   the longest the voice may run, in seconds. Fitting goes from the harmless to the audible and stops
//                                      as soon as the voice fits: (1) pauses inside sentences longer than --max-pause are shortened to it,
//                                      (2) our pauses between sentences and phrases shrink down to --min-gap / --min-sentence-gap,
//                                      (3) the speech is sped up, the pitch kept, by at most --max-tempo. If it still does not fit,
//                                      the voice is written anyway and the report says how many seconds (and about how many words)
//                                      to cut and in which phrases: shortening the text is the author's call, never done silently.
//                                      The cache keeps the takes as synthesized; fitting works on copies
//           --max-tempo 1.10           the most the speech may be sped up while fitting (1.10: 10% faster, still natural)
//           --max-pause 0.35           a pause inside a sentence longer than this is shortened to it while fitting
//           --min-gap 0.30             the shortest pause between phrases while fitting
//           --min-sentence-gap 0.15    the shortest pause between sentences while fitting
//           --takes DIR                reuse the takes of another run (an audition's <out>.cache) for the sentences they have, whatever
//                                      alignment they were made with: the take that was chosen by ear is the one that is used, and only
//                                      its word times are paid for again (the transcription)
//           --no-cache                 synthesize everything again
//           --no-calibrate             edge: trust the service's word offsets as they are (they run about 0.16 s ahead of the audio)
//
// Output files (times in seconds from the start of the .wav):
//   .words.json    [{ word, start, end, phrase, punct }]       punct: the punctuation that follows the word in the script
//   .phrases.json  [{ text, start, end, words: [i0, i1), groups: [{ text, start, end, words: [i0, i1) }] }]
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINES, GROUPS, estSeconds, http, keyOf, loadEnv, missingModules, pickEngine, plain, python, readiness, setEnv, wordsOf } from './voice-engines.mjs';
import { duration, fromHeard, paragraphs, quietLevel, silences, speechSpan, spread } from './voice-align.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv();
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = name => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bye = async code => { await sleep(150); process.exit(code); };                  // the pause: on Windows an exit right after fetch trips a libuv assertion
const die = async (message, code = 1) => { console.error(message); await bye(code); };
const ffmpeg = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a]); if (r.status) throw new Error('ffmpeg: ' + (r.stderr || r.error?.message)); };

// ---------------------------------------------------------------- the menu
const recordingOpt = opt('--recording', ''), engineOpt = opt('--engine', recordingOpt ? 'recording' : ''), langOpt = opt('--lang', '');
if (flag('--engines')) {
  const lang = langOpt || 'ru', current = pickEngine(engineOpt);
  const list = Object.entries(ENGINES).map(([id, e]) => {
    const d = e.defaults(lang), missing = readiness(id, lang), k = e.usd && !e.prepare ? e.usd(1000, d.model) : null;
    return { id, title: e.title, group: e.group, ready: !missing, missing, needs: e.needs, note: e.note, exactWordTimes: !!e.exact, textGoesTo: e.sends, usdPerMinute: e.group === 'key' ? (k === null ? null : +(k * .66).toFixed(4)) : 0, default: id === current };   // a minute is about 660 characters
  });
  if (flag('--json')) console.log(JSON.stringify(list, null, 1));
  else {
    for (const [g, name] of Object.entries(GROUPS)) {
      console.log(`\n${name}`);
      for (const e of list.filter(x => x.group === g)) console.log(`  ${e.ready ? '[ready]' : '[     ]'} ${e.id.padEnd(11)} ${e.title}${e.usdPerMinute ? `, about $${e.usdPerMinute.toFixed(3)} a minute` : e.id === 'openrouter' ? ', price: by the model (--models)' : e.group === 'key' && e.usdPerMinute === null ? ', price: by your plan' : ''}${e.default ? '   <- default' : ''}\n${' '.repeat(22)}${e.note}${e.ready ? '' : `\n${' '.repeat(22)}missing: ${e.missing}`}`);
    }
    const local = missingModules(['faster_whisper']);
    console.log(`\nWord times for the engines that return only sound: ${local ? 'by letter count (approximate). Better: pip install faster-whisper' : 'faster-whisper on this computer'}\nPick one: node render/voice.mjs --use NAME, or "voice": { "engine": "NAME" } in the spec of a film. Hear them: node render/voice-audition.mjs script.txt --engines edge,none`);
  }
  await bye(0);
}
const useOpt = opt('--use', '');
if (useOpt) {
  let id; try { id = pickEngine(useOpt); } catch (e) { await die(e.message); }
  if (id === 'recording') await die('a recording belongs to one film: put "voice": { "recording": "take.wav" } into its spec');
  const f = path.join(here, '..', '.env'), missing = readiness(id, langOpt || 'ru');
  fs.writeFileSync(f, setEnv(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', 'VOICE_ENGINE', id));
  console.log(`the default voice engine is now ${id} (VOICE_ENGINE in ${f})${missing ? `\nstill missing: ${missing}` : ''}`);
  await bye(0);
}
if (args.includes('--models')) {
  let j; try { j = await (await http('openrouter models', 'https://openrouter.ai/api/v1/models?output_modalities=speech')).json(); } catch (err) { await die(err.message); }
  for (const m of j.data || []) { const pr = m.pricing || {}; console.log(m.id.padEnd(40), pr.completion && +pr.completion ? `per token: in $${(pr.prompt * 1e6).toFixed(2)}/M, audio out $${(pr.completion * 1e6).toFixed(2)}/M` : +pr.prompt ? `$${(pr.prompt * 1e6).toFixed(2)} per million characters` : 'free'); }
  await bye(0);
}
const voicesCfg = JSON.parse(fs.readFileSync(path.join(here, 'voices.json'), 'utf8'));
if (args.includes('--voices')) {
  const next = args[args.indexOf('--voices') + 1], id = pickEngine(engineOpt), e = ENGINES[id];
  try {
    const list = e.voices ? await e.voices(next && !next.startsWith('-') ? next : '') : e.profiles ? Object.entries(voicesCfg.characters).filter(([k]) => !k.startsWith('_')).map(([v, note]) => ({ id: v, note })) : null;
    console.log(list ? list.map(v => `${v.id.padEnd(30)} ${v.note}`).join('\n') : `${id}: ${e.needs}. ${e.note}`);
  } catch (err) { await die(err.message); }
  await bye(0);
}

// ---------------------------------------------------------------- when was every word said
const alignOpt = opt('--align', 'auto'), sttModel = opt('--stt-model', 'openai/whisper-1');
const spend = { tts: 0, stt: 0, calls: 0, chars: 0 };
const mp3Of = f => spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-b:a', '48k', '-f', 'mp3', '-'], { maxBuffer: 1 << 28 }).stdout;
/** Audio files -> the words a recognizer heard in each: [[{ word, start, end }]]. */
async function hear(files, mode, lang, texts = []) {
  if (mode === 'local') {
    const r = spawnSync(python(), [path.join(here, 'align.py'), lang], { input: JSON.stringify(files.map((file, i) => ({ file: path.resolve(file), text: texts[i] || null }))), encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, PYTHONUTF8: '1' } });
    if (r.status) throw new Error(`faster-whisper (render/align.py): ${(r.stderr || '').trim().split('\n').slice(-2).join('\n')}`);
    return JSON.parse(r.stdout);
  }
  const key = keyOf('openrouter'), out = [];
  if (!key) throw new Error('--align whisper needs OPENROUTER_KEY; free and on this computer: pip install faster-whisper, then --align local');
  for (const f of files) {
    const res = await http('openrouter transcription', 'https://openrouter.ai/api/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: sttModel, input_audio: { data: mp3Of(f).toString('base64'), format: 'mp3' }, language: lang, response_format: 'verbose_json', timestamp_granularities: ['word'] }) });
    const j = await res.json(); spend.stt += +(j.usage && j.usage.cost) || 0; out.push(j.words || []);
  }
  return out;
}
const autoAlign = () => missingModules(['faster_whisper']) ? 'letters' : 'local';

const transcribe = opt('--transcribe', '');
if (transcribe) {
  const [out] = args, mode = alignOpt === 'auto' ? autoAlign() : alignOpt;
  if (!out) await die('usage: node voice.mjs --transcribe take.wav voice.txt [--lang ru]');
  if (!fs.existsSync(transcribe)) await die(`${transcribe} does not exist`);
  if (fs.existsSync(out)) await die(`${out} exists: pick another name, so that a script is never overwritten`);
  if (mode === 'letters') await die('a transcription needs a recognizer: pip install faster-whisper (on this computer), or --align whisper (OpenRouter, paid, the audio is sent there)');
  try { const [heard] = await hear([transcribe], mode, langOpt || 'ru'); fs.writeFileSync(out, paragraphs(heard).join('\n\n') + '\n'); console.log(`${out}: ${heard.length} words. Correct the names and the punctuation, then voice it: node voice.mjs ${out} out/voice --recording ${transcribe}`); }
  catch (e) { await die(e.message); }
  await bye(0);
}

// ---------------------------------------------------------------- the run
let engine; try { engine = pickEngine(engineOpt); } catch (e) { await die(e.message); }
const E = ENGINES[engine];
const rate = opt('--rate', /^(edge|openrouter)$/.test(engine) ? '-5%' : '0%'), gap = parseFloat(opt('--gap', '0.45')), sentenceGap = parseFloat(opt('--sentence-gap', '0.22')), maxWords = parseInt(opt('--max-words', '4'), 10);
const noCache = flag('--no-cache'), calibrate = !flag('--no-calibrate');
const fitTo = parseFloat(opt('--fit', '0')) || 0, maxTempo = parseFloat(opt('--max-tempo', '1.10')), maxPause = parseFloat(opt('--max-pause', '0.35'));
const minGap = Math.min(gap, parseFloat(opt('--min-gap', '0.30'))), minSentenceGap = Math.min(sentenceGap, parseFloat(opt('--min-sentence-gap', '0.15'))), takesDir = opt('--takes', '');
const voiceOpt = opt('--voice', ''), modelOpt = opt('--model', ''), styleOpt = opt('--style', ''), profileName = opt('--profile', 'default');
const maxCost = parseFloat(opt('--max-cost', '0.25')), maxChars = parseInt(opt('--max-chars', '5000'), 10);
const [scriptFile, outBase] = args;
if (!scriptFile || !outBase) await die('usage: node voice.mjs <script.txt> <out-base> [--engine NAME] [--voice NAME] [--rate -5%] [--gap 0.45]\n       node voice.mjs --engines        the voices you can pick from');
if (!fs.existsSync(scriptFile)) await die(`${scriptFile} does not exist`);
if (!['auto', 'local', 'whisper', 'letters'].includes(alignOpt)) await die(`--align ${alignOpt}: use local, whisper or letters`);

const phrasesIn = fs.readFileSync(scriptFile, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n\s*\r?\n/).map(p => p.replace(/\s*\r?\n\s*/g, ' ').trim()).filter(p => wordsOf(p).length);
if (!phrasesIn.length) await die('the script is empty');
const phrases = phrasesIn.map(plain);                             // what is written on the screen; the stress marks (з+амок) go only to the engines that read them
const lang = langOpt || (/[а-яё]/i.test(phrases.join(' ')) ? 'ru' : 'en');
if (E.langs && !E.langs.includes(lang)) await die(`${engine} speaks ${E.langs.join(', ')}, the script is ${lang}`);
const sentencesOf = p => p.split(/(?<=[.!?…])\s+/).filter(s => wordsOf(s).length);

// the voice: what is asked for on the command line, else the profile in voices.json (a kind of voice, not a name written into the code), else the engine's own
const profile = E.profiles ? voicesCfg.profiles[profileName] : null, dflt = E.defaults(lang);
if (E.profiles && !profile) await die(`unknown voice profile "${profileName}". The profiles in voices.json: ${Object.keys(voicesCfg.profiles).join(', ')}`);
const voice = voiceOpt || (profile ? profile.voice : dflt.voice), style = styleOpt || (profile && profile.style) || '';
const model = modelOpt || (engine === 'openrouter' ? profile.model || voicesCfg.openrouter.model : dflt.model);
if (!voice && ['edge', 'piper'].includes(engine)) await die(`${engine} has no default voice for "${lang}": give --voice (node render/voice.mjs --voices ${lang} --engine ${engine})`);
const alignMode = alignOpt !== 'auto' ? alignOpt : E.align || (E.exact ? 'letters' : autoAlign());
const o = { voice, model, style, rate, lang };

const cacheDir = outBase + '.cache';
fs.mkdirSync(cacheDir, { recursive: true });
const sha = (...x) => crypto.createHash('sha1').update(x.join('\u0001')).digest('hex').slice(0, 16);
const keyWith = (al, text) => sha(engine, voice, model, rate, style, al, lang, text);
const baseOf = text => path.join(cacheDir, keyWith(alignMode, text));
const audioOf = base => ['.wav', '.mp3'].map(e => base + e).find(f => fs.existsSync(f));
const wordsFile = base => base + '.words.json';
const fresh = new Set();                                          // the files this run has made: with --no-cache nothing else counts as cached
const has = f => f && fs.existsSync(f) && (!noCache || fresh.has(f));
const save = (f, data) => { fs.writeFileSync(f, data); fresh.add(f); };

// attach to every word the punctuation that follows it in the script, by walking the text
function withPunct(text, words) {
  let cur = 0;
  return words.map(w => {
    const at = text.toLowerCase().indexOf(w.word.toLowerCase().replace(/[.,;:!?…]+$/g, ''), cur);
    if (at < 0) return { ...w, punct: '' };
    cur = at + w.word.length;
    const m = /^[»")\]]*([.,;:!?…—–]+)?/.exec(text.slice(cur));
    return { ...w, punct: m && m[1] || '' };
  });
}

// subtitle groups: break after sentence-ending punctuation, after a comma once the group has 2+ words, and at maxWords
function groupsOf(words, i0) {
  const groups = []; let start = 0;
  for (let i = 0; i < words.length; i++) {
    const n = i - start + 1, p = words[i].punct, last = i === words.length - 1;
    if (last || n >= maxWords || /[.!?…]/.test(p) || (/[,;:—–]/.test(p) && n >= 2)) { groups.push({ a: start, b: i + 1 }); start = i + 1; }
  }
  // a one-word tail looks bad: merge it back unless that would make the group too long
  if (groups.length > 1 && groups[groups.length - 1].b - groups[groups.length - 1].a === 1 && groups[groups.length - 2].b - groups[groups.length - 2].a < maxWords + 1) { const l = groups.pop(); groups[groups.length - 1].b = l.b; }
  return groups.map(g => ({ text: words.slice(g.a, g.b).map(w => w.word + w.punct).join(' '), start: words[g.a].start, end: words[g.b - 1].end, words: [i0 + g.a, i0 + g.b] }));
}

/** Word times for takes that came without them: [{ base, audio, text }] -> <base>.words.json. */
async function timeWords(items, noise) {
  if (!items.length) return;
  const heard = alignMode === 'letters' ? [] : await hear(items.map(i => i.audio), alignMode, lang, engine === 'recording' ? [] : items.map(i => i.text));
  items.forEach((it, i) => {
    const gaps = silences(it.audio, { noise }), span = speechSpan(it.audio, gaps);
    let words = heard[i] ? fromHeard(it.text, heard[i], span, { reach: engine === 'recording' ? 0.6 : Infinity, gaps }) : null;
    if (heard[i] && !words) {
      if (engine === 'recording') throw new Error(`the recording does not say what ${scriptFile} says. Heard: "${heard[i].map(w => w.word).join(' ').slice(0, 120)}...". Make the script from the recording: node voice.mjs --transcribe take.wav voice.txt`);
      console.warn(`  (the transcription of "${it.text.slice(0, 40)}..." does not match the script: word times are spread by letter count)`);
    }
    save(wordsFile(it.base), JSON.stringify(words || spread(it.text, span, gaps)));
  });
}

// Each phrase is synthesized sentence by sentence. A service pads every file with silence and pauses about a second after each full stop:
// far too slow for a short film. Each sentence is cut to its first and last word (plus a breath), and the pauses are ours.
const LEAD = 0.04, TAIL = 0.14;
const pieces = [];                                                // { wav, d, words (times local to the piece, each with its phrase), last: the phrase's last sentence }
let NOISE = -40;                                                  // what counts as silence, dB

async function buildSpeech() {
  const spoken = phrasesIn.flatMap((p, k) => sentencesOf(p).map((s, i, all) => ({ text: E.stress ? s : plain(s), show: plain(s), phrase: k, last: i === all.length - 1 })));
  for (const s of spoken) s.base = baseOf(s.text);
  if (takesDir) {                                                 // takes from another run (an audition): the audio only, the words are redone here
    if (!fs.existsSync(takesDir)) throw new Error(`--takes: ${takesDir} does not exist`);
    let taken = 0;
    for (const s of spoken) if (!audioOf(s.base)) for (const al of new Set([alignMode, 'whisper', 'local', 'letters'])) {
      const src = audioOf(path.join(takesDir, keyWith(al, s.text)));
      if (!src) continue;
      fs.copyFileSync(src, s.base + path.extname(src)); fresh.add(s.base + path.extname(src));
      const wj = src.replace(/\.(wav|mp3)$/, '.words.json'); if (al === alignMode && fs.existsSync(wj)) { fs.copyFileSync(wj, wordsFile(s.base)); fresh.add(wordsFile(s.base)); }
      taken++; break;
    }
    console.log(`takes: ${taken} sentence(s) taken from ${takesDir}`);
  }
  // the audio is paid for once; its word times can be redone from it (only a transcription is paid again)
  const todo = [...new Map(spoken.filter(s => !has(audioOf(s.base))).map(s => [s.base, s])).values()];
  const untimed = [...new Map(spoken.filter(s => !has(audioOf(s.base)) || !has(wordsFile(s.base))).map(s => [s.base, s])).values()];
  if (todo.length) { const missing = readiness(engine, lang, o); if (missing) throw new Error(`${engine} is not ready, missing: ${missing}\nThe other voices: node render/voice.mjs --engines`); }

  // ---- guard: what the run will cost, before it spends anything
  const chars = todo.reduce((s, x) => s + x.text.length, 0), estStt = alignMode === 'whisper' && !E.exact ? untimed.reduce((s, x) => s + estSeconds(x.text.length) * 0.0001, 0) : 0;
  if (E.prepare && todo.length) await E.prepare(o);
  const usd = t => E.usd(t.length, model), each = todo.map(s => usd(s.text)), byPlan = each.some(x => x === null), est = each.reduce((a, b) => a + (b || 0), 0) + estStt;
  if (E.group === 'key' || est) {
    console.log(`${engine}${model ? ' ' + model : ''}, voice ${voice || '(the first of the account)'}${profile && !voiceOpt ? ` (profile ${profileName}: ${profile.status.split(' (')[0].split(';')[0]})` : ''}${style ? `, style "${style}"` : ''}: ${todo.length} sentence(s) to synthesize (${chars} characters), the rest is cached; ${byPlan ? `billed by your plan (limit ${maxChars} characters)${estStt ? `, the transcription about $${estStt.toFixed(4)}` : ''}` : `estimated cost $${est.toFixed(4)} (limit $${maxCost})`}`);
    if (est > maxCost) await die(`the estimate $${est.toFixed(4)} is above --max-cost $${maxCost}: nothing was spent. Raise --max-cost to go on.`, 3);
    if (byPlan && chars > maxChars) await die(`${chars} characters is above --max-chars ${maxChars}: nothing was sent. Raise --max-chars to go on.`, 3);
  }

  const drop = s => { for (const f of [s.base + '.wav', s.base + '.mp3', wordsFile(s.base)]) fs.rmSync(f, { force: true }); };   // a take and its word times are one thing
  if (E.batch) {
    todo.forEach(drop);
    if (todo.length) await E.batch(todo.map(s => ({ text: s.text, base: s.base })), o);
    for (const s of todo) { fresh.add(audioOf(s.base)); if (fs.existsSync(wordsFile(s.base))) fresh.add(wordsFile(s.base)); }
  } else if (todo.length) {
    const so = { ...o, voice: E.resolveVoice ? await E.resolveVoice(voice) : voice };
    for (const s of todo) {
      const r = await E.speak(s.text, so);
      drop(s); save(s.base + r.ext, r.audio); if (r.words) save(wordsFile(s.base), JSON.stringify(r.words));
      spend.tts += usd(s.text) || 0; spend.calls++; spend.chars += s.text.length;
    }
  }
  await timeWords(untimed.filter(s => !has(wordsFile(s.base))).map(s => ({ base: s.base, audio: audioOf(s.base), text: s.show })), NOISE);

  for (const s of spoken) {
    const audio = audioOf(s.base); let ws = withPunct(s.show, JSON.parse(fs.readFileSync(wordsFile(s.base), 'utf8')));
    // Edge's word offsets run about 0.16 s ahead of its audio (measured), which would put the subtitles before the voice: every sentence is re-timed to its sound
    if (calibrate && engine === 'edge' && !ws[0].approx) { const delta = Math.max(-0.05, Math.min(0.4, speechSpan(audio, silences(audio, { noise: -38, min: 0.04 })).start - ws[0].start)); ws = ws.map(w => ({ ...w, start: +(w.start + delta).toFixed(3), end: +(w.end + delta).toFixed(3) })); }
    const cutA = Math.max(0, ws[0].start - LEAD), d = ws[ws.length - 1].end + TAIL - cutA, wav = path.join(cacheDir, `piece-${pieces.length}.wav`);
    ffmpeg('-i', audio, '-ss', cutA.toFixed(3), '-t', d.toFixed(3), '-ar', '48000', '-ac', '1', wav);
    pieces.push({ wav, d: duration(wav), words: ws.map(w => ({ ...w, phrase: s.phrase, start: w.start - cutA, end: w.end - cutA })), last: s.last });
  }
}

// a recording stays in one piece: its own pace, breaths and room; only the ends are trimmed
async function buildRecording() {
  if (!recordingOpt) throw new Error('--engine recording needs the audio: --recording take.wav');
  if (!fs.existsSync(recordingOpt)) throw new Error(`${recordingOpt} does not exist`);
  const text = phrases.join(' '), base = path.join(cacheDir, 'rec-' + sha(fs.readFileSync(recordingOpt).toString('latin1'), alignMode, lang, text)), audio = base + '.wav';
  if (!has(audio)) { ffmpeg('-i', recordingOpt, '-ar', '48000', '-ac', '1', audio); fresh.add(audio); }
  NOISE = quietLevel(audio);
  if (!has(wordsFile(base))) {
    const est = alignMode === 'whisper' ? duration(audio) * 0.0001 : 0;
    if (est > maxCost) await die(`the transcription is estimated at $${est.toFixed(4)}, above --max-cost $${maxCost}: nothing was spent.`, 3);
    if (alignMode === 'letters') console.warn('warn  no recognizer: the word times of the recording are guessed from its pauses. For exact ones: pip install faster-whisper');
    await timeWords([{ base, audio, text }], NOISE);
  }
  const ws = withPunct(text, JSON.parse(fs.readFileSync(wordsFile(base), 'utf8'))), owner = phrases.flatMap((p, k) => wordsOf(p).map(() => k));
  const cutA = Math.max(0, ws[0].start - LEAD), d = ws[ws.length - 1].end + TAIL - cutA, wav = path.join(cacheDir, 'piece-0.wav');
  ffmpeg('-i', audio, '-ss', cutA.toFixed(3), '-t', d.toFixed(3), '-ar', '48000', '-ac', '1', wav);
  pieces.push({ wav, d: duration(wav), words: ws.map((w, i) => ({ ...w, phrase: owner[i], start: w.start - cutA, end: w.end - cutA })), last: true });
}
try { await (engine === 'recording' ? buildRecording() : buildSpeech()); } catch (e) { await die(e.message); }

// ---------------------------------------------------------------- fit: no longer than --fit, losing as little as possible
const gapAfter = (i, g, sg) => i === pieces.length - 1 ? 0 : pieces[i].last ? g : sg;
const lengthWith = (g, sg) => pieces.reduce((t, p, i) => t + p.d + gapAfter(i, g, sg), 0);
const remap = (p, fn) => { p.words = p.words.map(w => ({ ...w, start: fn(w.start), end: Math.max(fn(w.start) + 0.02, fn(w.end)) })); };
// (1) a pause inside a sentence longer than max keeps max of itself (half at each side) and loses its middle
function squeezePauses(p, max) {
  const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', p.wav, '-af', `silencedetect=noise=${NOISE}dB:d=${max}`, '-f', 'null', '-']).stderr.toString();
  const st = [...t.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => +m[1]), en = [...t.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  const cuts = st.map((a, i) => [a, en[i]]).filter(([a, b]) => b !== undefined && a > LEAD + 0.02 && b < p.d - TAIL + 0.02 && b - a > max).map(([a, b]) => [a + max / 2, b - max / 2]);
  if (!cuts.length) return 0;
  const keep = []; let at = 0; for (const [a, b] of cuts) { keep.push([at, a]); at = b; } keep.push([at, p.d]);
  const out = p.wav.replace(/\.wav$/, '-sq.wav'), before = p.d;
  const fc = keep.map(([a, b], i) => `[0]atrim=start=${a.toFixed(4)}:end=${b.toFixed(4)},asetpts=PTS-STARTPTS[k${i}]`).join(';') + ';' + keep.map((_, i) => `[k${i}]`).join('') + `concat=n=${keep.length}:v=0:a=1[o]`;
  ffmpeg('-i', p.wav, '-filter_complex', fc, '-map', '[o]', '-ar', '48000', '-ac', '1', out);
  remap(p, x => { let r = 0; for (const [a, b] of cuts) { if (x >= b) r += b - a; else if (x > a) return a - r; } return x - r; });
  p.wav = out; p.d = duration(out);
  return before - p.d;
}
// (3) the speech faster, the pitch kept: Rubber Band when this ffmpeg has it, else atempo (WSOLA)
const hasRubberband = /rubberband/.test(spawnSync('ffmpeg', ['-hide_banner', '-filters']).stdout.toString());
function speedUp(p, tempo) {
  const out = p.wav.replace(/\.wav$/, '-t.wav'), before = p.d;
  ffmpeg('-i', p.wav, '-af', hasRubberband ? `rubberband=tempo=${tempo.toFixed(4)}:transients=mixed` : `atempo=${tempo.toFixed(4)}`, '-ar', '48000', '-ac', '1', out);
  p.wav = out; p.d = duration(out);
  const k = p.d / before; remap(p, x => x * k);
}
let G = gap, SG = sentenceGap, tempo = 1;
const natural = lengthWith(G, SG), fitLog = [];
if (fitTo && natural > fitTo + 0.05) {
  const saved = pieces.reduce((s, p) => s + squeezePauses(p, maxPause), 0);
  if (saved > 0.05) fitLog.push(`pauses inside sentences cut to ${maxPause} s: -${saved.toFixed(1)} s`);
  let over = lengthWith(G, SG) - fitTo;
  if (over > 0.05) {
    const inner = pieces.slice(0, -1), nG = inner.filter(p => p.last).length, nS = inner.length - nG;
    const room = (G - minGap) * nG + (SG - minSentenceGap) * nS, q = room > 0 ? Math.min(1, over / room) : 0;
    if (q > 0) { const was = [G, SG]; G = +(G - (G - minGap) * q).toFixed(3); SG = +(SG - (SG - minSentenceGap) * q).toFixed(3); fitLog.push(`pauses between phrases ${was[0]} -> ${G} s, between sentences ${was[1]} -> ${SG} s: -${(room * q).toFixed(1)} s`); }
  }
  over = lengthWith(G, SG) - fitTo;
  if (over > 0.05) {
    const speech = pieces.reduce((s, p) => s + p.d, 0), before = lengthWith(G, SG);
    tempo = Math.min(maxTempo, speech / (speech - over));
    pieces.forEach(p => speedUp(p, tempo));
    fitLog.push(`speech ${((tempo - 1) * 100).toFixed(0)}% faster (${hasRubberband ? 'Rubber Band' : 'atempo'}, pitch kept): -${(before - lengthWith(G, SG)).toFixed(1)} s`);
  }
}

// ---------------------------------------------------------------- lay the pieces on the clock
const allWords = [], outPhrases = []; let clock = 0;
pieces.forEach((p, i) => {
  p.words.forEach(w => allWords.push({ ...w, start: +(w.start + clock).toFixed(3), end: +(w.end + clock).toFixed(3), phrase: w.phrase }));
  p.gapAfter = +gapAfter(i, G, SG).toFixed(3);
  clock += p.d + p.gapAfter;
});
for (let k = 0; k < phrases.length; k++) {
  const i0 = allWords.findIndex(w => w.phrase === k), own = allWords.filter(w => w.phrase === k), next = allWords[i0 + own.length];
  outPhrases.push({ text: phrases[k], start: +Math.max(0, own[0].start - LEAD).toFixed(3), end: +Math.min(own[own.length - 1].end + TAIL, next ? Math.max(own[own.length - 1].end, next.start) : Infinity).toFixed(3), words: [i0, i0 + own.length], groups: groupsOf(own, i0) });
}

// join: piece, silence, piece, ...; 48 kHz mono
const list = path.join(cacheDir, 'concat.txt'), abs = f => path.resolve(f).replace(/\\/g, '/');   // concat reads paths relative to the list file: make them absolute
const silence = g => { const f = path.join(cacheDir, `silence-${g}.wav`); if (!fs.existsSync(f)) ffmpeg('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(g), f); return f; };
fs.writeFileSync(list, pieces.map(p => `file '${abs(p.wav)}'` + (p.gapAfter ? `\nfile '${abs(silence(p.gapAfter))}'` : '')).join('\n'));
ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', outBase + '.wav');
fs.writeFileSync(outBase + '.words.json', JSON.stringify(allWords, null, 0));
fs.writeFileSync(outBase + '.phrases.json', JSON.stringify(outPhrases, null, 1));

// ---------------------------------------------------------------- report
const total = duration(outBase + '.wav');
console.log(`${outBase}.wav  ${total.toFixed(1)} s, ${allWords.length} words, ${(allWords.length / total).toFixed(2)} words/s overall; engine ${engine}${voice ? ', voice ' + voice : ''}${engine === 'edge' ? ', rate ' + rate : ''}`);
console.log('phrase  start   end    words  w/s   text');
outPhrases.forEach((p, k) => {
  const n = p.words[1] - p.words[0];
  console.log(`${String(k + 1).padStart(4)}  ${p.start.toFixed(2).padStart(6)} ${p.end.toFixed(2).padStart(6)}  ${String(n).padStart(4)}  ${(n / (p.end - p.start)).toFixed(2)}  ${p.text.length > 70 ? p.text.slice(0, 67) + '...' : p.text}`);
});
if (fitTo) {
  if (!fitLog.length) console.log(`fit ${fitTo} s: the voice already fits (${natural.toFixed(1)} s), nothing changed`);
  else console.log(`fit ${fitTo} s: ${natural.toFixed(1)} s -> ${total.toFixed(1)} s\n${fitLog.map(l => '  ' + l).join('\n')}`);
  const left = total - fitTo;
  if (left > 0.05) {
    const wps = allWords.length / total, rank = outPhrases.map((p, k) => ({ k, s: p.end - p.start, n: p.words[1] - p.words[0] })).sort((a, b) => b.s - a.s).slice(0, 3);
    console.log(`warn  the voice does not fit ${fitTo} s even at the limits (tempo x${maxTempo}, pauses ${minGap}/${minSentenceGap} s): ${left.toFixed(1)} s over, about ${Math.ceil(left * wps)} words at ${wps.toFixed(2)} words/s`);
    console.log(`      -> shorten the text and voice it again; the longest phrases: ${rank.map(r => `${r.k + 1} (${r.s.toFixed(1)} s, ${r.n} words)`).join(', ')}`);
  }
}
if (allWords.some(w => w.approx)) console.log(`note: ${allWords.filter(w => w.approx).length} of ${allWords.length} word times are approximate (spread by letter count)`);
if ((E.group === 'key' && spend.calls) || spend.stt) {
  const ledger = path.join(cacheDir, 'spend.json'), prev = fs.existsSync(ledger) ? JSON.parse(fs.readFileSync(ledger, 'utf8')) : [];
  prev.push({ at: new Date().toISOString(), engine, model, voice, style, calls: spend.calls, chars: spend.chars, tts_estimated_usd: +spend.tts.toFixed(5), stt_usd: +spend.stt.toFixed(5) });
  fs.writeFileSync(ledger, JSON.stringify(prev, null, 1));
  console.log(`spent this run: speech ${spend.calls && E.usd(1000, model) === null ? 'billed by your plan' : `about $${spend.tts.toFixed(4)} (estimated from the price list)`} + transcription $${spend.stt.toFixed(4)} (reported by the API), ${spend.calls} call(s), ${spend.chars} characters`);
}
