# Coffee in orbit

The [VoiceDesign edition](voice-design.json) uses [Qwen3-TTS-12Hz-1.7B-VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) by Qwen. Both original character voices were generated from written descriptions. No reference recordings were supplied.

The alternate [CustomVoice edition](qwen.json) uses [Qwen3-TTS-12Hz-1.7B-CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) by Qwen. Serena and Ryan are built-in synthetic voices. [Audition notes](AUDITION.md) cover both editions.

The story, two original characters, wardrobe, café, sky, cup, score cues and animation were created for Motion Kit. The [script](script.json) lists the speech settings. The camera, gestures and cup read the same clock as the recorded dialogue.

[Three.js 0.160.1](https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js) © 2010–2023 Three.js authors, [MIT](../../runtime/vendor/three-0.160.1/LICENSE). The offline HTML includes the license.

Text-to-speech powered by [TeraTTSv2 by TeraSpace](https://huggingface.co/TeraSpace/TeraTTSv2). Lika uses the Russian ru_f1 voice. Tiko uses ru_m5, with a pitch lift for the question. The teacher sampler ran locally on CPU. The script specifies stress, takes and performance cues. The film includes generated audio only. See [model terms](https://huggingface.co/TeraSpace/TeraTTSv2/blob/main/LICENSE) and [Voice Studio](../../33-voice-studio.md) for reproduction.
