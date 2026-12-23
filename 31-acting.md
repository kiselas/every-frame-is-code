# Acting for dialogue

Plan a reaction around the instant the audience needs to read it. The listener can move first if they notice something the speaker has missed. Preserve the voice track's mouth shape while changing the gaze, expression, posture and hand targets.

## Plan a handoff

For a floating cup in a café, use the line or action duration as the length of each performance. The accent is a fraction of that interval. Keep the cup animation on the same clock.

| Cue | Lead | Accent | What to see |
| --- | --- | --- | --- |
| Order | Guest, `order` | .46 | The eyes go to the server before one hand indicates the choice. |
| Confirmation | Server, `agree` | .36 | The chin drops once, then repeats the nod more quietly. |
| Delivery | Server, `offer` | .55 | Both hands present the drink, one slightly ahead of the other. |
| Levitation | Guest, `trackUp` | .68 | Eyes lift, then the chin follows the cup upwards. |
| Near miss | Server, `catch` | .44 | Pull back before reaching out. The arms close as the cup escapes. |
| Aftermath | Server, `shrug` | .50 | Shoulders lift, hands open and the head tips to one side. |

## Drive a character

Load [acting.js](runtime/acting.js) as a classic script alongside [puppets.js](runtime/puppets.js). The acting module also works in Node and has no runtime dependencies. [Talking characters](29-dialogue.md) explains how to set up a cast, voice track and puppet.

```js
// guest is the pose function returned by kit.actor(...).
// The cup reaches its highest point 1.15 seconds into a 1.8 second cue.
function playGuest(guest, cast, t, start) {
  const duration = 1.8;
  const base = { ...cast.at(t).actor('guest'), yaw: .36, look: .19 };
  guest(Acting.apply(base, 'trackUp', (t - start) / duration, {
    side: 1, duration, intensity: .92, peak: 1.15 / duration
  }));
}
```

For a speaking cue, use `actor.u` from the speech clock and the current line's `track.duration`. For a listener use the speaker's clock or a separate interval like the example above. A silent listener's own speech progress stays at zero.

| API | Meaning |
| --- | --- |
| `Acting.names` | Ordered, read-only array of 44 cue names |
| `Acting.peak(name)` | Default accent as a fraction of cue duration. Use for a representative still. |
| `Acting.pose(name,u,options)` | Fresh set of numeric offsets at normalized time u. All channels relax to zero at and beyond both endpoints. |
| `Acting.apply(base,name,u,options)` | Fresh combined state. Adds offsets within rig limits, takes the stronger blink and preserves mouth and unrelated keys. |

Start each evaluation from the resting pose and current speech state. Feeding the previous result back into `apply` would accumulate offsets and break seeking. `side: 1` faces a partner on screen right, `-1` mirrors the acting for a partner on screen left. Set the resting head direction yourself. Keep it moderate so the actor has room to turn.

- `duration` is the actual cue length in seconds, default 2.4. Blinks close in 58 ms and open in 109 ms, shortened when they would cross a cue boundary. Breathing also follows seconds.
- `intensity` scales the offsets, default 1. Try .4 for a listener. Zero returns the resting pose. Stronger gestures saturate at the rig's channel limits.
- `peak` places the main accent strictly between 0 and 1. Entrance and recovery stretch separately. The eyes usually arrive first. Individual channels can reach their maximum before or after the main action.

## Choose the action

| Intent | Cues | Distinction |
| --- | --- | --- |
| Exchange | `listen`, `ask`, `explain`, `agree`, `disagree`, `request` | A small nod leaves the floor open. An explanation transfers the gesture between hands. A request folds both hands in. |
| Take the floor | `offer`, `order`, `whisper`, `interrupt`, `reassure`, `insist` | A presentation reaches out. An interruption raises one hand early. Insistence punctuates the line twice. |
| Consider | `curious`, `think`, `doubt`, `puzzled`, `realize`, `surprised` | Curiosity leans towards the subject. Doubt pulls back. Realization compresses before lifting. |
| Observe | `amazed`, `admire`, `trackUp`, `search`, `inspect`, `suspicious` | Follow a rising object, scan the room, or bend towards a detail. Suspicion turns the head away while maintaining eye contact. |
| Warmth | `happy`, `laugh`, `proud`, `grateful`, `shy`, `relieved` | A laugh has three decreasing impulses. Gratitude bows. Relief releases an intake of breath. |
| Energy | `excited`, `celebrate`, `playful`, `smug`, `bored` | Keep hands close for excitement, throw them wide for celebration or let one support a sagging posture. |
| Danger | `alarm`, `recoil`, `panic`, `catch` | Alarm redirects attention. Recoil shields the body. Panic alternates directions. Catch gathers and closes the hands. |
| Aftermath | `embarrassed`, `sorry`, `sad`, `angry`, `shrug` | Embarrassment averts the gaze. An apology looks back up. Sadness settles slowly, while anger leans in. |

## Direct individual channels

The pose has no mouth control. `look` and `up` move the pupils. `raise`, `tilt`, `brow` and `smile` set eyebrow height, asymmetry, inward slope and mouth corners. `blink` goes from open to closed. `yaw`, `pitch` and `roll` are head rotations in radians, positive pitch looking down. `lift` moves the neck vertically in model units. `lean` shifts weight sideways, `breath` moves the torso and `droop` bends supported headwear. `left` and `right` lift the wrists. Append `In` for moving towards the chest or `Reach` for reaching forward. Wrist channels and blink use 0–1.

At contact inspect the wrist and object together in the final camera. The arm solver limits reach, so a gesture alone cannot guarantee that the hand grasps an arbitrary prop. The café's catch is a near miss. Keep the object independent through that beat.

Run `node --test runtime/test/acting.test.mjs` to check mirroring, timing, voice preservation, rig transforms and deterministic seeking.
