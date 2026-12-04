import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";

const URL = "https://huggingface.co/t-tech/T-one/resolve/main/model.onnx";
const CACHE = "stt-ru-tone-v1";
const LABELS = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя ";
const CHUNK = 2400;
const PAD = 2400;
const STATE = 219729;

const log = (text, level = "info") => self.postMessage({ type: "log", text, level });
const progress = (text) => self.postMessage({ type: "progress", text });
const errInfo = (e) => ({ name: e?.name, message: e?.message, stack: e?.stack, raw: String(e) });

let session = null;

async function download() {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(URL);
  if (hit) {
    log("model.onnx из кеша браузера");
    return new Uint8Array(await hit.arrayBuffer());
  }
  log(`запрос ${URL}`);
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} · ${await res.text()}`);
  const total = Number(res.headers.get("content-length")) || 144193371;
  const reader = res.body.getReader();
  const buf = new Uint8Array(total);
  let got = 0, step = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf.set(value, got);
    got += value.length;
    progress(`загрузка модели · ${Math.round(got / 1e6)} / ${Math.round(total / 1e6)} МБ`);
    const pct = Math.floor((got / total) * 4) * 25;
    if (pct !== step) {
      step = pct;
      log(`model.onnx · ${pct}% из ${(total / 1e6).toFixed(1)} МБ`);
    }
  }
  const bytes = buf.subarray(0, got);
  await cache.put(URL, new Response(bytes, { headers: { "content-type": "application/octet-stream" } }));
  log("model.onnx сохранён в кеш браузера");
  return bytes;
}

async function getSession() {
  if (session) {
    log("T-one уже в памяти");
    return session;
  }
  log(`загружаю T-one · onnxruntime-web ${ort.env.versions?.web ?? "1.31.1"} · wasm`);
  const t0 = performance.now();
  const bytes = await download();
  progress("запускаю модель…");
  session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
  log(`T-one готов за ${((performance.now() - t0) / 1000).toFixed(1)} с · входы ${session.inputNames.join(", ")} · выходы ${session.outputNames.join(", ")}`);
  return session;
}

function to8k(a) {
  const out = new Int32Array(Math.floor(a.length / 2));
  for (let i = 0; i < out.length; i++) {
    const j = i * 2;
    const v = 0.25 * (a[j - 1] ?? a[j]) + 0.5 * a[j] + 0.25 * a[j + 1];
    out[i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
  }
  return out;
}

const h2f = (h) => {
  const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
  if (e === 0) return s * 2 ** -14 * (f / 1024);
  if (e === 31) return f ? NaN : s * Infinity;
  return s * 2 ** (e - 15) * (1 + f / 1024);
};

self.onmessage = async ({ data }) => {
  try {
    const sess = await getSession();
    progress("распознаю…");
    const pcm = to8k(data.audio);
    log(`распознаю ${(pcm.length / 8000).toFixed(1)} с аудио · 8 кГц`);
    const total = Math.ceil((pcm.length + 2 * PAD) / CHUNK) * CHUNK;
    const signal = new Int32Array(total);
    signal.set(pcm, PAD);

    const t0 = performance.now();
    let state = new ort.Tensor("float16", new Uint16Array(STATE), [1, STATE]);
    const [outName, stateName] = sess.outputNames;
    const tokens = [];
    for (let off = 0; off < total; off += CHUNK) {
      const chunk = new ort.Tensor("int32", signal.subarray(off, off + CHUNK), [1, CHUNK, 1]);
      const res = await sess.run({ signal: chunk, state });
      const lp = res[outName];
      state = res[stateName];
      const d = lp.data, V = lp.dims[2], T = lp.dims[1];
      const toF = d instanceof Uint16Array ? h2f : Number;
      for (let t = 0; t < T; t++) {
        let best = 0, bv = -Infinity;
        for (let k = 0; k < V; k++) {
          const v = toF(d[t * V + k]);
          if (v > bv) { bv = v; best = k; }
        }
        tokens.push(best);
      }
    }
    let text = "";
    let prev = -1;
    for (const k of tokens) {
      if (k !== prev && k < LABELS.length) text += LABELS[k];
      prev = k;
    }
    text = text.replace(/\s+/g, " ").trim();
    const seconds = ((performance.now() - t0) / 1000).toFixed(1);
    log(`распознано за ${seconds} с · ${tokens.length} кадров · ${text.length} символов`);
    log(`текст · ${text || "(пусто)"}`);
    self.postMessage({ type: "done", text, seconds });
  } catch (e) {
    const info = errInfo(e);
    log(`ошибка в воркере T-one · ${info.name} · ${info.message}\n${info.stack ?? info.raw}`, "err");
    self.postMessage({ type: "error", error: info });
  }
};
