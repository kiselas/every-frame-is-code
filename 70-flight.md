# Flights round a product

An energetic advert has no plot and no people. It has a thing, light that runs over it, a camera that goes where a hand cannot, and music that decides when to cut. The block `flight` gives you these shots ready. The product is the one from [69-goods.md](69-goods.md), so its label stays exact.

```json
{ "block": "flight", "product": "energy", "shot": "arc",
  "turn": 180, "ice": 20, "dew": true,
  "splash": [[0, 0.02], [0.24, 0.4], [1.9, 0.62]],
  "power": [[0, 2.2], [0.35, 0.8]] }
```

## The flights

| `shot` | What it is for |
|---|---|
| `rim` | very close over the lid: the first shot in the dark, the tab, the opening |
| `wall` | very close along the letters: the name is guessed before it is read |
| `eyes` | very close on the upper part of the print |
| `under` | from the floor up: the product is a tower |
| `orbit` | a fast circle that ends on the front |
| `arc` | a slow quarter of a circle: a splash that hangs in the air |
| `dive`, `inside` | into the opening, then up through the drink. Cut between them while the frame is black |
| `tunnel` | through a spiral of the same product. Needs `crowd` |
| `fall` | falls together with the product and its ice |
| `rush` | from far away up to the print |
| `hero` | the last shot, still, with the name |

`dur` is the length of the flight. `go` replaces it with a track of the progress, and this is the ramp of speed: `[[0, 0], [0.3, 0.42], [1.9, 0.72]]` rushes and then hangs. `near`, `bank`, `aim`, `fov` change a flight without a new one.

## Light, liquid, ice

- `lamps` turns the lamps round the product. On metal, a light that moves is worth more than a camera that moves.
- `power` lights the print and the neon. Give the product a second picture, `"glow"` in `art`: the same sheet, black, with only what shines left on it.
- `splash` is the clock of the liquid, in its own seconds, so you can burst it in a quarter of a second and hold it for two. `"from": "mouth"` sends it out of the opening.
- `ice` never stands between the lens and the print. The block takes care of it.
- `hoops`, `crowd`, `dew`, `flash`, `shake`, `fade` do what they say. A flash and a shake belong to one beat, not to a shot.

## A real lens and a real shutter

Each frame is the mean of several pictures (`samples`) taken from different points of the lens while the shutter is open. So a turn is smeared along its way and what is far melts, with no filter over a finished picture. Rings in the blur, or a word that is printed several times in a fast turn, mean too few samples: 14 is enough for most shots, 24 to 30 for the fastest.

A laptop with two graphics cards gives Chrome the weak one. Set `MOTION_KIT_GPU=high` before the render.

## Build it from the music

1. **The track first.** Ask for an intro, a stop and a drop, and take several seeds ([36-electronic-music.md](36-electronic-music.md)). Close the browser and other heavy programs: the model and the render do not fit into the memory of a laptop together.
2. **Choose by numbers if you cannot listen.** A good take has a quiet intro, a gap before the drop, a jump of the bass by 10 dB or more, and a steady tempo.
3. **Put the drop on a shot:** `"sync": { "bar": "lift", "on": "burst" }` ([41-beat-sync.md](41-beat-sync.md)).
4. **Before the drop:** dark, slow, close, one detail in each shot. The whole product is seen once. In the gap something small happens: the tab goes up.
5. **On the drop:** the splash, the other side of the pack, all the light at once. Then shots of two and four beats, and `power` that beats with the kick.
6. **At the end:** eight beats or more on `hero`, with the name.

The track of the example was written on a laptop by ACE-Step 1.5, seed 13 of three, from this caption: "Bass house instrumental for an energy drink commercial, short filtered intro with a rising snare build-up and riser, then a massive drop: punchy four-on-the-floor kick, aggressive growling wobble bassline, sharp claps, crisp open hi-hats, metallic stabs, high energy, powerful clean modern mastering, no vocals, instrumental". 128 bpm, F minor, 45 seconds. Its bass goes up by almost 40 dB on the drop, after half a second of near silence.

Three captions are enough. In [examples/energy](examples/energy/spec.json) the pack itself answers them: "Awake?" NOT YET. "And now?" WIDE AWAKE.

## The sample to start from

[examples/energy](examples/energy/spec.json) is the reference for this kind of film, and [its Russian version](examples/energy/ru/spec.json) shows that another language is another label and three captions. For your product, copy the folder, replace `product.json` with its pictures, and set `neon` and `drink` in the shots to the colours of the brand. The order of the shots and the track can stay.

| Bars of the track | Shots | What happens |
|---|---|---|
| 1 to 4, quiet | `rim`, `wall`, `eyes`, `under`, `rim` | details in the dark, the whole pack once, the tab in the gap |
| 5 and 6, the drop | `arc`, `arc` closer | the splash bursts, then hangs |
| 7 and 8 | `orbit`, `eyes`, `dive`, `inside` | two beats each: round it, into it |
| 9 to 12 | `rim` with a jet, `tunnel`, `fall`, `rush` | out of it, many of it, a turn on each beat |
| 13 to 15 | `hero` | it stops, and the name is read |

## Mistakes

- **Everything is bright.** Neon needs the dark. Leave `ground` almost black and let `power` fall between the beats.
- **Every shot is fast.** After a burst let something hang. Speed is seen only beside slowness.
- **The name is never whole.** Close shots make people curious, and one still shot must answer. Hold it for a second at least.
- **A new trick in every shot.** Splash, ice, tunnel, neon: each twice is a style, each once is a demo reel.

`node runtime/test/flight.check.mjs` draws every flight and checks that it is not empty, not burnt out, and the same when it is drawn again.
