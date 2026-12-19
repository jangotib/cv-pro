import { targetedFacts, validateSummary } from "./summary.js";
import { englishNumber, place, degrees, suspect } from "./english.js";
import {
  fixed,
  mirror,
  mark,
  other,
  rearrange,
  pending,
  angles,
  facts,
  outline,
} from "./bilingual.js";
import { address, providers, translate, ask } from "./ai-link.js";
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
  tr = (i, e) =>
    (["build", "preview"].includes(route) ? lang === "en" : en) ? e : i,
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
      "Pilih satu dari sepuluh template profesional.",
      "Choose from ten professional layouts.",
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
function hasDraft() {
  return !!(
    [
      cv.nama,
      cv.hp,
      cv.email,
      cv.city,
      cv.link,
      cv.web,
      cv.photo,
      cv.roleidn,
      cv.roleen,
      ...cv.idn,
      ...cv.en,
      job.source,
      job.location,
      job.attach,
      job.interest,
      job.subjectRule,
      job.company,
      job.role,
      job.desc,
      job.req,
      job.hr,
      job.id?.letter,
      job.en?.letter,
      job.id?.email,
      job.en?.email,
      vacancyText(),
    ].some(Boolean) ||
    Object.keys(cv).some((k) => /^ref(Name|Contact|Role)/.test(k) && cv[k]) ||
    Object.values(cv.historyCV || {}).some((v) =>
      Object.values(v || {}).some(
        (g) => g?.extra || g?.rows?.some((r) => Object.values(r).some(Boolean)),
      ),
    )
  );
}
function resumeCard() {
  return card(
    "<h3>" +
      tr("Lanjutkan draf CV Anda?", "Continue your saved CV?") +
      "</h3><p>" +
      tr(
        "Draf terakhir tersedia di perangkat ini.",
        "Your latest draft is on this device.",
      ) +
      "</p>" +
      row(
        b("continueCV", tr("Lanjutkan pengisian", "Continue editing")),
        b(
          "clearDraft",
          tr("Hapus dan mulai dari awal", "Clear and start over"),
          "outline",
        ),
      ),
  );
}
let reopened = location.hash === "#build" && hasDraft();
if (reopened) step = get(state() + ".step", 0);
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
<h2>${tr("10 Template CV", "10 CV templates")}</h2>${gallery()}
<h2>${tr("Harga sekali bayar", "One-time pricing")}</h2>${prices(true)}
<h2>${tr("Cara kerja", "How it works")}</h2>${card(tr("Pilih template, isi profil, lalu periksa pratinjau. Bayar saat ingin mengunduh hasil akhir.", "Pick a template, add your details and review. Pay when ready to download.") + "<details><summary>" + tr("Apa saja yang gratis?", "What is free?") + "</summary>" + tr("Semua alat gratis digunakan. Unduhan PDF CV dan surat profesional memerlukan paket.", "All tools are free. Professional CV and letter downloads require a package.") + "</details><details><summary>" + tr("Apakah berkas saya aman?", "Where are my files?") + "</summary>" + tr("PDF Tools bekerja di perangkat. Draf lokal tersimpan di browser. Hapus draf di Akun jika memakai perangkat bersama.", "PDF Tools runs locally. Remove local drafts on shared devices.") + "</details>")}
`;
}
const withPhoto = (c) => CVP.portraits.includes(+c.template.slice(1));
function sample(template) {
  const f = fresh(),
    i = +template[1];
  Object.assign(f, {
    template,
    nama: [
      "Estelle Darcy",
      "Cahaya Dewi",
      "Olivia Sanchez",
      "Estelle Darcy",
      "Olivia Sanchez",
      "Olivia Wilson",
      "Rachel Collins",
      "Dani Martinez",
      "Satria Anugrah",
      "Matthew Collins",
    ][i],
    city: "Bandung, Indonesia",
    hp: "+62 812 0000 0000",
    email: "hello@example.com",
    web: "portfolio.example.com",
    photo: "/9j/EXAMPLEPHOTO",
    groupsidn: {
      soft: ["Riset pasar", "Strategi konten", "Analisis data"],
      tech: ["Google Analytics", "SEO", "Excel"],
      language: ["Bahasa Inggris", "Bahasa Indonesia"],
    },
    groupsen: {
      soft: ["Market research", "Content strategy", "Data analysis"],
      tech: ["Google Analytics", "SEO", "Excel"],
      language: ["English", "Indonesian"],
    },
    refName0: "Nadia Putri",
    refContact0: "nadia@example.com",
    refName1: "Bima Putra",
    refContact1: "bima@example.com",
    roleidn: "Manajer Pemasaran",
    roleen: "Marketing Manager",
  });
  for (let e of [false, true]) {
    let a = (s, v) => (e ? v : s);
    f[e ? "en" : "idn"] = [
      a(
        "Profesional pemasaran dengan pengalaman lima tahun dalam strategi konten dan riset pelanggan. Mengelola tim lintas fungsi untuk meningkatkan penjualan dan retensi pelanggan di pasar Indonesia.",
        "Marketing professional with five years in content strategy and customer research. Leads cross-functional teams to improve sales and customer retention across the Indonesian market.",
      ),
      a(
        "S1 · Manajemen  |  Agu 2014 – Jun 2018\nUniversitas Nusantara, Bandung\nIPK 3,82 / 4,00\n• Konsentrasi pemasaran digital dan perilaku konsumen.",
        "BSc in Management  |  Aug 2014 – Jun 2018\nNusantara University, Bandung\nGPA 3.82 / 4.00\n• Digital marketing and consumer behavior.",
      ),
      [
        a(
          "Manajer Pemasaran  |  Jan 2023 – Sekarang\nPT Lintas Media, Bandung\n• Memimpin tim enam orang untuk mengembangkan strategi pemasaran di tiga kanal penjualan.\n• Meningkatkan konversi sebesar 24% melalui pengujian halaman produk dan segmentasi pelanggan.\n• Menyiapkan laporan untuk manajemen setiap bulan.",
          "Marketing Manager  |  Jan 2023 – Present\nLintas Media, Bandung\n• Led a team of six and built campaigns across three sales channels.\n• Increased conversion by 24% through product page testing and customer segmentation.\n• Prepared monthly performance reports for senior leadership.",
        ),
        a(
          "Spesialis Pemasaran  |  Mar 2020 – Des 2022\nPT Ruang Digital, Jakarta\n• Menyusun kalender kampanye dan mengelola anggaran iklan untuk 12 merek lokal.\n• Menganalisis data pelanggan untuk menyusun rekomendasi promosi mingguan.",
          "Marketing Specialist  |  Mar 2020 – Dec 2022\nRuang Digital, Jakarta\n• Coordinated campaign calendars and advertising budgets for 12 local brands.\n• Analyzed customer data to guide weekly promotions.",
        ),
        a(
          "Staf Riset  |  Jul 2018 – Feb 2020\nStudio Kala, Jakarta\n• Melakukan wawancara pelanggan dan merangkum hasil survei untuk tim pengembangan produk.",
          "Research Assistant  |  Jul 2018 – Feb 2020\nStudio Kala, Jakarta\n• Conducted interviews and summarized survey results for product development teams.",
        ),
      ].join("\n\n"),
      a(
        "Riset pasar, Strategi konten, Analisis data, Google Analytics, SEO, Excel, Bahasa Inggris, Bahasa Indonesia",
        "Market research, Content strategy, Data analysis, Google Analytics, SEO, Excel, English, Indonesian",
      ),
      a(
        "Mentor UMKM  |  2022 – 2024\nKomunitas Usaha Bandung\n• Mendampingi 25 pemilik usaha kecil untuk membuka toko digital dan mengelola promosi.",
        "Small Business Mentor  |  2022 – 2024\nBandung Business Community\n• Helped 25 business owners launch online stores and plan promotions.",
      ),
      a(
        "Sertifikasi Pemasaran Digital  |  2023\nAkademi Media Indonesia",
        "Digital Marketing Certificate  |  2023\nIndonesian Media Academy",
      ),
    ];
  }
  return f;
}
function sheetSVG(page) {
  return (
    '<svg class="cvpage" role="img" aria-label="CV" viewBox="0 0 595 842" xmlns="http://www.w3.org/2000/svg" font-family="Arial, sans-serif">' +
    page
      .map((a) => {
        if (a.r) {
          let [x, y, w, h] = a.r;
          return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${a.color}"/>`;
        }
        if (a.photo) {
          let sh = a.round ? "circle(50% at center)" : "inset(0)";
          return (
            `<svg x="${a.x}" y="${a.y}" width="${a.size}" height="${a.size}" viewBox="0 0 100 100" style="clip-path:${sh}">` +
            (a.photo === "/9j/EXAMPLEPHOTO"
              ? '<rect width="100" height="100" fill="#d3e1ed"/><path d="M19 70Q8 5 50 8Q92 9 80 70Z" fill="#392e34"/><path d="M4 103Q4 68 50 68Q96 68 96 103" fill="#364463"/><path d="M40 56H60V72L50 87L40 72" fill="#ca8970"/><path d="M29 38Q44 33 49 21Q57 34 71 37Q70 65 50 66Q30 64 29 38" fill="#efb99c"/><circle cx="41" cy="43" r="1.7"/><circle cx="59" cy="43" r="1.7"/><path d="M44 54Q50 60 56 54" stroke="#923e35" stroke-width="2" fill="none"/><path d="M39 68L50 85L61 68L66 71L50 103L34 71" fill="white"/>'
              : `<image width="100" height="100" href="data:image/jpeg;base64,${a.photo}"/>`) +
            "</svg>"
          );
        }
        return `<text x="${a.x}" y="${a.y}" xml:space="preserve" fill="${a.color}" font-size="${a.z}" font-weight="${a.b ? 700 : 400}" font-style="${a.i ? "italic" : "normal"}">${esc(a.s)}</text>`;
      })
      .join("") +
    "</svg>"
  );
}
function gallery() {
  return (
    '<div class="gallery">' +
    cat.CV_Templates.map((x) => {
      let k = x.TemplateID,
        c = sample(k),
        type = withPhoto(c)
          ? tr("Foto opsional", "Optional photo")
          : tr("Tanpa foto", "No photo");
      return `<div class="card"><button class="cvthumb" aria-label="${tr("Lihat", "Preview")} ${esc(x.Nama)}" data-a="look:${esc(k)}">${sheetSVG(CVP.layout(c, lang)[0])}</button><h3>${esc(x.Nama)}</h3><small>${String(+k[1] + 1).padStart(2, "0")} · ${type}</small>${row(b("look:" + k, icon("eye"), "outline"), b("pick:" + k, tr("Pilih", "Select")))}</div>`;
    }).join("") +
    "</div>"
  );
}
function paper(l = lang, c = cv) {
  try {
    return (
      '<div class="scroll"><div class="paper">' +
      CVP.layout(c, l)
        .map((p) => '<div class="cvfolio">' + sheetSVG(p) + "</div>")
        .join("") +
      "</div></div>"
    );
  } catch (e) {
    return '<p class="err">' + esc(e.message) + "</p>";
  }
}
function portrait() {
  return withPhoto(cv)
    ? '<div class="headshot">' +
        (cv.photo
          ? `<img width="68" height="68" src="data:image/jpeg;base64,${esc(cv.photo)}" alt="Foto">` +
            b("adjustPhoto", tr("Atur foto", "Adjust photo"), "outline") +
            b("clearphoto", tr("Hapus foto", "Remove photo"), "ghost")
          : "") +
        "<label>" +
        tr("Foto profil (opsional)", "Profile photo (optional)") +
        '<input type="file" accept="image/png,image/jpeg,image/webp" id="cvphoto"></label><small>' +
        tr(
          "Atur posisi dan perbesaran. Gunakan JPG, PNG atau WebP.",
          "Adjust position and zoom. Use JPG, PNG or WebP.",
        ) +
        "</small></div>"
    : "";
}
const photoSources = new WeakMap();
async function readPhoto(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12e6)
    throw Error("JPG, PNG, WebP · Maks. 12 MB");
  const target = cv,
    img = await createImageBitmap(file),
    prev = photoSources.get(target);
  if (target !== cv) {
    img.close();
    return;
  }
  const slider = (id, label, max, value) =>
    "<label>" +
    label +
    '<input type="range" id="' +
    id +
    '" min="' +
    (id === "zoom" ? 100 : 0) +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>';
  modal(
    "<h3>" +
      tr("Atur foto", "Adjust photo") +
      '</h3><canvas id="crop" width="200" height="200" style="display:block;margin:16px auto;max-width:100%;border-radius:' +
      (["T1", "T5"].includes(cv.template) ? "3%" : "50%") +
      '"></canvas>' +
      slider("zoom", tr("Perbesar", "Zoom"), 300, 100) +
      slider("cropX", tr("Posisi horizontal", "Horizontal position"), 100, 50) +
      slider("cropY", tr("Posisi vertikal", "Vertical position"), 100, 50) +
      '<div class="row"><button id="applyCrop">' +
      tr("Pakai foto", "Apply photo") +
      '</button><button class="outline" id="resetCrop">' +
      tr("Atur ulang", "Reset") +
      "</button></div>",
  );
  const canvas = $("#crop"),
    ctx = canvas.getContext("2d"),
    inputs = [$("#zoom"), $("#cropX"), $("#cropY")];
  function draw() {
    const [z, x, y] = inputs.map((e) => +e.value / 100),
      side = Math.min(img.width, img.height) / z;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 200, 200);
    ctx.drawImage(
      img,
      (img.width - side) * x,
      (img.height - side) * y,
      side,
      side,
      0,
      0,
      200,
      200,
    );
  }
  function reset(values = [100, 50, 50]) {
    inputs.forEach((el, i) => {
      el.value = values[i];
      el.oninput = draw;
    });
    draw();
  }
  reset(prev?.file === file ? prev.values : undefined);
  $("#resetCrop").onclick = () => reset();
  dlg.addEventListener("close", () => img.close(), { once: true });
  $("#applyCrop").onclick = () => {
    for (let q of [0.86, 0.72, 0.58, 0.42, 0.25, 0.15]) {
      let data = canvas.toDataURL("image/jpeg", q).split(",")[1];
      if (data.length <= 12500) {
        if (cv !== target) return;
        photoSources.set(target, {
          file,
          values: inputs.map((el) => el.value),
        });
        dlg.close();
        cv.photo = data;
        persist();
        render();
        return;
      }
    }
    toast(tr("Coba foto lain.", "Try another photo."));
  };
}
function levelOptions(category, old) {
  const opts =
    category === "language"
      ? [
          ["Pemula", "Beginner", "A1"],
          ["Dasar", "Elementary", "A2"],
          ["Menengah", "Intermediate", "B1"],
          ["Menengah atas", "Upper intermediate", "B2"],
          ["Mahir", "Advanced", "C1"],
          ["Fasih", "Proficient", "C2"],
          ["Penutur asli", "Native"],
        ]
      : category === "tech"
        ? [
            ["Dasar", "Basic"],
            ["Menengah", "Intermediate"],
            ["Mahir", "Advanced"],
            ["Ahli", "Expert"],
          ]
        : [
            ["Dasar", "Basic"],
            ["Terampil", "Skilled"],
            ["Mahir", "Advanced"],
            ["Sangat mahir", "Highly skilled"],
          ];
  const values = opts.map(
    ([id, en, code]) => doc(id, en) + (code ? " (" + code + ")" : ""),
  );
  if (old && !values.includes(old)) values.push(old);
  return [["", tr("Pilih tingkat", "Choose level")], ...values];
}
const recordTitle = (s) =>
  [
    null,
    null,
    tr("Pendidikan", "Education"),
    tr("Pekerjaan", "Job"),
    tr("Keahlian", "Skill"),
    tr("Proyek atau organisasi", "Project or organization"),
    tr("Sertifikat atau prestasi", "Certification or award"),
  ][s];
function schema(s) {
  const months = [
      ["from", tr("Bulan mulai", "Start month"), "", "month"],
      ["to", tr("Bulan selesai", "End month"), "", "month"],
    ],
    city = ["city", tr("Kota / lokasi", "City / location"), "Bandung"],
    notes = (a, b, p) => ["note", tr(a, b), p, "area"],
    options = (a, b) => [
      ["", tr("Pilih", "Select")],
      ...a.map((x, i) => [x, b[i]]),
    ];
  switch (s) {
    case 2:
      return [
        [
          "school",
          tr("Nama sekolah / universitas", "School / university"),
          "Universitas Indonesia",
        ],
        city,
        [
          "degree",
          tr("Jenjang pendidikan", "Education level"),
          "",
          [
            "",
            "SD",
            "SMP",
            "SMA",
            "SMK",
            "MA",
            "D1",
            "D2",
            "D3",
            "D4",
            "S1",
            "S2",
            "S3",
            "Profesi",
            "Sertifikat",
            "Lainnya",
          ],
        ],
        [
          "major",
          tr("Jurusan / program studi", "Major / program"),
          tr("Teknik Informatika", "Computer science"),
        ],
        ...months,
        [
          "grade",
          tr("IPK / nilai (opsional)", "GPA / grade (optional)"),
          "3.75 / 4.00",
        ],
        notes(
          "Mata kuliah, tugas akhir atau prestasi",
          "Coursework, thesis or honors",
          tr("Satu poin per baris", "One item per line"),
        ),
      ];
    case 3:
      return [
        [
          "company",
          tr("Nama perusahaan / instansi", "Company / organization"),
          "PT Karya Digital",
        ],
        city,
        ["position", tr("Jabatan", "Job title"), "Data Analyst"],
        [
          "contract",
          tr("Jenis pekerjaan", "Employment type"),
          "",
          options(
            [
              "Penuh waktu",
              "Paruh waktu",
              "Kontrak",
              "Magang",
              "Lepas",
              "Wirausaha",
            ],
            [
              "Full-time",
              "Part-time",
              "Contract",
              "Internship",
              "Freelance",
              "Self-employed",
            ],
          ),
        ],
        [
          "mode",
          tr("Sistem kerja", "Work arrangement"),
          "",
          options(
            ["Di kantor", "Hibrida", "Jarak jauh"],
            ["On-site", "Hybrid", "Remote"],
          ),
        ],
        ["team", tr("Divisi / departemen", "Team / department"), "Marketing"],
        ...months,
        notes(
          "Tanggung jawab",
          "Responsibilities",
          doc(
            "Menyusun laporan penjualan mingguan",
            "Prepared weekly sales reports",
          ),
        ),
        notes(
          "Pencapaian terukur",
          "Measurable achievements",
          doc(
            "Mempercepat pelaporan sebesar 30%",
            "Reduced reporting time by 30%",
          ),
        ).map((v, i) => (i ? v : "result")),
      ];
    case 4:
      return [
        [
          "category",
          tr("Kelompok", "Category"),
          "",
          [
            ["", "—"],
            ["soft", tr("Profesional", "Professional")],
            ["tech", tr("Teknis", "Technical")],
            ["language", tr("Bahasa", "Language")],
          ],
        ],
        [
          "skill",
          tr("Nama keahlian atau bahasa", "Skill or language"),
          "Excel",
        ],
        [
          "level",
          tr("Tingkat penguasaan", "Proficiency"),
          tr("Mahir", "Advanced"),
        ],
      ];
    case 5:
      return [
        [
          "project",
          tr("Nama proyek / organisasi", "Project / organization"),
          "Komunitas Data",
        ],
        ["position", tr("Peran", "Role"), "Mentor"],
        city,
        ["url", tr("Tautan", "URL"), "https://…"],
        ...months,
        notes(
          "Kontribusi dan hasil",
          "Contribution and impact",
          tr("Satu poin per baris", "One item per line"),
        ),
      ];
    case 6:
      return [
        [
          "cert",
          tr("Nama sertifikasi / prestasi", "Certificate / award"),
          "Google Analytics",
        ],
        ["issuer", tr("Penerbit", "Issuer"), "Google"],
        ["from", tr("Bulan terbit", "Issued"), "", "month"],
        [
          "to",
          tr("Berlaku hingga (opsional)", "Expiry (optional)"),
          "",
          "month",
        ],
        ["number", tr("ID kredensial", "Credential ID"), "ABC-123"],
        ["url", tr("Tautan verifikasi", "Verification URL"), "https://…"],
      ];
  }
}
function group(s, key = L()) {
  return cv.historyCV?.[key]?.[s];
}
function ensure(s) {
  cv.historyCV ??= {};
  cv.historyCV[L()] ??= {};
  return (cv.historyCV[L()][s] ??= { rows: [{}], extra: cv[L()][s - 1] || "" });
}
function month(v, key) {
  if (!v) return "";
  return new Date(v + "-01").toLocaleDateString(
    key === "en" ? "en-US" : "id-ID",
    { month: "short", year: "numeric", timeZone: "UTC" },
  );
}
function formatRecord(r, s, key) {
  let eng = key === "en",
    join = (a, sep = " · ") =>
      a
        .map((v) => String(v || "").trim())
        .filter(Boolean)
        .join(sep),
    title = join(
      [
        null,
        null,
        [eng ? degrees[r.degree] || r.degree : r.degree, r.major],
        [r.position, r.team],
        [r.skill, r.level],
        [r.project, r.position],
        [r.cert],
      ][s],
    ),
    dates = join(
      [
        month(r.from, key),
        r.current ? (eng ? "Present" : "Sekarang") : month(r.to, key),
      ],
      " – ",
    ),
    mode = eng
      ? {
          "Di kantor": "On-site",
          Hibrida: "Hybrid",
          "Jarak jauh": "Remote",
          "Penuh waktu": "Full-time",
          "Paruh waktu": "Part-time",
          Kontrak: "Contract",
          Magang: "Internship",
          Lepas: "Freelance",
          Wirausaha: "Self-employed",
        }
      : {},
    sub = join([
      join(
        [r.school || r.company || r.issuer, eng ? place(r.city) : r.city],
        ", ",
      ),
      mode[r.contract] || r.contract,
      mode[r.mode] || r.mode,
      r.number,
      r.grade
        ? eng
          ? (/^(SD|SMP|SMA|MA|SMK)$/.test(r.degree)
              ? "Final grade: "
              : "GPA ") + englishNumber(r.grade)
          : "Nilai " + r.grade
        : "",
    ]),
    bullets = join([r.note, r.result], "\n")
      .split("\n")
      .filter((x) => x.trim())
      .map((x) => "• " + x.trim().replace(/^[-•]\s*/, ""))
      .join("\n");
  if (!title) {
    title = sub;
    sub = "";
  }
  return join([join([title, dates], "  |  "), sub, r.url, bullets], "\n");
}
function syncSection(s, key = L()) {
  const g = group(s, key);
  if (s === 4) {
    const groups = { soft: [], tech: [], language: [] };
    for (const r of g.rows) {
      let a = formatRecord(r, s, key);
      if (a) groups[r.category || "soft"].push(a);
    }
    if (g.extra.trim()) groups.soft.push(g.extra.trim());
    cv["groups" + key] = groups;
  }
  cv[key][s - 1] = [
    ...g.rows.map((r) => formatRecord(r, s, key)),
    g.extra.trim(),
  ]
    .filter(Boolean)
    .join(s === 4 ? ", " : "\n\n");
}
function recordError(s, key = L()) {
  for (let [i, r] of (group(s, key)?.rows || []).entries()) {
    if (!Object.values(r).some((x) => String(x || "").trim())) continue;
    let prefix = recordTitle(s) + " " + (i + 1) + " · ";
    if (r.from && r.to && r.to < r.from)
      return (
        prefix +
        tr(
          "Tanggal akhir mendahului tanggal mulai.",
          "End date precedes start date.",
        )
      );
    let needed = [
      null,
      null,
      ["school", "city", "degree"],
      ["company", "city", "position"],
      ["skill"],
      ["project"],
      ["cert"],
    ][s];
    let missing = schema(s)
      .filter(([k]) => needed.includes(k) && !r[k]?.trim())
      .map((a) => a[1]);
    if (missing.length)
      return prefix + tr("Lengkapi ", "Complete ") + missing.join(", ");
  }
  return "";
}
function records(s) {
  const g = ensure(s),
    repeat = [2, 3, 5].includes(s);
  return (
    "<p>" +
    tr(
      "Lewati jika tidak ada riwayat. Lengkapi kolom bertanda * untuk setiap entri.",
      "Skip if not applicable. Complete the fields marked * for each entry.",
    ) +
    " · " +
    lang.toUpperCase() +
    "</p>" +
    g.rows
      .map(
        (r, i) =>
          '<fieldset class="history"><legend>' +
          recordTitle(s) +
          " " +
          (i + 1) +
          '</legend><div class="fields">' +
          schema(s)
            .map(([k, t, h, type]) => {
              if (k === "to" && r.current) return "";
              const label =
                k === "note" || k === "result" ? "<div class=wide>" : "<div>";
              return (
                label +
                field(
                  "record." + i + "." + k,
                  t +
                    ([
                      "school",
                      "company",
                      "degree",
                      "skill",
                      "project",
                      "cert",
                    ].includes(k) ||
                    (k === "city" && s <= 3) ||
                    (k === "position" && s === 3)
                      ? " *"
                      : ""),
                  r[k],
                  k === "level"
                    ? levelOptions(r.category, r.level)
                    : k === "degree" && L() === "en"
                      ? type.map((v) => [v, degrees[v] || v])
                      : type,
                  h,
                ) +
                "</div>" +
                (repeat && k === "from"
                  ? `<label class="activeNow"><input data-k="record.${i}.current" type="checkbox" ${r.current ? "checked" : ""}>${s === 2 ? tr("Masih menempuh pendidikan", "Currently studying") : s === 3 ? tr("Masih bekerja di sini", "I currently work here") : tr("Masih aktif", "Ongoing")}</label>`
                  : "")
              );
            })
            .join("") +
          "</div>" +
          row(
            i ? b("earlier:" + i, tr("↑ Naik", "↑ Up"), "ghost") : "",
            i < g.rows.length - 1
              ? b("later:" + i, tr("↓ Turun", "↓ Down"), "ghost")
              : "",
            b("removeRow:" + i, tr("Hapus", "Delete"), "ghost"),
          ) +
          "</fieldset>",
      )
      .join("") +
    b("moreRow", "+ " + tr("Tambah ", "Add ") + recordTitle(s), "outline") +
    (g.extra
      ? field(
          "legacy",
          tr("Teks lama / hasil terjemahan", "Previous text / translation"),
          g.extra,
          "area",
        )
      : "") +
    '<p class="err" id="recordError"></p>'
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
  [
    "role" + L(),
    tr("Jabatan yang dituju", "Target job title") + " · " + lang.toUpperCase(),
    "Data Analyst",
  ],
  ["email", "Email", "andi@example.com"],
  ["hp", tr("Nomor telepon", "Phone"), "08123456789"],
  ["city", tr("Kota domisili", "City"), "Jakarta"],
  ["link", "LinkedIn", "linkedin.com/in/andi"],
  ["web", tr("Portofolio", "Portfolio"), "andi.example.com"],
];
const dl = () =>
  row(
    tag(tr("Bahasa dokumen", "Document language")),
    b("lang:id", "Indonesia", lang === "id" ? "" : "outline"),
    b("lang:en", "English", lang === "en" ? "" : "outline"),
  );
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
const sequence = [0, 2, 3, 4, 5, 6, 1, 7];
let summaryBackup,
  translationBusy = false,
  summaryBusy = false,
  localNotice = "",
  translationId = 0;
const inputLanguage = () => ["preview", "build"].includes(route);
let message = "",
  progressText = "";
function aiFailure(err) {
  const reason = String(err?.message || "");
  if (/Penyedia AI berubah/i.test(reason))
    return doc(
      "Pengaturan AI telah diperbarui. Klik lagi untuk melanjutkan.",
      "AI settings changed. Please try again.",
    );
  if (/batas AI tercapai/i.test(reason))
    return doc(
      "Batas permintaan CV Pro tercapai. Tunggu sekitar 10 menit sebelum mencoba lagi.",
      "CV Pro request limit reached. Wait about 10 minutes before retrying.",
    );
  if (/429|kuota/i.test(reason))
    return doc(
      "Penyedia AI membatasi permintaan. Periksa batas kecepatan atau kuota.",
      "AI request limit reached. Try again later.",
    );
  if (/isi atau angka|format jawaban/i.test(reason))
    return doc(
      "Hasil AI tidak lolos pemeriksaan isi atau angka. Draf tetap tersimpan. Silakan coba lagi.",
      "AI output failed the content or number check. Your draft is saved. Please retry.",
    );
  if (/waktu tunggu|timeout/i.test(reason))
    return doc(
      "Respons AI terlalu lama. Silakan coba lagi.",
      "AI took too long. Please try again.",
    );
  if (
    /ditolak|akses|aktif|belum|tidak tersedia|layanan|Apps Script|API|penyedia|provider|GAS_URL|admin|server/i.test(
      reason,
    )
  )
    return doc(
      "Layanan AI belum tersedia. Coba lagi nanti atau hubungi pengelola.",
      "AI is unavailable. Try again later or contact support.",
    );
  return (
    reason ||
    doc("AI tidak merespons. Coba lagi.", "No response from AI. Please retry.")
  );
}
let translationStarted = 0;
function elapsedAI() {
  return Math.floor((Date.now() - translationStarted) / 1000) + " s";
}
function languageStatus() {
  if (translationBusy)
    return (
      '<p class="translation" role="status">' +
      '<span class="aiSpin" aria-hidden="true"></span>' +
      esc(progressText) +
      ' <small aria-hidden="true" id="aiElapsed">' +
      elapsedAI() +
      "</small></p>"
    );
  if (pending(cv, L())) {
    const hint = doc(
      "Pratinjau draf masih memuat teks yang belum diterjemahkan.",
      "Draft preview includes text that has not been translated yet.",
    );
    return (
      '<div class="translation" role="status">' +
      esc([message, hint].filter(Boolean).join(" ")) +
      (address()
        ? row(
            b(
              "retryTranslation",
              doc("Coba terjemahkan lagi", "Retry translation"),
              "outline",
            ),
          )
        : "") +
      "</div>"
    );
  }
  if (!address() || !cv.aiTranslated?.[L()]) return "";
  return row(
    tag(doc("Diterjemahkan dengan AI", "AI translation")),
    b(
      "redoTranslation",
      doc("Terjemahkan ulang dengan AI", "Retranslate with AI"),
      "ghost",
    ),
  );
}
function regeneratePreview() {
  if ($("#preview")) $("#preview").innerHTML = paper();
  if ($("#languageStatus")) $("#languageStatus").innerHTML = languageStatus();
}
function changeLang(target) {
  lang = target;
  set("lang", target);
  request = "";
  localNotice = "";
}
async function switchLanguage(target, retry = false, force = false) {
  if (target === lang && (translationBusy || (!retry && !pending(cv, L()))))
    return;
  changeLang(target);
  const run = ++translationId,
    initial = cv,
    dest = L(),
    tasks = mirror(cv, dest, syncSection, force);
  const live = () => cv === initial && lang === target && run === translationId;
  message = "";
  progressText = doc("Menyiapkan terjemahan…", "Preparing translation…");
  translationStarted = Date.now();
  translationBusy = !!tasks.length && !!address();
  persist();
  render();
  if (!translationBusy) return;
  const ticker = setInterval(() => {
    const t = $("#aiElapsed");
    if (t && live()) t.textContent = elapsedAI();
  }, 1000);
  try {
    const provider = await consentFor("fields", live);
    if (!live()) return;
    if (!provider)
      throw Error(
        doc(
          "Penerjemahan dibatalkan. Draf tetap tersimpan.",
          "Translation cancelled. Your draft is saved.",
        ),
      );
    const out = await translate(
      tasks,
      target,
      provider,
      live,
      (i, n, again) => {
        progressText =
          doc(
            again ? "Memeriksa ulang dengan AI" : "Menerjemahkan dengan AI",
            again ? "Checking again with AI" : "Translating with AI",
          ) +
          " · " +
          i +
          "/" +
          n +
          " · " +
          doc("Anda tetap bisa menyunting.", "You can keep editing.");
        if ($("#languageStatus"))
          $("#languageStatus").innerHTML = languageStatus();
      },
    );
    if (!live() || !out) return;
    tasks.forEach((x, i) => {
      const row = out.rows[i];
      if (row) x.apply(row.value, row.pending);
    });
    if (out.rows.some(Boolean)) (cv.aiTranslated ??= {})[dest] = out.source;
    if (out.missing) {
      const reason = out.failure
        ? aiFailure(Error(out.failure))
        : doc(
            "Periksa angka, mata uang, atau bahasa hasil AI.",
            "Check numbers, currency or untranslated text.",
          );
      const names = {
        role: doc("Jabatan", "Title"),
        summary: doc("Ringkasan", "Summary"),
        2: doc("Pendidikan", "Education"),
        3: doc("Pengalaman", "Experience"),
        4: doc("Keahlian", "Skills"),
        5: doc("Proyek", "Projects"),
        6: doc("Sertifikasi", "Certifications"),
      };
      message =
        out.sections
          .map((k) => names[k] || doc("Referensi", "References"))
          .join(", ") +
        " · " +
        reason +
        " " +
        doc(
          out.missing +
            " baris belum selesai. Coba lagi hanya untuk baris tersisa.",
          out.missing +
            (out.missing === 1 ? " line pending." : " lines pending.") +
            " Retry only the remaining lines.",
        );
    }
    for (let j = 2; j <= 6; j++) if (group(j)) syncSection(j);
    persist();
  } catch (e) {
    if (live()) {
      message = aiFailure(e);
      if (!inputLanguage()) toast(message);
    }
  } finally {
    clearInterval(ticker);
    if (run === translationId) translationBusy = false;
    if (live()) {
      if (
        document.activeElement.matches("input,textarea,select") &&
        route === "build"
      ) {
        for (const el of document.querySelectorAll("[data-k]")) {
          let [kind, k, f] = el.dataset.k.split(".");
          if (el.type === "checkbox") continue;
          if (kind === "record") {
            const val = group(step)?.rows[k]?.[f] ?? "";
            if (
              f === "level" &&
              val &&
              !Array.from(el.options).some((o) => o.value === val)
            )
              el.add(new Option(val, val));
            el.value = val;
          }
          if (kind === "legacy") el.value = group(step)?.extra || "";
          if (kind === "section") el.value = cv[dest][k] || "";
          if (kind === "cv" && k === "role" + dest) el.value = cv[k] || "";
        }
        regeneratePreview();
      } else if ((inputLanguage() || route === "pricing") && !dlg.open)
        render();
    }
  }
}
const grants = new Set();
async function consentFor(kind, live) {
  const info = await providers();
  if (!live()) return;
  const scope = JSON.stringify([
    cv.id,
    info.url,
    info.aiVersion,
    info.ai,
    kind,
  ]);
  if (grants.has(scope)) return info;
  const prompt =
    kind === "fields"
      ? doc(
          "Terjemahkan teks CV otomatis setiap kali berganti bahasa untuk draf ini selama tab terbuka?",
          "Automatically translate CV text when switching languages for this draft while this tab is open?",
        )
      : kind === "targetSummary"
        ? doc(
            "Izinkan AI membaca riwayat CV dan deskripsi lowongan untuk menyusun dan menulis ulang ringkasan draf ini selama tab terbuka?",
            "Allow AI to use your career details and job description to write summaries for this draft while this tab is open?",
          )
        : doc(
            "Izinkan pengiriman isi riwayat untuk membuat dan menulis ulang ringkasan draf ini selama tab terbuka?",
            "Allow this draft’s career details to be sent for summaries and rewrites while this tab is open?",
          );
  if (
    !confirm(
      prompt +
        "\n\n" +
        doc(
          "Penyedia dan cadangan berikut dapat menerima teks. Nama profil, foto, dan kolom kontak tidak dikirim. Hapus data sensitif dari uraian.",
          "These providers and backups may receive text. Profile name, photo and contact fields are excluded. Remove sensitive details from descriptions.",
        ) +
        "\n" +
        info.ai.map((x) => x.nama + " (" + x.host + ")").join("\n"),
    )
  )
    return;
  grants.add(scope);
  return info;
}
// Keep vacancy notes separate from the CV, translations, orders and PDFs.
function vacancyText() {
  return get(state() + ".targets", {})[cv.id] || "";
}
function saveVacancy(text, id = cv.id) {
  const key = state() + ".targets",
    notes = get(key, {});
  if (text) notes[id] = text;
  else delete notes[id];
  set(key, notes);
}
function summaryLabel(value, target) {
  if (!address() && !target)
    return doc("Buat draf tanpa AI", "Draft without AI");
  if (summaryBusy) return doc("Menyusun…", "Writing…");
  if (target)
    return value
      ? doc("✦ Sesuaikan ulang dengan AI", "✦ Tailor again with AI")
      : doc("✦ Buat ringkasan dengan AI", "✦ Tailor summary with AI");
  return value
    ? doc("✦ Buat ulang", "✦ Regenerate")
    : doc("✦ Buat ringkasan AI", "✦ Generate AI summary");
}
function summaryHint(text) {
  if (!address())
    return doc(
      "AI tidak aktif di versi ini. Anda tetap bisa menyunting ringkasan.",
      "AI is unavailable in this version. You can still edit your summary.",
    );
  return text.trim()
    ? doc(
        "AI akan memilih pengalaman dan keahlian yang relevan dari CV.",
        "AI will highlight relevant experience and skills from your CV.",
      )
    : doc(
        "Kosongkan untuk membuat ringkasan umum dari CV.",
        "Leave blank to create a general CV summary.",
      );
}
function summaryEditor() {
  const k = L(),
    value = cv[k][0],
    pos = cv["angle" + k] ?? 0,
    text = vacancyText();
  const example = doc(
    "Contoh kualifikasi: mahir Excel dan Accurate.\nTanggung jawab: menyusun laporan stok dan melakukan rekonsiliasi persediaan.",
    "Qualifications: proficient in Excel and Accurate.\nResponsibilities: prepare stock reports and reconcile inventory.",
  );
  return (
    '<div class="summaryTool">' +
    '<label for="targetJob">' +
    doc("Deskripsi lowongan yang dituju", "Target job description") +
    "</label>" +
    '<p class="jobHint">' +
    doc(
      "Tempel kualifikasi, tanggung jawab, atau uraian pekerjaan. Deskripsi tersimpan di browser dan tidak dicetak di CV.",
      "Paste the requirements, responsibilities or job description. This text is saved in this browser and excluded from your CV.",
    ) +
    "</p>" +
    '<textarea id="targetJob" data-k="targetJob" rows="5" placeholder="' +
    esc(example) +
    '">' +
    esc(text) +
    "</textarea>" +
    '<div class="jobTools">' +
    (job.desc || job.req
      ? b(
          "fromJob",
          doc("Ambil dari Surat Lamaran", "Use cover letter vacancy"),
          "ghost",
        )
      : "") +
    '<button class="ghost" data-a="clearJob" ' +
    (text ? "" : "hidden") +
    ">" +
    doc("Kosongkan", "Clear") +
    "</button></div>" +
    field(
      "angle",
      doc("Fokus versi berikutnya", "Next focus"),
      pos,
      angles.map((a, i) => [i, a[+(lang === "en")]]),
    ) +
    row(
      b(
        !address() && !text.trim() ? "draftSummary" : "ai:summary",
        summaryLabel(value, text.trim()),
        "summaryAction",
      ),
      summaryBackup?.cv === cv && summaryBackup.k === k
        ? b("restoreSummary", doc("Urungkan", "Undo"), "outline")
        : "",
    ) +
    '<small role="status" id="summaryStatus">' +
    esc(localNotice || summaryHint(text)) +
    "</small>" +
    field(
      "section.0",
      doc("Ringkasan profesional · ID", "Professional summary · EN"),
      value,
      "area",
      doc(
        "Buat otomatis atau tulis sendiri di sini.",
        "Generate or write your own summary here.",
      ),
    ) +
    "</div>"
  );
}
function refreshSummaryAction(text) {
  const button = $(".summaryAction");
  if (!button) return;
  button.dataset.a = !address() && !text.trim() ? "draftSummary" : "ai:summary";
  button.textContent = summaryLabel(cv[L()][0], text.trim());
}
async function generateSummary(local = false) {
  if (summaryBusy || translationBusy)
    return toast(
      doc(
        "Tunggu proses sebelumnya selesai.",
        "Please wait for the current task.",
      ),
    );
  const c = cv,
    k = L(),
    angle = c["angle" + k] ?? 0,
    prior = c[k][0],
    description = $("#targetJob")?.value ?? vacancyText(),
    targeted = !!description.trim(),
    snapshot = JSON.stringify(c[k]);
  let data,
    applied = false;
  if (description !== vacancyText())
    return toast(
      doc(
        "Simpan deskripsi terlebih dahulu. Periksa ruang penyimpanan.",
        "Check your storage before saving the description.",
      ),
    );
  if (local && (targeted || address())) return;
  // Pending translations do not block a summary. Use original facts where needed.
  const base = other(k);
  const mixed = pending(c, k)
    ? {
        ...c,
        [k]: c[k].map((value, i) =>
          i &&
          Object.entries(c.bridge || {}).some(
            ([path, v]) =>
              path.startsWith(i + 1 + ".") && (v === k + "?" || v === k + "*"),
          )
            ? c[base][i] || value
            : value,
        ),
      }
    : c;
  if (!mixed[k].slice(1).some((s) => s.trim()))
    return toast(
      doc(
        "Isi sedikitnya satu riwayat atau keahlian dahulu.",
        "Enter some experience, education or skills first.",
      ),
    );
  const live = () =>
    cv === c &&
    L() === k &&
    route === "build" &&
    step === 1 &&
    description === vacancyText() &&
    angle === (c["angle" + k] ?? 0) &&
    snapshot === JSON.stringify(c[k]) &&
    prior === c[k][0];
  summaryBusy = true;
  localNotice = "";
  render();
  try {
    data = targeted
      ? targetedFacts(mixed, k, angle, description)
      : facts(mixed, k, angle);
    let result = "",
      label = "";
    if (local) {
      result = outline(c, k, angle);
      label = doc("Draf tanpa AI", "Draft without AI");
    } else {
      const provider = await consentFor(
        targeted ? "targetSummary" : "summary",
        live,
      );
      if (!live()) return;
      if (!provider)
        throw Error(
          doc(
            "Pembuatan ringkasan dibatalkan.",
            "Summary generation cancelled.",
          ),
        );
      const reply = await ask(provider, {
        kind: "summary",
        targeted,
        text: JSON.stringify(data),
        lang,
      });
      if (!live())
        return toast(
          doc("Perubahan Anda dipertahankan.", "Your changes were kept."),
        );
      const answer = typeof reply === "string" ? reply : reply?.text;
      if (!answer?.trim())
        throw Error(
          doc(
            "AI tidak mengirim ringkasan. Coba lagi.",
            "The AI returned no summary. Please retry.",
          ),
        );
      result = targeted ? validateSummary(answer, data, k) : answer.trim();
      if (k === "en" && suspect(result))
        throw Error(
          "The AI response contains untranslated text. Please regenerate.",
        );
      label = targeted
        ? doc("Ringkasan AI sesuai lowongan", "AI summary tailored to this job")
        : doc("Ringkasan AI", "AI summary");
    }
    if (!result || prior.trim() === result) {
      c["angle" + k] = (angle + 1) % angles.length;
      persist();
      return toast(
        doc(
          "Hasil serupa. Coba fokus berikutnya atau tambahkan detail.",
          "Similar result. Try another focus or add details.",
        ),
      );
    }
    summaryBackup = {
      cv: c,
      k,
      value: prior,
      angle,
      bridge: c.bridge?.summary,
    };
    mark(c, k, "summary");
    c[k][0] = result;
    applied = true;
    c["angle" + k] = (angle + 1) % angles.length;
    localNotice =
      label +
      " · " +
      angles[angle][+(lang === "en")] +
      doc(
        ". Periksa kembali fakta dan angka.",
        ". Please verify facts and figures.",
      );
    persist();
  } catch (err) {
    if (live())
      localNotice =
        aiFailure(err) +
        " " +
        doc("Isi ringkasan tidak diganti.", "Your summary is unchanged.");
  } finally {
    summaryBusy = false;
    if (route === "build" && step === 1 && cv === c && L() === k) {
      if (
        !applied &&
        document.activeElement?.matches("#targetJob,[data-k='section.0']") &&
        !live()
      ) {
        refreshSummaryAction(vacancyText());
      } else render();
    }
  }
}

function builder() {
  let steps = [
      tr("Informasi pribadi", "Personal information"),
      ...CVP.labels[+(lang === "en")],
      tr("Tinjau CV", "Review"),
    ],
    f = cv[L()],
    v = f[step - 1] || "";
  steps[6] = tr(
    "Sertifikasi, prestasi & referensi",
    "Certifications, awards & references",
  );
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
        "</div>" +
        portrait()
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
          sequence
            .slice(0, -1)
            .map((i) =>
              b(
                "step:" + i,
                (i && !f[i - 1] ? "○ " : "✓ ") + steps[i],
                "ghost",
              ),
            )
            .join("")
        : step === 1
          ? summaryEditor()
          : records(step);
  if (step === 6)
    edit +=
      "<details " +
      (cv.refName0 || cv.refName1 ? "open" : "") +
      "><summary>" +
      tr(
        "Referensi profesional (opsional)",
        "Professional references (optional)",
      ) +
      "</summary><p>" +
      tr(
        "Cantumkan kontak hanya dengan izin pemiliknya.",
        "Include contacts only with permission.",
      ) +
      "</p>" +
      [0, 1]
        .map(
          (n) =>
            '<fieldset class="history"><legend>' +
            tr("Referensi ", "Reference ") +
            (n + 1) +
            "</legend>" +
            [
              ["refName", tr("Nama", "Name")],
              [
                "refRole" + L(),
                tr("Jabatan dan perusahaan", "Position and company"),
              ],
              ["refContact", tr("Email atau telepon", "Email or phone")],
            ]
              .map(([k, t]) => field("cv." + k + n, t, cv[k + n]))
              .join("") +
            "</fieldset>",
        )
        .join("") +
      "</details>";
  return (
    title(
      steps[step],
      esc(
        cat.CV_Templates.find((t) => t.TemplateID === cv.template)?.Nama || "",
      ),
      tr("Langkah ", "Step ") + (sequence.indexOf(step) + 1) + " / 8",
    ) +
    '<div class="split">' +
    card(
      dl() +
        '<div id="languageStatus">' +
        languageStatus() +
        "</div>" +
        '<progress value="' +
        (sequence.indexOf(step) + 1) +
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
          b("clearDraft", tr("Hapus draf", "Clear draft"), "ghost"),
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
        '<div id="languageStatus">' +
        languageStatus() +
        "</div>" +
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
            "lang:" + (lang === "en" ? "id" : "en"),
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
function mailSubject(l) {
  const pattern =
    (job.subjectRule || "").trim() ||
    (String(job.desc || "") + "\n" + String(job.req || ""))
      .match(
        /(?:^|\n)\s*(?:format\s+)?(?:subjek|subject)(?:\s+(?:email|surel))?\s*[:=]\s*([^\n]+)/i,
      )?.[1]
      ?.trim() ||
    (l === "en"
      ? "Application for [Position] - [Full Name]"
      : "Lamaran [Posisi] - [Nama Lengkap]");
  return pattern
    .replace(/\[(?:posisi|nama posisi|position|role)\]/gi, () =>
      String(job.role || "").trim(),
    )
    .replace(/\[(?:nama|nama lengkap|full name|name)\]/gi, () =>
      cv.nama.trim(),
    );
}
function contactURL(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".")
      ? url.href
      : "";
  } catch {
    return "";
  }
}
function applicationText(body, en, email) {
  const tidy = (v) =>
    String(v || "")
      .replace(/\s+/g, " ")
      .trim();
  const name = tidy(cv.nama),
    company = tidy(job.company),
    who = tidy(job.hr) || (en ? "Hiring Manager" : "Tim Rekrutmen");
  const date = new Date(
    (job.date || new Date().toLocaleDateString("sv-SE")) + "T12:00:00",
  );
  const stamp = [
    tidy(cv.city),
    date.toLocaleDateString(en ? "en-GB" : "id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  ]
    .filter(Boolean)
    .join(", ");
  const links = [
    ["LinkedIn", cv.link],
    [en ? "Portfolio" : "Portofolio", cv.web],
  ]
    .map(([k, v]) => (contactURL(v) ? k + ": " + contactURL(v) : ""))
    .filter(Boolean);
  const phone = cv.hp ? (en ? "Phone/WA: " : "HP/WA: ") + tidy(cv.hp) : "";
  if (email) {
    const hi = en
      ? "Dear " + (job.hr ? who : "Recruitment Team at " + company) + ","
      : "Yth. " + who + (job.hr ? "" : " " + company) + ",";
    return [
      hi,
      body,
      [
        en ? "Best regards," : "Hormat saya,",
        name,
        phone,
        tidy(cv.email),
        ...links,
      ]
        .filter(Boolean)
        .join("\n"),
    ].join("\n\n");
  }
  const header = [
    stamp,
    (en ? "Subject: Application for " : "Perihal: Lamaran Pekerjaan – ") +
      tidy(job.role),
    [(en ? "To: " : "Yth. ") + who, company, tidy(job.location)]
      .filter(Boolean)
      .join("\n"),
    en ? "Dear " + who + "," : "Dengan hormat,",
  ].join("\n\n");
  return [
    header,
    body,
    (en ? "Sincerely," : "Hormat saya,") +
      "\n\n\n\n" +
      [name, [phone, tidy(cv.email)].filter(Boolean).join(" | "), ...links]
        .filter(Boolean)
        .join("\n"),
  ].join("\n\n");
}
function formatApplication(answer, email) {
  const d = JSON.parse(answer),
    clean = (v) =>
      String(v || "")
        .replace(/\s+/g, " ")
        .trim();
  const opening = clean(d.opening),
    closing = clean(d.closing);
  const middle = email
    ? d.value.map(clean).join(" ")
    : [
        clean(d.experience),
        ...d.bullets.map((x) => "• " + clean(x).replace(/^[•*-]\s*/, "")),
        clean(d.fit),
      ].join("\n");
  const sizes = [opening, middle, closing].map(
    (t) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
  );
  const limits = email
    ? [
        [30, 40],
        [50, 70],
        [30, 40],
      ]
    : [
        [40, 60],
        [120, 160],
        [50, 70],
      ];
  const valid = sizes.every((n, i) => n >= limits[i][0] && n <= limits[i][1]);
  return {
    sizes,
    valid,
    body: [opening, middle, closing].join("\n\n"),
    middle,
  };
}
function jobFields() {
  return (
    field("job.company", tr("Perusahaan", "Company"), job.company) +
    field("job.role", tr("Posisi", "Position"), job.role) +
    field(
      "job.source",
      tr("Sumber lowongan", "Vacancy source"),
      job.source,
      "text",
      "LinkedIn / JobStreet",
    ) +
    field(
      "job.location",
      tr("Alamat singkat atau kota perusahaan", "Company address or city"),
      job.location,
    ) +
    field(
      "job.date",
      tr("Tanggal surat", "Letter date"),
      job.date || new Date().toLocaleDateString("sv-SE"),
      "date",
    ) +
    field(
      "job.interest",
      tr("Alasan tertarik pada perusahaan", "Why this company"),
      job.interest,
    ) +
    field(
      "job.attach",
      tr("Lampiran tambahan (opsional)", "Additional attachments (optional)"),
      job.attach,
      "text",
      tr("Portofolio, sertifikat", "Portfolio, certificates"),
    ) +
    field(
      "job.subjectRule",
      tr(
        "Subjek sesuai lowongan (opsional)",
        "Required email subject (optional)",
      ),
      job.subjectRule,
      "text",
      doc(
        "Lamaran [Posisi] - [Nama Lengkap]",
        "Application for [Position] - [Full Name]",
      ),
    ) +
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
function closeLetter(text) {
  let body = text
    .trim()
    .replace(
      /(?:^|\n)\s*(?:hormat (?:saya|kami)|salam hormat|salam hangat|salam)[,.! ]*(?:\n[\s\S]*)?$/i,
      "",
    )
    .trim();
  if (!/terima\s*kasih/i.test(body.slice(-260)))
    body += "\n\nAtas perhatian Bapak/Ibu, saya ucapkan terima kasih.";
  return (
    body + "\n\nHormat saya,\n\n\n\n" + (cv.nama?.trim() || "[Nama Lengkap]")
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
  v.subject = mailSubject(l);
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
  if (!eng) v.letter = closeLetter(v.letter);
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
        "<details><summary>" +
        tr("Kota dan kontak dari CV", "City and contact information") +
        "</summary>" +
        [
          ["city", tr("Kota", "City")],
          ["hp", "WhatsApp"],
          ["email", "Email"],
          ["link", "LinkedIn"],
          ["web", tr("Portofolio", "Portfolio")],
        ]
          .map(([k, t]) => field("cv." + k, t, cv[k]))
          .join("") +
        "</details>" +
        jobFields() +
        (address()
          ? row(
              b("generateApp:letter", doc("✦ Buat surat AI", "✦ AI letter")),
              b(
                "generateApp:email",
                doc("✦ Buat email AI", "✦ AI email"),
                "outline",
              ),
            )
          : "") +
        b(
          "compose",
          tr("Draf singkat tanpa AI", "Short draft without AI"),
          "ghost",
        ),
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
        (tab === "letter"
          ? "<small>" +
            doc(
              "Pembuka 40–60 · Pengalaman 120–160 · Penutup 50–70 kata",
              "Opening 40–60 · Experience 120–160 · Closing 50–70 words",
            ) +
            "</small>"
          : tab === "email"
            ? "<small>" +
              doc(
                "Tujuan 30–40 · Nilai jual 50–70 · Penutup 30–40 kata",
                "Purpose 30–40 · Strengths 50–70 · Closing 30–40 words",
              ) +
              "</small>"
            : "") +
        field(
          "output." + tab,
          tr("Hasil dapat diedit", "Editable result"),
          tab === "subject"
            ? job[lang].subject || mailSubject(lang)
            : job[lang][tab],
          "area",
        ) +
        row(
          b("copy", tr("Salin", "Copy"), "", "copy"),
          address() && tab !== "subject"
            ? b(
                "ai:" + tab,
                tab === "email"
                  ? doc("✦ AI · 110–150 kata", "✦ AI · 110–150 words")
                  : doc("✦ AI · 210–290 kata", "✦ AI · 210–290 words"),
                "outline",
              )
            : "",
        ) +
        row(
          tab === "email"
            ? "<small>" +
                doc(
                  "Pastikan CV dan surat PDF terlampir. Usahakan total di bawah 2 MB.",
                  "Attach both PDFs. Aim for less than 2 MB total.",
                ) +
                "</small>" +
                [cv.link, cv.web]
                  .map(contactURL)
                  .filter(Boolean)
                  .map(
                    (url) =>
                      '<a target="_blank" rel="noopener noreferrer" style="overflow-wrap:anywhere" href="' +
                      esc(url) +
                      '">' +
                      esc(url) +
                      "</a>",
                  )
                  .join("")
            : "",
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
  if (!url) throw Error("Layanan AI belum tersedia.");
  const dest = lang,
    en = dest === "en",
    email = kind === "email",
    key = L();
  const clean = (x) =>
    String(x || "")
      .replace(/\s+/g, " ")
      .trim();
  const company = clean(job.company),
    role = clean(job.role),
    name = clean(cv.nama);
  if (!name || !company || !role || !(clean(job.desc) || clean(job.req)))
    throw Error(
      doc(
        "Lengkapi nama, perusahaan, posisi, dan tugas atau kualifikasi.",
        "Enter your name, company, position and duties or requirements.",
      ),
    );
  const profile = cv[key].map((x, i) => clean(x) || clean(cv[other(key)]?.[i]));
  if (!profile.some(Boolean))
    throw Error(
      doc(
        "Isi profil atau pengalaman CV terlebih dahulu.",
        "Add your CV profile or experience first.",
      ),
    );
  const data = {
    faktaCV: Object.fromEntries(
      [
        "ringkasan",
        "pendidikan",
        "pengalaman",
        "keahlian",
        "proyek",
        "sertifikasi",
      ].map((k, i) => [k, profile[i]]),
    ),
    company,
    role,
    source: clean(job.source),
    interest: clean(job.interest),
    attachments: clean(job.attach),
    description: clean(job.desc),
    criteria: clean(job.req),
    tone: job.tone,
  };
  const text = JSON.stringify(data);
  if (text.length > 9000)
    throw Error(
      doc(
        "Ringkas uraian lowongan atau CV agar muat dalam 9.000 karakter.",
        "Shorten the CV or job details to fit 9,000 characters.",
      ),
    );
  if (
    !clean(job.source) ||
    (!email && !clean(cv.city)) ||
    !(clean(cv.hp) || clean(cv.email))
  )
    throw Error(
      doc(
        "Isi sumber lowongan, kontak, dan kota pengirim untuk surat.",
        "Add the vacancy source, contact and your city for the letter.",
      ),
    );
  const sourceCV = cv,
    sourceJob = job,
    initialLang = lang,
    sourceTab = tab,
    sourceRoute = route,
    original = JSON.stringify([cv, job]);
  const info = await read("catalog");
  if (!info?.ai?.length)
    throw Error("Belum ada penyedia AI aktif. Editor manual tetap tersedia.");
  if (
    cv !== sourceCV ||
    job !== sourceJob ||
    lang !== dest ||
    route !== sourceRoute ||
    tab !== sourceTab ||
    JSON.stringify([cv, job]) !== original
  )
    return;
  if (
    !confirm(
      "Kirim profil dan lowongan ke AI? Jika panjang belum sesuai, aplikasi akan mencoba satu kali lagi. Saat gagal, teks dapat diteruskan ke layanan berikutnya. Hapus informasi sensitif dahulu.\n\n" +
        info.ai.map((x) => x.nama + " (" + x.host + ")").join("\n"),
    )
  )
    return;
  let result;
  for (let pass = 0; pass < 2; pass++) {
    const answer = await api("ai", {
      kind,
      format: "application19",
      adjust: result?.sizes,
      text,
      lang: dest,
      consent: true,
      version: info.aiVersion,
    });
    if (
      cv !== sourceCV ||
      job !== sourceJob ||
      lang !== dest ||
      route !== sourceRoute ||
      tab !== sourceTab ||
      JSON.stringify([cv, job]) !== original
    )
      return toast("Draf telah berubah. Hasil tidak diterapkan.");
    try {
      result = formatApplication(answer, email);
    } catch {
      throw Error(
        doc(
          "Format AI belum sesuai. Periksa versi Layanan.gs.",
          "Unexpected AI format. Check Layanan.gs.",
        ),
      );
    }
    const includes = (v) =>
      result.body.toLowerCase().includes(clean(v).toLowerCase());
    result.context = includes(role) && includes(job.source);
    if (result.valid && result.context) break;
  }
  if (!result.valid)
    throw Error(
      doc(
        "Jumlah kata belum sesuai. Draf lama disimpan. ",
        "Word count outside the requested range. Draft preserved. ",
      ) + result.sizes.join(" / "),
    );
  if (!result.context)
    throw Error(
      doc(
        "Jabatan atau sumber lowongan tidak tercantum dalam hasil AI. Draf lama disimpan.",
        "The role or vacancy source was missing. Draft preserved.",
      ),
    );
  let out = applicationText(result.body, en, email);
  if (
    sourceCV !== cv ||
    sourceJob !== job ||
    lang !== initialLang ||
    tab !== sourceTab ||
    route !== sourceRoute ||
    original !== JSON.stringify([cv, job])
  )
    return toast("Isian berubah. Saran AI tidak diterapkan.");
  const core = result.middle;
  const figures = (t) =>
    t.match(/\d+(?:[.,]\d+)*%?/g)?.map((v) => v.replace(/,/g, ".")) || [];
  const evidence = new Set(figures(profile.join(" ")));
  if (figures(core).some((n) => !evidence.has(n)))
    throw Error(
      doc(
        "AI menambahkan angka di luar CV. Draf lama tetap tersimpan.",
        "AI added a number missing from your CV. Your draft is unchanged.",
      ),
    );
  if (
    !confirm(
      "Tinjau saran AI sebelum mengganti isian.\n\n" +
        out +
        "\n\nTerapkan hasil?",
    )
  )
    return;
  if (
    !job[dest].subject ||
    job.subjectRule ||
    /(?:subjek|subject)\s*(?:email)?\s*:/i.test(job.desc + " " + job.req)
  )
    job[dest].subject = mailSubject(dest);
  job[dest][kind] = out;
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
        '<div id="languageStatus">' +
        languageStatus() +
        "</div>" +
        row(
          link("build", tr("Edit CV", "Edit CV"), "outline"),
          cta("review", tr("Tinjau pesanan", "Review order")),
        ),
    )
  );
}
async function review() {
  if (translationBusy) return toast("Tunggu terjemahan selesai.");
  if (lang === "en" || selected()?.JumlahBahasa === 2) {
    const tasks = mirror(cv, "en", syncSection);
    if (tasks.length) {
      if (lang !== "en") {
        go("preview");
        await switchLanguage("en", true);
        return;
      }
      await switchLanguage("en", true);
      if (pending(cv, "en")) {
        go("preview");
        return toast("Review untranslated fields before download.");
      }
    }
  }
  if (selected()?.JumlahBahasa === 2 && lang === "en") {
    mirror(cv, "idn", syncSection);
    if (
      pending(cv, "idn") &&
      !confirm(
        "Tinjau terjemahan bahasa Indonesia sebelum membayar. Lanjutkan ke pratinjau?",
      )
    )
      return;
  }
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
    for (let j = 2; j <= 6; j++) {
      let msg = recordError(j, l === "id" ? "idn" : "en");
      if (msg) {
        changeLang(l);
        step = j;
        go("build");
        return toast(msg);
      }
    }
    CVP.layout(cv, l);
    if (!CVP.lines(cv, l).length) {
      changeLang(l);
      step = 1;
      go("build");
      return toast("Lengkapi bagian CV " + l.toUpperCase());
    }
    if (p.TermasukSurat && !job[l].letter) {
      changeLang(l);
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
            : empty(
                tr(
                  "Login belum tersedia di situs ini.",
                  "Sign-in is unavailable on this site.",
                ),
              ),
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
      tr("Pilih template CV", "Select a CV template"),
      "ID / EN · " + tr("Mulai", "From") + " Rp10.000",
    ) +
    "<p>" +
    tr(
      "Untuk portal ATS, pilih tata letak satu kolom seperti ATS Klasik atau ATS Minimalis. Foto bersifat opsional.",
      "For ATS portals, choose a single column like ATS Klasik or ATS Minimalis. Photos are optional.",
    ) +
    "</p>" +
    gallery(),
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
const templateNames = new Map(
  CVP.seed().CV_Templates.map((t) => [t.TemplateID, t.Nama]),
);
function render() {
  for (const t of cat.CV_Templates || [])
    if (templateNames.has(t.TemplateID))
      t.Nama = templateNames.get(t.TemplateID);
  if (route === "build")
    try {
      set(state() + ".step", step);
    } catch {}
  document.documentElement.lang = inputLanguage() ? lang : en ? "en" : "id";
  root.innerHTML =
    (route === "admin" ? "" : header()) +
    '<main class="' +
    (route === "admin" ? "" : "wrap") +
    '">' +
    ((route === "home" && hasDraft()) || (route === "build" && reopened)
      ? resumeCard()
      : "") +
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
  if (route === "connect")
    return go(me?.user?.role === "Admin" ? "admin" : "build");
  if (route === "summary") {
    route = "build";
    step = 1;
    history.replaceState(null, "", "#build");
  }
  if (!Object.hasOwn(pages, route)) route = "home";
  window.scrollTo(0, 0);
  if (inputLanguage()) {
    const work = mirror(cv, L(), syncSection);
    if (
      lang === "en" &&
      work.length &&
      !translationBusy &&
      address() &&
      !message
    ) {
      switchLanguage("en", true).catch(error);
      if (route === "preview") track("preview");
      return;
    }
  }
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
  let prev = { cv, job, description: vacancyText() };
  me = await api("login", { credential });
  remember();
  restore();
  if (me.user.role === "Admin")
    setTimeout(() => read("admin").catch(() => {}), 1800);
  if (next || (prev.cv.nama && confirm("Gunakan draf lokal di akun ini?"))) {
    cv = prev.cv;
    job = prev.job;
    if (prev.description) saveVacancy(prev.description);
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
    if (
      !inputLanguage() &&
      !["pricing", "templates", "home", "mine"].includes(route)
    ) {
      changeLang(v);
      mirror(cv, L(), syncSection);
      persist();
      render();
      return;
    }
    return switchLanguage(v);
  }
  if (route === "pdf" && k.startsWith("pdf")) return pdf.action(k, i);
  if (route === "admin") return adminUI.action(k, v);
  switch (k) {
    case "look":
      modal(paper(lang, sample(v)) + b("pick:" + v, tr("Pilih", "Select")));
      break;
    case "pick":
      reopened = false;
      cv.template = v;
      step = 0;
      persist();
      track("draft");
      go("build");
      break;
    case "draftSummary":
      return generateSummary(true);
    case "redoTranslation":
      return switchLanguage(lang, true, true);
    case "retryTranslation":
      return switchLanguage(lang, true);
    case "fromJob":
    case "clearJob": {
      const box = $("#targetJob");
      if (!box) return;
      if (
        k === "fromJob" &&
        box.value.trim() &&
        !confirm(
          doc(
            "Ganti deskripsi dengan lowongan dari Surat Lamaran?",
            "Replace this description with your cover letter vacancy?",
          ),
        )
      )
        return;
      box.value =
        k === "clearJob"
          ? ""
          : [job.role, job.req, job.desc].filter(Boolean).join("\n");
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.focus();
      return;
    }
    case "restoreSummary": {
      if (summaryBackup?.cv === cv && summaryBackup.k === L()) {
        cv[L()][0] = summaryBackup.value;
        cv["angle" + L()] = summaryBackup.angle;
        if (summaryBackup.bridge)
          (cv.bridge ??= {}).summary = summaryBackup.bridge;
        else if (cv.bridge) delete cv.bridge.summary;
        summaryBackup = null;
        localNotice = "";
        persist();
        render();
      }
      break;
    }
    case "step":
      step = i;
      render();
      break;
    case "prev":
      if (!step) return go("templates");
      step = sequence[sequence.indexOf(step) - 1];
      render();
      break;
    case "next":
      if (!step) cvValid();
      if (step >= 2 && step <= 6 && recordError(step))
        throw Error(recordError(step));
      step = sequence[sequence.indexOf(step) + 1];
      render();
      window.scrollTo(0, 0);
      break;

    case "continueCV":
      reopened = false;
      step = get(state() + ".step", 0);
      go("build");
      break;
    case "clearDraft":
      if (
        !confirm(
          tr(
            "Hapus draf aktif di perangkat ini, termasuk kedua bahasa, foto, lowongan, dan surat? CV lain serta salinan di akun tetap tersimpan. Tindakan ini tidak dapat dibatalkan.",
            "Clear this local draft in both languages, including its photo, vacancy and letter? Other CVs and account copies are kept. This cannot be undone.",
          ),
        )
      )
        return;
      translationId++;
      translationBusy = false;
      summaryBackup = null;
      message = localNotice = "";
      reopened = false;
      saveVacancy("");
      set(
        state() + ".list",
        get(state() + ".list", []).filter((x) => x.id !== cv.id),
      );
      photoSources.delete(cv);
      cv = fresh();
      job = newJob();
      step = 0;
      lang = "id";
      set("lang", lang);
      persist();
      go("build");
      break;
    case "adjustPhoto":
      return readPhoto(
        photoSources.get(cv)?.file ||
          (await (await fetch("data:image/jpeg;base64," + cv.photo)).blob()),
      );
    case "clearphoto":
      photoSources.delete(cv);
      delete cv.photo;
      persist();
      render();
      break;
    case "earlier":
    case "later":
    case "moreRow":
    case "removeRow": {
      if (translationBusy) {
        translationId++;
        translationBusy = false;
      }
      const g = ensure(step),
        rows = g.rows;
      if (k === "moreRow") {
        rearrange(cv, step, L(), i, k);
        rows.push({});
      } else if (k === "removeRow") {
        if (
          Object.values(rows[i]).some(Boolean) &&
          !confirm(
            tr(
              "Hapus entri ini di kedua bahasa?",
              "Delete this entry in both languages?",
            ),
          )
        )
          return;
        rearrange(cv, step, L(), i, k);
        rows.splice(i, 1);
      } else {
        rearrange(cv, step, L(), i, k);
        rows.splice(i + (k === "earlier" ? -1 : 1), 0, rows.splice(i, 1)[0]);
      }
      if (group(step, other(L()))) syncSection(step, other(L()));
      syncSection(step);
      persist();
      render();
      if (k === "moreRow")
        document
          .querySelectorAll(".history")
          [rows.length - 1]?.querySelector("input")
          ?.focus();
      break;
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
      await review();
      break;
    case "pay": {
      if (translationBusy) throw Error("Tunggu terjemahan selesai.");
      if (!me) {
        next = "pricing";
        return go("account");
      }
      let p = selected();
      request = request || uid();
      order = await api("checkout", {
        cv: {
          ...cv,
          historyCV: undefined,
          bridge: undefined,
          photo: withPhoto(cv) ? cv.photo : undefined,
        },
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
      if (x.totalBytes >= 2000000)
        toast(
          doc(
            "Lampiran mencapai 2 MB. Gunakan Kompres PDF sebelum mengirim.",
            "Attachments reach 2 MB. Compress the PDFs before sending.",
          ),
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
    case "generateApp":
      tab = v;
      render();
      return ai(v);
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
      return copy(
        tab === "subject"
          ? job[lang].subject || mailSubject(lang)
          : job[lang][tab],
      );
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
      if (v === "summary") return generateSummary();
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
      summaryBackup = null;
      localNotice = "";
      cv = fresh();
      job = newJob();
      persist();
      go("templates");
      break;
    case "duplicate":
    case "edit":
      summaryBackup = null;
      localNotice = "";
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
        saveVacancy("", x.id);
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
        localStorage.removeItem("cvp." + state() + ".targets");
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
      localStorage.removeItem("cvp." + state() + ".targets");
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
  if (route === "build" && reopened) {
    reopened = false;
    $("[data-a=continueCV]")?.parentElement?.parentElement?.remove();
  }
  let [a, v] = k.split(".");
  if (a === "record" || a === "legacy") {
    const g = ensure(step);
    if (a === "legacy") {
      mark(cv, L(), step + ".extra");
      g.extra = val;
    } else {
      const r = g.rows[+v],
        key = k.split(".")[2];
      mark(cv, L(), step + "." + v + "." + key);
      if (key === "category" && r.category !== val) {
        r.level = "";
        const sibling = group(step, other(L()))?.rows[+v];
        if (sibling) sibling.level = "";
      }
      r[key] = key === "current" ? el.checked : val;
      if (key === "current" && el.checked) r.to = "";
      const paired = group(step, other(L()));
      if (paired && fixed.has(key)) {
        const partner = (paired.rows[+v] ??= {});
        partner[key] = r[key];
        if (key === "current" && r.current) partner.to = "";
        syncSection(step, other(L()));
      }
    }
    syncSection(step);
    try {
      persist();
    } catch {
      toast("Penyimpanan penuh.");
    }
    if (el.type === "checkbox" || k.endsWith(".category")) render();
    else {
      $("#preview").innerHTML = paper();
      $("#recordError").textContent = recordError(step);
      if ($("#languageStatus"))
        $("#languageStatus").innerHTML = languageStatus();
    }
    return;
  }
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
  if (a === "cv" && v.startsWith("refRole")) mark(cv, L(), "ref" + v.slice(-1));
  if (a === "targetJob") {
    localNotice = "";
    try {
      saveVacancy(val);
    } catch {
      localNotice = doc(
        "Penyimpanan penuh. Deskripsi belum tersimpan.",
        "Storage full. Job description not saved.",
      );
    }
    $("#summaryStatus").textContent = localNotice || summaryHint(val);
    refreshSummaryAction(val);
    $('[data-a="clearJob"]').hidden = !val;
    return;
  }
  if (a === "angle") {
    cv["angle" + L()] = +val;
    persist();
    return;
  }
  if (a === "ats") ats = val;
  else if (a === "vacancy") vacancy = val;
  else if (a === "sal") {
    sal[v] = val;
    if (el.tagName === "SELECT") render();
  } else if (["cv", "section", "job", "output"].includes(a)) {
    if (a === "section") {
      mark(cv, L(), "summary");
      cv[L()][+v] = val;
      localNotice = "";
      if ($("#summaryStatus")) {
        $("#summaryStatus").textContent = summaryHint(vacancyText());
        refreshSummaryAction(vacancyText());
      }
    }
    if (a === "cv" && v === "role" + L()) mark(cv, L(), "role");
    if (a === "cv") cv[v] = val;
    if (a === "job") {
      if (["company", "role"].includes(v) && job[v] !== val) {
        delete job.id.subject;
        delete job.en.subject;
      }
      job[v] = val;
      if (v === "subjectRule") {
        job.id.subject = mailSubject("id");
        job.en.subject = mailSubject("en");
      }
      if (tab === "subject" && $("#root [data-k='output.subject']"))
        $("#root [data-k='output.subject']").value =
          job[lang].subject || mailSubject(lang);
    }
    if (a === "output") job[lang][v] = val;
    try {
      persist();
      if ($("#preview")) $("#preview").innerHTML = paper();
      if ($("#languageStatus"))
        $("#languageStatus").innerHTML = languageStatus();
      if (v === "template") render();
    } catch {
      toast("Penyimpanan penuh.");
    }
  }
});
document.addEventListener("change", async (e) => {
  try {
    if (e.target.id === "cvphoto") await readPhoto(e.target.files[0]);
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
