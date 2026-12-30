<div align="center">

# motion-kit

**Every frame is code.** Describe a film in words, and an AI agent shoots it with code:<br>
sketches with characters who act, real places in any weather, 3D things, explainers, vertical shorts, pixel art and games.

<img src="examples/new.gif" width="720" alt="A red coupe in a neon street in the rain, a motorcycle, a gramophone and a locomotive from drawings, a card trick, characters who act and touch, a forest road where a golden evening turns into a storm, a winter road">

<sub>No footage, no image or video generator: every frame above is drawn by code from a short text file.<br>
<b><a href="https://kiselas.github.io/every-frame-is-code/">▶ Watch films live in your browser</a></b> · <a href="https://kiselas.github.io/every-frame-is-code/examples/">gallery</a> · <a href="#quick-start">install in a minute</a><br>
Made by the author of <a href="https://kisel-it.ru/">Кисель в Айти</a>, a site in Russian about AI agents, code and automation</sub>

[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)
[![Agent Skill: Claude · Codex · ChatGPT](https://img.shields.io/badge/Agent_Skill-Claude_·_Codex_·_ChatGPT-d97757)](SKILL.md)
![Canvas 2D · WebGL · Three.js · Web Audio](https://img.shields.io/badge/Canvas_2D_·_WebGL_·_Three.js_·_Web_Audio-1d3557)

</div>

[What you can make](#what-you-can-make) · [Quick start](#quick-start) · [How it works](#how-it-works) · [All chapters](#all-chapters) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Гайд на русском](https://kisel-it.ru/guides/video-from-code)

## What you can make

**A drive through any weather.** A forest road, a neon street, a lake, a table with candles, in thirteen weathers by name, or one that turns into another in a single take. Light is scattered in fog and snow, wet roads mirror, and the camera has a shutter. [How](67-real.md) · [the film as text](examples/realism/spec.json)

![One coupe: a street in the rain at night, a forest road before a storm, a frosty morning](examples/realism/preview.jpg)

**Any thing, from its drawings.** The agent says how it looks from the side, from the front and from above, in metres. The kit makes the volume, the round edges, the gaps and the glass, and says in words what hangs in the air. [How](68-blueprint.md) · [the film as text](examples/things/spec.json)

![A sewing machine, a gramophone, a camera, a motorcycle, a locomotive and a coupe](examples/things/preview.jpg)

**A film about a product.** Name the files of its artwork and the label stays as it was printed. Then fly round it: over the lid, into the opening, through a tunnel of cans, with a splash, ice and neon, cut on the drop of a track. [How](70-flight.md) · [the film as text](examples/energy/spec.json) · [the label](69-goods.md)

<img src="examples/energy/teaser.gif" width="240" alt="An energy drink can asleep in the dark, the tab goes up, and on the drop the can bursts out of a splash with its other side to the camera">

**Characters who act.** They look before they reach, hug, push each other, hold cards with real fingers, and feel 24 feelings by name. Say "hurt, but holds on" and get that face. [Acting](60-acting.md) · [faces](57-mimic.md) · [two bodies](66-together.md) · [hands](63-hands.md)

![Two bodies that touch, in paper, rubber, shadow, cubes and a sketchbook](examples/two-bodies/preview.jpg)

![Klodik, a doll, a girl, a cashier and two cats in eight feelings](examples/people/feelings.jpg)

<table>
<tr>
<td width="33%"><img src="examples/cards/preview.jpg" alt="A man with a deck of cards at a table"><br><b>A card table</b><br><sub>Seven tricks as a list of names. <a href="63-hands.md">63</a></sub></td>
<td width="33%"><img src="examples/cat-vase/preview.jpg" alt="A cat, a vase and a courier"><br><b>Ready jokes</b><br><sub>A cat, a vase, a pie in the face: one line each. <a href="51-gags.md">51</a></sub></td>
<td width="33%"><img src="examples/coffee/preview.jpg" alt="A couple and a cup of coffee"><br><b>A scene of two</b><br><sub>Feelings that begin, peak and leak. <a href="60-acting.md">60</a></sub></td>
</tr>
<tr>
<td width="33%"><img src="examples/teardown/preview.jpg" alt="A flashlight taken apart"><br><b>Take it apart</b><br><sub>List the parts, it opens along its axis. <a href="40-teardown.md">40</a></sub></td>
<td width="33%"><img src="examples/voxel/preview.jpg" alt="A water tower in a block world"><br><b>Block worlds</b><br><sub>Explain anything in a small town. <a href="42-voxel.md">42</a></sub></td>
<td width="33%"><img src="examples/people/preview.jpg" alt="Five girls in five themes"><br><b>A cast to choose from</b><br><sub>People, dolls, Klodik, cats and dogs. <a href="56-people.md">56</a></sub></td>
</tr>
</table>

And also: [voiced vertical shorts](37-short-factory.md) from one file, [explainers of 1-3 minutes](14-long-form.md), [cuts on the beat](41-beat-sync.md) of your track, [music](18-music-generation.md) written by code, [ten style packs](39-style-packs.md) and one of your brand's colours, [pixel films](15-pixel-retro.md), [games](10-games-juice.md).

## Quick start

motion-kit is packaged as a skill in the open [Agent Skills](https://agentskills.io) format: a folder with a `SKILL.md`. The same skill works in Claude and in ChatGPT; only the install location differs.

| Where | How to install |
|---|---|
| **Claude Code** | `git clone https://github.com/kiselas/every-frame-is-code ~/.claude/skills/motion-kit` |
| **Codex** (CLI, IDE, app) | `git clone https://github.com/kiselas/every-frame-is-code ~/.agents/skills/motion-kit` |
| **ChatGPT** | download [motion-kit.zip](https://github.com/kiselas/every-frame-is-code/releases/latest/download/motion-kit.zip), then Plugins → Skills → Create → Upload from computer |
| **Claude.ai / Claude Desktop** | the same [motion-kit.zip](https://github.com/kiselas/every-frame-is-code/releases/latest/download/motion-kit.zip), then Customize → Skills → Upload |

For a single project, clone into `.claude/skills/motion-kit` or `.agents/skills/motion-kit` inside the repository. The agent picks up the skill on its own when the task is about graphics or animation. To call it explicitly: `/motion-kit` in Claude Code, `$motion-kit` in Codex, `@motion-kit` in ChatGPT. Try:

```
A 6-second vertical shot: a red coupe on a neon street in the rain at night, seen from behind.
```
```
A sketch of two: she is offended, he brings coffee. Dolls, a kitchen, one joke, 10 seconds.
```
```
Make a 20-second film about the history of clocks in an engraving style, 1080p, with music.
Show the plan as data first, then the code, then render it and review the contact sheet.
```

Rendering to MP4 needs Node, Chrome and ffmpeg, so it works where the agent has a terminal: Claude Code and Codex. In ChatGPT and Claude.ai the skill helps plan and write the film, and you render it locally with the command below.

**Without skill support.** Copy the folder to `docs/motion/` and add this to `CLAUDE.md` or `AGENTS.md`:

```
Before any work on graphics, animation or games, read docs/motion/00-agent-brief.md,
then the files relevant to the task.
```

In a plain chat, attach `00-agent-brief.md` and one or two topic files.

## How it works

A film is a short text file, and a frame is a pure function of time: `draw(ctx, t)`. This is the whole street from the top of the page:

```json
{ "block": "world", "place": "street", "weather": "nightrain", "car": "coupe", "go": 11, "cam": "chase", "moments": 6 }
```

```bash
node render/new.mjs my-film --genre sketch   # start from a genre
node render/make.mjs videos/my-film/spec.json   # check, voice, build, render, review
```

- **Any second is ready at once.** A frame does not depend on the one before it, so a render is even however long a frame takes.
- **One word is one change.** Another weather, another cast or another curve, and the rest of the film stays as it was.
- **Mistakes are named before the render.** The linter says that a foot slides, a hand misses the cup, a headlight hangs in the air or a text is too long to read.
- **Sound follows the picture.** Music, steps and cuts read the same list of events as the drawing.

Without rules a model makes the same screensaver every time: a dark navy background, a neon gradient, particles "for atmosphere", everything moving at once. The chapters of the kit are there to close those gaps, and the engine keeps what must not be left to luck: weight, contact, light, timing.

## Rendering

```bash
cd render && npm ci
node render.mjs ../film.html ../film.mp4              # the whole film with sound
node render.mjs ../film.html ../part.mp4 --from 20 --to 35 --draft   # quick preview of a fragment
node render.mjs ../film.html ../film.mp4 --profile    # where the time goes, by timecode
./contact-sheet.sh ../film.mp4 ../sheet.png           # 2 frames per second on one image
```

Frames are captured over CDP and rendered by several browsers in parallel: the 60 s demo renders in about 3 minutes on a laptop, and a draft of a fragment in seconds. What makes a page fast or slow to render is measured in [13-performance.md](13-performance.md).

Use Node.js 20 or newer, Google Chrome and ffmpeg. The page must expose `window.__meta`, `window.__draw(t)` and `window.__ready`. See [01-pipeline.md](01-pipeline.md) and [render/README.md](render/README.md).

The full demo film (1080p, 60 fps, with sound):

```bash
node render.mjs ../examples/demo/demo.html ../examples/demo/demo.mp4
```

## More films

### The demo film

<img src="examples/demo/teaser.gif" width="720" alt="Demo film teaser: fire, engraving, 3D sphere, palette montage, pixel game, transition catalog, contact sheet, final title">

The one-minute film was made strictly by this kit. Each scene shows one capability in its own style:

<table>
<tr>
<td width="33%"><img src="examples/demo/stills/01-terminal.jpg" alt="Terminal"><br><b>Typing and particles</b><br><sub>Text types itself out, then scatters into particles. <a href="08-kinetic-typography.md">08</a> · <a href="07-effects-cookbook.md">07</a></sub></td>
<td width="33%"><img src="examples/demo/stills/02-fire.jpg" alt="Fire"><br><b>Stateless fire</b><br><sub>650 particles, sprites, additive blending, film grain. <a href="07-effects-cookbook.md">07</a></sub></td>
<td width="33%"><img src="examples/demo/stills/03-engraving.jpg" alt="Engraving"><br><b>Determinism</b><br><sub>A line draws an astrolabe, the frame rewinds and replays exactly. <a href="01-pipeline.md">01</a> · <a href="04-motion-easing.md">04</a></sub></td>
</tr>
<tr>
<td><img src="examples/demo/stills/04-sphere.jpg" alt="3D sphere"><br><b>3D when you need it</b><br><sub>Three.js, bloom, ACES, 20,000 shader particles. <a href="11-threejs.md">11</a></sub></td>
<td><img src="examples/demo/stills/05-palettes.jpg" alt="Palettes"><br><b>12 styles, one composition</b><br><sub>Cuts on the beat, accelerating toward the peak. <a href="03-visual-style.md">03</a> · <a href="06-montage.md">06</a></sub></td>
<td><img src="examples/demo/stills/06-game.jpg" alt="Pixel game"><br><b>Game feel</b><br><sub>Hitstop, screen shake, squash &amp; stretch, speed ramp. <a href="10-games-juice.md">10</a></sub></td>
</tr>
<tr>
<td><img src="examples/demo/stills/07-transitions.jpg" alt="Transition catalog"><br><b>Transitions are data</b><br><sub>Iris, push, luma, wave, burn, whip pan. <a href="05-transitions.md">05</a></sub></td>
<td><img src="examples/demo/stills/08-qa.jpg" alt="Contact sheet"><br><b>Checked like a director</b><br><sub>A contact sheet and fixes by timecode. <a href="12-render-qa.md">12</a> · <a href="09-audio-sync.md">09</a></sub></td>
<td><img src="examples/demo/stills/09-finale.jpg" alt="Finale"><br><b>CRT finale</b><br><sub>Shader post-processing: distortion, scanlines, aberration. <a href="07-effects-cookbook.md">07</a></sub></td>
</tr>
</table>

Watch it live at [kiselas.github.io/every-frame-is-code](https://kiselas.github.io/every-frame-is-code/): the page draws every frame in your browser as you watch. Or open [`examples/demo/demo.html`](examples/demo/demo.html) locally in Chrome. Click to turn on sound, space pauses, arrow keys seek.

### Films of 1-3 minutes

Long films need more than good frames: a question, a through-line, chapters, callbacks, and a way to make 20-70 shots feel like one film. [14-long-form.md](14-long-form.md) is the method; [runtime/film.js](runtime/) is the machinery every long film needs (a tempo map, shots measured in bars, transitions, a HUD that carries state, statement text, counters, themes, line art and a globe, a score on the same clock, a live preview). The worked example, [examples/gps/](examples/gps/), is a 90-second explainer on how GPS finds you, in five chapters, with the error of your position as the through-line.

**[▶ Watch Four Clocks live in your browser](https://kiselas.github.io/every-frame-is-code/gps/)** · source: [examples/gps/film.html](examples/gps/film.html) · script and sources: [examples/gps/SCRIPT.md](examples/gps/SCRIPT.md)

To learn from someone else's film: `node render/analyze.mjs reference.mp4 out/` writes a report on its shots, pace, tempo and cuts, with contact sheets.

### Vertical video

Reels, Shorts and TikTok are a different screen: 9:16, the platform's own interface over the edges, a hook in the first second, text read at arm's length. [19-vertical.md](19-vertical.md) is the frame (safe zones, three bands, type, fonts for Cyrillic and other non-Latin scripts, tools), [34-silent-social.md](34-silent-social.md) is the film (the contract with a viewer who has the sound off, the word budget, eleven genres and what each demands), [35-infographics.md](35-infographics.md) is the picture (how a diagram proves a claim instead of decorating it), and `runtime/film.js` switches to portrait defaults when `H > W`. The worked example, [examples/lyapunov/](examples/lyapunov/), is a 50-second film in Russian about the mathematician Alexey Lyapunov: a rubber stamp that lands, a flowchart that runs, a program that assembles itself, a stamp that is struck out.

<div align="center">
<img src="examples/lyapunov/preview.jpg" width="270" alt="Lyapunov: the 1953 article that attacked cybernetics and the 1954 dictionary page stamped as pseudoscience">
</div>

Spec: [examples/lyapunov/spec.json](examples/lyapunov/spec.json) (voiced, version 2) · script, facts and sources: [examples/lyapunov/SCRIPT.md](examples/lyapunov/SCRIPT.md) · the silent first version, a [live page](https://kiselas.github.io/every-frame-is-code/lyapunov/): [v1/](examples/lyapunov/v1/)

For a series, [37-short-factory.md](37-short-factory.md) is the line: a voiced, subtitled short is described by one `spec.json` (a voice text, shots tied to the spoken words, picture blocks, a music plan, facts with sources), and `node render/make.mjs spec.json` lints it, synthesizes the voice (free Edge TTS or OpenRouter), builds the film, renders it, reviews it against the rules above and writes the captions, the cover and the post text.

### Talking characters

[Coffee in orbit](examples/moon/film.html) opens a two-person animation studio. Click **Студия** to cast either role from eight original designs. Set the costume, colours and temperament. In **Режиссура и звук**, choose from 44 performances for each speaker and listener, edit pauses, change a camera angle or replace the audio. The standalone HTML saves a new editable film. The source page saves a replacement `voice.js`.

[![Lika and Tiko watch a coffee cup lift off](examples/moon/preview.jpg)](examples/moon/film.html)

Text-to-speech powered by [TeraTTSv2 by TeraSpace](https://huggingface.co/TeraSpace/TeraTTSv2). The [alternate Qwen3-TTS performances](examples/moon/AUDITION.md) include Serena and Ryan in CustomVoice and original characters in VoiceDesign. All three editions include prepared audio. See [Voice Studio](33-voice-studio.md) to generate new takes locally.

[Character Factory](30-character-factory.md) · [Acting](31-acting.md) · [Director and export](32-director.md) · [Voice Studio](33-voice-studio.md) · [Credits](examples/moon/CREDITS.md)

[Cloud storage](examples/dialogue/film.html) is an original Russian-language short. Nika and Beep trade lines, follow a falling drop with their eyes and react to each other. Click **▶ Слушать** to play. Choose **Озвучка** to replace a line with a local recording.

[![Nika and Beep in their recording booth](examples/dialogue/preview.jpg)](examples/dialogue/film.html)

[How to stage and dub a conversation](29-dialogue.md) · [Script](examples/dialogue/SCRIPT.md) · [Sources and credits](examples/dialogue/CREDITS.md)

### Interactive studies

Open [the live gallery](https://kiselas.github.io/every-frame-is-code/examples/) or [the offline gallery](examples/index.html) in Chrome. Every film has a shot plan, an editable example and a reusable drawing API.

| [Iris](examples/anatomy/film.html) | [The bamboo clock](examples/diorama/film.html) |
|---|---|
| ![An exploded camera lens](examples/anatomy/preview.jpg) | ![A bamboo fountain in a miniature garden](examples/diorama/preview.jpg) |
| [Anatomy](24-anatomy.md) · Drag to orbit, scrub to separate the optical groups. | [Diorama](25-diorama.md) · Switch finishes as the fountain tips. |
| [Poppy](examples/paint/film.html) | [Summit line](examples/craft/film.html) |
| ![Poppies painted in a field journal](examples/paint/preview.jpg) | ![A toy locomotive on an Alpine viaduct](examples/craft/preview.jpg) |
| [Paint](26-paint.md) · Build up pigment, then follow a pressure-sensitive pen. | [Craft](27-craft.md) · Compare five relief materials, lit pixels and ASCII. |

[Review a local film](render/review.html) with a beat map and timestamped notes. [Studio tools](28-studio.md) also cover adaptive motion blur, reference frame comparisons and checks for chart geometry.

### Pop-up papercraft

[The turning field](examples/paper/film.html) opens a windmill by a canal, turns the sails once and folds the village away. Open the HTML locally in Chrome and click for sound. The three prints below show the same frame at four seconds.

<img src="examples/paper/preview.jpg" width="900" alt="The same paper windmill in green May, ochre harvest and blue frost inks">

[Build a paper scene](23-papercraft.md) · [Canvas runtime](runtime/paper.js) · [Shot plan](examples/paper/SCRIPT.md) · [Inspiration](sources.md#pop-up-papercraft)

Append `?print=harvest&frame=square` or `?print=frost&frame=portrait` to the page URL to change the inks and framing. Both [render tools](render/README.md) accept the same parameters.

### Pixel and retro

A limit is a style. 160×90 pixels, 16 colors and four sound channels take away the defaults a model reaches for (gradients, glow, navy and amber) and leave what it does well: composition, timing, shapes. The pixel toolkit borrows the best ideas of [Pyxel](https://github.com/kitao/pyxel), PICO-8 and the demoscene and rebuilds them around `draw(t)`:

<div align="center">
<img src="examples/pixel/teaser.gif" width="720" alt="Sixteen Colors: a blinking pixel, one landscape in three palettes, plasma and tunnel, a Mode 7 road with a text-drawn hero, a full-color sunset squeezed into 16 colors">
</div>

**[▶ Watch Sixteen Colors live in your browser](https://kiselas.github.io/every-frame-is-code/pixel/)** · source: [examples/pixel/film.html](examples/pixel/film.html) · script: [examples/pixel/SCRIPT.md](examples/pixel/SCRIPT.md)

| | What you get | Read |
|---|---|---|
| **Pixel screen** | an indexed-color framebuffer: `pal`, `dither(alpha)`, `clip`, `camera`, sprites written as text, a 3×5 font, a Mode 7 perspective floor with billboards. Palette maps fade, flash and cycle a whole picture without redrawing | [15-pixel-retro.md](15-pixel-retro.md) · [runtime/pixel.js](runtime/pixel.js) |
| **Post pass** | any canvas, a Three.js scene included, shrunk and snapped to a palette with an ordered Bayer dither on the GPU: the *Obra Dinn* look, stateless | [15-pixel-retro.md](15-pixel-retro.md) |
| **Dithered transitions** | `bayer`, `bayerwipe`, `pixelate`, `squares`, drop-in for `Film.create({ transitions })` | [15-pixel-retro.md](15-pixel-retro.md) |
| **Chiptune from text** | a whole score as a short MML string on four channels, plus 8-bit sound effect presets, on the film's tempo map | [16-chiptune.md](16-chiptune.md) · [runtime/chip.js](runtime/chip.js) |
| **Demoscene effects** | plasma, tunnel, rotozoom, copper bars, metaballs, starfield, a stateless fire and more: a formula of (x, y, t) through a palette ramp | [17-demoscene.md](17-demoscene.md) · [runtime/pixel-fx.js](runtime/pixel-fx.js) |

<table>
<tr>
<td width="33%"><img src="examples/pixel/stills/01-one.jpg" alt="One pixel becomes a screen"><br><b>One pixel, one screen</b><br><sub>A counter runs 1 to 14,400 while the screen lights up.</sub></td>
<td width="33%"><img src="examples/pixel/stills/02-palettes.jpg" alt="One landscape, three palettes"><br><b>One drawing, many palettes</b><br><sub>Indexes, not colors: Game Boy, CGA, then 16 colors.</sub></td>
<td width="33%"><img src="examples/pixel/stills/03-plasma.jpg" alt="Plasma"><br><b>Every pixel is a formula</b><br><sub>Stateless effects: seek anywhere.</sub></td>
</tr>
<tr>
<td><img src="examples/pixel/stills/04-world.jpg" alt="Mode 7 road with a hero"><br><b>Sprites are text</b><br><sub>A hero from a grid of characters on a Mode 7 road.</sub></td>
<td><img src="examples/pixel/stills/05-anything.jpg" alt="A full-color picture squeezed into 16 colors"><br><b>Squeeze anything</b><br><sub>The post pass turns 16.7 million colors into 16.</sub></td>
<td><img src="examples/pixel/stills/06-end.jpg" alt="Ending"><br><b>The callback</b><br><sub>Back to one pixel, with the three limits typed under it.</sub></td>
</tr>
</table>

## All chapters

Start with [CATALOG.md](CATALOG.md): every style, character, place and move on one page, written from the code. [00-agent-brief.md](00-agent-brief.md) has the condensed rules for an agent, and [SKILL.md](SKILL.md) says which chapter a task needs.

<details>
<summary><b>Foundations: how a frame, a move and a cut are made</b></summary>

| File | About |
|---|---|
| [00-agent-brief.md](00-agent-brief.md) | Condensed rules for the agent. The main file |
| [01-pipeline.md](01-pipeline.md) | Architecture: draw(t), scene timeline, determinism, buffers |
| [02-prompting.md](02-prompting.md) | How to brief a task, prompt templates, phrases for revisions |
| [03-visual-style.md](03-visual-style.md) | Palettes, light, composition, texture, color grading |
| [04-motion-easing.md](04-motion-easing.md) | Curves, springs, timing, animation principles, camera |
| [05-transitions.md](05-transitions.md) | Transition catalog: Canvas 2D and GLSL |
| [06-montage.md](06-montage.md) | Editing: cuts, rhythm, structure, speed ramp |
| [07-effects-cookbook.md](07-effects-cookbook.md) | Noise, particles, fire, smoke, glow, grain, shaders |
| [08-kinetic-typography.md](08-kinetic-typography.md) | Animated text and captions for voice-over |
| [10-games-juice.md](10-games-juice.md) | Game feel: controls, hitstop, screen shake, camera |
| [11-threejs.md](11-threejs.md) | 3D: lighting, post-processing, shader particles |
| [12-render-qa.md](12-render-qa.md) | Rendering, contact sheets, review checklist |
| [13-performance.md](13-performance.md) | Fast pages and fast renders: measured costs of canvas operations, render pipeline, profiling |
| [14-long-form.md](14-long-form.md) | Films of 1-3 minutes: thesis, spine, through-line, statements, chapters, callbacks, script as data |

</details>

<details>
<summary><b>Real places and 3D things</b></summary>

| File | About |
|---|---|
| [67-real.md](67-real.md) | A real place in real weather: thirteen weathers by name, light in the air and inside things, wet roads that mirror, rain, snow and a shutter. [One road, any weather](examples/realism/spec.json) |
| [68-blueprint.md](68-blueprint.md) | A 3D thing from its drawings: outlines from the side, the front and above, everything else drawn on them, and a check that says in words what is wrong. [Six things nobody modelled](examples/things/spec.json) |

</details>

<details>
<summary><b>Characters: bodies, faces, acting</b></summary>

| File | About |
|---|---|
| [47-cast.md](47-cast.md) | Ten ready characters for sketches: the cashier, the yard keeper, the guard, the plumber, the granny from the bench and others, each with a look, a thing in the hand, a line and a manner |
| [48-scene.md](48-scene.md) | Scenes put together from pieces: whole characters who walk, sit, slip and fall, nineteen stagings from a bench to a rowing boat, twelve camera shots, replays in slow motion. [A wet floor in a supermarket](examples/wet-floor/spec.json) |
| [49-pets.md](49-pets.md) | Ten cats and dogs for scenes: they jump on the table, wash a paw, chase a tail, talk with a meow. [A cat, a vase and a courier](examples/cat-vase/spec.json) |
| [50-things.md](50-things.md) | Things in the hands: give, throw and catch, drop, snatch, eat, knock off the table. Vases break, pies stick, who looks where follows by itself |
| [51-gags.md](51-gags.md) | Nine ready jokes, each one line of the script: the cat and the vase, a pie in the face, the stolen sausage, the box that fits. [New year, same me](examples/same-me/spec.json) |
| [54-klodik.md](54-klodik.md) | Klodik: a small square character with 14 ready looks and 22 things to put on. [Were you good this year?](examples/klodik-eve/spec.json) |
| [55-dolls.md](55-dolls.md) | Dolls of latex, wool and plush on a puppet stage, and a cyberpunk street |
| [56-people.md](56-people.md) | Eleven ready people with a theme: New Year, an office, a cafe, a party, a feast. [Five girls, five themes](examples/people/spec.json) |
| [57-mimic.md](57-mimic.md) | Faces that feel something, on any character: 24 feelings, 16 masks for a phrase of the script ("hurt, but holds on"), 8 ready beats (a double take, a slow burn), a sheet of all feelings with one command, and a real performance taken from a video |
| [58-natural.md](58-natural.md) | Natural and of one piece: 18 checks for a film with characters before you call it ready |
| [59-dance.md](59-dance.md) | A dance in one line: twelve moves, or your own poses on the beat; the engine keeps the weight, the feet and the flow |
| [60-acting.md](60-acting.md) | Acting: feelings that begin, peak and leak, looks that lead, hands that meet, and a check that names a dead scene. [Coffee first](examples/coffee/spec.json), [Everything is fine](examples/all-fine/spec.json) |
| [61-mouth.md](61-mouth.md) | The mouth of a character: teeth that stay on the skull, a jaw that moves, lips that open over them |
| [62-features.md](62-features.md) | The rest of a face in a close-up: a nose, ears, eyelids and lashes that grow out of it |
| [63-hands.md](63-hands.md) | Hands with bones that hold things, and a card table: seven tricks as a list of names. [Nobody goes in there](examples/cards/spec.json) |
| [64-body.md](64-body.md) | The body in words: 12 ways to stand, 13 ways to walk, 36 gestures, for any character and any style. [One body for all](examples/one-body/spec.json) |
| [66-together.md](66-together.md) | Two bodies that touch: a hug, a push, arm in arm, in step, in one line and for every style. [Two bodies](examples/two-bodies/spec.json) |
| [69-goods.md](69-goods.md) | A real product with its own label: exact in the studio, taken apart, in the hand of a character. [Not yet](examples/not-yet/spec.json) |
| [70-flight.md](70-flight.md) | A product filmed like an energy drink advert: flights of the camera, a splash, ice, neon, cuts on the drop. [Wide awake](examples/energy/spec.json) |

</details>

<details>
<summary><b>Shorts and social video</b></summary>

| File | About |
|---|---|
| [19-vertical.md](19-vertical.md) | Vertical video for Reels, Shorts and TikTok: 1080×1920, safe zones, type, non-Latin fonts, text-fit checks, review |
| [34-silent-social.md](34-silent-social.md) | Silent social video: the contract with a muted viewer, the word budget, eleven genres (how it works, one life, one number, timeline, versus, myth vs fact, countdown, process, statement, teaser, loop) and their requirements |
| [35-infographics.md](35-infographics.md) | Infographics in motion: claim types, the label test, encodings people read accurately, yardsticks, motion as data, density limits for a phone, a worked critique |
| [37-short-factory.md](37-short-factory.md) | A line for voiced vertical shorts: one `spec.json` per video, picture blocks, anchors on spoken words, and the tools that lint, voice, build, render, review and package it |
| [38-voice-over.md](38-voice-over.md) | Pick a voice: free, by your own key (Gemini, ElevenLabs, Yandex, OpenRouter, any OpenAI-style server), on your computer, your own recording, or none; one command shows what is ready |
| [40-teardown.md](40-teardown.md) | Teardown shorts: list the parts of an object in the spec, and it opens along its axis, names every part in turn and closes again. Eleven part shapes, a genre template, and [a flashlight](examples/teardown/spec.json) as the example |
| [41-beat-sync.md](41-beat-sync.md) | Beat sync: name an mp3 in the spec and the short is cut to it. Shots and accents land on the real beats of the track, also when its tempo drifts or changes, the reveal meets the drop, and the build measures the cuts on the finished video. The genre `beat-cut` and [an example](examples/beat/spec.json) |
| [42-voxel.md](42-voxel.md) | Block worlds: a short told in a small world of cubes. The world is data (an island, houses, trees, your own layers), the moves are data (build, paint, look, name, ride), and the light, the shadows and the camera are done for you. Example: [examples/voxel/](examples/voxel/) |
| [43-sketch.md](43-sketch.md) | A sketch short from a spec: two block characters, one joke in five shots, speech bubbles, reactions, a still beat before the punchline. [The smart lock](examples/sketch/spec.json) is the example |
| [52-remake.md](52-remake.md) | Take a short apart, tell it anew, hold it against the original, turn it into another one with one command |

</details>

<details>
<summary><b>Looks: styles, light, materials</b></summary>

| File | About |
|---|---|
| [39-style-packs.md](39-style-packs.md) | Style packs: a look as one JSON file (two themes, two fonts, a texture) that any short can wear without a change to its shots. Ten packs in [styles/](styles/), a check for contrast and fonts, `film.html?pack=id` to restyle a finished film, a matrix that shows one film in all of them, a pack made from a brand's own colours, and [a live gallery](https://kiselas.github.io/every-frame-is-code/styles/) |
| [44-light.md](44-light.md) | Light, shaders and materials: a mood in one word for a sketch, a teardown, a block world or a Three.js scene of your own. Lamps that light a town at night, metal and glass that mirror a studio. Contact shade, edges, glow, shadows on the page, and a light that closes in on the punchline, never stronger than the text can bear |
| [45-places.md](45-places.md) | Places and materials for a sketch: a mall, a busy street, a metro train, a forest, a boat on a lake, a beach, a kitchen, a gym, a classroom, a supermarket, a yard, a clinic, a petrol station, each with a life of its own and one thing that joins the joke. Built of blocks, clay, vinyl, felt, paper or wood |
| [46-looks.md](46-looks.md) | The finish of a whole film in one word (film, vhs, print, clay, neon), backgrounds that live on the beat, 18 ready mixtures, and a sheet that shows your film in them to choose by eye |
| [53-cartoon.md](53-cartoon.md) | A drawn cartoon: outlines, big faces, hands that say something. [By Friday](examples/by-friday/spec.json) |
| [65-drawn.md](65-drawn.md) | Drawn people on a real skeleton: cut paper, a sketchbook, a shadow theatre |
| [15-pixel-retro.md](15-pixel-retro.md) | Pixel art and retro looks: fixed palettes, dithering, sprites as text, Mode 7, the palette post pass, dithered transitions |
| [17-demoscene.md](17-demoscene.md) | Per-pixel effects as functions of (x, y, t): plasma, tunnel, rotozoom, copper bars, fire and more |
| [23-papercraft.md](23-papercraft.md) | Printed cutouts, moving hinges, pinned parts, projected shadows and paper sounds |
| [Style studies](22-style-studies.md) · [gallery](examples/index.html) | Matched comparisons of motion, material and finish |
| [Anatomy](24-anatomy.md) · [Diorama](25-diorama.md) | Mechanical assemblies, orthographic rendering and miniature worlds |
| [Paint](26-paint.md) · [Craft](27-craft.md) | Pressure-sensitive strokes, washes, relief, pixel lighting and character cells |

</details>

<details>
<summary><b>Music, sound and tools</b></summary>

| File | About |
|---|---|
| [09-audio-sync.md](09-audio-sync.md) | Music with Web Audio, offline rendering, voice-over, mixing |
| [16-chiptune.md](16-chiptune.md) | A score as text: MML on four channels, 8-bit sound effects, synced to the film's tempo map |
| [18-music-generation.md](18-music-generation.md) | A score from a plan: key, style and an energy per section become chords, bass, hook, groove and fills; a linter and an audio report for music you cannot hear |
| [36-electronic-music.md](36-electronic-music.md) | Electronic music for a film without hunting for a licensed track: a local open-source model (ACE-Step 1.5, MIT) makes house, techno, lo-fi, synthwave and more at the film's tempo, a prompt library, a tempo fit and a grid check for music you cannot hear; Strudel patterns as a fallback; a list of what to use and what to avoid, with licences |
| [Studio](28-studio.md) | Beat maps, review notes, adaptive blur, frame comparisons and chart checks |
| [runtime/](runtime/) | `film.js`: the runtime for long and vertical films; `pixel.js`, `pixel-fx.js` and `chip.js` for pixel and retro films; `compose.js` and `music-lint.js` for generated music; `blocks.js` and `short.js` for the short factory; and `inline.mjs` to fold a film into one file |
| [render/](render/) | Render, contact sheets, stills, reference breakdown, beat maps (Node + Playwright + ffmpeg) |
| [bench/](bench/) | The benchmark: the same film tasks given to an agent with the kit and without it, rendered, measured and put side by side for a blind vote. Shows what the kit adds on a new model and which chapters it no longer needs |
| [scripts/pack-skill.sh](scripts/pack-skill.sh) | Builds `motion-kit.zip` for ChatGPT and Claude.ai. Releases build it automatically: just push a `vX.Y.Z` tag |
| [sources.md](sources.md) | Sources and further reading |

</details>

<details>
<summary><b>Films with their sources</b></summary>

| File | About |
|---|---|
| [examples/demo/](examples/demo/) | Demo film: script and source |
| [examples/gps/](examples/gps/) | Four Clocks: a 90 s explainer built on the runtime, with its script and sources |
| [examples/pixel/](examples/pixel/) | Sixteen Colors: a 64 s pixel film that uses the whole pixel toolkit, with its script |
| [examples/lyapunov/](examples/lyapunov/) | Lyapunov: a 60 s voiced vertical short for Reels and Shorts (in Russian) built from one `spec.json`, with its script, facts and sources; `v1/` is the silent hand-drawn first version |
| [examples/paper/](examples/paper/) | The turning field, an eight-second pop-up loop in three palettes and three formats |

</details>

## Contributing

Pull requests are welcome: new effect recipes, transitions, prompts that worked for you (with the result), fixes to the code. When you submit a prompt, include a link to the video or its contact sheet.

## Author

Made by the author of [Кисель в Айти](https://kisel-it.ru/), a site in Russian with guides
and free practice on AI agents, code and automation.

## License

MIT
