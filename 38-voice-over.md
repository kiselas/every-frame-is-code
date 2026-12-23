# Voice-over: pick a voice

One script, any voice. A free online voice, a service with your own key, a model on your computer, a recording of yourself, or no voice at all: each gives the same three files, so a film can change its voice without being redone.

```bash
node render/voice.mjs --engines                  # what you can pick from, and what is ready on this computer
node render/voice.mjs --use gemini               # make one the default for new films
node render/voice.mjs voice.txt out/voice        # voice.wav + the time of every word + subtitle groups
```

## Which one

| You want | Engine | Needs | The text goes to |
| --- | --- | --- | --- |
| To hear something now, for free | `edge` | `pip install -U edge-tts`, internet | Microsoft |
| A good voice for a release, cheaply | `gemini` | `GEMINI_API_KEY` | Google |
| Your cloned voice, or a large voice library | `elevenlabs` | `ELEVENLABS_API_KEY` | ElevenLabs |
| Russian voices with control of the stress | `yandex` | `YANDEX_API_KEY` | Yandex |
| One key for several speech models | `openrouter` | `OPENROUTER_KEY` | OpenRouter |
| A provider or a local server with an OpenAI-style API | `server` | `VOICE_SERVER_URL`, a token if it asks for one | the address you give |
| Nothing leaves the computer, any CPU | `piper` | about 60 MB per voice | nowhere |
| Nothing leaves the computer, better sound | `supertonic`, `tera` (Russian) | the model, ONNX Runtime | nowhere |
| Nothing leaves the computer, the most expression | `qwen` | about 4.5 GB, a graphics card helps | nowhere |
| Your own voice | `recording` | an audio file | nowhere, unless you choose `--align whisper` |
| Subtitles and music only | `none` | nothing | nowhere |

Not sure? Start with `none` to see the film, then compare voices on your own script:

```bash
node render/voice-audition.mjs voice.txt --engines edge,gemini,piper      # one sample per engine, matched in loudness
node render/voice-audition.mjs voice.txt --engine gemini --voices Kore,Charon,Algieba
```

**For an agent.** Run `--engines --json` before proposing a voice. Name two or three options that fit (ready ones first), say what each costs and where the text goes, and let the person choose. Never ask for a key in the chat: the person puts it into `.env`. Say the estimate before a paid run.

## Keys

Copy `.env.example` to `.env` and fill in the lines you need. The file is ignored by git. A key is sent only to its own service, in a header, and is never printed or cached.

Two guards stop a run before anything is sent:

- `--max-cost 0.25`: for the engines with a known price (`gemini`, `openrouter`), in dollars.
- `--max-chars 5000`: for the engines billed by a plan or by credits (`elevenlabs`, `yandex`, `server`).

Every sentence is cached, so a changed sentence is the only one paid for again. A ledger is kept in `<out>.cache/spend.json`.

Gemini costs about 1.5 cents a minute of speech with `gemini-3.8-flash-tts`; its price list doubles on 1 January 2027, and the estimate follows it. OpenAI turns its speech endpoint models off on 6 January 2027, so there is no separate engine for them; `server` still speaks that format for everyone else who does.

## In a film

The voice is one block of `spec.json` (37 §The spec):

```json
"voice": { "engine": "gemini", "profile": "documentary", "file": "voice.txt", "fit": 58 }
"voice": { "engine": "elevenlabs", "voice": "Name in your account", "file": "voice.txt" }
"voice": { "engine": "piper", "voice": "ru_RU-dmitri-medium", "file": "voice.txt" }
"voice": { "recording": "voice.wav", "file": "voice.txt" }
"voice": { "engine": "none", "file": "voice.txt" }
```

```bash
node render/new.mjs my-film --genre one-number --engine piper
node render/make.mjs videos/my-film/spec.json --draft --engine none       # try another voice without editing the spec
```

The shots are tied to words, not to seconds, so cuts, stamps and subtitles follow the new voice by themselves. The length changes with it: read the lint again after a change. `none` keeps the music at its full level, because nobody speaks over it.

## Your own voice

1. Write `voice.txt`, one paragraph per phrase, and read it aloud. A phone in a quiet room with curtains is enough. Leave a second of silence at both ends, pause between paragraphs, and repeat a failed sentence only after cutting the bad take out.
2. `node render/voice.mjs voice.txt out/voice --recording take.wav`, or `"recording": "take.wav"` in the spec.

The take stays whole: your pace, breaths and room. Only the ends are trimmed. `--fit` shortens long pauses first and speeds the speech up last.

If you spoke freely and there is no script yet, make one from the recording. A pause after a sentence starts a new paragraph:

```bash
node render/voice.mjs --transcribe take.wav voice.txt
```

Clone or imitate a voice only with the consent of the person it belongs to, and label synthetic speech where the platform asks for it.

## On this computer

Point `VOICE_MODELS` at a folder with the models and, if the packages live in their own environment, `VOICE_PYTHON` at its python.

```bash
python -m pip install numpy praat-parselmouth piper-tts faster-whisper
python -m piper_tts.download_voices ru_RU-dmitri-medium en_US-lessac-medium --download-dir /work/models
```

`supertonic`, `tera` and `qwen` expect folders of the same names inside `VOICE_MODELS` (Qwen: the CustomVoice checkpoint, `--model` names another folder). [Voice Studio](33-voice-studio.md) has the download commands, the licences and the acting controls for dialogue. Check the licence of each Piper voice before a commercial release.

## When was every word said

`edge`, `elevenlabs` and `none` know it. For the others the time is worked out from the sound:

| `--align` | How | Error of a word's start, measured on a 13 s Russian sample |
| --- | --- | --- |
| `local` (default when installed) | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) on this computer; `WHISPER_MODEL` picks the size, `small` by default | about 0.12 s on average, 0.27 s at worst, with the `base` model |
| `letters` (default otherwise) | words are spread by length between the pauses of the sound, and marked `approx` | about 0.07 s on clean synthetic speech; 0.1 s, up to 0.6 s, on a noisy recording |
| `whisper` (default for `openrouter`) | a transcription by OpenRouter, paid, the audio is sent there | not measured here |

`letters` is good for clean speech with clear punctuation. It cannot notice that a recording differs from its script; a recognizer can, and stops the run. Install one for recordings.

## Text that sounds right

- Numbers, years and abbreviations as words. `supertonic`, `tera` and many small models refuse digits.
- A plus before a stressed Russian vowel (`з+амок`) goes to `yandex` and `tera`; the others and the subtitles get the word without it, so one script serves all.
- The way to speak goes into `--style`, never into the text: Gemini reads directions aloud. Yandex takes one of its own words there (`neutral`, `good`, `whisper`, by the voice).
- A sentence of the local models must fit into 25 seconds.

## Pitfalls

- **Edge drops requests.** The service is free and not an official API. A failed sentence is tried again; a 403 means an old `edge-tts`. For a commercial release take another engine.
- **A service refuses the network, not the key.** Some services close whole countries or company networks: the message then speaks of a policy or a region (`403`, `451`). Another key will not help; take an engine that is open to you, or a local one.
- **A loud room.** Silence in a recording is measured against its loudest moment, but constant noise still hides short pauses. Record again rather than repair.
- **ElevenLabs speed** is limited to 0.7–1.2 by the service; `gemini` and `openrouter` ignore `--rate`: ask for a pace in `--style` or use `--fit`.

## Adding an engine

One entry in `ENGINES` of [voice-engines.mjs](render/voice-engines.mjs): what it needs, what it costs, and a `speak(text, options)` that returns the sound. The cache, the guards, word times, pauses, fitting, subtitles, the menu and the audition come with it. Add a case with a fake network to `runtime/test/voice.test.mjs`.
