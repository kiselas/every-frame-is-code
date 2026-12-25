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
| `--workers N` | a quarter of the CPU cores, 1 to 6, at most one for every 2 GB of free memory above the first 2 GB | Parallel browsers. They share one GPU, so more is not always faster: measure |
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
| `--loudnorm` | off | Normalize the final audio to −14 LUFS, then a limiter at −3 dB (single-pass loudnorm alone can overshoot, and AAC adds a little more) |
| `--no-audio` | off | Skip `window.__renderAudio` |
| `--profile` | off | Report per-frame draw and capture times, the 10 slowest frames and the mean per second |

Workers take chunks from a shared queue. Each can capture its next chunk while FFmpeg finishes the previous one. The final join copies the encoded video and muxes the audio once. Use `--profile` for both worker time and the full run including startup, audio and muxing.

### Fonts and the browser

[browser.mjs](browser.mjs) starts Chrome for every tool here. It keeps the files of Google Fonts in `~/.cache/motion-kit/fonts` (`MOTION_KIT_CACHE` names another folder), so a font is fetched once and later renders do not depend on the network. The tools do not wait for Chrome to go away when the work is done.

Do not use `page.route()` in a page that is captured: it pauses every request, and raw capture sends each frame as one.

`node preflight.mjs film.html` looks for the mistakes that cost a whole render in a few seconds; `make.mjs` runs it before every render.

### Direct canvas capture

For a single opaque sRGB canvas at native size, add `data-capture="raw"` to the canvas element. The [windmill](../examples/paper/film.html) already opts in. Keep PNG for transparent canvases, CSS effects, DOM overlays and composited layers. The pages of the [short factory](../37-short-factory.md) opt in by themselves; with `--draft` or `--scale` the page scales the frame down before it is sent. The raw path sees only the canvas pixels.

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
./contact-sheet.sh ../film.mp4 ../sheet.png        # 2 frames/s, 8 columns (12 for a portrait video)
./contact-sheet.sh ../film.mp4 ../sheet.png 4 10   # 4 frames/s, 10 columns
```

Tiles are 320 px wide for a landscape video and 190 px for a portrait one, so a 50-second 1080×1920 film at 1 frame/s fits one readable image. Requires an ffmpeg build with drawtext (freetype). Builds without fontconfig (common on Windows) need a font file: the script uses Consolas on Windows, or set `FONTFILE=/path/to/font.ttf`. If drawtext isn't available at all, remove it from the filter in the script.

## Text check

```bash
node textcheck.mjs ../film.html          # draws the whole film every 0.5 s, lists warnings and errors, exit code 1 if any
node textcheck.mjs ../film.html 0.25     # a finer sweep
```

`runtime/film.js` shrinks a statement or caption that is wider than its room and logs a warning; the sweep collects them, plus page errors, so a type size that would wander from shot to shot is caught before a render. Matters most for vertical films ([19-vertical.md](../19-vertical.md)).

## The short factory

Spoken, subtitled vertical shorts on a line: one `spec.json` per video, a command per step. The format of the spec and the whole line: [37-short-factory.md](../37-short-factory.md).

```bash
node new.mjs lyapunov --genre one-life --lang ru        # videos/lyapunov/spec.json + voice.txt from a genre template (--genres lists the 11)
node make.mjs ../videos/lyapunov/spec.json --draft      # lint, voice, page, draft render, review: about 2 minutes
node make.mjs ../videos/lyapunov/spec.json              # final render, review, captions, cover, post text, upload export
node make.mjs ../videos/*/spec.json                     # a batch: the voice is cached per sentence, an unchanged render is skipped
```

| Tool | What it does |
|---|---|
| `make.mjs` | the orchestrator. Options: `--draft`, `--shot id[..id]`, `--out dir`, `--engine NAME` (another voice, or `none`, without editing the spec), `--no-render` (stop at the page), `--no-qa`, `--no-post`, `--no-lint`, `--force`, `--inline`, `--strict`. Writes `out/` next to the spec: `film.html`, `voice.*`, `spec.resolved.json`, `<id>.mp4`, `qa/`, `captions.srt`, `cover.jpg`, `post.md`, `exports/`. Exit 0 all passed, 1 lint errors or a failed review, 2 a tool failed |
| `sfx-fit.mjs` (module; `make.mjs` runs it for `spec.sfx`) | effects from recordings: `"sfx": { "stamp": { "file": "sfx/stamp.mp3", "under": 12 } }` replaces the synthesized kind; every event of that kind in the shots gets the recording, its first peak (found, or `hit`) on the event's time and its peak `under` dB below the voice's loudest peak (or a fixed `gainDb`). Written to `out/sfx.wav` and mixed by `render.mjs --sfx`. A missing file falls back to the synthesized sound with a warning |
| `music-fit.mjs take.wav --duration S --words out/voice.words.json --voice out/voice.wav --out out/music.wav` | a music take fitted to a film: cut to the length, faded in and out, set `--under 17` LU below the voice, ducked `--duck 9` dB while a word is spoken (the envelope comes from the word times, so it is the same on every run). `make.mjs` runs it for `spec.music.file`; the file is mixed by `render.mjs --music` |
| `voice.mjs script.txt out/voice` | text to `voice.wav` + word and phrase timings. `--engines` shows the voices to pick from and which are ready here; `--engine edge\|gemini\|elevenlabs\|yandex\|openrouter\|server\|piper\|supertonic\|tera\|qwen\|none`, `--recording take.wav` for your own voice, `--use NAME` for the default, `--transcribe take.wav voice.txt` for a script from a recording; `--profile documentary` (openrouter, gemini) picks a kind of voice from `voices.json`; `--fit 58` keeps the voice within a length. See [38-voice-over.md](../38-voice-over.md) |
| `voice-audition.mjs script.txt [--voices A,B \| all] [--profiles p1,p2] [--engine NAME \| --engines a,b]` | choose a voice by ear for THIS script: the same few sentences in several voices, loudness-matched mp3s, each voice with its published character; about 0.4 cent a voice with Gemini; `--engines edge,gemini,piper` compares engines. The winner goes into `voices.json` as a profile |
| `lint-spec.mjs spec.json [--voice out/voice] [--json]` | checks a spec before anything is made: budgets, anchors against the voice, blocks and their parameters, facts with sources, genre rules, leftover `TODO`s. Exit 1 on errors |
| `qa.mjs film.html --video v.mp4 [--spec s.json] [--out dir] [--strict]` | the automatic review: frame 0 motion, hook, dead stretches, safe zones, overlaps, text-fit warnings, statement and word budgets, voice pace, loudness, black and frozen frames; writes `report.md`, `report.json`, `sheet.png`, `poster/`. Exit 1 on a failure |
| `post.mjs out/` | `captions.srt`/`.vtt` from the voice, `cover.jpg` (1080x1920) and a 4:5 crop, `post.md` (title, hook, description, sources, tags, alt text), `exports/<id>-upload.mp4` (crf 22) |
| `new.mjs id --genre g` | a spec and a voice text from `templates/genres/<g>.json`; refuses to overwrite; `--engine NAME` picks the voice (38); with `gemini` and `openrouter` it writes `voice.profile` (the genre's kind of voice from `voices.json`) instead of a voice name |
| `textcheck.mjs film.html` | the sweep for text-fit warnings alone |

Edge TTS talks to the service behind Microsoft Edge's "Read aloud": free and keyless, but not an official public API. It is right for drafts and for projects where that is acceptable; for a commercial release use the `openrouter` engine.

The `openrouter` engine (paid; checked with Gemini TTS, which speaks Russian well enough that a transcription returns the script word for word): put `OPENROUTER_KEY=...` into `.env` at the kit root (it is git-ignored; `.env.example` shows the line). Cost for a 970-character script, about 75 s of speech: about 1.5 cents on `google/gemini-3.8-flash-tts`, 3 on `google/gemini-3.1-flash-tts-preview`, plus about 0.85 cent for the transcription that gives real word times (`--align whisper`, the default; `--align letters` is free but spreads the words by letter count and marks them `approx`). The cost is estimated BEFORE anything is spent and the run stops if it is above `--max-cost` (default $0.25); the estimate runs about 35% high, and a spend ledger is written to `<out>.cache/spend.json`. Which voice: the film asks for a kind (`voice.profile`: `documentary` is Algieba, picked by ear on the Lyapunov script; the others are proposals from Google's published voice characters and have to be auditioned for the genre; `voices.json` says which is which), and the tool resolves the name, so one edit in `voices.json` changes a genre and one spec can still pin `voice.voice`. Write numbers as words only if you accept that the recognizer returns digits for them: those words get times spread between their neighbours and are marked `approx` (6 of 130 in the Lyapunov script). Notes: (1) Gemini reads an instruction that is put into the text aloud, so give the manner of speech with `--style`; it is sent as `instructions` and was not spoken, but it did not speed up the test narration (70.5 s with "brisk" against 68.1 s without); the pace follows the voice (Charon is the quickest of the four tried); (2) voices belong to models: change both together; (3) Gemini returns raw PCM only, which the tool decodes to a lossless wav; (4) from some networks `openrouter.ai` answers 403: the tool fails with that message and spends nothing; (5) `openai/gpt-4o-mini-tts` is no longer in the catalog.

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
node beatmap.mjs ../track.mp3 --bars          # every bar: its time, tempo and loudness, and where the track lifts
```

Tempo map for `Film.create({ tempo })`, beats, downbeats, quiet stretches, strong hits; `--trim` cuts the track so the first downbeat is at 0:00. A spec of the short factory takes the track directly (`"music": { "file": "track.mp3", "sync": "beats" }`): `beat-sync.mjs` lays the film on its beats and measures the finished video, see [41-beat-sync.md](../41-beat-sync.md). `audio-analysis.mjs` holds the shared code: decoding through ffmpeg, spectral flux, local tempo, a dynamic-programming beat tracker.

## Speed

Rendering is still slower than real time. Iterate on fragments with `--draft`, render the whole film only for the final cut, and run `--profile` when a render feels slow: it names the timecodes to look at. Rules for writing pages that render fast are in [13-performance.md](../13-performance.md).

## Music report

```bash
node music-report.mjs ../runtime/test/fixtures/score-basic.json ../music-report/ --wav ../track.wav
node music-report.mjs ../film.html ../music-report/       # window.__score and window.__renderAudio() of the page
```

Eyes and lint for music, for an agent that cannot listen. The input is a Score (the format is in the header of [runtime/music-lint.js](../runtime/music-lint.js)): bpm, tracks with events, and optionally key, chords and sections. With a film page the script opens it with `?render`, reads `window.__score` and renders the audio through `window.__renderAudio()` (saved as `audio.wav`); `--wav` uses an existing file instead. A score JSON without `--wav` gets the piano roll and the lint only.

| File | What it shows |
|---|---|
| `report.md` | Lint findings by severity with bar and beat and what to do, the text summary of the score, per-track and per-section tables, loudness (integrated LUFS, max short-term, true peak) per section and overall |
| `piano-roll.png` | 1920 px wide: pitch of the bass, lead, arp and pad tracks (colour by role, opacity = velocity), one lane per drum voice, chord symbols, bars, sections with energy, lint markers, energy bars with notes per beat |
| `spectrogram.png` | ffmpeg `showspectrumpic`, log frequency 20 Hz to Nyquist, bar grid, section boundaries and integrated loudness in every section |
| `lint.json` | `{ findings, stats, score }` as returned by `MusicLint.lint` |

Exit code 1 when the lint has `error` findings (a note outside both the chord and the key on a strong beat), 2 when the tool failed, otherwise 0. Chrome is found like in the other tools (`CHROME_PATH` or the installed Chrome); ffmpeg and ffprobe on PATH. The linter itself is a pure function and also runs without a browser: `const { findings, score } = require('../runtime/music-lint.js').lint(score)`; `MusicLint.describe(score)` gives a compact text summary a model can read. Rules and thresholds are documented in the header of `runtime/music-lint.js` and can be overridden or disabled through `opts` (`{ disable: ['loop'], leapWarn: 14 }`).

What to look at first: errors, then `strong-beat-chord`, `clash` and `parallel-perfects` (harmony), `loop` and `flat-dynamics` (the music feels mechanical), `density-vs-energy` and `drum-groove` (the structure does not lift), and in the loudness table whether the chorus is at least 2 to 3 LU louder than the verse.

## Grid check and AI music

```bash
node grid-check.mjs ../track.wav --bpm 124 --sections intro:8,build:8,drop:16,break:8,drop2:16,outro:8 --riser build,break   # a track at a tempo you chose
node grid-check.mjs ../take.wav --bpm 126 --sections all:15 --fit                                                         # a take from a model
uv run --project ../local/ACE-Step-1.5 python ace-gen.py --out ../local/ace-out --name genres --jobs ace-genres.json      # ACE-Step takes
node ace-batch-check.mjs ../local/ace-out/genres-report.json                                                              # a table per take
```

For a track **you generated** (see [36-electronic-music.md](../36-electronic-music.md)), not a found one (that is `beatmap.mjs`). `grid-check.mjs` per section: level, low-band level and the phase of the pulse against the ideal grid (the low band for a kick, the onsets on eighths for any other mix); then the lag behind the grid, whether the rhythm stops for the last beat of each seam, and whether a riser really rises. `--fit` finds the constant tempo within 3 bpm of the request that puts the pulse on a grid, for a model that runs a little off. `ace-gen.py` runs ACE-Step 1.5 (MIT) in the mode for 6 GB cards, many jobs in one process; `ace-batch-check.mjs` tabulates the fitted tempo, the slip over the take, the pulse and the loudness and makes an MP3 of each take. Needs ffmpeg; `ace-gen.py` needs ACE-Step and uv.
