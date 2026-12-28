# Mimic: a face that feels something

A drawn smile is not a feeling. People read a face by the eyes and the brows first, and by how one feeling turns into another. This chapter has the feelings ready, and a way to take a real performance from a video.

![Six characters of different kinds in eight feelings](examples/people/feelings.jpg)

All characters feel the same way: people, [dolls](55-dolls.md), [Klodik](54-klodik.md), the [ready characters](47-cast.md) and the [pets](49-pets.md). A cat says it with its ears too.

**Where to begin:**

1. Look at your hero: `node render/faces.mjs sulky`. One picture with all feelings, before a film is made.
2. Find the line of your script in the [table of masks](#a-phrase-of-the-script), or take a [ready beat](#ready-beats).
3. Write it into `mood` of the block `play`. The timing is done for you.
4. Run the linter. It says when a head is too small for what it feels.

## A feeling by name

```json
"who": [{ "as": "wife", "feel": { "anger": [[0, 0.9], [1.2, 0.9], [1.5, 0, "hard"]], "polite": [[1.2, 0], [1.6, 1]] } }]
```

| Name | What the face does |
|---|---|
| `joy` | a real smile: the eyes narrow too |
| `polite` | a smile without the eyes. Not glad at all |
| `sweet` | too kind: brows up, wide eyes, lips forward |
| `anger`, `rage` | brows down and together, thin lips; with `rage` the teeth |
| `contempt`, `smug` | one corner of the mouth, heavy lids |
| `disgust` | the nose wrinkles, the upper lip comes up |
| `suspicion` | narrow eyes, one brow |
| `sad` | the inner ends of the brows go up |
| `fear`, `surprise` | brows up, white around the eyes |
| `sleepy`, `drunk` | lids that do not hold |
| `laugh` | the eyes shut and curve up, the mouth is open |
| `love` | soft lids, melting brows, warm cheeks |
| `evil` | a smile under angry brows: there is a plan |
| `shame` | red cheeks, worried brows, pressed lips. Add `see: "down"` |
| `cry` | squeezed eyes, the mouth turns down and opens |
| `pain` | everything goes to the middle, bared teeth |
| `bored`, `doubt` | heavy lids and a hanging mouth; one brow and the lips to one side |
| `calm`, `stare` | nothing, and nothing that does not blink |

They add up: `{ "polite": 1, "anger": 0.4 }` is a hostess whose guests stay too long. Every strength is a [track](52-remake.md).

Single muscles go on top: `brow` (-1 worried, 1 angry), `raise`, `one`, `lid`, `under` (the lower lid), `smile`, `side`, `mouth`, `round`, `pout`, `press`, `wide`, `sneer` (the nose wrinkles), `blush`, `glee` (shut eyes that laugh), `look`, `blink`. A doll has other names for two of them: `oneBrow` for `one` and `grin` for `wide`.

`feel` is a strength you draw yourself. For a scene take `mood` of [60-acting.md](60-acting.md): the same names, and the timing is done for you.

## A phrase of the script

A script does not say "anger 0.8". It says "she is hurt, but holds on". Write the mask in the place of a feeling:

```json
"mood": [[0, "calm"], [1.2, "brave-face"], [4, "cry"]]
```

| In the script | Mask | What is seen |
|---|---|---|
| обиделась, но держится | `brave-face` | hurt, and does not let it be seen |
| улыбается через силу | `forced-smile` | angry, and has to be nice |
| делает вид, что не страшно | `secretly-scared` | afraid under a face that knows better |
| рад, но не показывает | `secretly-glad` | glad, and plays that it is nothing |
| еле сдерживает смех | `holding-laugh` | the lips are pressed and the eyes laugh |
| плачет от счастья | `tears-of-joy` | a wide smile and tears |
| гордится собой | `proud` | glad and knows better |
| надулся | `offended` | angry like a child: the lips forward |
| виноват и знает это | `guilty` | ashamed, with a crooked smile |
| завидует | `jealous` | angry and hurt, one brow up |
| в ужасе | `horrified` | afraid with an open mouth |
| как же вы все надоели | `fed-up` | bored and close to anger |
| что-то задумал | `plotting` | a small smile, one brow, narrow eyes |
| строит глазки | `flirting` | warm, one brow up |
| неловко вышло | `awkward` | teeth together, brows up, red cheeks |
| ну-ну, рассказывай | `not-convinced` | one brow up and a corner of the mouth |

A mask with something hidden works like this: a flash of the truth for a fifth of a second, then the mouth lies and the brows keep telling.

Your own mask is one line: `[1.2, "anger", 0.8, { "hide": "polite", "with": { "shame": 0.3 }, "face": { "press": 0.6 } }]`. `hide` is what is shown over it, `with` adds another feeling, `face` adds single muscles.

**With words on top** (`talk`), an open mouth of a feeling goes down to a fifth while the character speaks, and comes back in the pauses: somebody in horror still says the line. The eyes and the brows keep the whole feeling.

## Ready beats

A beat is a feeling that turns into another one, with the looks and the blink that belong to it. Actors have used these for a hundred years. Take one before you invent.

```json
"mood": [[0, "calm"], [1.5, "double-take", 1, { "on": "cup", "then": "anger" }]]
```

`on` is what it is about: `camera`, the id of somebody or of a thing. `then` is how it ends.

| Beat | What happens | Takes | Ends with |
|---|---|---|---|
| `double-take` | a glance that means nothing, back to the business, a blink, and the head snaps round | 2.6 s | `fear` |
| `slow-burn` | nothing moves but the eyes; then one brow, and only then it is all over the face | 3.4 s | `fear` |
| `smile-dies` | a real smile goes out: first the eyes, then the mouth | 3 s | `sad` |
| `mask-drops` | nice while they look; turns to the lens and shows what it is | 2.6 s | `evil` |
| `breaks` | holds, the smile shakes, and it all comes out | 3.6 s | `cry` |
| `caught` | laughs, sees the others, stops, and is ashamed | 3 s | `shame` |
| `to-camera` | looks at them, then slowly at the lens, and says nothing | 2.4 s | `not-convinced` |
| `relief` | afraid, holds the breath, and lets it go | 2.6 s | `joy` |

The whole joke of [Everything is fine](examples/all-fine/spec.json) is made of these: `brave-face`, `double-take`, `slow-burn`, `forced-smile`, `horrified`, `to-camera`, and a cat who understands first.

An animal has brows only when it feels something: with a `mood` they stay on for the whole shot.

A look or a feeling you write inside a beat is stronger than the beat. See one moment by moment: `node render/faces.mjs klodik --beat slow-burn`.

## Can it be seen

A phone shows a frame about seven centimetres wide. On a head of 40 pixels nobody sees a doubt. Count the head in pixels of a frame 1080 wide:

| Head | What is read |
|---|---|
| under 60 | nothing on the face. Say it with the body: a pose, a step, a gesture |
| from 60 | loud ones: joy, laugh, anger, rage, sad, cry, fear, surprise, pain |
| from 120 | quiet ones: polite, contempt, doubt, shame, smug, and every hidden feeling |
| from 200 | all of it, without effort |

These numbers are our choice, checked on the sheets. The linter counts them for every feeling of the block `play` and warns: `shame at 1 s is played with a head of 58 px of 1080`. The answer is a closer shot for that moment, and it finds the head by itself, whoever it is:

```json
"cam": { "to": [[0, "she"], [2.4, "he"]], "fill": 0.45 }
```

`fill` is the part of the shorter side of the frame that the head takes.

## The sheet of feelings

```
node render/faces.mjs                                   who there is, all feelings, masks and beats
node render/faces.mjs sulky                             one character in all feelings
node render/faces.mjs sulky,klodik,cat --feel joy,sad   rows and columns
node render/faces.mjs sulky --masks                     the masks
node render/faces.mjs sulky --mood '[[0,"anger"],[1,"joy"]]'   how one turns into another
node render/faces.mjs sulky --read                      how much of the face changes, at the size where it has to be read
```

Make the sheet when you change a face or draw a new one. `--read` marks a feeling as `WEAK` when it changes less than 0.8% of the head: the viewer will not see it.

## What the skin does

A face where only the mouth and the eyes move is a mask. On a [doll](55-dolls.md) the rest answers by itself (`runtime/expression.js`):

- **The brow is a curve, not a stick.** The end at the nose, the middle and the end at the temple move apart. Up at the nose is sad, down at the nose is angry. The upper lids lean the same way.
- **Lines come and go:** on the forehead with raised brows, between the brows with anger, by the eyes with a real smile, from the nose to the mouth with a smile or disgust.
- **Cheeks get red** with a laugh, love, shame and rage.

In a design: `lines: 0.3` for a young face (1 is a grown man), `brows: { room: 6 }` when the hair begins low and a raised brow would go into it.

## A performance from a video

When the joke is in the face, do not invent it. Take it from a clip: from the original you remake, or from yourself in front of a phone.

```
node render/motion.mjs clip.mp4 mine/
```

It writes `mine/motion.json`: 52 numbers of the face, the turn of the head, the body and the hands for every frame. Then:

```json
"motion": { "her": "motion.json" },
"who": [{ "as": "wife", "act": { "of": "her", "use": ["face", "head"], "amount": { "face": 1.25 } } }]
```

- `use`: `face`, `head`, `trunk`, `arms`. Take only what you need.
- `amount` makes it stronger. A drawn face needs 1.2 to 1.4 of the real one.
- `from` starts later in the clip. `feel` and the muscles are added to the performance.

The tool needs [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision) (Apache 2.0) and its models once. How to get them is written at the top of [motion.mjs](render/motion.mjs). The video does not leave your computer.

The face comes out well. The body is good for a person in full view, and wrong for animals, masks and anybody half hidden: put the skeleton over the frame before you trust it, or write the poses by hand.

## Rules

1. **The eyes decide.** Cover the mouth on a still. If the feeling is gone, it was not there.
2. **A real smile raises the lower lids.** A false one does not. This difference alone is a joke.
3. **The change is the acting.** Hold a face, then turn it into another in 0.2 to 0.4 s. The eyes go first, the mouth after them.
4. **Surprise is short.** Longer than a second it becomes fear or play.
5. **A little uneven is alive.** One brow, one corner of the mouth, a blink on a turn of the head.
6. **Sad and angry differ in one place:** the end of the brow at the nose. If a sad face looks cross, look there first.
7. **One mask, not three.** A face that is hurt, scared and glad at once says nothing. Give each its own second.
8. **Check a still without the caption.** Somebody who has not read the script says what this person feels.
