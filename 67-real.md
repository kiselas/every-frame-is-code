# A real place in real weather

Most pictures of this kit are drawn, and they should be. Sometimes a film needs the other thing: a road at sunset, a wet street full of signs, a candle that shines through its own wax. This chapter is a camera for that: light that is scattered in the air and inside things, wet ground that mirrors, rain and snow, a shutter.

It is a style of its own. Do not cut it against dolls or flat drawings in one film: next to a real sky a drawn face looks like a mistake.

`runtime/air.js` the weather and the sky, `lens.js` the camera, `surface.js` what things are made of, `scatter.js` thousands of copies, `falling.js` rain, snow and dust, `worlds.js` the places, `blocks-world.js` the block. Example: [examples/realism/spec.json](examples/realism/spec.json).

## The short way

```json
{ "block": "world", "place": "forest", "weather": [[0.6, "clear"], [3.4, "storm"]],
  "go": 17, "cam": "chase", "moments": 8 }
```

The weather is one word, and everything follows it: the sky, the sun, the shade, how far one sees, how wet or white the ground is, whether the lamps are on, what falls. A list changes it in one take.

| Weather | What is seen |
|---|---|
| `clear` | a clear day, white clouds, sharp shadows |
| `golden` | the last hour of the sun: long shadows, warm light, blue shade |
| `overcast` | a grey lid of cloud, soft light without a sun |
| `rain`, `storm` | everything is wet, the far end dissolves; a black sky and lightning |
| `snowfall`, `blizzard` | quiet large flakes; snow that flies sideways |
| `frost` | a low sun over fresh snow: gold on the crests, blue in the shade |
| `fog` | a white morning: things come out of nothing |
| `dusk` | the sun is gone, the sky still burns, the lamps come on |
| `night`, `nightfog`, `nightrain` | pools of light; a cone under every lamp; every lamp is there twice |

| Place | What it is for |
|---|---|
| `forest` | a road among spruces: a drive, an arrival, a change of weather |
| `street` | a big city with shops and signs; `"signs": ["BAR", "HOTEL"]` puts your words on them |
| `lake` | water in the summer, dark ice in the frost: a pause, an ending |
| `table` | candles, leaves and grapes on a stone table: a thing close by. With a camera of your own keep `open` at .01: the trees behind it are made to be out of focus |

`cam` is `chase`, `low`, `side`, `high`, `shore`, `close`, or your own, in metres from the car: `{ "from": [[0, [1.9, 1.3, 7.8]], [5, [-0.6, 2.3, 7.4]]], "at": [0, 1.5, -14], "fov": 46 }`. `focus` says how far away it is sharp and `open` how wide the lens is: .01 for a thing close by, .05 for a street. `go` is metres a second: 14 is a town, 25 a country road. `"car": ""` takes the car away.

## What makes it look real

One effect does not do it. A picture is believed when these agree with each other:

1. **One source for all the light.** The sky is computed, and the same sky lights the ground, colours the haze and stands in the puddle. A blue shade under a warm sun comes by itself.
2. **Air is a thing.** The haze is walked through in 32 steps, and each step asks whether the sun reaches it. That gives rays between trees and a cone under a lamp. In clear air there is almost nothing to light, so there are no rays: a ray on a clear day is the first sign of a fake.
3. **Light goes into things.** Snow, needles, wax, leaves and grapes take light in and give it back somewhere else. How thick a thing is, is read from the shadow map. The edge glows against the sun and not along it.
4. **A wet road is a mirror with a skin.** The world is drawn a second time from under the ground. Puddles lie in the low places and are sharp, wet tar stretches the lights towards you, a dry road mirrors nothing. What is outside the picture is still seen in the puddle.
5. **Nothing is repeated.** Every copy has its own size, turn, lean and shade, and the empty places are as uneven as the full ones. The forest has 4,000 trees, bushes and stones and 25,000 blades of grass.
6. **Shadows get softer with distance**, and where two things touch there is a dark line. Without it everything floats.
7. **Rain is a line and not a drop.** Its length is the way that it makes while the shutter is open. What is near is large, soft and rare.
8. **The shutter.** `moments` adds up several moments of one frame: the road is smeared, the car that the camera follows is sharp. 6 to 8 are enough for a drive, 16 for a camera beside the road. Rain is drawn once for all of them, or it would look like a comb.
9. **A film and not a screen.** Bright things bleed a little, colours meet in the highlights, there is a slight grain.

`skip` takes a part away, to see what it does: `haze`, `beams`, `ao`, `mirror`, `inside`, `focus`, `falling`, `bloom`, `grade`. If you cannot tell the two pictures apart, the part does not work: that is how a contact shade that was four times too weak was found here.

## How long it takes

On a laptop with a graphics chip and no card (Intel UHD), 1080 × 1920:

| | One frame |
|---|---|
| the first one: the programs are compiled | 3 to 5 s, once |
| `"moments": 1` | 0.26 s |
| `"moments": 12` | 1.6 s |

Look at the film with one moment, render the last version with 6 to 16. Without a graphics chip the pictures are the same and take minutes.

## Before you say it is ready

- Look at one frame at full size, next to a photograph of the same weather. A sheet of small pictures forgives everything.
- Look at eight frames in a row: nothing flickers, no drop jumps, no lamp goes on or off at once.
- Every frame is a function of its second. The order of the frames must not change a pixel, or a render in several parts shows its seams. `node runtime/test/world.check.mjs` checks this and most of the list above.

## Two traps

The first light map that Three.js makes from a sky (`PMREMGenerator`) differs a little from all the later ones for the same sky. In a film that changes its weather, the frame that a process happened to begin with was one level off. The first map is made and thrown away.

Three.js puts the *far* side of a closed thing into the shadow map. For a shadow that is right; for a thickness it means that every solid ball is as thin as a leaf, and a head glows like an ear. A material that lets light in sets `shadowSide` to the front.
