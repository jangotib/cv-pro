import { angles } from "./bilingual.js";
import { suspect } from "./english.js";

// The vacancy and previous draft are context only. Never use them as evidence.
function clean(value) {
  return String(value || "")
    .replace(
      /(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w.-]+|(?:\+?62|0)\d[\d ()-]{7,}\d/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}
export function targetedFacts(c, k, angle, description) {
  const [last, education, experience, skills, projects, awards] = c[k];
  const en = k === "en";
  const profile = {
    pendidikan: clean(education),
    pengalaman: clean(experience),
    keahlian: clean(skills),
    proyek: clean(projects),
    sertifikasiDanPrestasi: clean(awards),
  };
  const vacancy = clean(description);
  if (!vacancy)
    throw Error(
      en
        ? "Paste the actual qualifications or duties, not just a link."
        : "Tempel kualifikasi atau tugas dari iklan lowongan. Tautan saja belum cukup.",
    );
  if (!Object.values(profile).some(Boolean))
    throw Error(
      en
        ? "Add at least one CV detail first."
        : "Isi riwayat atau keahlian di CV terlebih dahulu.",
    );
  const data = {
    fokus:
      "Kecocokan dengan kualifikasi dan tanggung jawab lowongan. Soroti " +
      angles[angle][0].toLowerCase() +
      " bila relevan. Gunakan hanya bukti dari faktaCV. Syarat lowongan dan jabatan tujuan bukan kualifikasi pelamar.",
    jabatanTujuan: clean(c["role" + k]),
    lowonganSebagaiKonteks: vacancy,
    faktaCV: profile,
    hindariMengulang: clean(last).slice(0, 400),
  };
  if (JSON.stringify(data).length > 9000) data.hindariMengulang = "";
  if (JSON.stringify(data).length > 9000)
    throw Error(
      en
        ? "The combined text is too long. Keep only key duties and qualifications."
        : "Gabungan uraian CV dan lowongan terlalu panjang. Sisakan tanggung jawab dan kualifikasi utama.",
    );
  return data;
}

export function validateSummary(result, data, k) {
  const en = k === "en";
  const text = typeof result === "string" ? result.trim() : "";
  if (
    !text ||
    text.length > 1200 ||
    /^[\[{]/.test(text) ||
    /\[(email|kontak)\]/i.test(text)
  )
    throw Error(
      en
        ? "AI returned an incomplete summary. Try again."
        : "Ringkasan AI belum lengkap. Coba lagi.",
    );
  if (en && suspect(text))
    throw Error(
      "The response still contains Indonesian text. Please regenerate the summary.",
    );
  const numbers = (s) =>
    (s.match(/\d+(?:[.,]\d+)*\s*%?/g) || []).map((x) =>
      x.replace(/\s/g, "").replace(/,/g, "."),
    );
  const evidence = new Set(numbers(Object.values(data.faktaCV).join(" ")));
  if (numbers(text).some((n) => !evidence.has(n)))
    throw Error(
      en
        ? "The AI added a number missing from your CV. Try another focus."
        : "AI menambahkan angka yang tidak tercantum di CV. Coba buat ulang dengan fokus lain.",
    );
  return text;
}
