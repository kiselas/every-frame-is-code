# Drawn people: cut paper, a sketchbook, a shadow theatre

Flat characters are easy to draw and hard to move. A model turns a picture of an arm round a point, and the elbow is made of rubber. The block `drawn` puts flat people on the real skeleton of [64-body.md](64-body.md). They walk, stand and gesture like the dolls do, and only the drawing is flat.

```json
{ "block": "drawn", "way": "paper", "set": "park", "cam": { "at": [0, 2.7], "wide": 6 }, "who": [
  { "as": "granny", "id": "granny", "x": 1.6, "face": -30, "mood": [[0, "joy"]], "body": [[0, "easy"], [2.6, "heart"]] },
  { "as": "kid", "x": -5, "face": 90, "held": { "right": "flower" }, "see": "granny", "body": [[0, "walk", { "to": "granny", "manner": "kid" }], [2.4, "offer", { "at": "granny" }]] }
] }
```

## Three ways to draw

One set of pieces, and a style is a pen.

| `way` | Mixture | What it is |
|---|---|---|
| `paper` | `cut-paper` | coloured card with a grain and an edge that takes the light, joined with brass brads. Every piece casts a shadow on the one under it. It moves on twos |
| `pencil` | `sketchbook` | a pencil line that is drawn anew all the time, water-colour that does not quite reach it, a sheet with a margin |
| `shadow` | `shadow-theatre` | black figures on rods behind a lit cloth, always in profile, with holes and coloured film for the pattern |

`"style": { "mix": "sketchbook" }` chooses the pack, the look and the way of drawing for the whole film.

## Who and where

**People:** `clerk` (a man in a shirt and a tie, a neat parting), `lady` (a woman in a dotted dress with a bob), `granny` (a granny with a bun, glasses and a cardigan), `grandpa` (an old man with a moustache in a flat cap), `kid` (a child with a mop of red hair in a striped jumper), `builder` (a big one in a helmet and a vest), `boss` (a stout one in a suit, almost bald), `student` (a girl with a ponytail in a hoodie).

**Places:** `street` (a street of old houses, a lamp, a tree), `room` (a room with a window, a picture and a lamp), `park` (a park: hills, trees, a bench), `stage` (a small stage with curtains).

**In a hand:** `cup`, `letter`, `flower`, `umbrella`, `bag`, `phone`, `balloon`, as `"held": { "left": "bag" }`.

`own` changes somebody: `"own": { "top": ["jumper", "#d9543f", "dots", "#fff"], "hat": ["flat", "#444444"] }`. Patterns: `stripes`, `dots`, `checks`, `knit`, `band`, `bricks`, `wallpaper`, `boards`, `rings`, `rays`. A person is 4.7 high, a child 3.4.

The camera is `{ at: [x, y], wide }`: the middle of the frame, and how many units its shorter side shows. For a tall frame take `wide` 5 for one person and 7 for four.

`body`, `mood`, `see` and `talk` work as in `play`.

## What makes it look right

1. **A flat face is shown, not turned.** A person who talks to a neighbour stands at 25 to 40 degrees and not at 90, so that we see both eyes. The engine cheats a little for you. In the shadow theatre a profile is right.
2. **Card has bones.** An arm bends at the brad and hardly gets shorter. When a hand has to come at the viewer, take another gesture.
3. **Hands beside the body.** A gesture in front of the chest is lost on the pattern: `present`, `shrug`, `point` to the side and `cheer` read best.
4. **Two units between people**, or an arm lies on the neighbour.
5. **On twos.** `step` is 12 pictures a second for paper and pencil. The camera stays smooth. Do not take a shake of the camera to it.
6. **One way of drawing per film.** The film that shows them side by side is a demonstration.

A cartoon with outlines and big faces is another block: [53-cartoon.md](53-cartoon.md).

Two of them hug, push each other or walk arm in arm with one line in `acts`: [66-together.md](66-together.md). An arm then goes in front of one and behind the other.
