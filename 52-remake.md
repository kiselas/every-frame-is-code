# Remake: take a short apart and tell it anew

You have a clip you like. Three commands take it apart, hold your version against it, and turn the finished film into another one.

```
node render/remake.mjs scan clip.mp4 mine/
node render/remake.mjs compare clip.mp4 mine/out/mine.mp4
node render/remake.mjs change mine/spec.json other/spec.json --style cyberpunk --cast grump=klodik --set neon
```

Somebody else's clip, its sound and an exact copy of it stay on your computer. What you publish is yours: your characters, your joke, your sound.

## 1. Scan

`scan` writes a folder:

| File | What is in it |
|---|---|
| `sheet.jpg` | the frames where something changes, with their seconds. Look at it first |
| `report.md`, `scan.json` | the cuts to the frame, the part of the frame with the picture, how the camera moves, the colours, the accents, the tempo |
| `sound.wav`, `voice.json` | the sound as it is, and how far a mouth is open in every frame |
| `spec.json` | a draft: the same cuts, the sound and the mouths, a place and somebody in it |

Choose the style from the sheet, not from habit:

| The original | Style | Block |
|---|---|---|
| famous faces, a dialogue in close-ups | cartoon | [`toon`](53-cartoon.md) |
| puppets, animals, a dance | dolls, mix `dollhouse` | [`play`](55-dolls.md) |
| action, night, somebody tough | mix `cyberpunk` | `play`, place `neon` |
| a real person whose face or costume is the joke | [people](56-people.md), with the [mimic](57-mimic.md) taken from the clip | `play` |
| one person and one silly thing | [Klodik](54-klodik.md) | `play` |

## 2. Write the movement down

In a remake everything happens on the second where the original has it. So every number of `play` and `toon` can be a **track**:

| Written | Means |
|---|---|
| `1.5` | always 1.5 |
| `[[0, 0], [1.2, 40], [2, 0, "hard"]]` | key frames: second of the shot, value, how it gets there |
| `{ "wave": [2, 1.5] }` | swings by 2, one and a half times a second |
| `{ "jolt": [[3.2, 5, 0.4]] }` | a hit at 3.2 s that dies away |
| `{ "sum": [ ... ] }` | several of them together |
| `"talk": true` | the mouth follows the voice of the film |

The ways to get there: `io` (soft, the default), `in`, `out`, `lin`, `hard` (at once, then it settles), `over` (a little too far and back), `cut`, `drop`.

Keys go forward in time. If one of them goes back, the build says which.

What makes it look alive:

- a pose is **held**. Write two keys for it, when it comes and when it goes;
- a dancer moves on the beat: the keys stand half a beat apart, `hard`;
- a digital zoom in the original is a `cut` of `cam.dist`, not a move;
- `cam.shake` from 0.3 to 1.5 is a hand that holds the camera.

What all shots share is written once, at the top of the spec: `"play": { "set": "yard", "light": "night" }`. Captions too, on the clock of the film:

```json
"words": [{ "text": "WHEN YOU\nHAVE A ROUGH DAY", "from": 0, "to": 6, "y": 0.16, "size": 60, "style": "label" }]
```

Styles: `plain`, `bold`, `caps`, `label`, `dark`, `neon`. They come with `pop`, `type`, `word`, `rise`.

The sound of the original goes in untouched: `"music": { "file": "sound.wav", "raw": true }`, `"mouths": "voice.json"`.

## 3. Compare

`compare` puts the two films together frame by frame (`compare.jpg`: the original above, yours below) and says for every shot:

- are all the cuts there;
- how alike the rhythm of the movement is, and by how many frames yours is late.

Look at the pairs first. The number only shows where to look: 0.3 to 0.5 is usual when the characters have other bodies, near 0 in a shot with a clear movement means that the movement is not where it was.

## 4. Change

One command makes another film of a finished one. The first spec stays as it is.

| Option | What it does |
|---|---|
| `--style name` | another [mixture](46-looks.md): colours, fonts, light, material, weather |
| `--cast old=new` | the role goes to somebody else, and the size fits. Repeat it for more roles |
| `--set name` | another place |
| `--text "old=new"` | other words |
| `--only shot,shot` | only in these shots |
| `--id name` | the name of the new film |

A doll, Klodik, a [ready character](47-cast.md) and a [pet](49-pets.md) take each other's roles.

## Start without a clip

`node render/new.mjs my-film --genre remake` gives three shots to fill in. [Were you good this year?](examples/klodik-eve/spec.json) is made this way.
