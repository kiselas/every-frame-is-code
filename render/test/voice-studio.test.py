"""Run with python render/test/voice-studio.test.py. No ONNX files needed."""
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, MagicMock
import wave

import numpy as np

spec = importlib.util.spec_from_file_location("studio", Path(__file__).parents[1] / "voice-studio.py")
studio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(studio)


class Takes(unittest.TestCase):
    def test_qwen_custom_voice(self):
        voices = {"a": dict(engine="qwen", model="qwen", speaker="Serena", seed=1)}
        line = dict(who="a", text="Где кофе?", instruct="Surprised.", seed=42)
        voice = studio.options(line, voices)
        for bad in [{"speaker":"missing"}, {"spoken":"к+офе"}, {"instruct":0}, {"sampler":"teacher"}]:
            with self.assertRaises(ValueError):
                studio.options({**line, **bad}, voices)
        folder = self.root / "qwen"
        (folder / "speech_tokenizer").mkdir(parents=True)
        (folder / "config.json").write_text('{"tts_model_type":"custom_voice"}', encoding="utf-8")
        for f in ("model.safetensors", "speech_tokenizer/model.safetensors"):
            (folder / f).touch()
        torch, qwen = MagicMock(), MagicMock()
        torch.cuda.is_available.return_value = False
        torch.get_num_threads.return_value = 8
        load = qwen.Qwen3TTSModel.from_pretrained
        run = load.return_value.generate_custom_voice
        run.return_value = ([np.ones(2400)], 24000)
        cache = {}
        with patch.dict("sys.modules", torch=torch, qwen_tts=qwen), patch.dict(os.environ):
            for _ in range(2):
                take = studio.qwen_take(voice, self.root, cache)
                self.assertAlmostEqual(take.duration, .1)
        load.assert_called_once()
        self.assertTrue(load.call_args.kwargs["local_files_only"])
        self.assertEqual(load.call_args.kwargs["device_map"], "cpu")
        torch.manual_seed.assert_called_with(42)
        run.assert_called_with(text="Где кофе?", language="Russian", speaker="Serena",
                               instruct="Surprised.", max_new_tokens=312)

    def test_voice_design(self):
        role = dict(engine="qwen", model="designed", design="Warm baritone.")
        line = dict(who="a", text="Как скажете!", instruct="Dry humor.")
        for bad in [{"design":" "}, {"speaker":"Ryan"}, {"design":7}]:
            with self.assertRaises(ValueError):
                studio.options({**line, **bad}, {"a":role})
        voice = studio.options(line, {"a":role})
        folder = self.root / "designed"
        (folder / "speech_tokenizer").mkdir(parents=True)
        config = folder / "config.json"
        config.write_text('{"tts_model_type":"custom_voice"}', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "voice_design"):
            studio.qwen_take(voice, self.root, {})
        config.write_text('{"tts_model_type":"voice_design"}', encoding="utf-8")
        for f in ("model.safetensors", "speech_tokenizer/model.safetensors"):
            (folder / f).touch()
        model = MagicMock()
        model.generate_voice_design.return_value = ([np.ones(2400)], 24000)
        with patch.dict("sys.modules", torch=MagicMock()):
            studio.qwen_take(voice, self.root, {folder.resolve():model})
        model.generate_voice_design.assert_called_once_with(
            text="Как скажете!", language="Russian", instruct="Warm baritone. Dry humor.",
            max_new_tokens=312)
        model.generate_custom_voice.assert_not_called()

    def test_prepared_russian(self):
        self.assertEqual(studio.tagged_speech("Где ко́фе — здесь?", "tera"),
                         "<ru>Где к+офе - здесь?</ru>")
        self.assertEqual(studio.tagged_speech("Уж+е на орби́те.", "supertonic"),
                         "<ru>Уже на орбите.</ru>")
        for text in ["<ru>вложение</ru>", "2 чашки", " "]:
            with self.assertRaises(ValueError):
                studio.tagged_speech(text, "tera")
        for engine, speaker in [("tera","../ru_f1"), ("supertonic","F6"), ("remote","M1")]:
            with self.assertRaises(ValueError):
                studio.options(dict(who="a", text="Тест.", engine=engine,
                                    speaker=speaker, model="test"), {})

    @unittest.skipUnless(os.getenv("MK_VOICE_MODELS"), "optional local ONNX models")
    def test_local_engines(self):
        for engine, speaker in [("tera","ru_f1"), ("supertonic","M1")]:
            with self.subTest(engine=engine):
                role = dict(engine=engine, model=engine, speaker=speaker, seed=17)
                lines = [dict(who="a", text="Где кофе?", file=f"{i}.wav") for i in range(2)]
                self.script.write_text(json.dumps(dict(voices={"a":role}, lines=lines)), encoding="utf-8")
                a, b = studio.build(self.script, self.root, Path(os.environ["MK_VOICE_MODELS"]), True)
                np.testing.assert_array_equal(self.read(a), self.read(b))

    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.script = self.root / "script.json"
        self.original = self.root / "input.wav"
        # Stereo recording, different channels, a voiced tone with silent handles.
        t = np.arange(16000) / 16000
        x = np.where((t > .15) & (t < .85), np.sin(2*np.pi*175*t), 0)
        with wave.open(str(self.original), "wb") as w:
            w.setparams((2, 2, 16000, 0, "NONE", "not compressed"))
            w.writeframes((np.stack((x, x*.6), axis=1)*16000).astype("<i2").tobytes())

    def build(self, *settings, replace=False):
        lines = [dict({"who": "actor", "text": "Test", "source": "input.wav",
                       "file": f"{i}.wav"}, **opts) for i, opts in enumerate(settings)]
        self.script.write_text(json.dumps({"lines": lines}), encoding="utf-8")
        return studio.build(self.script, self.root, self.root, replace)

    def read(self, record):
        with wave.open(str(self.root / record["file"])) as w:
            self.assertEqual(w.getparams()[:4], (1, 2, 24000, record["samples"]))
            self.assertEqual(w.getnframes() / w.getframerate(), record["duration"])
            x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2")
        self.assertTrue(np.all(x[:1152] == 0) and np.all(x[-1152:] == 0))
        self.assertGreater(np.max(x), 500)
        self.assertLess(np.max(np.abs(x.astype(int))), 26000)
        return x

    def test_timing_and_delivery(self):
        a, b, c, d = self.build({}, {"tempo": .75}, {"delivery": "ask"},
                                {"delivery": "deadpan", "robot": .45})
        plain, slow, question, robot = [self.read(take) for take in [a, b, c, d]]
        self.assertGreater(len(slow), len(plain)*1.2)
        self.assertFalse(np.array_equal(question, plain))
        self.assertFalse(np.array_equal(robot, plain))
        pitch = studio.pm.Sound(question.astype(float), 24000).to_pitch()
        f = pitch.selected_array["frequency"]
        f = f[f > 0]
        self.assertGreater(np.median(f[-7:]), np.median(f[:7])*1.1)

    def test_reactions_add_time_and_whisper_is_repeatable(self):
        a, b, c, d = self.build({"delivery":"whisper", "seed":7},
                                {"delivery":"whisper", "seed":7},
                                {"reaction":"chuckle"}, {"reaction":"sigh"})
        x, y, laugh, breath = [self.read(take) for take in [a, b, c, d]]
        np.testing.assert_array_equal(x, y)
        self.assertEqual(len(laugh) - len(x), 10800)
        self.assertEqual(len(breath) - len(x), 13680)
        for signal in [laugh, breath]:
            self.assertGreater(np.max(signal[1800:8000]), 1000)

    def test_replace_preserves_hard_linked_recording(self):
        original = self.original.read_bytes()
        (self.root / "0.wav").hardlink_to(self.original)
        with self.assertRaisesRegex(ValueError, "replace a source"):
            self.build({}, replace=True)
        self.assertEqual(self.original.read_bytes(), original)

    def test_reject_conflicts_and_invalid_data_before_writing(self):
        original = self.original.read_bytes()
        for bad in [{"file":"../out.wav"}, {"file":"input.wav"}, {"source":"../input.wav"},
                    {"file":"0.WAV"}, {"delivery":"wrong"}, {"tempo":0}, {"robot":2}]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.build({}, bad, replace=True)
        self.assertFalse((self.root / "0.wav").exists())
        self.assertEqual(original, self.original.read_bytes())
        self.build({})
        with self.assertRaises(ValueError):
            self.build({})


if __name__ == "__main__":
    unittest.main()
