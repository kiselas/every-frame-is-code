# Beat sync: a reel cut to your track

You have an mp3 and want the film to follow it: every cut on a beat, the reveal on the drop, the stamp on the kick. Name the track in the spec and add `"sync"`. The [short factory](37-short-factory.md) finds the beats of the track, lays the shots on them and measures the finished video. You count in beats and never write a second.

A tempo written by hand does not do this. A real track has 123.4 beats a minute, not 123, and a film laid on 123 is a tenth of a second late after half a minute. A track played by people, or one that speeds up, has no single tempo at all.

## From an mp3 to a film

1. Put the file next to the spec and look at its bars:

```bash
node render/beatmap.mjs videos/launch/track.mp3 --bars
```

```
track.mp3: 0:37.37, 72 beats, first downbeat at 0.006 s, 18 bars
the track lifts at bar 8 (0:17.32)
 bar     time     bpm      dB
   6  0:13.28   116.2   -17.0  ##
   7  0:15.35   122.1   -17.9  #
   8  0:17.32   124.6   -16.1  ###  <- lift
   9  0:19.24   124.6   -15.7  ####
```

2. Start from the genre, `node render/new.mjs launch --genre beat-cut --lang en`, and name the track:

```json
"music": { "file": "track.mp3", "sync": { "bar": "lift", "on": "drop" } }
```

3. Give every shot its length in `beats`, and hang the accents on `$beat` and `$bar`.
4. Build. `make.mjs` analyses the track once and keeps the result in `out/beats.json` until the file changes.

```bash
node render/make.mjs videos/launch/spec.json --draft
```

```
  beats    track.mp3: 72 beats, 108-125 bpm, lifts at bar 8; the film starts at 8.89 s of it
  sync     cuts on the beat: 7 of 7 (within 14 ms); accents: 19 of 19
  measured draft.mp4: 7 of 7 cuts are on a beat of its sound (within 18 ms)
```

Use a track you may publish: your own, one written by the kit ([18-music-generation.md](18-music-generation.md), [36-electronic-music.md](36-electronic-music.md)), or one with a licence for the platform.

## Where the film starts in the track

`"sync": "beats"` starts the film on the first downbeat. The object form chooses the passage:

| Field | Meaning |
|---|---|
| `bar` | a bar of the track, counted from 0, or `"lift"`: the bar where the track gets fuller, usually the drop. 0 by default |
| `on` | what that bar meets: a shot id (its cut), or `{ "$word": "now" }` in a voiced film. Without it the film starts on the bar |
| `shift` | move "one" by this many beats. The analysis can take beat two or three for the first of the bar; listen, then correct it here |
| `beatsPerBar` | 4 by default, 3 for a waltz |

`{ "bar": "lift", "on": "drop" }` is the one to try first. The shots before `drop` are counted back from the lift in beats, so give each of them `beats` and no `hold`. When they need more music than the track has before that bar, the build stops and names the first bar that works.

`tempo` in the spec is ignored while the film follows a track. Do not set `music.start`: the bar decides it.

## Lengths and accents

| In the spec | Lands on |
|---|---|
| `"beats": 4` on a shot | the fourth beat of the track after the cut, whatever the tempo does |
| `"dur": 2` on a shot | the beat nearest to 2 seconds, at least one |
| `{ "$beat": 2 }` | the second beat after the cut. `2.5` is halfway to the next one |
| `{ "$bar": 1 }` | the second downbeat of the shot. `0` is the first downbeat at or after the cut |
| `{ "$hit": 1 }` | the strongest hit of the track inside the shot; `2` is the next strongest. Not within a quarter of a second of the cut |

Use `$beat` for a build, one step per beat. Use `$bar` for the one move that must feel heavy. Use `$hit` when the track has an accent off the beat that you want to show; when the shot has none, the lint says so.

A cut is placed on the frame nearest its beat. At 30 frames a second it can be 17 ms early or late, which nobody sees. A payoff word lands on its anchor exactly: the words before it are spaced to leave the room.

## Shape of the edit

- **Halve toward the lift.** 4 or 5 beats, then 2, then 2, then the drop. Equal shots are a metronome, and the lint warns about them.
- **Leave a breath before the drop.** One short, quiet shot makes the next one large.
- **Rest after it.** The shot on the drop gets 8 beats. The viewer has to read it.
- **A statement needs 4 beats, a single word 2.** At 120 beats a minute 4 beats are 2 seconds, the least a statement takes to read. Above 120 give it 5 or 6.
- **Not everything on the beat.** Cuts and landings are. Drifts, counters and backgrounds move freely between them.

The genre `beat-cut` holds a film to this: 12 to 30 seconds, 6 to 14 shots, 5 to 40 words, no voice, statements of at most 5 words. Any other genre can follow a track too.

## With a voice

The words decide the cuts, as in every voiced film. The track gives way:

- A cut goes into the pause between two phrases. When a beat falls inside that pause, the cut takes it. When none does, the cut stays in the middle of the pause, and the log counts it as set by the words. A longer pause (`voice.gap`) gives the beat more room.
- One moment can meet exactly. `"sync": { "bar": 16, "on": { "$word": "now" } }` shifts the track so that bar 16 begins on that word. The track is never stretched.
- `$word` anchors stay on the words. `$beat` counts from the first beat after the cut.

Level and ducking work as for any track: `under` and `duck`, see [37-short-factory.md](37-short-factory.md).

## What is checked

| When | What | Result |
|---|---|---|
| lint | every cut by its first frame, every accent with a `$beat`, `$bar` or `$hit`, every payoff and sound effect | `beat-sync`: a warning with the miss in milliseconds, from one and a half frames up |
| lint | the track is long enough from where the film starts | an error |
| after the render | the beats are found again in the sound of the finished video, and the first frame of each hard cut in its picture | the `measured` line and `out/beat-check.json`. The build fails when more than a fifth of the cuts are over two frames off, or any of them with `--strict` |

A riser is measured by its end, and a whoosh is not measured: it leads into its moment.

The check after the render does not trust the plan, but it uses the same beat finder. It proves that the file is what was planned. It cannot prove that the finder heard the track as you do: play the draft once with the sound on.

## The example

[examples/beat/spec.json](examples/beat/spec.json) is a silent 20-second film over a track that climbs from 108 to 124.6 beats a minute. The track is made by the kit from a seed, so it can be written again:

```bash
node examples/beat/track.mjs          # writes examples/beat/track.mp3
node render/make.mjs examples/beat/spec.json --draft
```

Change the seed or the sections in [examples/beat/track.mjs](examples/beat/track.mjs) and build again. The cuts move with it.

## Mistakes

- **A track without a pulse.** Ambient pads, rubato piano and speech have no grid, and the build says that it found none. Take another track, or drop `sync` and use the track as a bed.
- **Half or double time.** Tempos are read between 80 and 180. A slow track of 70 beats is counted as 140: double the `beats` of your shots.
- **"One" on the wrong beat.** The cuts are on beats but feel weak. Set `shift` to 1, 2 or 3 and listen again.
- **Seconds in `at`.** They stay where they are when the track changes. Use `$beat`.
- **`off` on an accent.** 100 ms is heard. Keep it for sounds that lead into a moment.
- **Text at the speed of the cuts.** The eye keeps up with pictures, not with sentences. Put the words on the long shots.
