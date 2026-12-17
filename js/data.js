// Data awal dan aturan yang juga dijalankan di Apps Script.
var CVP = (() => {
  const types = [
    "ATS Classic",
    "ATS Modern",
    "ATS Professional",
    "ATS Graduate",
    "ATS Executive",
  ];
  const plans = [
    "CV Basic",
    "CV Bilingual",
    "Complete",
    "Complete Bilingual",
  ].map((Nama, i) => ({
    PackageID: "PKG00" + (i + 1),
    Nama,
    Harga: i ? 15000 : 10000,
    TermasukSurat: i >= 2,
    JumlahBahasa: 1 + (i % 2),
    ZIP: i === 3,
    MasaUnduhHari: 7,
    Status: "Aktif",
  }));
  const templates = types.map((Nama, i) => ({
    TemplateID: "T" + i,
    Nama,
    Versi: 1,
    Status: "Aktif",
  }));
  const labels = [
    [
      "Ringkasan",
      "Pendidikan",
      "Pengalaman",
      "Keahlian",
      "Organisasi & Proyek",
      "Sertifikasi & Prestasi",
    ],
    [
      "Summary",
      "Education",
      "Experience",
      "Skills",
      "Projects & Volunteering",
      "Certifications & Awards",
    ],
  ];
  function lines(c, l) {
    let f = c[l === "id" ? "idn" : "en"],
      seq = [
        [0, 2, 1, 3, 4, 5],
        [0, 3, 2, 1, 4, 5],
        [0, 2, 3, 4, 1, 5],
        [1, 4, 5, 3, 2, 0],
        [0, 5, 2, 4, 3, 1],
      ][+c.template.slice(1)] || [0, 2, 1, 3, 4, 5];
    return seq
      .map((i) => [labels[+(l === "en")][i], String(f[i] || "").trim()])
      .filter((r) => r[1]);
  }
  function order(p, P, T) {
    let a = P.find((x) => x.PackageID === p.plan && x.Status === "Aktif"),
      c = p.cv;
    if (
      !a ||
      !T.some((x) => x.TemplateID === c.template && x.Status === "Aktif") ||
      !["id", "en"].includes(p.lang) ||
      !c.nama?.trim() ||
      !(c.email || c.hp)
    )
      throw Error("Periksa profil, template dan paket.");
    let docs = [];
    for (let l of a.JumlahBahasa === 2 ? ["id", "en"] : [p.lang]) {
      if (!lines(c, l).length) throw Error("Lengkapi CV " + l.toUpperCase());
      docs.push([l, "CV"]);
      if (a.TermasukSurat) {
        if (!p.job.company || !p.job.role || !p.job[l]?.letter?.trim())
          throw Error("Lengkapi surat " + l.toUpperCase());
        docs.push([l, "Surat"]);
      }
    }
    return { docs, amount: Number(a.Harga), zip: a.ZIP, days: a.MasaUnduhHari };
  }
  const categories = [
    "Deret angka",
    "Sinonim",
    "Antonim",
    "Silogisme",
    "Logika dasar",
  ];
  const words = [
    "abadi kekal sementara",
    "akurat tepat keliru",
    "aktif giat pasif",
    "andal tepercaya meragukan",
    "anggun elok kikuk",
    "awal mula akhir",
    "banyak berlimpah sedikit",
    "berani gagah takut",
    "besar akbar kecil",
    "cerdas pandai bodoh",
    "cepat lekas lambat",
    "damai tenteram kacau",
    "dekat akrab jauh",
    "dinamis bergerak statis",
    "efisien hemat boros",
    "elastis lentur kaku",
    "fasih lancar gagap",
    "gelap kelam terang",
    "harmonis serasi bertentangan",
    "hemat irit royal",
    "indah cantik buruk",
    "jujur tulus curang",
    "kaya makmur miskin",
    "kuat tangguh lemah",
    "lancar mulus tersendat",
    "legal sah ilegal",
    "luas lapang sempit",
    "mahal tinggi murah",
    "maksimal tertinggi minimal",
    "mudah gampang sulit",
    "mutlak absolut relatif",
    "optimis yakin pesimis",
    "orisinal asli tiruan",
    "pasti tentu ragu",
    "penting esensial sepele",
    "permanen tetap sementara",
    "rajin tekun malas",
    "ramai riuh sepi",
    "rasional logis irasional",
    "rendah pendek tinggi",
    "ringkas singkat panjang",
    "rusak hancur utuh",
    "sabar tabah gegabah",
    "sama serupa berbeda",
    "sederhana bersahaja mewah",
    "senang gembira sedih",
    "subur produktif tandus",
    "tajam runcing tumpul",
    "tebal lebat tipis",
    "tertib teratur semrawut",
  ].map((x) => x.split(" "));
  function questions() {
    return Array.from({ length: 250 }, (_, i) => {
      let g = Math.floor(i / 50),
        n = i % 50,
        k = 2 + (n % 7),
        a = n + 3,
        q,
        opts,
        why;
      if (!g) {
        let t = (j) => a + j * k + (n % 2 ? j * j : 0);
        q = [0, 1, 2, 3, 4].map(t).join(", ") + ", …";
        opts = [5, 6, 7, 8].map(t).map(String);
        why =
          n % 2 ? "Selisih meningkat 2 setiap langkah." : "Selalu tambah " + k;
      } else if (g < 3) {
        let w = words[n];
        q = (g === 1 ? "Padanan" : "Lawan") + " kata “" + w[0] + "” adalah …";
        opts = [w[g], ...[7, 18, 31].map((j) => words[(n + j) % 50][g])];
        why = categories[g] + " dari " + w[0] + " adalah " + w[g] + ".";
      } else if (g === 3) {
        let subj = [
            "peserta",
            "pelamar",
            "mentor",
            "siswa",
            "pemandu",
            "editor",
            "relawan",
            "staf",
            "penulis",
            "teknisi",
          ][n % 10],
          verb = ["mendaftar", "lulus", "hadir", "berlatih", "terpilih"][n % 5],
          name = ["Ayu", "Rudi", "Sari", "Dewi", "Bima"][Math.floor(n / 10)];
        q =
          "Semua " +
          subj +
          " yang " +
          verb +
          " menerima kartu. " +
          name +
          (n % 2
            ? " tidak menerima kartu."
            : " adalah " + subj + " yang " + verb + ".") +
          " Apa yang pasti?";
        opts =
          n % 2
            ? [
                "Bukan " + subj + " yang " + verb,
                "Menerima kartu",
                "Pasti " + subj,
                "Pasti " + verb,
              ]
            : [
                "Menerima kartu",
                "Tidak menerima kartu",
                "Bukan " + subj,
                "Belum tentu mendapat kartu",
              ];
        why =
          n % 2
            ? "Tanpa kartu, syarat gabungan tidak terpenuhi."
            : "Syarat menerima kartu terpenuhi.";
      } else {
        q =
          "Antrean berisi " +
          (a + k) +
          " orang. Dita urutan ke-" +
          k +
          " dari depan. Urutan dari belakang?";
        opts = [a + 1, a, a + 2, a - 1].map(String);
        why = "Jumlah orang dikurangi urutan dari depan, lalu tambah satu.";
      }
      return {
        QuestionID: "Q" + (i + 1),
        Kategori: categories[g],
        Soal: q,
        Opsi: opts,
        Jawaban: opts[0],
        Pembahasan: why,
        Level: "Dasar",
        Status: "Aktif",
      };
    });
  }
  const scripts = [
    [
      "Ekspektasi",
      "Untuk peran ini saya mengharapkan kompensasi sekitar @. Apakah sesuai anggaran tim?",
      "I am looking for around @ for this role. Does that fit your budget?",
    ],
    [
      "Tawaran awal",
      "Terima kasih atas tawarannya. Apakah ada ruang untuk menyesuaikan gaji ke @?",
      "Thank you for the offer. Could we discuss bringing the salary to @?",
    ],
    [
      "Kenaikan",
      "Berdasarkan tanggung jawab terbaru saya, dapatkah kita membahas penyesuaian ke @?",
      "Given my expanded responsibilities, could we review my salary and consider @?",
    ],
    [
      "Benefit",
      "Jika @ belum memungkinkan, apakah ada opsi tunjangan tambahan?",
      "If @ is outside the range, could we discuss additional benefits?",
    ],
    [
      "Gaji sebelumnya",
      "Saya ingin fokus pada nilai posisi ini. Target saya @.",
      "I would prefer to focus on this role. My target is @.",
    ],
    [
      "Lulusan baru",
      "Saya antusias memulai karier di sini. Apakah @ sesuai rentang untuk posisi pemula?",
      "I am excited to start my career here. Is @ within the entry-level range?",
    ],
    [
      "Remote",
      "Untuk peran jarak jauh ini, apakah @ sudah termasuk biaya perangkat?",
      "For this remote role, does @ include an equipment allowance?",
    ],
    [
      "Terima",
      "Saya menerima tawaran sebesar @. Mohon kirimkan rincian tertulis.",
      "I am pleased to accept the offer of @. Please send the written terms.",
    ],
    [
      "Tolak",
      "Terima kasih. Saya belum bisa menerima tawaran ini karena target saya @.",
      "Thank you for your time. I must decline as my compensation target is @.",
    ],
  ].map(([Skenario, ScriptID, ScriptEN], i) => ({
    ID: "N" + i,
    Skenario,
    ScriptID,
    ScriptEN,
    Status: "Aktif",
  }));
  return {
    order,
    lines,
    labels,
    categories,
    seed: () => ({
      Package_Master: plans,
      CV_Templates: templates,
      Question_Bank: questions(),
      Salary_Master: [],
      Negotiation_Scripts: scripts,
    }),
  };
})();
