import { api, read, demo } from "./api.js";
import { safe, degrees } from "./english.js";
import { verifyTranslations } from "./bilingual.js";
// One installation, one trusted backend. Never accept a per-browser override.
const configured = demo ? "" : window.APP_CONFIG.GAS_URL || "";
export const address = () => configured;
try {
  localStorage.removeItem("cvp.ai.endpoint");
} catch {}
export async function providers() {
  if (!configured) throw Error("AI tidak tersedia.");
  const info = await read("catalog", true);
  if (!info?.ai?.length || typeof info.aiVersion !== "string")
    throw Error("Penyedia AI belum aktif.");
  return { ai: info.ai, aiVersion: info.aiVersion, url: configured };
}
export function ask(info, payload) {
  if (!configured || info.url !== configured) throw Error("AI tidak tersedia.");
  return api("ai", { ...payload, consent: true, version: info.aiVersion });
}
export async function translate(tasks, lang, info, live, progress) {
  // Expand degree codes in legacy education lines before digit checks.
  const lines = tasks.map((t) =>
    t.raw
      .split(/\r?\n/)
      .map((line) =>
        lang === "en"
          ? line.replace(
              /^(\s*)(S[123]|D[1234])(?=\s|$)/,
              (_, pad, code) => pad + degrees[code],
            )
          : line,
      ),
  );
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
        "Sebagian hasil AI masih bercampur bahasa atau mengubah angka. Coba lagi atau sunting hasilnya.",
      );
  }
  return {
    values: lines.map((row) =>
      row.map((s) => (s.trim() ? answers.get(s.trim()) : s)).join("\n"),
    ),
    source: [...receipts].join(", ") || "AI · Apps Script",
  };
}
