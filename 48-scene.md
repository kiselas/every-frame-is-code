# Scene: whole characters, falls and a camera

In a [sketch](43-sketch.md) two puppets talk behind a counter. In a scene they have legs. They walk in, sit on a bench, ride an escalator, slip on a wet floor, and the camera films it from the ceiling, from the floor, and once more in slow motion.

[![A courier slips at the till, the replay, the calm cashier, the guard who slips too](examples/wet-floor/preview.jpg)](examples/wet-floor/spec.json)

You put a scene together from pieces that do not depend on each other:

| Piece | Field | Where |
|---|---|---|
| who | `cast` | ten ready characters: [47-cast.md](47-cast.md); ten cats and dogs: [49-pets.md](49-pets.md) |
| where | `set` | twenty places: [45-places.md](45-places.md) |
| what they stand at, sit on or ride in | `staging` | below |
| what happens | `acts` | below; with things: [50-things.md](50-things.md); ready jokes in one line: [51-gags.md](51-gags.md) |
| how it is filmed | `camera`, `overlay`, `speed`, `from` | below |
| what it is made of, and the light | `finish`, `light`, `weather`, or one word, `style.mix` | [45-places.md](45-places.md), [44-light.md](44-light.md), [46-looks.md](46-looks.md) |

```bash
node render/new.mjs --pieces                                   # every piece with one line about it
node render/new.mjs wet-floor --genre sketch --look scene --cast cashier,guard --set supermarket --mix toy-shop
node render/lint-spec.mjs videos/wet-floor/spec.json
node render/make.mjs videos/wet-floor/spec.json --draft
```

## One scene, many shots

The scene is told once, in `scene` of the spec. It has a clock of its own. The shots only film it.

```json
"scene": {
  "set": "supermarket",
  "cast": { "boy": "courier", "till": "cashier" },
  "start": { "boy": "off-left" },
  "acts": [
    { "who": "boy", "do": "run", "to": [-3.1, 2.2], "after": 0.7 },
    { "who": "boy", "do": "slip", "cue": "on" },
    { "who": "till", "say": "Need a bag?", "after": 0.6, "act": "deadpan" }
  ]
},
"shots": [
  { "id": "enter", "beats": 7, "picture": { "camera": "cctv", "overlay": "cctv" } },
  { "id": "again", "beats": 7, "picture": { "camera": { "shot": "floor", "on": "boy", "move": "orbit" }, "overlay": "replay", "from": 1.9, "speed": 0.3 } },
  { "id": "bag", "beats": 5, "picture": { "camera": { "shot": "close", "on": "till" } } }
]
```

(`claim` and the other fields of a shot are left out here.) A picture without `block` is a shot of the scene. A shot starts at the second where the one before it stopped. A shot with an earlier `from` is a replay: it does not move the clock, so the next shot goes on as if the replay had not been there. `sketch` pictures in the same film take the place, the cast and the light from `scene` too.

## What happens: the acts

An act is `who` and `do`, or `say`, or both. The seconds are found by themselves: an act starts when the one before it is over. `after` adds a pause, `with: true` starts it together with the act before, `at` pins it to a second of the scene.

| `do` | |
|---|---|
| goes somewhere, needs `to` | `walk`, `run`, `sneak`, `push` (a trolley) |
| falls | `slip` (feet first, on the back), `trip` (flat on the face), `topple` (faints like a tree), `launch` (thrown back, one turn in the air) |
| after a fall | `situp`, `kneel`, `getup` |
| sits | `sit`, `lounge`, `drive`, where the staging has a seat |
| on the spot | `jog`, `jump`, `flinch`, `duck`, `wave`, `point`, `stomp`, `dance`, `shiver`, `turn` with `face` |
| a gesture | any act of [43-sketch.md](43-sketch.md): `shrug`, `facepalm`, `laugh` and the rest |
| with a thing, needs `what` | `take`, `give`, `throw`, `drop`, `put`, `snatch`, `eat`, `kick`, `show`, `hide`, `knock`, `tease`, `stroke`: [50-things.md](50-things.md) |
| a whole joke | `"gag": "steal"` instead of `do`: [51-gags.md](51-gags.md) |

`to` is `[x, z]`, the name of another character (they stop in front of them), or a mark: `left`, `right`, `centre`, `front`, `back`, `off-left`, `off-right`. x runs from −5 to 5, z grows towards the camera. `"start": { "boy": "off-left" }` keeps somebody out of the picture until the first step.

`cue: "on"` moves the place. On a fall it works at the landing: the pyramid of cans comes down when the body hits the floor.

A line is written at the bottom of the frame word by word. `"talk": "bubbles"` puts it over the speaker. A line has at most 10 words.

### What you get without asking

- **The landing.** Time stops for a moment when the body touches the floor, the camera shakes, dust flies, the goods jump, the held thing goes up in the air, and an impact is heard. `"shake": 0` and `"sounds": false` turn the last ones off.
- **The witnesses.** The others look at whoever falls or speaks. The cashier looks too, and does not care: her manner says so.
- **The way of a fall.** Whoever trips, faints or flies back turns to the side with more room, away from the table and the neighbour. `"face"` in degrees decides it yourself.
- **The faces.** Whoever speaks turns half round to the audience. When somebody stands between the camera and the face, the camera steps aside, unless you gave it `az`.
- **The statement.** The place goes pale behind the words of `say`, so they are read over signs and shelves too.

## How they stand: the stagings

Without `staging` a place brings its own.

![Twelve stagings in twelve places](examples/wet-floor/stagings.jpg)

| `staging` | What it is | The places that bring it |
|---|---|---|
| `checkout` | a till: a belt with goods, a card terminal, baskets | supermarket |
| `aisle` | a trolley between the shelves, tins that jump | |
| `bench` | a bench, side by side | yard, street |
| `boat` | a rowing boat, one at each end; it rocks | fishing |
| `train` | seats in a carriage; everybody sways | metro |
| `escalator` | they ride up one behind the other | mall |
| `campfire` | logs around a fire | forest |
| `car` | an open car, one drives | gas |
| `deckchairs` | two chairs under an umbrella | beach |
| `gym` | a treadmill with a runner, the other one watches | gym |
| `chairs` | a row of waiting chairs | clinic, services |
| `counter` | one of them behind it | post, housing |
| `table`, `sofa` | cups; a television evening | cafe, kitchen, office; plain |
| `desk` | an office desk with a screen, one of them behind it | |
| `stage` | a microphone | |
| `tree` | a New Year tree; `"cue": "on"` makes it fall | |
| `line` | a line on the floor, a sign on each side: `"sign": "2026\|2027"` | |
| `stand` | nothing: they stand | door, school |

Any staging goes into any place: a sofa in the forest is a joke already. The first name of the `cast` takes the first spot, the second the second. Behind a counter or a till stands the second one.

## How it is filmed: the camera

`"camera": "wide"`, or `{ "shot": "close", "on": "till", "move": "push" }`.

| `shot` | Use it for |
|---|---|
| `wide`, `cctv` | the first look at the place; a fall seen whole. `cctv` is the security camera under the ceiling |
| `two`, `full` | a talk; one of them from head to feet |
| `close` | a line, a reaction |
| `low` | the hero, or somebody who thinks so |
| `floor` | the replay of a fall |
| `detail` | a thing (`"on": "vase"`) or a face, very near |
| `top`, `profile`, `over`, `pov` | from above, from the side, over a shoulder, through the eyes of `from` |

`move`: `still`, `drift` (the default), `push`, `pull`, `orbit`, `rise`, `drop`, `follow`, `vertigo`, `handheld`, `whip`. `amount` makes it weaker or stronger. For your own angle add `az` and `el` in degrees, `zoom`, `fov` or `roll`. Without `camera` the block chooses: it shows a fall whole, and goes close to the one who speaks.

`overlay`: `cctv` (the name of the camera, a clock, REC) or `replay` (a badge). `label` changes the words. `speed: 0.3` is slow motion. `"freeze": { "at": 2.4, "hold": 1 }` stops the picture at that second of the scene.

In a wide film (16:9) use a scene, not a sketch: the places of a sketch are built for the tall frame and end at the sides of a wide one.

## How to make a fall funny

1. **Dull first.** At least a second of normal life. A film that starts with the fall has no fall.
2. **See it whole.** One camera that stands still, from the first step to the landing. The linter warns when no shot does that.
3. **One of them does not care.** The laugh comes with the calm face after the landing, not with the landing.
4. **Then slow.** The replay from the floor, at `speed` 0.25 to 0.35. Start it 0.4 seconds before the fall. Once per film.
5. **The second fall is shorter** and has no replay.
6. **A new camera needs a reason.** Ceiling, floor, face: three angles are enough for 20 seconds.

## The check before the render

`lint-spec.mjs` knows the scene: an unknown name with the list of the right ones, an anchor of a shot inside `scene` (the scene counts its own seconds), a line that a cut takes away before it is read, a fall that no shot shows whole. When you have changed the acts, run it first: it says which shot to lengthen.

## A move or a staging of your own

A move is one entry in `MOVES` of [figure.js](runtime/figure.js): poses at seconds, in degrees. The body is put on the floor by itself: its lowest point touches the ground in every frame. A `hit` is the second of the landing.

A staging is one entry in `STAGINGS` of [staging.js](runtime/staging.js): `spots` for the cast (where, which way, the height of the seat) and `build`, with the tools of [45-places.md](45-places.md). What `build` returns as `loose` jumps when somebody falls. Set what moves from the time alone and never add to it: a frame must not know the frame before it.

```bash
node --test runtime/test/scene.test.mjs     # the moves, the clock, the cameras, the linter
node --test runtime/test/handling.test.mjs  # things, cats and dogs, ready jokes
node runtime/test/scene.check.mjs           # every place, staging and camera in Chrome
```
