# Block worlds

A voxel short shows its subject as a small world built of cubes: a town, a machine, a castle, a farm. Things are built in front of the viewer, the camera turns, water runs, a part is named. The look is hard to get from a prompt: cubes without light read as a pattern, and faces drawn in the wrong order fall apart. The `voxel` block of the [short factory](37-short-factory.md) decides the light, the order and the camera. You describe the world as data and say what happens on which word or beat.

![Three moments of the example](examples/voxel/preview.jpg)

The example is [examples/voxel/spec.json](examples/voxel/spec.json): 23 silent seconds about a water tower.

```bash
node render/make.mjs examples/voxel/spec.json --draft
```

The look is the kit's own. Keep it so: do not name a game in a film, and do not copy its characters, items, textures or sounds.

## From a topic to a short

1. **Choose a subject that is a place or a thing with parts.** A water tower, a lock on a canal, a wind farm, a city wall. An abstract idea needs an object that stands for it, or another block.
2. **Write the steps as changes in the world.** "Raise the tank", "fill it", "let it run". A step that changes no cube is not a step for this look.
3. **Start from the template**: `node render/new.mjs <id> --genre process --look voxel` writes `videos/<id>/spec.json` from `render/templates/genres/process-voxel.json`. The genre is `process`: a thing is made step by step, with the step in the HUD. Any other genre can use the block too.
4. **Build one world for the whole film** and put it under `worlds`. Give an `id` to every part that a shot builds, hides, paints or names.
5. **Write the shots.** Each has one move that matters, and it lands on the payoff word.
6. Build the page, look at stills of every shot, and move the parts that hide each other. Only then render.

```bash
node render/lint-spec.mjs videos/<id>/spec.json
node render/make.mjs videos/<id>/spec.json --no-render
node render/still.mjs videos/<id>/out/film.html videos/<id>/out/stills hook step-1@0.4 step-1@0.9
```

A short world:

```json
"worlds": {
  "farm": {
    "parts": [
      { "id": "ground", "make": "island", "size": [20, 18] },
      { "id": "barn", "make": "house", "at": [9, 0, 4], "size": [7, 4, 5], "of": "brick", "roof": "slate" },
      { "id": "trees", "make": "tree", "at": [[3, 0, 4], [17, 0, 14]] },
      { "id": "field", "make": "box", "at": [3, -1, 10], "size": [8, 1, 5], "of": "earth" }
    ]
  }
}
```

And a shot in it:

```json
"picture": { "block": "voxel", "world": "farm", "yaw": 36, "moves": [
  { "do": "build", "part": "barn", "at": { "$beat": 1 }, "dur": 1.5 },
  { "do": "name", "part": "barn", "label": "BARN", "at": { "$beat": 5 } }
] }
```

`world` also takes the object itself, for a film with one such picture.

## The world

A position is `[x, y, z]` in whole cubes. `y` goes up, and `y = 0` is the first cube above the ground. With the usual camera (`yaw` from 25 to 60) `x` grows to the lower right, `z` to the lower left, and the corner nearest to the viewer has the largest `x` and `z`. Put tall things at small `x` and `z`, low things in front.

Every part has `make`, `at` (default `[0, 0, 0]`) and mostly `of`, its material. `at` is the corner with the smallest coordinates. A list of positions makes copies: `"at": [[3, 0, 4], [17, 0, 14]]`. A later part replaces the cubes of an earlier one, so a pond is a box of water at `y = -1`. `"of": "air"` cuts a hole. A list of materials mixes them: `"of": ["stone", "rock"]`. Two parts with the same `id` are one part.

| `make` | Parameters | Draws |
|---|---|---|
| `island` | `size: [w, d]`, `of: "grass"`, `under: "earth"`, `depth: 4`, `square`, `seed` | the ground: its top layer is at `y = -1`, the corners are round, the underside is ragged |
| `box` | `size: [w, h, d]` | a full box |
| `shell` | `size`, `floor: true`, `lid: false` | walls: a basin, a tank, a yard |
| `pyramid` | `size` | layers that get smaller by one cube on every side: a roof, a mound |
| `column` | `r`, `h`, `hollow` | a round column; `at` is the middle of its foot |
| `tree` | `h: 6`, `r: 2`, `shape: "round"` or `"pine"`, `trunk: "wood"`, `seed` | a tree; `at` is the foot of the trunk |
| `hill` | `size`, `of`, `under`, `seed` | a mound from smooth noise, highest in the middle |
| `house` | `size: [w, h, d]` (`h` is the height of the walls), `of: "plaster"`, `roof: "roof"`, `windows: "glass"`, `door: "wood"`, `ridge: "x"` or `"z"` | walls, windows, a gable roof, a door towards `z` |
| `layers` | `layers`, `legend` | your own drawing, see below |

`layers` is for what no generator makes. Each layer is a list of rows, from the bottom layer up. A row is a string along `x`, the rows go along `z`. A dot or a space is empty.

```json
{ "id": "boat", "make": "layers", "at": [4, 0, 9], "legend": { "w": "plank", "s": "paper", "m": "wood" }, "layers": [
  [".www.", "wwwww", ".www."],
  [".....", "..m..", "....."],
  [".....", ".sms.", "....."]
] }
```

A world of 18 to 24 cubes a side is right for a phone: a cube is then about 35 pixels wide. At 40 a side the windows are gone. The limit is 40 000 cubes and 120 a side.

### Materials

`grass` `moss` `earth` `sand` `stone` `rock` `wood` `plank` `leaves` `pine` `blossom` `brick` `roof` `slate` `plaster` `snow` `cloud` `metal` `dark` `road` `water` `glass` `light`

Three more take the colour of the theme and change with the style pack: `accent`, `ink`, `paper`. Use `accent` for the one thing the film is about.

Change a colour or add a material in the world:

```json
"materials": { "roof": "#3f7f8c", "copper": { "color": "#b8744a", "kind": "panel" } }
```

`kind` is the pattern on the face: `plain`, `soft`, `grass`, `stone`, `planks`, `leaves`, `brick`, `tiles`, `panel`, `water`, `glass`, `glow`.

## The picture

| Parameter | Default | Meaning |
|---|---|---|
| `world` | required | the name of a world in `worlds`, or the object |
| `moves` | `[]` | what happens and when |
| `hide` | `[]` | the parts that are not there in this shot |
| `yaw` | 40 | the direction of the camera, in degrees. 45 looks at the corner |
| `pitch` | 30 | how far it looks down. 20 is a street, 50 is a map |
| `zoom`, `on` | 1, the whole world | how close, and at which part |
| `drift` | 1.6 | a slow turn in degrees a second, so that a held shot stays alive. 0 stops it |

## The moves

Every move has `do` and `at`, and most have `dur`. `at` is seconds from the start of the shot or an anchor: `{ "$word": "tower" }`, `{ "$beat": 4 }`. `part` is one id or a list.

| `do` | Parameters | What happens |
|---|---|---|
| `build` | `part`, `dur: 1.5`, `how`, `order` | the part arrives cube by cube. Before `at` it is absent |
| `clear` | `part`, `dur`, `how`, `order` | the same backwards |
| `paint` | `part`, `of`, `dur`, `order: "flow"` | the cubes change their material one after another: water runs through a glass pipe, windows light up |
| `look` | `yaw`, `pitch`, `zoom`, `on`, `dur: 1.4` | the camera turns or comes closer. `"on": "all"` goes back to the whole world |
| `name` | `part`, `label`, `out`, `dim: true` | an outline, a plate, and a line that ends on the part. The rest steps back until `out` |
| `light` | `to`, `dur: 1.5` | the light changes: `day`, `evening`, `night`, `neon`, `stage` |
| `ride` | `part`, `by: [x, y, z]` or `path: [[x, y, z], ...]`, `dur: 3`, `loop`, `swing`, `ease: "lin"` | the part moves: a cloud, a cart, a lift. `path` lists offsets from where it stands |

`how` is the way a cube comes: `drop` falls from above (the default), `pop` grows on its place, `rise` lifts a whole layer (water in a tank, glass walls).

`order` is `layers` (from the ground up), `down`, `sweep` (across the picture), `outward` (from the middle), `random`, or `flow` (along the part from its first cube). For `flow`, start the part where the water comes from.

A negative `at` means that it happened before the shot: `{ "do": "paint", "part": "pipe", "of": "water", "at": -2, "dur": 1 }` starts with a full pipe. Repeat such moves in the later shots, because a shot does not remember the one before it.

## Light and lamps

`"light": "night"` in the picture sets the mood of the world: `day` (the default), `evening`, `night`, `neon` or `stage`. The names are those of [44-light.md](44-light.md). The page around the world darkens with it, as far as the text can bear.

In every mood but `day` the cubes of `light`, and of any material with the kind `glow`, are lamps. They light the ground and the walls around them, and a wall stops their light. So a town at night needs only `"windows": "light"` in its houses.

- **Turn a lamp on:** `{ "do": "paint", "part": "lamp", "of": "light", "at": { "$beat": 3 } }`. Paint it `dark` to turn it off.
- **Let the evening come:** `{ "do": "light", "to": "evening", "at": 1, "dur": 2 }`.

A lamp on a part that rides shines around itself and lights nothing. Take the dark theme of the pack for a night: on light paper it is a grey evening.

## What the block decides for you

- **The light.** The sun stands on the right. The top, the right and the left side of a cube have three different tones, the inner corners are darker, and every part throws a shadow. The shadow of a tower appears when the cubes that throw it arrive.
- **The edges.** Outer edges catch light, the joints between cubes stay faint.
- **The size.** The whole world fits the picture at every angle the shot uses. Without an `area` the picture takes the full width of the frame. A closer view fades under the statement and goes on to the bottom of the frame.
- **The names.** A plate stands in the sky above its part, or beside it when there is no room, and stays inside the area.
- **The sky.** It is the field of the theme. In `day` the world keeps its colours in a dark theme too, which reads as a lit model at night.

A pack made for this look is next to the example: [toybox](examples/voxel/styles/toybox.json). Copy the `styles/` folder next to your spec and write `"style": { "pack": "toybox" }`. Its second theme is a night. Any other pack works; see [39-style-packs.md](39-style-packs.md).

## Speed

The light is computed once for a world, 0.1 to 0.4 s on the first frame. After that a frame only places the finished faces: about 15 ms for the 2 100 cubes of the example at 1080x1920, about 35 ms for 8 000 cubes. `node runtime/test/voxel.check.mjs` prints the numbers for your machine. Shots that name the same world share its cubes. A shot in another theme, or with other parts that ride, computes its light again, and so does another mood.

## Mistakes

- **Everything at once.** A tower, a pump, a cloud and the camera all moving is a screensaver. One move carries the statement; the cloud and the drift may go on behind it.
- **The subject behind a house.** The camera sees the sides towards `x` and `z`. Look at a still and move the house, not the camera.
- **A world too large.** The viewer holds a phone. Fewer, bigger cubes read better than a detailed city.
- **The first frame is empty.** If the whole world is built from nothing, the hook has no picture. Keep the ground and the subject, and build what stands around them.
- **A name for what is obvious.** A label on a house says "house". Name the part the statement is about.
- **A part that is there too early.** A part built in shot three has to be in `hide` in shots one and two.
- **`drop` for glass and water.** Falling panes are noise. Use `rise`.
- **A ride through a wall.** Cubes are not stopped by other cubes. Leave a free lane for the cart.
