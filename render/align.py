"""The time of every word in recordings, on this computer. For render/voice.mjs.
Usage: python align.py LANG < jobs.json      jobs: [{"file": "take.wav", "text": "what it should say, or null"}]
Prints JSON: for each file a list of {word, start, end}. The text only helps to hear short phrases and names; leave it out to check a recording.
Needs `pip install faster-whisper` (MIT, Python 3.9+). The model (WHISPER_MODEL, default "small") is downloaded once by the library."""
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel


def samples(name):
    # Read with ffmpeg, which the kit needs anyway: the library's own reader breaks with some versions of PyAV.
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", name, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    language, jobs = sys.argv[1], json.loads(sys.stdin.buffer.read().decode("utf-8"))
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    out = []
    for job in jobs:
        segments, _ = model.transcribe(samples(job["file"]), language=language, word_timestamps=True,
                                       initial_prompt=job.get("text"))
        out.append([{"word": w.word.strip(), "start": round(float(w.start), 3), "end": round(float(w.end), 3)}
                    for s in segments for w in s.words or []])
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
