# Ink, dry media and watercolour

Use [Paint](runtime/paint.js) for drawings where the order of the marks matters. The [Poppy study](examples/paint/film.html) builds a specimen in ten seconds, then holds the finished page. Open it locally. Click or press Space to pause or replay, R to restart and the arrow keys to step a quarter second. Reduced motion opens on the completed illustration.

## Draw one stroke

Load the script once. The browser global is `Paint`. No package install, network, font outlines or image files are required.

```html
<script src="../../runtime/paint.js"></script>
```

```js
// Compile once, in local drawing coordinates.
const signature = Paint.stroke([
  [20, 120, .12], [68, 34, .4], [85, 40, .9],
  [51, 142, .95], [107, 90, .15]
], { tool: 'ink', width: 10, color: '#253430', step: 1 });

function draw(ctx, t) {
  const progress = Math.max(0, Math.min(1, (t - 1) / 1.6));
  signature.draw(ctx, progress);
  return signature.at(progress); // Position a nib or annotation at the tip.
}
```

Redraw the background first on each frame. `Paint.stroke` accepts a nonempty array of `[x, y, pressure?]` samples. Pressure defaults to one, is clamped to 0–1 and scales the nominal diameter. Each pen lift starts another stroke. A single sample makes a dot. For repeated coordinates, the last pressure wins.

- `length` is the sampled centreline length in drawing units. Allocate time to several connected strokes in proportion to length. Add pauses explicitly for pen lifts.
- `at(u)` returns `x`, `y`, `pressure`, `width` and the preceding sample `index`. Progress is a fraction of distance. Unevenly spaced input points still produce steady travel.
- `draw(ctx, u = 1)` draws the prefix. At zero it draws nothing. The whole path stays available when the viewer scrubs backwards.

| Stroke option | Default | Use |
| --- | --- | --- |
| `tool` | `'ink'` | Ink has smooth, rounded joins. Pencil leaves fine grain. Charcoal scatters broader deposits. Use `'pencil'` or `'charcoal'` for those textures. |
| `width` | 4 | Positive diameter at full pressure. Dry grains can extend outside this envelope. |
| `step` | 2 | Target sampling interval along input segments. Use 1 for small lettering. |
| `smooth` | 1 | Set to 0 for straight segments, or a fraction to retain some corners. |
| `color`, `opacity` | `'#202629'`, 1 | Canvas colour and strength from 0 to 1. |
| `seed` | 1 | Integer seed for dry grain. Ink ignores the seed. |

For a stylus, map pointer coordinates into canvas space and record pressure with each point. Preserve zero on pen lift for a fine tip. With a mouse, author the pressure curve or let the points use the default. In the [shot plan](examples/paint/SCRIPT.md), the nib leans into the downward stems of the double p. It lifts for the return curves. The word uses three hand-drawn paths.

## Mix pigment and hatching

```js
const leaf = [[10, 52], [30, 20], [90, 8], [72, 46], [42, 59]];
Paint.wash(ctx, leaf, { color: '#587749', opacity: .8, bleed: 4, layers: 9, seed: 8 });
Paint.hatch(ctx, leaf, { color: '#1f392f', width: .8, angle: -.9, spacing: 4, seed: 9 });
```

Both functions close a polygon of at least three points. They paint immediately, save and restore the context state and replace its current path. Use finished paths between calls.

- `wash` superposes displaced transparent contours. `bleed` controls edge displacement in local units (default 5), `layers` is the positive pass count (9), and `opacity` sets the target density of the interior (.8). Pigment crosses the outline. Reserve an extra margin around cached layers. For folds, clip a darker second wash inside the petal. This approximates a pooled edge without a fluid simulation.
- `hatch` clips a field of lines to the polygon. Angle is in radians (default −.8). Set positive spacing (6), width (1), opacity (.6) and `jitter` as a fraction of spacing (.18). Change the angle with the plane of a leaf. A second direction gives crosshatching.
- Each mark has its own seed. For extra speckles, create `const random = Paint.seeded(17)` at setup and call `random()` for values in [0, 1). Generate the complete layout before rendering.

## Check the result

Cache static washes, hatching and completed strokes in offscreen layers. Only the active stroke needs to issue fresh path commands. In the example, `layer` bakes local artwork at setup and `trace` switches from a live prefix to the complete stroke at pen lift. Keep paper grain fixed across the full sequence.

```bash
node --test runtime/test/paint.test.mjs
node render/still.mjs examples/paint/film.html out/paint --sheet 1.25 3.125 5 7.5 9
node render/still.mjs examples/paint/film.html out/paint 9
```

Check the grain at 7.5 s, jump back to 2.5 s and return. The signature and its paper should match the first view. Compare 9 s and 9.9 s to verify the final hold.

## References

[p5.brush](https://github.com/acamposuribe/p5.brush) inspired the choice of dry tools, watercolour and hatching. [perfect-freehand](https://github.com/steveruizok/perfect-freehand) inspired the pressure input. Paint implements its own Canvas 2D marks and distance sampling. The four overlapping petals and dark bases in the study follow [Kew’s description of Papaver rhoeas](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A306058-2/general-information).
