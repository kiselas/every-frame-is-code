# Designing and choreographing motion

Use this for a new motion beat, a group of moving elements, or a brief that describes a feel without specifying the movement. Choose the project mode first. See [sources](sources.md#motion-design-and-review) for the upstream methods.

## Give each movement a job

1. Name the cue and the change the viewer needs to notice. Movement can connect two states, explain a cause, direct attention, communicate a physical action, or acknowledge input. Compare it with a still, a cut, or a simple state change. Keep the simplest version that communicates the cue.
2. Check what the movement costs. In film it spends screen time and attention. In games and preview controls it can delay the next action, especially on repeat. Keep direct feedback immediate and reserve longer accents for moments worth waiting for.
3. Use the existing timeline and easing helpers. For a drawn shot, express motion as a function of time through `draw(t)` or `runtime/film.js`. For a Reel, time graphics and reframing on the edited timeline from the shared cut map, with speech as the anchor. For interactive motion, use the existing input and update loop. Use CSS transitions for simple DOM controls when they fit.

## Stage the beat

Give each element a role. The **lead** owns the change the viewer should see first. **Support** explains or reinforces it. **Ambient** motion gives the shot life if it stays out of the way. A **static anchor** preserves orientation or reading time, such as a title, face, or frame of reference. Hold a shot when stillness gives the viewer time to read, anticipate, or absorb the result.

Choose how the cues relate.

- **Together** when two parts communicate one change. A flash and an impact sound can share the contact frame.
- **Overlap** when an action passes attention to its consequence. Use stagger for a reading order, propagation, or a depth cue. Set the offsets from that relationship.
- **Sequence** when the second cue only makes sense after the first, such as a label that needs its target to be revealed.
- **Carry** a recognizable object, framing cue, or direction across a cut when the viewer needs to track it.

Make a short event table with each element's role, start, arrival or contact, hold, and exit. Include the exact beat, word, frame, or input that anchors the change. If an entire card already moves into place, add a separate child entrance only when it reveals a second piece of information.

## Choose the movement and the curve

Specify the property, distance or angle, origin, start and end values, and visible duration. Pick the origin from the story or geometry of the action, such as a hinge, contact point, or the thing the annotation labels.

| Intended read | Starting choice |
| --- | --- |
| Graphic arrives and settles quickly | Ease-out. Keep its travel short enough to establish the final position promptly. |
| A visible object moves from rest to rest | Ease-in-out. Check the path as well as the endpoints. |
| An object accelerates offscreen or falls into contact | An accelerating curve when the action calls for it. Mark the contact frame separately. |
| A process moves at a steady rate | Linear progress, with any start or stop handled separately. |
| The object has momentum or elasticity | Overshoot and settle only if the action supports it. Use a deterministic curve or closed-form spring for an exported shot. |

Use [motion and timing](04-motion-easing.md) as a starting point. Choose durations from the shot's cadence and the reading hold, then convert them to frames at the output FPS. A preview at 30 FPS can hide a timing problem in a shot intended for a different rate. Use the target FPS to judge short events. In a Reel, check the highest camera crop and the moving graphic on the actual footage against the face, hands, captions, and platform UI.

## Handle live input

For a draggable game object or scrubber, track the pointer directly while held. Commit the action on its actual input event. On release, carry velocity into a settle only when the control or game calls for inertia. A timeline scrubber should seek directly. On re-grab, start from the current position and cancel stale work. Emit an impact sound or vibration once on contact or threshold crossing if the feedback channel is appropriate and supported.

Keep the per-frame visual path separate from expensive application work. In DOM controls, prefer explicit properties and try `transform` or `opacity` for visual-only changes. Reserve expensive updates for a committed change where practical. Test rapid reversals, cancellation, touch and keyboard access, and a reduced-motion path that preserves state and feedback. Apply these checks to live controls. Film export remains governed by its authored timeline.

## Turn a feel into a testable brief

Use the closest term and spell out the visible result. **Anticipation** is a preparatory move before the main action. **Overshoot** passes the target before settling. **Follow-through** keeps a secondary part moving after the lead stops. **Stagger** offsets group starts. A **hold** gives a settled state time on screen. A **match cut** uses a shared visual feature at the cut, while a **morph** visibly changes a shape between states. Distinguish a camera **push-in** from scaling an individual overlay.

Here is how “make the annotation land and let it breathe” can look at 30 FPS.

| Element | Role | Event | Visible result |
| --- | --- | --- | --- |
| Callout line | Lead | Starts at 4.000 s, reaches the gear at 4.300 s | Trace from the label anchor to the gear along an ease-out over nine frame intervals. |
| Target ring | Support | At contact, 4.300 s | Outline appears at 100% opacity, settles to 60% by 4.433 s over four frame intervals. |
| Label | Static anchor | Appears at contact, holds through 6.800 s | Three words remain legible in the same position. |

Preview the approach, contact, and hold at normal speed. Step frames to verify the line and ring meet on the planned frame. If the ring distracts from the label, compare the shot with a static ring.
