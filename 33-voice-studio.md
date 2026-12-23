# Voice Studio

Turn a UTF-8 scene script into individual mono, 24 kHz, signed 16-bit PCM WAV files. [The command](render/voice-studio.py) runs offline on local recordings or local model files. Keep recordings, models, the Python environment and generated takes outside the repository.

This chapter is about dialogue between characters. For one narrator, with a choice of free, paid, local and recorded voices, see [38-voice-over.md](38-voice-over.md).

## Russian character dialogue

Read the [listening notes and six performance cues](examples/moon/AUDITION.md) for a comparison of the same exchange. Prefer a short audition using the intended language, emotional arc and pace before locking a voice.

### Qwen3-TTS VoiceDesign

The [VoiceDesign edition](examples/moon/voice-design.json) creates two original Russian voices from written descriptions. The model generates the speech locally. No recorded speaker, paid API, microphone or network connection is needed at synthesis time. Use the same Python environment as CustomVoice below, with the separate [1.7B VoiceDesign checkpoint](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign). Download the full model once before setting `HF_HUB_OFFLINE=1`.

```bash
hf download Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign --revision 5ecdb67327fd37bb2e042aab12ff7391903235d3 --local-dir /work/models/voice-design
python render/voice-studio.py examples/moon/voice-design.json /work/designed --models /work/models
node render/dialogue.mjs examples/moon/voice-design.json /work/designed /work/voice-design.js
```

Set `engine` to `qwen` and `model` to the relative checkpoint directory. Use exactly one of `design` (a description for VoiceDesign) and `speaker` (a preset for CustomVoice). The adapter checks the model type before loading weights. It appends any line-level `instruct` to the role description. The following fragment defines a role.

```json
{
  "engine": "qwen", "model": "voice-design", "seed": 817,
  "design": "Native Russian. Warm low baritone, slightly grainy. Crisp measured diction and dry humor."
}
```

Keep the description and seed stable while auditioning disconnected lines. Listen to all of one character's turns consecutively to detect changes of identity. An identical prompt can still yield different voices. Keep the approved audio bank for exact playback. For future episodes, Qwen documents a [separate reference-based workflow](https://github.com/QwenLM/Qwen3-TTS#voice-design-then-clone) using the Base model and a generated reference. This adapter implements text-only design and stock voices.

### Qwen3-TTS CustomVoice

The [alternate script](examples/moon/qwen.json) targets [Qwen3-TTS-12Hz-1.7B-CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice). Use the CustomVoice checkpoint with built-in speakers. The other Qwen checkpoints have different interfaces. The kit sends each turn as a separate Russian utterance and reuses the loaded model. It accepts a line-specific `instruct` and `seed`. Leave `delivery` at natural to hear the model's own inflection. Use plain Russian without Tera's plus signs.

In an isolated Python 3.11 environment, install a matching PyTorch and torchaudio pair. The CPU test used the following versions. For an NVIDIA workstation, install a compatible CUDA build of that pair from [PyTorch](https://pytorch.org/get-started/locally/) before installing the remaining dependencies. The adapter uses CUDA when available and otherwise selects CPU. Only the CPU path has been tested here.

```bash
python -m pip install torch==2.9.1 torchaudio==2.9.1
python -m pip install qwen-tts==0.1.1 numpy==2.3.5 praat-parselmouth==0.4.7
hf download Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice --revision 0c0e3051f131929182e2c023b9537f8b1c68adfe --local-dir /work/models/qwen
python render/voice-studio.py examples/moon/qwen.json /work/qwen-takes --models /work/models
node render/dialogue.mjs examples/moon/qwen.json /work/qwen-takes /work/voice-qwen.js
```

The one-time model download includes the speech tokenizer and takes about 4.52 GB. Keep both sets of weights in their original directory structure outside the repository. The local synthesis run needs no network. The tested session used `HF_HUB_OFFLINE=1`. The library printed optional FlashAttention and SoX warnings on Windows. The six CustomVoice lines completed with PyTorch SDPA. Each call is capped at 312 generated tokens for short dialogue. Split long turns and check the last word for truncation.

### TeraTTSv2 and Supertonic 3

[Coffee in orbit](examples/moon/script.json) uses [TeraTTSv2 by TeraSpace](https://huggingface.co/TeraSpace/TeraTTSv2) with the teacher sampler. Use one speaker per character, audition the plain delivery first and change the seed on individual takes. [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) provides another ten voices. Both use ONNX Runtime on CPU. The kit implements short Russian utterances and accepts model data without importing code from the model folders. The engine converts 44.1 kHz output to the dialogue clock at 24 kHz.

Download once in a Python 3.11 environment. Replace `/work` with a local folder. Install the Hugging Face CLI only for downloading. The first model command is sufficient to recreate the café.

```bash
python -m pip install numpy==2.4.6 praat-parselmouth==0.4.7 onnxruntime==1.32.0 huggingface_hub
hf download TeraSpace/TeraTTSv2 --revision 4c3bf2eb99c148cb657af10bd3bf717befb714c8 --local-dir /work/models/tera --include "models/*" "styles/ru_*/*" unicode_indexer.json "LICENSE*"
hf download Supertone/supertonic-3 --revision 3cadd1ee6394adea1bd021217a0e650ede09a323 --local-dir /work/models/supertonic --include "onnx/*" "voice_styles/*" LICENSE
python render/voice-studio.py examples/moon/script.json /work/takes --models /work/models
```

| Engine | Example role inside `voices` | Controls |
| --- | --- | --- |
| TeraTTSv2 | `{"engine":"tera","model":"tera","speaker":"ru_f1","sampler":"teacher","seed":1234}` | `ru_f1`, `ru_f2`, `ru_m1`, `ru_m5`. Omit sampler for distilled |
| Supertonic 3 | `{"engine":"supertonic","model":"supertonic","speaker":"M1","seed":1234}` | `F1`–`F5`, `M1`–`M5`. Eight denoising steps |
| Piper | `{"engine":"piper","model":"denis.onnx"}` | Legacy default for a single ONNX filename |

Use plain Russian in `spoken`. Spell out numbers and split long passages into short lines under 25 seconds each. The Tera adapter accepts `орб+ите` or `орби́те` for explicit stress. This adapter does not load RUAccent. The Supertonic adapter removes those stress marks. Check pronunciation by ear. Both render the entire line together. Add a separate take for a timed pause between sentences. `seed` defaults to 1234 for the two neural samplers. The delivery controls below apply additional effects after synthesis.

See the [TeraTTSv2 license](https://huggingface.co/TeraSpace/TeraTTSv2/blob/main/LICENSE), [upstream terms](https://huggingface.co/TeraSpace/TeraTTSv2/blob/main/LICENSE-OPENRAIL) and [Supertonic license](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). For commercial products incorporating the Tera model, include a visible acknowledgement in the product description with a link to the model. Text-to-speech powered by [TeraTTSv2 by TeraSpace](https://huggingface.co/TeraSpace/TeraTTSv2). The kit bundles no model weights.

Run `python render/test/voice-studio.test.py` for processing checks. Set the environment variable `MK_VOICE_MODELS` to the parent of both model folders to include CPU inference and repeatability checks.

## Recordings and Piper

Save the following as `script.json` in a working folder. Put an authorized recording called `take.wav` alongside it. The example uses that recording for the first line and a local eSpeak-based Piper model for the second.

```json
{
  "voices": {
    "guest": {},
    "barista": { "model": "denis.onnx", "pitch": 144, "formant": 1.04, "range": 0.75, "robot": 0.32 }
  },
  "lines": [
    { "who": "guest", "text": "А кофе где?", "source": "take.wav", "file": "0.wav" },
    { "who": "barista", "text": "Уже на орбите.", "spoken": "Уже́ на орби́те.", "file": "1.wav",
      "delivery": "deadpan", "reaction": "chuckle", "tempo": 0.94 }
  ]
}
```

With a dedicated Python environment active, run these commands from the kit root. Installation needs access to a package index unless you have the wheels locally. The script does not fetch models.

```bash
python -m pip install numpy==2.4.6 praat-parselmouth==0.4.7 piper-tts==1.9.1
python render/voice-studio.py /work/scene/script.json /work/takes --models /work/models
python render/test/voice-studio.test.py
```

Tested with Python 3.11. Omit Piper when every line uses a recording. The tests synthesize a tone in a temporary directory and need no voice models. For each Piper voice, place the ONNX file and companion JSON together, e.g. `denis.onnx` and `denis.onnx.json`. Set `model` to the actual local filename. Only models configured with `phoneme_type: espeak` are accepted so no extra text-processing models are fetched.

## Direct the read

Each line needs a role in `who`, its caption in `text`, and a unique WAV basename in `file`. Use `source` on a line to process a local recording relative to the script directory. Otherwise provide `model` relative to the models directory and optional `speaker_id` for multi-speaker models. Without `--models`, the script directory is used. Absolute paths and parent traversal are rejected for these input fields.

Line settings override the matching entry in `voices`. Omitting the entire voices table enables two example presets, `lika` with `dmitri.onnx` and `tiko` with `denis.onnx`. Use an empty object as the voice settings to keep a recording's original pitch and speed.

| Setting | Default | Direction |
| --- | --- | --- |
| `spoken` | `text` | For synthesis only. Guide pronunciation with punctuation, expanded abbreviations or a combining acute accent on a stressed Russian vowel. Keep the written caption clean. |
| `delivery` | `natural` | `ask` lifts the last voiced part of each sentence. `bright` raises the pitch slightly. `surprised` widens the contour. `deadpan` flattens it. `whisper` mixes a little speech with noise shaped by its spectrum. |
| `tempo` | 1 | 0.6–1.6. Larger values speak faster. This also changes the length of a user recording. |
| `pitch` | 0 | Target median in Hz, up to 380 before delivery adjustments. Zero uses the source median. |
| `formant`, `range` | 1 | Resonance ratio 0.75–1.35 and pitch excursion ratio 0.25–1.75. Start with small changes. |
| `robot` | 0 | Blend short reflections and amplitude modulation, 0–1. |
| `gap_ms` | 205 | Gap between Piper sentence chunks, 0–2000 ms. Recorded pauses stay in the take. |
| `reaction` | `none` | Prefix a quiet synthetic `sigh` (490 ms) or `chuckle` (370 ms), then an 80 ms gap. |
| `seed` | Line index | Nonnegative integer for the procedural breath and whisper noise. |

Whispers and reactions are sound-design approximations. The processor changes intonation and resonance without cloning a performer. Listen for stressed syllables, natural pauses and softened consonants before locking the edit. The trims, mono conversion, fades, level adjustment and 48 ms silent handles apply to recordings too. Preserve the originals.

## Use the takes

The command prints a JSON array with each WAV name, duration in seconds and sample count. Use the actual durations to set cue times. Piper and Praat can vary slightly across runs, so keep the selected takes fixed for all preview and render workers. Never synthesize in the frame loop. An existing output requires a new name or explicit `--replace`. A script cannot replace its own source recordings.

## Credits for the Piper voices

[The Piper commercial-use guide](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) identifies eligible model versions by their training chain. The two example presets use current [Denis](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/denis/medium/MODEL_CARD) and [Dmitri](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/dmitri/medium/MODEL_CARD) voices, both using CC0 Russian datasets. Denis uses the CC0 rdh base. Check your model cards before distribution because older versions share these names.

Retain this credit with the example dialogue. Russian speech synthesized locally with Piper, with pitch, formant, timing and timbre edits. Dmitri descends from hifi_tts_92, trained on the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/), NVIDIA Corporation, Bakhturina, Lavrukhin, Ginsburg and Zhang (2021), reader 92 Cori Samuel, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
