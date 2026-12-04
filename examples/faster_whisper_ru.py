"""Whisper через faster-whisper на CPU.

python faster_whisper_ru.py audio.mp3 [tiny|base|small|large-v3-turbo]
"""
import sys
from functools import lru_cache

from faster_whisper import WhisperModel


@lru_cache(maxsize=None)
def get_model(size: str = "small") -> WhisperModel:
    return WhisperModel(size, device="cpu", compute_type="int8")


def transcribe(path: str, size: str = "small") -> str:
    segments, _ = get_model(size).transcribe(path, language="ru", beam_size=5, vad_filter=True)
    return " ".join(s.text.strip() for s in segments)


if __name__ == "__main__":
    print(transcribe(sys.argv[1], *sys.argv[2:3]))
