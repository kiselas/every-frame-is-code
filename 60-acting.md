# Acting: faces, looks and hands that meet

Ask for a scene of two people, and you get two dolls who stare past each other, smile in the same frame and hold a cup that hangs near the hand. It is not a question of the drawing. Nobody wrote who looks where, what comes first and who answers whom.

Here you write this in three lines. The timing is done for you.

```json
"who": [
  { "as": "sulky", "id": "she", "face": 40, "x": -1.2,
    "mood": [[0, "anger"], [2.4, "surprise"], [3.1, "suspicion"], [4.6, "joy"]],
    "see": [[0, "aside"], [1, "he"], [2.3, "cup"], [2.8, "he"], [7.6, "camera"]] },
  { "as": "sleepy", "id": "he", "face": -40, "x": 1.2,
    "mood": [[0, "fear", 0.6], [5, "joy"]] }
],
"props": [{ "is": "cup", "id": "cup", "held": "he.left" }],
"acts": [
  { "at": 3.4, "is": "give", "who": "he", "to": "she", "thing": "cup" },
  { "at": 5.9, "is": "touch", "who": "she", "to": "he" }
]
```

The films: [Coffee first](examples/coffee/spec.json), and [Everything is fine](examples/all-fine/spec.json), where the masks and the beats carry the whole joke. It works for [dolls](55-dolls.md) and for [people](56-people.md) in the block `play`.

## Mood: a feeling has a course

`mood`: `[[second, feeling, how much], ...]`. The names are those of [57-mimic.md](57-mimic.md). In the place of a feeling you may write a ready mask (`brave-face`: hurt, but holds on) or a whole beat with its looks (`double-take`, `slow-burn`). It works for dolls, people, Klodik, ready characters and pets; `acts` are for dolls and people only. A feeling lasts until the next one.

- **It begins at its own speed.** A surprise is there in 0.15 s, an anger in a third of a second, a joy in half a second, a sadness in one.
- **The parts do not start together.** The lids first, then the brows, the mouth, and the body last.
- **It goes over the peak and settles.** A surprise fades by itself: say what comes after it.
- **The body feels it too.** An anger comes forward, a fear goes back, a sadness sinks.
- **A blink marks the change.** Somebody who is startled does not blink, and then does it twice.

### A mask

```json
"mood": [[0, "anger"], [2.7, "anger", 0.9, { "hide": "polite" }]]
```

The anger flashes for a third of a second, then comes a smile that is a little uneven, and the brows go on telling the truth. Most jokes about guests, bosses and husbands are this line.

## See: everybody looks at something

`see`: `[[second, target], ...]` or one target.

| Target | What it is |
|---|---|
| `camera` | the viewer. One look at the end of a joke is worth more than five |
| `"she"` | the eyes of this one |
| `"she.right"` | this hand |
| `"cup"` | a thing with this `id`, also while it moves |
| `[x, y, z]` | a place on the stage |
| `aside`, `down`, `up`, `far`, `front` | shame, sadness, thinking, memory, nothing |

- The eyes jump in a few hundredths of a second. The head starts after them and takes a part of a long way. A small way is for the eyes alone.
- Nobody stares: after about three seconds the eyes leave for a moment and come back. `{ "hold": true }` forbids it, for a threat or a comic stare.
- A neck does not turn like that of an owl. What is behind the back is looked at over the shoulder, and the linter asks you to turn the body.
- The eyes are never still: they jump a little between the eyes and the mouth of the other one.
- Two who talk are turned out to the viewer by a third, as on a stage, or you would see two noses. `"cheat": false` switches it off.

Whole bodies that touch (a hug, a push, arm in arm) are acts too: [66-together.md](66-together.md).

Leave `see` out, and the looks follow from the acts. A line of `see` replaces all of them for this person.

## Acts: hands that meet

`at` is the second of the **contact**. Put it on the beat; the hand starts in time.

| Act | What happens |
|---|---|
| `take` | the eyes go to the thing, the hand opens on the way, closes on it and brings it to the body |
| `put` | sets it down at `place: [x, y, z]`, lets go, comes back |
| `give` | the giver looks at the thing and then at the face; the other one reaches a moment later; both hold it; the first lets go; it is heavier than it looked |
| `touch` | a hand on the `shoulder`, `head`, `cheek` or `hand` (`part`) `for` some seconds. The other one gives way a little and looks |
| `clink` | two glasses meet and spring back |
| `show` | holds a thing up before somebody, who looks at it |

A thing needs an `id`, and `"held": "he.left"` if it is in a hand from the start. The hand is chosen for you: the one that holds the thing, or the free one on the right side. `side` and `toSide` say it by hand.

## What the kit tells you before you draw

The film does not start when somebody looks at a thing that is not there, two faces change in the same moment, a surprise lasts three seconds, a feeling has no time to be seen, or a hand has no time to arrive. Every message says what to do.

## Write a scene in this order

1. **Who wants what.** She wants to stay angry. He wants to be forgiven.
2. **The turn.** One second where it changes, and the thing that changes it: the cup.
3. **`see` for both.** Play it in your head with the looks alone. If the story is there, the rest is easy.
4. **`mood`:** one feeling before the turn, a short one on it, one after. The other person answers 0.2 to 0.5 s later.
5. **One act,** two at most. Then a hold, and a look at the camera if it is a joke.
6. **Look at stills without captions,** then at six frames in a row around the contact.

## How sure this is

That the eyes start before the head and do small ways alone, that a comfortable look lasts about three seconds, that a real smile grows slower than a posed one and that the look of a giver helps the one who takes comes from studies: see [sources.md](sources.md). All delays and strengths in the code are our choice by eye.
