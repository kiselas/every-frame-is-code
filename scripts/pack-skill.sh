#!/usr/bin/env bash
# Builds motion-kit.zip for uploading the skill to ChatGPT or Claude.ai: a motion-kit/ folder with SKILL.md,
# the chapters, the runtime, the render scripts, the styles and the examples.
# It takes everything git tracks in these places, so a new module, chapter or example is in without a change here.
# Only what is committed gets in. scripts/check-pack.mjs unpacks the archive and builds the examples from it.
# Usage: bash scripts/pack-skill.sh [out.zip | out.tar]    the format follows the extension (bench/run.mjs asks for a tar)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-motion-kit.zip}"

# The patterns are quoted: git matches them with the commit, not the shell with the working folder.
TAKE=(
  SKILL.md AGENTS.md CLAUDE.md CATALOG.md LICENSE CHANGELOG.md CONTRIBUTING.md sources.md .env.example
  '[0-9]*.md'
  runtime render styles examples
)
# Heavy or for the site only: moving pictures, the demo film, the style gallery page, the README stills of the pixel film.
SKIP=(
  ':(exclude,glob)examples/**/*.gif'
  ':(exclude,glob)examples/**/*.webp'
  ':(exclude)examples/demo'
  ':(exclude)examples/styles/index.html'
  ':(exclude)examples/styles/stills'
  ':(exclude,glob)examples/pixel/stills/0*.jpg'
)
git archive --prefix=motion-kit/ -o "$OUT" HEAD "${TAKE[@]}" "${SKIP[@]}"
echo "skill archive: $OUT"
