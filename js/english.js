// Terjemahan istilah utuh dan konstruksi CV. Uraian lain diterjemahkan per kalimat.
const terms = {
  ips: "Social Sciences",
  ipa: "Natural Sciences",
  "ilmu pengetahuan sosial": "Social Sciences",
  "ilmu pengetahuan alam": "Natural Sciences",
  "pemasaran digital": "Digital Marketing",
  "tingkat lanjut": "Advanced",
  "tingkat menengah": "Intermediate",
  "himpunan mahasiswa manajemen": "Management Students’ Association",
  "ketua divisi media dan komunikasi": "Head of Media and Communications",
  "teknik komputer dan jaringan": "Computer and Network Engineering",
  "rekayasa perangkat lunak": "Software Engineering",
  "lulus dengan predikat cum laude": "Graduated cum laude",
  "lulus dengan predikat sangat memuaskan": "Graduated with honors",
  "ketua divisi media dan komunikasi himpunan mahasiswa manajemen":
    "Head of Media and Communications, Management Students’ Association",
  "mengembangkan strategi pemasaran digital untuk meningkatkan brand awareness dan penjualan":
    "Developed digital marketing strategies to increase brand awareness and sales",
  "melakukan analisis performa kampanye menggunakan google analytics 4":
    "Analyzed campaign performance using Google Analytics 4",
  "mengoptimalkan kampanye google ads dan meta ads":
    "Optimized Google Ads and Meta Ads campaigns",
  "mengelola akun media sosial perusahaan":
    "Managed the company’s social media accounts",
  "menyusun kalender konten dan strategi promosi bulanan":
    "Planned the content calendar and monthly promotions",
  "melakukan riset kata kunci untuk optimasi seo":
    "Conducted keyword research to improve search rankings",
  "membuat laporan performa pemasaran digital":
    "Prepared digital marketing performance reports",
  "berkolaborasi dengan tim desain dan penjualan":
    "Collaborated with the design and sales teams",
  "membantu riset pasar dan analisis kompetitor":
    "Assisted with market research and competitor analysis",
  "membuat materi promosi digital": "Created digital marketing materials",
  "membantu penyusunan laporan pemasaran mingguan":
    "Helped prepare weekly marketing reports",
  "memberikan pelatihan strategi pemasaran media sosial":
    "Delivered training on social media marketing strategies",
  "skripsi mengenai pengaruh digital marketing terhadap keputusan pembelian konsumen":
    "Thesis on the impact of digital marketing on consumer purchasing decisions",
  "akuntansi dan keuangan lembaga": "Accounting and Institutional Finance",
  "sangat baik": "Very good",
  "sangat mahir": "Expert",
  "menengah atas": "Upper intermediate",
  "bahasa indonesia": "Indonesian",
  "bahasa inggris": "English",
  "bahasa mandarin": "Mandarin",
  "lulusan baru": "Recent graduate",
};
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
const rules = [
  [
    /^juara (\d+) (?:dalam )?(?:kompetisi|lomba) (.+?) (?:tingkat )?nasional(?: tahun)? (\d{4})$/i,
    (_, n, topic, year) =>
      /^[a-z ]+$/i.test(topic) &&
      /^(business plan|marketing|design|coding|debate|programming|accounting|english speech)$/i.test(
        topic,
      )
        ? `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n] || "th"} place, National ${topic} Competition, ${year}`
        : null,
  ],
  [
    /^mengelola anggaran (?:iklan|periklanan) digital (?:sebesar )?(?:rp\.?|idr)\s*([\d.,]+)\s*(juta|ribu|miliar|milyar|triliun)? per (bulan|tahun)$/i,
    (_, n, q, t) =>
      "Managed a " +
      (t.toLowerCase() === "bulan" ? "monthly" : "yearly") +
      " digital advertising budget of IDR " +
      englishNumber(n) +
      (q ? " " + amounts[q.toLowerCase()] : ""),
  ],
  [
    /^memimpin tim (?:pemasaran digital|digital marketing) (?:beranggotakan|sebanyak|yang terdiri dari) (\d+) orang$/i,
    (_, n) => "Led a digital marketing team of " + n + " people",
  ],
  [
    /^memimpin (\d+) anggota divisi media$/i,
    (_, n) => "Led a team of " + n + " in the media division",
  ],
  [
    /^mengelola publikasi untuk (\d+) kegiatan organisasi$/i,
    (_, n) => "Coordinated publicity for " + n + " events",
  ],
  [
    /^menjalin kerja sama dengan (\d+) mitra eksternal$/i,
    (_, n) => "Established partnerships with " + n + " external organizations",
  ],
  [
    /^memimpin program digitalisasi untuk (\d+) pelaku umkm$/i,
    (_, n) =>
      "Led a digital transformation program for " +
      n +
      " micro, small and medium-sized businesses",
  ],
  [
    /^membantu meningkatkan rata-rata omzet peserta sebesar ([\d.,]+)%$/i,
    (_, n) =>
      "Helped participants increase average revenue by " +
      englishNumber(n) +
      "%",
  ],
  [
    /^membantu pelaksanaan (\d+) kampanye digital$/i,
    (_, n) => "Helped launch " + n + " digital campaigns",
  ],
  [
    /^menyusun database lebih dari ([\d.,]+) calon pelanggan$/i,
    (_, n) =>
      "Built a database of more than " +
      englishNumber(n) +
      " prospective customers",
  ],
  [
    /^meningkatkan jumlah pengikut instagram dari ([\d.,]+) menjadi ([\d.,]+)$/i,
    (_, a, b) =>
      "Grew the Instagram following from " +
      englishNumber(a) +
      " to " +
      englishNumber(b),
  ],
  [
    /^menghasilkan lebih dari ([\d.,]+) leads dalam satu kampanye pemasaran$/i,
    (_, n) =>
      "Generated over " +
      englishNumber(n) +
      " leads in a single marketing campaign",
  ],
  [
    /^meningkatkan return on ad spend dari ([\d.,]+) menjadi ([\d.,]+)$/i,
    (_, a, b) =>
      "Increased return on ad spend from " +
      englishNumber(a) +
      " to " +
      englishNumber(b),
  ],
  [
    /^(?:berhasil )?(meningkatkan|menurunkan|mengurangi) (penjualan online|penjualan|trafik organik website|customer acquisition cost|engagement rate|biaya operasional|pendapatan|produktivitas|efisiensi) (?:sebesar )?([\d.,]+)%(?: dalam (\d+) (bulan|tahun))?$/i,
    (_, dir, subject, n, duration, unit) => {
      const noun = {
        "penjualan online": "online sales",
        penjualan: "sales",
        "trafik organik website": "organic website traffic",
        "biaya operasional": "operating costs",
        pendapatan: "revenue",
        produktivitas: "productivity",
        efisiensi: "efficiency",
        "engagement rate": "the engagement rate",
      };
      return (
        (/meningkatkan/i.test(dir) ? "Increased " : "Reduced ") +
        (noun[subject.toLowerCase()] || subject.toLowerCase()) +
        " by " +
        englishNumber(n) +
        "%" +
        (duration
          ? " in " +
            duration +
            " " +
            (unit === "bulan" ? "month" : "year") +
            (+duration === 1 ? "" : "s")
          : "")
      );
    },
  ],
];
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
export function direct(line, exact) {
  const t = line.trim().replace(/\s+/g, " "),
    s = t.replace(/[.]$/, ""),
    tail = t.endsWith(".") ? "." : "";
  if (!s) return line;
  const match = terms[s.toLowerCase()] || exact?.get(s.toLowerCase());
  if (typeof match === "string") return match + tail;
  for (const [pattern, replace] of rules) {
    const parts = s.match(pattern);
    if (parts) {
      const a = replace(...parts);
      if (a) return a + tail;
    }
  }
  if (
    /^(?:https?:\/\/|www\.)\S+$/i.test(t) ||
    (/^[A-Z0-9.+#%\s-]+$/.test(t) && !suspect(t))
  )
    return t;
  if (
    !suspect(s) &&
    /\b(?:marketing|specialist|senior|officer|intern|developer|analyst|manager|management|digital|media|strategist|sales|excel|leadership|professional|speaking|solving|google|meta|hubspot|canva|studio|business|project|analytics|team|leader|internship|accountant|director|designer|data analysis|engineer|administrator|certificate|certification|umkm go digital|communication|software|optimization)\b/i.test(
      s,
    ) &&
    !/(?:\b(?:staf|spesialis|manajer|ketua|anggota|analis|ahli|teknik|badan|desain|riset|industri|socialisasi|desainer|sertifikasi|kemampuan|koordinator|konten|bersama|berbasis)\b|\b(?:meng|meny|memp|meranc|berke|peny|terlib|pengo)\w+)/i.test(
      s,
    ) &&
    s.split(" ").length <= 6
  )
    return t;
  return null;
}
const startVerbs = {
  mengelola: ["manage", "Managed"],
  meningkatkan: ["increase", "Increased"],
  menyiapkan: ["prepare", "Prepared"],
  menyusun: ["compile", "Compiled"],
  memimpin: ["lead", "Led"],
  membuat: ["create", "Created"],
  menangani: ["handle", "Handled"],
  menganalisis: ["analyze", "Analyzed"],
  membantu: ["assist", "Assisted"],
  mengembangkan: ["develop", "Developed"],
  mengoptimalkan: ["optimize", "Optimized"],
  melakukan: ["conduct", "Conducted"],
  merancang: ["design", "Designed"],
};
export function polish(source, result) {
  let s = result
    .trim()
    .replace(/\bRp\s*(?=\d)/gi, "IDR ")
    .replace(/\bper months\b/gi, "per month")
    .replace(/\bper years\b/gi, "per year")
    .replace(/^Susceeded to increase/i, "Increased")
    .replace(/^(?:Successfully|Managed to) increase\b/i, "Increased");
  const verbs = startVerbs[source.split(/\s/)[0].toLowerCase()];
  if (verbs) s = s.replace(new RegExp("^" + verbs[0] + "\\b", "i"), verbs[1]);
  if (verbs && /(?:dan|serta)\s+me\w+/i.test(source)) {
    const past = {
      maintain: "maintained",
      schedule: "scheduled",
      compile: "compiled",
      prepare: "prepared",
      organize: "organized",
      create: "created",
      deliver: "delivered",
      analyze: "analyzed",
      monitor: "monitored",
      manage: "managed",
      develop: "developed",
      implement: "implemented",
      conduct: "conducted",
      coordinate: "coordinated",
      ensure: "ensured",
      process: "processed",
      update: "updated",
      provide: "provided",
      record: "recorded",
      lead: "led",
      improve: "improved",
      support: "supported",
      build: "built",
    };
    s = s.replace(/\b(?:and|as well as) (\w+)\b/g, (all, v) =>
      Object.hasOwn(past, v) ? "and " + past[v] : all,
    );
  }
  return s;
}
