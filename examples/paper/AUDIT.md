# The turning field · performance audit

Local comparison, 2026-12-13. Chrome 159 on Windows, Ryzen 7 8845HS, Node 22.22. The baseline was the first working [windmill](film.html) with the per-piece projection loop and Playwright element screenshots. The shot lasts eight seconds at 30 fps. Artwork, keyframes, seed, camera path, audio cues and output resolution stayed fixed.

## Findings

| Priority | Where | Observation | Change |
| --- | --- | --- | --- |
| High | Stills, any time | The old path waited for element stability and encoded each large PNG even during layout review. | Use CDP for a full-viewport canvas and keep the element capture fallback. For a layout pass, send one small sheet back to Node. |
| High | 0–8 s, especially portrait | The same 464 image draws ran regardless of the viewport. Most cards shared a pose. | Share flat and upright matrices, reuse scratch slots, and reject offscreen faces, contact marks and casts separately. Preserve pinned children. |
| Medium | Pause on the wheel at 3 s | The preview rendered the same pose on every browser tick. | Stop requesting frames on pause. Wake on navigation, overlay changes and resume. Defer rebuilding audio after a paused seek until playback. |
| Medium | Authoring a new shot | Sorting, ground projection, delayed folds and pin updates were handwritten in the example. | Declare positions and cues once through [scene placement](../../23-papercraft.md#block-a-shot-quickly). The draw callback now sets the camera and calls the scene. |

## Measurements

| Measurement | Before | After |
| --- | ---: | ---: |
| Mean image draws per frame, 1920×1080 | 464 | 344 |
| Mean image draws per frame, 1080×1920 | 464 | 186 |
| Median JS draw time, landscape | 3.1 ms | 2.7 ms |
| Median JS draw time, portrait | 4.6 ms | 2.6 ms |
| Median capture of one landscape PNG in an open browser | 1161 ms | 262 ms |

Counted image draws across all 240 frames in a separate pass. For timings, alternated the order of the two pages in one browser. After warm-up, measured 12 groups of 10 calls to `__draw` at 1/15 s intervals. Measured the still capture separately after each group with the frame already presented. This excludes launch, disk writes and FFmpeg. Draw time covers JS submission. It cannot predict video throughput.

**The first round of scene changes left video export limited by capture.** CPU load reached 100% between standalone runs. Two workers processing the first 60 PNG frames took 9.0 s before and 19.7 s after under different load. In the paired test CDP capture averaged 316 and 323 ms respectively in landscape. These tests led to a separate change to the renderer.

## Full MP4 export

The second comparison used the same optimized windmill throughout. Both versions ran with two Chrome workers, eight 30-frame chunks, 1920×1080 at 30 fps, x264 slow, CRF 18, yuv420p and stereo AAC at 48 kHz. Node 22.22 and FFmpeg 8.0.1 ran on the Windows machine above. A stopwatch around the Node command included startup, audio rendering, video capture, encoding and muxing. Contact sheets and verification ran separately.

| Renderer | Run 1 | Run 2 | Mean wall time |
| --- | ---: | ---: | ---: |
| Original CDP PNG and sequential encoder flush | 36.63 s | 39.34 s | 37.99 s |
| Direct RGBA and overlapping encoder flush | 22.55 s | 23.14 s | 22.85 s |

The original renderer ran first and last. The two pipelined runs came between them, with a final drain and shutdown adjustment before the second run. Mean elapsed time fell by 39.9% (1.66× throughput). An intermediate run using direct RGBA with sequential flush took 28.19 s. These measurements apply to this machine and film. The new capture counter includes transport and protocol overhead, so compare wall times across versions.

All four final MP4s had SHA-256 `efda50382a27a4910b2df562ae01a5136b92ca447da5040d6cb005fb55287004`. The two capture paths matched on all 240 RGB frames before encoding. The decoded video and audio hashes also matched. A separate ten-frame fixture interrupted the third raw upload. Auto mode retried the chunk and produced the same MP4 as explicit PNG.

To check the capture paths on the current renderer, run the following from the project root. Both commands now overlap encoder flushes. For the original timing baseline use the pre-optimization renderer.

```bash
node render/render.mjs examples/paper/film.html mill.mp4 --workers 2 --profile
node render/render.mjs examples/paper/film.html reference.mp4 --workers 2 --format png --profile
node render/test/capture.check.mjs --all
```

## Verify the change

Run from the repository root with Chrome and the render dependencies installed.

```bash
node --test runtime/test/paper.test.mjs
node runtime/test/browser.check.mjs
node render/still.mjs examples/paper/film.html stills/ --sheet
node render/still.mjs "examples/paper/film.html?frame=portrait&print=frost" portrait/ --sheet 0 .3 mill@0.5 7.6
node render/render.mjs examples/paper/film.html sample.mp4 --from 0 --to 2 --workers 2 --no-audio --profile
```

All twelve decoded RGB frames matched the baseline at 0, 0.3, 1, 1.7, 2, 3, 4, 5, 6, 6.7, 7.4 and 8 seconds. The browser check covers culling versus the full draw, seeking, the loop seam, coverage in three formats, no repeated drawing while paused, single-frame steps and resume. The sheet samples canvas content only. Inspect the encoded file separately for compression and sound.
