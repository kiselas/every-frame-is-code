# Cartoon: drawn characters

The block `toon` draws people with a black outline, flat colours and hands that say something, as in an evening cartoon. It suits a dialogue in close-ups: many cuts, big faces, one gesture per shot.

```json
"style": { "mix": "cartoon" },
"toon": { "set": "sofa", "step": 12 },
"shots": [{ "id": "a", "dur": 2.5, "picture": { "block": "toon",
  "who": [{ "as": "mate", "x": 540, "y": 1100, "k": 1.6, "talk": true, "arms": "offer", "smile": 0.6 }] } }]
```

## Who

`ranger` `wizard` `bearer` `stout` `gardener` `lanky` `curly` `mate` `bald`. `x`, `y` is the bottom of the neck in a field of 1080 × 1920, `k` the size, `dir: -1` looks to the left. From the back to the front, in the order of the list.

- The face: `mouth`, `smile`, `look: [x, y]`, `lid`, `brow`, `raise`, `oneBrow`, `tilt`, `nod`, `lean`, `squash`.
- `arms`: `down`, `chest`, `offer`, `rail`, `staff`, `straps`, `carry`, `ring`, `none`; or both by hand: `[{ "at": [-160, 200], "rot": 20, "hand": "fist" }, ...]`. Hands: `fist`, `flat`, `palm`, `pinch`, `rest`.

Things are in the same list: `{ "is": "pumpkin", "x": 540, "y": 900 }`. There are `rat`, `ring`, `chain`, `pumpkin`, `slippers`, `palm`, `staff`, `piranha`, `rail`, `hold`, `pillow`.

Places: `arcade`, `volcano`, `sofa`, `sea`, `wall`.

## How it moves

Every number is a [track](52-remake.md). `step: 12` holds each drawing for two frames, and this is what makes it a cartoon. The camera and the captions stay smooth.

`view: [x, y, how close]` is the camera over the field, `blur` softens the place behind a close-up, `frame: "glow"` is for what somebody imagines.

One gesture per shot is enough. Two in a shot of two seconds are not read.

The face carries the joke. Heavy lids (`lid` near 0.45) and a mouth that hardly opens say more here than waving hands.

[By Friday](examples/by-friday/spec.json) is a whole film in this style: nine shots, seven gestures, one errand nobody wants.
