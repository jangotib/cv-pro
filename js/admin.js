import { providers, ask } from "./ai-link.js";
export function create(
  {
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
  },
  data,
  render,
  reload,
) {
  let sections = [
      "Dashboard",
      "Pengguna",
      "Transaksi",
      "Template",
      "Paket",
      "Bank soal",
      "Data gaji",
      "Skrip",
      "Laporan",
      "Integrasi",
      "Audit",
      "Penyedia AI",
    ],
    keys = [
      "",
      "Users",
      "Transactions",
      "CV_Templates",
      "Package_Master",
      "Question_Bank",
      "Salary_Master",
      "Negotiation_Scripts",
      "",
      "",
      "Audit",
    ];
  let fields = [
    [],
    ["Nama", "Email", "Role", "Status"],
    ["OrderID", "PackageID", "Nominal", "Status", "CreatedAt"],
    ["TemplateID", "Nama", "Status"],
    ["PackageID", "Nama", "Harga", "Status"],
    [
      "QuestionID",
      "Kategori",
      "Soal",
      "Opsi",
      "Jawaban",
      "Pembahasan",
      "Level",
      "Status",
    ],
    [
      "ID",
      "Posisi",
      "Wilayah",
      "Industri",
      "Pengalaman",
      "MataUang",
      "Periode",
      "Minimum",
      "Maksimum",
      "Sumber",
      "Tahun",
      "Status",
    ],
    ["ID", "Skenario", "ScriptID", "ScriptEN", "Status"],
    [],
    [],
    ["Waktu", "Pelaku", "Aksi", "Target"],
  ];
  let tab = 0,
    pg = 0,
    edit,
    filter = {},
    shown = [],
    summary = [],
    headers = [],
    groups = {},
    type = "Harian",
    report = "Transactions";
  const val = (k) => $('[data-k="' + k + '"]')?.value || "",
    dateKey = (s) =>
      s
        ? new Date(new Date(s).getTime() + 25200000).toISOString().slice(0, 10)
        : "",
    sum = (arr, k) => arr.reduce((s, x) => s + Number(x[k] || 0), 0),
    unique = (arr, k) => new Set(arr.map((x) => x[k])).size;
  function within(s) {
    let d = dateKey(s);
    return (!filter.from || d >= filter.from) && (!filter.to || d <= filter.to);
  }
  function count(a, k) {
    let m = Object.create(null);
    for (let x of a) m[x[k]] = (m[x[k]] || 0) + 1;
    return m;
  }
  function chart(t, m) {
    let max = Math.max(1, ...Object.values(m));
    return card(
      "<h3>" +
        t +
        "</h3>" +
        (Object.entries(m)
          .sort()
          .map(
            ([k, v]) =>
              '<div class="metric">' +
              row(esc(k), "<b>" + Number(v).toLocaleString("id-ID") + "</b>") +
              '<div><span style="width:' +
              (100 * v) / max +
              '%"></span></div></div>',
          )
          .join("") || "<p>Belum ada aktivitas</p>"),
    );
  }
  function metrics() {
    let filtered = data.Transactions.filter(matches),
      paid = filtered.filter((x) => x.PaidAt && within(x.PaidAt)),
      refund = filtered.filter((x) => x.RefundedAt && within(x.RefundedAt)),
      rev = sum(paid, "Nominal"),
      ret = sum(refund, "RefundAmount"),
      ev = data.Events.filter((x) => within(x.Waktu)),
      ai = ev.filter((x) => x.Jenis === "ai"),
      pre = ev.filter((x) => x.Jenis === "preview"),
      vis = unique(pre, "UserID"),
      conv = unique(
        paid.filter((x) =>
          pre.some((y) => y.UserID === x.UserID && y.Waktu <= x.PaidAt),
        ),
        "UserID",
      );
    groups = {};
    for (let x of paid) {
      let d = dateKey(x.PaidAt);
      if (type === "Mingguan") {
        let dt = new Date(d);
        dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
        d = dt.toISOString().slice(0, 10);
      } else
        d = d.slice(0, type === "Tahunan" ? 4 : type === "Bulanan" ? 7 : 10);
      groups[d] = (groups[d] || 0) + Number(x.Nominal);
    }
    summary = [
      ["Omzet", fmt(rev)],
      ["Refund", fmt(ret)],
      ["Setelah refund", fmt(rev - ret)],
      ["CV terjual", paid.length],
      [
        "Member baru",
        data.Users.filter((x) => x.Email && within(x.CreatedAt)).length,
      ],
      [
        "Member aktif",
        unique(
          ev.filter((x) => x.UserID && !x.UserID.startsWith("tamu")),
          "UserID",
        ),
      ],
      [
        "Sesi tamu",
        unique(
          ev.filter((x) => x.UserID.startsWith("tamu-")),
          "UserID",
        ),
      ],
      ["Konversi akun", vis ? Math.round((100 * conv) / vis) + "%" : "—"],
      ["Draf dimulai", ev.filter((x) => x.Jenis === "draft").length],
      ["Permintaan AI", ai.length],
      [
        "Estimasi AI",
        ai.length && ai.every((x) => x.Biaya !== "")
          ? fmt(sum(ai, "Biaya"))
          : "—",
      ],
      [
        "Pending",
        filtered.filter((x) => x.Status === "PENDING" && within(x.CreatedAt))
          .length,
      ],
    ];
    return (
      '<div class="stats">' +
      summary
        .map(([k, v]) => card("<small>" + k + "</small><h3>" + v + "</h3>"))
        .join("") +
      '</div><div class="grid charts">' +
      [
        chart("Omzet · " + type, groups),
        chart("Penjualan per paket", count(paid, "PackageID")),
        chart("Template", count(paid, "TemplateID")),
        chart("Bahasa pesanan", count(paid, "Bahasa")),
        chart("Aktivitas", count(ev, "Jenis")),
        chart(
          "Status QRIS",
          count(
            filtered.filter((x) => within(x.CreatedAt)),
            "Status",
          ),
        ),
      ].join("") +
      "</div>"
    );
  }
  function matches(x) {
    return (
      ["Status", "TemplateID", "PackageID", "Bahasa"].every(
        (k) => !filter[k] || x[k] === filter[k],
      ) &&
      (!filter.q ||
        JSON.stringify(x).toLowerCase().includes(filter.q.toLowerCase()))
    );
  }
  function view() {
    let key = keys[tab] || report,
      adminReport = [0, 8].includes(tab),
      finance = adminReport || tab === 2;
    let head =
      "<aside><h3>CV Pro <small>Admin</small></h3>" +
      sections
        .map((s, i) => b("section:" + i, s, i === tab ? "active" : ""))
        .join("") +
      b("#account", "Kembali ke akun", "outline") +
      "</aside>";
    let filters = row(
      field("q", "Cari", filter.q),
      ...(finance
        ? [
            field("from", "Dari · WIB", filter.from, "date"),
            field("to", "Sampai · WIB", filter.to, "date"),
            ...["Status", "TemplateID", "PackageID", "Bahasa"].map((k) =>
              field(k, k, filter[k], [
                "",
                ...new Set(data.Transactions.map((x) => x[k])),
              ]),
            ),
          ]
        : []),
      ...(adminReport
        ? [
            field("period", "Periode", type, [
              "Harian",
              "Mingguan",
              "Bulanan",
              "Tahunan",
            ]),
            field("report", "Tabel", report, [
              "Transactions",
              "Events",
              "Users",
            ]),
          ]
        : []),
      b("filter", "Terapkan"),
      b("reset", "Reset", "outline"),
    );
    let main = title(
      sections[tab],
      tab === 8
        ? "Omzet memakai waktu bayar. Refund memakai waktu pengembalian. Filter transaksi tidak mengubah aktivitas pengguna."
        : "",
      "Admin CV Pro",
    );
    if (tab === 11) {
      return (
        '<div class="admin">' +
        head +
        "<div>" +
        main +
        card(
          "<h3>AI untuk semua pelamar</h3><p>Ringkasan dan terjemahan memakai penyedia aktif di bawah sesuai urutan prioritas. Uji ini mengirim satu profil fiktif dan memakai kuota AI.</p>" +
            row(b("checkSummary", "Uji ringkasan AI", "outline")) +
            '<p id="summaryCheck" role="status"></p>',
        ) +
        '<div id="panelAi"></div></div></div>'
      );
    }
    if (tab === 9)
      main += card(
        Object.entries(data.integrasi)
          .map(([k, v]) => row(k, tag(v ? "Aktif" : "Nonaktif")))
          .join("") +
          "<p>Kunci disimpan di Script Properties.</p>" +
          b("section:11", "Penyedia AI") +
          b("backup", "Buat cadangan Drive"),
      );
    else {
      shown = data[key]
        .filter(
          (x) =>
            matches(x) &&
            within(x.Waktu || x.PaidAt || x.CreatedAt || "") &&
            !(key === "Users" && !x.Email),
        )
        .reverse();
      headers = adminReport ? Object.keys(shown[0] || {}) : fields[tab];
      main +=
        card(filters) +
        (adminReport ? metrics() : "") +
        "<br>" +
        row(
          "<b>" + shown.length + " baris</b>",
          adminReport
            ? row(
                b("excel", "Excel"),
                b("csv", "CSV", "outline"),
                b("print", "PDF", "outline"),
              )
            : [5, 6, 7].includes(tab)
              ? b("add", "Tambah")
              : "",
          b("refresh", "Segarkan", "outline"),
        );
      main += shown.length
        ? '<div class="scroll"><table><thead><tr>' +
          headers
            .map((k) => "<th>" + b("sortcol:" + k, k, "ghost") + "</th>")
            .join("") +
          "<th></th></tr></thead><tbody>" +
          shown
            .slice(pg * 10, pg * 10 + 10)
            .map(
              (x, i) =>
                "<tr>" +
                headers
                  .map(
                    (h) =>
                      "<td>" +
                      (h === "Status" ? tag(x[h]) : esc(x[h])) +
                      "</td>",
                  )
                  .join("") +
                "<td>" +
                (tab === 2
                  ? b("verify:" + i, "Verifikasi")
                  : tab && tab < 8
                    ? b("manage:" + i, "Edit")
                    : b("detail:" + i, "Detail", "outline")) +
                "</td></tr>",
            )
            .join("") +
          "</tbody></table></div>" +
          row(
            b("backpage", "←", "outline"),
            pg + 1,
            b("nextpage", "→", "outline"),
          )
        : empty("Belum ada data yang sesuai.");
    }
    return '<div class="admin">' + head + "<div>" + main + "</div></div>";
  }
  let sort = "";
  async function action(k, v) {
    let x = shown[pg * 10 + Number(v)];
    if (k === "checkSummary" && tab === 11) {
      const status = $("#summaryCheck");
      status.textContent = "Menguji jalur ringkasan pelamar…";
      try {
        const info = await providers();
        const result = await ask(info, {
          kind: "summary",
          targeted: true,
          lang: "id",
          text: JSON.stringify({
            fokus: "Kecocokan lowongan dengan faktaCV",
            lowonganSebagaiKonteks: "Administrasi gudang dan laporan stok",
            faktaCV: {
              pengalaman: "Menyusun laporan stok mingguan menggunakan Excel.",
            },
          }),
        });
        const answer = typeof result === "string" ? result : result?.text;
        if (!answer?.trim()) throw Error("Jawaban AI kosong.");
        status.textContent = "Berhasil · " + answer;
      } catch (e) {
        status.textContent = "Uji gagal. " + e.message;
      }
      return;
    }
    if (k === "section") {
      tab = +v;
      filter = {};
      pg = 0;
    }
    if (k === "sortcol") {
      sort = sort === v ? "" : v;
      shown.sort(
        (a, b) =>
          String(a[v]).localeCompare(String(b[v]), "id", { numeric: true }) *
          (sort ? 1 : -1),
      );
      data[keys[tab] || report].sort(
        (a, b) =>
          String(b[v]).localeCompare(String(a[v]), "id", { numeric: true }) *
          (sort ? 1 : -1),
      );
    }
    if (k === "filter") {
      filter = Object.fromEntries(
        ["q", "Status", "from", "to", "Bahasa", "TemplateID", "PackageID"].map(
          (f) => [f, val(f)],
        ),
      );
      type = val("period") || type;
      report = val("report") || report;
      pg = 0;
    }
    if (k === "reset") {
      filter = {};
      pg = 0;
    }
    if (k === "backpage" && pg) pg--;
    if (k === "nextpage" && shown.length > (pg + 1) * 10) pg++;
    if (k === "detail")
      return modal(
        "<h3>Rincian</h3>" +
          Object.entries(x)
            .map(([a, t]) => "<p>" + esc(a) + " · " + esc(t) + "</p>")
            .join(""),
      );
    if (k === "backup") {
      await api("backup");
      return toast("Cadangan dibuat");
    }
    if (k === "manage" || k === "add") {
      edit = x
        ? structuredClone(x)
        : { [fields[tab][0]]: crypto.randomUUID(), Status: "Aktif" };
      return modal(
        "<h3>" +
          sections[tab] +
          "</h3>" +
          fields[tab]
            .filter((h, i) => (tab === 1 ? h === "Status" : i > 0))
            .map((h) =>
              field(
                "ed" + h,
                h,
                h === "Opsi" ? edit[h]?.join("\n") : edit[h],
                h === "Status"
                  ? ["Aktif", "Blokir"]
                  : [
                        "Soal",
                        "Opsi",
                        "Pembahasan",
                        "ScriptID",
                        "ScriptEN",
                      ].includes(h)
                    ? "area"
                    : "text",
              ),
            )
            .join("") +
          b("commit", "Simpan"),
      );
    }
    if (k === "commit") {
      document.querySelectorAll("dialog [data-k]").forEach((el) => {
        let h = el.dataset.k.slice(2);
        edit[h] =
          h === "Opsi"
            ? el.value.split("\n")
            : ["Harga", "Minimum", "Maksimum"].includes(h)
              ? +el.value
              : el.value;
      });
      if (!confirm("Terapkan perubahan?")) return;
      await api("update", { table: keys[tab], row: edit });
      $("dialog").close();
      toast("Tersimpan");
    }
    if (k === "verify") await api("status", { id: x.OrderID });
    if (["refresh", "verify", "commit"].includes(k)) {
      data = await reload();
      pg = 0;
    }
    if (["print", "csv", "excel"].includes(k)) {
      if (!window.XLSX) await import("../lib/xlsx.full.min.js");
      let safe = (t) =>
        typeof t === "string" && /^\s*[=+@-]/.test(t) ? "'" + t : t;
      let arr = [
          headers,
          ...shown.map((x) => headers.map((h) => safe(String(x[h] ?? "")))),
        ],
        book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.aoa_to_sheet(arr),
        "Rincian",
      );
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.aoa_to_sheet([
          ["WIB", date(Date.now())],
          ...Object.entries(filter).map((r) => r.map(safe)),
          ...summary,
          ...Object.entries(groups),
        ]),
        "Ringkasan",
      );
      if (k === "print") {
        let area = document.createElement("div");
        area.className = "print";
        area.innerHTML =
          "<h2>CV Pro · " +
          date(Date.now()) +
          " WIB</h2>" +
          esc(JSON.stringify(filter)) +
          $(".stats").outerHTML +
          $(".charts").outerHTML +
          "<table>" +
          arr
            .map(
              (r) =>
                "<tr>" +
                r.map((v) => "<td>" + esc(v) + "</td>").join("") +
                "</tr>",
            )
            .join("") +
          "</table>";
        document.body.append(area);
        window.print();
        area.remove();
        return;
      }
      XLSX.writeFile(book, "CV-Pro." + (k === "excel" ? "xlsx" : "csv"));
      return;
    }
    render();
  }
  return { view, action };
}
