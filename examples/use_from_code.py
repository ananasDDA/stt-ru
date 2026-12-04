"""Вызов из своей программы. Скрипты лежат рядом, импортируем как модули.

python use_from_code.py audio.mp3
"""
import sys

from faster_whisper_ru import transcribe

for path in sys.argv[1:]:
    print(path, transcribe(path, "base"), sep="\t")
