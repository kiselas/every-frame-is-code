// CATALOG.md: everything the kit can draw, on one page, written from the code. An agent reads it before it proposes anything.
// Usage: node render/catalog.mjs            writes CATALOG.md
//        node render/catalog.mjs --check    exits with 1 when the page is behind the code (runtime/test/catalog.test.mjs does the same)
// The names come from the registries of runtime/. By hand, below: BLOCKS (who fits into which block), ASKED (what people say and what to take) and PAGES.
// A new block without a row in BLOCKS is an error: a capability nobody can find does not exist.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GENRES, blockFiles } from './spec-lib.mjs';

const require = createRequire(import.meta.url), root = fileURLToPath(new URL('../', import.meta.url)), R = f => require(`../runtime/${f}.js`);

/** The blocks with characters or places: [what it looks like, who can be in it, what drives them, where to read] */
const BLOCKS = {
  play: ['3D, any material', 'people, dolls, block people, Klodik, cats and dogs, all in one picture', '`body` (walk, stand, gesture), `mood`, `see`, `acts` (give, touch, hug, push), `dance`, `talk` (the mouth follows the voice), a camera of its own', '[55](55-dolls.md) [60](60-acting.md) [64](64-body.md) [66](66-together.md)', 'coffee'],
  scene: ['3D blocks, any material', 'block people, Klodik, cats and dogs: 1 to 4. No dolls, no people with bones', '`do` (walk, sit, slip, fall), things, ready jokes, bubbles or captions, camera shots, slow motion. No `body`, no `mood`', '[48](48-scene.md) [50](50-things.md) [51](51-gags.md)', 'wet-floor'],
  sketch: ['3D blocks, any material, from the waist up', 'two block people or Klodik', 'lines with speech bubbles; the acting follows from the words. The quickest one', '[43](43-sketch.md)', 'sketch'],
  drawn: ['flat: cut paper, living pencil or shadow theatre', 'drawn people only', '`body`, `mood`, `see`, `acts`, `talk`, as in `play`', '[65](65-drawn.md)', 'one-body'],
  toon: ['a drawn cartoon with thick lines', 'cartoon people only', 'tracks (key frames) and arm poses, `talk`. No `body`, no `mood`', '[53](53-cartoon.md)', 'by-friday'],
  cardtable: ['3D, close, real hands', 'one doll at a table', 'a list of card tricks, `mood`, `see`', '[63](63-hands.md)', 'cards'],
  world: ['realistic, with light in the air, wet roads and a shutter', 'nobody: a car, a ready 3D thing', 'weather that may change, a drive, a camera', '[67](67-real.md) [68](68-blueprint.md)', 'realism'],
  product: ['a real product with its exact label in a clean studio, or taken apart', 'nobody. In a hand: `goods` in `play`', 'a turn, a ground that changes its colour, dew, a camera; form and artwork from `product.json`', '[69](69-goods.md)', 'not-yet'],
  flight: ['an energetic advert: a dark studio, moving light, a real lens and shutter', 'nobody: the product of 69', 'twelve ready flights, speed ramps, splash, ice, neon, cuts on the beats of a track', '[70](70-flight.md)', 'energy'],
  voxel: ['a landscape or a building of small cubes, seen from above', 'nobody: only parts of the world', 'build, clear or paint cube by cube, name a part, ride, turn the camera', '[42](42-voxel.md)', 'voxel'],
  teardown: ['an object that comes apart along its axis', 'nobody', 'open, name the parts, close', '[40](40-teardown.md)', 'teardown'],
  words: ['captions over any picture', '', 'text with exact seconds', '[52](52-remake.md)', ''],
};
/** What a person says, and what it is here */
const ASKED = [
  ['"like Minecraft", block people, square faces', 'block people (`cashier`, `janitor` ...) in `play` or `scene`, `"finish": "blocks"`. A town or a machine built cube by cube: `voxel`, without characters. Say "block world" in the film: no names, textures or sounds of a game'],
  ['a cartoon, tired people, a meme in lines', '`toon`, `"mix": "cartoon"`'],
  ['cut paper, an appliqué, a children\'s book', '`drawn`, `"mix": "cut-paper"`'],
  ['a pencil, a diary, a sketchbook', '`drawn`, `"mix": "sketchbook"`'],
  ['a shadow theatre, a legend', '`drawn`, `"mix": "shadow-theatre"`'],
  ['plasticine, stop motion, felt, wooden toys', 'any 3D block with `"finish": "clay"`, `"felt"`, `"wood"`; the whole frame: `"mix": "plasticine"`'],
  ['latex or plush dolls, an old prank game', '`play` with dolls, `"mix": "dollhouse"`'],
  ['a person, a girl, "not a doll"', '`play` with people (anime-like 3D models)'],
  ['photorealism, a road, rain, snow, a car', '`world`. No people in it yet'],
  ['an advert, a can, a bottle, a box, "our product"', '`flight` for energy and music, `product` for a calm studio; in the hands of a character: `goods` in `play`'],
  ['a mascot, "our Claude"', 'Klodik in `play`, `scene` or `sketch`'],
  ['neon, cyberpunk', '`"mix": "cyberpunk"`, the place `neon`'],
  ['an old video tape, a retro film', '`"look": "vhs"` or `"film"`'],
  ['pixel art, 8 bit, a console', 'a page of its own: [15](15-pixel-retro.md), music [16](16-chiptune.md)'],
  ['our brand\'s colours', '`node render/styles.mjs brand brand.json`: [39](39-style-packs.md)'],
  ['numbers, a scheme, a map, a timeline', 'the picture blocks below: [35](35-infographics.md), [37](37-short-factory.md)'],
  ['"repeat this video"', '`node render/remake.mjs scan`: [52](52-remake.md)'],
];
/** What is not a block of a spec: a page written with a runtime module */
const PAGES = [
  ['a film of 1-3 minutes', '14-long-form.md'], ['papercraft, a pop-up book', '23-papercraft.md'], ['cutaways and turntables', '24-anatomy.md'], ['a diorama, isometric, blueprint, halftone', '25-diorama.md'],
  ['watercolour, charcoal, hatching', '26-paint.md'], ['felt, gingerbread, ASCII', '27-craft.md'], ['pixel art', '15-pixel-retro.md'], ['demoscene effects', '17-demoscene.md'], ['kinetic typography', '08-kinetic-typography.md'],
  ['talking block characters with lip sync, seen from the waist up', '29-dialogue.md'], ['Three.js', '11-threejs.md'], ['a browser game', '10-games-juice.md'],
];

const names = o => (Array.isArray(o) ? o : Object.keys(o)).map(n => `\`${n}\``).join(' ');
const count = o => (Array.isArray(o) ? o : Object.keys(o)).length;

export function catalog() {
  const recipe = blockFiles().flatMap(f => f.blocks), B = R('blocks'), plain = B.names().filter(n => !recipe.includes(n));
  const lost = recipe.filter(n => !BLOCKS[n]), dead = Object.keys(BLOCKS).filter(n => !recipe.includes(n));
  if (lost.length || dead.length) throw new Error(`render/catalog.mjs, BLOCKS: ${[lost.length && `no row for ${lost.join(', ')}: say what it looks like and who can be in it`, dead.length && `there is no block ${dead.join(', ')} any more`].filter(Boolean).join('; ')}`);
  const packs = fs.readdirSync(path.join(root, 'styles')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
  const Cast = R('cast').CAST, klodiks = Object.keys(Cast).filter(n => n.startsWith('klodik')), blocky = Object.keys(Cast).filter(n => !klodiks.includes(n)), early = Object.keys(R('puppets').presets).filter(n => !Cast[n]);
  const Sets = R('sets'), Stages = R('stages'), Body = R('body'), Pets = R('pets'), Drawn = R('drawn'), Toon = R('toon'), Beats = R('beats'), Voxel = R('voxel'), Stage = R('blocks-stage');
  const list = (title, rows) => `### ${title}\n\n${rows.map(([what, o, more]) => `- **${what}** (${count(o)}${more ? `; ${more}` : ''}): ${names(o)}`).join('\n')}`;
  return `<!-- Written by node render/catalog.mjs. Do not edit by hand: change the code or the tables in that file. -->

# What the kit can do

Read this page before you propose a style, a plot or a cast, and before you say that something is missing. It is written from the code, so a name that stands here works. What each name means: \`node render/new.mjs --pieces\`. How to use it: the chapter.

## They say, you take

| They say | Take |
|---|---|
${ASKED.map(r => `| ${r.join(' | ')} |`).join('\n')}

When nobody has said how it should look, show the choice: \`node render/styles.mjs variants <out/film.html>\` draws the film in several mixtures on one sheet.

## Who fits where

Pick the block first: it decides who can play and what they can do. One film may use several blocks, but keep one way of drawing in it ([58](58-natural.md)).

| Block | Looks like | Who can be in it | What drives it | Read | Example |
|---|---|---|---|---|---|
${Object.entries(BLOCKS).map(([k, [look, who, how, read, ex]]) => `| \`${k}\` | ${look} | ${who || '–'} | ${how} | ${read} | ${ex ? `[${ex}](examples/${ex}/spec.json)` : '–'} |`).join('\n')}

**What does not go together:** characters do not walk in a \`voxel\` landscape or in a realistic \`world\`; drawn and cartoon people do not stand in 3D places; \`body\` and \`acts\` of touch work in \`play\` and \`drawn\` only; ready jokes (\`gag\`) in \`scene\` only.

**Pictures of facts** (${plain.length}, [37](37-short-factory.md)): ${names(plain)}

## The names

${list('Characters', [
    ['block people', blocky, '`play`, `scene`, `sketch`; [47](47-cast.md)'], ['block people without a job', early, '`scene`, `sketch`, not `play`'], ['Klodik', klodiks, 'the same blocks; [54](54-klodik.md)'], ['what Klodik wears', R('klodik').WEAR],
    ['dolls', R('dolls').DOLLS, '`play`; [55](55-dolls.md)'], ['people', R('people'), '`play`; [56](56-people.md)'], ['cats and dogs', Pets.PETS, '`play`, `scene`; [49](49-pets.md)'],
    ['drawn people', Drawn.PEOPLE, '`drawn`; [65](65-drawn.md)'], ['cartoon people', Toon.PEOPLE, '`toon`; [53](53-cartoon.md)']])}

A block character can be changed. In \`scene\` and \`sketch\`: \`{ "preset": "janitor", "outfit": "#445566", "holds": "phone" }\`, in \`play\` with \`own\`. A new one is described as a profile: [30](30-character-factory.md).

${list('Acting', [
    ['feelings', R('mimic').FEELINGS, '[57](57-mimic.md)'], ['masks: one feeling over another', Beats.MASKS], ['ready beats of a face', Beats.BEATS],
    ['stances', Body.STANCES, '[64](64-body.md)'], ['ways to go', Body.MANNERS], ['gestures', Body.GESTURES], ['two bodies', R('together').ACTS, '[66](66-together.md)'], ['dance', R('dance').MOVES, '[59](59-dance.md)'],
    ['moves of `scene`', Stage.moves(false), '[48](48-scene.md)'], ['ready jokes', R('gags').GAGS, '[51](51-gags.md)'], ['what is done with a thing', R('handling').VERBS, '[50](50-things.md)'], ['card tricks', R('tricks').PIECES, '[63](63-hands.md)']])}

${list('Places and things', [
    ['places of `play`, `scene` and `sketch`', Sets.SETS, '[45](45-places.md)'], ['more places, only in `play`', Object.keys(Stages.STAGES).filter(n => !Sets.SETS[n]), `${Object.keys(Stages.STAGES).filter(n => Sets.SETS[n]).map(n => `\`${n}\``).join(', ')} look different there too; [55](55-dolls.md)`], ['stagings of `scene`', R('staging').STAGINGS, '[48](48-scene.md)'],
    ['places of `drawn`', Drawn.PLACES], ['places of `toon`', Toon.PLACES], ['realistic places of `world`', R('worlds').PLACES, '[67](67-real.md)'], ['weather of `world`', R('air').NAMES], ['weather of the other places', Sets.WEATHER],
    ['things for hands', R('things').THINGS, '[50](50-things.md)'], ['more things, only in `play`', Stages.PROPS], ['3D things from drawings', R('drawings'), '`world`; [68](68-blueprint.md)'], ['parts of a \`voxel\` world', Voxel.GENERATORS, '[42](42-voxel.md)']])}

${list('Look, light, camera', [
    ['ready mixtures, `style.mix`', R('styles').MIXES, '[46](46-looks.md)'], ['style packs', packs, '[39](39-style-packs.md)'], ['looks over the frame', R('look').LOOKS], ['living backgrounds', R('look').BACKDROPS],
    ['materials, `finish`', R('finish').FINISHES, '[45](45-places.md)'], ['light', R('light').MOODS, '[44](44-light.md)'], ['camera shots of `scene`', Stage.SHOTS], ['camera moves of `scene`', Stage.CAMERA_MOVES]])}

### Genres

${GENRES.map(g => `- \`${g.name}\` (${g.length.join('-')} s): ${g.promise}`).join('\n')}

## Sound

- **Voice** ([38](38-voice-over.md)): \`node render/voice.mjs --engines\` says which engines are ready on this computer. The person chooses.
- **Music:** a local model for modern tracks ([36](36-electronic-music.md)), a score written by code ([18](18-music-generation.md)), chiptune ([16](16-chiptune.md)), or the person's own track with cuts on its beats ([41](41-beat-sync.md)).
- **Effects** come with the acts; more in [09](09-audio-sync.md).

## Not a block: a page of its own

${PAGES.map(([what, f]) => `[${what}](${f})`).join(' · ')}
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(root, 'CATALOG.md'), text = catalog();
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('CATALOG.md is behind the code. Run: node render/catalog.mjs'); process.exit(1); }
    console.log('CATALOG.md is up to date');
  } else { fs.writeFileSync(file, text); console.log(`CATALOG.md: ${(text.length / 1024).toFixed(1)} KB`); }
}
