# Dolls and puppets

The block `play` is a puppet stage with a camera. Its dolls are soft: latex skin with folds, knitwear with loops, fur, leather, chrome. Everything on it can be moved by [tracks](52-remake.md).

```json
"style": { "mix": "dollhouse" },
"play": { "set": "den", "light": "day", "step": 12 },
"shots": [{ "id": "a", "dur": 3, "picture": { "block": "play",
  "who": [{ "as": "cheery", "x": -1, "face": 20, "talk": true, "grin": 1 }],
  "cam": { "at": [0, 2, 0], "dist": 8, "shake": 0.3 } } }]
```

`step: 12` moves the puppets twelve times a second, like stop motion.

## Who

| `as` | |
|---|---|
| `cheery` | a red cap, a knitted jumper, always laughs |
| `grump` | bald, one brow, has had enough |
| `dancer` | a plush siamese with a bandana |
| `cyborg` | leather, dark glasses, chrome under the skin |
| `clubber` | neon hair, saw it all |

And everybody else of the kit: [Klodik](54-klodik.md), the [ready characters](47-cast.md), [cats and dogs](49-pets.md).

- Where: `x`, `y`, `z`, `face` in degrees (0 looks at us, 90 to the right), `size`. The floor is at 0. `pitchAll: -90` lays somebody on the back.
- The face of a doll: `mouth`, `smile`, `grin`, `lid`, `blink`, `brow`, `raise`, `look: [x, y]`, `yaw`, `pitch`, `roll`.
- The body of a doll: `left` and `right` are the places of the hands `[x, y, z]`, `curlL` and `curlR` how far the fingers are closed, `footL`, `footR`, `bend`, `lean`, `twist`, `tail`.
- A figure or a pet takes a move by its name, `"do": [[0, "walk"], [1.5, "sit"]]`, and `pose` for the rest.
- `front: true` puts somebody close to the lens and blurs them.

## Where

| `set` | |
|---|---|
| `den` | a room with plaid chairs |
| `bedroom` | a bed at a window with flowered curtains |
| `stairs` | the stairs of a wooden house |
| `kitchen` | a table with a plate |
| `church` | a nave with benches |
| `door` | a grey door in a grey wall |
| `yard` | a snowy yard at night |
| `neon` | a cyberpunk street: wet stone, tubes of light |

All [20 places](45-places.md) work here too.

## What else

- `props`: `{ "is": "glass", "in": "k.right" }` is in the right hand of `k`; without `in` it stands at `x`, `y`, `z`. `glass`, `pouch`, `wand`, `brush`, `bucket`, `photo`, `dish`, `armchair`, `table`, `plant`, `pine`, and every [thing](50-things.md).
- `bits`: `bubbles`, `drops`, `shards`, `sparks`, `puff`. `"at": [[3.2, 90, 1.2]]` throws 90 of them at 3.2 s.
- `box` leaves black bars, `mask: { "at": [0.5, 0.57], "r": 0.44 }` is a round window, `tint` a fade or a flash.

## Cyberpunk

`"style": { "mix": "cyberpunk" }` with `"set": "neon"`: pink and cyan from the sides, rain, wet stone that mirrors the signs. Skin burns out quickly in this light. For a close-up indoors take `"light": "night"`.
