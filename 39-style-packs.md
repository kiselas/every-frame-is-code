# Style packs: a look as data

A style pack is one JSON file in [styles/](styles/) with the colours, the fonts and the texture of a film. Any spec of the [short factory](37-short-factory.md) can wear any pack, and the shots do not change. Use a pack instead of inventing a palette for every film: its colours were checked for contrast and its fonts for the letters they have.

## Choose a pack

[![One film in ten style packs](examples/styles/preview.jpg)](https://kiselas.github.io/every-frame-is-code/styles/)

The [gallery](https://kiselas.github.io/every-frame-is-code/styles/) plays one short in every pack: choose a look there and copy its line. `node render/styles.mjs` lists the packs with what each is for.

| Pack | Look | Use it for |
|---|---|---|
| `archive` | cream paper and a red stamp, a cyanotype sheet | history, biographies, science, documents |
| `riso` | two inks on warm stock, a halftone screen, pink | culture, education, friendly data stories |
| `blackboard` | chalk handwriting, a ruled notebook page | lessons, maths, how-it-works |
| `newsprint` | a serif headline, a halftone page, one red | news, myth versus fact, timelines, quotes |
| `terminal` | green phosphor with scanlines, amber | software, security, logs and numbers |
| `swiss` | white, black, one red, no texture | brands, design, statements, a single number |
| `constructivist` | aged paper, black and red, a condensed shout | manifestos, countdowns, versus, sport |
| `atlas` | parchment and sepia, a sea-blue plate | geography, travel, nature |
| `observatory` | a starfield with a warm yellow, a dawn sheet | space, physics, big numbers |
| `report` | a clean ruled sheet, navy and one orange | business updates, metrics, product news |

Pick by the subject and the audience, then read the pack's `avoid` line. Do not take `observatory` because nothing else came to mind: dark blue is the look a model draws when nobody chose.

## Use a pack

In the spec:

```json
"style": { "pack": "riso" }
```

For one build, without editing the spec:

```bash
node render/make.mjs spec.json --style riso
```

A finished page takes a pack from its address, so you can compare looks without building again:

```
out/film.html?pack=riso
```

To see one film in every pack, build it once and run the matrix. It writes stills of three shots per pack, a gallery page and one image:

```bash
node render/make.mjs spec.json --no-render
node render/styles.mjs matrix out/film.html                       # every pack, first, middle and last shot
node render/styles.mjs matrix out/film.html --styles riso,swiss,report --at hook,numbers@0.9
```

Look at `out/styles/matrix.jpg` before you choose. Show it to the person who asked for the film when the choice is theirs.

## What a pack changes

A pack has two themes, `main` and `alt`. The first theme a spec lists in `style.themes` becomes `main`, the second `alt`, the third `main` again. The shots keep their `theme` names, so a spec written for `paper` and `blueprint` works in every pack. Use the second theme for the shots that turn the story: the technical part, the past, the other side.

A pack also sets the two fonts and, through `fonts.scale`, the size of the statements: a wide face needs a smaller size than the condensed default. Run `node render/textcheck.mjs "out/film.html?pack=riso"` after you change the pack of a finished film. A long word can stop fitting.

A pack does not change the music or the voice. Its `sound` lines say what suits the look; put them into `music` and `voice` of the spec yourself.

## Write a pack

Copy the nearest pack to `styles/<id>.json`, or to a `styles/` folder next to your spec for a look of your own. A pack next to the spec with the id of one of ours replaces it for that film.

```json
{
  "id": "riso",
  "title": "Risograph print",
  "use": "Culture, education, zines, friendly data stories: two inks on warm stock, a halftone screen, a pink that carries the point.",
  "avoid": "Finance, medicine, anything that must look exact: it reads as handmade.",
  "scripts": ["latin", "cyrillic"],
  "fonts": { "display": "Rubik", "mono": "Martian Mono", "scale": 0.8 },
  "themes": {
    "main": { "bg": "#f1e9d6", "ink": "#20307a", "muted": "#6a7197", "accent": "#d81e5b", "card": "#faf5e8", "ok": "#0b7f63", "hud": "#20307a", "texture": "dots", "grain": 0.1, "vignette": 0.12 },
    "alt": { "bg": "#20307a", "ink": "#f6efdc", "muted": "#a9b2de", "accent": "#ffd23f", "card": "#20307a", "ok": "#7fe0b8", "hud": "#f6efdc", "texture": "dots", "grain": 0.1, "vignette": 0.2 }
  },
  "sound": { "music": "lo-fi house, dusty drums, warm Rhodes chords, tape wobble", "voice": "warm" }
}
```

| Token | What is drawn in it |
|---|---|
| `bg` | the field |
| `ink` | statements, lines, labels |
| `muted` | captions, axes, what recedes |
| `accent` | the one word or mark that carries the point. One accent per pack |
| `card` | the sheet under a document or a subtitle |
| `ok` | the positive mark: a tick, the right answer |
| `hud` | the counter and the rail at the top |
| `texture` | `paper`, `grid`, `stars`, `dots` (halftone), `ruled` (a lined sheet), `scan` (scanlines) or `none` |
| `grain`, `vignette` | 0 to 0.15 and 0 to 0.6. A clean look wants almost none |

Rules the check enforces:

- `ink` on `bg` and on `card` has a contrast of at least 7, `hud` on `bg` 4.5, `muted` on `bg` 3.5, `accent` and `ok` on `bg` 3.
- Both fonts are Google Fonts families. The display family has the weights 500 and 700, the mono family 500 and 600.
- `scripts` lists the scripts both families have. A Russian film with a pack that lacks `cyrillic` fails the spec lint.

```bash
node render/styles.mjs lint riso --fonts     # the colours, and Google Fonts for the weights and the scripts
```

Then look at it. Build any finished short in your pack with the matrix and check a still at full size.

A pack for the kit also goes into the gallery. Build the gallery's film and run the gallery command: it draws a still of every pack into `examples/styles/stills/`, and writes the page and the share image. Commit what it changed with the pack.

```bash
node render/make.mjs examples/styles/spec.json --no-render
node render/styles.mjs gallery examples/styles/out/film.html
```

Open `examples/styles/index.html` through a local server or in Chrome and look at your pack in motion. The test `runtime/test/styles.test.mjs` fails when the page and the packs disagree.

## A pack from brand colours

A company already has its colours and its fonts. Do not copy them into a pack by hand: text in a brand colour is often too faint to read. Write the brand down and let the tool build the pack.

`brand.json`, next to the spec:

```json
{
  "id": "northwind",
  "name": "Northwind Bank",
  "colors": { "primary": "#0a1f44", "secondary": "#ff7a00", "light": "#f5f3ee" },
  "fonts": { "display": "Manrope", "mono": "Roboto Mono" }
}
```

```bash
node render/styles.mjs brand brand.json
```

It writes `styles/northwind.json` next to `brand.json`, and every spec of that folder can name it: `"style": { "pack": "northwind" }`. Only `colors.primary` is required.

| Field | Meaning |
|---|---|
| `colors.primary` | the brand colour |
| `colors.secondary` | a second brand colour, used as the accent where the first cannot be |
| `colors.light`, `colors.dark` | the paper and the text. By default a near-white and a near-black with the hue of the primary colour. Their contrast must be 7 or more |
| `colors.ok` | the colour of a tick or a right answer. A green by default |
| `fonts.display`, `fonts.mono` | Google Fonts families. `Inter` and `Roboto Mono` by default |
| `fonts.url` | a stylesheet with the brand's own fonts (`@font-face` rules), when they are not on Google Fonts. The path is relative to the film page in `out/` |
| `fonts.scale` | the size of the statements, 0.8 by default. Lower it for a wide face, raise it for a condensed one |
| `texture` | `none` by default |
| `scripts` | the scripts the fonts have. Asked of Google Fonts when you leave it out |

What the tool decides, and prints as notes:

- **The main theme** is the light sheet with dark text. The accent is the primary colour when a word in it has a contrast of 3 on the sheet. When it has not, the accent is the secondary colour or the nearest darker shade.
- **A dark primary colour** (navy, bottle green) is the text colour itself.
- **The second theme** shows the primary colour as the whole field when text on it has a contrast of 7. A mid-tone colour cannot be a field, so the second theme is the dark sheet with the brand colour as the accent.
- **A shade stands in only for text.** The note names the shade and the reason, so that the brand's owner can check it.

Look at the result before the film is made: `node render/styles.mjs matrix out/film.html --styles northwind`. Edit `styles/northwind.json` by hand when a decision is wrong for the brand, then check it: `node render/styles.mjs lint styles/northwind.json`.

## Mistakes

- **Two accents.** A second bright colour halves the first. Put the second role into `ok`, and keep it quiet.
- **An `alt` that looks like `main`.** A change of theme has to read as a change. Give `alt` another field or another ink.
- **A display face with one weight.** Many poster fonts on Google Fonts have only 400. The page then fails to load its fonts; the check with `--fonts` says so first.
- **A dark blue field with a cyan accent.** That is the default, not a style.
