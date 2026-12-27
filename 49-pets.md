# Cats and dogs

Ten animals who act in a [scene](48-scene.md) next to people. Write the name in `cast`, and the animal walks, jumps on the table by itself, steals the sausage, looks at the camera and is heard before it is read.

![Five cats and five dogs](examples/cat-vase/pets.jpg)

```json
"cast": { "ann": "granny", "tom": "cat" },
"acts": [
  { "who": "tom", "do": "walk", "to": "table" },
  { "who": "ann", "say": "Not on the table." },
  { "gag": "knock-off", "who": "tom", "to": "ann" }
]
```

| Cats | | Dogs | |
|---|---|---|---|
| `cat` | ginger, did it and would do it again | `dog` | the good boy, eats everything |
| `blackcat` | judges everybody | `corgi` | short legs, a serious job |
| `siamese` | offended since the morning | `husky` | complains aloud |
| `greycat` | fat, was not fed for an hour | `dachshund` | long, turns a corner in two takes |
| `kitten` | afraid of nothing | `pug` | breathes with the whole body |

`{ "preset": "greycat", "wear": "tie" }` puts something on: `tie`, `bow`, `cap`, `chef`, `helmet`, `santa`, `glasses`, `scarf`; `none` leaves the collar, `bare` takes it off too. A cat in a tie behind a `desk` is the boss, and nobody has to explain it.

## What they do

| | |
|---|---|
| go, with `to` | `walk`, `trot`, `run`, `sneak`, `strut` (on two legs), `leap` |
| stay | `stand`, `sit`, `lie`, `watch`, `sleep`, `upright`, `beg` |
| a cat's work | `lick`, `scratch`, `stretch`, `wiggle` (now it will jump), `swipe` |
| a dog's work | `wag`, `chase` (its own tail), `belly`, `guilty`, `shake` |
| both | `jump`, `startle`, `flop`, `dance`, `shiver`, `turn` |

`to` may be a top of the staging: `table`, `sofa`, `bench`, `counter`. The animal runs up and jumps, you do not count the height. `"start": { "tom": "table" }` puts it there from the beginning. `to` a thing works too: into the `carton`, next to the `ball`.

Things are taken, eaten, given and snatched by animals as well, with the mouth: [50-things.md](50-things.md). They cannot `throw`, `kick`, `show`, `hide` or `stroke`, and the linter says so.

A person takes a cat in the arms with `{ "who": "ann", "do": "take", "what": "tom" }`, walks with it, and puts it down with `put`.

## They talk

`say` works. A line of an animal starts with a meow or a bark, higher for a small one. `"voice": false` in the act keeps it silent.

## How to make it funny

1. **The animal is serious.** The joke is in the calm face. Give the shock to the person. When it does have to feel something, in the block `play` a pet takes the same `mood` as people, and the ears take part: [57-mimic.md](57-mimic.md).
2. **A look at the camera comes after the deed**, never before it. `"look": "camera"` on a `lick` is enough.
3. **Small lines.** Two or three words. A cat that explains itself is not a cat.
4. **Go down to it.** `close` on an animal comes to its height by itself. A `wide` shot is for the person and the animal together.
5. **A person's work in an animal's paws**: a tie and a desk, a chef hat and a stove, a helmet and a wrench. One change is enough.

## A design of your own

An animal is one entry in `PETS` of [pets.js](runtime/pets.js): colours, the size, the length of the body, the ears, the tail. A move is one entry in `MOVES` of the same file: poses at seconds, in degrees. The paws are put on the floor by themselves.

A sketch behind a counter ([43-sketch.md](43-sketch.md)) has no place for four legs: animals act only in a scene.
