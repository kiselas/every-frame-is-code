# Two bodies: a hug, a push, a walk arm in arm

Ask a model for a hug and you get two people who stand near each other with their arms out. The hands hang in the air or go through a back, one of them slides the last half a metre, and the one who is pushed starts to fall before the push. The reason: each body was moved alone, and what they do **to each other** was never said.

Here you say it in one line. Both bodies answer.

```json
"who": [{ "as": "party", "id": "kim", "x": -2.4 }, { "as": "man-blue", "id": "leo", "x": 0.8 }],
"acts": [{ "at": 2.4, "is": "hug", "who": "kim", "to": "leo", "for": 1.6 }]
```

`at` is the second of the **contact**. The engine (`runtime/together.js`) works out everything before it: when Kim has to start walking, where she stops so that the two touch and do not go into each other, when Leo turns to her. Nobody needs a `body` for it. If there is one ([64-body.md](64-body.md)), the act takes its place in that script.

It works in the block `play` (dolls, people with bones, block figures, Klodik) and in the block `drawn` (cut paper, pencil, shadows), with the same words. It also works between different kinds: a doll shakes hands with a block figure. Pets have no arms for it: [49-pets.md](49-pets.md).

## The words

Face to face:

| `is` | What happens | Fields |
|---|---|---|
| `hug` | comes up, both arms round the other, who hugs back a moment later | `for` |
| `shake` | they shake hands; a tall one stoops to a child | `for` |
| `five` | high five, with a swing and a bounce | |
| `pat` | claps on the shoulder, and the shoulder gives | `times`, `side`, `for` |
| `poke` | a finger into the chest, and the other leans back more with every one | `times`, `side`, `for` |
| `push` | both palms into the chest: the chest flies first, the head and the arms stay behind, then the feet catch up | `force`: `0.3` a nudge, `1` two steps, `1.6` far |
| `pull` | takes by the hand and pulls after | `go` (needed) |

Next to each other:

| `is` | What happens | Fields |
|---|---|---|
| `hands` | hand in hand | `go`, `manner`, `for` |
| `arm` | arm in arm: `to` offers the arm, `who` takes it | `go`, `manner`, `for` |
| `shoulder` | an arm round the shoulders, the other one takes the waist | `go`, `shy: true` (the other one does not like it), `both: false` |
| `support` | `who` carries on the shoulder one who can hardly walk | `go` |
| `lean` | the head of `who` on the shoulder of `to` | `for` |

- `go` is a place `[x, z]` or a way `[[x, z], [x, z]]`. They walk there together: the same number of steps, the same beat. Hand in hand the inner feet go together, arm in arm both begin with the same foot. A step is as long as the shorter one can make.
- `side` for the acts next to each other: `"left"` or `"right"` of `to`. Not said: the side they come from.
- `from` for the acts face to face: degrees, the side from which `who` comes up.
- `stagger`: how far one goes behind the other. In the shadow theatre it is not zero by itself, or one shadow would hide the other.

## What is done for you

- **The distance** comes from both bodies: their arms, their waists, their heads. Block figures with big heads stand further apart. A child is hugged from above with a bent back, and hugs the waist.
- **The hands lie on the other body**, not at a point in the air. The other one breathes, sways and walks, and the hand goes with them. A place that an arm cannot reach is changed for the next best one: not the far shoulder but the near one.
- **An act has a cause and an answer.** The pushed one does not move before the palms arrive. The hugged one answers .14 s later. The one who is asked for an arm offers it first.
- **The eyes**: without a `see` of their own they look at each other before the contact, away during a walk, and back now and then.
- **The faces are yours.** Add `mood` ([57-mimic.md](57-mimic.md)). A hug with a sour face over the shoulder is a different story than a hug with closed eyes.
- **Drawn arms go in front of one and behind the other**, so a hug on paper is a hug and not two figures on top of each other.

## How to stage it

1. **Give the way its time.** The linter says how many seconds somebody needs to come there. Two units need about 1.7 s.
2. **Show the approach.** A hug is half made of the steps before it. Begin the shot when `who` starts to walk, not at the contact.
3. **Look from the side for what is face to face**, and three quarters from the front for what is next to each other: with `go: [3, 1.6]` (to the right and to us) both faces stay in the picture.
4. **The one who comes from the left ends up nearer to us** when they walk to the right. If the other one matters more, let them come from the other side, or say `side`.
5. **After a push leave a second.** The joke is in the face of the one who caught their balance, not in the push.
6. One pair does one thing at a time. The next act needs about 2 s after the end of the last one if the places are different.

Names in a script ("walk to ann") mean where Ann is by then, also after she was pushed.

## What the linter says

It plays both bodies before a frame is drawn: `node render/lint-spec.mjs film.json`.

| Message | What to do |
|---|---|
| `"kim" needs 2.3 s to come there and has 1.5 s` | later, or closer at the start |
| `a hand does not reach by 5% of the height` | the sizes are too different for this act: `hands` or `pat` instead |
| `the bodies go into each other` | somebody else stands there, or two acts at once |
| `"tom": "walk" ... needs until 5.3 s, and the shot ends at 5 s` | a shorter `go`, or `"cut": true` when the cut is on purpose |

## For another way of drawing

`Together.plan(people, acts)` gives `at(i, t)`: a state of the common skeleton, the same as `Body.of(...).at(t)`. `reach` in it holds the places of the hands that touch, in units of the stage, for models whose shoulders are not quite those of the skeleton. Everything is a function of the second: a frame does not depend on the frames before it.

See [Two bodies](examples/two-bodies/spec.json): eight acts in six ways of drawing.
