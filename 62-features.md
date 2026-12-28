# The nose, the ears and the eyelids

A model that draws a face by itself sticks a pipe in the middle of it, two balls beside the pipe, and a flat disc on each side of the head. From the front it passes. In a close-up there is a hard line where the nose meets the face, the balls float, the ear is a button, and the eyelashes are nails in the lid.

The dolls of [55-dolls.md](55-dolls.md) have a sculpted nose and sculpted ears (`runtime/features.js`), and eyelids with lashes (`runtime/eyelids.js`). The mouth has a chapter of its own: [61-mouth.md](61-mouth.md).

## The nose

1. **One surface.** A bridge between the eyes, a ridge, a round tip, two wings with a crease behind them.
2. **It grows out of the face.** Its edge lies just under the skin of the head and leaves it without a corner. It has the colour of the head at every point.
3. **Nostrils are hollows.** Dark inside, seen from below and a little from the front.
4. **A long nose is a tip on a stem.** Over `long` 0.35 it is built as one.

`nose: { up: 14, down: -6, long: .18, width: .16, tip: .145 }`

| Option | What it is |
|---|---|
| `up`, `down` | the height of the root of the bridge and of the tip on the head, in degrees |
| `long` | how far the tip stands from the face |
| `width`, `tip` | the width of the bridge and the size of the tip |
| `lift`, `hump`, `crooked` | the tip turned up, a bump on the ridge, the nose to one side (-1 to 1) |
| `wings`, `nostrils` | 1 is ordinary |
| `red` | how red the tip is, 0.22 by default |

## It reacts

The nose moves a little with the face, from the same state as the mouth. `grin`, `smile` and an angry `brow` widen and lift the wings, `sniff` (0..1) flares the nostrils (anger, smelling), a mouth wide open pulls the tip down.

## The folds of the cheeks

`folds: { to: [[31, -16], [44, -29], [47, -43]], h: .045, w: .085 }` is a soft ridge on each cheek. It starts behind the wing of the nose, goes through the points of `to` (side and up in degrees) and melts into the face. It lies on the living skin of the mouth and goes aside when the mouth is wide. `h` is how high, `w` how wide.

## The ears

A rim that rolls over, a ridge inside it, a hollow that is darker by its depth and by its paint, the small flap before the hole, a lobe. The rim and the lobe are a little red. The root is under the skin of the head, so there is no gap from any side. The left ear is the mirror of the right one.

`ears: { size: 1.05, out: 28 }`

| Option | What it is |
|---|---|
| `y` | the height on the head, in degrees |
| `size`, or `w` and `h` | the whole ear, or half of its width and of its height |
| `out`, `lift` | how far the back edge stands off, and the whole ear off the head (over thick hair) |
| `lean` | the top goes back, in degrees |
| `lobe`, `point` | a longer lobe, a pointed top |
| `ring` | an earring of this colour, it glows |

## The eyelids

1. **A lid has a thickness.** A rounded rim with a wet edge, and a fold above it that smooths out when the eye closes.
2. **It grows out of the face.** A ring of skin round the eye joins the lid with the brow and the cheek. Without it a shut eye is a disc glued to the face.
3. **The lids meet in one dark line**, a little below the middle. The line has to be read from afar: a shut eye without it looks like no eye at all.
4. **The eye lies in the shadow of the lid.** The white, the iris and the pupil are darker under it.

In `eyes: { ... }` of a design:

| Option | What it is |
|---|---|
| `crease` | how deep the fold is, 0..1 |
| `line`, `lineLow` | how dark the line of the lashes is on the upper and the lower lid, 0..1 |
| `tilt`, `almond` | the outer corner goes up; the opening is narrower. Degrees |
| `fillet: false` | no ring of skin round the eye |

## The lashes

`eyes: { lashes: { n: 18, long: .6, curl: 1, spread: 1, thick: .034, low: 11 } }`

They grow from the rim of the lid in one row and go down with it. Each one goes forward first and then up. They are longer at the outer corner and gather in small groups, so the row does not look like a comb. `low` is how many short ones the lower lid has, `color` their colour. Give lashes to a face that wears them. For the others the line of the lid is enough.

## Look before you say it is ready

Take stills of the face from the front, from 25, 60 and 90 degrees, and a little from below. Then the same face with a smile, with "o", in rage and with the eyes shut. A face that is good from the front only is not ready.

## A doll of your own

Put `nose`, `ears` and `eyes` in the design. A part that must be hidden with something else (a face under a helmet) goes into a group of its own: set `under` to it in `dress`.
