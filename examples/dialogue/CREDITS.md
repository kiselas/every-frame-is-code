# Cloud storage credits

The story, booth, geometry, characters, gestures, dialogue timing and procedural water effects were created for Motion Kit. The original host and desk robot share no character assets with the reference projects.

## Software

[Three.js 0.160.1](https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js), copyright © 2010–2023 Three.js authors, distributed with its [MIT license](../../runtime/vendor/three-0.160.1/LICENSE). The offline copy is unchanged. Its SHA-256 digest is `170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa`.

## Voices

The four Russian lines were synthesized locally with [Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) and edited for pitch, formants, timing and character. The demo embeds the resulting mix. The speech models are separate from this distribution.

- Nika uses [Dmitri medium](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/dmitri/medium/MODEL_CARD). Her voice was raised and retimed in Praat, with a formant shift of 1.165 and a median of 220 Hz.
- Beep uses [Denis medium](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/denis/medium/MODEL_CARD). His delivery uses a formant shift of 1.07, a median of 157 Hz, a narrower pitch range, short reflections and amplitude modulation.
- The Russian datasets are CC0. The Dmitri model descends from the hifi_tts_92 base trained on the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/), NVIDIA Corporation, Bakhturina, Lavrukhin, Ginsburg and Zhang (2021), reader 92 Cori Samuel, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep this credit with the example audio or adaptations of it.
