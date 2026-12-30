<!-- Written by node render/catalog.mjs. Do not edit by hand: change the code or the tables in that file. -->

# What the kit can do

Read this page before you propose a style, a plot or a cast, and before you say that something is missing. It is written from the code, so a name that stands here works. What each name means: `node render/new.mjs --pieces`. How to use it: the chapter.

## They say, you take

| They say | Take |
|---|---|
| "like Minecraft", block people, square faces | block people (`cashier`, `janitor` ...) in `play` or `scene`, `"finish": "blocks"`. A town or a machine built cube by cube: `voxel`, without characters. Say "block world" in the film: no names, textures or sounds of a game |
| a cartoon, tired people, a meme in lines | `toon`, `"mix": "cartoon"` |
| cut paper, an appliqué, a children's book | `drawn`, `"mix": "cut-paper"` |
| a pencil, a diary, a sketchbook | `drawn`, `"mix": "sketchbook"` |
| a shadow theatre, a legend | `drawn`, `"mix": "shadow-theatre"` |
| plasticine, stop motion, felt, wooden toys | any 3D block with `"finish": "clay"`, `"felt"`, `"wood"`; the whole frame: `"mix": "plasticine"` |
| latex or plush dolls, an old prank game | `play` with dolls, `"mix": "dollhouse"` |
| a person, a girl, "not a doll" | `play` with people (anime-like 3D models) |
| photorealism, a road, rain, snow, a car | `world`. No people in it yet |
| an advert, a can, a bottle, a box, "our product" | `flight` for energy and music, `product` for a calm studio; in the hands of a character: `goods` in `play` |
| a mascot, "our Claude" | Klodik in `play`, `scene` or `sketch` |
| neon, cyberpunk | `"mix": "cyberpunk"`, the place `neon` |
| an old video tape, a retro film | `"look": "vhs"` or `"film"` |
| pixel art, 8 bit, a console | a page of its own: [15](15-pixel-retro.md), music [16](16-chiptune.md) |
| our brand's colours | `node render/styles.mjs brand brand.json`: [39](39-style-packs.md) |
| numbers, a scheme, a map, a timeline | the picture blocks below: [35](35-infographics.md), [37](37-short-factory.md) |
| "repeat this video" | `node render/remake.mjs scan`: [52](52-remake.md) |

When nobody has said how it should look, show the choice: `node render/styles.mjs variants <out/film.html>` draws the film in several mixtures on one sheet.

## Who fits where

Pick the block first: it decides who can play and what they can do. One film may use several blocks, but keep one way of drawing in it ([58](58-natural.md)).

| Block | Looks like | Who can be in it | What drives it | Read | Example |
|---|---|---|---|---|---|
| `play` | 3D, any material | people, dolls, block people, Klodik, cats and dogs, all in one picture | `body` (walk, stand, gesture), `mood`, `see`, `acts` (give, touch, hug, push), `dance`, `talk` (the mouth follows the voice), a camera of its own | [55](55-dolls.md) [60](60-acting.md) [64](64-body.md) [66](66-together.md) | [coffee](examples/coffee/spec.json) |
| `scene` | 3D blocks, any material | block people, Klodik, cats and dogs: 1 to 4. No dolls, no people with bones | `do` (walk, sit, slip, fall), things, ready jokes, bubbles or captions, camera shots, slow motion. No `body`, no `mood` | [48](48-scene.md) [50](50-things.md) [51](51-gags.md) | [wet-floor](examples/wet-floor/spec.json) |
| `sketch` | 3D blocks, any material, from the waist up | two block people or Klodik | lines with speech bubbles; the acting follows from the words. The quickest one | [43](43-sketch.md) | [sketch](examples/sketch/spec.json) |
| `drawn` | flat: cut paper, living pencil or shadow theatre | drawn people only | `body`, `mood`, `see`, `acts`, `talk`, as in `play` | [65](65-drawn.md) | [one-body](examples/one-body/spec.json) |
| `toon` | a drawn cartoon with thick lines | cartoon people only | tracks (key frames) and arm poses, `talk`. No `body`, no `mood` | [53](53-cartoon.md) | [by-friday](examples/by-friday/spec.json) |
| `cardtable` | 3D, close, real hands | one doll at a table | a list of card tricks, `mood`, `see` | [63](63-hands.md) | [cards](examples/cards/spec.json) |
| `world` | realistic, with light in the air, wet roads and a shutter | nobody: a car, a ready 3D thing | weather that may change, a drive, a camera | [67](67-real.md) [68](68-blueprint.md) | [realism](examples/realism/spec.json) |
| `product` | a real product with its exact label in a clean studio, or taken apart | nobody. In a hand: `goods` in `play` | a turn, a ground that changes its colour, dew, a camera; form and artwork from `product.json` | [69](69-goods.md) | [not-yet](examples/not-yet/spec.json) |
| `flight` | an energetic advert: a dark studio, moving light, a real lens and shutter | nobody: the product of 69 | twelve ready flights, speed ramps, splash, ice, neon, cuts on the beats of a track | [70](70-flight.md) | [energy](examples/energy/spec.json) |
| `voxel` | a landscape or a building of small cubes, seen from above | nobody: only parts of the world | build, clear or paint cube by cube, name a part, ride, turn the camera | [42](42-voxel.md) | [voxel](examples/voxel/spec.json) |
| `teardown` | an object that comes apart along its axis | nobody | open, name the parts, close | [40](40-teardown.md) | [teardown](examples/teardown/spec.json) |
| `words` | captions over any picture | – | text with exact seconds | [52](52-remake.md) | – |

**What does not go together:** characters do not walk in a `voxel` landscape or in a realistic `world`; drawn and cartoon people do not stand in 3D places; `body` and `acts` of touch work in `play` and `drawn` only; ready jokes (`gag`) in `scene` only.

**Pictures of facts** (12, [37](37-short-factory.md)): `bars` `counter` `rail` `tree` `units` `split` `flow` `columns` `map` `card` `plate` `type`

## The names

### Characters

- **block people** (10; `play`, `scene`, `sketch`; [47](47-cast.md)): `cashier` `janitor` `guard` `plumber` `clerk` `attendant` `granny` `nurse` `postie` `courier`
- **block people without a job** (8; `scene`, `sketch`, not `play`): `nika` `lika` `kai` `sora` `beep` `tiko` `uno` `pico`
- **Klodik** (14; the same blocks; [54](54-klodik.md)): `klodik` `klodik-frost` `klodik-moustache` `klodik-boss` `klodik-cyber` `klodik-hero` `klodik-chef` `klodik-builder` `klodik-granny` `klodik-student` `klodik-cool` `klodik-king` `klodik-party` `klodik-priest`
- **what Klodik wears** (22): `santa` `beard` `moustache` `glasses` `shades` `tie` `bow` `scarf` `cap` `chef` `helmet` `crown` `headphones` `beanie` `visor` `armour` `priest` `grad` `cowboy` `party` `headscarf` `sprout`
- **dolls** (13; `play`; [55](55-dolls.md)): `cheery` `grump` `bully` `prankster` `dancer` `tomcat` `cyborg` `clubber` `biker` `photographer` `sleepy` `guest` `sulky`
- **people** (11; `play`; [56](56-people.md)): `santa-girl` `snow-maiden` `office` `barista` `party` `wife` `cyborg-man` `tourist` `man-blue` `gold-helmet` `mate`
- **cats and dogs** (10; `play`, `scene`; [49](49-pets.md)): `cat` `blackcat` `siamese` `greycat` `kitten` `dog` `corgi` `husky` `dachshund` `pug`
- **drawn people** (8; `drawn`; [65](65-drawn.md)): `clerk` `lady` `granny` `grandpa` `kid` `builder` `boss` `student`
- **cartoon people** (9; `toon`; [53](53-cartoon.md)): `ranger` `wizard` `bearer` `stout` `gardener` `lanky` `curly` `mate` `bald`

A block character can be changed. In `scene` and `sketch`: `{ "preset": "janitor", "outfit": "#445566", "holds": "phone" }`, in `play` with `own`. A new one is described as a profile: [30](30-character-factory.md).

### Acting

- **feelings** (24; [57](57-mimic.md)): `calm` `joy` `polite` `sweet` `anger` `rage` `contempt` `disgust` `sad` `fear` `surprise` `sleepy` `drunk` `suspicion` `smug` `laugh` `love` `evil` `shame` `cry` `pain` `bored` `doubt` `stare`
- **masks: one feeling over another** (16): `brave-face` `forced-smile` `secretly-scared` `secretly-glad` `holding-laugh` `tears-of-joy` `proud` `offended` `guilty` `jealous` `horrified` `fed-up` `plotting` `flirting` `awkward` `not-convinced`
- **ready beats of a face** (8): `double-take` `slow-burn` `smile-dies` `mask-drops` `breaks` `caught` `to-camera` `relief`
- **stances** (12; [64](64-body.md)): `easy` `firm` `wait` `crossed` `shy` `proud` `tired` `alert` `pockets` `cold` `old` `seat`
- **ways to go** (13): `plain` `brisk` `stroll` `proud` `tired` `heavy` `old` `kid` `sneaky` `catwalk` `march` `drunk` `run`
- **gestures** (36): `shrug` `explain` `point` `offer` `stop` `refuse` `wave` `beckon` `count` `think` `facepalm` `heart` `clap` `nod` `no` `bow` `greet` `cheer` `fist` `sigh` `recoil` `lean-in` `listen` `look-around` `search` `watch` `scratch` `wipe` `laugh` `sob` `whisper` `present` `rub` `stretch` `salute` `threaten`
- **two bodies** (12; [66](66-together.md)): `hug` `shake` `five` `pat` `poke` `push` `hands` `arm` `shoulder` `support` `lean` `pull`
- **dance** (12; [59](59-dance.md)): `groove` `two-step` `hands-up` `shoulders` `swing` `point` `wave` `sprinkler` `roll` `mill` `belly` `bounce`
- **moves of `scene`** (25; [48](48-scene.md)): `stand` `sit` `lounge` `drive` `jog` `walk` `run` `sneak` `push` `slip` `trip` `topple` `launch` `situp` `kneel` `getup` `jump` `flinch` `duck` `wave` `point` `stomp` `bonk` `dance` `shiver`
- **ready jokes** (9; [51](51-gags.md)): `knock-off` `steal` `fetch` `pie-face` `cake-slip` `hot-potato` `if-it-fits` `guilty` `only-pet`
- **what is done with a thing** (13; [50](50-things.md)): `take` `give` `throw` `drop` `put` `snatch` `eat` `kick` `show` `hide` `knock` `tease` `stroke`
- **card tricks** (9; [63](63-hands.md)): `split` `join` `riffle` `bridge` `cut` `spring` `waterfall` `aces` `rest`

### Places and things

- **places of `play`, `scene` and `sketch`** (20; [45](45-places.md)): `plain` `door` `office` `cafe` `kitchen` `mall` `street` `forest` `fishing` `metro` `beach` `gym` `school` `supermarket` `services` `gas` `clinic` `post` `housing` `yard`
- **more places, only in `play`** (9; `yard`, `kitchen`, `door`, `mall` look different there too; [55](55-dolls.md)): `den` `lounge` `bedroom` `stairs` `neon` `church` `sofa` `sea` `feast`
- **stagings of `scene`** (19; [48](48-scene.md)): `stand` `counter` `bench` `checkout` `aisle` `boat` `train` `escalator` `chairs` `table` `sofa` `campfire` `car` `gym` `deckchairs` `stage` `desk` `tree` `line`
- **places of `drawn`** (4): `street` `room` `park` `stage`
- **places of `toon`** (5): `arcade` `volcano` `sofa` `sea` `wall`
- **realistic places of `world`** (5; [67](67-real.md)): `forest` `street` `table` `studio` `lake`
- **weather of `world`** (14): `clear` `golden` `overcast` `rain` `storm` `snowfall` `blizzard` `frost` `fog` `dusk` `night` `nightfog` `nightrain` `studio`
- **weather of the other places** (5): `none` `rain` `snow` `leaves` `dust`
- **things for hands** (37; [50](50-things.md)): `ball` `yarn` `cup` `vase` `plate` `bottle` `egg` `cake` `pie` `sausage` `fish` `bone` `pizza` `watermelon` `gift` `parcel` `carton` `money` `phone` `remote` `laptop` `book` `slipper` `flowers` `branch` `mouse` `roll` `keys` `scanner` `broom` `radio` `wrench` `folder` `nozzle` `stick` `clipboard` `letter`
- **more things, only in `play`** (16): `glass` `pouch` `wand` `shot` `decanter` `rod` `brush` `bucket` `photo` `dish` `armchair` `plant` `pine` `table` `piranha` `reflex`
- **3D things from drawings** (10; `world`; [68](68-blueprint.md)): `car` `coupe` `motorcycle` `locomotive` `tram` `sewing machine` `gramophone` `camera` `espresso machine` `armchair`
- **parts of a `voxel` world** (9; [42](42-voxel.md)): `box` `shell` `pyramid` `column` `tree` `hill` `house` `island` `layers`

### Look, light, camera

- **ready mixtures, `style.mix`** (18; [46](46-looks.md)): `morning-paper` `clay-studio` `toy-shop` `felt-evening` `old-tape` `arcade` `night-class` `deep-space` `poster` `boardroom` `plasticine` `cartoon` `cut-paper` `sketchbook` `shadow-theatre` `dollhouse` `cyberpunk` `pool-party`
- **style packs** (10; [39](39-style-packs.md)): `archive` `atlas` `blackboard` `constructivist` `newsprint` `observatory` `report` `riso` `swiss` `terminal`
- **looks over the frame** (5): `film` `vhs` `print` `clay` `neon`
- **living backgrounds** (6): `aurora` `rays` `fog` `water` `bokeh` `horizon`
- **materials, `finish`** (6; [45](45-places.md)): `blocks` `clay` `vinyl` `felt` `paper` `wood`
- **light** (6; [44](44-light.md)): `day` `evening` `night` `neon` `window` `stage`
- **camera shots of `scene`** (12): `detail` `wide` `two` `full` `close` `low` `floor` `top` `cctv` `over` `pov` `profile`
- **camera moves of `scene`** (11): `still` `drift` `push` `pull` `orbit` `rise` `drop` `follow` `vertigo` `handheld` `whip`

### Genres

- `how-it-works` (30-60 s): You will understand X
- `one-life` (40-60 s): This person did X, and here is how
- `one-number` (20-45 s): This number will surprise you
- `timeline` (45-60 s): How we got here, fast
- `versus` (20-40 s): A against B
- `myth-vs-fact` (30-50 s): What you believe is wrong
- `countdown` (30-60 s): N things, best last
- `process` (20-45 s): Do X in N steps
- `statement` (10-25 s): Read this
- `teaser` (10-20 s): There is a longer thing
- `teardown` (20-45 s): See what is inside X
- `beat-cut` (12-30 s): Feel this
- `loop` (5-15 s): Watch this turn
- `remake` (3-180 s): The same joke, drawn anew
- `sketch` (15-30 s): Two characters, one joke

## Sound

- **Voice** ([38](38-voice-over.md)): `node render/voice.mjs --engines` says which engines are ready on this computer. The person chooses.
- **Music:** a local model for modern tracks ([36](36-electronic-music.md)), a score written by code ([18](18-music-generation.md)), chiptune ([16](16-chiptune.md)), or the person's own track with cuts on its beats ([41](41-beat-sync.md)).
- **Effects** come with the acts; more in [09](09-audio-sync.md).

## Not a block: a page of its own

[a film of 1-3 minutes](14-long-form.md) · [papercraft, a pop-up book](23-papercraft.md) · [cutaways and turntables](24-anatomy.md) · [a diorama, isometric, blueprint, halftone](25-diorama.md) · [watercolour, charcoal, hatching](26-paint.md) · [felt, gingerbread, ASCII](27-craft.md) · [pixel art](15-pixel-retro.md) · [demoscene effects](17-demoscene.md) · [kinetic typography](08-kinetic-typography.md) · [talking block characters with lip sync, seen from the waist up](29-dialogue.md) · [Three.js](11-threejs.md) · [a browser game](10-games-juice.md)
