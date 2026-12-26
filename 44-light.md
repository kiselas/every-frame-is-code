# Light and shaders: a mood in one word

A bare Three.js scene looks like a bare Three.js scene: even light, no contact between things, lamps that do not shine. [light.js](runtime/light.js) gives a scene a mood by name and finishes the picture with one shader pass. The [sketch](43-sketch.md) and the [teardown](40-teardown.md) use it, and any scene of your own can. The [block worlds](42-voxel.md) have the same moods in their own light.

## In a sketch

```json
"picture": { "block": "sketch", "set": "door", "light": "evening", "cast": { "owner": "kai", "lock": "uno" }, "lines": [ ... ] }
```

| `light` | What you see | Use it for |
|---|---|---|
| `day` | a clear room, soft shadows. The default | most jokes |
| `evening` | a low warm sun from the side, long shadows, cool shade | home, the end of a day, a confession |
| `night` | moonlight, and the lamps of the set do the rest | secrets, insomnia, work after hours |
| `neon` | a pink and a blue light from the sides | the future, a bar, a game |
| `window` | the day comes from a window behind: a bright edge, a soft face | a morning, a dance at home, a pet on the sill |
| `stage` | a theatre spot that follows the speaker, the room falls away | a monologue, a duel of answers |

Two things happen without a word from you:

- **The light plays the punchline.** It closes in on the speaker while the room gets darker.
- **The lamps of the set are lamps.** When `cue` opens the door or turns on the café, light comes from there, falls on the counter and on the backs of the actors. The darker the mood, the more it matters: a `"cue": "on"` at `night` is an event.

Keep one mood for the whole sketch. Change it once, at the turn, if the story has a reason.

A wet or polished counter mirrors the actors: in the rain, and in the `vinyl` material of [45-places.md](45-places.md).

## In a teardown and in a block world

| Block | How | What it does there |
|---|---|---|
| [`teardown`](40-teardown.md) | `"light": "day"` | the line drawing becomes a solid object with materials; the light goes to the part being named |
| [`voxel`](42-voxel.md) | `"light": "night"`, and the move `{ "do": "light", "to": "evening", "at": 2 }` | sun, moon and shadows change; windows and lamps light what is around them |

One film may mix the blocks. Use one mood for all of them, and they look like one place.

## What the pass adds

| Layer | What it does |
|---|---|
| Contact shade (ambient occlusion) | darkens corners and the places where things touch, so nothing floats |
| Edges | a lighter line on a bend outwards, a darker one inwards: a box looks made, not computed |
| Glow | only what shines glows (a lamp, a screen, an open door). There is no haze over the frame |
| The wall | the page behind the scene takes the shadows, the shade of the mood and a pool of light |

## Rules the module keeps

- **The text wins.** The shade and the light on the wall are as strong as the theme can bear: ink keeps 5:1 and the accent, which is large type, 3:1, or as close to it as the bare theme gives. So `night` on a light paper is a grey evening, and on a dark theme it is a night. Choose the dark theme of the pack when the darkness matters.
- **A face is always lit.** Every mood has a soft light from the camera. Coloured side lights alone turn dark skin to mud.
- **Same time, same pixels.** Nothing depends on a clock or on `Math.random()`.

## In your own Three.js scene

```js
const rig = Light.rig(THREE, scene, { mood: 'night', theme: T, lamps: [{ at: [2, 4, -2], color: '#ffd9a0', power: 1 }] });
window.__draw = t => {
  rig.set({ on: lampAt(t), focus: closeInAt(t), x: heroX });                             // 0..1, 0..1, scene units
  const picture = Light.render(THREE, renderer, scene, camera, rig, { x: 540, y: 900, r: 600 });   // the pool of light, in pixels
  ctx.drawImage(picture, 0, 0, W, H);
};
```

`theme` needs `bg`, `ink` and `accent`. Create the renderer with `alpha: true` and `antialias: false` (the pass smooths the edges itself) and turn its shadow map on. Do not add lights of your own: the rig brings them, and the wall that takes the shadows stands at `z = -3.46`. For something that glows, use a `MeshBasicMaterial` and multiply its colour: above 1.45 it starts to shine.

### Materials

Metal needs something to mirror. `Light.studio` is a small photo studio for that, in the colours of the mood:

```js
const rig = Light.rig(THREE, scene, { mood: 'day', theme: T, studio: true });     // weaker lamps: the studio gives light too
scene.environment = Light.studio(THREE, renderer, 'day');
const mesh = new THREE.Mesh(geometry, Light.material(THREE, 'brass'));            // or ('metal', '#8a93a0') with a colour of your own
```

The names: `matte`, `plastic`, `rubber`, `metal`, `steel`, `brass`, `copper`, `glass`, `glow`. The camera may be perspective or orthographic.

`Light.render` takes `{ ao, edge, glow }` as a last argument (1, .2, .55) when a scene needs more or less of a layer.

## What it costs

At 1080x1920 on a laptop's built-in graphics the pass took 17 ms a frame (38 ms with it, 21 ms without). It draws the scene twice and has seven small passes. That is fine for a render and close to the limit for a live preview at 30 frames a second. Without a graphics card (a server, a container) Chrome computes it on the processor: a frame of the sketch took 0.8 s instead of 0.25 s. The block worlds do not use the pass, their light is computed once.

## Mistakes

- **Dark for drama.** A dark frame on a phone in daylight is a black rectangle. Darken the room, not the face.
- **Every lamp on from the start.** A light that turns on is a move. Save it for the line that needs it.
- **More glow.** If the first thing you notice is the glow, lower it.
