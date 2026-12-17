import icons from "./icons.js";
import { api, cached, read, token, forget, demo } from "./api.js";
const $ = (q) => document.querySelector(q),
  root = $("#root"),
  dlg = $("dialog"),
  uid = () => crypto.randomUUID(),
  url = APP_CONFIG.GAS_URL;
const get = (k, d) =>
    JSON.parse(localStorage.getItem("cvp." + k) || "null") ?? d,
  set = (k, v) => localStorage.setItem("cvp." + k, JSON.stringify(v));
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let lang = get("lang", "id"),
  en = get("ui", false),
  L = () => (lang === "en" ? "en" : "idn"),
  tr = (i, e) => (en ? e : i),
  doc = (i, e) => (lang === "en" ? e : i);
const fmt = (n) => "Rp" + Number(n).toLocaleString("id-ID"),
  date = (s) =>
    new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
  icon = (n, s = 20) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill=none stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n] || icons["file-text"]}</svg>`;
const b = (a, t, cl = "", n = "") =>
    `<button data-a="${esc(a)}" class="${cl}">${n ? icon(n) : ""}${t}</button>`,
  link = (a, t, c = "", n) => b("#" + a, t, c, n),
  cta = (a, t) => b(a, t + "<i>" + icon("arrow-right", 18) + "</i>", "cta"),
  card = (t) => '<section class="card">' + t + "</section>",
  row = (...t) => '<div class="row">' + t.join("") + "</div>",
  tag = (t, c = "") => `<span class="tag ${c}">${esc(t)}</span>`,
  empty = (t) => card(icon("inbox", 32) + "<p>" + t + "</p>"),
  title = (t, s = "", label = "CV PRO") =>
    `<div class="pageTitle"><em>${label}</em><h1>${t}</h1>${s ? "<p>" + s + "</p>" : ""}</div>`;
function field(k, label, value = "", type = "text", placeholder = "") {
  let attr = ' data-k="' + k + '" placeholder="' + esc(placeholder) + '"';
  return (
    "<label>" +
    label +
    (Array.isArray(type)
      ? "<select" +
        attr +
        ">" +
        type
          .map((v) => {
            let [id, t] = Array.isArray(v) ? v : [v, v];
            return (
              '<option value="' +
              esc(id) +
              '" ' +
              (id == value ? "selected" : "") +
              ">" +
              esc(t) +
              "</option>"
            );
          })
          .join("") +
        "</select>"
      : type === "area"
        ? '<textarea rows="5"' + attr + ">" + esc(value) + "</textarea>"
        : '<input type="' +
          type +
          '"' +
          attr +
          ' value="' +
          esc(value) +
          '">') +
    "</label>"
  );
}
let tid;
function toast(t) {
  clearTimeout(tid);
  let el = $("#toast");
  el.textContent = t;
  el.className = "on";
  tid = setTimeout(() => (el.className = ""), 3800);
}
function modal(t) {
  dlg.innerHTML = b("close", "×", "x") + t;
  if (!dlg.open) dlg.showModal();
}
function go(a) {
  dlg.close();
  if (location.hash === "#" + a) render();
  else location.hash = a;
}
const fresh = () => ({
    id: uid(),
    template: "T0",
    nama: "",
    email: "",
    hp: "",
    city: "",
    link: "",
    web: "",
    idn: Array(6).fill(""),
    en: Array(6).fill(""),
  }),
  newJob = () => ({
    jobID: uid(),
    company: "",
    role: "",
    desc: "",
    req: "",
    hr: "",
    tone: "Formal",
    id: {},
    en: {},
  });
let me = token ? cached("me") : null,
  cat = cached("catalog") || CVP.seed(),
  admin = null,
  cv = fresh(),
  job = newJob(),
  plan = "PKG001",
  step = 0,
  route = "",
  next = "",
  order,
  request = "",
  quiz,
  ats = "",
  vacancy = "",
  result = "",
  sal = {
    currency: "IDR",
    period: "Bulan",
    current: 5000000,
    offer: 5750000,
    raise: 25,
    script: "N0",
  },
  pdf,
  market = "",
  tab = "letter",
  install,
  adminPage = "Dashboard",
  page = 0;
let state = () => "draf." + (me?.user.id || "guest");
function restore() {
  let v = get(state(), {});
  cv = v.cv || structuredClone(me?.cvs[0]) || fresh();
  job = v.job || newJob();
}
restore();
function persist() {
  request = "";
  set(state(), { cv, job });
}
function track(kind) {
  if (!url) return;
  api("event", {
    kind,
    lang,
    session: sessionStorage.visit || (sessionStorage.visit = uid()),
  }).catch(() => {});
}
function saveLocal() {
  let a = get(state() + ".list", []);
  set(state() + ".list", [cv, ...a.filter((x) => x.id !== cv.id)]);
}
async function save(kind, item, remove = false) {
  if (!me) {
    if (kind === "cv") saveLocal();
    toast("Draf lokal tersimpan");
    return;
  }
  let x = await api("save", { kind, item, remove }),
    key = { cv: "cvs", job: "jobs", test: "tests" }[kind];
  me[key] = me[key].filter(
    (r) => (r.jobID || r.id || r.TestID) !== (item.jobID || item.id),
  );
  if (!remove) {
    me[key].unshift(
      kind === "test"
        ? {
            TestID: x.id,
            Skor: x.score,
            Kategori: x.category,
            Durasi: x.duration,
            CreatedAt: new Date().toISOString(),
          }
        : x,
    );
    if (kind === "cv" && cv.id === x.id) {
      cv.version = x.version;
      persist();
    }
  }
  remember();
  toast(remove ? "Dihapus" : "Tersimpan di akun");
}
function remember() {
  if (me) sessionStorage.dbme = JSON.stringify([Date.now(), me]);
}
function nav() {
  let links = [
    ["home", "house", "Beranda", "Home"],
    ["mine", "files", "CV Saya", "My CVs"],
    ["tools", "layout-grid", "Semua Fitur", "All tools"],
    ["salary", "wallet", "Gaji", "Salary"],
    ["account", "circle-user-round", "Akun", "Account"],
  ];
  return (
    "<nav>" +
    links
      .map(([r, n, i, e]) => link(r, tr(i, e), route === r ? "active" : "", n))
      .join("") +
    "</nav>"
  );
}
function header() {
  return `<header><div>${link("home", '<img src="./assets/192.png" width="37" alt="">CV Pro', "brand")}${nav()}<div class="row"><div class="toggle" title="Bahasa dokumen">${["id", "en"].map((l) => b("lang:" + l, l.toUpperCase(), lang === l ? "chosen" : "")).join("")}</div>${link("account", me ? esc(me.user.name.split(" ")[0]) : tr("Masuk", "Sign in"), "login", "circle-user-round")}</div></div></header>`;
}
const tools = () => [
  [
    "templates",
    "file-text",
    tr("Pembuat CV ATS", "CV Builder"),
    tr(
      "Pilih satu dari lima template profesional.",
      "Choose from five professional layouts.",
    ),
  ],
  [
    "letter",
    "mail",
    tr("Surat & Email", "Letter & Email"),
    tr(
      "Sesuaikan lamaran dengan lowongan.",
      "Tailor your application to the job.",
    ),
  ],
  [
    "ats",
    "scan-search",
    tr("Cek ATS", "ATS Match"),
    tr("Temukan kata kunci yang terlewat.", "Discover missing keywords."),
  ],
  [
    "pdf",
    "files",
    "PDF Tools",
    tr(
      "Gabung, atur dan kompres berkas.",
      "Merge, arrange and compress files.",
    ),
  ],
  [
    "test",
    "brain",
    tr("Latihan Psikotes", "Practice tests"),
    tr(
      "Uji kemampuan bahasa dan logika.",
      "Practice verbal and logical reasoning.",
    ),
  ],
  [
    "salary",
    "wallet",
    tr("Negosiasi Gaji", "Salary negotiation"),
    tr("Hitung target dan latih jawaban.", "Calculate a target and rehearse."),
  ],
];
function toolCards() {
  return (
    '<div class="grid">' +
    tools()
      .map(([r, n, t, d], i) =>
        link(
          r,
          `<span class="row"><i class="disc d${i}">${icon(n)}</i>${tag(i ? tr("Gratis", "Free") : "Rp10.000")}</span><strong>${t}</strong><p>${d}</p><span class="row">${tr("Buka fitur", "Open tool")}${icon("arrow-right")}</span>`,
          "card tool",
        ),
      )
      .join("") +
    "</div>"
  );
}
function home() {
  return `<article class="poster"><div class="scene"><div class="art"><img src="./assets/hero.webp" alt="Profesional di depan laptop"><div class="dots"></div>
<svg class="doodles" viewBox="0 0 600 500" fill="none" stroke="#081343" stroke-width="3" stroke-linecap="round">
<path stroke-dasharray="5 8" stroke-width="2" d="M48 212C145 161 0 126 46 99C97 69 108 157 58 141S58 39 143 48"/>
<g transform="translate(115 34) rotate(-16)" stroke-linejoin="round"><path fill="white" d="M0 18L76 0 36 43 29 28Z"/><path d="M29 28L76 0 20 21M20 21L24 46 31 35"/></g>
<path stroke="#f46b12" stroke-width="6" d="M490 92l8-26m8 38 25-22m-15 37 26-5"/>
<g transform="translate(83 255) rotate(-18)"><path d="M0 6H19L52 -11V36L19 19H0Z" fill="#fff"/><path d="M5 19L9 37H19L15 19M61 4L72 0M61 15L73 18M19 6V20"/></g>
</svg></div><div class="copy"><div class="pen">${tr("Saatnya", "Time to")}</div><h1>${tr("BUAT CV", "BUILD A CV")}</h1>
<div class="ribbons"><em>${tr("PROFESIONAL", "PROFESSIONAL")}</em><em>${tr("DUA BAHASA", "BILINGUAL")}</em></div>
<p>${tr("Siapkan lamaran terbaik untuk karier impianmu.", "Get ready for your next career move.")}</p>
<div class="caps">${tools()
    .slice(1, 5)
    .map(([r, n, t], i) =>
      link(
        r,
        '<i class="disc d' +
          i +
          '">' +
          icon(n, 18) +
          "</i>" +
          t +
          icon("chevron-right", 15),
        "capsule",
      ),
    )
    .join("")}</div></div></div>
<div class="banner"><div><span>${tr("Siap memulai karier?", "Ready to get started?")}</span><strong>${tr("Mulai", "From")} ${cat.Package_Master.length ? fmt(Math.min(...cat.Package_Master.map((p) => p.Harga))) : "—"} · ${tr("Tanpa langganan", "One-time payment")}</strong></div>${cta("#templates", tr("Buat CV Sekarang", "Create CV"))}</div></article>
<div class="heading"><h2>${tr("6 Alat Karier Lengkap", "6 Career Tools")}</h2>${link("tools", tr("Lihat semua →", "View all →"), "ghost")}</div>${toolCards()}
<h2>${tr("5 Template CV ATS", "5 ATS templates")}</h2>${gallery()}
<h2>${tr("Harga sekali bayar", "One-time pricing")}</h2>${prices(true)}
<h2>${tr("Cara kerja", "How it works")}</h2>${card(tr("Pilih template, isi profil, lalu periksa pratinjau. Bayar saat ingin mengunduh hasil akhir.", "Pick a template, add your details and review. Pay when ready to download.") + "<details><summary>" + tr("Apa saja yang gratis?", "What is free?") + "</summary>" + tr("Semua alat gratis digunakan. Unduhan PDF CV dan surat profesional memerlukan paket.", "All tools are free. Professional CV and letter downloads require a package.") + "</details><details><summary>" + tr("Apakah berkas saya aman?", "Where are my files?") + "</summary>" + tr("PDF Tools bekerja di perangkat. Draf lokal tersimpan di browser. Hapus draf di Akun jika memakai perangkat bersama.", "PDF Tools runs locally. Remove local drafts on shared devices.") + "</details>")}
`;
}
function gallery() {
  return (
    '<div class="gallery">' +
    cat.CV_Templates.map(
      (x, i) =>
        `<div class="card"><div class="mini m${x.TemplateID}"><article><strong>ANDI PRATAMA</strong><small>Jakarta • Data Analyst</small>${CVP.lines(
          {
            ...fresh(),
            template: x.TemplateID,
            idn: Array(6).fill("x"),
            en: Array(6).fill("x"),
          },
          lang,
        )
          .slice(0, 4)
          .map(([h]) => "<b>" + h + "</b><div></div>")
          .join(
            "",
          )}</article></div><h3>${esc(x.Nama)}</h3><small>${tr(["Formal, hitam putih", "Aksen biru, keahlian", "Fokus pengalaman", "Pendidikan dan proyek", "Pencapaian karier"][+x.TemplateID[1]], ["Formal monochrome", "Skills first", "Experience first", "Education and projects", "Leadership"][+x.TemplateID[1]])}</small>${row(b("look:" + x.TemplateID, icon("eye"), "outline"), b("pick:" + x.TemplateID, tr("Pilih", "Select")))}</div>`,
    ).join("") +
    "</div>"
  );
}
function prices(onHome = false) {
  return (
    '<div class="plans">' +
    cat.Package_Master.map((p) => {
      let last = p.ZIP;
      return b(
        "plan:" + p.PackageID,
        `<span>${last ? tag(tr("Paling hemat", "Best value"), "gold") : tag(p.JumlahBahasa === 2 ? "ID + EN" : tr("ID atau EN", "ID or EN"))}</span><h3>${esc(p.Nama)}</h3><strong>${fmt(p.Harga)}</strong><p>CV ${p.TermasukSurat ? "+ " + tr("Surat Lamaran", "Cover Letter") : ""}<br>${p.JumlahBahasa * (p.TermasukSurat ? 2 : 1)} PDF ${last ? "+ ZIP" : ""}</p><span>${!onHome && plan === p.PackageID ? "✓ " + tr("Dipilih", "Selected") : tr("Pilih paket →", "Choose →")}</span>`,
        "card plan " +
          (last ? "best " : "") +
          (!onHome && plan === p.PackageID ? "selected" : ""),
      );
    }).join("") +
    "</div>"
  );
}
const profileFields = () => [
  ["nama", tr("Nama lengkap", "Full name") + " *", "Andi Pratama"],
  ["email", "Email", "andi@example.com"],
  ["hp", tr("Nomor telepon", "Phone"), "08123456789"],
  ["city", tr("Kota domisili", "City"), "Jakarta"],
  ["link", "LinkedIn", ""],
  ["web", tr("Portofolio", "Portfolio"), ""],
];
const dl = () =>
  row(
    tag(tr("Bahasa dokumen", "Document language")),
    b("lang:id", "Indonesia", lang === "id" ? "" : "outline"),
    b("lang:en", "English", lang === "en" ? "" : "outline"),
  );
function paper(l = lang, c = cv) {
  return (
    '<div class="scroll"><article class="paper m' +
    esc(c.template) +
    '"><h3>' +
    esc(c.nama || tr("Nama Anda", "Your name")) +
    "</h3>" +
    esc([c.email, c.hp, c.city, c.link, c.web].filter(Boolean).join(" | ")) +
    CVP.lines(c, l)
      .map(([h, v]) => "<h4>" + h + "</h4>" + esc(v))
      .join("") +
    "</article></div>"
  );
}
function cvValid() {
  if (
    !cv.nama.trim() ||
    !(cv.email || cv.hp) ||
    (cv.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cv.email)) ||
    (cv.hp && !/^\+?[\d ()-]{7,22}$/.test(cv.hp))
  )
    throw Error(
      tr(
        "Isi nama serta email atau nomor telepon yang valid.",
        "Provide a name and valid contact information.",
      ),
    );
}
function builder() {
  let steps = [
      tr("Informasi pribadi", "Personal information"),
      ...CVP.labels[+en],
      tr("Tinjau CV", "Review"),
    ],
    f = cv[L()],
    v = f[step - 1] || "";
  let edit =
    step === 0
      ? "<p>" +
        tr(
          "Masukkan nama dan setidaknya satu kontak aktif.",
          "Enter your name and at least one contact method.",
        ) +
        '</p><div class="fields">' +
        profileFields()
          .map(([k, t, s]) =>
            field("cv." + k, t, cv[k], k === "email" ? "email" : "text", s),
          )
          .join("") +
        "</div>"
      : step === 7
        ? "<h3>" +
          Math.round(
            ((+!!cv.nama + +!!(cv.email || cv.hp) + f.filter(Boolean).length) /
              8) *
              100,
          ) +
          "% " +
          tr("terisi", "filled") +
          "</h3>" +
          steps
            .slice(0, 7)
            .map((t, i) =>
              b("step:" + i, (i && !f[i - 1] ? "○ " : "✓ ") + t, "ghost"),
            )
            .join("")
        : "<p>" +
          tr(
            "Gunakan fakta yang bisa Anda jelaskan saat wawancara. Mulai dengan kata kerja seperti Mengelola, Merancang, atau Meningkatkan.",
            "Use verifiable facts. Start with action verbs like Managed, Designed, or Improved.",
          ) +
          "</p>" +
          field(
            "section." + (step - 1),
            steps[step] + " · " + lang.toUpperCase(),
            v,
            "area",
            doc(
              [
                "Ringkasan 2–3 kalimat",
                "Institusi • Jurusan • Tahun",
                "Posisi • Perusahaan • Periode dan hasil",
                "Excel, SQL, Bahasa Inggris",
                "Proyek, peran dan kontribusi",
                "Penerbit dan tahun",
              ][step - 1],
              [
                "2–3 sentence summary",
                "School • Major • Year",
                "Role • Employer • Dates and results",
                "Excel, SQL",
                "Project, role and outcomes",
                "Issuer and year",
              ][step - 1],
            ),
          ) +
          (step === 1
            ? b(
                "ai:summary",
                "✦ " + tr("Bantu tulis", "Improve writing"),
                "outline",
              )
            : row(
                b("entry", tr("Tambah entri", "Add entry"), "outline", "plus"),
                b("sort", tr("Atur urutan", "Reorder"), "ghost"),
              ));
  return (
    title(
      steps[step],
      esc(
        cat.CV_Templates.find((t) => t.TemplateID === cv.template)?.Nama || "",
      ),
      tr("Langkah ", "Step ") + (step + 1) + " / 8",
    ) +
    '<div class="split">' +
    card(
      dl() +
        '<progress value="' +
        (step + 1) +
        '" max="8"></progress>' +
        edit +
        '<small id="saved">' +
        tr("Tersimpan di perangkat", "Saved locally") +
        "</small>" +
        row(
          b("prev", tr("Kembali", "Back"), "outline"),
          cta(
            step === 7 ? "#preview" : "next",
            step === 7 ? tr("Pratinjau", "Preview") : tr("Lanjutkan", "Next"),
          ),
        ) +
        row(
          b("save", tr("Simpan CV", "Save CV"), "ghost", "save"),
          link("preview", tr("Pratinjau", "Preview"), "ghost", "eye"),
        ),
    ) +
    '<div id="preview">' +
    paper() +
    "</div></div>"
  );
}
function preview() {
  return (
    title(tr("Pratinjau CV", "CV preview"), "", "CV PRO") +
    '<div class="split">' +
    paper() +
    card(
      dl() +
        field(
          "cv.template",
          "Template",
          cv.template,
          cat.CV_Templates.map((x) => [x.TemplateID, x.Nama]),
        ) +
        row(
          b("zoom:-1", "−"),
          b("zoom:1", "+"),
          b(
            "ai:translate",
            doc("Terjemahkan ke EN", "Translate to ID"),
            "outline",
          ),
        ) +
        row(
          link("build", tr("Edit CV", "Edit"), "outline"),
          b("save", tr("Simpan", "Save")),
        ) +
        row(cta("#pricing", tr("Unduh PDF", "Download PDF"))),
    ) +
    "</div>"
  );
}
function jobFields() {
  return (
    field("job.company", tr("Perusahaan", "Company"), job.company) +
    field("job.role", tr("Posisi", "Position"), job.role) +
    field("job.hr", tr("Nama HRD (opsional)", "Recruiter (optional)"), job.hr) +
    field(
      "job.desc",
      tr("Deskripsi pekerjaan", "Job description"),
      job.desc,
      "area",
    ) +
    field("job.req", tr("Kualifikasi", "Requirements"), job.req, "area") +
    field("job.tone", tr("Gaya penulisan", "Style"), job.tone, [
      "Formal",
      "Ringkas",
      "Fresh Graduate",
      "Professional",
      "Career Switcher",
    ])
  );
}
function compose(l) {
  if (!cv.nama.trim())
    throw Error(tr("Masukkan nama Anda.", "Enter your name."));
  if (![job.company, job.role, job.desc, job.req].every((t) => t.trim()))
    throw Error(tr("Lengkapi data lowongan.", "Complete the vacancy details."));
  let eng = l === "en",
    f = cv[eng ? "en" : "idn"],
    v = job[l],
    hi = eng
      ? "Dear " + (job.hr || "Hiring Team") + ","
      : "Yth. " + (job.hr || "Tim Rekrutmen") + " " + job.company + ",";
  let target = job.role + " " + (eng ? "at " : "di ") + job.company,
    proof =
      f
        .filter(Boolean)
        .map((t) => [
          t,
          terms(t).filter((k) => terms(job.req + " " + job.desc).includes(k))
            .length,
        ])
        .sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  let intro = eng
      ? "I am applying for the " +
        job.role +
        " position at " +
        job.company +
        "."
      : "Saya bermaksud melamar posisi " + target + ".",
    sign = (eng ? "Best regards," : "Hormat saya,") + "\n" + cv.nama;
  let angle =
    job.tone === "Fresh Graduate"
      ? eng
        ? "As a recent graduate, I look forward to applying what I have learned."
        : "Sebagai lulusan baru, saya ingin menerapkan hasil belajar saya."
      : job.tone === "Career Switcher"
        ? eng
          ? "I am transitioning into this field and would welcome a chance to discuss my transferable skills."
          : "Saya ingin mengembangkan karier di bidang ini dan mendiskusikan keterampilan yang dapat saya terapkan."
        : "";
  v.subject = job.role + " — " + cv.nama;
  v.email = [
    hi,
    intro,
    eng
      ? "Please find my resume attached for your consideration. Thank you for your time."
      : "Terlampir CV saya untuk dipertimbangkan. Terima kasih atas waktunya.",
    sign,
  ].join("\n\n");
  v.letter = [
    hi,
    intro,
    angle,
    proof &&
      (eng ? "Relevant background: " : "Latar belakang yang relevan: ") + proof,
    eng
      ? "I would welcome the opportunity to discuss how my background fits your team’s needs. Thank you for your consideration."
      : "Saya berharap dapat mendiskusikan kesesuaian profil saya dengan kebutuhan tim Anda. Terima kasih atas pertimbangannya.",
    sign,
  ]
    .filter(Boolean)
    .join("\n\n");
  if (job.tone === "Ringkas")
    v.letter = [hi, intro, proof.split("\n")[0], sign]
      .filter(Boolean)
      .join("\n\n");
  if (job.tone === "Professional" && f[2])
    v.letter = [
      hi,
      intro,
      f[2],
      eng
        ? "I would be glad to discuss these results in an interview."
        : "Saya siap menjelaskan hasil kerja ini dalam wawancara.",
      sign,
    ].join("\n\n");
  persist();
}
function letter() {
  return (
    title(
      tr("Surat Lamaran & Email", "Cover letter & email"),
      tr(
        "Salin gratis atau pilih paket Complete untuk PDF.",
        "Copy for free or choose Complete for PDF.",
      ),
      "✦ " + tr("Lamaran", "Apply"),
    ) +
    '<div class="split">' +
    card(
      "<h3>" +
        tr("Profil dan lowongan", "Profile and vacancy") +
        "</h3>" +
        field("cv.nama", tr("Nama", "Name"), cv.nama) +
        field(
          "section.0",
          tr("Ringkasan profil", "Profile"),
          cv[L()][0],
          "area",
        ) +
        jobFields() +
        cta("compose", tr("Buat lamaran", "Generate")),
    ) +
    card(
      dl() +
        row(
          ...["letter", "subject", "email"].map((t, i) =>
            b(
              "tab:" + t,
              [tr("Surat", "Letter"), tr("Subjek", "Subject"), "Email"][i],
              tab === t ? "" : "outline",
            ),
          ),
        ) +
        field(
          "output." + tab,
          tr("Hasil dapat diedit", "Editable result"),
          job[lang][tab],
          "area",
        ) +
        row(
          b("copy", tr("Salin", "Copy"), "", "copy"),
          tab !== "subject" ? b("ai:" + tab, "✦ AI", "outline") : "",
        ) +
        row(
          me ? b("savejob", tr("Simpan", "Save"), "ghost") : "",
          b("complete", tr("Paket Complete", "Complete package")),
        ),
    ) +
    "</div>"
  );
}
async function ai(kind) {
  if (demo)
    return toast(
      "Simulasi menggunakan editor manual. Penulisan AI tersedia setelah pemasangan GAS.",
    );
  if (!url) throw Error("Hubungkan GAS_URL terlebih dahulu.");
  const info = await read("catalog");
  if (!info?.ai?.length)
    throw Error("Belum ada penyedia AI aktif. Editor manual tetap tersedia.");
  let dest = kind === "translate" ? (lang === "id" ? "en" : "id") : lang;
  let text =
    kind === "translate"
      ? JSON.stringify(cv[L()])
      : JSON.stringify({
          profil: cv[L()],
          ...(kind === "summary"
            ? {}
            : {
                company: job.company,
                role: job.role,
                description: job.desc,
                criteria: job.req,
                tone: job.tone,
              }),
        });
  if (
    !confirm(
      "Kirim teks profil atau lowongan ke layanan berikut? Saat gagal, teks dapat diteruskan ke layanan berikutnya. Hapus informasi sensitif dahulu.\n\n" +
        info.ai.map((x) => x.nama + " (" + x.host + ")").join("\n"),
    )
  )
    return;
  const sourceCV = cv,
    sourceJob = job,
    initialLang = lang,
    sourceTab = tab,
    sourceRoute = route,
    original = JSON.stringify([cv, job]);
  let out = await api("ai", {
    kind,
    text,
    lang: dest,
    consent: true,
    version: info.aiVersion,
  });
  if (
    sourceCV !== cv ||
    sourceJob !== job ||
    lang !== initialLang ||
    tab !== sourceTab ||
    route !== sourceRoute ||
    original !== JSON.stringify([cv, job])
  )
    return toast("Isian berubah. Saran AI tidak diterapkan.");
  if (
    !confirm(
      "Tinjau saran AI sebelum mengganti isian.\n\n" +
        out.slice(0, 1800) +
        (out.length > 1800 ? "…" : "") +
        "\n\nTerapkan hasil?",
    )
  )
    return;
  if (kind === "translate") {
    let ar = JSON.parse(out.replace(/```(json)?/g, ""));
    if (
      !Array.isArray(ar) ||
      ar.length !== 6 ||
      ar.some((x) => typeof x !== "string")
    )
      throw Error("Periksa terjemahan manual.");
    lang = dest;
    cv[L()] = ar;
  } else if (kind === "summary") cv[L()][0] = out;
  else job[dest][kind] = out;
  persist();
  render();
}
function selected() {
  return (
    cat.Package_Master.find((x) => x.PackageID === plan) ||
    cat.Package_Master[0]
  );
}
function checkout() {
  let p = selected();
  if (!p) return empty("Paket tidak tersedia");
  plan = p.PackageID;
  return (
    title(
      tr("Pilih paket unduhan", "Choose download package"),
      tr(
        "Sekali bayar, tanpa langganan. Unduh ulang 7 hari sejak berkas siap.",
        "One-time payment. Download again for seven days after generation.",
      ),
    ) +
    prices() +
    '<div class="bar"></div>' +
    card(
      row("<h3>" + esc(p.Nama) + "</h3>", tag(fmt(p.Harga), "gold")) +
        (p.JumlahBahasa === 1 ? dl() : tag("Indonesia + English")) +
        row(
          link("build", tr("Edit CV", "Edit CV"), "outline"),
          cta("review", tr("Tinjau pesanan", "Review order")),
        ),
    )
  );
}
function review() {
  try {
    cvValid();
  } catch {
    step = 0;
    go("build");
    return toast("Lengkapi data diri dahulu.");
  }
  let p = selected(),
    ls = p.JumlahBahasa === 2 ? ["id", "en"] : [lang];
  for (let l of ls) {
    if (!CVP.lines(cv, l).length) {
      lang = l;
      step = 1;
      go("build");
      return toast("Lengkapi bagian CV " + l.toUpperCase());
    }
    if (p.TermasukSurat && !job[l].letter) {
      lang = l;
      tab = "letter";
      go("letter");
      return toast("Lengkapi surat " + l.toUpperCase());
    }
  }
  modal(
    "<h2>" +
      esc(p.Nama) +
      "</h2>" +
      ls
        .map(
          (l) =>
            "<h3>" +
            l.toUpperCase() +
            "</h3>" +
            paper(l) +
            (p.TermasukSurat
              ? '<p style="white-space:pre-wrap">' + esc(job[l].letter) + "</p>"
              : ""),
        )
        .join("") +
      row(
        b("close", tr("Kembali", "Back"), "outline"),
        cta("pay", "QRIS · " + fmt(p.Harga)),
      ),
  );
}
function payPage() {
  if (!order) return ordersPage();
  let x = order,
    done = x.Status === "COMPLETED",
    valid = x.Expiry > Date.now(),
    qr = x.QR && /^https:\/\/api\.(sandbox\.)?midtrans\.com\//.test(x.QR);
  return (
    '<div class="slim">' +
    title(
      done ? tr("Pembayaran berhasil", "Payment received") : "QRIS",
      esc(x.OrderID),
    ) +
    card(
      row("<h1>" + fmt(x.Nominal) + "</h1>", tag(x.Status)) +
        "<p>" +
        esc(cat.Package_Master.find((z) => z.PackageID === x.PackageID)?.Nama) +
        " · " +
        esc(x.Bahasa) +
        "</p>" +
        (demo
          ? "<p><b>Simulasi lokal · Tidak ada transaksi uang. Gunakan data contoh.</b></p>"
          : "") +
        (done
          ? "<p>" +
            tr("Batas unduh", "Available until") +
            " " +
            date(x.Expiry) +
            "</p>" +
            (valid
              ? x.FileStatus.map((f) =>
                  row(b("file:" + f, esc(f), "outline", "download")),
                ).join("") +
                (x.FileStatus.length === 4
                  ? cta("file:ZIP", tr("Unduh semua ZIP", "Download ZIP"))
                  : "")
              : empty("Masa unduh berakhir"))
          : (qr && x.Status === "PENDING"
              ? '<div class="center"><img width="230" src="' +
                esc(x.QR) +
                '" alt="QRIS"><p>Pindai dengan aplikasi pembayaran atau simpan gambar QR. Batas waktu ' +
                date(x.Expiry) +
                "</p></div>"
              : "") +
            (["PROCESSING", "PAID"].includes(x.Status)
              ? "<p>PDF sedang disiapkan. Periksa lagi dalam satu menit.</p>"
              : "") +
            b(
              "check",
              demo
                ? "Simulasikan pembayaran"
                : tr("Cek status", "Check payment"),
            )) +
        row(
          link("orders", tr("Riwayat", "Orders"), "ghost"),
          link("templates", tr("Buat CV baru", "New CV"), "ghost"),
        ),
    ) +
    "</div>"
  );
}
function ordersPage() {
  return (
    title(tr("Riwayat transaksi", "Orders")) +
    (me?.orders.length
      ? [...me.orders]
          .reverse()
          .map((x) =>
            card(
              row(
                "<strong>" +
                  esc(x.PackageID) +
                  " · " +
                  fmt(x.Nominal) +
                  "</strong>",
                tag(x.Status),
              ) +
                "<p>" +
                esc(x.OrderID) +
                " · " +
                date(x.CreatedAt) +
                "</p>" +
                b("openorder:" + x.OrderID, tr("Lihat detail", "Details")),
            ),
          )
          .join("")
      : empty(tr("Belum ada transaksi.", "No orders yet.")))
  );
}
function terms(s) {
  let t = s.toLowerCase();
  for (let [a, b] of Object.entries({
    "customer service": "layanan_pelanggan",
    "pelayanan pelanggan": "layanan_pelanggan",
    "data analysis": "analisis_data",
    "analisis data": "analisis_data",
    communication: "komunikasi",
    management: "manajemen",
    "years?": "tahun",
    "bachelor.?s?": "s1",
    sarjana: "s1",
    administration: "administrasi",
    experience: "pengalaman",
    leadership: "kepemimpinan",
    english: "inggris",
    sales: "penjualan",
    marketing: "pemasaran",
    teamwork: "kolaborasi",
  }))
    t = t.replace(new RegExp("\\b" + a + "\\b", "g"), b);
  return [
    ...new Set(
      t
        .match(/[a-z0-9_+#.]+/g)
        ?.map((w) => w.replace(/\.$/, ""))
        .filter(
          (w) =>
            w.length > 1 &&
            !"yang dan dalam di ke untuk atau posisi mampu dengan the for to in is or of an at as and are with job harus memiliki required skill skills ability menguasai minimal minimum memahami"
              .split(" ")
              .includes(w),
        ) || [],
    ),
  ];
}
function analyze() {
  let pool = terms(ats || cv[L()].join(" ")),
    keys = terms(vacancy);
  if (!keys.length || !pool.length)
    throw Error("Masukkan CV dan persyaratan lowongan.");
  let weights = [40, 30, 20, 10],
    groups = [[], [], [], []];
  keys.forEach((k) =>
    groups[
      /^(s[123]|d[134]|smk|sma|pendidikan|degree|diploma)$/.test(k)
        ? 3
        : /tahun|pengalaman|senior|junior/.test(k)
          ? 2
          : /excel|sql|word|sap|python|komunikasi|javascript|html|design|figma|analisis_data|inggris|kolaborasi|kepemimpinan/.test(
                k,
              )
            ? 1
            : 0
    ].push(k),
  );
  let sum = 0,
    total = 0,
    details = groups
      .map((g, i) => {
        if (!g.length) return "";
        let w = weights[i],
          v = g.filter((k) => pool.includes(k)).length / g.length;
        sum += w * v;
        total += w;
        return (
          "<p>" +
          [
            tr("Kata kunci", "Keywords"),
            tr("Keahlian", "Skills"),
            tr("Pengalaman", "Experience"),
            tr("Pendidikan", "Education"),
          ][i] +
          " · " +
          Math.round(v * 100) +
          '%</p><progress value="' +
          v +
          '" max="1"></progress>'
        );
      })
      .join("");
  let score = Math.round((100 * sum) / total);
  result =
    '<div class="score" style="--p:' +
    score +
    '%">' +
    score +
    "/100</div>" +
    details +
    [true, false]
      .map(
        (ok) =>
          "<h3>" +
          (ok
            ? tr("Terdeteksi", "Matches")
            : tr("Belum ditemukan", "Missing")) +
          "</h3>" +
          keys
            .filter((k) => pool.includes(k) === ok)
            .map((k) => tag(k, ok ? "" : "gold"))
            .join(" "),
      )
      .join("") +
    "<p>" +
    tr(
      "Tambahkan contoh konkret untuk keahlian yang memang Anda miliki. Estimasi kata kunci ini tidak menjamin kelulusan ATS.",
      "Only add skills backed by evidence. This estimate does not guarantee selection.",
    ) +
    "</p>" +
    link("build", tr("Perbaiki CV", "Edit CV"));
  track("ats");
  render();
}
function atsPage() {
  return (
    title(tr("Cek Kecocokan ATS", "ATS match")) +
    '<div class="split">' +
    card(
      b("usecv", tr("Gunakan CV aktif", "Use current CV"), "outline") +
        '<label>PDF<input type="file" id="atsfile" accept=".pdf"></label>' +
        field("ats", "CV", ats, "area") +
        field(
          "vacancy",
          tr("Deskripsi & kualifikasi", "Job requirements"),
          vacancy,
          "area",
        ) +
        cta("analyze", tr("Analisis", "Analyze")),
    ) +
    card(
      result ||
        "<p>" +
          tr(
            "Hasil perbandingan akan muncul di sini.",
            "Your results will appear here.",
          ) +
          "</p>",
    ) +
    "</div>"
  );
}
function salary() {
  let cash = (n) =>
      Number(n).toLocaleString(sal.currency === "IDR" ? "id-ID" : "en-US", {
        style: "currency",
        currency: sal.currency,
        maximumFractionDigits: 0,
      }),
    target =
      sal.current > 0
        ? +sal.current * (1 + Number(sal.raise) / 100)
        : +sal.offer;
  let sc =
      cat.Negotiation_Scripts.find((x) => x.ID === sal.script) ||
      cat.Negotiation_Scripts[0],
    answer = (doc(sc?.ScriptID, sc?.ScriptEN) || "").replaceAll(
      "@",
      cash(target),
    );
  let match = cat.Salary_Master.filter(
    (x) =>
      ["Posisi", "Wilayah", "Pengalaman", "Industri"].every(
        (k) => sal[k] && x[k].toLowerCase() === sal[k].toLowerCase(),
      ) &&
      x.MataUang === sal.currency &&
      x.Periode === sal.period,
  );
  return (
    title(tr("Gaji & Negosiasi", "Salary & Negotiation")) +
    '<div class="split">' +
    card(
      '<div class="fields">' +
        ["Posisi", "Wilayah", "Pengalaman", "Industri"]
          .map((k, i) =>
            field(
              "sal." + k,
              tr(k, ["Position", "Location", "Experience", "Industry"][i]),
              sal[k],
            ),
          )
          .join("") +
        field("sal.currency", tr("Mata uang", "Currency"), sal.currency, [
          "IDR",
          "USD",
        ]) +
        field("sal.period", tr("Periode", "Period"), sal.period, [
          ["Bulan", tr("Bulan", "Monthly")],
          ["Tahun", tr("Tahun", "Annual")],
        ]) +
        "</div>" +
        field(
          "sal.current",
          tr("Gaji saat ini (opsional)", "Current salary (optional)"),
          sal.current,
          "number",
        ) +
        field("sal.offer", tr("Penawaran", "Offer"), sal.offer, "number") +
        field(
          "sal.raise",
          tr("Kenaikan (%)", "Increase (%)"),
          sal.raise,
          "number",
        ) +
        cta("calc", tr("Hitung", "Calculate")),
    ) +
    card(
      tag(tr("Simulasi pribadi", "Simulation")) +
        "<h2>" +
        cash(target) +
        "</h2><p>" +
        tr("Selisih tawaran", "Offer gap") +
        " " +
        cash(target - sal.offer) +
        "</p>" +
        (match.length
          ? match
              .map((x) =>
                esc(
                  cash(x.Minimum) +
                    " – " +
                    cash(x.Maksimum) +
                    " · " +
                    x.Sumber +
                    " " +
                    x.Tahun,
                ),
              )
              .join("<br>")
          : tr(
              "Belum ada referensi pasar yang sesuai.",
              "No comparable market reference.",
            )) +
        dl() +
        field(
          "sal.script",
          tr("Skenario", "Scenario"),
          sc?.ID,
          cat.Negotiation_Scripts.map((x) => [x.ID, x.Skenario]),
        ) +
        "<p>HR · " +
        doc("Bagaimana tanggapan Anda?", "What are your thoughts?") +
        "</p>" +
        field("response", tr("Jawaban Anda", "Your response"), answer, "area") +
        b("reply", tr("Salin", "Copy"), "", "copy"),
    ) +
    "</div>"
  );
}
function startTest(mode) {
  let category = $('[data-k="category"]').value,
    pool = cat.Question_Bank.filter(
      (x) => mode === 2 || x.Kategori === category,
    )
      .sort(() => Math.random() - 0.5)
      .slice(0, [10, 20, 30][mode]);
  if (!pool.length) throw Error("Soal belum tersedia");
  quiz = {
    mode,
    category: mode === 2 ? "Campuran" : category,
    start: Date.now(),
    i: 0,
    answers: {},
    flags: {},
    pool: pool.map((x) => ({
      ...x,
      Opsi: [...x.Opsi].sort(() => Math.random() - 0.5),
    })),
  };
  render();
}
function timeLeft() {
  return Math.ceil((quiz.start + quiz.pool.length * 60000 - Date.now()) / 1000);
}
function testPage() {
  if (!quiz)
    return (
      '<div class="slim">' +
      title(
        tr("Latihan psikotes", "Practice tests"),
        "1 " +
          tr(
            "menit per soal · Materi Bahasa Indonesia",
            "minute per question · Indonesian questions",
          ),
      ) +
      card(
        field("category", tr("Kategori", "Category"), "", CVP.categories) +
          [10, 20, 30]
            .map((n, i) =>
              row(
                b(
                  "start:" + i,
                  [
                    tr("Latihan cepat", "Quick"),
                    tr("Latihan fokus", "Focus"),
                    tr("Simulasi campuran", "Mixed"),
                  ][i] +
                    " · " +
                    n,
                  i ? "outline" : "",
                ),
              ),
            )
            .join(""),
      ) +
      historyTests() +
      "</div>"
    );
  let { i, pool, answers, flags, score } = quiz,
    q = pool[i];
  if (score !== undefined)
    return (
      title(tr("Hasil latihan", "Results")) +
      card(
        '<div class="score" style="--p:' +
          score +
          '%">' +
          score +
          "/100</div><p>" +
          quiz.duration +
          "s · " +
          Object.keys(answers).length +
          "/" +
          pool.length +
          " dijawab</p>" +
          b("again", tr("Latihan lagi", "Try again")) +
          pool
            .map(
              (x, j) =>
                "<details><summary>" +
                (answers[j] === x.Jawaban ? "✓ " : "✕ ") +
                esc(x.Soal) +
                "</summary><p>" +
                esc(answers[j] || "—") +
                " → " +
                esc(x.Jawaban) +
                "</p>" +
                esc(x.Pembahasan) +
                "</details>",
            )
            .join(""),
      )
    );
  return (
    '<div class="slim">' +
    title(esc(quiz.category)) +
    card(
      row(
        tag(i + 1 + " / " + pool.length),
        '<strong id="timer">' + timeLeft() + " s</strong>",
        b("flag", flags[i] ? "Ditandai" : "Tandai", "outline", "flag"),
      ) +
        '<progress value="' +
        (i + 1) +
        '" max="' +
        pool.length +
        '"></progress><h3>' +
        esc(q.Soal) +
        "</h3>" +
        q.Opsi.map((o, j) =>
          row(b("ans:" + j, esc(o), answers[i] === o ? "" : "outline")),
        ).join("") +
        (answers[i] && quiz.mode !== 2
          ? "<p>" + esc(q.Jawaban + " · " + q.Pembahasan) + "</p>"
          : "") +
        row(
          b("q:" + Math.max(0, i - 1), "←", "outline"),
          b("finish", "Selesai"),
          b("q:" + Math.min(pool.length - 1, i + 1), "→", "outline"),
        ) +
        "<details><summary>Navigasi soal</summary>" +
        pool
          .map((_, j) =>
            b(
              "q:" + j,
              (flags[j] ? "⚑ " : "") + (j + 1),
              answers[j] ? "" : "outline",
            ),
          )
          .join(" ") +
        "</details>",
    ) +
    "</div>"
  );
}
function historyTests() {
  return me?.tests.length
    ? card(
        "<h3>" +
          tr("Riwayat tes", "Test history") +
          "</h3>" +
          me.tests
            .slice()
            .sort((a, b) => b.CreatedAt.localeCompare(a.CreatedAt))
            .map((x) =>
              row(
                esc(x.Kategori) + " · " + date(x.CreatedAt),
                tag(x.Skor + "/100"),
              ),
            )
            .join(""),
      )
    : "";
}
function finish() {
  let q = quiz;
  if (!q || q.score !== undefined) return;
  q.duration = Math.round((Date.now() - q.start) / 1000);
  q.score = Math.round(
    (100 * q.pool.filter((x, j) => q.answers[j] === x.Jawaban).length) /
      q.pool.length,
  );
  track("test");
  if (me)
    save("test", {
      id: uid(),
      score: q.score,
      duration: q.duration,
      mode: q.mode,
      category: q.category,
    }).catch((e) => toast(e.message));
  render();
}
setInterval(() => {
  if (quiz && quiz.score === undefined) {
    if (timeLeft() < 1) finish();
    else if ($("#timer")) $("#timer").textContent = timeLeft() + " s";
  }
}, 1000);
function list() {
  let a = me?.cvs || get(state() + ".list", []);
  return [cv, ...a.filter((x) => x.id !== cv.id)];
}
function myPage() {
  return (
    title(
      tr("CV Saya", "My resumes"),
      me ? esc(me.user.email) : tr("Draf di perangkat ini", "Local drafts"),
    ) +
    row(
      b("newcv", tr("Buat CV baru", "New resume"), "", "plus"),
      link("orders", tr("Transaksi", "Orders"), "outline"),
    ) +
    "<br>" +
    list()
      .map((x, i) =>
        card(
          "<h3>" +
            esc(x.nama || tr("Draf baru", "New draft")) +
            "</h3>" +
            tag(
              esc(
                cat.CV_Templates.find((t) => t.TemplateID === x.template)
                  ?.Nama || "CV",
              ),
            ) +
            row(
              b("edit:" + i, "Edit"),
              b("duplicate:" + i, tr("Duplikat", "Duplicate"), "outline"),
              b("remove:" + i, tr("Hapus", "Delete"), "danger"),
            ),
        ),
      )
      .join("")
  );
}
function account() {
  return (
    '<div class="slim">' +
    title(
      me
        ? tr("Halo, ", "Hello, ") + esc(me.user.name)
        : tr("Akun Saya", "My account"),
      me
        ? esc(me.user.email)
        : tr(
            "Masuk untuk menyimpan CV dan membeli dokumen.",
            "Sign in to save your CV and purchase documents.",
          ),
    ) +
    (me
      ? card(
          row(tag(tr("Profil aktif", "Current profile")), esc(cv.nama || "—")) +
            row(
              link("build", tr("Lanjutkan draf", "Continue draft")),
              link("ats", tr("Cek ATS", "Check ATS"), "outline"),
            ),
        )
      : "") +
    card(
      me
        ? row(
            link("mine", "CV (" + me.cvs.length + ")"),
            link("history", tr("Lamaran", "Applications")),
            link("orders", tr("Transaksi", "Orders")),
          ) +
            (me.user.role === "Admin"
              ? row(link("admin", "Admin", "outline", "settings"))
              : "") +
            row(
              b("logout", tr("Keluar", "Sign out"), "outline"),
              b("delete", tr("Hapus akun", "Delete account"), "danger"),
            )
        : demo
          ? "<p>Pratinjau simulasi. Gunakan data contoh. Data server demo bersifat sementara.</p>" +
            row(
              b("demo:member", "Masuk demo"),
              b("demo:admin", "Demo admin", "outline"),
            )
          : cat.client
            ? '<div id="google"></div>'
            : empty("Login memerlukan GAS_URL dan GOOGLE_CLIENT_ID."),
    ) +
    card(
      field("ui", tr("Bahasa menu", "Interface language"), en ? "en" : "id", [
        ["id", "Bahasa Indonesia"],
        ["en", "English"],
      ]) +
        dl() +
        row(
          b(
            "install",
            tr("Pasang aplikasi", "Install app"),
            "outline",
            "download",
          ),
          b("wipe", tr("Hapus draf lokal", "Clear local drafts"), "danger"),
        ),
    ) +
    historyTests() +
    "</div>"
  );
}
function historyPage() {
  return (
    b("newjob", tr("Lamaran baru", "New application"), "outline", "plus") +
    title(tr("Riwayat lamaran", "Applications")) +
    (me?.jobs.length
      ? me.jobs
          .map((x, i) =>
            card(
              "<h3>" +
                esc(x.company) +
                " · " +
                esc(x.role) +
                "</h3>" +
                row(
                  b("loadjob:" + i, "Edit"),
                  b("rmjob:" + i, tr("Hapus", "Delete"), "danger"),
                ),
            ),
          )
          .join("")
      : empty(tr("Belum ada lamaran tersimpan.", "No applications yet."))) +
    link("letter", tr("Buat surat", "New letter"), "ghost")
  );
}
let polling = false;
setInterval(async () => {
  if (
    demo ||
    !token ||
    document.hidden ||
    polling ||
    route !== "pay" ||
    !["PENDING", "PROCESSING", "PAID"].includes(order?.Status)
  )
    return;
  let id = order.OrderID;
  polling = true;
  try {
    let x = await api("status", { id });
    if (order?.OrderID === id && route === "pay" && me) {
      order = x;
      me.orders = me.orders.map((y) => (y.OrderID === id ? x : y));
      remember();
      render();
    }
  } catch {
  } finally {
    polling = false;
  }
}, 60000);
let adminUI;
const ctx = {
  b,
  esc,
  row,
  tag,
  icon,
  title,
  empty,
  card,
  field,
  fmt,
  date,
  modal,
  toast,
  $,
  api,
  track,
  tr,
};
const pages = {
  home,
  tools: () =>
    title(
      tr("Semua fitur", "All tools"),
      tr("Pilih alat yang Anda perlukan.", "Find a career tool."),
    ) +
    field("search", tr("Cari fitur", "Search")) +
    toolCards(),
  templates: () =>
    title(
      tr("Pilih template CV ATS", "Select a CV template"),
      "ID / EN · " + tr("Mulai", "From") + " Rp10.000",
    ) + gallery(),
  build: builder,
  preview,
  letter,
  pricing: checkout,
  pay: payPage,
  orders: ordersPage,
  ats: atsPage,
  salary,
  test: testPage,
  mine: myPage,
  account,
  history: historyPage,
  pdf: () => pdf?.view() || "",
  admin: () => adminUI?.view() || "",
};
function render() {
  document.documentElement.lang = en ? "en" : "id";
  root.innerHTML =
    (route === "admin" ? "" : header()) +
    '<main class="' +
    (route === "admin" ? "" : "wrap") +
    '">' +
    pages[route]() +
    "</main>";
  if (route === "admin" && $("aside .active"))
    $("aside .active").scrollIntoView({ inline: "nearest", block: "nearest" });
  if ($("#panelAi") && me?.user.role === "Admin") {
    const panel = $("#panelAi");
    if (demo)
      panel.insertAdjacentHTML(
        "beforebegin",
        '<p class="simai"><b>Simulasi lokal.</b> Gunakan tombol Isi contoh. Daftar model dan hasil uji adalah contoh tanpa koneksi ke penyedia. Jangan memasukkan rahasia.</p>',
      );
    window.AiSetup.pasang(panel, {
      simulasi: demo,
      toast,
      api: async (a, p) => {
        try {
          return await api(a, p);
        } catch (e) {
          if (!token) error(e);
          return { success: false, message: e.message };
        }
      },
    });
  }
  if (route === "account" && !me && cat.client && !demo) {
    let init = () => {
      if (!$("#google")) return;
      google.accounts.id.initialize({
        client_id: cat.client,
        callback: (r) => login(r.credential).catch((e) => toast(e.message)),
      });
      google.accounts.id.renderButton($("#google"), {
        theme: "outline",
        size: "large",
      });
    };
    if (window.google?.accounts) init();
    else {
      let s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = init;
      document.head.append(s);
    }
  }
}
async function change() {
  dlg.close();
  route = location.hash.slice(1) || "home";
  if (!Object.hasOwn(pages, route)) route = "home";
  window.scrollTo(0, 0);
  if (route === "preview") track("preview");
  if (token && ["orders", "account", "history", "mine"].includes(route)) {
    let intended = route,
      stamp = sessionStorage.dbme;
    read("me")
      .then((m) => {
        if (m && stamp !== sessionStorage.dbme) {
          me = m;
          if (route === intended && !dlg.open) render();
        }
      })
      .catch(error);
  }
  if (route === "admin" && adminUI && !cached("admin")) adminUI = null;
  if (route === "pdf" && !pdf) {
    let mod = await import("./pdf.js");
    pdf = mod.create(ctx, render);
    if (route !== "pdf") return;
  }
  if (route === "admin") {
    if (me?.user.role !== "Admin") return go("account");
    if (!adminUI) {
      root.innerHTML = '<main class="wrap"><h2>Admin · Memuat…</h2></main>';
      let [mod, data] = await Promise.all([
        import("./admin.js"),
        read("admin"),
      ]);
      if (route !== "admin") return;
      adminUI = mod.create(ctx, data, render, async () => {
        let [d, c] = await Promise.all([
          read("admin", true),
          read("catalog", true),
        ]);
        if (c) cat = c;
        return d;
      });
    }
  }
  render();
}
async function login(credential) {
  let prev = { cv, job };
  me = await api("login", { credential });
  remember();
  restore();
  if (me.user.role === "Admin")
    setTimeout(() => read("admin").catch(() => {}), 1800);
  if (next || (prev.cv.nama && confirm("Gunakan draf lokal di akun ini?"))) {
    cv = prev.cv;
    job = prev.job;
    persist();
  }
  let target = next || "account";
  next = "";
  go(target);
}
async function copy(t) {
  if (!t) throw Error("Isi teks dahulu.");
  try {
    await navigator.clipboard.writeText(t);
    toast("Tersalin");
    track("copy");
  } catch {
    modal(field("manual", "Ctrl+C", t, "area"));
    dlg.querySelector("textarea").select();
  }
}
function error(e) {
  if (!token && me) {
    me = null;
    adminUI = null;
    restore();
    go("account");
  }
  if (dlg.open) {
    let el = dlg.querySelector(".err") || document.createElement("p");
    el.className = "err";
    el.textContent = e.message;
    dlg.prepend(el);
  } else toast(e.message);
}
async function act(a) {
  if (a[0] === "#") return go(a.slice(1));
  let [k, v] = a.split(":"),
    i = +v;
  if (k === "close") return dlg.close();
  if (k === "lang") {
    lang = v;
    set("lang", v);
    request = "";
    return render();
  }
  if (route === "pdf" && k.startsWith("pdf")) return pdf.action(k, i);
  if (route === "admin") return adminUI.action(k, v);
  switch (k) {
    case "look":
      modal(
        paper(lang, {
          ...fresh(),
          template: v,
          nama: "Andi Pratama",
          email: "andi@example.com",
          idn: [
            "Analis data dengan fokus pada operasional.",
            "S1 Statistika",
            "Analis · 2024",
            "Excel, SQL",
            "Riset pasar",
            "Sertifikat SQL",
          ],
          en: [
            "Operations analyst",
            "Statistics",
            "Analyst · 2024",
            "Excel, SQL",
            "Market research",
            "SQL",
          ],
        }) + b("pick:" + v, tr("Pilih", "Select")),
      );
      break;
    case "pick":
      cv.template = v;
      step = 0;
      persist();
      track("draft");
      go("build");
      break;
    case "step":
      step = i;
      render();
      break;
    case "prev":
      if (!step) return go("templates");
      step--;
      render();
      break;
    case "next":
      if (!step) cvValid();
      step++;
      render();
      window.scrollTo(0, 0);
      break;
    case "entry":
      modal(
        title(tr("Tambah entri", "New entry")) +
          field("item", "Judul / Institusi") +
          field("from", "Mulai", "", "month") +
          field("to", "Selesai (kosong jika masih aktif)", "", "month") +
          field("note", "Detail", "", "area") +
          b("additem", "Simpan"),
      );
      break;
    case "additem": {
      let [name, from, to, note] = [...dlg.querySelectorAll("[data-k]")].map(
        (el) => el.value,
      );
      if (!name || (from && to && to < from))
        throw Error("Periksa judul dan tanggal.");
      let month = (t) =>
        t
          ? new Date(t + "-01").toLocaleDateString(lang, {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })
          : doc("Sekarang", "Present");
      let txt = [name, from ? month(from) + " – " + month(to) : "", note]
        .filter(Boolean)
        .join(" • ");
      cv[L()][step - 1] = [cv[L()][step - 1], txt].filter(Boolean).join("\n");
      persist();
      dlg.close();
      render();
      break;
    }
    case "sort":
      modal(
        cv[L()][step - 1]
          .split("\n")
          .map((t, j) =>
            card(
              esc(t) +
                row(
                  b("up:" + j, "↑"),
                  b("down:" + j, "↓"),
                  b("del:" + j, "Hapus", "danger"),
                ),
            ),
          )
          .join(""),
      );
      break;
    case "up":
    case "down":
    case "del": {
      let arr = cv[L()][step - 1].split("\n");
      let item = arr.splice(i, 1)[0];
      if (k !== "del")
        arr.splice(Math.max(0, i + (k === "up" ? -1 : 1)), 0, item);
      cv[L()][step - 1] = arr.join("\n");
      persist();
      render();
      return act("sort");
    }
    case "save":
      await save("cv", cv);
      break;
    case "zoom": {
      let p = $(".paper");
      p.style.width =
        Math.max(
          100,
          Math.min(240, (parseInt(p.style.width) || 100) + i * 20),
        ) + "%";
      p.style.fontSize = (14 * parseInt(p.style.width)) / 100 + "px";
      break;
    }
    case "plan":
      plan = v;
      request = "";
      if (route === "pricing") render();
      else go("pricing");
      break;
    case "review":
      review();
      break;
    case "pay": {
      if (!me) {
        next = "pricing";
        return go("account");
      }
      let p = selected();
      request = request || uid();
      order = await api("checkout", {
        cv,
        lang,
        job: p.TermasukSurat ? job : null,
        amount: p.Harga,
        plan,
        request,
      });
      me.orders = me.orders
        .filter((x) => x.OrderID !== order.OrderID)
        .concat(order);
      remember();
      go("pay");
      break;
    }
    case "check":
      order = await api("status", { id: order.OrderID });
      me.orders = me.orders.map((x) =>
        x.OrderID === order.OrderID ? order : x,
      );
      remember();
      render();
      break;
    case "openorder":
      order = me.orders.find((x) => x.OrderID === v);
      go("pay");
      break;
    case "file": {
      let x = await api("download", { id: order.OrderID, file: v });
      let el = document.createElement("a");
      el.href = URL.createObjectURL(
        new Blob([Uint8Array.from(atob(x.base64), (c) => c.charCodeAt(0))]),
      );
      el.download = x.name;
      el.click();
      setTimeout(() => URL.revokeObjectURL(el.href), 30000);
      break;
    }
    case "tab":
      tab = v;
      render();
      break;
    case "compose":
      compose(lang);
      track("letter");
      render();
      break;
    case "complete":
      if (!selected()?.TermasukSurat) plan = "PKG003";
      request = "";
      go("pricing");
      break;
    case "copy":
      return copy(job[lang][tab]);
    case "reply":
      return copy($('[data-k="response"]').value);
    case "savejob":
      job.cvID = cv.id;
      job.version = cv.version;
      await save("job", job);
      persist();
      go("history");
      break;
    case "newjob":
      job = newJob();
      persist();
      go("letter");
      break;
    case "loadjob":
      job = structuredClone(me.jobs[i]);
      go("letter");
      break;
    case "rmjob":
      if (confirm("Hapus lamaran?")) {
        await save("job", me.jobs[i], true);
        render();
      }
      break;
    case "ai":
      return ai(v);
    case "usecv":
      ats = cv[L()].join("\n");
      render();
      break;
    case "analyze":
      analyze();
      break;
    case "calc":
      if ([sal.current, sal.offer, sal.raise].some((x) => +x < 0))
        throw Error("Angka harus positif");
      track("salary");
      render();
      break;
    case "start":
      startTest(i);
      break;
    case "flag":
      quiz.flags[quiz.i] = !quiz.flags[quiz.i];
      render();
      break;
    case "ans":
      quiz.answers[quiz.i] = quiz.pool[quiz.i].Opsi[i];
      render();
      break;
    case "q":
      quiz.i = i;
      render();
      break;
    case "finish":
      if (confirm("Selesaikan latihan?")) finish();
      break;
    case "again":
      quiz = null;
      render();
      break;
    case "newcv":
      saveLocal();
      cv = fresh();
      job = newJob();
      persist();
      go("templates");
      break;
    case "duplicate":
    case "edit":
      cv = structuredClone(list()[i]);
      if (k === "duplicate") {
        cv.id = uid();
        delete cv.version;
        saveLocal();
      }
      step = 0;
      persist();
      go("build");
      break;
    case "remove":
      if (confirm("Hapus CV?")) {
        let x = list()[i];
        if (me?.cvs.some((r) => r.id === x.id)) await save("cv", x, true);
        set(
          state() + ".list",
          get(state() + ".list", []).filter((y) => y.id !== x.id),
        );
        if (x.id === cv.id) cv = fresh();
        persist();
        render();
      }
      break;
    case "demo":
      return login(v);
    case "wipe":
      if (confirm("Hapus draf di perangkat ini?")) {
        localStorage.removeItem("cvp." + state());
        localStorage.removeItem("cvp." + state() + ".list");
        cv = fresh();
        job = newJob();
        render();
      }
      break;
    case "delete":
    case "logout":
      if (
        k === "delete" &&
        !confirm(
          "Hapus akun dan draf? Akses semua unduhan berakhir. Catatan transaksi tetap disimpan.",
        )
      )
        return;
      await api(k === "delete" ? "deleteAccount" : "logout");
      localStorage.removeItem("cvp." + state());
      localStorage.removeItem("cvp." + state() + ".list");
      forget();
      location.reload();
      break;
    case "install":
      if (install) await install.prompt();
      else
        modal(
          "<h3>Pasang CV Pro</h3><p>Chrome atau Edge → menu → Instal aplikasi. Di Safari iOS pilih Bagikan → Tambahkan ke Layar Utama. Gunakan situs HTTPS mandiri.</p>",
        );
      break;
  }
}
document.addEventListener("click", async (e) => {
  let el = e.target.closest("[data-a]");
  if (!el || el.disabled) return;
  el.disabled = true;
  let wait = setTimeout(() => el.classList.add("loading"), 90);
  try {
    await act(el.dataset.a);
  } catch (err) {
    error(err);
  } finally {
    clearTimeout(wait);
    el.classList.remove("loading");
    el.disabled = false;
  }
});
document.addEventListener("input", (e) => {
  let el = e.target,
    k = el.dataset.k,
    val = el.value;
  if (!k) return;
  let [a, v] = k.split(".");
  if (a === "search") {
    document
      .querySelectorAll(".tool")
      .forEach(
        (x) =>
          (x.hidden = !x.textContent.toLowerCase().includes(val.toLowerCase())),
      );
    return;
  }
  if (a === "ui") {
    en = val === "en";
    set("ui", en);
    render();
    return;
  }
  if (a === "ats") ats = val;
  else if (a === "vacancy") vacancy = val;
  else if (a === "sal") {
    sal[v] = val;
    if (el.tagName === "SELECT") render();
  } else if (["cv", "section", "job", "output"].includes(a)) {
    if (a === "section") cv[L()][+v] = val;
    if (a === "cv") cv[v] = val;
    if (a === "job") {
      if (["company", "role"].includes(v) && job[v] !== val) {
        job.id = {};
        job.en = {};
      }
      job[v] = val;
    }
    if (a === "output") job[lang][v] = val;
    try {
      persist();
      if ($("#preview")) $("#preview").innerHTML = paper();
      if (v === "template") render();
    } catch {
      toast("Penyimpanan penuh.");
    }
  }
});
document.addEventListener("change", async (e) => {
  try {
    if (e.target.id === "atsfile") {
      ats = await (await import("./pdf.js")).extract(e.target.files[0]);
      render();
    }
    if (e.target.id === "pdfadd") await pdf.add(e.target.files);
  } catch (err) {
    error(err);
  }
});
addEventListener("hashchange", () => change().catch(error));
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
for (let event of ["pointerover", "focusin", "touchstart"])
  document.addEventListener(
    event,
    (e) => {
      let a = e.target.closest?.("[data-a]")?.dataset.a;
      if (a === "#pdf") import("./pdf.js");
      if (a === "#admin" && me?.user.role === "Admin") {
        import("./admin.js");
        read("admin").catch(() => {});
      }
      if (token && ["#mine", "#account", "#orders"].includes(a))
        read("me")
          .then((m) => {
            if (m) me = m;
          })
          .catch(() => {});
    },
    { passive: true },
  );
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
change().catch(error);
if (url) {
  Promise.all([read("catalog"), token ? read("me") : null])
    .then(([c, m]) => {
      if (c) cat = c;
      if (m) {
        me = m;
        if (!cv.nama && !job.company) restore();
      }
      if (
        !document.activeElement.matches("input,textarea,select") &&
        !dlg.open &&
        [
          "account",
          "orders",
          "templates",
          "home",
          "pricing",
          "mine",
          "history",
        ].includes(route)
      )
        render();
    })
    .catch(error);
}
