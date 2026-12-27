# Mimic: a face that feels something

A drawn smile is not a feeling. People read a face by the eyes and the brows first, and by how one feeling turns into another. This chapter has the feelings ready, and a way to take a real performance from a video.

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
7. **Check a still without the caption.** Somebody who has not read the script says what this person feels.
