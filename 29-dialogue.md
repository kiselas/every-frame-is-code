# Talking characters

Open [Cloud storage](examples/dialogue/film.html) in Chrome. Press **▶ Слушать** to hear Nika and Beep. Drag the time slider to inspect a pose. **Аа** toggles the Russian captions. The offline example needs a WebGL-capable browser and shares a single audio clock with the animation.

## Replace a line

1. Click **Озвучка**, pick a line, edit its subtitle and choose a short recording of one speaker. Use a clean take with little silence at either end. The demo accepts 0.5–15 seconds. The subtitle field only changes text.
2. Click **Применить**. The browser decodes the file locally, estimates the mouth movements and retimes the replies and water sounds. The short plays from just before the new line.
3. To keep the edit, open **Озвучка** again and click **Скачать voice.js**. Place the file in a copy of the demo in place of its original voice bank. Keep the matching runtime paths. The download contains the spoken audio and caption text. Use recordings that can be shared with the intended audience.

The HTML example stages a scripted exchange. Its four cues have dedicated camera, gesture and effect timing. A new story can use any number of lines in the runtime. Rewrite the four scene-specific cues in [booth.js](examples/dialogue/booth.js) when changing the order or number of turns.

## How to stage a conversation

Plan the information the listener receives. Write the reaction before choosing camera cuts. In the [shot plan](examples/dialogue/SCRIPT.md) the robot gestures at the cloud. The water drop gets a shared wide shot. The host checks the ceiling before asking a question. The antenna falls on the answer. These choices separate what the voice controls from what the animator directs.

For block characters, a flat face still needs several independent channels. Point the pupils, turn the head about its neck, move the brows, blink on a change of thought and let one hand carry an accent. Save a silhouette change for a real turn in the exchange. Check both partners with the sound off. Then listen with the captions hidden. A listener should remain engaged through the other person's last syllable.

## Build from audio

[script.json](examples/dialogue/script.json) names the four local recordings. Each gap is measured from the preceding line's end. The first gap is the lead-in. Each drop has a zero-based line index and a delay from its end. Keep the pause long enough to hear the splash.

```bash
node render/dialogue.mjs examples/dialogue/script.json takes/ out-voice.js
node render/voice-track.mjs takes/0.wav mouth.json
node render/voice-track.mjs takes/0.wav mouth.json --edits closures.json
node render/voice-track.mjs aligned.json mouth.json
```

The first command calls FFmpeg locally for each take. It mixes a 24 kHz mono WAV, adds the drop sounds after analysis and writes a script containing the cues and audio. Use a separate input folder for recordings. The remaining commands generate an individual track for inspection or use in another project.

- [SpeechTrack](runtime/speech.js) measures 20 ms frames, gates silence and compares six frequency bands. The B–F shapes estimate teeth, open vowels and rounded lips. X is rest. This approach responds to any language and depends on recording quality. It does not recognize words.
- For an external alignment use a Rhubarb JSON file with `mouthCues`. For Russian, [Rhubarb](https://github.com/DanielSWolf/rhubarb-lip-sync#recognizers) offers a phonetic recognizer. Pass `--rhubarb aligned.json` or put `"rhubarb":"aligned.json"` on the script line, relative to the script. Timing must match the recording.
- Use `edits` on a line to replace individual intervals. For example, `[{"start":0.41,"end":0.49,"value":"A"}]` closes the lips at a measured /p/, /b/ or /m/. An edits file uses this same array. Times are local to the take, in seconds. Use sorted, non-overlapping intervals. Check at output speed before adjusting individual consonants.

## Reuse the actors

Load Three.js, speech.js, dialogue.js and puppets.js before the voice bank. For the original rigs use the following inside a Three.js scene with lighting.

```js
const kit = Puppets.kit(THREE);
const host = kit.actor(scene, 'host', -2.67);
const bot = kit.actor(scene, 'bot', 2.57);
const cast = Dialogue.cast(VoiceBank.takes);
function pose(t) {
  const cue = cast.at(t);
  const a = cue.actor('nika'), b = cue.actor('beep');
  host({...a, yaw:.55, look:.78, right:.65*a.emphasis,
        blink:Puppets.blink(t,[1.1,3.8])});
  bot({...b, yaw:-.54, look:-.8, lift:.06*b.emphasis,
       tilt:b.listening?.4:0});
}
```

`cast.at(t)` provides the current line, caption and each actor's mouth, speaking state, listening state and normalized progress. The two-link arm solver keeps upper and lower arm lengths fixed and clamps unreachable targets. Supply gesture strength as `left` and `right` in 0–1. Head yaw, pitch and roll use radians. Strip the rig away and the same mouth cues can drive a sprite sheet, SVG or other face by calling `SpeechTrack.at(track, seconds)`.

## Export

```bash
node runtime/inline.mjs examples/dialogue/film.html cloud.html
node render/render.mjs cloud.html cloud.mp4 --workers 2
node render/still.mjs "cloud.html?clean" stills/ 1.2 3.8 5.3 6.7 9
node --test runtime/test/speech.test.mjs runtime/test/dialogue.test.mjs
node render/test/dialogue.check.mjs cloud.html
```

Use `?clean` for a caption-free version. The browser test plays the scene, checks that rewinding restores the same pose and replaces the first voice in memory. Keep the [voice and software credits](examples/dialogue/CREDITS.md) with the portable file and rendered adaptations.

## References to study

| Reference | What to watch or inspect |
|---|---|
| [BlockReel films](https://viniciusnoetzold.github.io/mine-blockreel-skill/) · [source](https://github.com/ViniciusNoetzold/mine-blockreel-skill) | Staging and camera work for block actors. Follow the eye line across a cut. |
| [Claude Animation Base](https://github.com/JohnHeibel/ClaudeAnimationBase) · [animated expression sheet](https://github.com/JohnHeibel/ClaudeAnimationBase/blob/main/docs/emotions.webp) | How changes in posture and timing distinguish emotions on a minimal face. |
| [Rig Motion](https://github.com/TheAstrayDev/rig-motion-skill) | Plan the attitude of the character and the physical consequences of a gesture. |
| [3D Animator](https://github.com/studioigor/3d-animator-skill) | Voice plus transcript, Russian pronunciation rules, head curves and tests for closed lips. |
| [TalkingHead](https://github.com/met4citizen/TalkingHead) | Real-time conversations, gaze and gestures on a 3D avatar. |
| [Wawa Lipsync](https://github.com/wass08/wawa-lipsync) · [live demo](https://wawa-lipsync.wawasensei.dev/) | Live audio analysis as an option for interactive characters. |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Discrete mouth shapes, phonetic recognition and portable timestamped JSON. |
