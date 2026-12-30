# Contributing

Bug fixes, new styles, examples and clearer docs are all welcome. For a small fix, open a pull request right away. For a new style or a new runtime module, open an issue first so we can agree on the scope.

## Set up

You need Node.js 20 or newer, Google Chrome and FFmpeg on PATH.

```bash
git clone https://github.com/kiselas/every-frame-is-code
cd every-frame-is-code
cd render && npm ci && cd ..
```

## Run the checks

Run them from the repository root. GitHub runs the same checks on every pull request.

```bash
node scripts/check-links.mjs                # links and images in the docs
node scripts/check-pack.mjs                 # the release ZIP of the last commit: unpacks it and builds the examples from it
node --test runtime/test/*.test.mjs         # the runtime, no browser needed
node --test bench/test/*.test.mjs           # the benchmark harness, no agent needed
node runtime/test/browser.check.mjs         # the runtime in Chrome
node runtime/test/blocks.check.mjs          # the picture blocks of the short factory
node runtime/test/teardown.check.mjs        # the teardown block
node runtime/test/voxel.check.mjs           # the voxel block: pixels, labels, frame time
node render/test/preflight.check.mjs         # the check before a render, the font cache, raw capture at half size
node runtime/test/sketch.check.mjs          # the sketch block: bubbles, staging, the same pixels at the same time
node runtime/test/scene.check.mjs           # the scene block: every place, staging and camera
node runtime/test/look.check.mjs            # the looks and the living backgrounds: same pixels, readable text
node render/test/studies.check.mjs          # the gallery examples
node render/test/dialogue.check.mjs
node render/test/moon.check.mjs
node render/test/capture.check.mjs          # frame capture
node render/test/concat.check.mjs           # joining the rendered chunks
node render/test/broken-page.check.mjs      # an error in a page is reported
node render/test/voice.check.mjs            # the voice-over tool, offline
python render/test/voice-studio.test.py     # Voice Studio, needs numpy and praat-parselmouth
```

If Chrome is not in the default place, set `CHROME_PATH`.

## Rules for drawing code

- A frame depends only on time: `draw(ctx, t)` gives the same picture in any order of calls.
- Randomness is seeded. Never call `Math.random()` while drawing.
- No pixel readbacks in the frame loop. See [13-performance.md](13-performance.md).

The full list is in [00-agent-brief.md](00-agent-brief.md).

## The catalogue

[CATALOG.md](CATALOG.md) lists everything the kit can draw. Agents read it before they propose anything, so what is not there will not be used. It is written from the code: after a new character, place, move, pack or block run `node render/catalog.mjs`. A new block also needs a row in `BLOCKS` of that file: what it looks like and who can be in it. A test fails while the page is behind the code.

## Adding a style pack

A look for the short factory is one JSON file in `styles/`. [39-style-packs.md](39-style-packs.md) has the format and the rules. Run `node render/styles.mjs lint <id> --fonts`, then add the pack to [the gallery](https://kiselas.github.io/every-frame-is-code/styles/): `node render/make.mjs examples/styles/spec.json --no-render` and `node render/styles.mjs gallery examples/styles/out/film.html`. Commit the still and the page it writes with your pack.

## Adding a style or an example

Include:

1. a film page in `examples/<name>/film.html` that plays in a browser and renders with `render/render.mjs`;
2. `SCRIPT.md` with the shot plan, and `preview.jpg`;
3. a chapter that tells an agent when to use the style and how to build it;
4. a line in [SKILL.md](SKILL.md), so the agent can find the chapter.

The release ZIP needs no edit: [scripts/pack-skill.sh](scripts/pack-skill.sh) takes everything committed in `runtime`, `render`, `styles`, `examples` and the chapters. Add a line to its `SKIP` list only for a heavy file the skill can do without. `node scripts/check-pack.mjs` prints the size of the ZIP and says whether it works unpacked.

Use your own drawings, characters and sounds, or ones whose license allows it. List third-party work in [sources.md](sources.md) or in a `CREDITS.md` next to the example.

## Pull requests

Say what was wrong or missing, what changed, and how you checked it. For a visual change, attach a still or a short clip. AI-assisted work is fine as long as you have run it and looked at the result.

By contributing you agree that your work is released under the [MIT license](LICENSE).
