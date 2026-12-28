# Sketch: a joke played by two characters

A sketch is a short comic scene: two characters, one place, one joke. The [short factory](37-short-factory.md) makes it from a spec, like any other short. You write who the two are and what they say. The `sketch` block of [blocks-sketch.js](runtime/blocks-sketch.js) stages it with the kit's block puppets ([character factory](30-character-factory.md), [acting](31-acting.md)): it places them, moves them, frames them and draws the speech bubbles.

[![A man argues with his new smart lock: four moments of the example](examples/sketch/preview.jpg)](examples/sketch/spec.json)

The film is silent. The lines are read, not heard, so the joke has to work on paper.

This chapter is about a talk: two of them behind a counter. If something has to happen with the whole body (they walk in, sit on a bench, slip and fall, and the camera shows it again), or there is a cat in it, read [48-scene.md](48-scene.md). The advice about jokes here holds for both.

## From a topic to a film

1. Take the topic and find one absurd rule in it. "Smart locks" gives: *the lock judges everything you say as a password*.
2. Write the punchline first. Then write the shortest road to it.
3. Write three jokes, not one. Read each as plain text to someone, or to yourself an hour later. Keep the one that needs no tone of voice.
4. Scaffold the spec, replace every `TODO`, and build:

```bash
node render/new.mjs smart-lock --genre sketch --lang en
node render/lint-spec.mjs videos/smart-lock/spec.json
node render/make.mjs videos/smart-lock/spec.json --draft
```

5. Look at one still inside every line (`node render/still.mjs out/film.html stills/ setup@0.8 turn@0.4 ...`). Ask who is speaking, and whether you smiled at the punchline.

The finished example is [examples/sketch/spec.json](examples/sketch/spec.json): 25 seconds, five shots, eight lines.

## The structure: five shots

| Shot | Its job | Lines | In the example |
|---|---|---|---|
| Setup | the situation in one look: a statement of up to 8 words, then a first line of 1 to 3 words | 1 | HE BOUGHT A SMART LOCK. "Password?" |
| Escalation | a normal answer meets an odd logic; the viewer learns the rule | 2 | "It's me. I live here." "Too short." |
| Turn | the rule again, stronger; the last line holds the word the punchline will twist | 2 | "I have lived here for nine years!" "Add one special character." |
| Punchline | the surprise, at the end of the line. A short answer accepts it | 1 or 2 | "My mum says I am one." "Welcome home." |
| Button | one more line that takes the victory back, and a look at the viewer | 1 | "Your password has expired." |

Four shots are enough when the joke is small: drop the escalation or the button. Six is the limit. A sketch runs 15 to 30 seconds.

## The picture

```json
"picture": {
  "block": "sketch",
  "cast": { "owner": "kai", "lock": "uno" },
  "set": "door",
  "lines": [
    { "who": "owner", "text": "My mum says I am one.", "punch": true, "act": "proud" },
    { "who": "lock", "text": "Welcome home.", "act": "nod", "react": "cheer", "cue": "on" }
  ]
}
```

| Parameter | Meaning |
|---|---|
| `cast` | two characters, `id: design`. The first stands on the left. A design is a [ready character](47-cast.md) like `cashier` or `janitor`, a preset, or `{ "preset": "kai", "outfit": "#335577" }` with any field of a [profile](30-character-factory.md) |
| `lines` | what they say, in order. See below |
| `set` | a small set: `plain`, `door`, `office`, `cafe`; or a whole place, from `supermarket` and `yard` to `fishing`: sixteen of them. See [45-places.md](45-places.md) |
| `finish` | what everything is made of: `blocks`, `clay`, `vinyl`, `felt`, `paper`, `wood` |
| `weather` | `rain`, `snow`, `leaves`, `dust` |
| `on` | the moving part of the set is already on when the shot starts |
| `light` | the mood of the light: `day`, `evening`, `night`, `neon`, `stage`. It closes in on the punchline by itself: [44-light.md](44-light.md) |
| `prop` | an object on the counter between them: `cup`, `plant`, `laptop`, `box`, `phone`, `coffee`, `bag`, `fish`, `thermos` |
| `frame` | `two`, `wide` (the place around the actors; it may have no lines), or the id of the actor the camera favours. Leave it out and the block chooses |

People: `nika`, `lika`, `kai`, `sora`. Robots: `beep`, `tiko`, `uno`, `pico`. Choose two silhouettes that differ at a glance. A person and a robot always do.

Every set has one part that moves: the door opens, the screen in the office turns on, the lamps in the café turn on, a bear looks out in the forest. A line moves it with `"cue": "on"` or `"cue": "off"`.

**Repeat the same `cast`, in the same order, and the same `set` in every shot.** The shots are one scene. The linter warns when they differ.

### A line

| Field | Meaning |
|---|---|
| `who`, `text` | the id from the cast, and the words of the bubble. `"..."` is a silent beat |
| `at` | when the bubble appears: seconds or an anchor such as `{ "$beat": 3 }`. Leave it out and the line waits until the one before it has been read |
| `act` | what the speaker does |
| `react` | what the listener does |
| `punch` | `true` on the punchline. One per film |
| `cue` | `on` or `off`: the moving part of the set |

### Reactions

| You want | Words |
|---|---|
| Talk | `talk`, `ask`, `insist`, `offer`, `plead` |
| Answer with the head | `nod`, `no`, `think`, `doubt`, `listen`, `lean-in` |
| Feel | `proud`, `laugh`, `cheer`, `sigh`, `sad`, `angry`, `shock`, `panic` |
| Comment on the scene | `shrug`, `facepalm`, `deadpan`, `freeze`, `viewer` |

`deadpan`, `freeze`, `facepalm` and `viewer` (a look at the audience) are held for as long as the line is up. The others play once and come to rest. Any gesture of [acting.js](runtime/acting.js) works by its own name too.

Without `act` and `react` the block reads the punctuation: a question makes the speaker ask and the listener think, an exclamation mark makes the speaker insist, a punchline is delivered deadpan to a frozen listener. That is a good first draft. Then change two or three reactions by hand. The listener is where the comedy is.

## What the block decides

- **Staging.** The first of the cast on the left, the second on the right, turned to each other, a counter in front of them. The puppets have no legs, and the counter hides it.
- **Time.** A line stays half a second plus a third of a second per word, and at least 1.5 seconds. The last line stays to the cut.
- **The still beat.** Before the punchline the bubble goes away and nobody moves for 0.8 seconds. The camera comes closer in that silence.
- **The frame.** Both actors, or the only one who speaks in the shot, or the one who says the punchline. When the other answers, the camera goes back to both.
- **The bubble.** Over the speaker, with its tail on the head, inside the safe zone, never on a face. The text takes the largest size that fits, and breaks after a sentence where it can. The punchline is larger and has inverted colours.
- **The colours.** The set, the light and the bubbles come from the theme, so a sketch works in every [style pack](39-style-packs.md). The characters keep their own colours.

The scene fills the whole frame. Turn the HUD off (`"hud": { "kind": "none" }`): a rail takes the room of the bubbles.

## How long a line may be

| | Words | Up for at least |
|---|---|---|
| The first line, an answer | 1 to 3 | 1.5 s |
| A normal line | 4 to 7 | 1.8 to 2.8 s |
| The longest line | 10 | 3.8 s |
| The punchline and the last line | at most 7 | 2.8 s |

A shot is as long as its lines. Add their times, 0.35 seconds before the first one, 0.15 between two, and 0.8 before a punchline. The linter does this sum and says how many seconds are missing. Give the shot with the punchline an extra second: that is when people laugh.

## What the linter checks

Errors: no `sketch` block, only one speaker, no punchline, a line over 10 words, a line that leaves before it can be read, a name that does not exist. Warnings: two punchlines, a punchline in the first half, a punchline or a last line over 7 words, a punchline with no still beat, a cast or a set that changes, more than 2.5 words per second in the whole film.

## Mistakes

- **A joke that lives in the voice.** Sarcasm, an accent, a pun on how a word sounds: a muted viewer gets none of it. A word with two written meanings works.
- **The surprise in the middle of the line.** "I am one, my mum says" is the same sentence and not a joke. The twist is the last thing read.
- **Explaining.** A line after the punchline that says why it was funny. Cut to the button, or end.
- **Everybody reacts to everything.** One big gesture per shot. A frozen face next to it is funnier than a second gesture.
- **Both characters are funny.** One is reasonable, one is not. The viewer stands with the reasonable one.
- **The punchline in the statement or on the cover.** The statement gives the situation. The cover is the setup.
- **Known characters.** Do not borrow a character, a show or a real person. The designs here are original; change their colours and give them a job.
