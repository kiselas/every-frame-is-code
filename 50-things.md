# Things: give, throw, drop, take away

One act is enough: `{ "who": "bob", "do": "throw", "what": "ball", "to": "ann" }`. Bob turns to Ann and throws, Ann sees the ball and catches it, both look where it flies, and the catch is heard. You do not write who walks up, which hand reaches out, or when.

## The acts

| `do` | What happens |
|---|---|
| `take` | walks up and takes it: from the floor, from the table, out of a hand |
| `give` | hands it over, needs `to` |
| `throw` | to somebody, who catches it. `"hit": true`: it lands in the face. To a mark or `[x, z]`: on the floor |
| `drop` | lets it fall |
| `put` | puts it down on a top, a mark or `[x, z]` |
| `snatch` | tears it out of the hand of `from`, or off the table. With `to` runs away there |
| `eat` | bite by bite, `bites` says how many |
| `kick` | to somebody or somewhere |
| `show`, `hide` | holds it up; behind the back |
| `knock` | pushes it to the edge with looks at `to`, `times` times, until it falls |
| `tease` | offers it `to` somebody and pulls it away, `times` times |
| `stroke` | `what` is a pet |

Without `what` the act is about the thing in the hand, or the last one named.

## The things

`ball` `yarn` `cup` `vase` `plate` `bottle` `egg` `cake` `pie` `sausage` `fish` `bone` `pizza` `watermelon` `gift` `parcel` `carton` `money` `phone` `remote` `laptop` `book` `slipper` `flowers` `branch` `mouse` `roll` `keys`, and what the [ready characters](47-cast.md) hold: `scanner` `broom` `radio` `wrench` `folder` `nozzle` `stick` `clipboard` `letter`.

A thing behaves like itself:

- a cup, a vase, a plate, a bottle, a phone **break**, and the pieces and the puddle stay on the floor;
- a cake, a pie, a pizza, an egg **stick to the face** they hit;
- a ball bounces and rolls;
- a cake, a parcel and a watermelon need both hands.

## Where it is at the start

Usually you do not say. `give`, `throw` and `show` start with the thing in the hand. `take` and `knock` find it on the table when the place has one, else on the floor in front. `snatch` finds it in the hand of the other one.

Say it when it matters:

```json
"things": { "old": { "is": "vase", "at": "table" }, "new": { "is": "vase", "at": "boy" } }
```

`at` is a character, a top, a mark or `[x, z]`. The name on the left is the one to use in `what`, so there can be two vases.

The tops: `table` in a table staging and beside the deck chairs, `counter`, `till`, `desk`, `bench`, `seat` in a train, `chair`, `sofa`, `hood` of a car.

## What you get without asking

- **The looks.** Everybody near looks at what flies, falls or breaks, then at the one who did it.
- **The faces.** Shock at a crash, joy at a present, a sour face when it is pulled away.
- **The hands.** A hand that holds something takes no part in a gesture. The hand and the thing meet in the same frame.
- **The faces to the audience.** People who hand things over stand half turned to the camera.
- **A fall.** Whoever falls lets go. The vase flies up and breaks. After a `slip` the cake comes down on the face.
- **The sounds.** A crash, a splat, a thud, munching. `"sounds": false` in the picture turns them off.

## Filming a thing

`"camera": { "shot": "detail", "on": "old" }` goes near to a thing and follows it. It is the shot for the paw on the vase and for the replay of the fall: `"overlay": "replay", "speed": 0.3`.

## A thing of your own

One entry in `THINGS` of [things.js](runtime/things.js): half its size, how it behaves (`shards`, `splat`, `food`, `bounce`, `rolls`, `big`) and `build` from boxes and cylinders.

```bash
node --test runtime/test/handling.test.mjs     # every act, thing, animal and ready joke; nothing jumps between two frames
```
