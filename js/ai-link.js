import { api, read, demo } from "./api.js";
import { safe } from "./english.js";
import { verifyTranslations } from "./bilingual.js";
export const configured = (!demo && window.APP_CONFIG.GAS_URL) || "";
const key = "cvp.ai.endpoint";
export const address = () => configured || localStorage.getItem(key) || "";
export function remember(url) {
  if (configured) return;
  if (!url) localStorage.removeItem(key);
  else {
    validate(url);
    localStorage.setItem(key, url);
  }
}
function validate(url) {
  if (
    !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
      url,
    )
  )
    throw Error(
      "Masukkan URL Web App Apps Script milik Anda yang berakhiran /exec.",
    );
}
// A user-selected deployment never receives a CV Pro account token.
async function anonymous(url, action, payload) {
  validate(url);
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    action === "ai" ? 180000 : 45000,
  );
  let response;
  try {
    const r = await fetch(url, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      signal: controller.signal,
      body: JSON.stringify({ action, payload }),
    });
    if (!r.ok) throw Error();
    response = await r.json();
  } catch (e) {
    throw Error(
      controller.signal.aborted
        ? "Waktu tunggu Apps Script habis. Periksa riwayat Eksekusi sebelum mencoba lagi."
        : "Gagal menghubungi Apps Script. Periksa internet, URL /exec dan akses Web App.",
    );
  } finally {
    clearTimeout(timer);
  }
  if (!response?.ok)
    throw Error(
      String(
        response?.error?.message || "Respons Apps Script tidak valid.",
      ).slice(0, 220),
    );
  return response.data;
}
export async function providers(url = address()) {
  if (!url)
    throw Error(
      "Hubungkan Apps Script Anda melalui Koneksi AI terlebih dahulu.",
    );
  const info = configured
    ? await read("catalog", true)
    : (await anonymous(url, "batch", { calls: [{ action: "catalog" }] }))?.[0];
  if (!Array.isArray(info?.ai) || typeof info.aiVersion !== "string")
    throw Error(
      "Perbarui deployment Apps Script CV Pro. Informasi penyedia AI tidak ditemukan.",
    );
  if (!info.ai.length)
    throw Error(
      "Belum ada penyedia aktif dengan kunci API. Buka Admin → Penyedia AI untuk mengaktifkan dan menguji model.",
    );
  return { ai: info.ai, aiVersion: info.aiVersion, url };
}
export function ask(info, payload) {
  const request = { ...payload, consent: true, version: info.aiVersion };
  return configured ? api("ai", request) : anonymous(info.url, "ai", request);
}
export async function translate(tasks, lang, info, live, progress) {
  const lines = tasks.map((t) => t.raw.split(/\r?\n/));
  const unique = [
    ...new Set(
      lines
        .flat()
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const answers = new Map(),
    receipts = new Set();
  let batches = [],
    batch = [],
    size = 2;
  for (const s of unique) {
    const n = JSON.stringify(s).length + 1;
    if (n > 8800)
      throw Error("Pisahkan uraian yang terlalu panjang dengan baris baru.");
    if (batch.length && (size + n > 4800 || batch.length >= 55)) {
      batches.push(batch);
      batch = [];
      size = 2;
    }
    batch.push(s);
    size += n;
  }
  if (batch.length) batches.push(batch);
  for (const [i, group] of batches.entries()) {
    let raw = group;
    for (let pass = 0; pass < 2 && raw.length; pass++) {
      if (!live()) return;
      progress(i + 1, batches.length, pass);
      const reply = await ask(info, {
        kind: "fields",
        lang,
        text: JSON.stringify(raw),
        receipt: true,
      });
      if (!live()) return;
      let result;
      try {
        result = JSON.parse(
          (typeof reply === "string" ? reply : reply.text).replace(
            /^```(?:json)?\s*|\s*```$/gi,
            "",
          ),
        );
        verifyTranslations(raw, result);
      } catch {
        if (!pass) continue;
        throw Error(
          "Jawaban AI tidak lengkap atau angka berubah. Periksa uraian dan coba lagi.",
        );
      }
      if (reply.provider)
        receipts.add([reply.provider, reply.model].filter(Boolean).join(" · "));
      raw = raw.filter((s, k) => {
        const text = result[k].trim();
        if (/[\r\n]/.test(text) || (lang === "en" && !safe(s, text)))
          return true;
        answers.set(s, text);
        return false;
      });
    }
    if (raw.length)
      throw Error(
        "Sebagian hasil AI masih bercampur bahasa atau mengubah angka. Uji model lain di Admin → Penyedia AI lalu coba lagi.",
      );
  }
  return {
    values: lines.map((row) =>
      row.map((s) => (s.trim() ? answers.get(s.trim()) : s)).join("\n"),
    ),
    source: [...receipts].join(", ") || "AI · Apps Script",
  };
}
