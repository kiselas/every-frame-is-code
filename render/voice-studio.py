"""Offline dialogue takes. See 33-voice-studio.md for the JSON format."""
import argparse
from contextlib import redirect_stdout
import json
import math
from pathlib import Path
import re
import unicodedata
import sys
import time
import wave

import numpy as np
import parselmouth as pm
from parselmouth.praat import call

RATE = 24000
# Median pitch multiplier and intonation range multiplier.
DELIVERIES = {
    "natural": (1, 1), "ask": (1.05, 1.15), "bright": (1.035, 1.12),
    "surprised": (1.12, 1.26), "deadpan": (.975, .63), "whisper": (1, 1),
}
# The languages of Qwen3-TTS, by the code used in a script. Supertonic takes the code itself, Tera speaks Russian only.
LANGUAGES = dict(ru="Russian", en="English", zh="Chinese", ja="Japanese", ko="Korean", de="German",
                 fr="French", pt="Portuguese", es="Spanish", it="Italian")
ROLES = {
    "lika": dict(model="dmitri.onnx", pitch=213, formant=1.135, range=1.17),
    "tiko": dict(model="denis.onnx", pitch=144, formant=1.04, range=.75, robot=.32),
}


def number(options, name, default, low, high):
    value = float(options.get(name, default))
    if not low <= value <= high:
        raise ValueError(f"{name} must be in [{low}, {high}]")
    return value


def local(base, name):
    """Paths are local and relative to their declared root."""
    path = Path(name)
    if path.anchor or ".." in path.parts:
        raise ValueError(f"expected a relative local path: {name}")
    path = (base / path).resolve(strict=True)
    if not path.is_relative_to(base.resolve()) or not path.is_file():
        raise ValueError(f"invalid input: {name}")
    return path


def tagged_speech(text, engine, language="ru"):
    """Keep caption spelling independent of explicit Russian stress in the take."""
    text = unicodedata.normalize("NFC", text.strip())
    text = text.translate(str.maketrans({"—": "-", "–": "-", "…": "...", "«": '"', "»": '"'}))
    if not text or any(c in text for c in "<>") or any(c.isdigit() for c in text):
        raise ValueError("use plain speech and spell out numbers in spoken")
    text = re.sub(r"([аеёиоуыэюя])\u0301", r"+\1", text, flags=re.I)
    if engine == "supertonic":
        text = text.replace("+", "")
    return unicodedata.normalize("NFKD", f"<{language}>{text}</{language}>")


def neural_take(voice, models, cache):
    """Single short RU utterance. Only model data is loaded, never remote Python."""
    import onnxruntime as ort
    tera = voice["engine"] == "tera"
    base = Path(voice["model"])
    graphs = base / ("models" if tera else "onnx")
    index = local(models, (base if tera else graphs) / "unicode_indexer.json")
    if index not in cache:
        cache[index] = json.loads(index.read_text(encoding="utf-8"))
    vocab = cache[index]

    def encode(text):
        ids = [vocab[ord(c)] if ord(c) < len(vocab) else -1 for c in text]
        if min(ids) < 0:
            raise ValueError(f"unsupported speech character {text[ids.index(min(ids))]!r}")
        return dict(text_ids=np.asarray([ids], np.int64),
                    text_mask=np.ones((1, 1, len(ids)), np.float32))

    def infer(name, **inputs):
        path = local(models, graphs / (name + ".onnx"))
        if path not in cache:
            settings = ort.SessionOptions()
            settings.intra_op_num_threads = 4
            settings.add_session_config_entry("session.intra_op.allow_spinning", "0")
            cache[path] = ort.InferenceSession(str(path), settings, providers=["CPUExecutionProvider"])
        return cache[path].run(None, inputs)[0]

    speaker = voice["speaker"]
    if tera:
        folder = base / "styles" / speaker
        ttl, dp = (np.load(local(models, folder / f"style_{key}.npy"),
                           allow_pickle=False).astype(np.float32) for key in ("ttl", "dp"))
    else:
        path = local(models, base / "voice_styles" / (speaker + ".json"))
        styles = json.loads(path.read_text(encoding="utf-8"))
        ttl, dp = (np.asarray(styles["style_" + key]["data"], np.float32) for key in ("ttl", "dp"))
    text = tagged_speech(voice.get("spoken", voice["text"]), voice["engine"], voice.get("language", "ru"))
    tokens = encode(text)
    prediction = infer("duration_predictor", **encode(text.replace("+", "")), style_dp=dp)
    seconds = float(prediction.item()) / voice["tempo"] / (1.05 if tera else 1)
    if not 0 < seconds <= 25:
        raise ValueError("split long speech into shorter takes (up to 25 seconds each)")
    frames = math.ceil(seconds * 44100 / 3072)
    latent = np.random.default_rng(voice.get("seed", 1234)).standard_normal((1,144,frames)).astype(np.float32)
    inputs = dict(text_emb=infer("text_encoder", **tokens, style_ttl=ttl),
                  style_ttl=ttl, text_mask=tokens["text_mask"],
                  latent_mask=np.ones((1,1,frames), np.float32))
    if tera:
        graph = "sampler_teacher_8step" if voice.get("sampler") == "teacher" else "sampler_distilled_cfg3_8step"
        latent = infer(graph, initial_latent=latent, guidance=np.array([3], np.float32), **inputs)
    else:
        for i in range(8):
            latent = infer("vector_estimator", noisy_latent=latent, **inputs,
                           current_step=np.array([i], np.float32), total_step=np.array([8], np.float32))
    pcm = infer("vocoder", latent=latent).reshape(-1)[:round(seconds*44100)]
    return pm.Sound(pcm, 44100)


def qwen_take(voice, models, cache):
    """Run a local Qwen take, either a stock speaker or a text-designed voice."""
    config = local(models, Path(voice["model"]) / "config.json")
    folder = config.parent
    kind = "voice_design" if "design" in voice else "custom_voice"
    if json.loads(config.read_text(encoding="utf-8-sig")).get("tts_model_type") != kind:
        raise ValueError(f"{voice['model']} must contain a Qwen {kind} checkpoint")
    for subdir in ("", "speech_tokenizer"):
        local(models, folder.relative_to(models.resolve()) / subdir / "model.safetensors")
    import torch

    if folder not in cache:
        # The package prints an attention backend banner. Keep the CLI's JSON clean.
        with redirect_stdout(sys.stderr):
            from qwen_tts import Qwen3TTSModel
        device = "cuda:0" if torch.cuda.is_available() else "cpu"
        if device == "cpu":
            torch.set_num_threads(min(6, torch.get_num_threads()))
        dtype = torch.float16 if device != "cpu" and not torch.cuda.is_bf16_supported() else torch.bfloat16
        print(f"Qwen {kind} on {device}, {dtype}", file=sys.stderr, flush=True)
        with redirect_stdout(sys.stderr):
            cache[folder] = Qwen3TTSModel.from_pretrained(
                str(folder), device_map=device, dtype=dtype, attn_implementation="sdpa",
                local_files_only=True)
    torch.manual_seed(voice.get("seed", 1234))
    with torch.inference_mode(), redirect_stdout(sys.stderr):
        args = dict(text=voice.get("spoken", voice["text"]), language=LANGUAGES[voice.get("language", "ru")],
                    instruct=voice.get("instruct", ""), max_new_tokens=312)
        if kind == "voice_design":
            args["instruct"] = (voice["design"].strip() + " " + args["instruct"]).strip()
            takes, hz = cache[folder].generate_voice_design(**args)
        else:
            takes, hz = cache[folder].generate_custom_voice(speaker=voice["speaker"], **args)
    return pm.Sound(takes[0], hz)


def utterances(line, voice, folder, models, cache):
    if "source" in line:
        sound = pm.Sound(str(local(folder, line["source"])))
        yield pm.Sound(sound.values.mean(axis=0), sound.sampling_frequency)
        return
    if voice["engine"] in ("tera", "supertonic"):
        yield neural_take(voice, models, cache)
        return
    if voice["engine"] == "qwen":
        yield qwen_take(voice, models, cache)
        return
    path = local(models, voice["model"])
    if path not in cache:
        config = local(models, voice["model"] + ".json")
        if json.loads(config.read_text(encoding="utf-8-sig")).get("phoneme_type") != "espeak":
            raise ValueError("use a local eSpeak Piper voice")
        from piper_tts import PiperVoice
        cache[path] = PiperVoice.load(path, config_path=config)
    from piper_tts import SynthesisConfig
    settings = SynthesisConfig(length_scale=1 / voice["tempo"], noise_scale=.45,
                               noise_w_scale=.19, speaker_id=voice.get("speaker_id"))
    for chunk in cache[path].synthesize(line.get("spoken", line["text"]), settings):
        yield pm.Sound(chunk.audio_float_array, chunk.sample_rate)


def voiced(sound, voice):
    pitch, extent = DELIVERIES[voice["delivery"]]
    median = voice["pitch"]
    if not median and pitch != 1:
        f0 = sound.to_pitch(pitch_floor=72, pitch_ceiling=480).selected_array["frequency"]
        if np.any(f0 > 0):
            median = np.median(f0[f0 > 0])
    duration = 1 / voice["tempo"] if "source" in voice or voice["engine"] == "qwen" else 1
    if median or voice["formant"] != 1 or voice["range"] * extent != 1 or duration != 1:
        sound = call(sound, "Change gender", 72, 480, voice["formant"],
                     median * pitch, voice["range"] * extent, duration)
    if voice["delivery"] == "ask":
        # Place the lift before the last voiced sample, ignoring trailing air.
        motion = call(sound, "To Manipulation", .01, 72, 480)
        tier = call(motion, "Extract pitch tier")
        n = call(tier, "Get number of points")
        if n > 1:
            end = call(tier, "Get time from index", n)
            call(tier, "Formula", f"self * (1 + 0.21 / (1 + exp(-29 * (x - {end - .175}))))")
            call([tier, motion], "Replace pitch tier")
            sound = call(motion, "Get resynthesis (overlap-add)")
    x = sound.resample(RATE, 40).values[0].copy()
    if len(x) < 2 or not np.all(np.isfinite(x)) or np.max(np.abs(x)) < 1e-6:
        raise ValueError("empty or silent audio")
    x -= x.mean()
    active = np.flatnonzero(abs(x) > np.max(abs(x)) * .0035)
    if not len(active) or np.max(abs(x)) < 1e-6:
        raise ValueError("constant audio")
    x = x[max(0, active[0] - 200):active[-1] + 220]
    fade = np.linspace(0, 1, min(144, len(x) // 2))
    x[:len(fade)] *= fade
    x[len(x)-len(fade):] *= fade[::-1]
    level = np.sqrt(np.mean(x ** 2))
    if level == 0:
        raise ValueError("silent audio")
    return x / level


def whisper(x, rng):
    # Excite short vocal-tract envelopes with noise, retaining a little dry speech.
    window = np.hanning(512)
    data = np.pad(x, 512)
    y = np.zeros_like(data)
    for i in range(0, len(data) - 511, 128):
        spectrum = np.fft.rfft(data[i:i+512] * window)
        energy = np.convolve(abs(spectrum) ** 2, np.ones(9) / 9, "same")
        phase = np.exp(2j * np.pi * rng.random(len(energy)))
        y[i:i+512] += np.fft.irfft(np.sqrt(energy) * phase) * window
    return .13 * x + .65 * y[512:-512]


def reaction(kind, pitch, rng):
    # Short breath resonances. The chuckle has two falling voiced pulses.
    laugh = kind == "chuckle"
    t = np.arange(int(RATE * (.37 if laugh else .49))) / RATE
    envelope = np.exp(-((t - .16) / .123) ** 2)
    if laugh:
        envelope = np.exp(-((t - .075) / .036) ** 2) + .71 * np.exp(-((t - .232) / .049) ** 2)
    f = np.fft.rfftfreq(len(t), 1 / RATE)
    bands = sum(g * np.exp(-((f - center) / width) ** 2)
                for center, width, g in [(660, 135, 1), (1320, 205, .53), (2800, 580, .23)])
    breath = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) * bands)
    phase = 2*np.pi*np.cumsum(pitch * (1.14 - .45*t + .08*np.sin(t*37))) / RATE
    vowel = sum(g * np.sin(k * phase) for k, g in [(1, .16), (2, .19), (3, .19), (4, .11), (7, .07)])
    return np.concatenate([envelope * (breath + vowel * (1.45 if laugh else .48)), np.zeros(1920)])


def render(parts, voice, index):
    rng = np.random.default_rng(voice.get("seed", index))
    audio = []
    for part in parts:
        if audio:
            audio.append(np.zeros(round(RATE * voice["gap_ms"] / 1000)))
        audio.append(voiced(part, voice))
    if not audio:
        raise ValueError("no speech produced")
    x = np.concatenate(audio)
    if voice["delivery"] == "whisper":
        x = whisper(x, rng)
    if voice["reaction"] != "none":
        x = np.concatenate([reaction(voice["reaction"], voice["pitch"] or 180, rng), x])
    amount = voice["robot"]
    if amount:
        wet = x.copy()
        for delay, gain in [(137, .55), (246, .28)]:
            wet[delay:] += x[:-delay] * amount * gain
        x = wet * (1 + amount * .83 * np.sin(np.arange(len(x)) * 2*np.pi*47 / RATE))
    return np.pad(.79 * np.tanh(.184 * x), 1152)


def options(line, voices):
    who = line["who"]
    v = {**voices.get(who, {}), **line}
    v.setdefault("delivery", "natural")
    v.setdefault("reaction", "none")
    if v["delivery"] not in DELIVERIES or v["reaction"] not in ("none", "sigh", "chuckle"):
        raise ValueError("invalid delivery or reaction")
    if not line["text"].strip() or not who.strip():
        raise ValueError("expected who and text")
    if "source" not in line and "model" not in v:
        raise ValueError(f"missing model for {who}")
    v.setdefault("engine", "piper")
    if "source" not in line:
        engine = v["engine"]
        if engine not in ("piper", "tera", "supertonic", "qwen"):
            raise ValueError(f"unknown engine {engine}")
        if engine == "qwen":
            if v.get("language", "ru") not in LANGUAGES:
                raise ValueError(f"Qwen does not speak {v['language']}")
            if "design" in v:
                if "speaker" in v or not isinstance(v["design"], str) or not v["design"].strip():
                    raise ValueError("use a nonempty design without a speaker for Qwen VoiceDesign")
            elif not isinstance(v.get("speaker"), str) or v["speaker"].lower() not in {
                    "serena", "vivian", "ryan", "aiden", "uncle_fu", "ono_anna", "sohee", "eric", "dylan"}:
                raise ValueError("invalid Qwen CustomVoice speaker")
            if not isinstance(v.get("instruct", ""), str) or "sampler" in v:
                raise ValueError("use a text instruction for Qwen")
            if not v.get("spoken", v["text"]).strip() or "+" in v.get("spoken", v["text"]):
                raise ValueError("use plain Russian without Tera stress markers for Qwen")
        elif engine != "piper":
            pattern = r"ru_(?:f[12]|m[15])" if engine == "tera" else r"[MF][1-5]"
            if not re.fullmatch(pattern, v.get("speaker", "")):
                raise ValueError(f"invalid {engine} speaker")
            if "sampler" in v and (engine != "tera" or v["sampler"] not in ("distilled", "teacher")):
                raise ValueError("sampler must be distilled or teacher for tera")
            if engine == "tera" and v.get("language", "ru") != "ru":
                raise ValueError("tera speaks Russian only")
            tagged_speech(v.get("spoken", v["text"]), engine, v.get("language", "ru"))
    if not re.fullmatch(r"[a-z]{2}", v.get("language", "ru")):
        raise ValueError("language must be a two-letter code")
    for key, default, low, high in [
        ("pitch", 0, 0, 380), ("formant", 1, .75, 1.35), ("range", 1, .25, 1.75),
        ("tempo", 1, .60, 1.60), ("robot", 0, 0, 1), ("gap_ms", 205, 0, 2000)
    ]:
        v[key] = number(v, key, default, low, high)
    return v


def build(script, outdir, models, replace=False):
    data = json.loads(script.read_text(encoding="utf-8-sig"))
    voices = data.get("voices", ROLES)
    folder = script.resolve().parent
    jobs, targets, sources = [], set(), set()
    for i, line in enumerate(data["lines"]):
        voice = options(line, voices)
        name = line["file"]
        if Path(name).name != name or Path(name).suffix.lower() != ".wav" or any(c in name for c in "/\\:"):
            raise ValueError("file must be a plain WAV filename")
        dest = outdir / name
        if name.casefold() in targets or dest.is_symlink() or (dest.exists() and not replace):
            raise ValueError(f"duplicate or existing file: {name}")
        targets.add(name.casefold())
        if "source" in line:
            sources.add(local(folder, line["source"]))
        jobs.append((i, line, voice, dest))
    # A second filename can point to the source recording via a hard link.
    if not jobs or any(dest.exists() and any(dest.samefile(src) for src in sources)
                       for _, _, _, dest in jobs):
        raise ValueError("empty script or output would replace a source")
    outdir.mkdir(parents=True, exist_ok=True)
    cache = {}
    results = []
    for i, line, voice, dest in jobs:
        start = time.perf_counter()
        x = render(utterances(line, voice, folder, models, cache), voice, i)
        with wave.open(str(dest), "wb") as stream:
            stream.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            stream.writeframes((x * 32767).astype("<i2").tobytes())
        results.append({"file": dest.name, "duration": len(x) / RATE, "samples": len(x)})
        if voice["engine"] == "qwen" and "source" not in line:
            print(f"{dest.name} {len(x)/RATE:.2f}s audio in {time.perf_counter()-start:.1f}s",
                  file=sys.stderr, flush=True)
    return results


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("script", type=Path)
    cli.add_argument("outdir", type=Path)
    cli.add_argument("--models", type=Path, help="Local model directory, defaults to script directory")
    cli.add_argument("--replace", action="store_true", help="Replace existing output takes")
    args = cli.parse_args()
    try:
        print(json.dumps(build(args.script, args.outdir, args.models or args.script.parent,
                               args.replace), indent=2))
    except (ValueError, KeyError, OSError, pm.PraatError) as err:
        cli.error(str(err))
