# Reviewing and improving motion

Use the workflow that matches the request. Keep a review, a set of implementation plans, and an actual edit separate unless the user asks for more than one. See [sources](sources.md#motion-design-and-review) for the upstream methods.

## Review an existing scene

1. Identify the current version, output FPS or live target, and the shot, interval, or interaction under review. Inventory the relevant motion. For each entry, capture the driver or source location, trigger, affected property, timing, and intended purpose.
2. Watch at normal speed for focus, pacing, rhythm, and reading time. Step through arrival, impact, cut, and settle to check direction, origin, jumps, overshoot, overlap, and any blocked content. Inspect the lead and its supporting cues together.
3. Record each finding with priority, timecode or reproduction steps, source location when available, observed symptom, consequence, and smallest proposed change. Mark observations from code, frames, playback, and profiling separately. End with the verdict and any checks still pending.

| Mode | Evidence to collect |
| --- | --- |
| Code-drawn film | Contact sheet for pacing, full-size boundary frames for layout, and a short moving preview for motion. Use `render/still.mjs` for exact timecodes. Confirm any changed time-driven sequence gives the same frame when seeking or drawing out of order. See [rendering and QA](12-render-qa.md). |
| Talking-head Reel | Review the current edited revision on actual footage. Check chapter cues against speech, the camera at peak crop, captions during the move, and cuts against the shared edit map. Use the maintained Reels preview and review workflow. Keep visual and listening results distinct from decode and sync measurements. |
| Game or live preview | Reproduce with input. Try repeats, rapid reversals, and cancellation. Check the response while other work is running. Where motion is reduced, confirm the same state and essential feedback remain available. |

## Find opportunities or simplify existing motion

Start from the moments where a viewer loses the thread, misses an important change, or lacks a cue that an action landed. For each candidate, state what the person gains and what it costs in attention, time, or latency. Record the accepted and rejected candidates with a short reason. Leave a deliberate hold alone when it serves the beat.

When simplifying a scene, try a cut, still, smaller travel, one shared entrance, or a brief change in emphasis. Preserve the cue that conveys the story, state, or hit. Before deleting a track, check its consumers and any completion logic. Preserve cut map and audio anchors, final visibility, input availability, focus, and cleanup as applicable. If an event was tied to an animation's end, give it a reliable trigger that also works when motion is reduced or skipped. Compare before and after at the same timecode or with the same input.

## Turn a broad audit into executable plans

Prioritize lost information, missed sync, blocked input, and measured performance problems ahead of aesthetic polish. Group findings only when the same change and verification cover them. Give each independently executable plan the following details.

- Baseline revision, shot or interaction, source locations, and evidence.
- The affected viewers or inputs and the observable problem.
- Target timing, values, and behavior, with scope and existing helpers to reuse.
- Ordered changes, prerequisites, and checks a second person can run without the audit conversation.
- A concrete acceptance criterion and any remaining visual, listening, or device check.

For example, “at 12.300 s the card masks the caption during the first word. Move the card 48 px up in the chapter preset. At 12.300 s and peak crop both texts stay inside their safe zones, and playback confirms the reveal still lands with the spoken cue.” Use actual values from the inspected project.

## Diagnose dropped frames and slow export separately

Pick a reproducible interval or interaction. Record the device, viewport or output size, FPS, and settings. Measure a baseline and change one cause at a time. Compare the same run after the fix.

- **Live preview or game.** Use a performance trace under representative load. Compare frame intervals to the target budget, about 16.7 ms at 60 FPS or 33.3 ms at 30 FPS. Look for long tasks, repeated layout or paint, per-frame UI updates, expensive filters, or too many moving layers. Verify any change at normal speed with input.
- **Drawn film export.** Use `node render/render.mjs film.html part.mp4 --from 10 --to 16 --profile` from the project root with your own input and time range. Compare draw time with capture and overall render cost. Follow [performance](13-performance.md) for measured Canvas and WebGL remedies such as cached sprites, reusable buffers, and cheaper composites. Verify identical timing and intended appearance at the affected frames after the change.
- **Reels export.** Use the stage timings and comparable draft settings in the existing media pipeline. Separate transcription, graphics, video encoding, and audio processing. Reuse the current transcript and edit map for graphics-only work. Review the updated fragment on the actual footage.

A slow offline render can still produce a smooth MP4. Judge encoded playback and processing time with separate evidence. If the cause is only inferred from code, label it as a hypothesis until measured.
