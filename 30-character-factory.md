# Character factory

Use [puppets.js](runtime/puppets.js) to cast original voxel characters in a Three.js scene. The rig covers the upper body, head and hands. Frame the characters at a counter, in a cockpit or in a close-up. The [dialogue guide](29-dialogue.md) explains the voice clock and the [classic booth](examples/dialogue/booth.js) shows lighting and camera placement.

## Cast two characters

Load the local Three.js build at `runtime/vendor/three-0.160.1/three.min.js`, then `runtime/puppets.js`. Add a soft fill and a directional key so the matte clothing and hair catch light. The screen on a robot emits its own colour.

```js
const kit = Puppets.kit(THREE);
const guest = kit.actor(scene, Puppets.presets.lika, -2.65);
const barista = kit.actor(scene, Puppets.presets.tiko, 2.65);

function frame(t, cast) {
  const cue = cast.at(t);
  const a = cue.actor('lika'), b = cue.actor('tiko');
  guest({ ...a, yaw:.48, look:.78, right:.52*a.emphasis,
    smile:.64, blink:Puppets.blink(t,[1.25,3.8]) });
  barista({ ...b, yaw:-.54, look:-.86, lean:-.21*b.listening,
    left:.55*b.emphasis, leftReach:.45*b.emphasis });
}
```

In this example the recording IDs are `lika` and `tiko`. Keep them stable when swapping a costume or renaming an actor. A profile's display name is independent of the recorded speaker ID.

| Human | Silhouette and costume | Robot | Silhouette and costume |
|---|---|---|---|
| `lika` | High side bun, star clip, pale flight suit | `tiko` | Teal beret with a coffee bean pin, cup apron |
| `kai` | Swept quiff, studs, blue flight jacket | `uno` | Sun visor, orange accents, purple jacket |
| `sora` | Twin puffs, plum apron | `pico` | Ribbed beanie with a pompom, mint suit |
| `nika` | Bob, headphones, orange overalls | `beep` | Folding aerial and battery meter |

## Build a profile

Use `Puppets.profile(spec)` to validate and freeze a complete profile. Pass a preset key, a profile object or the old `'host'` and `'bot'` strings for Nika and Beep. A partial object inherits the corresponding classic design. Material colours use six-digit RGB hex strings.

```js
const pilot = Puppets.profile({
  ...Puppets.presets.lika,
  name: 'Sol', haircut: 'quiff', accessory: 'studs',
  hair: '#31273d', outfit: '#dcecef', trim: '#2d4056', accent: '#e36837'
});
const actor = kit.actor(scene, pilot, -2.65);
actor({ look:1, up:.3, smile:.8 });
```

| Field | Accepts | Affects |
|---|---|---|
| `type` | `host`, `bot` | Proportions, face construction and arm lengths |
| `name` | A non-empty string | Three.js root name |
| `skin`, `hair` | RGB | Human complexion and hair or robot shell and hardware |
| `outfit`, `trim`, `accent` | RGB | Main fabric, secondary panels, badges and small details |
| `iris` | RGB | Human pupils or illuminated robot features |
| `haircut` | Human `bob`, `sweep`, `quiff`, `puffs`, `crop`, `bun`, `bald`. Robot `none` | Hair geometry |
| `costume` | `classic`, `suit`, `apron`, `jacket`, `vest`, `uniform`, `coat`, `cardigan`, `courier` | Collar, chest and sleeves |
| `accessory` | Human `none`, `headphones`, `star`, `studs`, `cap`, `snapback`, `ushanka`, `headscarf`, `helmet`, `medcap`. Robot `none`, `antenna`, `beret`, `visor`, `beanie` | Headwear and jewellery |
| `face` | Human `none`, `glasses`, `moustache`, `beard` | What is on the face |

Ten ready characters with a trade are in [47-cast.md](47-cast.md).

Populate menus from `Puppets.options[type].haircut`, `.costume` and `.accessory`. When the type changes, start from a profile for that type. Keep one kit for the scene so all actors share box geometry and material instances. Change colours by building a new profile and actor. Remove the old `actor.root` from its parent, then apply the current frame to the replacement. Avoid recolouring a shared material in place.

## Direct the performance

The function returned by `kit.actor(parent, spec, x)` accepts one absolute pose per frame. Omitted controls return to neutral, including the closed mouth. The function exposes `actor.config`, `actor.root` and `actor.head`. Attach props to `actor.root.getObjectByName('leftHand')` or `'rightHand'`. Local +x points right on screen in the front view, +y points up and +z points towards the audience.

| Controls | Suggested range | Effect |
|---|---|---|
| `mouth` | `{open,round,wide}` each 0–1 | Jaw opening and lip proportions, as sampled by SpeechTrack |
| `look`, `up` | −1 to 1 | Shift pupils horizontally and vertically before the head moves |
| `blink`, `raise`, `tilt`, `brow`, `smile` | Blink 0–1, others −1 to 1 | Close the eyes, raise both brows, lift one brow, lower the inner ends or change mouth corners |
| `yaw`, `pitch`, `roll` | Radians | Turn about the neck. Negative pitch looks up |
| `lift`, `droop` | Lift in scene units, droop about −1 to 1 | Move the head vertically and tip an aerial or beret |
| `lean`, `breath` | −1 to 1 | Shift the upper body sideways with a small roll, or lift the shoulders and head together |
| `left`, `right` | 0–1 | Raise one hand. Left and right refer to screen sides in the front view |
| `leftReach`, `rightReach`, `leftIn`, `rightIn` | 0–1 | Extend towards the audience or bring the hand towards the chest |

The elbow solver keeps segment lengths fixed and clamps targets beyond reach. Inspect the path with the actual counter and props. The solver has no collision detection. When a character reacts to a rising object, move the eyes first, tilt the head next and let the shoulders follow. Sample [Acting](runtime/acting.js) on top of a dialogue pose to reuse those rhythms.

## Check a new cast

1. Compare the neutral silhouettes at the intended camera distance. Lika stands about 4.75 scene units high and Tiko about 4.25. Leave space above the bun and hat when the camera pushes in.
2. Freeze the largest eye movement, a raised brow and an open vowel. Check for fringe overlap, readable iris colours and hat clearance. Check the hands against the tabletop on the largest gesture.
3. Seek back across a reaction. The face, antenna and wrists should all return to the same pose. Run `node --test runtime/test/puppets.test.mjs` for the geometry and profile checks.
