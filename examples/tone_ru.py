"""T-one от Т-Банка. Жадное декодирование, без 5 ГБ языковой модели.

python tone_ru.py audio.mp3
"""
import sys
from functools import lru_cache

from tone import DecoderType, StreamingCTCPipeline

from audio import load_pcm16


@lru_cache(maxsize=None)
def get_pipeline() -> StreamingCTCPipeline:
    return StreamingCTCPipeline.from_hugging_face(decoder_type=DecoderType.GREEDY)


def transcribe(path: str) -> str:
    audio = load_pcm16(path, 8000).astype("int32")  # модель ждёт 8 кГц
    return " ".join(p.text for p in get_pipeline().forward_offline(audio))


if __name__ == "__main__":
    print(transcribe(sys.argv[1]))
