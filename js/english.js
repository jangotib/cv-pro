export const degrees = {
  SD: "Primary School",
  SMP: "Junior High School",
  SMA: "High School Diploma",
  SMK: "Vocational High School Diploma",
  MA: "Islamic High School Diploma",
  D1: "One-Year Diploma",
  D2: "Two-Year Diploma",
  D3: "Associate Degree",
  D4: "Applied Bachelor’s Degree",
  S1: "Bachelor’s Degree",
  S2: "Master’s Degree",
  S3: "Doctoral Degree",
  Profesi: "Professional Degree",
  Sertifikat: "Certificate",
  Lainnya: "Other",
};
const places = {
  "jawa barat": "West Java",
  "jawa timur": "East Java",
  "jawa tengah": "Central Java",
  "jakarta selatan": "South Jakarta",
  "jakarta pusat": "Central Jakarta",
  "jakarta utara": "North Jakarta",
  "jakarta timur": "East Jakarta",
  "jakarta barat": "West Jakarta",
  "sumatera utara": "North Sumatra",
  "sumatera barat": "West Sumatra",
  "sumatera selatan": "South Sumatra",
  "sulawesi selatan": "South Sulawesi",
  "kalimantan timur": "East Kalimantan",
  "tangerang selatan": "South Tangerang",
  kabupaten: "Regency",
};
export function place(s) {
  return (s || "")
    .split(",")
    .map(
      (a) =>
        places[a.trim().toLowerCase()] ||
        a.trim().replace(/^Kabupaten (.+)$/i, "$1 Regency"),
    )
    .join(", ");
}
export function englishNumber(s) {
  return String(s).replace(/\d+(?:[.,]\d+)*/g, (n) =>
    n.includes(",") || /^\d{1,3}(?:\.\d{3})+$/.test(n)
      ? n.replace(/\./g, "_").replace(",", ".").replace(/_/g, ",")
      : n,
  );
}
const residue =
  /\b(?:untuk|serta|dengan|menjadi|hingga|sebagai|terhadap|sebesar|melalui|pada|oleh|dari|yang|dalam|berhasil|berpengalaman|menggunakan|membuat|melakukan|menyusun|mengelola|mengembangkan|meningkatkan|memimpin|membantu|menyiapkan|juara|kompetisi|nasional|penghargaan|pencapaian|pelanggan|divisi|himpunan|mahasiswa|jurusan|akuntansi|analis|teknik|manajemen|staf|jabatan|menyediakan|menjadwalkan|meningkat|tinggi|menjalankan|bertugas|mengatur|menteri|sekolah|pengurus|pemenang|bertugas|menurunkan|program studi|skripsi|lulusan|performa|analisis|strategi|kampanye|pemasaran|penjualan|keuangan|bulan|tahun|juta|miliar|orang|anggaran|iklan|kegiatan|pelatihan|kerja|pengalaman|keahlian|keterampilan|perusahaan|jabatan|bertanggung|pelayanan|berkolaborasi|beranggotakan|pengikut|keputusan|bisnis|pengembangan|pembuatan|menangani|secara|berbagai|konsumen|harian|bulanan|mingguan|laporan|tingkat|magang|pengelolaan|menjaga|penyusunan|bekerja|lulus|mencapai|pelaksanaan|dan)\b/i;
export function suspect(s) {
  return (
    residue.test(
      s.replace(
        /\b(?:PT|CV|Universitas|Institut|Politeknik|SM[AK]|SMP|SD)\s+(?:[A-Z][\p{L}.-]*|\d+)(?:\s+(?:[A-Z][\p{L}.-]*|\d+))*/gu,
        "",
      ),
    ) || /\bper months\b|\bper years\b|\bto increased\b/i.test(s)
  );
}
export function safe(source, value) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    suspect(value) ||
    /\[(?:kontak|email)\]/i.test(value)
  )
    return false;
  return cvNumbersMatch_(source, value, "en");
}
// Keep this pure comparison in sync between Apps Script and the browser.
export function cvNumbersMatch_(source, target, lang) {
  if (
    typeof target !== "string" ||
    !target.trim() ||
    /\[(kontak|email)\]|[\r\n]/i.test(target)
  )
    return false;
  const words = {};
  for (const list of [
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
    "nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas",
  ])
    list.split(" ").forEach((w, i) => (words[w] = String(i)));
  const scales = {
    ribu: 3,
    thousand: 3,
    juta: 6,
    million: 6,
    miliar: 9,
    milyar: 9,
    billion: 9,
    triliun: 12,
    trillion: 12,
  };
  function tokens(input, en) {
    let text = input
      .toLowerCase()
      .replace(
        /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](one|two|three|four|five|six|seven|eight|nine))?\b/g,
        (_, a, b) =>
          String(
            (2 +
              "twenty thirty forty fifty sixty seventy eighty ninety"
                .split(" ")
                .indexOf(a)) *
              10 +
              Number(words[b] || 0),
          ),
      )
      .replace(/\b[a-z]+\b/g, (w) =>
        Object.prototype.hasOwnProperty.call(words, w) ? words[w] : w,
      );
    text = text
      .replace(/\b([1-9]) hundred(?:[ -](?:and )?(\d{1,2})\b)?/g, (_, a, b) =>
        String(Number(a) * 100 + Number(b || 0)),
      )
      .replace(/\b([2-9]) belas\b/g, (_, a) => String(10 + Number(a)))
      .replace(/\b([2-9]) puluh(?: ([1-9])\b)?/g, (_, a, b) =>
        String(10 * Number(a) + Number(b || 0)),
      )
      .replace(/\b([1-9]) ratus(?: (\d{1,2})\b)?/g, (_, a, b) =>
        String(100 * Number(a) + Number(b || 0)),
      )
      .replace(
        /\b(\d+(?:[.,]\d+)*)\s*(juta|million|miliar|billion|triliun|trillion|thousand|ribu)?\s*(rupiah|idr)\b/g,
        (_, a, b) => "idr " + a + " " + (b || ""),
      );
    const found = [];
    text.replace(
      /(\bidr|\brp\.?|\busd|\beur|\$|€)?\s*([+−-]?)(\d+(?:[.,]\d+)*)(?:\s*(million|juta|billion|miliar|milyar|trillion|triliun|thousand|ribu)\b)?(?:\s*(%|percent\b|persen\b)|([+]))?/g,
      (_, unit, sign, n, scale, pct, plus) => {
        const group = en ? "," : ".",
          decimal = en ? "." : ",";
        const parts = n.split(decimal);
        if (
          parts.length > 2 ||
          (parts[1] || "").includes(group) ||
          (parts[0].includes(group) &&
            !(en ? /^\d{1,3}(,\d{3})+$/ : /^\d{1,3}(\.\d{3})+$/).test(parts[0]))
        ) {
          found.push("literal" + _.trim());
          return _;
        }
        let digits = parts[0].split(group).join("") + (parts[1] || "");
        let power = (scales[scale] || 0) - (parts[1] || "").length;
        digits = digits.replace(/^0+(?=\d)/, "");
        while (digits.length > 1 && digits.endsWith("0")) {
          digits = digits.slice(0, -1);
          power++;
        }
        const currency = /^(idr|rp)/.test(unit || "")
          ? "IDR"
          : unit === "€"
            ? "eur"
            : unit || "";
        found.push([
          currency,
          sign === "−" ? "-" : sign,
          digits,
          digits === "0" ? 0 : power,
          pct ? "%" : plus || "",
        ]);
        return _;
      },
    );
    return JSON.stringify(found);
  }
  return tokens(source, lang === "id") === tokens(target, lang !== "id");
}
