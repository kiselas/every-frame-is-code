// The voice engines and the word times, without a network, a model or a key.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES, GROUPS, charsToWords, edgeError, keyOf, pickEngine, plain, setEnv, speedOf, wav, wordsOf } from '../../render/voice-engines.mjs';
import { alignToScript, fromHeard, paragraphs, spread } from '../../render/voice-align.mjs';

const res = (body, type = 'application/json', status = 200) => new Response(typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body), { status, headers: { 'content-type': type } });
/** Run fn with a fake network: `answers` are given in order, the requests are returned. */
async function offline(env, answers, fn) {
  const seen = [], real = globalThis.fetch, old = {};
  for (const [k, v] of Object.entries(env)) { old[k] = process.env[k]; process.env[k] = v; }
  globalThis.fetch = async (url, init = {}) => { seen.push({ url: String(url), headers: init.headers || {}, body: init.body }); return answers.shift(); };
  try { return { value: await fn(), seen }; }
  finally { globalThis.fetch = real; for (const k of Object.keys(env)) if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }
}

test('every engine is complete: a group, a way to speak, defaults, a price', () => {
  for (const [id, e] of Object.entries(ENGINES)) {
    assert.ok(GROUPS[e.group], id); assert.ok(e.title && e.needs && e.note, id);
    assert.ok(id === 'recording' || e.speak || e.batch, id); assert.equal(typeof e.usd, 'function', id);
    const d = e.defaults('en'); assert.equal(typeof d.voice, 'string', id); assert.equal(typeof d.model, 'string', id);
    assert.ok(e.ready || e.keys, `${id} can say whether it is ready`);
    if (e.group === 'local') assert.equal(e.sends, null, id);
  }
});

test('the engine: asked for, then VOICE_ENGINE, then edge; an unknown one is an error', () => {
  assert.equal(pickEngine('', {}), 'edge');
  assert.equal(pickEngine('', { VOICE_ENGINE: 'gemini' }), 'gemini');
  assert.equal(pickEngine('none', { VOICE_ENGINE: 'gemini' }), 'none');
  assert.throws(() => pickEngine('polly', {}), /unknown engine "polly".*elevenlabs/);
  assert.throws(() => pickEngine('constructor', {}), /unknown engine/);
  assert.equal(keyOf('openrouter', { OPENROUTER_API_KEY: 'b' }), 'b');
});

test('setEnv changes one line and keeps the rest', () => {
  assert.equal(setEnv('', 'VOICE_ENGINE', 'none'), 'VOICE_ENGINE=none\n');
  assert.equal(setEnv('A=1', 'VOICE_ENGINE', 'none'), 'A=1\nVOICE_ENGINE=none\n');
  assert.equal(setEnv('# x\nVOICE_ENGINE=\nKEY=$&secret\n', 'VOICE_ENGINE', 'edge'), '# x\nVOICE_ENGINE=edge\nKEY=$&secret\n');
});

test('stress marks go to the engines that read them, not to the screen', () => {
  assert.equal(plain('Старый з+амок, +утро и «+осень»'), 'Старый замок, утро и «осень»');
  assert.equal(plain('2 + 2, C++ и a+b'), '2 + 2, C++ и a+b');
  assert.ok(ENGINES.yandex.stress && ENGINES.tera.stress && !ENGINES.edge.stress);
});

test('the rate in percent', () => {
  assert.equal(speedOf('-5%'), .95); assert.equal(speedOf('+10%'), 1.1); assert.equal(speedOf(''), 1);
  assert.throws(() => speedOf('fast'), /must look like/);
});

test('gemini: the text is read as it is, the style goes apart, the key only into a header', async () => {
  const sound = wav(Buffer.alloc(480), 24000);
  const { value, seen } = await offline({ GEMINI_API_KEY: 'k1' }, [res({ steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'audio', data: sound.toString('base64') }] }] })],
    () => ENGINES.gemini.speak('Раз, два.', { voice: 'Kore', model: 'gemini-3.8-flash-tts', style: 'calm' }));
  assert.deepEqual(value.audio, sound); assert.equal(value.ext, '.wav');
  const b = JSON.parse(seen[0].body);
  assert.equal(b.input[0].content[0].text, 'Раз, два.'); assert.equal(b.input[0].content[0].annotations[0].style, 'calm');
  assert.equal(b.generation_config.speech_config[0].voice, 'Kore');
  assert.equal(seen[0].headers['x-goog-api-key'], 'k1'); assert.ok(!seen[0].url.includes('k1'));
});

test('elevenlabs: times of characters become times of words; a voice is found by its name', async () => {
  const text = 'Раз, два!', chars = [...text], at = chars.map((_, i) => i / 10);
  const { value, seen } = await offline({ ELEVENLABS_API_KEY: 'k2' }, [res({ audio_base64: Buffer.from('mp3').toString('base64'), alignment: { characters: chars, character_start_times_seconds: at, character_end_times_seconds: at.map(t => t + .1) } })],
    () => ENGINES.elevenlabs.speak(text, { voice: 'abc', model: 'eleven_multilingual_v2', rate: '-50%' }));
  assert.deepEqual(value.words, [{ word: 'Раз', start: 0, end: .3 }, { word: 'два', start: .5, end: .8 }]);
  assert.equal(JSON.parse(seen[0].body).voice_settings.speed, .7, 'the service takes 0.7-1.2');
  assert.match(seen[0].url, /\/abc\/with-timestamps\?/);
  const { value: id } = await offline({ ELEVENLABS_API_KEY: 'k2' }, [res({ voices: [{ voice_id: 'v1', name: 'Anna' }, { voice_id: 'v2', name: 'Boris - deep' }] })], () => ENGINES.elevenlabs.resolveVoice('boris'));
  assert.equal(id, 'v2');
});

test('yandex: a form, raw samples wrapped into a wav', async () => {
  const { value, seen } = await offline({ YANDEX_API_KEY: 'k3' }, [res(new Uint8Array(960), 'audio/x-pcm')], () => ENGINES.yandex.speak('з+амок', { voice: 'ermil', rate: '-5%', style: 'good' }));
  assert.equal(value.audio.readUInt32LE(24), 48000); assert.equal(value.audio.length, 44 + 960);
  const f = new URLSearchParams(seen[0].body);
  assert.deepEqual([f.get('text'), f.get('voice'), f.get('emotion'), f.get('speed'), f.get('format')], ['з+амок', 'ermil', 'good', '0.95', 'lpcm']);
  assert.equal(seen[0].headers.Authorization, 'Api-Key k3');
});

test('server: any address, a key only when there is one; free only on this computer', async () => {
  const env = { VOICE_SERVER_URL: 'http://127.0.0.1:9/v1/' };
  const { seen } = await offline(env, [res(new Uint8Array([1, 2, 3]), 'audio/mpeg')], async () => { assert.equal(ENGINES.server.usd(100), 0); return ENGINES.server.speak('Hi.', { voice: 'a', model: 'm', rate: '0%' }); });
  assert.equal(seen[0].url, 'http://127.0.0.1:9/v1/audio/speech'); assert.equal(seen[0].headers.Authorization, undefined);
  await offline({ VOICE_SERVER_URL: 'https://localhost.example.com/v1' }, [], async () => assert.equal(ENGINES.server.usd(100), null));
});

test('a refused request says why and never shows the key; an overload is tried again', async () => {
  await assert.rejects(offline({ GEMINI_API_KEY: 'very-secret' }, [res('bad key', 'text/plain', 403)], () => ENGINES.gemini.speak('a', {})), e => /gemini 403: bad key/.test(e.message) && !/very-secret/.test(e.message));
  await assert.rejects(offline({ ELEVENLABS_API_KEY: 'k' }, [res('<!doctype html>', 'text/html')], () => ENGINES.elevenlabs.speak('a', { voice: 'x', rate: '' })), /a web page came back.*network or region/);
  const again = new Response('busy', { status: 429, headers: { 'retry-after': '0.01' } });
  const { seen } = await offline({ YANDEX_API_KEY: 'k' }, [again, res(new Uint8Array(4), 'audio/x-pcm')], () => ENGINES.yandex.speak('a', { voice: 'x', rate: '' }));
  assert.equal(seen.length, 2);
});

test('none: silence at a reading pace, a time for every word', async () => {
  const text = 'Раз, два — три.', r = await ENGINES.none.speak(text, { rate: '0%' });
  assert.deepEqual(r.words.map(w => w.word), ['Раз', 'два', 'три']);
  r.words.reduce((t, w) => { assert.ok(w.start >= t && w.end > w.start); return w.end; }, 0);
  assert.ok((r.audio.length - 44) / 2 / 24000 > r.words[2].end); assert.ok(r.audio.subarray(44).every(b => b === 0));
});

test('charsToWords: the pause after a comma is not a part of the word', () => {
  const w = charsToWords({ characters: [...'a, b'], character_start_times_seconds: [0, .1, .5, .6], character_end_times_seconds: [.1, .5, .6, .7] });
  assert.deepEqual(w, [{ word: 'a', start: 0, end: .1 }, { word: 'b', start: .6, end: .7 }]);
});

test('spread: pauses of the sound are put on the punctuation', () => {
  const w = spread('Один капучино, пожалуйста.', { start: .1, end: 2 }, [[0, .1], [1, 1.4]]);
  assert.equal(w[0].start, .1); assert.equal(w[1].end, 1); assert.equal(w[2].start, 1.4); assert.equal(w[2].end, 2);
  assert.ok(w.every(x => x.approx));
  const none = spread('Раз два', { start: 0, end: 1 }, [[.3, .4]]);         // a pause with no mark to put it on
  assert.equal(none.length, 2); assert.equal(none[1].end, 1);
});

test('fromHeard: the edges are the edges of the sound, no word starts inside a silence', () => {
  const heard = [{ word: 'Привет', start: .3, end: .6 }, { word: 'мир', start: .7, end: 1.2 }, { word: 'друзья', start: 1.2, end: 1.8 }];
  const w = fromHeard('Привет, мир. Друзья!', heard, { start: .1, end: 2 }, { gaps: [[.62, .8]] });
  assert.equal(w[0].start, .1, 'or the take would lose its first sound'); assert.equal(w[1].start, .8); assert.equal(w[2].end, 2);
  assert.equal(fromHeard('Привет, мир. Друзья!', heard, { start: 0, end: 9 }, { reach: .6 })[2].end, 1.8, 'a cough at the end of a recording is not the last word');
  assert.equal(fromHeard('Совсем другой текст здесь', heard, { start: 0, end: 2 }), null);
  assert.equal(alignToScript(['a1', 'b2'], []), null);
});

test('paragraphs: a pause after a sentence starts a new one', () => {
  const w = (word, start, end) => ({ word, start, end });
  assert.deepEqual(paragraphs([w('Раз,', 0, .3), w('два.', 1, 1.3), w('Три.', 1.4, 1.7), w('Четыре', 2.5, 2.8)]), ['Раз, два. Три.', 'Четыре']);
});

test('edgeError: the reason, not the noise after it', () => {
  assert.match(edgeError("Traceback (most recent call last):\n  File \"x\"\naiohttp.client_exceptions.WSServerHandshakeError: 403, message='Invalid'\nRuntimeError: Event loop is closed\n"), /WSServerHandshakeError: 403/);
  assert.match(edgeError('Traceback\nedge_tts.exceptions.NoAudioReceived: nothing\nRuntimeError: Event loop is closed'), /NoAudioReceived/);
  assert.equal(wordsOf('раз — два').length, 2);
});
