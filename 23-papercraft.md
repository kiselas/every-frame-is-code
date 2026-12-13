# Pop-up papercraft

Use this for a paper model filmed from above, a pop-up illustration or a small game set. Start with a moving joint. In [The turning field](examples/paper/film.html) the tower turns around a crease and the sails turn around a pin on that tower. You can scrub the whole movement backwards. [Shot plan](examples/paper/SCRIPT.md) · [Runtime](runtime/paper.js) · [Source and credits](sources.md#pop-up-papercraft)

## Choose what to cut

Draw the open pose first. Sort the parts by what holds them in place.

| Part | Construction | Check |
| --- | --- | --- |
| Printed ground | One cached sheet with a path, gaps for feet and a few small registration marks | The path reaches the door at every camera angle |
| Standing piece | A painted silhouette cut around its alpha channel, hinged at the bottom | Both ends of the crease stay down |
| Laminated detail | Print a second shape with its own offset shade and a fine light lip | It shares the parent pose |
| Moving detail | Cut it separately and choose a pin in the parent and a pivot in the child | The pivot follows the pin through the fold |
| Deep structure | Use several planes for a fixed view. For an orbit, a box with a visible inside or intersecting slots, use [Three.js](11-threejs.md) with rigid faces and local hinge axes | Inspect side and back views |

Use a few large planes of colour. Leave the stock visible in window frames, stripes or lettering. Put darker ink on the shadow side of a roof. Small marks can follow the rows of tiles or the grain of a board. Check that the silhouette still reads when the marks disappear at thumbnail size.

Pick page, deep ink, ground, foliage, water and accent colours together. A change of season can change all six while preserving their jobs. In the example the red tips separate the sails from the trees, the dark cut edge separates the cream paper from the meadow, and a single round seal lets you follow one blade through a full turn.

## Block a shot quickly

Define each cut once. Place instances in world coordinates with `kit.scene()`, then call the same draw function for any time. A row with a shared opening cue needs only one loop at setup.

```js
const scene = kit.scene({ sheet: { image: meadow, x: -980, z: -1350 } });
const fold = { open: .25, duration: .8, close: 4 };
for (let i = 0; i < 6; i++) {
  scene.place(flower, i * 70 - 175, 90, { fold, delay: i * .06 });
}
scene.place(tower, 0, 0, {
  fold, pins: [{ card: wheel, x: 0, y: -140, angle: t => t * Math.PI / 2 }],
});
// Inside the shot, after positioning the camera origin with g.translate(...)
scene.draw(g, t, { yaw: .1 });
```

The sheet is optional. Its x and z locate its top-left corner. Each delay moves the opening later and the closing earlier, so the last flower up is the first down. The scene sorts by z after placement and evaluates folds and pin angles from time on each draw. Keep values in seconds and angles in radians. Use the lower-level `kit.draw` when you control the stacking order yourself.

Open [the example](examples/paper/film.html) with `?paused&t=3` to hold the three-second pose. Press comma or period for a single frame, Space to resume and D for the safe zone. To compare several poses directly from the page, use `node render/still.mjs examples/paper/film.html stills/ --sheet 0 .3 1.5 mill@0.5 7.6`.

## A second subject in one shot

A signal rises and its pointer swings. Load `runtime/film.js` and `runtime/paper.js` as classic scripts after a canvas. This two-second shot works with the normal preview and renderer.

```js
const paper = Paper.create({ seed: 8, shadow: '#34293b', edge: '#633f36' });
const sign = paper.cut(140, 220, g => {
  g.fillStyle = '#406552';
  g.fillRect(56, 90, 28, 130);
  g.fillStyle = '#fff0d4';
  g.beginPath();
  g.arc(70, 70, 68, 0, 2 * Math.PI);
  g.fill();
}, { foot: 30 });
const arrow = paper.cut(64, 32, g => {
  g.fillStyle = '#c7422a';
  g.fill(new Path2D('M0 10 H38 V0 L64 16 L38 32 V22 H0Z'));
}, { pivot: [8, 16] });
const cue = .15;
const stage = paper.scene();
stage.place(sign, 0, 0, {
  fold: { open: cue },
  pins: [{ card: arrow, x: 0, y: -150, angle: t => -1.3 * Paper.hinge(t, .88, .6) }],
});
Film.create({
  W: 960, H: 540, tempo: 120,
  shots: [{ id: 'signal', bars: 1, bg: false, draw(g, { t }) {
    g.fillStyle = '#e6cc98';
    g.fillRect(0, 0, 960, 540);
    g.translate(480, 430);
    g.scale(1.6, 1.6);
    stage.draw(g, t);
  } }],
  score(ac, bus, f, at) { Paper.rustle(ac, at(cue), bus.out); },
});
```

## Coordinates and timing

- `Paper.create({seed, edge, stock, shadow, resolution})` creates one family of cutouts. Resolution defaults to two texture pixels per drawing unit. Use `paper.texture(g)` once on a painted ground buffer. The same seeded fibre pattern stays attached to the ink.
- `paper.cut(w, h, paint, options)` calls `paint(g, w, h)` once in top-left coordinates. Empty pixels become holes. Options are `pivot` (bottom centre by default), `thickness`, `foot` (contact width, zero to omit), `softness` (cast blur) and `blur` (focus). Reuse the result across instances. Keep the hero crisp and soften the nearest and furthest cuts.
- `paper.draw(g, pieces, {yaw, pitch, lightX, lightZ})` uses radians. The origin is your canvas transform. Place each piece by `x` to the right and `z` towards the viewer, in **far to near** order. Set `scale` for repeated pieces. The camera defaults to pitch 0.6. A point one unit high casts its shadow at ground offset (0.72, 0.45) by default. Keep the light consistent with the printed artwork.
- Paint the ground first under `g.transform(...Paper.projection(0, yaw, pitch).ground, 0, 0)`. Save and restore around this transform. Use the same camera for the pieces. This is an orthographic stage with fixed paint order and baked edges. Keep the camera on the front side and leave room for the tip of each closing card.
- `Paper.hinge(t, open, duration = .8, close = Infinity)` returns `p`. At zero the card lies towards the back, at one it stands upright. Allow room for the small overshoot. Closing can begin once the opening has settled and takes 80% of its duration. All times are seconds. Pass absolute time on every draw.
- A piece can carry `pins: [{card, x, y, angle, receiver}]`. Measure x and y from the **parent pivot**, with y down. Angle is in radians. An optional `Path2D` in the same coordinates clips the small moving shadow to the receiving surface.
- `Paper.rustle(ac, at(time), bus.out, {duration, gain, seed})` schedules a short burst of filtered noise and a softer catch. A negative start skips the event after a seek. Use the movement cue for sound and stagger related groups instead of sounding every leaf.

## Render and review

The renderer skips faces, contact marks and shadows outside the canvas independently. Pinned assemblies stay eligible even when their parent is offscreen. With a rotated or mirrored outer canvas, a filter, a canvas shadow or a special blend operation it keeps all draws. Use `{ cull: false }` in the camera options for a reference frame.

Open the example locally. Append `?frame=portrait&print=frost` to its URL for a vertical cold print. Other values are `frame=square` and `print=harvest`. The default is landscape with `print=may`.

```bash
node runtime/inline.mjs examples/paper/film.html mill.html
node render/still.mjs "mill.html?frame=square&print=harvest" stills/ 0 0.3 4
node render/render.mjs "mill.html?frame=portrait&print=frost" frost.mp4
```

Inspect the half-open pose as well as both endpoints. A rotating tip can reach its highest screen position partway through the fold. In the first vertical crop the far corner of the sheet came into view during the camera arc. Framing a narrower strip around the pin kept the ground under every corner. The [browser checks](runtime/test/browser.check.mjs) sample the arc in three formats, compare repeated seeks and compare the loop endpoints.
