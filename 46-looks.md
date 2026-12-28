# Looks, living backgrounds and ready mixtures

One word finishes a whole film. Another word makes its background live. A third picks everything at once. All of it works on any [short from a spec](37-short-factory.md), whatever blocks it draws.

[![One sketch in twelve ready mixtures](examples/fishing/variants.jpg)](examples/fishing/spec.json)

## Do not choose: look

```bash
node render/make.mjs videos/my-short/spec.json --no-render
node render/styles.mjs variants videos/my-short/out/film.html
```

The second command draws your film in nine mixtures and puts them on one sheet, `out/variants/variants.jpg`, in about ten seconds. Pick one by eye and write its name:

```json
"style": { "mix": "clay-studio" }
```

`--n 15` shows all of them, `--at punchline@0.6` takes another moment, `--mixes arcade,old-tape` only these. `node render/make.mjs spec.json --mix arcade` builds one without a change to the spec.

| `mix` | For | Made of |
|---|---|---|
| `morning-paper` | a dry joke, news, facts | newsprint, print, day, paper |
| `clay-studio` | warm stories, food, children | riso, film, evening, clay |
| `toy-shop` | products, unboxing | swiss, film, day, vinyl |
| `felt-evening` | calm tales, travel, nature | atlas, film, evening, felt, fog |
| `old-tape` | nostalgia, absurd sketches | archive, vhs, evening |
| `arcade` | games, technology, beat-driven clips | terminal, neon, neon light, vinyl, bokeh |
| `night-class` | explainers, science, school jokes | blackboard, film, stage, wood |
| `deep-space` | space, big ideas | observatory, neon, night, clay, aurora |
| `poster` | a strong thesis, history | constructivist, print, day, wood, rays |
| `boardroom` | business, reports | report, a little film, day, a calm aurora |
| `plasticine` | the whole frame is modelled | riso, clay look, day, clay |
| `pool-party` | summer, music | swiss, film, evening, vinyl, water |
| `cartoon` | dialogues of drawn characters, memes | archive |
| `cut-paper` | children, kind stories, explainers with people | risograph, a little film, day; draws with card |
| `sketchbook` | diaries, quiet jokes, how it was | atlas; draws with pencil and water-colour |
| `shadow-theatre` | legends, fairy tales, a story at night | observatory, a little film; draws with shadows |
| `dollhouse` | remakes with latex and plush dolls, clay and knitwear | risograph, film, evening light, clay |
| `cyberpunk` | neon streets, chrome, rain, tough characters | terminal, neon, neon light, vinyl, rain |

A mixture is a [style pack](39-style-packs.md), a look, a [light](44-light.md), a [material](45-places.md) and a background that were chosen to go together. What your spec says itself stays: a shot with its own `"light": "stage"` keeps it. `--mix` goes over everything.

## The look of the film

```json
"style": { "pack": "riso", "look": "vhs" }
"style": { "pack": "riso", "look": { "name": "film", "amount": 0.5 } }
```

| `look` | What it does |
|---|---|
| `film` | warm lights, cool shadows, a red glow around what is bright, fine grain, the frame breathes a little |
| `vhs` | colours bleed to the side, scanlines, a band of noise wanders. The letters stay sharp |
| `print` | inks a hair off, half-tone dots, fibres of paper |
| `clay` | small detail melts into dabs, light falls from the upper left, fingerprints |
| `neon` | whatever is bright and coloured glows. For dark packs: the linter warns on a light one |

A look is a shader over the finished frame, with its statements and subtitles. It takes the place of the grain and the vignette of the pack. Use one per film. Go under `amount` 0.7 when the film has small text.

## A background that lives

```json
"style": { "pack": "observatory", "backdrop": "aurora" }
{ "id": "chorus", "backdrop": "horizon", ... }
{ "id": "proof", "backdrop": false, ... }
```

| `backdrop` | What it is | On the beat |
|---|---|---|
| `aurora` | slow liquid colour | it gets a little stronger |
| `rays` | beams of light from above | they open |
| `fog` | fog along the ground | it breathes |
| `water` | the net of light on the bottom of a pool | it gets a little brighter |
| `bokeh` | soft lights that rise | half of them swell |
| `horizon` | a floor of lines and a sun | the floor comes one row nearer |

It takes the colours of the pack and goes from the background towards the accent only as far as the text can bear, so you do not have to check the contrast. Behind a chart, a table or a map leave it out: there the page should be quiet. `horizon` needs a free lower half, so it does not suit a sketch.

## Mixing by hand

- One loud thing. A loud background asks for a quiet look, and the other way round.
- Dark packs for `neon`, `night` and the `neon` light. Paper packs for `print`, `day` and `paper`.
- One light for every block of the film: a sketch, a block world and a teardown under the same `evening` look like one place.
- `clay` as a look over a film with charts softens the numbers. Use `clay` as a material instead.

To try a thing on a page that is already built, write it into the address: `film.html?mix=arcade`, `?look=vhs`, `?pack=riso&backdrop=rays&light=night&finish=felt`.

## For a page of your own

```js
const f = Film.create({ ..., post: Look.post('film'), shots: [{ id: 'a', beats: 8, backdrop: Look.backdrop('rays'), draw }] });
```

Load [look.js](runtime/look.js) before the film. Both are functions of the frame's time, so a render gives the same pixels every time. The check draws every look and every backdrop on a light and on a dark pack and measures the text:

```bash
node runtime/test/look.check.mjs
```
