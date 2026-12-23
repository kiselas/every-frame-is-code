# Anatomy of an object

Start with [Iris](examples/anatomy/film.html), a ten-second lens study. Drag horizontally or use **View** to look from the front, edge or back. **Time** scrubs through the reveal and **Reset** returns to the authored orbit. Click the canvas for sound. Open `?paused&t=5.5` for the separated lens with a small aperture. Add `&frame=portrait` or `&frame=square` to reframe it.

The [script](examples/anatomy/SCRIPT.md) plans the action. The [section drawing](examples/anatomy/lens.js) lists eight assemblies made of 31 sections. The [runtime](runtime/anatomy.js) computes positions, checks clearance and projects the geometry. All three scripts used in the page work offline.

## Plan the reveal

1. Pick a visible change that a hidden mechanism explains. Show it once in the assembled product. Repeat it with the surrounding pieces pulled away. In Iris the pupil changes size twice.
2. Sketch a section through the object. Assign each piece to an assembly, mark the joint, its axis and the part that stays put. Give each assembly one release interval. Let a retaining ring move before the element it holds.
3. Use a single measure of separation for both directions. Sample the same pose for a film, a scrubber and an inspection view. Keep the camera independent. A change of viewing angle should never move one part relative to another.
4. Put label anchors on the geometry. Project them after every camera move. Leave room for the largest silhouette and reserve the margins for labels. Hide a callout if its target becomes occluded.
5. Test the full path, including every intermediate frame on the way back. Inspect several viewing angles. A silhouette overlap can be correct even when a solid intersection would be wrong.

## First spindle

Load `runtime/film.js` and `runtime/anatomy.js` as classic scripts after a canvas. This bearing study separates a spacer from two end plates and puts them back in four seconds.

```js
const pose = Anatomy.stack([
  { id: 'back', depth: 14, outer: 68, inner: 28 },
  { id: 'spacer', depth: 40, outer: 46, inner: 28, gap: { distance: 94 } },
  { id: 'front', depth: 14, outer: 68, inner: 28, gap: { distance: 94, end: .75 } },
], 'spacer');
const view = Anatomy.camera({ x: 960, y: 540, yaw: .98, roll: .3, scale: 4 });
Film.create({ tempo: 120, shots: [{
  id: 'bearing', bars: 2,
  draw(g, { p }) {
    const parts = pose(1 - Math.abs(2*p - 1));
    view.draw(g, parts, (ctx, part, projection) => {
      Anatomy.cylinder(ctx, part, projection, {
        face: part.id === 'spacer' ? '#e55427' : '#afb8b9',
      });
    });
  },
}] });
```

### Geometry and drawing

- `Anatomy.stack(sections, fixedId)` compiles sections in order of increasing z. Each has a unique string `id`, axial `depth`, `outer` radius and optional `inner` radius. Set dimensions in any one unit. The fixed section's centre stays at zero. By default the first section stays fixed.
- A section's optional `gap: { distance, start, end }` opens **behind** it. The release window defaults to 0–1. Omit the gap between sections that form one piece. The first section has no preceding joint. The returned function takes progress and returns fresh sections with centre `z`, actual `clearance` and the model's extra fields. Progress outside 0–1 clamps to the endpoint.
- `Anatomy.camera({ x, y, scale, yaw, roll })` uses screen pixels, pixels per unit and radians. Yaw runs from 0 to π, front to back. Roll turns the projected axis clockwise. `view.project(X,Y,Z)` returns screen x, screen y and depth in model units. Local y increases downwards.
- `view.draw(g, parts, paint)` takes the ordered pose. It visits the far end first and reverses the order on a rear view. `paint(ctx, part, projection)` receives a local drawing frame. Call `Anatomy.cylinder(ctx, part, projection, options)` to draw the inner wall, outside wall and visible face. Options include `wall`, `bore`, `face`, `rim` and two clipped callbacks `onWall` and `onFace`. The latter draws in circular face coordinates. On the wall, `span` is projected depth and `squash` the foreshortening of the radius. `side` is +1 for front and −1 for rear.
- `Anatomy.intersections(parts, tolerance)` returns pairs of IDs whose concentric solid profiles penetrate in both axial and radial directions. It allows touching and accepts a shaft inside a bore. The tolerance defaults to 1e-8 model units. A shaft through several rings may be checked this way, although the painter requires axially ordered, disjoint slices.

### Limits

This renderer suits turned parts, stacked discs, optical barrels and radial instruments. The example uses stylized coatings, with no refraction simulation. Its clearance test treats the iris carrier as a solid envelope. The blade test checks the fixed pins and the meeting edges separately. For off-axis housings, articulated arms or parts that weave through one another, use [a depth-buffered 3D scene](11-threejs.md) and collision shapes suited to that geometry.

## Parts that leave in different directions

Use `Anatomy.assembly` with [Diorama](25-diorama.md) for a depth-tested housing. Specify absolute centres and full dimensions at rest. Each child inherits the displacement of its parent. In this example the lid lifts with the latch, then the latch slides out sideways.

```js
const pose = Anatomy.assembly([
  {id:'case', center:[0,0,0], size:[3,1,2], color:'#28464a'},
  {id:'lid', center:[0,.6,0], size:[3,.2,2], travel:[0,1,0], end:.55, color:'#72b9a4'},
  {id:'latch', parent:'lid', center:[0,.8,0], size:[.6,.2,.6],
   travel:[2,0,0], start:.55, color:'#ef7841'}
]);
const model = Diorama.scene({
  span:6, duration:4, target:[0,1,0], build(){},
  animate(m,t) {
    for (const p of pose(1-Math.abs(t/2-1))) m.box(p.center,p.size,p.color);
  }
});
// Use model.draw(ctx, seconds, 'mini') in a film.
for (let frame=0; frame<=120; frame++) {
  const hits = Anatomy.boxIntersections(pose(frame/120));
  if (hits.length) throw Error(JSON.stringify({frame,hits}));
}
```

The test uses axis-aligned bounding boxes and allows face contact. It can flag empty space around irregular parts. Check faster motion at finer intervals to catch intersections between samples. These tracks translate rigid parts without rotation.

## Check and share

```bash
node --test runtime/test/anatomy.test.mjs
node render/still.mjs examples/anatomy/film.html out/iris --sheet 0 1 3 4 5.5 6.5 8 9.5
node render/still.mjs "examples/anatomy/film.html?frame=portrait" out/iris-tall 5.5
node runtime/inline.mjs examples/anatomy/film.html iris.html
node render/render.mjs examples/anatomy/film.html iris.mp4
```

For comparison, [Anatomy Reveal](https://github.com/annnguyentt/anatomy-reveal-skill) combines a part inspection view with a film. [Open 3D Skills](https://github.com/Moh4696/open-3d-skills) presents procedural models across several camera treatments. [Exploded Lens](https://github.com/wonjyou/exploded-lens) uses scroll to drive a Three.js lens. The geometry and renderer here are original.
