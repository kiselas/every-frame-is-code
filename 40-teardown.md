# Teardown: what is inside a thing

A teardown short takes an everyday object apart on screen. The viewer sees it whole, it opens along its axis, each part is named in turn, and it closes again. The [short factory](37-short-factory.md) has a block and a genre for it: you list the parts in the spec, and `node render/make.mjs spec.json` draws the film. No drawing code is needed.

![Three moments of the example: the closed flashlight, the LED, the body](examples/teardown/preview.jpg)

Look at [examples/teardown/spec.json](examples/teardown/spec.json) first: a flashlight, 26 seconds, silent, eight parts.

```bash
node render/make.mjs examples/teardown/spec.json --draft
node render/new.mjs inside-a-lighter --genre teardown --lang en     # your own, with a voice
```

For a hand-made scene with its own camera and materials, use [24-anatomy.md](24-anatomy.md) instead.

## Choose the object

Take an object that passes all four tests:

1. **People know its outline.** The closed object is the hook. If it needs a caption to be recognised, choose another one.
2. **Its parts sit on one line.** A flashlight, a pen, a lipstick, a jar with a pump, a wheel hub, a syringe, a thermos. A phone also works as a stack of plates. A bicycle does not.
3. **The inside is a surprise.** At least one part should be new to the viewer.
4. **You can say what each part does.** If you do not know, find out before you draw. Put the source into `facts`.

The axis is vertical on the screen. Stand the object the way it comes apart, with the most interesting end up. A long thin thing gets small when it opens, so draw it shorter and wider than it is. This is a diagram: keep the order and the shapes true, and do not state the sizes.

## List the parts

List the parts from the top to the bottom, in the order they lie when the object is open. Name 4 to 9 of them; 6 to 8 fit a short best. A part without a `name` is drawn and never called out.

```json
{ "id": "cell", "shape": "cell", "d": 27, "h": 37, "inside": "body", "name": "BATTERY", "job": "stores the energy" }
```

| Field | Meaning |
|---|---|
| `id` | a short unique name, used by `calls` and `inside` |
| `shape` | one of the shapes below |
| `d`, `h` | width, and height along the axis. Any unit, the same for all parts |
| `name` | the label, one or two words |
| `job` | what the part does, 2 to 6 words. Shown while the part is being named |
| `inside` | the `id` of the hollow part it starts in. Listed above its host it leaves through the top, listed below it leaves through the bottom |
| `tone` | `card` (light), `muted`, `ink` (dark) or `glass`. Every shape has a default |
| `grip` | `true` or a number of ribs along the wall |
| `button` | `true`: a switch on the wall of a tube, a ring or a cone |
| `mat` | with a `light`: what the part is made of, see below |

| Shape | Draws | Its own fields |
|---|---|---|
| `disc` | a solid round slab: a coin cell, a lid, a wheel | |
| `ring` | a short band with a hole: a washer, a bezel, a gasket | `bore`: the hole as a share of `d` (0.7) |
| `tube` | a hollow body that other parts start in | `bore` (0.82) |
| `cap` | a cylinder with a rounded top: a knob, a button, a bulb | `round`: 0 to 1, a dome at 1 (0.4). `flip`: a cup, open at the top |
| `cone` | a hollow cone: a reflector, a funnel, a flared head | `d2`: the width at the bottom. `bore` (0.86) |
| `lens` | a glass disc with a bulging face | |
| `plate` | a thin rectangular slab: a circuit board, a cover | `d2`: the depth |
| `box` | a rectangular block: a motor, a charger | `d2`: the depth |
| `spring` | a wire coil | `coils` (5) |
| `screw` | a head and a threaded shaft, point down | |
| `cell` | a round battery | |

Can a part really start inside its host? The linter checks it: the hole must be wide enough, and the guests of one host together must not be higher than the host. It names the part that does not fit.

## Lay out the film

Three shots are enough:

| Shot | Picture | Time |
|---|---|---|
| `hook` | the closed object, `"open": false`, and the question | 3 s |
| `apart` | it opens and every part is named | 2 s to open, then about 1.75 s a part |
| `whole` | it closes, and the last statement answers the first | 4 to 5 s |

Copy `parts` unchanged into all three. Cut between them with `"in": "cut"`. The object keeps its place and its turn across a cut, so the three shots look like one.

| Parameter of the block | Meaning |
|---|---|
| `parts` | the object |
| `open` | when it starts to come apart. `false`: it stays closed. A negative number: it is already open at the first frame |
| `calls` | `[{ "part": "led", "at": ... }]`: when each part is named. Without it, every named part from the top down, 1.8 s apart. `[]`: no labels |
| `close` | when it closes again. The labels leave first |
| `dur` | how long the opening takes, and the closing (1.8 s) |
| `area` | use `[80, 540, 880, 950]` in a silent film and `[80, 540, 880, 800]` above subtitles, with a statement of two lines and no HUD |

**Put the calls on anchors.** In a voiced film the call sits on the spoken name: `{ "part": "led", "at": { "$word": "LED" } }`. In a silent film it sits on a beat: `{ "$beat": 6 }`. Leave at least 1.2 s between two calls.

**Name the parts in an order that explains.** The light starts in the LED, the reflector turns it into a beam, the lens lets it out: that is the order of the calls, not the order on the axis.

**Keep the last labels on the cut.** If the closing is its own shot, give it `"open": -1, "close": 0` and the same calls with negative times. The first frame then looks like the last one of the shot before.

**Write statements for groups, not for parts.** The labels already say what each part is. A statement says what several of them do together: THE TOP HALF SHAPES LIGHT. The word budget of the linter does not count the labels, so keep the jobs short.

## A drawing or a real thing

Without `light` the object is drawn with lines, which suits a blueprint or a chalkboard. With `"light": "day"` (or `evening`, `night`, `neon`, `stage`, see [44-light.md](44-light.md)) the same parts are solid: metal mirrors a studio, plastic has soft highlights, the object throws a shadow on the page. The places, the sizes and the labels are the same in both, so a film can cut from the drawing to the thing.

**The drawing becomes the thing.** Add `"real": { "$beat": 3 }`: until that moment the object is a drawing, then a line of light goes up it and the parts under the line are solid. It takes 1.3 seconds. Use it once, at the first look at the object; the next shots only need `light`. The example does it in its first shot.

```json
"picture": { "block": "teardown", "light": "day", "parts": [ { "id": "led", "shape": "cap", "mat": "glow", ... } ] }
```

A part gets a material from its shape and its `tone`: `card` is plastic, `muted` is metal, `ink` is rubber, a spring and a screw are steel. Set `mat` when that is wrong: `matte`, `plastic`, `rubber`, `metal`, `steel`, `brass`, `copper`, `glass`, `glow`. A `glow` part shines when it is named.

Write the same `light` in every shot of one object, or change it at a cut that means something.

## What the block decides

Leave these alone. They were tuned together, and they hold in every [style pack](39-style-packs.md):

- the size of the object, the gaps and the camera that pulls back while it opens;
- the order of the movement: the outer parts leave first, and no part passes through another;
- the side, the place and the size of every label, and the leader that ends on the part;
- the emphasis: the part being named grows and wears the accent, the others fade back and make room;
- the colours. Give a part a `tone`, never a colour, and never the accent.

## Check it

```bash
node render/lint-spec.mjs spec.json
node render/make.mjs spec.json --no-render
node render/still.mjs out/film.html out/stills hook apart@0.2 apart@0.6 apart@0.95 whole
```

Look at the stills. Is the closed object recognisable without the statement? Is every part what its label says? Cover the labels: can you still tell a spring from a screw?

The linter checks the card of the genre: a teardown block, an object that opens, the same parts in every shot, 4 to 9 names, every named part called out, calls that wait until the object is open.

## Mistakes

- **An object nobody recognises.** Two or three parts carry the outline. Give them their real proportions and let the rest be simple.
- **Everything has a name.** Twelve labels are a manual. Leave the name off the parts that do not matter to the story.
- **The label repeated in the statement.** "THIS IS THE SPRING" above a label SPRING says nothing.
- **A job that is a sentence.** The viewer has under two seconds. "stores the energy" works, a sentence with a comma does not.
- **Numbers from memory.** A weight, a voltage or a year needs a fact with a source. The names and the jobs are enough for a good film.
- **Different parts in the last shot.** The object changes at the cut. Copy the list.
