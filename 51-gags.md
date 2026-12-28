# Ready jokes

A gag is a joke in one line of the script. It becomes ordinary acts, so your own lines go before, after and over it.

![Nine ready jokes, and a tree that waits for a cat](examples/cat-vase/gags.jpg)

```json
"acts": [
  { "who": "ann", "say": "Not on the table." },
  { "gag": "knock-off", "who": "tom", "to": "ann" },
  { "who": "ann", "say": "That was number eight." }
]
```

| `gag` | What happens | `who` | `to` |
|---|---|---|---|
| `knock-off` | pushes a vase to the edge, looks at the owner, pushes again. It falls. Washes a paw | animal | person |
| `steal` | creeps up, tears the food out of the hand, runs off | anybody | person |
| `fetch` | throws a stick, the dog brings it back and does not give it back | person | dog |
| `pie-face` | a cream pie in the face, and a pause | person | anybody |
| `cake-slip` | carries a cake with great care, slips, the cake comes down on the face | person | |
| `hot-potato` | they throw a vase to each other until somebody drops it | person | person |
| `if-it-fits` | an expensive present; the cat takes the box | animal | person, not required |
| `guilty` | something is broken; the dog knows nothing about it | animal | person |
| `only-pet` | wants to be stroked, enjoys it, then it is enough: a paw | animal | person |

`what` changes the thing: `knock-off` with a `phone` is another joke. `times` makes `knock-off`, `fetch` and `hot-potato` longer. `after`, `at` and `with` move the start.

## Two stagings that are half a joke

- `tree`: a New Year tree. `{ "who": "tom", "do": "leap", "to": "tree", "cue": "on" }` and it falls.
- `line`: a line on the floor with a sign on each side, `"sign": "2026|2027"`. Also `BEFORE|AFTER` coffee, `DIET|FRIDGE`.

## From a gag to a film

A gag is ten seconds in the middle. A film needs three things more:

1. **A question first.** "How long will this vase live?" gives the viewer something to wait for.
2. **A line that answers calmly.** "That was number eight."
3. **A turn at the end.** The courier who brings vase number nine says "See you tomorrow".

[![The cat pushes the vase, the replay, the courier brings another one](examples/cat-vase/preview.jpg)](examples/cat-vase/spec.json)

The whole film: [cat-vase](examples/cat-vase/spec.json). A second one, on the turn of the year: [same-me](examples/same-me/spec.json).

[![A cat crosses the line between two years](examples/same-me/preview.jpg)](examples/same-me/spec.json)

A gag of your own is one entry in `GAGS` of [gags.js](runtime/gags.js): a function that returns acts.
