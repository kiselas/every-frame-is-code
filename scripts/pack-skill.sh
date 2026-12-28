#!/usr/bin/env bash
# Builds motion-kit.zip for uploading the skill to ChatGPT or Claude.ai:
# a motion-kit/ folder with SKILL.md, the reference docs, the runtime, the render scripts and the
# long-form examples (the demo film and its stills stay out).
# Usage: bash scripts/pack-skill.sh [out.zip | out.tar]    the format follows the extension (bench/run.mjs asks for a tar)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-motion-kit.zip}"
git archive --prefix=motion-kit/ -o "$OUT" HEAD \
  SKILL.md LICENSE CHANGELOG.md sources.md [0-9][0-9]-*.md \
  runtime/film.js runtime/paper.js runtime/pixel.js runtime/pixel-fx.js runtime/chip.js runtime/inline.mjs runtime/README.md \
  runtime/anatomy.js runtime/diorama.js runtime/paint.js runtime/craft.js runtime/pixel-light.js runtime/studio.js \
  runtime/dialogue.js runtime/puppets.js runtime/speech.js runtime/test/dialogue.test.mjs runtime/test/speech.test.mjs \
  runtime/vendor/three-0.160.1/three.min.js runtime/vendor/three-0.160.1/LICENSE \
  render/voice-track.mjs render/dialogue.mjs render/test/dialogue.check.mjs \
  examples/dialogue/film.html examples/dialogue/booth.js examples/dialogue/voice.js examples/dialogue/script.json \
  examples/dialogue/SCRIPT.md examples/dialogue/preview.jpg examples/dialogue/CREDITS.md \
  runtime/acting.js runtime/director.js runtime/test/acting.test.mjs runtime/test/director.test.mjs runtime/test/puppets.test.mjs \
  render/voice-studio.py render/test/voice-studio.test.py render/test/moon.check.mjs \
  examples/moon/film.html examples/moon/stage.js examples/moon/studio.js examples/moon/voice.js \
  examples/moon/qwen.json examples/moon/voice-qwen.js examples/moon/AUDITION.md \
  examples/moon/voice-design.json examples/moon/voice-design.js \
  examples/moon/script.json examples/moon/SCRIPT.md examples/moon/preview.jpg examples/moon/CREDITS.md \
  runtime/test/anatomy.test.mjs runtime/test/diorama.test.mjs runtime/test/paint.test.mjs runtime/test/studio.test.mjs \
  render/compare.mjs render/review.html render/test/studies.check.mjs \
  examples/index.html examples/paper/preview.jpg \
  examples/anatomy/film.html examples/anatomy/lens.js examples/anatomy/SCRIPT.md examples/anatomy/preview.jpg \
  examples/diorama/film.html examples/diorama/garden.js examples/diorama/SCRIPT.md examples/diorama/preview.jpg \
  examples/paint/film.html examples/paint/SCRIPT.md examples/paint/preview.jpg \
  examples/craft/film.html examples/craft/SCRIPT.md examples/craft/preview.jpg \
  render/README.md render/package.json render/package-lock.json render/render.mjs render/contact-sheet.sh \
  render/still.mjs render/page-url.mjs render/browser.mjs render/preflight.mjs render/test/preflight.check.mjs render/raw-capture.mjs render/test/capture.check.mjs \
  render/analyze.mjs render/beatmap.mjs render/audio-analysis.mjs \
  examples/paper/film.html examples/paper/SCRIPT.md examples/paper/AUDIT.md runtime/test/paper.test.mjs \
  examples/gps/film.html examples/gps/SCRIPT.md examples/pixel/film.html examples/pixel/SCRIPT.md \
  runtime/timing.js runtime/blocks.js runtime/short.js runtime/compose.js runtime/music-lint.js \
  render/music-report.mjs render/grid-check.mjs render/ace-gen.py render/ace-batch-check.mjs \
  render/ace-genres.json render/textcheck.mjs render/voice.mjs render/voice-engines.mjs render/voice-align.mjs render/align.py \
  render/test/voice.check.mjs 38-voice-over.md render/voice-audition.mjs render/voices.json \
  render/voice.py render/make.mjs render/qa.mjs render/qa-lib.mjs render/lint-spec.mjs render/spec-lib.mjs \
  render/post.mjs render/new.mjs render/templates/genres examples/lyapunov/spec.json \
  examples/lyapunov/voice.txt examples/lyapunov/SCRIPT.md examples/pixel/music-lab.html \
  examples/house/track.js render/music-fit.mjs render/sfx-fit.mjs render/ace-underscore.json CONTRIBUTING.md \
  render/test/concat.check.mjs render/test/broken-page.check.mjs runtime/test/browser.check.mjs runtime/test/pixel-fx.test.mjs \
  examples/pixel/stills/fx-sheet.jpg examples/lyapunov/preview.jpg examples/lyapunov/v1/film.html examples/lyapunov/v1/SCRIPT.md \
  .env.example \
  styles runtime/styles.js render/styles.mjs runtime/test/styles.test.mjs examples/styles/spec.json \
  40-teardown.md examples/teardown/preview.jpg runtime/teardown-3d.js runtime/blocks-teardown.js runtime/test/teardown.test.mjs runtime/test/teardown.check.mjs examples/teardown/spec.json \
  44-light.md runtime/light.js runtime/test/light.test.mjs \
  45-places.md runtime/sets.js runtime/finish.js examples/fishing/spec.json examples/fishing/places.jpg examples/fishing/variants.jpg \
  46-looks.md runtime/look.js runtime/test/look.test.mjs runtime/test/look.check.mjs \
  47-cast.md runtime/cast.js examples/wet-floor/cast.jpg \
  48-scene.md runtime/blocks-stage.js runtime/figure.js runtime/staging.js runtime/test/scene.test.mjs runtime/test/scene.check.mjs examples/wet-floor/spec.json examples/wet-floor/preview.jpg examples/wet-floor/stagings.jpg \
  43-sketch.md runtime/blocks-sketch.js runtime/three-classic.js runtime/test/sketch.test.mjs runtime/test/sketch.check.mjs \
  examples/sketch/spec.json examples/sketch/preview.jpg \
  41-beat-sync.md render/beat-sync.mjs examples/beat/spec.json examples/beat/track.mjs examples/beat/track.mp3 \
  runtime/test/beat-sync.test.mjs runtime/test/fixtures/click-track.mjs \
  42-voxel.md runtime/voxel.js runtime/blocks-voxel.js runtime/test/voxel.test.mjs runtime/test/voxel.check.mjs \
  examples/voxel/spec.json examples/voxel/styles examples/voxel/preview.jpg
echo "skill archive: $OUT"
