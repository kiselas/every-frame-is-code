# Direct a two-person conversation

Start with [Coffee in orbit](examples/moon/film.html) in a WebGL-enabled browser. The film works offline with six prepared Russian lines. The two actors are staged behind a counter. The cup, sound cue and glances are timed relative to the barista's reply.

## Edit in the browser

1. Open **Студия → Герои**. Select a role, then a character, outfit, accessory and temperament. The casting preview isolates that actor. **Проба** plays their first line in context. The two role IDs stay fixed when the designs change.
2. In **Режиссура и звук**, select a line. Choose **Игра** for the speaker and **Слушатель** for the other actor. **План** can stay automatic or hold a two-shot, speaker or listener. **Пауза до** is measured in seconds. Put **Взлёт чашки** on one reply and leave room for the launch before the next line.
3. Duplicate a line to insert a new one. Replace its audio with a local recording and change its caption. Editing text, casting or changing the speaker keeps the existing audio. The editor rebuilds the mouth cues from the PCM, offsets later lines and schedules the cuts again. Use short takes. The browser keeps the project in memory.
4. Save before closing. A standalone file downloads an editable HTML copy. The source page with external scripts downloads a new `voice.js` to place in a copy of the scene. The saved project embeds the speech. Review what you include before sharing it.

## Direct another scene

Load `speech.js`, `dialogue.js`, `acting.js`, then `director.js` from [runtime](runtime/). Use [Puppets](30-character-factory.md) or your own rig that understands [Acting](31-acting.md). Plan once, then evaluate the same timeline on every seek.

```js
const film = Director.plan(VoiceBank, ['lika','tiko'], {
  lika: {intensity: 1.1, smile: .28},
  tiko: {intensity: .74, pitch: -.045}
});
window.__shots = film.shots;
function poseAt(t) {
  const beat = film.at(t);
  guest(beat.actor('lika'));
  server(beat.actor('tiko'));
  aimCamera(beat.shot.target, beat.progress);
  return beat.caption;
}
```

The two IDs name the left and right actors. Each beat includes the current line, caption and camera target. A target is an actor ID or `wide`. Progress eases from 0 to 1 within the shot. Profile pitch here is a **head rotation** in radians. Voice pitch in the script is in Hz.

| Line field | Meaning |
| --- | --- |
| `who`, `text`, `gap`, `file` | Speaker ID, caption, pause before this line in seconds and audio filename for [dialogue.mjs](render/dialogue.mjs) |
| `acting`, `react` | Independent gesture names from `Acting.names`. Omit or use `auto` for delivery and punctuation rules |
| `shot` | `auto`, `wide`, `speaker` or `listener` |
| `action` | Signals a visual event. The café interprets `launch` at the end of one take. Other sets implement their own effects |
| `delivery`, `reaction` | Voice processing. A sound like `chuckle` is separate from the silent listener's `react` |

Automatic direction starts wide, favours the speaker, inserts a listener shot during lines of at least 3.8 seconds and returns wide in long pauses. Adjacent shots with the same target merge. Explicit angles can force quick cuts. The acting envelope includes a short lead-in and release, and the listener responds slightly later. The recorded mouth shape stays authoritative. Check close-ups, prop contact and sight lines in your actual set. This planner uses timing and authored cues, without semantic analysis or overlapping dialogue.

## Build a copy

Run from the kit root after installing the [render dependencies](render/README.md). To use new voices, follow [Voice Studio](33-voice-studio.md), put the models and takes outside the project and run the first two commands on your scene copy. Skip those two commands for the supplied dialogue.

```bash
python render/voice-studio.py examples/moon/script.json /work/takes --models /work/models
node render/dialogue.mjs examples/moon/script.json /work/takes examples/moon/voice.js
node runtime/inline.mjs examples/moon/film.html /work/orbit.html
node render/render.mjs /work/orbit.html /work/orbit.mp4 --workers 2
```

Pass a saved HTML copy to the same renderer to export your edit. Keep the [credits](examples/moon/CREDITS.md) with the export. For verification, run `node --test runtime/test/director.test.mjs` and `node render/test/moon.check.mjs` from the kit root.
