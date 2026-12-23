// voice.mjs end to end, offline: a voice server on this computer, no voice at all, a recording, the guards. Needs ffmpeg.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wav } from '../voice-engines.mjs';

const render = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-check-'));
const at = f => path.join(tmp, f), json = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
// "speech": a tone for every word, a pause after every comma, a third of a second of air around, like the real services
const RATE = 24000;
function say(text) {
  const parts = [Buffer.alloc(RATE * .3 * 2)];
  for (const w of text.split(/\s+/)) {
    const n = Math.round(RATE * w.length * .05), b = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(9000 * Math.sin(i * .05)), i * 2);
    parts.push(b, Buffer.alloc(/[,;]$/.test(w) ? RATE * .5 * 2 : 0));
  }
  return wav(Buffer.concat([...parts, Buffer.alloc(RATE * .3 * 2)]), RATE);
}
const asked = [], server = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { const j = JSON.parse(b); asked.push({ ...j, auth: q.headers.authorization }); r.setHeader('content-type', 'audio/wav'); r.end(say(j.input)); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
// a clean environment: the keys and the engine of whoever runs the check must not matter (values that are set win over .env)
const env = { ...process.env, VOICE_ENGINE: 'server', VOICE_SERVER_URL: `http://127.0.0.1:${server.address().port}/v1`, VOICE_SERVER_KEY: 'token', VOICE_SERVER_MODEL: 'm1', VOICE_SERVER_VOICE: 'v1' };
const run = (...a) => new Promise(res => { const p = spawn(process.execPath, [path.join(render, 'voice.mjs'), ...a], { env }); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => res({ code, out })); });
const seconds = f => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', at(f)]).stdout;
const ok = r => { assert.equal(r.code, 0, r.out); return r; };
/** The three files agree with each other and with the sound. */
function sane(base, words) {
  const w = json(base + '.words.json'), p = json(base + '.phrases.json'), d = seconds(base + '.wav');
  assert.deepEqual(w.map(x => x.word), words); w.reduce((t, x) => { assert.ok(x.start >= t - 1e-6 && x.end > x.start, `${base}: ${x.word}`); return x.end; }, 0);
  assert.ok(w[w.length - 1].end <= d + .01); assert.equal(p[p.length - 1].words[1], w.length);
  for (const x of p) assert.equal(x.groups.map(g => g.text).join(' ').replace(/[^\p{L} ]/gu, ''), x.text.replace(/ — /g, ' ').replace(/[^\p{L} ]/gu, ''));
  return { w, p, d };
}
const words = ['Раз', 'два', 'Три', 'Старый', 'замок', 'тихо'];
try {
  fs.writeFileSync(at('s.txt'), 'Раз, два. Три!\n\nСтарый з+амок — тихо.\n');

  ok(await run(at('s.txt'), at('srv'), '--align', 'letters'));
  assert.deepEqual(asked.map(a => a.input), ['Раз, два.', 'Три!', 'Старый замок — тихо.'], 'a sentence at a time, without the stress marks');
  assert.equal(asked[0].auth, 'Bearer token'); assert.equal(asked[0].voice, 'v1'); assert.equal(asked[0].model, 'm1');
  const srv = sane('srv', words);
  assert.ok(srv.w[1].start - srv.w[0].end > .4, 'the pause of the sound is after the comma');
  assert.equal(srv.p[1].text, 'Старый замок — тихо.');
  console.log('  ok  a voice server: sentences, a token, pauses');

  fs.writeFileSync(at('s.txt'), 'Раз, два. Четыре!\n\nСтарый з+амок — тихо.\n');
  ok(await run(at('s.txt'), at('srv'), '--align', 'letters'));
  assert.deepEqual(asked.slice(3).map(a => a.input), ['Четыре!'], 'only the changed sentence is synthesized again');
  ok(await run(at('s.txt'), at('srv'), '--align', 'letters', '--no-cache')); assert.equal(asked.length, 7);
  console.log('  ok  the cache');

  const none = ok(await run(at('s.txt'), at('none'), '--engine', 'none')); assert.ok(!/approximate/.test(none.out));
  const nd = sane('none', words.with(2, 'Четыре'));
  const peak = /max_volume: (-?[\d.inf]+)/.exec(spawnSync('ffmpeg', ['-hide_banner', '-i', at('none.wav'), '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString())[1];
  assert.ok(peak === '-inf' || +peak < -80); assert.equal(asked.length, 7, 'nothing was sent');
  const fit = ok(await run(at('s.txt'), at('fit'), '--engine', 'none', '--fit', (nd.d - .3).toFixed(2))); assert.ok(seconds('fit.wav') <= nd.d - .24, fit.out);
  console.log('  ok  no voice, and fitting');

  // a recording: the whole take stays, only the air at its ends goes
  const text = 'Старый замок, где тихо.'; fs.writeFileSync(at('r.txt'), text); fs.writeFileSync(at('take.wav'), say(text));
  const rec = ok(await run(at('r.txt'), at('rec'), '--recording', at('take.wav'), '--align', 'letters')); assert.match(rec.out, /engine recording/);
  const r = sane('rec', ['Старый', 'замок', 'где', 'тихо']); assert.ok(Math.abs(r.d - (seconds('take.wav') - .6 + .18)) < .06, `${r.d}`);
  assert.ok(r.w[2].start - r.w[1].end > .4);
  console.log('  ok  a recording');

  // the guards: nothing is sent when a run is too large, not ready or misspelled
  env.VOICE_SERVER_URL = 'https://voice.invalid/v1';
  const big = await run(at('s.txt'), at('big'), '--max-chars', '10'); assert.equal(big.code, 3); assert.match(big.out, /nothing was sent/);
  env.VOICE_SERVER_URL = '';
  const no = await run(at('s.txt'), at('no')); assert.equal(no.code, 1); assert.match(no.out, /server is not ready.*VOICE_SERVER_URL/s);
  const bad = await run(at('s.txt'), at('no'), '--engine', 'polly'); assert.equal(bad.code, 1); assert.match(bad.out, /unknown engine/);
  const menu = JSON.parse(ok(await run('--engines', '--json')).out); assert.ok(menu.find(e => e.id === 'none').ready); assert.ok(menu.find(e => e.id === 'server').default);
  console.log('  ok  the guards and the menu');
} finally { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('voice.mjs: all checks passed');
