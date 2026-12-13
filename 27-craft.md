# Craft materials, indexed lighting and ASCII

Open [Summit line](examples/craft/film.html) and switch treatments at the middle arch. The train moves at 240 drawing units per second. Its wheels turn by distance divided by radius. Changing the surface keeps the clock, wheel contacts and connecting rod in place. The [shot plan](examples/craft/SCRIPT.md) describes the action.

## Build a relief

Load `runtime/craft.js` as a classic script. Create one material per treatment. Paint a reusable layer at setup, then move the layer as a rigid part. Pass closed Path2D shapes in the coordinates of the part.

```js
const kit = Craft.create('felt', 43);
const plate = new Path2D();
plate.roundRect(10, 10, 180, 90, 14);
kit.relief(layerContext, plate, '#cb542a', 1);
// Inside a Web Audio score
kit.tap(ac, at(1.25), bus.out, .05);
```

| Material | Edge and face |
| --- | --- |
| paper | Shallow lip with sparse flecks |
| felt | Short fibres and a dashed seam |
| wood | Deep side wall, grain and a knot |
| gingerbread | Warm crumb and a raised icing line |
| clay | Soft highlights and shaded bevels |

The optional fourth argument scales the edge and rim. Allow padding around the path for the shadow. Each profile also sets pitch and decay for a contact sound. Use [Paper](23-papercraft.md) for a physical fold. These are front-facing reliefs. For a changing camera or a rounded solid, build the geometry with [Diorama](25-diorama.md).

## Light a pixel scene

Load `runtime/pixel.js` and `runtime/pixel-light.js`. An input pixel identifies its material. Each material owns a row of palette indexes from dark to light. Keep the input separate so every seek starts with unlit surfaces.

```js
const field = PixelLight.create(160, 90, [[0, 1, 2, 3], [0, 4, 9, 10]]);
const ids = Pixel.screen({w:160,h:90,palette:'pico8'});
const out = Pixel.screen({w:160,h:90,palette:'pico8'});
ids.cls(0).rect(10, 40, 140, 50, 1);
function draw(ctx, t) {
  field.reset(.18);
  const x = 80 + Math.round(50 * Math.cos(Math.PI * t));
  field.lamp(x, 35, 40, 20, .95);
  field.lamp(x, 55, 22, 14, .55, (i,j) => j >= 40 ? 1 : 0);
  out.px.set(field.shade(ids.px, Pixel.bayer4));
  out.flip(ctx);
}
```

`lamp(x,y,rx,ry,strength,visibility)` adds an elliptical falloff. Use a visibility function in the range 0–1 to mask a reflection or a cast shadow. The example uses a second light on the water. Use `field.light.set(bakedAmbient)` in place of reset for a spatially varying base. The returned pixel buffer is reused. Copy it if comparing two frames. All ramp entries must exist in the final palette.

For character art, replace the last flip with a call to `PixelLight.ascii({ w:160, h:90, pixels:out.px, palette:out.palette.rgb, dx:2, dy:3 })`. It returns 30 strings of 80 cells. Draw them with a monospace font. Choose integer divisors for dx and dy. Set `chars` to an ordered ramp from light coverage to dense ink. The glyphs themselves remain editable text.

## Check the same moment

```bash
node render/still.mjs "examples/craft/film.html?style=wood" out/wood 4
node render/still.mjs "examples/craft/film.html?style=wood&sharp" out/sharp 4
node render/still.mjs "examples/craft/film.html?style=pixel" out/night 4
node render/still.mjs "examples/craft/film.html?style=ascii" out/type 4
```

Compare the train rims and the static bridge. Only the moving assembly should show [motion blur](28-studio.md). Check the lamp position and the reflection under the arches. The scene uses a 16-colour night palette and a 320 × 180 field. Texture sampling happens once when building the night treatment.
