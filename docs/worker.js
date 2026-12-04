import { pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";

let current = null;
const loaded = {};

async function getModel(model) {
  if (current?.model === model) return current.asr;
  const asr = await pipeline("automatic-speech-recognition", model, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      if (p.status === "progress" && p.total) {
        loaded[p.file] = [p.loaded, p.total];
        const [a, b] = Object.values(loaded).reduce(([x, y], [l, t]) => [x + l, y + t], [0, 0]);
        self.postMessage({ type: "progress", text: `загрузка модели · ${Math.round(a / 1e6)} / ${Math.round(b / 1e6)} МБ` });
      }
    },
  });
  current = { model, asr };
  return asr;
}

self.onmessage = async ({ data }) => {
  try {
    const asr = await getModel(data.model);
    self.postMessage({ type: "progress", text: "распознаю…" });
    const t0 = performance.now();
    const out = await asr(data.audio, { language: "russian", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
    const seconds = ((performance.now() - t0) / 1000).toFixed(1);
    self.postMessage({ type: "done", text: out.text.trim(), seconds });
  } catch (e) {
    self.postMessage({ type: "error", error: { name: e?.name, message: e?.message, stack: e?.stack, raw: String(e) } });
  }
};
