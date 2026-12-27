# The mouth: teeth, jaw, lips

A model that draws a mouth by itself puts white boxes on a face. In a wide picture it passes. In a close-up the teeth lie on the lips like sugar cubes, they slide when the character smiles, and the chin stands still while somebody shouts.

The dolls of [55-dolls.md](55-dolls.md) have a mouth built like a real one (`runtime/mouth.js`). You write the same keys as before, `mouth`, `smile`, `grin`, `round`, `side`, `press`, and the rest follows.

## How it is built

1. **The upper teeth belong to the skull.** Nothing moves them, neither a smile nor a word. The lips open and show more of them.
2. **The lower teeth belong to the jaw.** It turns around a point near the ears and slides a little forward, and takes the chin, the lower lip, the tongue and the beard with it. The cheek stretches between.
3. **The lips frame a window.** There is a real opening in the skin, and the teeth stand behind it. They are never cut to fit it and never shrink.
4. **A row is one piece.** The teeth touch. The two in the middle are the widest, the next ones are a little shorter, and to the sides they get smaller and go away around the arch.
5. **Behind the teeth it is dark.** There are gums, a tongue behind the lower row, and a hollow. The brightest thing in a mouth is the front of the upper row.
6. **The cheeks answer.** They rise in a smile, and the skin comes forward in a kiss.

## The lips

Each lip is a surface swept along the edge of the opening with a profile of its own (`LIP` in `mouth.js`): it begins just under the skin, so it comes out of the face without a step, swells forward, rolls over the edge and ends inside the mouth behind the cut. No edge of the skin is ever seen. Both lips get thin towards the corners and meet there in one point.

- A design with a colour (`lips`) has **full lips**: two peaks and a dip on the upper one, a fuller lower one with a soft double curve, fine folds, a wetter highlight below. The colour fades into the skin; with `rouge: true` its edge is clean, like lipstick.
- A design without a colour has a **comic mouth line**: a soft rim of the same skin, a little rosier towards the inside.

The lips move with the mouth. A smile stretches and thins them and makes small dimples beside the corners, `round` gathers them into one closed ring around an ellipse, as thick in the corners as above and below, pushes them forward and leaves the teeth in the dark, `press` rolls them in to a thin line, `grin` and an open jaw draw them thinner. Closed, they touch in one slightly wavy line.

In talk (`mouth` without `grin`) the lower teeth stay behind the lower lip however wide the mouth opens: from the side they would be a lump in one corner. Only bared teeth (`grin` above 0.25) bring both rows out. In a crooked mouth (`side`) the lower row leans with the lips and never goes through the upper one. In a smile the upper lip never goes up into the gums; a rage (`smile` below zero) shows them.

## What to show

| Feeling or sound | Keys | What is seen |
|---|---|---|
| a quiet smile | `smile` 0.6 to 1 | lips only, no teeth |
| a happy smile | `smile` 1, `grin` 0.6 to 1 | the upper row, the lower one only a little |
| talk | `mouth` 0 to 0.5 | the edge of the upper row; between words the lips meet |
| a shout, a laugh | `mouth` 0.8 to 1 | both edges, the dark, the tongue; the chin goes down |
| "oh", a kiss | `round` 0.7 to 1 | a round opening, dark inside |
| rage | `grin` 0.9, `smile` -0.6, `mouth` 0.3 | both rows and the gums |

`grin` opens the lips, `mouth` opens the jaw. A joy with `mouth` and no `grin` looks like a yawn, so the `mood` of [60-acting.md](60-acting.md) turns an open smile into `grin` by itself. A rage with `grin` and no `mouth` is somebody who speaks through their teeth.

## A mouth of your own

In a design of a doll: `mouth: { w: 24, at: -35, tall: 26, grin: 16, count: 8 }`.

| Option | What it is |
|---|---|
| `w`, `at` | half of the width and the height on the head, in degrees |
| `tall`, `grin` | how far the lips open, in degrees |
| `jaw` | how far the jaw turns, 19 by default. A heavy face: 14, a cartoon: 26 |
| `count` | teeth in a row. Fewer and larger is a toy, more and smaller is a person |
| `tooth`, `arch`, `bite` | the height of a tooth, half of the width of the row, how much of a tooth the upper lip leaves open |
| `upper: true`, `toothless: true` | only the upper row, or none |
| `lip` | how thick the lips are, a part of a world unit (0.035 by default); of a list the largest counts |
| `lips`, `part`, `rouge: true` | the colour of full lips, how much fuller they are (degrees), a clean edge of the colour |
| `teeth`, `gum`, `tongue`, `dark` | colours. Teeth are cream, not white |
| `deep` | how deep the hollow is, 1 by default. Less for a head with a thick neck |

What lies on the skin has to go with it. In `dress`, wrap a beard, a strap or a plate in `k.jaw(...)`: it goes down with the chin, rises with the cheek and makes room for the lower lip. Something of your own that lies on the cheek goes into `k.fold(...)`: it gives way to a wide mouth. The folds beside the nose are ready: `folds` in [62-features.md](62-features.md).

## Look at it

Take a still of every state at 500 px or more, from the front and from 40 degrees to the side:

- Do the lips come out of the skin without a line, and meet in the corners without a notch when the mouth is wide open?
- Do the upper teeth stand still between two frames of a word?
- Does the chin go down when the mouth opens?
- Is there anything behind the teeth that does not belong there: a wall, a collar?
- Are the lower teeth quieter than the upper ones? If not, make `mouth` smaller and `grin` larger.
