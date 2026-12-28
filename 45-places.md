# Places and materials for a sketch

A joke is funnier in a place. The [sketch](43-sketch.md) and the [scene](48-scene.md) have twenty of them, and each can be built of six materials, in any light and in any style pack. [sets.js](runtime/sets.js) holds the places, [finish.js](runtime/finish.js) the materials.

[![Nine places of the sketch in different materials and lights](examples/fishing/places.jpg)](examples/fishing/spec.json)

```json
"picture": { "block": "sketch", "set": "fishing", "finish": "felt", "light": "evening", "weather": "dust", "frame": "wide",
  "cast": { "kid": "nika", "pro": "tiko" }, "lines": [{ "who": "kid", "text": "Behind you.", "cue": "on" }] }
```

## The places

| `set` | What is there | What `"cue": "on"` does |
|---|---|---|
| `mall` | two floors of shops, an escalator, people with bags | the big sign lights up, the banners come down. `"sign": "OPEN"` changes the word |
| `street` | houses with shops, cars and a bus, people, a traffic light | the light turns green, the windows light up one by one |
| `metro` | inside a train: a tunnel in the windows, passengers with phones | the train stops, the doors open on a bright platform |
| `forest` | big trunks, four rows of trees, a tent, mushrooms on a log | a bear looks out from behind them |
| `fishing` | a boat on a lake, reeds, two rods, ducks, another boat | the fish bites and hangs over their heads |
| `beach` | palms, umbrellas, a sail, waves | a big wave with a surfer rolls in |
| `kitchen` | tiles, a stove with a steaming pan, a window, a fridge | the fridge opens and shines |
| `gym` | a mirror, a rack, a runner on a treadmill | somebody lifts a huge barbell behind them |
| `school` | a blackboard, a map, a skeleton, a clock | the skeleton waves |
| `supermarket` | long shelves, yellow price tags, a till with a belt, people with trolleys | the pyramid of cans falls, and there is somebody behind it |
| `yard` | the yard of a block of flats: an entrance, a bench with two grannies, a car | the neighbours look out of every window |
| `housing` | the office of a housing company: old pipes, a drip and a bucket, folders | the pipe under the ceiling bursts |
| `services` | a public service centre: numbered windows, a board with the queue | the board calls a number and the whole queue jumps |
| `post` | a post office: a glass window, shelves of parcels | the shutter comes down: a break |
| `clinic` | a corridor, a door with a number, an eye chart, patients | a nurse comes out with a huge syringe |
| `gas` | pumps under a lit roof, a shop, a board with the prices | the prices jump up |
| `door`, `office`, `cafe`, `plain` | the small sets of [43-sketch.md](43-sketch.md) | the door, the screen, the lamps |

**The moving part is a second comedian.** The two talk, and the thing behind them does the joke. The strongest places for the cue are the still beat before the punchline and the line "Behind you."

In a [scene](48-scene.md) every place also brings its own staging: a till in the supermarket, a bench in the yard, a boat on the lake. The characters stand, sit and fall there with their whole body.

The people, the cars and the water move by themselves. They are a function of the film's time, so a cut inside the scene does not make them jump.

### Show the place first

`"frame": "wide"` moves the camera back: the actors are a third smaller and the place opens around them. Start the sketch with it. A wide shot may have no `lines`: a statement over an empty lake is a fine first shot. Then go on in the usual frames, and come back to the wide one for the thing that happens behind them.

### Things on the counter

`"prop"` puts one object between the two. Besides the cup, the plant, the laptop, the box and the phone there are `coffee`, `bag` (two shopping bags), `fish` (a bucket) and `thermos`.

### Weather

`"weather"`: `rain`, `snow`, `leaves` or `dust`. Rain also makes everything that looks up wet: the counter and the road mirror the actors. In a [scene](48-scene.md) outdoors, snow also lies: drifts, a white ground, caps on cars, roofs and trees.

## The materials

| `finish` | What you see | Goes well with |
|---|---|---|
| `blocks` | clean blocks with a small bevel. The default | any joke |
| `clay` | soft edges, uneven surface, fingerprints | warm stories, food |
| `vinyl` | a glossy designer toy; the table mirrors it | products, neon |
| `felt` | needle-felted wool | nature, evening, a quiet tale |
| `paper` | folded card with pale cut edges | news, a day light |
| `wood` | painted wooden toys, the grain shows | school, a stage |

Keep one place and one material for the whole sketch: the shots are one scene.

## Write a place of your own

A place is one entry in `SETS`:

```js
bench: {
  doc: 'a park bench under a tree', moves: 'the lamp turns on', wall: -26, span: 13, far: 20,
  lamps: [{ at: [4, 6, -4], power: .8 }],
  build({ group, box, cyl, clear, scene, c, n }) {
    box(scene, n('#8fae62'), 0, -1.5, -10, 40, .5, 18);                  // the ground: n() is a natural colour that leans towards the theme
    const lamp = box(scene, c.glow, 4, 6, -4, .8, .3, .8, true);         // c: the colours of the theme. true: it shines
    return (on, g) => { lamp.visible = on > .02; };                      // on 0..1: the moving part. g: seconds of the film
  },
},
```

- **The numbers.** The actors stand at x −1.9 and 1.9, z 0, up to y 4.75. The camera is at y 3.4, z 15. The counter ends at y 0, the ground outdoors is y −1.2.
- **What can be seen.** The heads hide the middle. A thing that matters is higher than y 5, or between the heads, or at the side in the wide frame. The bubble takes the room over the heads while somebody speaks.
- **Depth.** Three distances are enough: something at z −5, the middle at z −12, a pale far row at z −25. `n('#5b9a4b', .5)` fades a colour into the page, as air does. `far` is the distance from the camera on which the picture gets soft.
- **The front.** In a sketch a puppet has no legs. `front(tools)` builds what hides that: a counter, a log, the side of a boat. Without it the place gets a counter.
- **Everything from `g`.** No clock and no `Math.random()`: use `rnd(i, k)`.

Look at it in the wide frame and in the `two` frame, with the moving part off and on, on a light and on a dark pack. Then run the check, which draws every place and every material:

```bash
node runtime/test/sketch.check.mjs
```
