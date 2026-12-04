const $ = (id) => document.getElementById(id);
const status = (t) => ($("status").textContent = t);
const T0 = performance.now();

function log(text, level = "info") {
  const line = document.createElement("div");
  const t = document.createElement("span");
  t.className = "t";
  t.textContent = `+${((performance.now() - T0) / 1000).toFixed(1)}s `;
  const m = document.createElement("span");
  if (level !== "info") m.className = level;
  m.textContent = text;
  line.append(t, m);
  const box = $("log");
  const atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 8;
  box.append(line);
  if (atEnd) box.scrollTop = box.scrollHeight;
  (level === "err" ? console.error : level === "warn" ? console.warn : console.log)("[stt-ru]", text);
}
const errText = (e) => `${e?.name ?? "Error"} · ${e?.message ?? e}\n${e?.stack ?? ""}`;

window.addEventListener("error", (e) => log(`ошибка страницы · ${errText(e.error ?? e.message)}`, "err"));
window.addEventListener("unhandledrejection", (e) => log(`необработанная ошибка · ${errText(e.reason)}`, "err"));

const setLogs = (open) => {
  $("logs").classList.toggle("open", open);
  document.body.classList.toggle("logs-open", open);
  $("logs").setAttribute("aria-hidden", String(!open));
};
$("logs-open").onclick = () => setLogs(!$("logs").classList.contains("open"));
$("logs-close").onclick = () => setLogs(false);
document.addEventListener("keydown", (e) => e.key === "Escape" && setLogs(false));
$("logs-copy").onclick = () => navigator.clipboard.writeText($("log").innerText);

log(`страница открыта · ${navigator.userAgent}`);
log(`ядер ${navigator.hardwareConcurrency ?? "?"} · память ${navigator.deviceMemory ?? "?"} ГБ · WebGPU ${"gpu" in navigator ? "есть" : "нет"}`);

function onWorker({ data }) {
  if (data.type === "log") log(data.text, data.level);
  if (data.type === "progress") status(data.text);
  if (data.type === "done") {
    $("out").textContent = data.text;
    $("result").hidden = !data.text;
    status(data.text ? `готово · ${data.seconds} с` : "речь не распознана");
    setBusy(false);
  }
  if (data.type === "error") {
    console.error("worker error", data.error);
    status("ошибка, подробности в логах");
    setBusy(false);
  }
}

const workers = {};
function workerFor(model) {
  const file = model === "t-tech/T-one" ? "tone-worker.js?v=3" : "worker.js?v=3";
  if (!workers[file]) {
    const w = new Worker(file, { type: "module" });
    w.onmessage = onWorker;
    w.onerror = (e) => {
      log(`воркер ${file} не запустился · ${e.message} · ${e.filename}:${e.lineno}`, "err");
      status("ошибка, подробности в логах");
      setBusy(false);
    };
    workers[file] = w;
  }
  return workers[file];
}

function setBusy(b) {
  $("rec").disabled = b;
  $("file").disabled = b;
  $("model").disabled = b;
  document.querySelector('label[for="file"]').classList.toggle("disabled", b);
}

const wave = $("wave");
function canvas2d() {
  const dpr = window.devicePixelRatio || 1;
  wave.width = wave.clientWidth * dpr;
  wave.height = wave.clientHeight * dpr;
  const ctx = wave.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = getComputedStyle(document.body).color;
  return ctx;
}
const BAR = 3, GAP = 2;
function drawBars(levels) {
  const ctx = canvas2d();
  const w = wave.clientWidth, h = wave.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const n = Math.floor(w / (BAR + GAP));
  const view = levels.slice(-n);
  const x0 = w - view.length * (BAR + GAP);
  view.forEach((v, i) => {
    const bh = Math.max(2, Math.min(h, v * h));
    ctx.fillRect(x0 + i * (BAR + GAP), (h - bh) / 2, BAR, bh);
  });
}
function overview(samples) {
  wave.hidden = false;
  const n = Math.floor(wave.clientWidth / (BAR + GAP));
  const size = Math.max(1, Math.floor(samples.length / n));
  const levels = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * size; j < Math.min(samples.length, (i + 1) * size); j++) s += samples[j] * samples[j];
    levels.push(Math.sqrt(s / size));
  }
  const max = Math.max(...levels, 0.02);
  drawBars(levels.map((v) => v / max));
}

async function decode(blob) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    log(`аудио · ${blob.type || "тип не указан"} · ${(blob.size / 1024).toFixed(0)} КБ · ${buf.duration.toFixed(1)} с · ${buf.numberOfChannels} кан.`);
    return buf.getChannelData(0);
  } finally {
    ctx.close();
  }
}

function loudness(a) {
  let s = 0, peak = 0;
  for (const x of a) {
    s += x * x;
    peak = Math.max(peak, Math.abs(x));
  }
  return { rms: Math.sqrt(s / a.length), peak };
}

async function run(blob) {
  setBusy(true);
  $("result").hidden = true;
  status("читаю аудио…");
  try {
    const audio = await decode(blob);
    overview(audio);
    const { rms, peak } = loudness(audio);
    log(`громкость · rms ${rms.toFixed(4)} · пик ${peak.toFixed(3)}`);
    if (rms < 0.003 && peak < 0.03) {
      log("почти тишина, распознавание пропущено. На тишине Whisper выдумывает текст", "warn");
      status("почти тишина, проверьте микрофон");
      return setBusy(false);
    }
    const model = $("model").value;
    workerFor(model).postMessage({ audio, model }, [audio.buffer]);
  } catch (e) {
    log(`не удалось прочитать аудио · ${errText(e)}`, "err");
    status("не удалось прочитать аудио, подробности в логах");
    setBusy(false);
  }
}

$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) {
    log(`файл ${f.name}`);
    run(f);
  }
};

let rec = null;
$("rec").onclick = async () => {
  if (rec) return rec.stop();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    log(`нет доступа к микрофону · ${errText(e)}`, "err");
    return status("нет доступа к микрофону");
  }
  $("result").hidden = true;
  const track = stream.getAudioTracks()[0];
  log(`микрофон · ${track?.label || "без названия"}`);

  const actx = new AudioContext();
  const analyser = actx.createAnalyser();
  analyser.fftSize = 1024;
  actx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const levels = [];
  let last = 0, raf = 0;
  wave.hidden = false;
  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    if (t - last < 50) return;
    last = t;
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (const x of buf) s += x * x;
    levels.push(Math.min(1, Math.sqrt(Math.sqrt(s / buf.length)) * 1.6));
    drawBars(levels);
    const sec = Math.floor((Date.now() - t0) / 1000);
    status(`запись · ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`);
  };

  const chunks = [];
  rec = new MediaRecorder(stream);
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    cancelAnimationFrame(raf);
    actx.close();
    stream.getTracks().forEach((t) => t.stop());
    rec = null;
    $("rec-label").textContent = "Записать";
    document.querySelector(".dot").hidden = true;
    log(`запись остановлена · ${((Date.now() - t0) / 1000).toFixed(1)} с`);
    run(new Blob(chunks, { type: chunks[0]?.type }));
  };
  const t0 = Date.now();
  rec.start();
  log(`запись началась · ${rec.mimeType}`);
  raf = requestAnimationFrame(frame);
  $("rec-label").textContent = "Остановить";
  document.querySelector(".dot").hidden = false;
};

$("copy").onclick = () => navigator.clipboard.writeText($("out").textContent);
