const $ = (id) => document.getElementById(id);
const status = (t) => ($("status").textContent = t);
const worker = new Worker("worker.js", { type: "module" });
let busy = false;

worker.onmessage = ({ data }) => {
  if (data.type === "progress") status(data.text);
  if (data.type === "done") {
    $("out").textContent = data.text;
    $("copy").hidden = !data.text;
    status(`готово · ${data.seconds} с`);
    setBusy(false);
  }
  if (data.type === "error") {
    console.error("worker error", data.error);
    status("ошибка, подробности в консоли");
    setBusy(false);
  }
};

function setBusy(b) {
  busy = b;
  $("rec").disabled = b;
  $("file").disabled = b;
  $("model").disabled = b;
  document.querySelector('label[for="file"]').classList.toggle("disabled", b);
}

async function decode(blob) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    return buf.getChannelData(0);
  } finally {
    ctx.close();
  }
}

async function run(blob) {
  setBusy(true);
  $("out").textContent = "";
  $("copy").hidden = true;
  status("читаю аудио…");
  try {
    const audio = await decode(blob);
    worker.postMessage({ audio, model: $("model").value }, [audio.buffer]);
  } catch (e) {
    console.error("decode failed", e);
    status("не удалось прочитать аудио, подробности в консоли");
    setBusy(false);
  }
}

$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) run(f);
};

let rec = null, timer = null;
$("rec").onclick = async () => {
  if (rec) return rec.stop();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    console.error("getUserMedia failed", e);
    return status("нет доступа к микрофону");
  }
  const chunks = [];
  rec = new MediaRecorder(stream);
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    clearInterval(timer);
    rec = null;
    $("rec-label").textContent = "Записать";
    document.querySelector(".dot").hidden = true;
    run(new Blob(chunks, { type: chunks[0]?.type }));
  };
  rec.start();
  const t0 = Date.now();
  const tick = () => {
    const s = Math.floor((Date.now() - t0) / 1000);
    status(`запись · ${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);
  };
  tick();
  timer = setInterval(tick, 500);
  $("rec-label").textContent = "Остановить";
  document.querySelector(".dot").hidden = false;
};

$("copy").onclick = () => navigator.clipboard.writeText($("out").textContent);
