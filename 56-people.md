# People: ready models with a theme

Dolls and block figures are funny. Sometimes the joke needs a person: a girl by the tree, a wife in the morning, a man at the table. The block `play` has eleven of them, with hair, clothes, a real face and hands with fingers.

```json
"style": { "mix": "dollhouse" },
"shots": [{ "id": "a", "dur": 3, "picture": { "block": "play", "set": "yard", "light": "night",
  "who": [{ "as": "santa-girl", "do": "stand", "feel": { "joy": 0.8 }, "face": 20 }],
  "cam": { "at": [0, 2.4, 0], "dist": 14 } } }]
```

## Who

| `as` | Theme |
|---|---|
| `santa-girl` | New Year: a red hat, a plaid shirt, a short denim skirt, warm tights |
| `snow-maiden` | an ice blue dress with white fur, long fair hair |
| `office` | a dark suit, glasses |
| `barista` | a green apron over a black T-shirt |
| `party` | a dress that glitters, red lips |
| `wife` | has just woken up: dark curls, a light dress with small flowers |
| `mate` | a man at the table: a short beard, a grey T-shirt |
| `gold-helmet` | a guest in a golden helmet. `plate` 0 to 1 lifts the visor, `glow` lights the eyes |
| `cyborg-man` | a flat-top and a leather jacket. `shades: 0` takes the glasses off, `scar: 0` hides the metal on the cheek, `red` lights the eye |
| `tourist` | a denim jacket, a mustard T-shirt |
| `man-blue` | a passer-by in a blue shirt |

[Five girls, five themes](examples/people/spec.json) shows the first ones.

## What they do

- `do`: `stand`, `walk`, `strut`, `march`, `run`, `stagger`, `bounce`. A walk needs `x` or `z` to move with it: 2.4 units a second for `walk` and `strut`, 3.6 for `march`, 6 for `run`.
- The hands are places, as with dolls: `left`, `right`, `[x, y, z]` from the feet. `footL`, `footR`, `bend`, `lean`, `twist` do the rest.
- The face: a feeling by name, `"feel": { "anger": 0.7 }`, or a performance taken from a video. Both are in [57-mimic.md](57-mimic.md).
- `pin: [x, y, z]` holds the head in that place while the body follows. For somebody who lies in bed or leans to the lens.

## A model of your own theme

A person is a model and a list of colours, in [people.js](runtime/people.js). Take the nearest one and change it: `"own": { "dye": { ... } }` in the spec for one film, a new entry in the file for good.

Another body or another haircut comes from [VRoid Studio](https://vroid.com/en/studio), which is free, or from any VRM 0.x model:

```
node render/avatar.mjs model.vrm runtime/avatars/name.js
```

The command prints the licence of the model. Read it before you publish: many models on the net may not be passed on.

The three models here are by the VRoid Project (pixiv) and are CC0. You can use them for anything.

## What makes it work

- The theme is read from three things at once: the head (a hat, glasses), the colour of the clothes, the place behind.
- Everybody here is a grown-up and dressed. Keep it so.
- First the whole person, then the face. A film with close-ups only does not show the costume.
