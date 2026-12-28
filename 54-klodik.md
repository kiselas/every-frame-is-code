# Klodik

A small square terracotta creature: two tall eyes, four short legs, two stubs for arms. He is everybody. Put something on him, and he is Father Frost, a boss or a cyborg.

![Fourteen looks of Klodik](examples/klodik-eve/looks.jpg)

```json
"cast": { "k": "klodik-frost" }
```

He is a [ready character](47-cast.md) like the others. He works in [sketches](43-sketch.md), in [scenes](48-scene.md), with [things](50-things.md) and in [`play`](55-dolls.md), in every place and every material.

## Ready looks

| Name | What he wears |
|---|---|
| `klodik` | nothing |
| `klodik-frost` | a red hat, a beard, a scarf |
| `klodik-moustache` | a moustache to be proud of |
| `klodik-boss` | glasses, a tie |
| `klodik-cyber` | a visor that glows |
| `klodik-hero` | a golden helmet with a plate that goes up |
| `klodik-chef` | a chef hat, a moustache |
| `klodik-builder` | a hard hat |
| `klodik-granny` | a flowered headscarf |
| `klodik-student` | the hat of a graduate, glasses |
| `klodik-cool` | dark glasses |
| `klodik-king` | a crown, a moustache |
| `klodik-party` | a paper cone, a bow tie |
| `klodik-priest` | a tall white hat, a stole |

## Your own

```json
{ "preset": "klodik", "wear": ["santa", "moustache"], "coat": "#7a8cff" }
```

`wear`: `santa` `beard` `moustache` `glasses` `shades` `tie` `bow` `scarf` `cap` `chef` `helmet` `crown` `headphones` `beanie` `visor` `armour` `priest` `grad` `cowboy` `party` `headscarf` `sprout`. Any of them go together, but one thing on the head is enough. In `play` write `"as": "klodik", "wear": [...]`.

`armour` has two controls of its own: `plate` from 0 to 1 lifts the face plate, `glow` lights the eyes.

His face takes every feeling, mask and beat of [57-mimic.md](57-mimic.md) in the block `play`: `"mood": [[0, "calm"], [1, "slow-burn"]]`. See them all with `node render/faces.mjs klodik`.

He is wide. Beside a person or a cat give the camera more distance than you would for a human, and turn him by 30 to 50 degrees: from the side his face is not seen.

[![Were you good this year?](examples/klodik-eve/preview.jpg)](examples/klodik-eve/spec.json)
