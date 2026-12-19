import { api, read, demo } from "./api.js";
import { safe, degrees, englishNumber } from "./english.js";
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
  // S1 in a sentence is an academic qualification, not a numeric achievement.
  const lines = tasks.map((t) =>
    t.raw
      .split(/\r?\n/)
      .map((line) =>
        lang === "en"
          ? line.replace(
              /\b([SD])-?([1-4])\b/g,
              (token, type, n) => degrees[type + n] || token,
            )
          : line,
      ),
  );
  const summaries = new Set(
    lines.flatMap((row, i) =>
      tasks[i].path === "summary" ? row.map((v) => v.trim()) : [],
    ),
  );
  function guard(line) {
    const terms = [];
    if (lang !== "en" || !summaries.has(line) || line.includes("CVLOCK"))
      return { input: line, restore: (t) => t };
    const input = line.replace(
      /\bGoogle Analytics 4\b|\b(?:IDR|Rp\.?)\s*\d+(?:[.,]\d+)*(?:\s*(?:juta|miliar|milyar|ribu|triliun))?\b|\d+(?:[.,]\d+)*%?/gi,
      (token) => {
        let v = englishNumber(token)
          .replace(/^(?:rp\.?|idr)\s*/i, "IDR ")
          .replace(
            /\s*(juta|miliar|milyar|ribu|triliun)$/i,
            (_, m) =>
              " " +
              {
                juta: "million",
                miliar: "billion",
                milyar: "billion",
                ribu: "thousand",
                triliun: "trillion",
              }[m.toLowerCase()],
          );
        return "CVLOCK" + terms.push(v) + "X";
      },
    );
    return {
      input,
      restore: (t) => {
        if (
          typeof t !== "string" ||
          terms.some((_, i) => t.split("CVLOCK" + (i + 1) + "X").length !== 2)
        )
          return null;
        const v = t.replace(
          /CVLOCK(\d+)X/g,
          (_, n) => terms[n - 1] || "CVLOCK",
        );
        return v.includes("CVLOCK") ? null : v;
      },
    };
  }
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
      const guarded = raw.map((s) =>
        pass ? guard(s) : { input: s, restore: (t) => t },
      );
      let reply;
      try {
        reply = await ask(info, {
          kind: "fields",
          lang,
          text: JSON.stringify(guarded.map((x) => x.input)),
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
        result[k] = guarded[k].restore(result[k]);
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
