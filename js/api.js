const url = window.APP_CONFIG.GAS_URL;
export const demo = url === "./exec";
export let token = sessionStorage.cvp || "";
let epoch = 0,
  batch = [],
  inflight = {},
  scheduled = false;
export function forget() {
  sessionStorage.clear();
  token = "";
  epoch++;
  inflight = {};
}
async function send(action, payload, tries = 1) {
  let res;
  const timeout = new AbortController();
  const timer = setTimeout(
    () => timeout.abort(),
    action === "ai" ? 385000 : 45000,
  );
  try {
    res = await (
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ token, action, payload }),
        signal: timeout.signal,
        redirect: "follow",
        credentials: "same-origin",
        referrerPolicy: "no-referrer",
      })
    ).json();
  } catch (e) {
    if (action === "batch" && tries) return send(action, payload, 0);
    if (timeout.signal.aborted)
      throw Error("Waktu tunggu habis. Silakan coba lagi.");
    throw Error(
      "Layanan tidak dapat dihubungi. Periksa koneksi internet Anda.",
    );
  } finally {
    clearTimeout(timer);
  }
  if (typeof res?.ok !== "boolean" || (!res.ok && !res.error))
    throw Error("Respons server belum valid. Silakan coba lagi.");
  if (!res.ok) {
    if (res.error.code === "SERVER_BUSY" && tries)
      return send(action, payload, 0);
    if (res.error.code === "AUTH") forget();
    throw Error(res.error.message);
  }
  return res.data;
}
async function flush() {
  scheduled = false;
  let q = batch.splice(0, 10),
    v = epoch;
  if (batch.length) schedule();
  try {
    let arr = await send("batch", { calls: q.map((x) => ({ action: x.a })) });
    q.forEach(({ a, ok }, i) => {
      if (v === epoch) {
        try {
          sessionStorage["db" + a] = JSON.stringify([Date.now(), arr[i]]);
        } catch {}
        ok(arr[i]);
      } else if (token || a === "catalog") {
        delete inflight[a];
        read(a, true).then(ok, q.find((x) => x.a === a).no);
      } else ok(null);
    });
  } catch (e) {
    q.forEach((x) => x.no(e));
  }
}
function schedule() {
  if (!scheduled) {
    scheduled = true;
    queueMicrotask(flush);
  }
}
export function cached(a) {
  return JSON.parse(sessionStorage["db" + a] || "null")?.[1];
}
export function read(a, force = false) {
  let old = JSON.parse(sessionStorage["db" + a] || "null");
  if (!force && old && Date.now() - old[0] < 30000)
    return Promise.resolve(old[1]);
  if (!inflight[a])
    inflight[a] = new Promise((ok, no) => {
      batch.push({ a, ok, no });
      schedule();
    }).finally(() => delete inflight[a]);
  return inflight[a];
}
export async function api(a, p = {}) {
  if (!url) throw Error("Layanan belum tersedia di situs ini.");
  let r = await send(a, p);
  if (a.startsWith("ai.")) {
    if (["ai.simpan", "ai.hapus", "ai.kunci"].includes(a)) {
      sessionStorage.removeItem("dbadmin");
      sessionStorage.removeItem("dbcatalog");
    }
    return r;
  }
  if (a === "login") {
    token = r.token;
    sessionStorage.cvp = token;
    delete r.token;
  }
  if (!["ai", "event", "download"].includes(a)) {
    epoch++;
    sessionStorage.removeItem("dbme");
    sessionStorage.removeItem("dbadmin");
    if (a === "update") sessionStorage.removeItem("dbcatalog");
  }
  return r;
}
