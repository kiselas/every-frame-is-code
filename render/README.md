# render

Frame-by-frame rendering of HTML animations to MP4, contact sheets and full-size stills for review, and tools to break down a reference video and to cut a film to an existing track.

## Review

For code-drawn dialogue, [voice-track.mjs](voice-track.mjs) estimates mouth poses from a recording or imports a Rhubarb JSON file. [dialogue.mjs](dialogue.mjs) compiles separate takes and a script into a portable voice bank. See [dubbing and export](../29-dialogue.md).

Use [Voice Studio](../33-voice-studio.md) for local Qwen3-TTS VoiceDesign and CustomVoice, TeraTTSv2, Supertonic 3 or Piper synthesis, intonation and processing recorded takes. [Coffee in orbit](../32-director.md) shows how to edit the cast, camera and dialogue and save a new film. Run `node render/test/moon.check.mjs` from the kit root for an offline edit and export check.

Open [review.html](review.html) locally to load a film and an optional beat map, step at the export FPS, snap to music and save timestamped notes. Use [compare.mjs](compare.mjs) to check stills, video frames or chart geometry. See [measurements and examples](../28-studio.md).

## Installation

The locked dependencies require Node.js 20 or newer. Install Google Chrome and put ffmpeg on PATH.

```bash
npm ci
```

If Chrome isn't installed in the default location: `CHROME_PATH=/path/to/chrome node render.mjs ...`

## Rendering

Both renderers accept a local file with query parameters. Quote the whole path so the shell keeps the ampersand. The renderer adds `?render` automatically.

```bash
node render.mjs "../examples/paper/film.html?frame=portrait&print=frost" frost.mp4
node still.mjs "../examples/paper/film.html?frame=square&print=harvest" stills/ 3
```

```bash
node render.mjs ../film.html ../film.mp4
node render.mjs ../film.html ../part.mp4 --from 20 --to 35      # a fragment
node render.mjs ../film.html ../draft.mp4 --draft               # fast preview: half size, 30 fps, JPEG frames
node render.mjs ../film.html ../film.mp4 --profile              # also print the slowest frames by timecode
node render.mjs ../film.html ../film.mp4 --voice ../voice.wav     # mix voice-over into the music
node render.mjs ../film.html ../film.mp4 --music ../track.wav     # mix an existing music track
node render.mjs ../film.html --shots                            # shot list of a runtime/film.js page
node render.mjs ../film.html ../part.mp4 --shot two --draft      # one shot, a chapter, or a range a..b
```

| Option | Default | What it does |
|---|---|---|
| `--from S`, `--to S` | whole film | Render a fragment |
| `--workers N` | a quarter of the CPU cores, 1 to 6 | Parallel browsers. They share one GPU, so more is not always faster: measure |
| `--draft` | off | `--scale 0.5 --fps 30 --format jpeg --preset veryfast` |
| `--scale K` | 1 | Capture scale; 0.5 turns a 1080p page into a 540p video |
| `--fps N` | page FPS | Time step of the render |
| `--format auto\|png\|raw\|jpeg` | auto | Use raw pixels on opted-in full-size pages, PNG otherwise. Drafts default to JPEG. |
| `--quality Q` | 92 | JPEG quality |
| `--crf N`, `--preset P` | 18, slow | x264 settings |
| `--shot ID[..ID2]` | none | Render one shot, a chapter, or a range (pages built on `runtime/film.js`) |
| `--shots` | off | Print the shot list with timecodes and exit |
| `--voice FILE` | none | Mix a voice-over into the page audio |
| `--music FILE` | none | Mix a music track; combines with `--voice` and the page audio |
| `--loudnorm` | off | Normalize the final audio to −14 LUFS |
| `--no-audio` | off | Skip `window.__renderAudio` |
| `--profile` | off | Report per-frame draw and capture times, the 10 slowest frames and the mean per second |

Workers take chunks from a shared queue. Each can capture its next chunk while FFmpeg finishes the previous one. The final join copies the encoded video and muxes the audio once. Use `--profile` for both worker time and the full run including startup, audio and muxing.

### Direct canvas capture

For a single opaque sRGB canvas at native size, add `data-capture="raw"` to the canvas element. The [windmill](../examples/paper/film.html) already opts in. Keep PNG for transparent canvases, CSS effects, DOM overlays and composited layers. The raw path sees only the canvas pixels.

```bash
node render.mjs ../examples/paper/film.html mill.mp4 --workers 2 --profile
node render.mjs ../examples/paper/film.html reference.mp4 --workers 2 --profile --format png
node test/capture.check.mjs --all
```

In auto mode the renderer checks the opt-in, viewport and scale. Chrome copies the canvas through `VideoFrame` and sends RGBA bytes to a temporary listener bound to `127.0.0.1` for each worker. The listener accepts a single expected frame at a time and closes after rendering. No intermediate image files are written. If the browser lacks support or blocks the transfer, auto mode switches to PNG and restarts the affected chunk. `--format raw` explicitly requests this path and fails on errors. `--format png` always uses a CDP screenshot.

The capture test compares decoded RGB hashes before x264. Omit `--all` for a few boundary frames. See the [benchmark](../examples/paper/AUDIT.md#full-mp4-export).

Page contract:

```js
window.__meta = { W: 1920, H: 1080, FPS: 60, DURATION: 60 };
window.__draw = t => { /* draw the frame for time t */ };
window.__ready = true;                         // after document.fonts.ready
window.__renderAudio = async () => base64Wav;  // optional
```

The page is opened with `?render`: in this mode it must not run its own requestAnimationFrame.

## Contact sheet

For a quick layout pass, render the canvas straight into one labelled `sheet.png` in the output directory. With no times this samples up to 12 frames from the first through the last. Supply up to 64 times or shot positions to inspect particular beats.

```bash
node still.mjs ../examples/paper/film.html stills/ --sheet
node still.mjs ../examples/paper/film.html stills/ --sheet 0 .3 mill@0.5 7.6
```

This samples the first canvas directly. CSS, DOM overlays and video encoding are outside this preview. For the finished MP4 use the command below.

```bash
./contact-sheet.sh ../film.mp4 ../sheet.png        # 2 frames/s, 8 columns
./contact-sheet.sh ../film.mp4 ../sheet.png 4 10   # 4 frames/s, 10 columns
```

Requires an ffmpeg build with drawtext (freetype). Builds without fontconfig (common on Windows) need a font file: the script uses Consolas on Windows, or set `FONTFILE=/path/to/font.ttf`. If drawtext isn't available at all, remove it from the filter in the script.

## Stills

```bash
node still.mjs ../film.html ../stills/ 12.5 34 61.2          # frames at these timecodes, full size
node still.mjs ../film.html ../stills/ two fast@0.3          # runtime/film.js shots, at 70% or a given fraction
```

## Reference breakdown

```bash
node analyze.mjs ../reference.mp4 ../ref/          # report.md, analysis.json, sheet-NN.png, shots-NN.png
node analyze.mjs ../reference.mp4 ../ref/ --scene 0.1   # more sensitive cut detection
```

The report gives the shot count and lengths, cuts per 10 s, tempo over time (8 s windows), how firmly cuts follow the tracked beat grid, and loudness dips; the sheets hold a frame every 0.5 s and the middle frame of every shot. What to do with it: [14-long-form.md](../14-long-form.md).

## Beat map of a track

```bash
node beatmap.mjs ../track.mp3 ../track.beats.json --trim ../track.wav
```

Tempo map for `Film.create({ tempo })`, beats, downbeats, quiet stretches, strong hits; `--trim` cuts the track so the first downbeat is at 0:00. `audio-analysis.mjs` holds the shared code: decoding through ffmpeg, spectral flux, local tempo, a dynamic-programming beat tracker.

## Speed

Rendering is still slower than real time. Iterate on fragments with `--draft`, render the whole film only for the final cut, and run `--profile` when a render feels slow: it names the timecodes to look at. Rules for writing pages that render fast are in [13-performance.md](../13-performance.md).
