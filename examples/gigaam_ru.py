"""GigaAM v4 от Сбера. Лучшее качество для русского из этого списка.

python gigaam_ru.py audio.mp3 [v4_rnnt|v4_ctc]
Длинные файлы режутся по паузам встроенным VAD.
"""
import sys
from functools import lru_cache

import gigaam


@lru_cache(maxsize=None)
def get_model(name: str = "v4_rnnt"):
    return gigaam.load_model(name, device="cpu")


def transcribe(path: str, name: str = "v4_rnnt") -> str:
    result = get_model(name).transcribe_longform(path)
    if isinstance(result, dict):  # v4 отдаёт текст с пунктуацией (e2e) и без (raw)
        result = result["e2e"]
    return " ".join(seg.text for seg in result.segments)


if __name__ == "__main__":
    print(transcribe(sys.argv[1], *sys.argv[2:3]))
