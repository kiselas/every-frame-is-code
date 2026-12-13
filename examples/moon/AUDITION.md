# Russian voice audition · Coffee in orbit

Three finished performances of one six-line dialogue are included. Keep [script.json](script.json) and `voice.js` together for TeraTTSv2. [qwen.json](qwen.json) and `voice-qwen.js` hold the Qwen3-TTS CustomVoice take. [voice-design.json](voice-design.json) and `voice-design.js` hold the text-designed characters. Each JS file includes the rendered mix, captions, timing and mouth shapes. Playback requires neither weights nor Python.

For the VoiceDesign edition, use `voice-design.js` in the same script slot and credit [Qwen VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign). The provided script supports separate per-line takes. The approved audio used a continuity pass. We synthesized each character's three turns in a single call, then cut inside silent gaps. The two exact texts, seeds and measured cut times in seconds are below. On regeneration, find the actual gaps again before splitting.

| Role | Spoken text | Seed | Splits | Output files |
| --- | --- | --- | --- | --- |
| Lika | Один капучино, пожалуйста... Без сахара. И без гравитации... Эй! А кофе где? | 431 | 2.10, 5.51 | 0.wav, 2.wav, 4.wav |
| Tiko | С сахаром?.. Как скажете!.. Уже на орбите. | 817 | 1.16, 2.56 | 1.wav, 3.wav, 5.wav |

To hear Qwen, make a sibling copy of the `moon` directory under `examples` and change the `src` of the script with `id="voices"` from `voice.js` to `voice-qwen.js` in the copy. Update the voice credit in the copy to [Qwen3-TTS CustomVoice, Serena and Ryan](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice). Open the copy in Chrome. The director reads the new timings automatically. For a fresh synthesis see [Voice Studio](../../33-voice-studio.md).

## What we heard on 13 December 2026

These are listening notes from this scene. The script and gaps stayed fixed. Voices, prompts, stress marks, pitch processing and seeds varied. This compares finished performances, not model quality in isolation.

| Take | Where it worked or failed | Production choice |
| --- | --- | --- |
| Qwen3-TTS 1.7B VoiceDesign | First pass with fixed seeds still changed Lika's tone on “Без сахара” and Tiko nearly whispered “Как скажете!”. Grouping lines by role kept the voices more consistent. | For a short scene, try a connected performance per role. Keep the approved audio and re-time camera and acting from its actual duration. |
| Qwen3-TTS 1.7B CustomVoice · Serena / Ryan | Clear rise on “С сахаром?”, audible intake of breath in “Эй! А кофе где?”, a small laugh after the last word. Lika's tone changes appreciably between the order and the surprise. | Audition first for a character comedy. Listen to the full exchange to check identity and extra sounds. Keep the final laugh in the timed audio. |
| TeraTTSv2 · ru_f1 / ru_m5 · teacher | Good separation between the two requests, with a more restrained ending. Explicit stress worked on “гравитации” and “орбите”. | Keep the original edition for controlled stress and short, precise lines. Only the sugar question uses the additional pitch lift. |
| Supertonic 3 · F2 / M1 | Our take sounded like “скажите” in place of “скажете”. | Check vowels and stress by ear before committing. |
| Piper · Dmitri / Denis | Raising the male voice for Lika, adding modulation and synthesizing a laugh made the processing conspicuous. | Keep for compatibility. Start by casting a voice close to the role. |

## Direct the six beats

| Dialogue | Intent | Qwen seed |
| --- | --- | --- |
| Один капучино, пожалуйста. | Casual order, friendly and polite | 1234 |
| С сахаром? | One short question with rising intonation | 333 |
| Без сахара. И без гравитации. | Pause, then catch the listener off guard | 1234 |
| Как скажете! | Agree with an amused smile | 333 |
| Эй! А кофе где? | Realize the cup has disappeared | 99 |
| Уже на орбите. | Matter-of-fact punchline with a tiny smile | 1234 |

Direct one turn at a time. Give the model the speaker's intention, the pause or accent, and the degree of emotion. Keep camera instructions out of the voice prompt. Start with natural delivery and no pitch or character effects. Audition alternate seeds only for the lines that need them. Compare single lines first, then play the dialogue straight through. Check endings, laughter, breaths and continuity before adjusting the pauses or freezing the staging.

## Timing

On a Ryzen 7 8845HS, six CPU threads, bfloat16, PyTorch 2.9.1 CPU, the six Qwen calls took about 151 seconds in total, including the first load. The first call took 61.7 seconds. Later calls took 9.0–25.6 seconds each. The 12.54 seconds of processed takes plus pauses and final hold produced 18.90 seconds at 30 fps (567 frames). The Tera edition is 16.83 seconds. The CUDA path was not benchmarked. Hardware or version changes can change delivery even with the same seed. Keep the baked bank to preserve the performance.
