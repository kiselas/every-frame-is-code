---
name: motion-kit
description: Design, build, and review code-drawn films, motion graphics, explainers, vertical shorts for Reels, Shorts and TikTok (voiced or silent), animated infographics, kinetic typography, Three.js scenes, pixel-art and retro animation, and browser games. Use to make an animation, video, intro or interactive scene in HTML/JS and render it to MP4, and for film music, voice-over, motion choreography, reference video breakdowns, and timing or performance audits of these artifacts.
---

# Motion Kit

For a new movement or a sequence of cues, use [motion design](20-motion-design.md) to decide what moves, when it lands, and what holds. For an existing animation, use [motion review](21-motion-review.md) to review, audit, simplify, find opportunities, or diagnose performance as requested.

For a vocabulary question, review, or audit plan, use the relevant reference and project constraints. Build or export a scene only when the task calls for it.

1. Read `00-agent-brief.md` in full. These rules are mandatory.
2. Read the files for the task:
   - any video: `01-pipeline.md`, `04-motion-easing.md`, `06-montage.md`, `12-render-qa.md`, `13-performance.md`;
   - choosing a style: `03-visual-style.md`;
   - talking characters, lip sync, dialogue, voxel actors, mascots or dubbing: `29-dialogue.md`, `runtime/speech.js`, `runtime/dialogue.js` and `examples/dialogue/`;
   - cast design, speaker and listener gestures, automatic shot selection or local voice production: `30-character-factory.md`, `31-acting.md`, `32-director.md`, `33-voice-studio.md` and `examples/moon/`;
   - Russian character dialogue: consult `examples/moon/AUDITION.md` before choosing voices. Audition Qwen3-TTS VoiceDesign for original voices described in words, CustomVoice for named presets and TeraTTSv2 for explicit stress. Check continuity across turns. Lock the chosen audio before timing the animation;
   - comparing looks or building a style library: `22-style-studies.md`, open `examples/index.html` for interactive studies;
   - mechanical cutaways, exploded views and product turntables: `24-anatomy.md`, `runtime/anatomy.js` and `examples/anatomy/`;
   - miniature worlds, isometric scenes, blueprint and halftone finishes: `25-diorama.md`, `runtime/diorama.js` and `examples/diorama/`;
   - handwriting, pressure strokes, watercolour, pencil, charcoal or hatching: `26-paint.md`, `runtime/paint.js` and `examples/paint/`;
   - layered relief, felt, wood, gingerbread, clay, indexed lighting or ASCII: `27-craft.md` and `examples/craft/`;
   - adaptive motion blur, beat alignment, frame notes, comparing rendered styles and checking plotted quantities: `28-studio.md`;
   - papercraft, pop-up books and hinged cutouts: `23-papercraft.md` and `runtime/paper.js`, see `examples/paper/`;
   - transitions between scenes: `05-transitions.md`;
   - fire, particles, glow, grain, shaders: `07-effects-cookbook.md`;
   - titles and animated text: `08-kinetic-typography.md`;
   - music, sound effects: `09-audio-sync.md`;
   - a narrator's voice: `38-voice-over.md`. Run `node render/voice.mjs --engines --json`, offer the person two or three fitting voices (free, by their key, on their computer, their own recording, none) with the price and where the text goes, and let them choose;
   - games: `10-games-juice.md`;
   - 3D: `11-threejs.md`;
   - pixel art, retro or fixed-palette looks, Mode 7 floors, dithered transitions, turning any scene into pixel art: `15-pixel-retro.md` and `runtime/pixel.js`, see `examples/pixel/`;
   - chiptune music and 8-bit sound effects as text (MML) and as data (Scores, real drums, echo, ducking): `16-chiptune.md` and `runtime/chip.js`;
   - a whole score from a short plan (key, style, an energy per section), with a linter and an audio report so you can fix music you cannot hear: `18-music-generation.md`, `runtime/compose.js`, `runtime/music-lint.js`, `render/music-report.mjs`;
   - modern electronic music for a film (house, techno, lo-fi, synthwave, ambient) with no track to find or license: a local open-source model writes it at the film's tempo (ACE-Step 1.5), a tempo fit and a grid check tell you what it did, Strudel patterns are the fallback: `36-electronic-music.md`, `render/ace-gen.py`, `render/ace-genres.json`, `render/ace-batch-check.mjs`, `render/grid-check.mjs`, `examples/house/track.js`;
   - demoscene effects (plasma, tunnel, rotozoom, copper bars, metaballs, starfield) as functions of x, y, t: `17-demoscene.md` and `runtime/pixel-fx.js`;
   - a vertical video for Reels, Shorts or TikTok (1080×1920): safe zones, type, fonts for Cyrillic and other non-Latin text, text-fit checks: `19-vertical.md`, build on `runtime/film.js` with `H > W`, see `examples/lyapunov/`;
   - any film watched without sound (all social video): the silent contract, the word budget, the genre map (how it works, one life, one number, timeline, versus, myth vs fact, countdown, process, statement, teaser, loop) and each genre's requirements: `34-silent-social.md`; three more genres have a chapter of their own, below: teardown, beat-cut, sketch;
   - the pictures of an explainer: claim types, the label test, encodings, yardsticks, motion as data, density limits for a phone: `35-infographics.md`;
   - a series of spoken, subtitled vertical shorts made on a line (one `spec.json` per video: voice-over, shots tied to the spoken words, picture blocks, music, facts with sources; then `render/new.mjs`, `render/make.mjs`, `render/qa.mjs`, `render/post.mjs`): `37-short-factory.md`, `runtime/short.js`, `runtime/blocks.js`, see `examples/lyapunov/`;
   - the look of a short: choose a style pack by subject instead of inventing a palette (ten packs: paper archive, risograph, blackboard, newsprint, terminal, Swiss grid, constructivist poster, atlas, observatory, company report), show one film in all of them, write a new pack, or make a pack from a company's brand colours and fonts (`node render/styles.mjs brand brand.json`): `39-style-packs.md`, `styles/`, `render/styles.mjs`;
   - what is inside a thing: a teardown short (an exploded view of an everyday object, its parts named one by one on words or beats) from a list of parts in the spec, no drawing code: `40-teardown.md`, `runtime/blocks-teardown.js`, `node render/new.mjs <id> --genre teardown`, see `examples/teardown/`;
   - a reel cut to a real track ("I have this mp3"): cuts on its beats, the reveal on the drop, accents on bars and hits, also when the tempo drifts; the finished video is measured: `41-beat-sync.md`, genre `beat-cut`, `render/beat-sync.mjs`, `render/beatmap.mjs --bars`, see `examples/beat/`;
   - a short in a world of cubes (voxel, block world: a town, a machine or a building that is built in front of the viewer, water that runs, a camera that turns, named parts): the `voxel` block of the short factory, a world described as data: `42-voxel.md`, `runtime/voxel.js`, `runtime/blocks-voxel.js`, `node render/new.mjs <id> --genre process --look voxel`, see `examples/voxel/`;
   - a short comic scene, a joke or a dialogue of two characters as a vertical short, made from a spec with speech bubbles and no voice: `43-sketch.md`, `runtime/blocks-sketch.js`, `node render/new.mjs <id> --genre sketch`, see `examples/sketch/`;
   - where a sketch happens and what it is made of: a mall, a street, a metro train, a forest, a boat, a beach, a kitchen, a gym, a classroom, a supermarket, a yard, a clinic, a post office, a petrol station; clay, vinyl, felt, paper, wood; rain and snow: `45-places.md`, `runtime/sets.js`, `runtime/finish.js`, see `examples/fishing/`;
   - a sketch where something physical happens (somebody walks in, sits, slips, falls, is shown again in slow motion), or any scene put together from ready pieces: who (the cashier, the janitor, the guard, the granny...), where, on what they sit or stand, the camera, the material. `node render/new.mjs --pieces` lists them, `node render/new.mjs <id> --genre sketch --look scene --cast a,b --set X --staging Y --mix Z` starts the film: `48-scene.md`, `47-cast.md`, see `examples/wet-floor/`;
   - cats and dogs, and jokes with things (a cat pushes a vase off the table, a dog steals a sausage, a pie in the face, somebody gives, throws, drops or takes away a thing): one line of the script each, `"gag": "knock-off"` or `"do": "give", "what": "cake", "to": "ann"`; do not animate hands, paws or a flight yourself: `51-gags.md`, `50-things.md`, `49-pets.md`, see `examples/cat-vase/`, `examples/same-me/`;
   - a short like this one ("repeat this video", a meme to remake, another version of a finished film): `node render/remake.mjs scan clip.mp4 dir` first, choose the style from its sheet, write the movement as tracks, then `compare` and look at the pairs; `change` makes another style, cast or place of a finished film: `52-remake.md`. A drawn cartoon: `53-cartoon.md`; dolls, plush, a cyberpunk street: `55-dolls.md`; Klodik in 14 looks: `54-klodik.md`, see `examples/klodik-eve/`, `examples/by-friday/`;
   - a sketch with a person and not a doll (a girl in a New Year costume, a wife in the morning, a guest at a feast), or a joke that lives in a face: ready people `56-people.md`, `runtime/people.js`; feelings by name, masks for a phrase of the script and ready beats like a double take (for any character: look at the hero first with `node render/faces.mjs <who>`), and a performance taken from a video with `node render/motion.mjs clip.mp4 dir`: `57-mimic.md`, see `examples/people/`;
   - two or more characters who feel, look at each other, give, take, touch or clink (dolls and people of the block `play`): write `mood`, `see` and `acts` and no keys for eyes, heads and hands: `60-acting.md`, `runtime/alive.js`, see `examples/coffee/` and `examples/all-fine/` (a joke told by faces); somebody dances: `59-dance.md`, `runtime/dance.js`; before you call any film with characters ready: `58-natural.md`;
   - somebody walks, stands, sits or says something with the hands (any character with two legs, any style): never write angles for arms and legs, write `body` with words: `"body": [[0, "wait"], [1.2, "walk", { "to": "ann" }], [3.4, "shrug"]]`: `64-body.md`, `runtime/body.js`, see `examples/one-body/`;
   - two people touch (a hug, a handshake, a push, arm in arm, hand in hand, one carries the other) or walk side by side: never move them separately, write one act: `"acts": [{ "at": 2.4, "is": "hug", "who": "tom", "to": "ann" }]`: `66-together.md`, `runtime/together.js`, see `examples/two-bodies/`;
   - an advertisement or a film about a real product, a pack, a label: never draw the label by hand and never ask an image model for it. Describe the product in `product.json` with its own artwork and name it in `"goods"`: `69-goods.md`, `runtime/goods.js`, the block `product` for the studio and the thing `product` for characters, see `examples/not-yet/`;
   - a product film without people, with drive: a drink, a gadget, sport, a launch, "cool shots", fly-throughs, electronic music: the block `flight` (`70-flight.md`), a track first (`36-electronic-music.md`), then the shots on its beats (`41-beat-sync.md`), see `examples/energy/`;
   - a flat look: people of cut paper, a living pencil drawing, a shadow theatre: the block `drawn`, `65-drawn.md`, `runtime/drawn.js`;
   - a close-up of a doll who talks, laughs or shouts, or a doll of your own with teeth: `61-mouth.md`, `runtime/mouth.js`;
   - the nose, ears, eyelids and lashes of a doll, or any face seen close: `62-features.md`, `runtime/features.js`, `runtime/eyelids.js`;
   - hands seen close, somebody who shuffles cards or does tricks, a character at a table who plays for time: `63-hands.md`, the block `cardtable`, `runtime/hands.js`, `runtime/arms.js`; how a hand holds a thing is searched for with `node render/hold.mjs find`, never set by eye;
   - the look of a short from a spec when the user has not chosen one: build the page, run `node render/styles.mjs variants <out/film.html>`, show the user the sheet and let them pick a mixture; or a film, vhs, print, clay or neon finish and a living background by name: `46-looks.md`, `runtime/look.js`;
   - light and materials for a sketch, a teardown, a block world or a Three.js scene: a mood by name (day, evening, night, neon, window, stage), metal, glass and plastic that mirror a studio, contact shade, edges, glow, shadows on the page, the text kept readable: `44-light.md`, `runtime/light.js`;
   - a reference video to learn from: `node render/analyze.mjs ref.mp4 out/`, then read its report and sheets.
   - a film longer than ~45 s, an explainer, a story on any topic: `14-long-form.md` and `runtime/README.md`, build on `runtime/film.js`, see `examples/gps/`;
3. Show the plan as data first (style, beat grid, shots, events), then write the code. For a long film, the plan is `SCRIPT.md`: thesis, spine, through-line and the shot table (`14-long-form.md`).
4. Write the page to render fast from the start (`13-performance.md`): sprites instead of per-draw blur, no pixel readbacks in the frame loop, static layers cached. Iterate with `render.mjs --draft` on fragments.
5. After rendering, build a contact sheet (`render/contact-sheet.sh`), look at it, and fix issues by specific timecodes. Check single frames at full size with `render/still.mjs`.
