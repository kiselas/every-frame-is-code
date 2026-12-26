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
| `calm`, `stare` | nothing, and nothing that does not blink |

They add up: `{ "polite": 1, "anger": 0.4 }` is a hostess whose guests stay too long. Every strength is a [track](52-remake.md).

Single muscles go on top: `brow` (-1 worried, 1 angry), `raise`, `one`, `lid`, `under` (the lower lid), `smile`, `side`, `mouth`, `round`, `pout`, `press`, `wide`, `look`, `blink`.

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
6. **Check a still without the caption.** Somebody who has not read the script says what this person feels.
