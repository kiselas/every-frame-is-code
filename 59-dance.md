# Dance: a body that keeps the beat

A dance written as a list of poses looks like a puppet on strings: every part starts and stops in the same frame, the feet slide, the hands jump. Here you write only the poses and the beats. The engine makes a body out of them.

## A dance in one line

```json
"who": [{ "as": "dancer", "dance": { "bpm": 112, "moves": [["two-step", 8], ["point", 4], ["roll", 4]] } }]
```

| Move | What it is |
|---|---|
| `groove` | stands and keeps the beat, the weight goes from leg to leg |
| `two-step` | a step to the side, the other foot comes to it |
| `hands-up` | both arms high, the hips go from side to side |
| `shoulders` | fists before the chest, one shoulder forward, then the other |
| `swing` | straight arms from side to side, the hips go the other way |
| `point` | a finger to the sky, then down across the body |
| `wave` | a wave runs from hand to hand |
| `sprinkler` | a hand behind the head, the other arm turns in small steps |
| `roll` | fists go round each other |
| `mill` | both hands draw large circles |
| `belly` | one hand on the belly, one in the air, the hips draw a circle |
| `bounce` | deep knees on every beat |

Any doll with legs and arms can dance. Start with `groove`, then one move that people can repeat, then a pose that is held.

## Your own dance

```json
"dance": { "bpm": 112, "keys": [
  [0, { "w": -0.8, "arms": "guard" }],
  [1, { "w": 0.8, "arms": ["hips", "point-up"], "accent": 0.8 }],
  [2, { "step": { "r": [0.4, 0] }, "w": 0.9, "arms": "side" }]
] }
```

A pose **arrives** on its beat. With `"clock": "sec"` the numbers are seconds: use it when you repeat a dance from a video.

- `w`: where the weight is, from -1 (the left of the picture) to 1. This is the first thing to write: a dance is a weight that moves.
- `crouch`, `lean`, `bend`, `twist`, `yaw`, `nod`, `tilt`, `turnHips`, `tiltHips`: the knees, the body, the head, the hips.
- `turn`: where the body faces, in degrees. The feet step after it.
- `step`: `{ "l": [x, z] }` or `r`, in lengths of the leg.
- `arms`: a name for both or a pair. `down`, `loose`, `guard`, `hips`, `up`, `side`, `front`, `cross`, `point-up`, `point-down`, `head`, `belly`, `swing`, `tuck`, `bent`; or `[turn, height, stretch]`.
- `circle`: `{ "kind": "roll", "r": 0.26, "beats": 1 }` or `mill`. The hands go round until a pose says `"circle": null`.
- `accent`: 0 is soft, 1 is a hit.

What is not said stays as it was in the pose before.

## What the engine does

1. **The speed grows and falls.** No part starts or stops at once.
2. **The hips go first,** then the chest, the hands and the head. The fingers are last.
3. **A foot leaves the floor only when the weight is over the other one,** and a foot on the floor stays where it is.
4. **The knees keep the beat** also between the poses.
5. **A hold drifts and breathes.** Nothing freezes.
6. **No leg is pulled longer than it is.** The body sinks instead.

## Rules

1. **Fewer poses.** One clear pose for a beat or two. Four poses in a beat are a fit and not a dance.
2. **Hips against hands.** The hands go to the left, the hips to the right.
3. **Large, then small.** A big move needs a quiet one after it, or nobody sees it.
4. **Show the feet.** A dance in close-up is a face that shakes. Film the whole body, and let the camera stand.
5. **Watch six frames in a row.** A still shows a good pose also in a bad dance.

`require('./runtime/dance.js').of(dance, body).check()` says when a hand is thrown, a foot slides or the body is frozen.
