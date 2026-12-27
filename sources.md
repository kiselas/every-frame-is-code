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
- [ChatMusician](https://arxiv.org/pdf/2402.16153) and [ComposerX](https://arxiv.org/html/2404.18081v1): why one-shot note writing by an LLM fails on structure, and why staged composition works better (behind `runtime/compose.js`).
- [Euclidean rhythm](https://en.wikipedia.org/wiki/Euclidean_rhythm), [Tonal](https://github.com/tonaljs/tonal), [Strudel](https://strudel.cc/) (patterns as text; AGPL, so it is run as a tool through `strudel-render` and never embedded, see `36-electronic-music.md`) and [chiptune arrangement guides](https://ozzed.net/how-to-make-8-bit-music.shtml): the music-generation background.
- [ACE-Step 1.5](https://github.com/ACE-Step/ACE-Step-1.5): an MIT text-to-music model run locally for film music (`render/ace-gen.py`), its [model card](https://huggingface.co/ACE-Step/Ace-Step1.5), see `36-electronic-music.md`.
- [Fantasy console overview](https://www.davideaversa.it/blog/how-choose-fantasy-console/): PICO-8, TIC-80 and their constraints as a creative tool.

## Vertical video and non-Latin text

- [MDN: FontFaceSet.load()](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/load) and [MDN: unicode-range](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/unicode-range): why `document.fonts.load(font)` without text fetches only the Latin file of a family split by script, and how `Film.create` loads fonts for the text it draws.
- [Google Fonts CSS API](https://developers.google.com/fonts/docs/css2): one `@font-face` per subset (`cyrillic`, `latin`, ...); the way to check that a family has the script you need.
- The facts and sources of the worked example (a vertical film about A. A. Lyapunov) are listed in [examples/lyapunov/SCRIPT.md](examples/lyapunov/SCRIPT.md).

## Silent social video and infographics

- Muted viewing and captions: [Digiday on Facebook's 85%](https://digiday.com/media/silent-world-facebook-video/), the [Verizon/Publicis survey](https://digiday.com/sponsored/75-percent-of-people-watch-mobile-videos-on-mute/) (69% muted in public, captions raise completion by about 80%).
- Hooks and retention benchmarks: [TikTok 3-second hook statistics](https://insights.ttsvibes.com/tiktok-first-3-seconds-hook-retention-rate/), [TikTok view-rate benchmarks](https://www.shortimize.com/blog/what-is-a-good-view-rate-for-tiktok), [retention curves for TikTok ads](https://sociavault.com/blog/tiktok-ad-retention-curves-hook-optimization).
- Reading speed for on-screen text: [University of Melbourne captioning style guide](https://www.unimelb.edu.au/accessibility/video-captioning/style-guide), [Netflix's 20 characters per second](https://en.wikipedia.org/wiki/Closed_captioning).
- Cleveland and McGill, [Graphical Perception](https://www.textbookofusability.com/references/clevelandmcgill1984.html) (1984): the ranking of encodings behind `35-infographics.md`.
- Edward Tufte, *The Visual Display of Quantitative Information*; Otto Neurath, Isotype; Claus Wilke, [Fundamentals of Data Visualization](https://clauswilke.com/dataviz/introduction.html).
- Shu et al., [What Makes a Data-GIF Understandable?](https://arxiv.org/abs/2008.07227), IEEE VIS 2020: animated charts, what helps and hurts comprehension.

## People and mimic

- [Facial Action Coding System](https://en.wikipedia.org/wiki/Facial_Action_Coding_System) (Ekman and Friesen): a feeling as a sum of muscles, and the raised lower lid of a real smile. The base of `57-mimic.md`.
- [MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js) (Apache 2.0): 52 numbers of a face in every frame of a video, on your computer.
- [MediaPipe: Enhancing Virtual Humans to be more realistic](https://developers.googleblog.com/2023/07/mediapipe-enhancing-virtual-humans-to-be-more-realistic.html): how these numbers move the face of a character.
- [VRoid Studio CC0 models](https://opengameart.org/content/vroid-studio-cc0-models): the three bodies behind the people of `56-people.md`, by the VRoid Project (pixiv).

## Natural and whole

- Zell et al., [To Stylize or not to Stylize?](https://ls7-gv.cs.tu-dortmund.de/publications/2015-stylize.page/) (2015): how the shape and the material of a face change how real and how pleasant it seems.
- Kätsyri et al., [A review of empirical evidence on different uncanny valley hypotheses](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00390/full) (2015): features of different realism in one face disturb.
- Mitchell et al., [Illustrative Rendering in Team Fortress 2](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) (2007): one recipe of light and edges, a silhouette first.
- Pražák, Hoyet and O'Sullivan, [Perceptual evaluation of footskate cleanup](https://doi.org/10.2312/SCA/SCA11/287-294) (2011) and [Perceptual thresholds for foot slipping in animated characters](https://core.ac.uk/works/153922345): sliding feet are noticed, a moving camera hides a little of it.
- Todorov and Jordan, [Smoothness maximization along a predefined path](https://homes.cs.washington.edu/%7Etodorov/papers/TodorovJNeurophys98.pdf) (1998): the speed of a hand is a bell.
- University of Washington, [Animation principles](https://courses.cs.washington.edu/courses/cse457/16sp/assets/lectures/animation-principles-1pp.pdf): silhouettes, arcs, overlap.

## Acting and dance

- Stahl, [work on human eye and head movement](https://pubmed.ncbi.nlm.nih.gov/10333006) (1999): small shifts of the gaze are done by the eyes alone, the head joins for larger ones.
- Binetti et al., [Pupil dilation as an index of preferred mutual gaze duration](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968459) (2016): a look into the eyes is comfortable for about three seconds.
- Studies of [deliberate and spontaneous smiles](https://pmc.ncbi.nlm.nih.gov/articles/PMC2843933) and [their timing](https://publications.ri.cmu.edu/the-timing-of-facial-motion-in-posed-and-spontaneous-smiles): a felt smile grows slower and is smaller than a posed one.
- Moon et al., [Meet me where I'm gazing](https://www.cs.ubc.ca/labs/spin/node/162) (2014): people reach earlier when the giver, a robot here, looks at the place of the handover.
- Flash and Hogan, [the minimum jerk model](https://mplab.ucsd.edu/75/media/minimumJerk.pdf): the path and the speed of a hand.
- [Overlap in the body](https://blog.animschool.edu/2018/01/23/loosening-up-animation-with-overlap-in-the-body/), AnimSchool: why parts must not start together.
- Daniel Holden, [Spring-It-On](https://theorangeduck.com/page/spring-roll-call): springs that follow a goal, the base of the delays in `runtime/dance.js`.

## The mouth

- [The smile arc: review and synthesis](https://www.scielo.br/j/dpjo/a/38hCYMgzVLvScdrKB4cXQcd/?lang=en): the edges of the upper teeth follow the curve of the lower lip.
- [AnimSchool on the design of teeth](https://blog.animschool.edu/?p=670): show the upper teeth in a smile, let the row follow the lips, hide the back teeth.
- [Blender Studio, Facial rigging: the mouth](https://studio.blender.org/training/facial-rigging/mouth/) and [Mastering facial rigging: guidelines for game developers](https://80.lv/articles/animating-speech-mastering-facial-rigging-guidelines-for-game-developers): the jaw, the lips and the tongue move apart from each other. The numbers in `runtime/mouth.js` are our choice by eye.
