# Style studies

Use this when choosing between treatments or adding a reusable style to Motion Kit. Start with one action that exposes how the object is built. A sail turning edge-on reveals thickness. A hinge coming to rest reveals stiffness. A close-up of the print reveals scale.

Open [the gallery](examples/index.html) to try [assemblies](24-anatomy.md), [miniatures](25-diorama.md), [ink and paint](26-paint.md), [relief and indexed light](27-craft.md) or [pop-up paper](23-papercraft.md). Use [Studio](28-studio.md) to compare frames and check charts.

## Try the same shot three ways

Take an eight-second windmill loop. The tower rises in the first second, flowers open during the next, the wheel makes one revolution from 2 to 6 seconds, and the village folds away by 8 seconds. Keep the hub attached to the tower. Use the same camera path, key light, palette roles, event times and random seed for each take.

| Study | Construction in close-up | Response to the same gust | Sound at the stop |
| --- | --- | --- | --- |
| Paper | A thin dark cut edge, a pale lip on the lit side, ink clipped to each face | The panel stays flat and turns about a crease. Give it one small rebound. | A short rustle as the fold closes |
| Felt | Two soft layers, stitches following the outline, sparse fibres at the edge | The free tip trails the pinned base, then settles. Keep stitch spacing stable along the cloth. | A soft brush with little high end |
| Wood | A thick bevel, grain in local coordinates, an axle passing through the hub | A rigid blade carries its momentum into a stop. Keep the distance from tip to hub constant. | A dry tap on contact |

Separate three decisions when comparing results.

1. **Material** changes the cross-section, surface, joint response and sound. Try the three rows above with one palette.
2. **Finish** changes how the camera image is drawn. Try a blueprint or halftone pass on the same wooden mill. Keep geometry and motion identical.
3. **Palette** changes the inks. Compare warm, autumn and cold blue prints with one material and one finish.

For a quick test, hide the colour and mute the audio. Can you distinguish the materials from an edge and a landing? If two look alike, adjust the silhouette or the way the joint settles before adding more texture.

## What to compare

- **Time.** Evaluate poses from absolute time. Render 3 s, 5 s, then 3 s again. Under identical render settings the hub, grain, shadows and camera at 3 s should match. Cache seeded textures in object space.
- **Attachment.** At 2, 3, 4, 5 and 6 s, project the tower pin and wheel centre separately. They should coincide even during camera travel. Inspect the marked sail tip at quarter turns to catch a wheel that appears static through rotational symmetry.
- **Loop.** At 30 fps the eight-second export contains frames 0 through 239. Compare the step 239 → 0 with 238 → 239 and 0 → 1. Check for an unintended jump or extra hold. Evaluate the equivalent pose at 8 s separately and leave that duplicate endpoint out of the export.
- **Framing.** Compare a full turn in landscape and portrait. Reframe around the pin, allowing for the swept tips and any caption area. Keep the action readable if the side cottages disappear.
- **Evidence.** Save a matched full frame and an edge crop per material, plus the time of contact. Compare the same regions under the same lighting. A global colour histogram can miss a detached hinge. Use [render QA](12-render-qa.md) for capture and [motion review](21-motion-review.md) for playback.

## Where to look next

These are references for new studies. The ideas in the right column are proposals for Motion Kit. The projects are independent of the runtime.

| Goal | Reference | Smallest useful experiment |
| --- | --- | --- |
| Pop-up construction | [Papercraft](https://github.com/xikhar/papercraft) and [Craft Diorama](https://github.com/ID10-Soft/craft-diorama) | Start with one hinged panel and the three materials above. Reserve clay for rounded forms. Craft Diorama marks its sheet-based clay as experimental. |
| Paper mechanisms | [Papercraft Scrollytelling](https://github.com/Raymondbuilt/papercraft-scrollytelling) | Drive two doors and a sliding tab from one progress value. Scrub backwards to inspect the flat stack. |
| Miniature worlds | [Diorama Worlds](https://dioramas.dev/docs/worlds) · [gallery](https://dioramas.dev/) | Stage one cause and response. Switch miniature, pixel, blueprint and halftone finishes without restarting the action. |
| Lit pixel art | [Pixelcore](https://github.com/xikhar/pixelcore) | Move a lamp past a window. Inspect base colour, light and the final indexed frame separately. Map light levels to palette ramps in the [pixel toolkit](15-pixel-retro.md). |
| Exploded views | [Anatomy Reveal](https://github.com/annnguyentt/anatomy-reveal-skill) · [Open 3D Skills](https://github.com/Moh4696/open-3d-skills) | Pull a clock apart by assembly, moving the case first. Test intermediate positions for intersections. Let a slider and the film evaluate the same pose. |
| Ink and wash | [Painted Animation](https://github.com/tuzhechen2005/opus-video-skills) · [p5.brush](https://github.com/acamposuribe/p5.brush) | Bake a watercolour wash once. Keep the pigment fixed on the moving piece and vary only the ink outline on held frames. |
| Paper puppets | [Paper Collage MV](https://github.com/zexuanw958-svg/paper-collage-mv) | Give each cutout a white rim and a joint. Time a gesture and a word to the same musical accent. |
| Handwriting | [HandDraw](https://github.com/ToBeWin/HandDraw-Skill) · [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | Reveal the centreline by distance and use pressure to shape the visible stroke. Time a highlight to the final pen lift. |
| Character cells | [ASCII Motion](https://github.com/zgyk4167/ascii-motion) · [ascii.rest](https://github.com/bas3line/ascii) | Light a sphere with a moving key and map brightness to glyph density. Correct for cell aspect ratio. |
| Visual explanations | [Explainer Film](https://github.com/FrancyJGLisboa/explainer-film) | For each claim, identify a measurable relation in the drawing. Test the final lengths of two bars against the stated ratio. |
| Style consistency | [Motion Educator](https://github.com/zeative/motion-educator) · [comparison script](https://github.com/zeative/motion-educator/blob/main/kit/tools/lookmatch.mjs) | Compare a shot with an accepted still for ink coverage, grain and palette drift. Review the flagged crops visually. |

## Build a gallery people can choose from

For **comparison**, [Animation Styles](https://github.com/deenukhan/animation-styles) redraws one short tea-pouring sequence in 39 styles. For **range**, browse [Lemo-Opuscar](https://lemomo-ai.github.io/lemo-opuscar/) and [Art in Motion](https://github.com/alchaincyf/huashu-art-motion). For **reproducibility**, [15 Motion Design Styles](https://vincentwei1021.github.io/mg-styles-15/) pairs films with prompts and source. [Video Shotcraft](https://vincentwei1021.github.io/video-shotcraft/) indexes individual camera moves and edits.

For each new Motion Kit style, pair a comparable shot with a second subject that tests a different shape. Keep the short brief, construction rules, cue times, representative stills, a failure example and the correction together. Label reference images and actual renders separately. Check upstream licenses and asset credits before importing any implementation or media.
