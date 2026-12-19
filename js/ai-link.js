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
  tasks.forEach((t, i) => {
    const previous = t.prior?.split(/\r?\n/);
    if (!t.completed || previous?.length !== lines[i].length) return;
    lines[i].forEach((s, j) => {
      if (t.completed[j] && s.trim() && valid(s.trim(), previous[j]))
        answers.set(s.trim(), previous[j]);
    });
  });
  function valid(s, value) {
    try {
      verifyTranslations([s], [value], lang);
      return lang !== "en" || safe(s, value);
    } catch {
      return false;
    }
  }
  let failure = "";
  let batches = [],
    batch = [],
    size = 2;
  for (const s of unique) {
    if (answers.has(s)) continue;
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
  outer: for (const [i, group] of batches.entries()) {
    let raw = group;
    for (let pass = 0; pass < 2 && raw.length; pass++) {
      if (!live()) return;
      progress(i + 1, batches.length, pass);
      let reply;
      try {
        reply = await ask(info, {
          kind: "fields",
          lang,
          text: JSON.stringify(raw),
          receipt: true,
          lineChecks: true,
        });
      } catch (err) {
        if (
          /format jawaban|isi atau angka/i.test(err.message) &&
          !pass &&
          !/429|kuota/i.test(err.message)
        )
          continue;
        failure = err.message || "AI tidak tersedia";
        break outer;
      }
      if (!live()) return;
      let result;
      try {
        result = JSON.parse(
          (typeof reply === "string" ? reply : reply.text).replace(
            /^```(?:json)?\s*|\s*```$/gi,
            "",
          ),
        );
        if (!Array.isArray(result) || result.length !== raw.length)
          throw Error();
      } catch {
        if (pass) failure = "Format jawaban tidak sesuai";
        continue;
      }
      if (reply.provider)
        receipts.add([reply.provider, reply.model].filter(Boolean).join(" · "));
      raw = raw.filter((s, k) => {
        if (!valid(s, result[k])) return true;
        answers.set(s, result[k].trim());
        return false;
      });
    }
  }
  const missing = lines
    .flat()
    .filter((s) => s.trim() && !answers.has(s.trim())).length;
  const sections = [
    ...new Set(
      tasks.flatMap((t, i) =>
        lines[i].some((s) => s.trim() && !answers.has(s.trim()))
          ? [t.path.split(".")[0]]
          : [],
      ),
    ),
  ];
  const rows = lines.map((row, i) => {
    const done = row.map((s) => !s.trim() || answers.has(s.trim()));
    const original = tasks[i].raw.split(/\r?\n/);
    if (!row.some((s) => answers.has(s.trim()))) return null;
    return {
      value: row.map((s, j) => answers.get(s.trim()) ?? original[j]).join("\n"),
      pending: done.every(Boolean) ? null : done,
    };
  });
  return {
    rows,
    sections,
    missing,
    failure,
    source: [...receipts].join(", ") || "AI · Apps Script",
  };
}
