# stt-ru

Лёгкие модели распознавания русской речи. Для обычного Linux без видеокарты.

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ananasDDA/stt-ru/blob/main/notebooks/heavy_models_colab.ipynb)
[Демо в браузере](https://ananasDDA.github.io/stt-ru/)

## Что выбрать

| Задача | Модель |
|---|---|
| Очень мало памяти, Raspberry Pi | Vosk small |
| Лучшее качество на CPU | GigaAM v4 |
| Звонки, потоковое распознавание | T-one |
| Привычный Whisper, много языков | faster-whisper small или whisper.cpp |
| Распознавание прямо в браузере | T-one или Whisper, см. `docs/` |

## Модели

WER указан только там, где его публикует сам автор модели. Наборы данных разные, поэтому строки между собой сравнивать нельзя. Меньше значит лучше.

| Модель | Диск | Параметры | WER на русском | Лицензия | Ссылка | Минимум железа |
|---|---|---|---|---|---|---|
| Vosk small ru 0.22 | 45 МБ zip, 88 МБ распакованная | не указано | 11.79 Golos crowd, 22.71 OpenSTT audiobooks [¹](https://alphacephei.com/vosk/models) | Apache-2.0 | [alphacephei.com](https://alphacephei.com/vosk/models) | автор пишет про Android, iOS и Raspberry Pi |
| Vosk ru 0.42 | 1.8 ГБ | не указано | 4.4 Golos crowd, 19.5 OpenSTT youtube [¹](https://alphacephei.com/vosk/models) | Apache-2.0 | [alphacephei.com](https://alphacephei.com/vosk/models) | автор пишет «для серверов» |
| T-one | 144 МБ ONNX, плюс 5.5 ГБ KenLM по желанию | 71 млн | 8.63 call-center, 5.32 Common Voice 19 [²](https://github.com/voicekit-team/T-one) | Apache-2.0 | [t-tech/T-one](https://huggingface.co/t-tech/T-one) | для демо автор советует 4 ядра и 8 ГБ ОЗУ |
| GigaAM v4 | 486 МБ | 238 млн rnnt, 234 млн ctc | 4.56 Golos crowd, 3.69 Russian LibriSpeech, 2.29 Common Voice 27 (rnnt) [³](https://huggingface.co/ai-sage/GigaAM-v4) | MIT | [ai-sage/GigaAM-v4](https://huggingface.co/ai-sage/GigaAM-v4) | не указано |
| Whisper tiny | 76 МБ | 39 млн | отдельно не публикуется | MIT | [openai/whisper-tiny](https://huggingface.co/openai/whisper-tiny) | ~273 МБ ОЗУ в whisper.cpp [⁴](https://github.com/ggml-org/whisper.cpp) |
| Whisper base | 145 МБ | 74 млн | отдельно не публикуется | MIT | [openai/whisper-base](https://huggingface.co/openai/whisper-base) | ~388 МБ ОЗУ в whisper.cpp [⁴](https://github.com/ggml-org/whisper.cpp) |
| Whisper small | 484 МБ | 244 млн | отдельно не публикуется | MIT | [openai/whisper-small](https://huggingface.co/openai/whisper-small) | ~852 МБ ОЗУ в whisper.cpp [⁴](https://github.com/ggml-org/whisper.cpp) |
| whisper-large-v3-turbo | 1.6 ГБ, 574 МБ в ggml q5_0 | 809 млн | отдельно не публикуется | MIT | [openai/whisper-large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo) | ~6 ГБ видеопамяти по README Whisper, для CPU не указано |
| NVIDIA FastConformer ru | 459 МБ | ~115 млн | 1.9 Golos crowd, 5.76 Golos farfield, 5.3 MCV12 test [⁵](https://huggingface.co/nvidia/stt_ru_fastconformer_hybrid_large_pc) | CC-BY-4.0 | [nvidia/stt_ru_fastconformer_hybrid_large_pc](https://huggingface.co/nvidia/stt_ru_fastconformer_hybrid_large_pc) | не указано, нужен NeMo |
| NVIDIA Parakeet TDT 0.6b v3 | 2.5 ГБ | ~600 млн | 5.51 FLEURS [⁶](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) | CC-BY-4.0 | [nvidia/parakeet-tdt-0.6b-v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) | не указано, нужен NeMo |
| wav2vec2 XLSR-53 ru | 1.26 ГБ | не указано | 13.30 Common Voice test, 9.57 с LM [⁷](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-russian) | Apache-2.0 | [jonatasgrosman/wav2vec2-large-xlsr-53-russian](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-russian) | не указано |
| Silero STT | нет данных | нет данных | нет данных | ⚠️ CC BY-NC-SA 4.0, **без коммерции** | [snakers4/silero-models](https://github.com/snakers4/silero-models) | нет данных |

Заметки к таблице.

- Диск для Whisper указан по весам faster-whisper. В ggml для whisper.cpp почти так же, 78, 148, 488 и 1620 МБ.
- Whisper. В GitHub OpenAI лицензия MIT. На карточках tiny, base и small на Hugging Face стоит Apache-2.0. Обе разрешают коммерцию.
- OpenAI даёт WER по языкам только для large-v2 и large-v3, и только графиком. Цифр для tiny, base, small и turbo нет.
- CC-BY-4.0 у NVIDIA разрешает коммерцию, но требует указать авторство.
- Silero. Лицензия запрещает коммерческое использование. В README сейчас описан только синтез речи, STT моделей в таблицах нет. Добавлено для полноты.
- Moonshine. Русской модели нет. Есть украинская.
- Vosk small ru на Hugging Face ([alphacep/vosk-model-small-ru](https://huggingface.co/alphacep/vosk-model-small-ru)) это другая, новая модель на Zipformer2 в ONNX. Здесь используется классическая 0.22 с сайта Vosk, с ней работает пакет `vosk` из примера.
- T-one по умолчанию качает языковую модель KenLM на 5.5 ГБ. Без неё модель весит 144 МБ. В примере ниже она отключена.
- GigaAM v3 ([ai-sage/GigaAM-v3](https://huggingface.co/ai-sage/GigaAM-v3)) тоже MIT, но v4 точнее по таблице авторов.

## Установка на Linux

Проверено на macOS, на чистом Ubuntu пока нет. Команды ниже для Ubuntu и Debian.

```bash
sudo apt update
sudo apt install -y python3-venv ffmpeg git
git clone https://github.com/ananasDDA/stt-ru && cd stt-ru/examples
python3 -m venv .venv && source .venv/bin/activate
```

ffmpeg нужен скриптам из `examples/`. Они через него читают любой формат.

### faster-whisper

```bash
pip install faster-whisper
python faster_whisper_ru.py audio.mp3 base   # tiny, base, small, large-v3-turbo
```

Модель скачается сама при первом запуске.

### Vosk

```bash
pip install vosk numpy
wget https://alphacephei.com/vosk/models/vosk-model-small-ru-0.22.zip
unzip vosk-model-small-ru-0.22.zip
python vosk_ru.py audio.mp3 vosk-model-small-ru-0.22
```

### T-one

```bash
sudo apt install -y build-essential cmake   # kenlm собирается из исходников
pip install "git+https://github.com/voicekit-team/T-one.git"
python tone_ru.py audio.mp3
```

Модель работает на 8 кГц. Скрипт сам приводит звук к этой частоте.

### GigaAM v4

Сначала torch без CUDA, так выйдет в разы меньше.

```bash
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install "git+https://github.com/salute-developers/GigaAM.git"
python gigaam_ru.py audio.mp3
```

Пакет `gigaam` на PyPI старый. Ставьте из GitHub. Веса качаются с CDN Сбера в `~/.cache/gigaam`.

### whisper.cpp

Без Python. Не проверено в этом репозитории.

```bash
sudo apt install -y build-essential cmake
git clone https://github.com/ggml-org/whisper.cpp && cd whisper.cpp
cmake -B build && cmake --build build -j --config Release
sh ./models/download-ggml-model.sh base
ffmpeg -i audio.mp3 -ar 16000 -ac 1 -c:a pcm_s16le audio.wav
./build/bin/whisper-cli -m models/ggml-base.bin -l ru -f audio.wav
```

## Из своей программы

У каждого скрипта есть функция `transcribe(path)`. Она возвращает строку.

```python
from faster_whisper_ru import transcribe

print(transcribe("meeting.mp3", "small"))
```

Модель грузится один раз и остаётся в памяти. Повторные вызовы быстрые.

| Файл | Что внутри |
|---|---|
| `examples/faster_whisper_ru.py` | Whisper через faster-whisper, int8 на CPU |
| `examples/vosk_ru.py` | Vosk |
| `examples/tone_ru.py` | T-one без KenLM |
| `examples/gigaam_ru.py` | GigaAM v4, длинные файлы режутся по паузам |
| `examples/audio.py` | чтение любого аудио через ffmpeg |
| `examples/use_from_code.py` | пример вызова |

## Демо в браузере

Папка `docs/`. Без сервера. T-one запускается через [onnxruntime-web](https://onnxruntime.ai/docs/tutorials/web/) с жадным CTC-декодером, без языковой модели. Whisper работает через [transformers.js](https://github.com/huggingface/transformers.js). Можно записать голос или выбрать файл. Во время записи видна волна, по кнопке «логи» справа открывается журнал загрузки и распознавания. Почти тихую запись страница не распознаёт, потому что на тишине Whisper выдумывает текст. Модель скачивается один раз, дальше берётся из кеша браузера.

Включить на GitHub. Settings, Pages, ветка `main`, папка `/docs`.

Запустить у себя.

```bash
python3 -m http.server 8000 -d docs
# открыть http://localhost:8000
```

Микрофон работает только на https или localhost.

## Тяжёлые модели

[`notebooks/heavy_models_colab.ipynb`](notebooks/heavy_models_colab.ipynb) запускает whisper-large-v3-turbo и GigaAM v4 в Colab и считает WER на примере.

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ananasDDA/stt-ru/blob/main/notebooks/heavy_models_colab.ipynb)

## Проверка

Быстрая проверка, не бенчмарк. Два коротких клипа, Mac на Apple Silicon, только CPU.

- Пушкин. Живой голос, 11 секунд, 26 слов. Пример из репозитория GigaAM, так что GigaAM тут может быть в выигрыше.
- Milena. Синтез речи macOS, 10 секунд, 28 слов. Чистый звук, проверка «работает ли вообще».

WER считался после приведения к нижнему регистру, ё в е и удаления пунктуации. Время это весь запуск скрипта с загрузкой модели с диска. Память это пик процесса.

| Модель | WER Пушкин | WER Milena | Время | Память |
|---|---|---|---|---|
| Vosk small ru 0.22 | 15.4% | 14.3% | 1.6-2.4 с | ~250 МБ |
| T-one, без KenLM | 0% | 0% | 1.8-2.4 с | ~600 МБ |
| Whisper tiny | 50.0% | 0% | 1.5-3.0 с | ~420 МБ |
| Whisper base | 23.1% | 0% | 1.8-2.4 с | ~470 МБ |
| Whisper small | 15.4% | 0% | 4.5-7.0 с | ~820 МБ |
| GigaAM v4 rnnt | 3.8% | 0% | 5.6-6.9 с | ~1.5 ГБ |

Что видно. На синтезе справились почти все. На живом голосе маленький Whisper путает слова и теряет конец фразы. T-one и GigaAM держатся лучше всех.

T-one в браузере проверен в Chromium. Первая загрузка 144 МБ, дальше модель берётся из кеша и запускается за 2 с. Живой голос 6.4 с распознан за 1.1 с, синтез 2.8 с за 0.5 с. Браузерное демо проверено в Chromium. whisper-base загрузил файл и распознал его за 3.9 с после загрузки модели. Запись проверена с подменой микрофона на тот же файл, настоящий микрофон не проверялся.

Не проверено. Чистый Linux, whisper.cpp, Vosk 0.42, NVIDIA, wav2vec2, ноутбук Colab целиком.

## Лицензия

Код репозитория под MIT, см. `LICENSE`. У каждой модели своя лицензия, см. таблицу.
