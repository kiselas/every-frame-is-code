# Motion Kit changelog

## Unreleased

- See everything the kit can draw on [one page](CATALOG.md): styles, blocks, characters, places, feelings, and who fits where. It is written from the code, and agents read it first.

## [1.5.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.5.0) · 2026-12-29

Sketches are put together from ready pieces now: who, where, what they do, how it is filmed and what it is made of. Any piece goes with any other.

### Scenes and sketches

- Film whole characters who walk, sit, talk, slip and fall. The [scene](48-scene.md) is told once, and every shot films it with its own camera, speed and replay.
- Take one of [10 ready characters](47-cast.md) with a manner of their own, [20 places](45-places.md) and 19 ways to stand, sit or ride.
- Let [cats and dogs](49-pets.md) in: ten of them, with moves, voices and clothes of their own.
- Give, throw, drop, snatch and break [things](50-things.md) with one act. The steps, the hands, the looks and the sounds follow by themselves.
- Put a [ready joke](51-gags.md) into a script with one line: the cat pushes the vase off the table, the pie lands in the face.
- Remake a short you like: [one command](52-remake.md) takes it apart, another holds your version against it, a third turns the film into another style with another cast.
- Meet [Klodik](54-klodik.md): 14 ready looks, from Father Frost to a cyborg, and 22 things to put on.
- Cast [people](56-people.md): eleven ready models with a theme, from a New Year girl to a guest in a golden helmet.
- Give a face a [feeling by name](57-mimic.md): 24 of them, or take the whole performance from a video. On a doll the brows bend, the forehead folds, the cheeks get red, and sad no longer looks cross. People, Klodik, ready characters, cats and dogs feel the same way now, with tears, a crooked smile and ears that lie down.
- Write a [phrase of the script](57-mimic.md#a-phrase-of-the-script) and get a face: 16 masks from "hurt, but holds on" to "plots something", and 8 ready beats such as a double take. `render/faces.mjs` shows any hero in all feelings on one picture, and the linter warns when a head is too small for what it feels.
- Let them [act](60-acting.md): a feeling begins, peaks and settles, the eyes lead the head and the hand, a cup goes from hand to hand. Three lines of the script, and the kit says when a scene is dead. See [Coffee first](examples/coffee/spec.json) and [Everything is fine](examples/all-fine/spec.json).
- See dolls talk and smile with a [real mouth](61-mouth.md): the upper teeth stay on the skull, the jaw takes the chin and the beard down, and behind the lips there is a tongue and the dark.
- Come close to a doll: it has a sculpted [nose and ears](62-features.md), lids that grow out of the face, lashes that sweep down with them, and full lips that make a round "o".
- Put somebody at a [card table](63-hands.md): real hands with bones, a deck of 52 sheets that bend, and seven tricks as a list of names. The arms have limits and everything is solid, so a broken wrist or a finger in a card is never drawn. `render/hold.mjs` finds how a hand holds a thing of yours. The looks, the camera and the sounds come with them. See [Nobody goes in there](examples/cards/spec.json).
- Write what the [body](64-body.md) does in words: 12 ways to stand, 13 ways to walk, 36 gestures. The weight, the steps, the counter-swing and the rest follow, on dolls, people, block figures and drawn characters alike. The linter plays every script and says when a foot slides, a hand is thrown or a gesture is cut off. See [One body for all](examples/one-body/spec.json).
- Let [two people touch](66-together.md) in one line: a hug, a handshake, a high five, a push, hand in hand, arm in arm, one carries the other. Who comes up and when, where they stop, where a hand lies and how the other one answers are worked out from both bodies. They walk with one step. On dolls, people, block figures and all three drawn styles. See [Two bodies](examples/two-bodies/spec.json).
- Film [a real product](69-goods.md): describe a can, a bottle or a box in millimetres, name the files of its artwork, and it stands in any scene with the label as it was printed. It turns, it is wet and cold, it comes apart with captions, and a doll holds it with the fingers round it and drinks. A check compares the picture with the artwork, on both sides. See [Not yet](examples/not-yet/spec.json).
- Fly round [a product](70-flight.md) with no people in the frame: twelve ready flights (over the rim, along the print, into the opening, through a tunnel of cans), a splash, ice, neon and a print that lights up, cut on the beats of a track. The lens and the shutter are real, so speed is smeared and the distance melts. `MOTION_KIT_GPU=high` renders on the strong graphics card of a laptop.
- Make them [dance](59-dance.md): twelve moves or your own poses on the beat, with weight, planted feet and hands that flow.
- Hold a film against [18 checks](58-natural.md) for natural movement and one style.
- Start from pieces: `node render/new.mjs my-film --genre sketch --look scene --cast granny,courier --set yard`. `--pieces` lists them all.

### Looks

- Three new styles: a [drawn cartoon](53-cartoon.md), [dolls](55-dolls.md) of latex, wool and plush, and cyberpunk.
- Three styles for [drawn people](65-drawn.md): cut paper on brass brads, a sketchbook with a living pencil line, and a shadow theatre.
- Floors and table tops of the doll stages lost a dark spot in the middle.
- Film a [real place](67-real.md): a forest road, a city street, a lake or a table with candles, in thirteen weathers by name, or one that turns into another in one take. Light is scattered in fog, snow, wax and leaves, wet roads mirror, rain and snow fall, and a shutter smears what is fast. See [One road, any weather](examples/realism/spec.json).
- Get a convincing 3D thing [from its drawings](68-blueprint.md): say how it looks from the side, from the front and from above, in metres, and draw the windows, seams and lamps on it. The kit makes the volume, the round edges and the gaps, and says in words what hangs in the air. Ten things are ready by name: a car, a coupe, a motorcycle, a locomotive, a tram, a sewing machine, a gramophone, a camera, an espresso machine, an armchair.
- Let it snow: outdoors a scene gets drifts, a white ground and caps on the roofs.
- Pick one of 18 [ready mixtures](46-looks.md) of style, light and material, or see your film in several of them in one image.
- Set the [light](44-light.md) with a word in sketches, teardowns and block worlds, and make things of clay, paper, felt, wood or vinyl.
- Ten [style packs](39-style-packs.md) and a pack made of your brand's colours.

### Recipes

- [Take a thing apart](40-teardown.md), [cut to the beat](41-beat-sync.md), and [build block worlds](42-voxel.md).

### Faster and safer

- Key frames in the wrong order are an error with the two seconds in it. Before, the character vanished.
- Renders are faster, take less memory, and are checked before they start.
- A cut comes exactly in its frame. With shot lengths in frames it could be one frame late.

### Upgrading from 1.4

Specs written for 1.4 still work. Key frames in the wrong order now stop the build, and the message names the two seconds to swap. Run `npm ci` in `render/`.

[Compare 1.4.0 and 1.5.0](https://github.com/kiselas/every-frame-is-code/compare/v1.4.0...v1.5.0)

## [1.4.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.4.0) · 2026-12-23

One `spec.json` and a script are now enough for a voiced vertical short. A single command checks the plan, speaks the text, renders the film and prepares the subtitles, the cover and the post. Cuts and stamps follow the spoken words, so the voice can change without redoing the film.

### Vertical shorts

- Start a film from one of 11 genres with `node render/new.mjs my-film --genre one-number`, then build it with `node render/make.mjs videos/my-film/spec.json`. The [short factory](37-short-factory.md) describes the whole line.
- Tie shots, statements and effects to words, phrases or beats instead of seconds.
- Keep text clear of the buttons in Reels, Shorts and TikTok. [Silent genres](34-silent-social.md) work with the sound off.
- Show numbers with 12 picture blocks and [rules for honest infographics](35-infographics.md).
- Read an automatic review of the rendered film: overlaps, safe areas, reading time, loudness, black and frozen frames.

### Pick a voice

- Use a free voice (Edge), your own key (Gemini, ElevenLabs, Yandex, OpenRouter), any OpenAI-style server, a model on your computer (Piper, Supertonic, TeraTTSv2, Qwen3-TTS), your own recording, or no voice at all. `node render/voice.mjs --engines` shows what is ready. See [Voice-over](38-voice-over.md).
- Get the time of every word on your computer with faster-whisper, or from the pauses of the sound.
- Stop a run before it spends more than you allow. Only a changed sentence is paid for again.
- The direct Gemini, ElevenLabs and Yandex engines pass offline tests and have not been run with a real key yet. Reports are welcome.

### Music

- Write a track at the film's tempo with a local open model, [ACE-Step 1.5](36-electronic-music.md), or bring a file. It is cut to length, faded and ducked under the voice.

### Fixed

- Rendering works when the temporary folder has an apostrophe in its path. Thanks to @eamiyatui for the report and the fix ([#6](https://github.com/kiselas/every-frame-is-code/pull/6)).
- A page with an error is reported instead of being waited for.
- The review page seeks and takes notes in WebM files that do not state their duration.

### Contributing

- Every pull request now runs the full set of checks. The [contributing guide](CONTRIBUTING.md) lists the same commands for a local run.

### Upgrading from 1.3

Existing films need no changes. Run `npm ci` in `render/`. Voices on your computer need separate Python packages and models, listed in [Voice-over](38-voice-over.md).

[Compare 1.3.0 and 1.4.0](https://github.com/kiselas/every-frame-is-code/compare/v1.3.0...v1.4.0)

## [1.3.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.3.0) · 2026-12-13

Motion Kit now covers a whole conversation, from casting the speakers to reviewing the final cut. [Try the seven interactive studies](https://kiselas.github.io/every-frame-is-code/examples/) or open `examples/index.html` in the unpacked skill.

### Characters and sound

- In [Coffee in orbit](https://kiselas.github.io/every-frame-is-code/examples/#moon), cast two roles from eight designs. Direct the speaker and listener separately, change the camera and pauses, then save an editable copy of the film.
- In [Cloud storage](https://kiselas.github.io/every-frame-is-code/examples/#dialogue), replace a line with a local recording. Mouth poses, replies and sound cues follow the new timing.
- Voice Studio supports local Qwen3-TTS VoiceDesign and CustomVoice, TeraTTSv2, Supertonic 3 and Piper. Three prepared Russian performances of *Coffee in orbit* are included. See [the audition notes](https://github.com/kiselas/every-frame-is-code/blob/v1.3.0/examples/moon/AUDITION.md) to switch takes.

### Drawing and storytelling

- Explore an exploded camera lens, a miniature bamboo fountain, a watercolour study, a train in five materials and a folding paper village. Each study includes an editable scene and a shot plan.
- Build longer films with chapters, shot timing, music cues and repeatable seeking. [Four Clocks](https://kiselas.github.io/every-frame-is-code/gps/) demonstrates a 90-second explanation.
- Draw with indexed palettes, sprites, dithering and Mode 7. Compose a four-channel score and combine it with demoscene effects as in [Sixteen Colors](https://kiselas.github.io/every-frame-is-code/pixel/).

### Rendering and review

- Render individual shots and chapters, inspect full-size stills and contact sheets, or inline a scene into one offline HTML file.
- Native-size opaque canvases can opt into raw capture. Automatic mode retries the affected chunk as PNG if raw capture fails.
- [Review a local film](https://kiselas.github.io/every-frame-is-code/render/review.html) frame by frame, align notes to the beat map and export timestamps. Compare frames for palette, contrast, grain and line structure. Check bar lengths, circle areas, line coordinates and sector angles against supplied values.
- Reduced the work per pixel for copper bars and voxel skies. Output matched the previous implementation across 384 comparison frames.

### Upgrading from 1.2

The locked renderer requires Node.js 20 or newer. Run `npm ci` in `render/` and make Chrome and FFmpeg available for MP4 export. The bundled films play in a browser with their prepared audio. Generating new voices requires separate Python dependencies and local model weights. See [Voice Studio](https://github.com/kiselas/every-frame-is-code/blob/v1.3.0/33-voice-studio.md).

[Compare 1.2.0 and 1.3.0](https://github.com/kiselas/every-frame-is-code/compare/v1.2.0...v1.3.0) · [Roadmap](https://github.com/kiselas/every-frame-is-code/blob/main/ROADMAP.md)

## [1.2.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.2.0) · 2026-09-25

Added parallel rendering, draft exports and per-frame profiling. Published the demo on GitHub Pages and fixed audio when starting playback partway through the film.

## [1.1.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.1.0) · 2026-09-25

Translated the kit into English and automated ZIP packaging for tagged releases.

## [1.0.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.0.0) · 2026-09-25

First packaged skill for code-drawn animation, with the demo film, production guides and MP4 renderer.
