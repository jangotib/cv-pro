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
const amounts = {
  juta: "million",
  ribu: "thousand",
  miliar: "billion",
  milyar: "billion",
  triliun: "trillion",
};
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
  const nums = (s) => s.match(/\d+/g)?.join("/") || "";
  if (
    nums(source) !== nums(value) ||
    source.split("\n").filter((x) => x.trim()).length !==
      value.split("\n").filter((x) => x.trim()).length
  )
    return false;
  if ((source.match(/%/g) || []).length !== (value.match(/%/g) || []).length)
    return false;
  if (/\bRp\s*\d/i.test(source) && !/(?:IDR|Rp)\s*\d/i.test(value))
    return false;
  for (let [k, v] of Object.entries(amounts))
    if (
      new RegExp("\\b" + k + "\\b", "i").test(source) &&
      !value.toLowerCase().includes(v)
    )
      return false;
  return true;
}
