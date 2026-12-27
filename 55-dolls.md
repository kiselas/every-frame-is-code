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
| `dancer` | a slender siamese in a paisley bandana, dances on two legs |
| `tomcat` | a stout tabby on four legs |
| `bully` | a heavy jaw, big ears, a vest: hand-made, like a figure of an old prank game |
| `prankster` | red hair, a long nose, a striped jumper, all teeth |
| `cyborg` | leather, dark glasses, chrome under the skin |
| `clubber` | neon hair, saw it all |
| `sulky` | a storm of black curls, heavy lids, beads: woke up angry and has to be kind |
| `sleepy` | cropped hair, stubble, a black T-shirt: has had enough for tonight |
| `biker` | a square jaw, a flat-top, dark glasses, a leather jacket |
| `photographer` | a high wave of hair, a denim jacket: sees what he should not |
| `guest` | a red beard under a helmet whose visor goes up (`plate`) and whose eyes glow (`glow`) |

And everybody else of the kit: [people](56-people.md), [Klodik](54-klodik.md), the [ready characters](47-cast.md), [cats and dogs](49-pets.md).

- Where: `x`, `y`, `z`, `face` in degrees (0 looks at us, 90 to the right), `size`. The floor is at 0. `pitchAll: -90` lays somebody on the back.
- The face of a doll: `mouth`, `smile`, `grin`, `lid`, `blink`, `brow`, `raise`, `look: [x, y]`, `yaw`, `pitch`, `roll`. How the teeth and the jaw work, and what to show for a smile or a shout: [61-mouth.md](61-mouth.md). `sniff` flares the nostrils. The nose, the ears, the lids and the lashes: [62-features.md](62-features.md).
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
| `lounge` | a flat with stained plaster, a white door, a stone ape and a plant |
| `mall` | a gallery of a mall behind somebody in close-up |
| `sofa` | a sofa against a wall |
| `feast` | a table with food and drink, a carpet on the wall |
| `sea` | deep warm water with weeds, light from above |

All [20 places](45-places.md) work here too.

## What else

- `props`: `{ "is": "glass", "in": "k.right" }` is in the right hand of `k`; without `in` it stands at `x`, `y`, `z`. `glass`, `pouch`, `wand`, `brush`, `bucket`, `photo`, `rod` (a fishing rod whose line hangs down however it leans), `dish`, `armchair`, `table`, `plant`, `pine`, `shot`, `decanter`, a `reflex` camera, a `piranha` (`bite`, `look`, `swim`), and every [thing](50-things.md).
- Drinking: `"lips": [[0, 0], [0.8, 1]]` at a glass brings it to the mouth of its holder, and the hand follows. `"level": true` keeps a full glass upright on the way.
- `bits`: `bubbles`, `drops`, `shards`, `sparks`, `puff`. `"at": [[3.2, 90, 1.2]]` throws 90 of them at 3.2 s.
- A thing in a fist: `"level": "grip"` counts `x`, `y`, `z` from the hand, so it stays upright between the fingers. `held` and [acts](60-acting.md) do it for you.
- `box` leaves black bars, `mask: { "at": [0.5, 0.57], "r": 0.44 }` is a round window, `tint` a fade or a flash.

## Cyberpunk

`"style": { "mix": "cyberpunk" }` with `"set": "neon"`: pink and cyan from the sides, rain, wet stone that mirrors the signs. Skin burns out quickly in this light. For a close-up indoors take `"light": "night"`.
