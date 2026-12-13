# Sources and further reading

This kit draws on open community material and the classics of animation, film editing, and game design.

## Pop-up papercraft

[Shikhar's Papercraft](https://github.com/xikhar/papercraft) ([MIT](https://github.com/xikhar/papercraft/blob/main/LICENSE)) inspired the use of hinged printed stock, tinted shadows and a shallow band of focus. See the upstream [material notes](https://github.com/xikhar/papercraft/blob/main/skills/papercraft/references/look.md) and [motion notes](https://github.com/xikhar/papercraft/blob/main/skills/papercraft/references/motion.md). Motion Kit supplies its own [Canvas implementation](runtime/paper.js), [guide](23-papercraft.md) and [windmill artwork and score](examples/paper/film.html).

## Interactive studies and review tools

For talking characters see [research and viewing notes](29-dialogue.md#references-to-study) and [the Russian voices, training data and Three.js credits](examples/dialogue/CREDITS.md).

The [moon café](examples/moon/CREDITS.md) includes original geometry, procedural animation and locally processed speech. [Voice Studio](33-voice-studio.md) lists the optional Python tools, models and attribution for new recordings.

The [study catalogue](22-style-studies.md) links to the techniques behind these independent implementations. The gallery thumbnails come from the local scenes.

| Studies | References |
| --- | --- |
| Iris and the garden | [Anatomy Reveal](https://github.com/annnguyentt/anatomy-reveal-skill), [Open 3D Skills](https://github.com/Moh4696/open-3d-skills), [Diorama](https://github.com/educlopez/diorama) |
| Poppy | [p5.brush](https://github.com/acamposuribe/p5.brush), [perfect-freehand](https://github.com/steveruizok/perfect-freehand) |
| Summit line | [Craft Diorama](https://github.com/ID10-Soft/craft-diorama), [Pixelcore](https://github.com/xikhar/pixelcore), [ASCII Motion](https://github.com/zgyk4167/ascii-motion) |
| Studio | [Motion Educator](https://github.com/zeative/motion-educator), [Explainer Film](https://github.com/FrancyJGLisboa/explainer-film), [Motion Graphics](https://github.com/igorls/motion-graphics) |

## Motion design and review

[Emil Kowalski's skills](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e) are published under the [MIT license](https://github.com/emilkowalski/skills/blob/5206a950b715e0cabe7043ea0b2304332b91494e/LICENSE). The references below adapt their UI motion methods to time-driven shots, edits over recorded footage, and browser interactions.

| Upstream skill | Motion Kit adaptation |
| --- | --- |
| [animate](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/animate) | [Purpose, curve, and duration](20-motion-design.md#give-each-movement-a-job) |
| [animate-expo](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/animate-expo) | [Live input, release, and interruption](20-motion-design.md#handle-live-input) |
| [choreograph](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/choreograph) | [Roles, cue relationships, and event timing](20-motion-design.md#stage-the-beat) |
| [animation-vocabulary](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/animation-vocabulary) | [Translate a feel into a visible result](20-motion-design.md#turn-a-feel-into-a-testable-brief) |
| [review-animations](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/review-animations) | [Findings grounded in playback, frames, or code](21-motion-review.md#review-an-existing-scene) |
| [find-animation-opportunities](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/find-animation-opportunities) | [Identify moments that need a cue](21-motion-review.md#find-opportunities-or-simplify-existing-motion) |
| [remove-animations](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/remove-animations) | [Remove competing motion while preserving the cue](21-motion-review.md#find-opportunities-or-simplify-existing-motion) |
| [improve-animations](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/improve-animations) | [Prioritized, self-contained plans](21-motion-review.md#turn-a-broad-audit-into-executable-plans) |
| [animation-performance](https://github.com/emilkowalski/skills/tree/5206a950b715e0cabe7043ea0b2304332b91494e/skills/animation-performance) | [Separate live jank from slow export](21-motion-review.md#diagnose-dropped-frames-and-slow-export-separately) |

## Code animation with Opus

- [iArt: How to Make an Animation Where Every Frame Is Drawn in JavaScript](https://www.iart.ai/blog/ai-javascript-animation): the draw(t) architecture, seeded randomness, a shared timeline for picture and sound, contact sheets, typical first-draft mistakes. The article comes from a commercial service, but the method it describes is open.
- [iart-ai/javascript-animation-skills](https://github.com/iart-ai/javascript-animation-skills): open agent skills (drawing, storyboard, MP4 rendering, Web Audio soundtrack), MIT.
- [Anthropic: Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5): official guidance, including naming the frontend patterns to avoid explicitly.
- [newfacedesign: Opus 5.5 paints, animates and scores music with code alone](https://newfacedesign.com/blog/claude-opus-5-5-art-animation-from-code): a review of videos shared on social media and a sober look at survivorship bias.
- [vc.ru: Opus 5.5 for graphics, games and animation](https://vc.ru/ai/3154245-opus-5-5-anthropic-grafika-animatsiya) (in Russian)

## Prompt collections

- [TripoGrowthLab/awesome-opus-5-5-prompts](https://github.com/TripoGrowthLab/awesome-opus-5-5-prompts): 3D scenes, games, animation and simulations with links to the originals.
- [Hyper3D: Claude Opus 5.5 prompts & examples](https://hyper3d.ai/3d-prompts/models/claude-opus-5.5)
- [FavTutor: 10 things people created with Opus 5.5](https://favtutor.com/claude-opus-5-5-real-examples/)

## Classics

- Walter Murch, *In the Blink of an Eye*: film editing, the rule of six.
- Frank Thomas, Ollie Johnston, *The Illusion of Life*: the twelve principles of animation.
- Martin Jonasson, Petri Purho, the talk "Juice it or lose it".
- Squirrel Eiserloh, GDC, "Math for Game Programmers: Juicing Your Cameras With Math".
- gl-transitions: an open collection of GLSL transitions with a common interface.
- The Book of Shaders: an introduction to fragment shaders, noise and patterns.

## Pixel, retro and demoscene

- [Pyxel](https://github.com/kitao/pyxel): a retro game engine for Python; its 16-color palette, `pal`, `dither(alpha)`, `blt3d`, [MML commands](https://github.com/kitao/pyxel/blob/main/docs/mml-commands.md) and text-based [resource format](https://github.com/kitao/pyxel/blob/main/docs/pyxres-format.md) are the source of `runtime/pixel.js` and `runtime/chip.js`.
- [PICO-8 dither tutorial](https://www.lexaloffle.com/bbs/?pid=69408), [palette ramps](https://nerdyteachers.com/PICO-8/Guide/PALETTES) and [tweetcart studies](https://demobasics.pixienop.net/tweetcarts/): the `pal`/`fillp` techniques and the per-pixel effect formulas of `runtime/pixel-fx.js`.
- [SizeCoding: PICO-8](http://www.sizecoding.org/wiki/PICO-8): demoscene effects in a few characters.
- [Ditherpunk](https://surma.dev/things/ditherpunk/) by Surma and [Ordered dithering](https://en.wikipedia.org/wiki/Ordered_dithering): why a Bayer matrix is stateless and suits real-time; the look of *Return of the Obra Dinn*.
- [Lospec palette list](https://lospec.com/palette-list): a large catalog of ready palettes.
- [Fantasy console overview](https://www.davideaversa.it/blog/how-choose-fantasy-console/): PICO-8, TIC-80 and their constraints as a creative tool.
