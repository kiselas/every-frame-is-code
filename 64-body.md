# The body: walking, standing, talking with the hands

A model that moves a character by itself makes it slide on stiff legs, wave from the elbow and stand like a post between two gestures. The reason is always the same: it writes angles for joints. Nobody can see a body in a list of angles.

Here you write what somebody **does**. The engine (`runtime/body.js`) makes the body: where the weight is, which foot goes first, what the chest does against the hips, how an arm gets ready, hits and rests.

```json
"who": [{ "as": "biker", "id": "tom", "x": -3, "face": 60, "body": [
  [0, "wait"],
  [1.2, "walk", { "to": "ann", "manner": "brisk" }],
  [3.6, "explain", { "for": 2 }],
  [6.3, "shrug"],
  [8, "walk", { "to": [-2.5, 0], "manner": "tired" }]
] }]
```

The same script plays on any two legs: dolls, people with bones, ready characters and Klodik in the block `play`, and the drawn people of the block `drawn` ([65-drawn.md](65-drawn.md)). Every body has its own measures. A child takes more steps for the same way, and a stout one puts the hands round the belly. See [One body for all](examples/one-body/spec.json): one script, seven bodies, six materials.

## The words

Every line is `[second, word, { options }]`.

**To stand:** `easy` (on one leg, the other one rests; the arms hang), `firm` (both feet wide, the hands on the hips), `wait` (a hand on the hip, a foot taps), `crossed` (the arms are crossed), `shy` (the hands together in front, the toes look in), `proud` (the chest out, the hands behind the back), `tired` (everything hangs), `alert` (the knees soft, the hands ready), `pockets` (the hands in the pockets), `cold` (hugs itself and shivers), `old` (bent, a hand on the back), `seat` (sits). A stance lasts until the next line. A person who stands for long changes the leg, the arms and the head by themselves.

**To go:** `walk` (goes to a place: to [x, z] or somebody, path [[x, z], ...], manner), `step` (one or two steps: go (in legs, minus is back), side), `turn` (turns on the spot: face (degrees) or at (somebody)), `sit` (sits down: seat (its height)), `rise` (stands up).

**The manner of a walk:** `plain` (as one walks), `brisk` (has somewhere to be), `stroll` (has all the time), `proud` (the chest goes first), `tired` (drags the feet), `heavy` (big and slow, the ground feels it), `old` (small careful steps, bent), `kid` (bounces), `sneaky` (on tiptoe, the hands at the chest), `catwalk` (one foot before the other, the hips), `march` (like a soldier), `drunk` (does not quite manage), `run` (runs).

**To say it with the body:** `shrug` (who knows?), `explain` (talks with the hands), `point` (points at it), `offer` (here you are), `stop` (no further), `refuse` (no, no and no), `wave` (hello), `beckon` (come here), `count` (one, two, three), `think` (a hand at the chin), `facepalm` (oh no), `heart` (a hand on the heart), `clap` (claps), `nod` (yes), `no` (shakes the head), `bow` (bows), `greet` (a short nod with the body), `cheer` (yes!), `fist` (a bang on the table that is not there), `sigh` (a deep breath, and everything sinks), `recoil` (back! the hands before the chest), `lean-in` (comes closer to see or to hear), `listen` (a hand at the ear), `look-around` (turns this way and that), `search` (a hand over the eyes), `watch` (looks at the watch), `scratch` (scratches the head), `wipe` (wipes the brow), `laugh` (laughs with the whole body), `sob` (the shoulders shake), `whisper` (a hand beside the mouth), `present` (ta-dah), `rub` (rubs the hands), `stretch` (stretches after sleep), `salute` (at your orders), `threaten` (a finger goes up and down).

| Option | For | What it does |
|---|---|---|
| `to` | `walk` | `[x, z]`, or the id of somebody. They stop in front of a person; `near` says how far |
| `path` | `walk` | places on the way, the corners are rounded: `[[2, 1], [4, 0]]` |
| `manner`, `dur` | `walk` | how they walk; how many seconds the way takes, when the cut decides |
| `face` | `walk`, `turn` | where they look in the end: 0 is at us, 90 to the right |
| `then` | `walk`, `rise` | the stance they come to |
| `at` | `point`, `offer`, `turn` and others | an id or `[x, y, z]`: the hand goes that way |
| `hand` | gestures | `"left"` turns the gesture round |
| `hands` | `walk`, stances | what the hands do meanwhile: a word from the list below, or two, `["pocket", "hang"]` |
| `for` | gestures | how many seconds it goes on: `explain`, `laugh`, `clap` repeat, `think` stays |
| `slow`, `big` | gestures | 1.4 is slower, .6 is smaller. A small gesture is right for a close-up |
| `seat` | `sit` | how high the seat is |

**Hands:** `hang`, `soft`, `hip`, `pocket`, `behind`, `clasp`, `lap`, `fold`, `under`, `hug`, `heart`, `belly`, `chin`, `face`, `mouth`, `temple`, `crown`, `brow`, `open`, `low`, `near`, `offer`, `stop`, `guard`, `side`, `high`, `hail`, `fist`, `up`, `watch`, `back`. The words that name a part of the body find it on every body.

## With the face and the voice

- `mood` and `see` ([60-acting.md](60-acting.md)) go over the body. The eyes and the head find the partner, and the body stays in its stance.
- With `"talk": true` the hands and the chest fall on the stressed words by themselves. `"quiet": true` takes it away.
- `acts`, `left`, `right` and any track you write win over the script: a hand that takes a cup takes the cup.
- `"sits": 1.1` starts the shot on a seat of that height. Gestures work there too.
- A film may cut in the middle of a movement: start the script before the shot, `[-2, "walk", ...]`, and say `"cut": true`.

## What the engine keeps

1. **The weight goes first.** Before a foot leaves the floor the hips are over the other one.
2. **A foot on the floor stays there.** It rolls from the heel to the toe. The body moves over it.
3. **Hips and chest go against each other**, and an arm swings with the opposite leg.
4. **A gesture has three parts:** it gets ready, it hits, it rests. The wrist comes last.
5. **Two arms are never alike**, and nobody is still: breath, a sway, a new leg every few seconds.
6. **A leg is as long as it is.** When a step is wide the body sinks. That is the bob of a walk.
7. **A turn begins with the eyes**, then the chest, then the feet.

## What makes it look right

1. **One gesture for a thought.** Two in a second are a fit. The linter says when one is cut off by the next.
2. **Rest is a move.** After `shrug` leave a second in a stance.
3. **The body before the word.** Start the gesture 0.2 to 0.3 s before the line it belongs to.
4. **Choose the stance for the character, not for the joke.** `proud` and `shy` tell who is stronger before a word is said.
5. **Show the feet when somebody walks**, and let the camera stand.
6. **Look at 8 frames in a row**, 500 px wide or more. A single still is good even in a bad walk.

## The checks

The linter plays every script before a frame is drawn. It names a word that does not exist, a gesture the shot is too short for, `do` or `dance` next to `body`, a foot that slides or does not reach, a hand that is thrown or goes into the body, a body that jumps in one frame, and a body that is frozen. `Body.of(script, Body.form()).check()` says the same in Node.

## For a style of your own

The skeleton knows nothing about pictures. Whoever can draw a line between two points can draw a person:

```js
const form = Body.form({ leg: 1.5, arm: 1.4 }), body = Body.of([[0, 'easy'], [1, 'wave']], form);
const j = Body.joints(body.at(t), form);   // hips, spine, head, shoulderL, elbowL, wristL, handL, hipL, kneeL, ankleL ... [x, y, z]
```

`Body.toPerson` and `Body.toFigure` turn the same state into the words of people with bones and of block figures. For a new kind of body give `form` its measures: `hips`, `leg`, `arm`, `shoulder`, `waist`, `foot`, `head`.

Two people who touch, or walk with one step, are one line in `acts`: [66-together.md](66-together.md).

Not for four legs: cats and dogs have their own moves ([49-pets.md](49-pets.md)). A dance is a whole performance: [59-dance.md](59-dance.md).
