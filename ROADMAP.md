# Motion Kit roadmap

The [changelog](CHANGELOG.md) covers shipped features. The items below are proposals in priority order. Each milestone should ship a reusable tool, an editable example and a check that a contributor can run.

## Next milestone · One character, two drawing styles

Build a short, original talking-character scene. The speaker addresses the camera, glances at a prop and turns into a block character on a spoken cue. Start with a two-second acting test before producing the full film.

| Work | What to build | How to accept it |
|---|---|---|
| 1. Eye contact | Add a shared target for both eyes in camera or scene coordinates. Keep the existing horizontal and vertical controls. Let the eyelids follow pitch and blink independently. | Test the lens, another actor and a moving prop during a head turn. Scrubbing back restores the same pose. Review a close-up and normal-speed playback for drifting pupils and abrupt blinks. |
| 2. Facial shading | Add adjustable iris detail, catchlights, lid shadows and softer skin lighting on an original smooth 3D head. | Compare the same expression under front and side light. Check both eyelid margins at full resolution and the silhouette at thumbnail size. |
| 3. Transformation | Drive smooth and block models from one performance. Bind the reveal to a line or word cue and a point on the moving model. | Replace the take with a longer one. The transition follows the updated cue, the mouth stays in sync and seeking through the reveal in reverse restores each frame. |

Use a fictional cast and synthetic dialogue in the public example. Keep the shaders and timing controls independent of the character design. Reuse the [acting controls](31-acting.md) and [director](32-director.md).

## Parallel work · Voices and release checks

- **Voice continuity.** Build a batch mode for one speaker's turns, with editable split points and a way to audition individual lines against the combined take. Use the [six-line café scene](examples/moon/AUDITION.md) to check that no word endings are cut and that replacing one line preserves the other five.
- **Local performance.** Benchmark the same script on CPU and an RTX 4070. Record model load time, warm inference time, generated audio duration, peak memory and model settings. Listen for changes in stress and timbre before choosing defaults.
- **Release checks.** Run the gallery and voice-bank smoke tests against the extracted ZIP on a clean runner. Check that offline films issue no network requests and that all referenced scripts, previews and credits are present. Keep model downloads optional.

## Later · Reuse the tools across graphics

1. **Materials and marks.** Draw one subject with paper, graphite, charcoal, watercolour and relief. Keep the camera and path fixed so that brush pressure, grain and lighting can be compared directly.
2. **Product and explainer scenes.** Use the same assembly for an interactive turntable, an exploded diagram and a narrated cut. Check part positions, callouts and chart proportions at key frames.
3. **Review across formats.** Generate landscape, square and portrait versions of the same shot. Report cropped subjects, unreadable labels and changes in palette or line weight alongside timestamped review notes.

Before expanding the gallery, test the next milestone on a second character and a different prop. A new performance should require changes to the script and scene data alone.
