import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";

const log = (text, level = "info") => self.postMessage({ type: "log", text, level });
const errInfo = (e) => ({ name: e?.name, message: e?.message, stack: e?.stack, raw: String(e) });

let current = null;

async function getModel(model) {
  if (current?.model === model) {
    log(`модель ${model} уже в памяти`);
    return current.asr;
  }
  log(`загружаю ${model} · transformers.js ${env.version ?? "4.3.2"} · wasm · q8`);
  const loaded = {};
  const step = {};
  const t0 = performance.now();
  const asr = await pipeline("automatic-speech-recognition", model, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      if (p.status === "initiate") log(`запрос ${p.file}`);
      if (p.status === "progress" && p.total) {
        loaded[p.file] = [p.loaded, p.total];
        const [a, b] = Object.values(loaded).reduce(([x, y], [l, t]) => [x + l, y + t], [0, 0]);
        self.postMessage({ type: "progress", text: `загрузка модели · ${Math.round(a / 1e6)} / ${Math.round(b / 1e6)} МБ` });
        const pct = Math.floor((p.loaded / p.total) * 4) * 25;
        if (p.total > 1e6 && pct !== step[p.file]) {
          step[p.file] = pct;
          log(`${p.file} · ${pct}% из ${(p.total / 1e6).toFixed(1)} МБ`);
        }
      }
      if (p.status === "done") log(`готов ${p.file}`);
    },
  });
  log(`модель готова за ${((performance.now() - t0) / 1000).toFixed(1)} с`);
  current = { model, asr };
  return asr;
}

self.onmessage = async ({ data }) => {
  try {
    const asr = await getModel(data.model);
    self.postMessage({ type: "progress", text: "распознаю…" });
    log(`распознаю ${(data.audio.length / 16000).toFixed(1)} с аудио`);
    const t0 = performance.now();
    const out = await asr(data.audio, { language: "russian", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
    const seconds = ((performance.now() - t0) / 1000).toFixed(1);
    const text = out.text.trim();
    log(`распознано за ${seconds} с · ${text.length} символов`);
    log(`текст · ${text || "(пусто)"}`);
    self.postMessage({ type: "done", text, seconds });
  } catch (e) {
    const info = errInfo(e);
    log(`ошибка в воркере · ${info.name} · ${info.message}\n${info.stack ?? info.raw}`, "err");
    self.postMessage({ type: "error", error: info });
  }
};
