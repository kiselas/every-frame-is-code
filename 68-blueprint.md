# A thing from its drawings

A model asked for "a car" or "a coffee machine" in 3D guesses positions in space and puts balls and boxes there. It looks like a toy, and mending it takes an evening. But the same model knows very well how the thing looks **from the side**, **from the front** and **from above**, and how large the real one is. So that is all it is asked for.

You give outlines in metres and draw everything else on them: glass, seams, lamps, handles, words. The volume, the round edges, the gaps, the seat of a part on a curved skin, dust in the corners are made by `runtime/blueprint.js`. What is wrong is said in words before anything is rendered.

## The short way

```sh
node render/model.mjs thing.json                # only the words: what hangs in the air, what does not fit
node render/model.mjs thing.json sheet.jpg      # and the thing from six sides
```

`thing.json` may also be a name from `runtime/drawings.js`: `car`, `coupe`, `motorcycle`, `locomotive`, `tram`, `sewing machine`, `gramophone`, `camera`, `espresso machine`, `armchair`. Read the nearest one before you begin.

In a film: `{ "block": "world", "place": "studio", "weather": "studio", "thing": { ... }, "spin": 20 }`; `thing` is the drawings or a name. On a road or in a street a car of your own is `"car": { ... }`. A whole film: [examples/things](examples/things/spec.json). For `three.js`: `Blueprint.group(THREE, mat, thing)` gives `{ root, wheels, lights }`.

**Axes.** Across: 0 is the middle, plus is to the right of one who looks at the front. Up: 0 is the ground. Along: 0 is the middle, **plus is the front**. Everything is in metres.

| View | A point is | You look |
|---|---|---|
| `side` | `[along, up]` | at the side, the front of the thing is on the right. Drawn on both sides at once; `left` and `right` are one side |
| `front`, `back` | `[across, up]` | the numbers are the same in both: they are places, not a picture |
| `top`, `bottom` | `[along, across]` | from above |

An outline is a list of points `[u, v]` or `[u, v, r]`, where `r` rounds this corner, or an SVG path. In `front` and `top` draw half of it, from the axis outwards: what begins and ends on the axis is mirrored. What stands beside the axis (an arm of a chair, a headlight) is a shape of its own: give it `mirror: true`. The same holds for an `area` and a `line`.

## In this order

1. **Size.** `"size": [across, up, along]` of the real thing. Not a guess by eye: you know how large a kettle is. Handles, mirrors and aerials count.
2. **The body from the side.** Eight to sixteen points along the outline that everybody knows this thing by. Nothing real is a straight box: walls lean, a lid is a little round, an edge has a radius. A gentle bend (under 37 degrees) without a radius is drawn as a curve, a sharper one is a corner: name its radius.
3. **The body from the front and from above.** The solid is what all the drawings agree on. Two views are enough for most things; the third narrows the ends.
4. **What it is put together from.** Go round it with a finger and write down everything you meet: where two halves join, a lid, a door, a window, a rim, a screw, a foot, a cable, a lamp, a word. A dozen at least. This, and not the number of triangles, tells a real thing from a toy.
5. **Materials**: what is touched, what is seen, what holds, what is dark. Four at least.
6. Run the check, correct what it says, and only then look at the sheet.

## Parts

`parts` is an object with names. The first part is the body.

**A shape of its own** (its numbers are places in the thing):

| Word | What it is |
|---|---|
| `side`, `front`, `top` | a body from its drawings, two at least; or one and `wide`, `high`, `long`, with the axis in its middle. `round` the edge between the views, `bow` how far the ends go back at the sides, `crown` how far the top falls at the edges |
| `turn` | turned on a lathe: half of the section, `[[radius, height], ...]`; the heights count from `at`. The key `"axis"` says where the height goes: `up`, `across` (to the right), `along` (to the front). `ribs: { n, from, to, deep }` knurls it between two heights: a lens ring, a jar lid, a fluted horn. An outline that comes back to its first point is a hollow thing: a cup, a tyre |
| `block` | `[across, up, along]` with round edges, its middle at `at` |
| `pipe` | a rod, a cable, a leg through points `[[across, up, along], ...]`; `r` a radius or a list along the way, `bend` at the corners, `curve: true` for a soft one, `flat: true` for cut ends |
| `use` | a ready part, see below |

With `at` (a place, or a list of places), `rot` (degrees about across, up, along: `[-20, 0, 0]` lifts what looks forwards, `[0, 30, 0]` turns the front to the right), `mirror: true` (the same on the other side), `repeat`: `{ "n": 5, "step": [0.1, 0, 0] }` in a row about `at`, or `{ "n": 5, "around": "up" }` in a circle.

**Something on another part**: `on` its name and `view` where it is drawn. The place on the skin is found for you, never work it out yourself.

| Word | What it is |
|---|---|
| `area` | an outline cut out of the skin and filled with another material: a window, a screen, a lamp, a panel, a lid. `inset` how deep it sits, `gap` round it, `fill`: `slats`, `bars`, `mesh`, `holes` with a `pitch` for a grille |
| `line` | a seam, thin and dark; `kind: "trim"` a strip that stands out; `w` its width, `closed: true` |
| `text` | a word with `at` (a place in the view, not on the part), `size: [wide, high]`, `color`, `back` for a label. With `ring: 0.02` it goes round a circle of this radius about `at`: the numbers of a dial |
| any shape or ready part with `at: [u, v]` | a part that stands on the skin. In its drawing "up" of a lathe is out of the skin; the third number of a block or a pipe is out of the skin too. `at` may be a list of places, `mirror: true` adds the twins. It works on any part, a turned one too |

`side` puts it on both sides; a crank or a filler cap is on one: `left` or `right`. `bottom` is the lowest skin: what hangs under an overhang is a free part. What lies on a mirrored part is on its twin by itself. `"stands": false` beside `size`: the thing hangs, is held or leans.

**What is done to a part**: `press`: `[{ "view", "line" or "area", "by": 0.01, "w": 0.05 }]` a crease or a raised field, minus goes in; with `at: [[u, v], ...]` dimples, for a tufted back together with `tuft`. `cut`: `[{ "view", "area", "deep" }]` a hole or a niche, without `deep` right through; or a shape. `join`: shapes that grow out of it, `blend` how softly.

**Ready parts** (`use`), all with `color`: `wheel` (`r`, `w`, `look`: spokes, disc, steel, wire, `rail` for a train, `n` spokes; free, with `at`; the body gets its arch by itself), `knob` (`r`, `h`, `mark`), `button` (`r` or `size`, `h`), `dial` (`r`, `to`: where the hand points), `lamp` (`r`, `light`: head or tail), `handle` (`long`, `h`, `r`), `screw`, `bolt`, `nail`, `tuft` (`r`), `foot` (`r`, `h`). For everything else make your own from `turn`, `pipe` and a small `side` + `front`. A free ready part looks up, a lamp to the front, a wheel to the side; `axis` turns it: `along` to the front, `across` to the right. `r` of a wheel is with its tyre.

**Materials** (`mat`, with `color`): `paint`, `enamel`, `plastic`, `alloy`, `steel` (brushed), `chrome`, `glass` (dark), `lens` (coloured, with `power` it is lit), `lamp`, `rubber`, `leather`, `fabric`, `wood`, `stone`, `gap` (black). Brass and gold are `steel` or `chrome` with a colour.

## All of it once

```json
{ "name": "radio", "size": [0.26, 0.19, 0.092],
  "parts": {
    "body": { "mat": "enamel", "color": "#2f6f63", "round": 0.006,
      "front": [[0, 0.008], [0.128, 0.008, 0.03], [0.13, 0.15, 0.04], [0, 0.154]],
      "side": [[-0.036, 0.008, 0.012], [-0.042, 0.15, 0.018], [0.03, 0.15, 0.018], [0.036, 0.008, 0.012]] },
    "grille": { "on": "body", "view": "front", "fill": "slats", "pitch": 0.006, "mat": "chrome", "color": "#d8c9a0",
      "area": [[-0.112, 0.03, 0.012], [0.02, 0.03, 0.012], [0.02, 0.135, 0.012], [-0.112, 0.135, 0.012]] },
    "scale": { "on": "body", "view": "front", "mat": "paint", "color": "#efe6cf",
      "area": [[0.034, 0.095, 0.006], [0.114, 0.095, 0.006], [0.114, 0.135, 0.012], [0.034, 0.135, 0.006]] },
    "numbers": { "on": "scale", "view": "front", "at": [0.074, 0.115], "size": [0.07, 0.02], "text": "88  96  104", "color": "#3a2a1c" },
    "knobs": { "use": "knob", "on": "body", "view": "front", "at": [[0.052, 0.056], [0.096, 0.056]], "r": 0.015, "color": "#e6dcc2" },
    "halves": { "on": "body", "view": "side", "line": [[0, 0], [0, 0.16]] },
    "screws": { "use": "screw", "on": "body", "view": "back", "at": [[0.1, 0.03], [0.1, 0.13]], "mirror": true, "r": 0.003 },
    "handle": { "use": "handle", "on": "body", "view": "top", "at": [0, 0], "long": 0.18, "h": 0.03, "r": 0.004 },
    "feet": { "use": "foot", "on": "body", "view": "bottom", "at": [[0.018, 0.095], [-0.018, 0.095]], "mirror": true, "r": 0.008, "h": 0.008 }
  } }
```

## What the check says

| It says | It means |
|---|---|
| `"x" hangs in the air: 2.4 cm from "body"` | the numbers of a free part do not reach. Lay it on the body with `on`, or make it longer |
| `"x" is inside another part` | nobody will see it |
| `the thing is 0.31 m wide and "size" says 0.26` | an outline or a handle is out of proportion |
| `"x" goes over the edge of "body"` | an area drawn past the silhouette: look at the outline of the body in this view |
| `the drawings do not agree how high it is` | the same thing seen twice has the same height. A bent sheet, a roof or a mudguard, is one drawing and `long` or `wide` |
| `"x" is a plain box` | the outline has four corners. Draw how it really is |
| `there is nothing within 7 cm of [...]` | a bare field: a seam, a panel, a crease |
| `only 3 parts of a middle size` | step 4 was skipped |
| `it falls over` | the weight is not over the feet |

## What goes wrong

- **A tall thing from one drawing.** One view and `wide` gives a biscuit. Draw the second view even if it seems dull: this is where walls lean.
- **Everything from free parts.** A window, a lamp or a lid with `at: [x, y, z]` will miss the skin. If it lies on something, it has `on`.
- **All radii the same.** A soft body with sharp panels, or the other way round, looks designed. The same radius everywhere looks like soap.
- **Bright colours everywhere.** One colour for the body, the rest is metal, black and one small accent.
- **A thing for one film is a drawing in its spec.** When a second film wants it, it goes to `runtime/drawings.js` and has a name.
