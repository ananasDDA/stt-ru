"""Vosk, маленькая русская модель.

wget https://alphacephei.com/vosk/models/vosk-model-small-ru-0.22.zip
unzip vosk-model-small-ru-0.22.zip
python vosk_ru.py audio.mp3 vosk-model-small-ru-0.22
"""
import json
import sys
from functools import lru_cache

from vosk import KaldiRecognizer, Model, SetLogLevel

from audio import load_pcm16

RATE = 16000


@lru_cache(maxsize=None)
def get_model(model_dir: str) -> Model:
    return Model(model_dir)


def transcribe(path: str, model_dir: str = "vosk-model-small-ru-0.22") -> str:
    rec = KaldiRecognizer(get_model(model_dir), RATE)
    pcm = load_pcm16(path, RATE).tobytes()
    parts = []
    for i in range(0, len(pcm), 8000):
        if rec.AcceptWaveform(pcm[i:i + 8000]):
            parts.append(json.loads(rec.Result())["text"])
    parts.append(json.loads(rec.FinalResult())["text"])
    return " ".join(p for p in parts if p)


if __name__ == "__main__":
    SetLogLevel(-1)
    print(transcribe(sys.argv[1], *sys.argv[2:3]))
