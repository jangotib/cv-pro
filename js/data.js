// Data awal dan aturan yang juga dijalankan di Apps Script.
var CVP = (() => {
  const types = [
    "ATS Klasik",
    "Lulusan Baru · Foto",
    "Administrasi · Dua Kolom",
    "Teknik & Proyek",
    "Manajerial · Dua Kolom",
    "Penjualan · Foto",
    "ATS Minimalis",
    "Kreatif & Portofolio",
    "Eksekutif · Kronologis",
    "Keuangan & Audit",
  ];
  const orders = [
    [0, 3, 2, 4, 1, 5],
    [0, 2, 1, 3, 4, 5],
    [0, 2, 4, 1, 3, 5],
    [0, 3, 2, 4, 1, 5],
    [0, 1, 3, 2, 4, 5],
    [0, 3, 2, 1, 4, 5],
    [0, 2, 1, 3, 4, 5],
    [2, 4, 0, 1, 3, 5],
    [0, 1, 2, 3, 4, 5],
    [0, 3, 2, 1, 5, 4],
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
    Versi: 2,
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
      seq = orders[+c.template.slice(1)] || orders[0];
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
      layout(c, l);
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

  // A4 layout shared with GAS. Widths in thousandths of a point.
  const widths = [
    [
      278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
      278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
      584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667,
      556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
      278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222,
      222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500,
      500, 500, 334, 260, 334, 584,
    ],
    [
      278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278,
      278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584,
      584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611,
      833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333,
      278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278,
      556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556,
      500, 389, 280, 389, 584,
    ],
  ];
  const portraits = [1, 2, 4, 5, 7, 8];
  function measure(s, z, b) {
    return (
      (Array.from(s).reduce(
        (w, ch) => w + (widths[+!!b][ch.charCodeAt(0) - 32] || 720),
        0,
      ) *
        z) /
      1000
    );
  }
  function wrap(s, w, z, b) {
    let out = [];
    for (let line of String(s).split(/\r?\n/)) {
      let a = "";
      for (let t of line.trim().split(/\s+/)) {
        if (a && measure(a + " " + t, z, b) > w) {
          out.push(a);
          a = "";
        }
        if (measure(t, z, b) > w) {
          for (let ch of t) {
            if (measure(a + ch, z, b) > w) {
              out.push(a);
              a = "";
            }
            a += ch;
          }
        } else a += (a ? " " : "") + t;
      }
      if (a) out.push(a);
    }
    return out;
  }
  function layout(c, l) {
    const t = +c.template.slice(1),
      eng = l === "en",
      key = eng ? "en" : "idn",
      f = c[key],
      color = [
        "#151515",
        "#764c39",
        "#537572",
        "#bc7608",
        "#303b50",
        "#00458c",
        "#7154aa",
        "#13797e",
        "#262d39",
        "#202e50",
      ][t],
      ink = "#222832",
      navy = "#303b50",
      white = "#ffffff",
      role = c["role" + key] || "",
      name = c.nama || (eng ? "Your name" : "Nama Anda"),
      city = eng
        ? (c.city || "").replace(
            /\b(Jawa Barat|Jawa Tengah|Jawa Timur|Jakarta Selatan|Jakarta Barat|Jakarta Utara|Jakarta Timur|Jakarta Pusat)\b/gi,
            (v) =>
              ({
                "jawa barat": "West Java",
                "jawa tengah": "Central Java",
                "jawa timur": "East Java",
                "jakarta selatan": "South Jakarta",
                "jakarta barat": "West Jakarta",
                "jakarta timur": "East Jakarta",
                "jakarta utara": "North Jakarta",
                "jakarta pusat": "Central Jakarta",
              })[v.toLowerCase()],
          )
        : c.city,
      contacts = [c.email, c.hp, city, c.link, c.web].filter(Boolean),
      photo =
        portraits.includes(t) &&
        /^\/9j\/[a-zA-Z0-9+/=]{10,16000}$/.test(c.photo || "")
          ? c.photo
          : "",
      pages = [];
    function page(n) {
      if (!pages[n]) {
        const a = (pages[n] = []);
        a.push({ r: [0, 0, 595, 842], color: white });
        if (t === 2) a.push({ r: [0, 0, 197, 842], color: "#dce6e5" });
        if (t === 4 && n) a.push({ r: [0, 0, 193, 842], color: navy });
      }
      return pages[n];
    }
    const rect = (n, x, y, w, h, color) =>
        page(n).push({ r: [x, y, w, h], color }),
      text = (n, x, y, s, z, b = false, color = ink, i = false) =>
        page(n).push({ x, y, s, z, b, color, i });
    let x = 36,
      w = 523,
      y = 36,
      center = t === 0,
      header = t === 8 ? white : color;
    if (t === 2) {
      x = 221;
      w = 348;
      y = photo ? 74 : 40;
    }
    if (t === 8 || t === 4)
      rect(0, 0, 0, 595, 160, t === 8 ? color : "#f1f2f4");
    let back = page(0)[page(0).length - 1];
    if (photo) {
      let size = [0, 94, 106, 0, 108, 104, 0, 116, 92, 0][t],
        px = t === 2 ? 45 : 36;
      page(0).push({
        photo,
        x: px,
        y: t === 2 ? 40 : 27,
        size,
        round: ![1, 5].includes(t),
      });
      if (t !== 2) {
        x = px + size + 24;
        w = 559 - x;
      }
    }
    function head(str, z, b, col, italic = false) {
      for (let s of wrap(str, w, z, b)) {
        text(
          0,
          x + (center ? (w - measure(s, z, b)) / 2 : 0),
          y + z,
          s,
          z,
          b,
          col,
          italic,
        );
        y += z * 1.16;
      }
    }
    let nz = [27, 25, 30, 26, 32, 38, 31, 39, 27, 38][t];
    if (t === 7) {
      const [first, ...rest] = name.split(" ");
      head(first, nz, true, ink);
      if (rest.length) head(rest.join(" "), 33, false, ink);
    } else
      head([6, 9].includes(t) ? name : name.toUpperCase(), nz, t !== 2, header);
    if (role)
      head(
        [0, 3, 6, 9].includes(t) ? role.toUpperCase() : role,
        t === 9 ? 12 : 15,
        [0, 6, 9].includes(t),
        t === 8 ? white : t === 9 ? "#375fad" : ink,
      );
    y += 7;
    if ([4, 7].includes(t)) {
      x = 36;
      w = 523;
      y = Math.max(y, photo ? 158 : 95);
    }
    if ([5, 8].includes(t)) {
      rect(0, x, y, w, 1, t === 8 ? "#aeb8c5" : color);
      y += 8;
    }
    if (t === 1) {
      for (let [label, v] of [
        [eng ? "Address" : "Alamat", city],
        ["Email", c.email],
        [eng ? "Phone" : "Telepon", c.hp],
        ["LinkedIn", c.link],
        [eng ? "Website" : "Portofolio", c.web],
      ]) {
        if (!v) continue;
        text(0, x, y + 11, label, 11, true);
        x += 94;
        w -= 94;
        head(v, 11, false, ink);
        x -= 94;
        w += 94;
        y += 2;
      }
    } else if (t !== 2)
      head(
        contacts.join("   |   "),
        t === 9 ? 10 : 11,
        false,
        t === 8 ? white : ink,
      );
    y += 12;
    if ([3, 7, 9].includes(t))
      rect(
        0,
        36,
        y,
        523,
        t === 7 ? 6 : 1.7,
        t === 3 ? "#e2a432" : t === 7 ? "#16babc" : color,
      );
    if (photo && [1, 5, 8].includes(t)) y = Math.max(y, 143);
    if (t === 4 || t === 8) {
      back.r[3] = y + 10;
      if (t === 4) rect(0, 0, y + 10, 193, 832 - y, navy);
      y += 20;
    }
    if (y > 730) throw Error("Persingkat profil dan kontak.");
    const sections = labels[+eng].slice();
    sections.push(
      eng ? "Contact" : "Kontak",
      eng ? "References" : "Referensi",
      eng ? "Languages" : "Bahasa",
    );
    const refs = [0, 1]
      .filter((i) => c["refName" + i])
      .map((i) =>
        [c["refName" + i], c["refRole" + key + i], c["refContact" + i]]
          .filter(Boolean)
          .join("\n"),
      );
    const groups = c["groups" + key];
    const grouped =
      groups &&
      ["soft", "tech", "language"].every((k) => Array.isArray(groups[k])) &&
      [...groups.soft, ...groups.tech, ...groups.language].length;
    const dual = t === 3 && grouped && groups.soft.length && groups.tech.length;
    if (t === 0) sections[3] = eng ? "Core skills" : "Keahlian utama";
    if (t === 3 && grouped && !groups.soft.length)
      sections[3] = eng ? "Technical skills" : "Keahlian teknis";

    if (t === 0) sections[0] = eng ? "Professional objective" : "Tujuan karier";
    if ([7, 8].includes(t)) sections[0] = eng ? "About me" : "Tentang saya";
    function column(seq, x0, W, start, side = false) {
      let n = 0,
        Y = start,
        fg = side && t === 4 ? white : ink,
        accent =
          side && t === 4 ? white : t === 3 ? ink : t === 2 ? navy : color,
        z = side ? 10.7 : t === 9 ? 10.6 : 11.6,
        lh = z * 1.38,
        inset = [5, 9].includes(t) ? 137 : 0,
        X = x0 + inset,
        B = W - inset;
      const room = (h) => {
        if (Y + h > 806) {
          n++;
          Y = 36;
          page(n);
        }
      };
      function para(
        s,
        b = false,
        ital = false,
        co = fg,
        bullet = false,
        offset = 0,
        bw = B,
        sz = z,
      ) {
        let pad = bullet ? 12 : 0;
        for (let a of wrap(s, bw - pad, sz, b)) {
          room(lh);
          if (bullet) text(n, X + offset, Y + sz, "•", sz, false, accent);
          text(n, X + offset + pad, Y + sz, a, sz, b, co, ital);
          Y += lh;
          bullet = false;
        }
      }
      if (seq.includes(3)) seq = seq.flatMap((j) => (j === 3 ? [3, 8] : [j]));
      if (seq.includes(2)) seq = seq.concat(7);
      for (let j of seq) {
        let raw = j === 6 ? contacts.join("\n") : String(f[j] || "").trim();
        if (j === 7) raw = refs.join("\n\n");
        if (j === 8) raw = grouped ? groups.language.join(", ") : "";
        if (j === 3 && grouped)
          raw = [...groups.soft, ...groups.tech].join(", ");
        if (!raw) continue;
        if (
          (j === 3 && dual) ||
          (j === 7 && [4, 7].includes(t) && refs.length === 2)
        ) {
          const cols =
            j === 3
              ? [groups.soft, groups.tech]
              : refs.map((a) => a.split("\n"));
          const headings =
            j === 3
              ? eng
                ? ["PROFESSIONAL SKILLS", "TECHNICAL SKILLS"]
                : ["KEAHLIAN PROFESIONAL", "KEAHLIAN TEKNIS"]
              : [sections[j].toUpperCase()];
          Y += 15;
          room(70);
          const wid = (B - 16) / 2;
          headings.forEach((a, i) => {
            text(n, X + i * (wid + 16), Y + 12, a, 12, true, accent);
            if (j === 3) rect(n, X + i * (wid + 16), Y + 17, wid, 1, "#dda542");
          });
          Y += 24;
          const lines = cols.map((items) =>
            items.flatMap((m, i) =>
              wrap(m, wid, z, !i && j === 7).map((s) => ({
                s,
                b: !i && j === 7,
              })),
            ),
          );
          for (
            let k = 0;
            k < Math.max(...lines.map((col) => col.length));
            k++
          ) {
            room(lh);
            lines.forEach((col, i) => {
              if (col[k])
                text(n, X + i * (wid + 16), Y + z, col[k].s, z, col[k].b, fg);
            });
            Y += lh;
          }
          continue;
        }
        Y += 15;
        room(94);
        let h = sections[j].toUpperCase(),
          hz = t === 0 ? 16 : inset ? 11 : side ? 12 : 13;
        if (inset) {
          rect(n, x0, Y, W, t === 9 ? 0.65 : 1.5, t === 9 ? "#cdd7e5" : color);
          Y += 13;
          wrap(h, 120, hz, true).forEach((s, k) =>
            text(n, x0, Y + hz + k * 14, s, hz, true, accent),
          );
        } else {
          if (t === 6) {
            for (let d = 0; d < W; d += 3) rect(n, x0 + d, Y, 1, 1, ink);
            Y += 8;
          }
          let start = t === 2 && !side ? 21 : 0;
          if (start) {
            rect(n, x0, Y + 1, 15, 15, navy);
            rect(n, x0 + 4, Y + 6, 7, 5, white);
          }
          let hs = wrap(h, W - start, hz, true);
          for (let s of hs) {
            text(n, x0 + start, Y + hz, s, hz, true, accent);
            Y += hz + 3;
          }
          if (t === 8 && hs.length === 1) {
            let q = measure(h, hz, true) + 14;
            rect(n, x0 + q, Y - 7, W - q, 0.7, ink);
          }
          if ([0, 1, 2, 3].includes(t) && !side)
            rect(n, x0, Y, W, t === 0 ? 1.6 : 1, t === 3 ? "#e1ae47" : accent);
          Y += 8;
        }
        if (j === 3 && [3, 8].includes(t)) {
          let skills = raw
              .split(/[,;\n]+/)
              .map((s) => s.trim())
              .filter(Boolean),
            cols = t === 3 ? 2 : 3,
            ww = B / cols;
          for (let i = 0; i < skills.length; i += cols) {
            let blocks = skills
              .slice(i, i + cols)
              .map((s) => wrap(s, ww - 14, z, false));
            for (let k = 0; k < Math.max(...blocks.map((a) => a.length)); k++) {
              room(lh);
              blocks.forEach((a, u) => {
                if (a[k])
                  text(
                    n,
                    X + u * ww,
                    Y + z,
                    (k ? "  " : "• ") + a[k],
                    z,
                    false,
                    fg,
                  );
              });
              Y += lh;
            }
          }
        } else if ([3, 8].includes(j) && side) {
          for (let a of raw.split(/[,;\n]+/)) para(a, false, false, fg, true);
        } else if (j === 0 || j === 6 || j === 3 || j === 8) {
          para(raw);
        } else {
          for (let block of raw.split(/\n\s*\n/)) {
            let [title, ...rest] = block.split("\n");
            room(lh * 3);
            let parts = title.split("  |  "),
              date = parts.pop(),
              tab =
                t === 8 && parts.length && measure(date, 10, false) < 126
                  ? 132
                  : 0;
            if (parts.length) {
              if (tab) para(date, false, false, fg, false, 0, tab - 6, 10);
              if (tab) Y -= lh;
              let right =
                !side &&
                [3, 4, 7].includes(t) &&
                measure(parts.join(" "), z, true) + measure(date, 10, true) <
                  B - 16;
              if (right)
                text(
                  n,
                  X + B - measure(date, 10, true),
                  Y + z,
                  date,
                  10,
                  true,
                  fg,
                );
              para(parts.join(" "), true, t === 0, fg, false, tab, B - tab);
              if (!right && !tab)
                para(
                  date,
                  false,
                  true,
                  t === 9 ? "#315cac" : fg,
                  false,
                  0,
                  B,
                  10.5,
                );
            } else para(title, true);
            for (let line of rest) {
              let bullet = /^[-•] /.test(line);
              para(
                line.replace(/^[-•] /, ""),
                false,
                t === 0 && j === 2,
                !bullet && t === 9 ? "#305f99" : fg,
                bullet,
                tab,
                B - tab,
              );
            }
            Y += 7;
          }
        }
        if (inset) Y += 6;
      }
    }
    if (t === 2) {
      column([6, 1, 3, 5], 24, 150, photo ? 162 : 29, true);
      column([0, 2, 4], 221, 348, y);
    } else if (t === 4) {
      column([0, 1, 3, 5], 22, 149, y, true);
      column([2, 4], 215, 350, y);
    } else if (t === 7) {
      column([2, 4], 36, 333, y + 4);
      column([0, 1, 3, 5], 393, 166, y + 4, true);
    } else column(orders[t], 36, 523, y);
    return pages;
  }
  // Serialize drawing primitives as searchable PDF text, never as a page screenshot.
  function pdf(c, l) {
    const pages = layout(c, l),
      objs = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "",
        ...[
          "Helvetica",
          "Helvetica-Bold",
          "Helvetica-Oblique",
          "Helvetica-BoldOblique",
        ].map(
          (font) =>
            "<< /Type /Font /Subtype /Type1 /BaseFont /" +
            font +
            " /Encoding /WinAnsiEncoding >>",
        ),
      ];
    const add = (v) => objs.push(v),
      stream = (s, attrs = "") =>
        "<< " +
        attrs +
        " /Length " +
        s.length +
        " >>\nstream\n" +
        s +
        "\nendstream";
    const hex = (s) =>
      Array.from(s)
        .map((ch) => {
          let code = ch.codePointAt(0),
            k = "€_‚ƒ„…†‡ˆ‰Š‹Œ_Ž__‘’“”•–—˜™š›œ_žŸ".indexOf(ch);
          return (
            (code >= 32 && code <= 126) || (code >= 160 && code <= 255)
              ? code
              : k >= 0
                ? 128 + k
                : 63
          )
            .toString(16)
            .padStart(2, "0");
        })
        .join("");
    const fmt = (v) => +v.toFixed(3),
      rgb = (color) =>
        color
          .slice(1)
          .match(/../g)
          .map((i) => fmt(parseInt(i, 16) / 255))
          .join(" ") + " rg ";
    let pic = pages[0].find((a) => a.photo),
      img;
    if (pic) {
      let acc = 0,
        bits = 0,
        s = "";
      for (let ch of pic.photo.replace(/=+$/, "")) {
        acc =
          (acc << 6) |
          "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".indexOf(
            ch,
          );
        bits += 6;
        if (bits >= 8) {
          bits -= 8;
          s += ((acc >> bits) & 255).toString(16).padStart(2, "0");
        }
      }
      img = add(
        stream(
          s + ">",
          "/Type /XObject /Subtype /Image /Width 200 /Height 200 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode]",
        ),
      );
    }
    const kids = pages.map((a) => {
      let ops = a
        .map((e) => {
          if (e.r) {
            let [x, y, w, h] = e.r;
            return (
              rgb(e.color) + [x, 842 - y - h, w, h].map(fmt).join(" ") + " re f"
            );
          }
          if (e.photo)
            return (
              "q " +
              e.size +
              " 0 0 " +
              e.size +
              " " +
              e.x +
              " " +
              (842 - e.y - e.size) +
              " cm " +
              (e.round
                ? "0 .5 m 0 .776 .224 1 .5 1 c .776 1 1 .776 1 .5 c 1 .224 .776 0 .5 0 c .224 0 0 .224 0 .5 c W n "
                : "") +
              "/Img Do Q"
            );
          return (
            rgb(e.color) +
            "BT /F" +
            (+!!e.b + 2 * !!e.i) +
            " " +
            e.z +
            " Tf " +
            fmt(e.x) +
            " " +
            fmt(842 - e.y) +
            " Td <" +
            hex(e.s) +
            "> Tj ET"
          );
        })
        .join("\n");
      let id = add(stream(ops));
      return (
        add(
          "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F0 3 0 R /F1 4 0 R /F2 5 0 R /F3 6 0 R >> " +
            (img ? "/XObject << /Img " + img + " 0 R >>" : "") +
            " >> /Contents " +
            id +
            " 0 R >>",
        ) + " 0 R"
      );
    });
    objs[1] =
      "<< /Type /Pages /Count " +
      kids.length +
      " /Kids [" +
      kids.join(" ") +
      "] >>";
    let out = "%PDF-1.4\n",
      table = "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n";
    objs.forEach((s, i) => {
      table += String(out.length).padStart(10, "0") + " 00000 n \n";
      out += i + 1 + " 0 obj\n" + s + "\nendobj\n";
    });
    return (
      out +
      table +
      "trailer\n<< /Size " +
      (objs.length + 1) +
      " /Root 1 0 R >>\nstartxref\n" +
      out.length +
      "\n%%EOF"
    );
  }

  return {
    layout,
    pdf,
    portraits,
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
