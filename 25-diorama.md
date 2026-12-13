# Diorama worlds

A diorama lets the viewer watch a small chain of events from a fixed angle. Choose a cause, a moving part, a point of contact and a visible consequence. Keep all four in view. The camera, geometry and clock can stay fixed while you compare finishes.

## The bamboo clock

Open [the garden](examples/diorama/film.html) locally. The [shot plan](examples/diorama/SCRIPT.md) and [garden model](examples/diorama/garden.js) show a fountain filling and tipping. At 3.5 s the stream strikes the pond, the first ripple starts and the splash sound plays. At 5 s the short end knocks a stone. Anchor the sound to contact even if the body takes longer to settle.

Use the finish buttons or keys 1–4. The preview keeps its playhead and paused state. Click the scene for sound. With the canvas active, Space pauses, comma and period step frames. Add `?finish=blueprint&paused&t=3.9` to open a specific pose. The controls stay outside the canvas and are absent from render mode.

## Block a scene

Load [diorama.js](runtime/diorama.js) as a classic script. Add [pixel.js](runtime/pixel.js) for the pixel finish and [film.js](runtime/film.js) for playback, sound and export. The scene uses a software triangle rasterizer and a depth buffer, with no network or GPU requirement.

```html
<canvas></canvas>
<script src="../../runtime/film.js"></script>
<script src="../../runtime/pixel.js"></script>
<script src="../../runtime/diorama.js"></script>
<script>
const stage = Diorama.scene({
  duration: 4, span: 5, target: [0, .8, 0],
  build(m) {
    m.box([0,-.15,0], [4,.3,3], '#99bb63');
    m.rod([0,0,0], [0,1.3,0], .14, '#743a20');
  },
  animate(m,t) {
    const a = Math.PI*t/2;
    const end = [1.5*Math.cos(a),1.3,1.5*Math.sin(a)];
    m.rod([0,1.3,0], end, .06, '#456753');
    m.oval(end, [.28,.28,.28], '#dd5533');
  }
});
Film.create({
  tempo:120, post(){},
  shots:[{id:'turn', bars:2, bg:false, draw(ctx,s){stage.draw(ctx,s.t,'mini');}}]
});
</script>
```

All positions are `[x,y,z]`, with y pointing up. Angles use radians. The default camera looks equally along the three axes. Use `yaw` to separate overlapping objects and `pitch` to show more of the ground. `target` projects to the centre. `span` is the world height visible in the view plane. Set `background` to a six-digit hex colour. Use `light: { yaw, pitch, span, target }` to aim the directional key and fit the shadow map around the model.

- `build(m)` runs once. Put the terrain, architecture and all static detail here. A fixed seed keeps repeated objects reproducible.
- `animate(m,t)` runs at absolute seconds wrapped by `duration`, including negative times. Derive the entire pose from those seconds. For a lever, compute both ends from one pivot, angle and pair of signed distances.
- `m.box(centre, [width,height,depth], colour)` takes full dimensions.
- `m.oval(centre, [rx,ry,rz], colour, sides=8, bands=4)` takes radii.
- `m.rod(start, end, radius, colour, endRadius=radius, sides=8)` builds a capped cylinder or tapered branch.
- `m.face(vertices, colour)` fills a convex planar polygon. Split concave outlines into convex pieces and offset coplanar details slightly towards the viewer.

## Compare the same action

| Finish | What to check |
| --- | --- |
| `mini` | Matte facets and cast shadows. Check contact against the ground. |
| `pixel` | Ordered dither and indexed colours. Set `pixelWidth` (default 320) and `palette` to a Pixel palette name or a list of hex colours. Choose an integer enlargement for the output. |
| `blueprint` | Depth contours on a grid. Check the pivot and silhouette against background detail. |
| `halftone` | A diagonal ink screen. Verify that value contrast alone carries the action. |

The fixed set casts shadows on animated parts. Moving objects cast shadows on static surfaces. The renderer omits shadows between moving objects, transparency and perspective. It caches the latest output size, light receivers, static colour and depth. First draw and resolution changes cost more than subsequent frames. Keep animated meshes small. Fine print finishes can take longer than a frame budget at full HD.

For checks without a browser, `stage.frame(width,height,t,finish)` returns `{width,height,pixels,depth,project}` at the internal resolution. Packed RGBA pixels and camera depths are reusable buffers. Use `.slice()` before drawing again to retain a frame. Higher depths are closer. The background depth is `-Infinity`.

```sh
node --test runtime/test/diorama.test.mjs
node render/still.mjs "examples/diorama/film.html?finish=mini" out/garden --sheet 0 2.85 3.9 4.65 5 7.967
node render/render.mjs "examples/diorama/film.html?finish=pixel" out/garden.mp4
node runtime/inline.mjs examples/diorama/film.html out/garden.html
```

The four-way comparison takes inspiration from [Diorama Worlds](https://dioramas.dev/docs/worlds) by [educlopez](https://github.com/educlopez/diorama). The model, renderer and score here were written for Motion Kit.
