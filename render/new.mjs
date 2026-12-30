// Start a new short from a genre template: a spec.json with the structure of the genre's requirement card (34-silent-social.md) and a voice.txt skeleton.
// Usage: node new.mjs <id> --genre <genre> [--lang ru] [--dir videos]     creates <dir>/<id>/spec.json and voice.txt (never overwrites)
//        node new.mjs <id> --genre process --look voxel                  the genre told in another look: templates/genres/<genre>-<look>.json
//        node new.mjs <id> --genre sketch --look scene --cast janitor,granny --set yard --staging bench --mix felt-evening
//                                                                        a sketch put together from the pieces (48-scene.md); --cast, --set and --mix fit every sketch
//        node new.mjs --pieces                                           lists the pieces: characters, places, stagings, moves, cameras, mixtures
//        node new.mjs --genres                                           lists the genres with their promise and length
// Languages: ru (ru-RU-DmitryNeural) and en (en-US-GuyNeural) with Oswald + IBM Plex Mono; for any other language set voice.voice and the fonts yourself.
// --engine openrouter: the spec gets { engine: "openrouter", profile } instead of a voice name; the profile is the genre's kind of voice (render/voices.json:
//   documentary, explainer, assertive, ...) and can be changed there, or pinned in the spec with voice.voice / voice.style. Needs OPENROUTER_KEY in .env.
// Then: fill in facts, voice.txt, the shots (every TODO), and run  node render/lint-spec.mjs <dir>/<id>/spec.json
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GENRES, formatJson, scaffoldSpec } from './spec-lib.mjs';
import { ENGINES, loadEnv, pickEngine, readiness } from './voice-engines.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), templates = path.join(here, 'templates', 'genres');
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };

const listGenres = () => GENRES.map(g => `  ${g.name.padEnd(14)} ${(g.length[0] + '-' + g.length[1] + ' s').padEnd(8)} ${g.promise}`).join('\n');
const USAGE = 'usage: node new.mjs <id> --genre <genre> [--look <look>] [--lang ru] [--dir videos] [--engine NAME]\n       a sketch: [--cast a,b] [--set PLACE] [--staging NAME] [--mix NAME]     node new.mjs --pieces\n       node new.mjs --genres';
// a look is a second template of a genre, <genre>-<look>.json: the same requirement card, another way to draw it (process in a world of cubes)
const LOOKS = fs.readdirSync(templates).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => !GENRES.some(g => g.name === n))
  .map(n => { const g = GENRES.filter(g => n.startsWith(g.name + '-')).sort((a, b) => b.name.length - a.name.length)[0]; return g && { genre: g.name, look: n.slice(g.name.length + 1) }; }).filter(Boolean);
const listLooks = () => LOOKS.length ? '\n\nlooks (another template of the same genre):\n' + LOOKS.map(l => `  --genre ${l.genre} --look ${l.look}`).join('\n') : '';

if (flag('--genres')) { console.log('genre          length   the promise to the viewer\n' + listGenres() + listLooks()); process.exit(0); }
// ---- the pieces of a sketch: who, where, how they stand, what it is made of
const require = createRequire(import.meta.url), PIECES = () => {
  const { CAST } = require('../runtime/cast.js'), { SETS } = require('../runtime/sets.js'), { STAGINGS, HOME } = require('../runtime/staging.js'), Stage = require('../runtime/blocks-stage.js'), Pets = require('../runtime/pets.js'), { THINGS } = require('../runtime/things.js'), { VERBS, PET_CANNOT } = require('../runtime/handling.js'), { GAGS } = require('../runtime/gags.js'), { MIXES } = require('../runtime/styles.js'), { presets } = require('../runtime/puppets.js'), Body = require('../runtime/body.js'), Together = require('../runtime/together.js'), Drawn = require('../runtime/drawn.js');
  const doc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : v.doc || v.use || ''])), sets = Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, `${v.doc}  [${HOME[k] || 'stand'}]`]));
  return { 'characters (cast)': { ...doc(CAST), [Object.keys(presets).join(', ')]: 'the first designs, without a job' }, 'cats and dogs (cast, only in a scene)': { ...doc(Pets.PETS), wear: Object.keys(Pets.WEAR).join(', ') }, 'ready jokes (acts: gag)': Object.fromEntries(Object.entries(GAGS).map(([k, g]) => [k, `${g.doc}  [${g.who === 'pet' ? 'a pet' : g.who === 'person' ? 'a person' : 'anybody'}${g.to ? ', "to" somebody' : ''}]`])), 'what is done with a thing (acts: do + what)': Object.fromEntries(Object.entries(VERBS).map(([k, v]) => [k, v.doc + (PET_CANNOT.includes(k) ? '  [people only]' : '')])), 'things (acts: what)': { [Object.keys(THINGS).join(', ')]: '' }, 'places (set)  [the staging they come with]': sets, stagings: doc(STAGINGS), 'moves (acts: do)': doc(Stage.moves(false)), 'moves of a cat or a dog': doc(Stage.moves(true)), 'the body in play and drawn (body, 64-body.md): to go': doc(Body.MOVES), 'the body: how they walk (manner)': doc(Body.MANNERS), 'the body: how they stand': doc(Body.STANCES), 'the body: what they say with it': doc(Body.GESTURES), 'two bodies in play and drawn (acts: is, 66-together.md)': doc(Together.ACTS), 'drawn people (block drawn, 65-drawn.md)': doc(Drawn.PEOPLE), 'drawn places': doc(Drawn.PLACES), 'ways of drawing (way)': doc(Drawn.WAYS), 'camera shots': Stage.SHOTS, 'camera moves': Stage.CAMERA_MOVES, 'mixtures (style.mix)': doc(MIXES),
    'dolls (block play, 55-dolls.md)': doc((require('../runtime/folk.js'), require('../runtime/dolls.js').DOLLS)), 'people (block play, 56-people.md)': doc(require('../runtime/people.js')), 'more places of play': require('../runtime/stages.js').DOCS, 'cartoon people (block toon, 53-cartoon.md)': doc(require('../runtime/toon.js').PEOPLE), 'materials (finish)': doc(require('../runtime/finish.js').FINISHES),
    'only names, for the rest see CATALOG.md': Object.fromEntries([['feelings', require('../runtime/mimic.js').FEELINGS], ['masks', require('../runtime/beats.js').MASKS], ['beats', require('../runtime/beats.js').BEATS], ['dance', require('../runtime/dance.js').MOVES], ['light', require('../runtime/light.js').MOODS], ['real weather', require('../runtime/air.js').WEATHER], ['3D things', require('../runtime/drawings.js')]].map(([k, o]) => [k, Object.keys(o).join(', ')])) };
};
if (flag('--pieces')) { for (const [k, o] of Object.entries(PIECES())) console.log(`${k}\n${Object.entries(o).map(([n, d]) => `  ${n.padEnd(13)} ${d}`).join('\n')}\n`); process.exit(0); }
const pieces = { cast: opt('--cast', null), set: opt('--set', null), staging: opt('--staging', null), mix: opt('--mix', null) };
const look = opt('--look', null);
const genre = opt('--genre', null), lang = opt('--lang', 'ru'), dir = opt('--dir', 'videos'), engineAsked = opt('--engine', ''), [id] = args;
if (!id || id.startsWith('--') || !genre) {
  console.error(USAGE + '\n\ngenres:\n' + listGenres());
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(id)) { console.error(`the id "${id}" must be [a-z0-9-]+ (it names the folder and the output)`); process.exit(1); }
if (!GENRES.some(g => g.name === genre)) { console.error(`unknown genre "${genre}". The genres:\n${listGenres()}`); process.exit(1); }
if (look && !LOOKS.some(l => l.genre === genre && l.look === look)) { console.error(`the genre "${genre}" has no look "${look}".${listLooks() || ' No genre has a second look yet.'}`); process.exit(1); }
const base = look ? genre + '-' + look : genre;

const template = JSON.parse(fs.readFileSync(path.join(templates, base + '.json'), 'utf8'));
loadEnv();
let engine; try { engine = pickEngine(engineAsked); } catch (e) { console.error(e.message); process.exit(1); }   // --engine, else the default set by voice.mjs --use, else edge
let voice = null;
if (engine !== 'edge' && template.voice) {                        // the spec names a KIND of voice where the engine knows them, never a paid voice by name
  const cfg = JSON.parse(fs.readFileSync(path.join(here, 'voices.json'), 'utf8'));
  voice = { ...(engine === 'recording' ? { recording: 'voice.wav' } : { engine }), ...(ENGINES[engine].profiles ? { profile: cfg.genres[genre] || 'default' } : {}), file: template.voice.file, offset: template.voice.offset };
}
const { spec, notes } = scaffoldSpec(template, { id, lang, voice });
if (voice && voice.recording) notes.push('read voice.txt aloud, save it next to the spec as voice.wav (or change voice.recording); until then: node render/make.mjs <spec> --draft --engine none');
else if (spec.voice && readiness(engine, lang)) notes.push(`the voice engine ${engine} is not ready, missing: ${readiness(engine, lang)}. The others: node render/voice.mjs --engines`);
if (voice && voice.profile) notes.push(`voice profile "${voice.profile}" (render/voices.json): ${JSON.parse(fs.readFileSync(path.join(here, 'voices.json'), 'utf8')).profiles[voice.profile].status}`);
const target = path.resolve(dir, id), specFile = path.join(target, 'spec.json'), voiceFile = path.join(target, spec.voice ? (spec.voice.file || 'voice.txt') : 'voice.txt');
const voiceSkeleton = [base, genre].map(n => path.join(templates, n + '.voice.txt')).find(f => fs.existsSync(f)) || path.join(templates, genre + '.voice.txt');
const clash = [specFile, ...(spec.voice ? [voiceFile] : [])].filter(f => fs.existsSync(f));
if (clash.length) { console.error(`refusing to overwrite: ${clash.join(', ')} exist${clash.length > 1 ? '' : 's'}. Pick another id or --dir.`); process.exit(1); }

if (Object.values(pieces).some(Boolean)) {
  const stop = m => { console.error(`${m}\nAll the pieces: node render/new.mjs --pieces`); process.exit(1); }, pics = spec.scene ? [spec.scene] : spec.shots.flatMap(s => [].concat(s.picture || [])).filter(p => p.block === 'sketch');
  if (genre !== 'sketch') stop('--cast, --set, --staging and --mix build a sketch: --genre sketch');
  if (pieces.staging && !spec.scene) stop('--staging needs whole characters: --look scene');
  const all = { set: require('../runtime/sets.js').SETS, staging: require('../runtime/staging.js').STAGINGS, mix: require('../runtime/styles.js').MIXES }, who = { ...require('../runtime/puppets.js').presets, ...require('../runtime/cast.js').CAST, ...(spec.scene ? require('../runtime/pets.js').PETS : {}) };
  for (const k of ['set', 'staging', 'mix']) if (pieces[k] && !Object.hasOwn(all[k], pieces[k])) stop(`--${k}: there is no "${pieces[k]}": ${Object.keys(all[k]).join(', ')}`);
  const names = pieces.cast ? pieces.cast.split(',').map(s => s.trim()) : null; if (names && names.length !== 2) stop('--cast takes two names, like janitor,granny'); for (const n of names || []) if (!Object.hasOwn(who, n)) stop(`--cast: there is no "${n}": ${Object.keys(who).join(', ')}`);
  for (const p of pics) { if (names) p.cast = Object.fromEntries(Object.keys(p.cast).map((id, i) => [id, names[i]])); if (pieces.set) p.set = pieces.set; if (pieces.staging) p.staging = pieces.staging; }
  if (pieces.mix) spec.style = { ...spec.style, mix: pieces.mix };
}
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(specFile, formatJson(spec) + '\n');
if (spec.voice) fs.writeFileSync(voiceFile, fs.existsSync(voiceSkeleton) ? fs.readFileSync(voiceSkeleton, 'utf8') : '');
console.log(`created ${path.relative(process.cwd(), specFile) || specFile}${spec.voice ? ' and ' + path.basename(voiceFile) : ' (a silent film: no voice.txt)'}  [${base}, ${spec.shots.length} shots]`);
for (const n of notes) console.log('note: ' + n);
console.log(`next: fill in "facts" first (every claim with its source), then ${spec.voice ? 'voice.txt (one paragraph per phrase), then ' : ''}the shots; replace every TODO.\n      node render/lint-spec.mjs ${path.relative(process.cwd(), specFile) || specFile}`);
