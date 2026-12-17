let js;
async function engine() {
  if (!js) {
    js = await import("../lib/pdf.min.mjs");
    js.GlobalWorkerOptions.workerSrc = new URL(
      "../lib/pdf.worker.min.mjs",
      import.meta.url,
    ).href;
  }
  return js;
}
export async function extract(file) {
  let lib = await engine(),
    d = await lib.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false,
    }).promise,
    s = "";
  try {
    for (let i = 1; i <= d.numPages; i++)
      s +=
        (await (await d.getPage(i)).getTextContent()).items
          .map((t) => t.str)
          .join(" ") + "\n";
  } finally {
    d.destroy();
  }
  if (!s.trim()) throw Error("Tidak ada teks. Tempel isi CV secara manual.");
  return s;
}
export function create(
  { row, field, b, esc, card, title, toast, modal, track, tr },
  render,
) {
  let pages = [],
    target = 1000,
    name = "Berkas_Lamaran",
    out,
    src,
    info = "";
  function clear() {
    if (src) URL.revokeObjectURL(src);
    out = null;
    src = "";
    info = "";
  }
  function view() {
    return (
      title(
        "PDF Tools",
        tr(
          "Berkas diproses di perangkat. Halaman tanpa teks dapat dikonversi ke gambar. Simpan dokumen asli bertanda tangan digital.",
          "Files stay on your device.",
        ),
      ) +
      '<div class="split">' +
      card(
        '<label class="drop">' +
          tr("Tambah PDF, JPG atau PNG", "Add PDF, JPG or PNG") +
          '<input type=file id=pdfadd multiple accept=".pdf,.jpg,.jpeg,.png"></label>' +
          pages
            .map(({ file, i, r }, j) =>
              row(
                "<span>" +
                  esc(file.name) +
                  " · " +
                  (i + 1) +
                  " · " +
                  r +
                  "°</span>",
                row(
                  b("pdfup:" + j, "↑", "outline"),
                  b("pdfdown:" + j, "↓", "outline"),
                  b("pdfrot:" + j, "↻", "outline"),
                  b("pdfdel:" + j, "×", "danger"),
                ),
              ),
            )
            .join(""),
      ) +
      card(
        "<p>" +
          Math.ceil(
            [...new Set(pages.map((p) => p.file))].reduce(
              (n, f) => n + f.size,
              0,
            ) / 1000,
          ) +
          " KB · " +
          pages.length +
          " " +
          tr("halaman", "pages") +
          "</p>" +
          field("filetitle", tr("Nama berkas", "Filename"), name) +
          field("kb", "Target KB", target, "number") +
          '<datalist id="sizes">' +
          [200, 500, 1000, 2000, 5000]
            .map((v) => "<option>" + v + "</option>")
            .join("") +
          "</datalist>" +
          row(
            ...[200, 500, 1000, 2000, 5000].map((x) =>
              b("pdfsize:" + x, x, "ghost"),
            ),
          ) +
          row(
            b("pdfmake", tr("Gabung & kompres", "Merge & compress")),
            b("pdfclear", tr("Kosongkan", "Clear"), "outline"),
          ) +
          (out
            ? "<p>" +
              info +
              "</p>" +
              row(
                b("pdfview", tr("Pratinjau", "Preview"), "outline"),
                '<a class="btn" href="' +
                  src +
                  '" download="' +
                  esc(name) +
                  '.pdf">' +
                  tr("Unduh", "Download") +
                  "</a>",
              )
            : ""),
      ) +
      "</div>"
    );
  }
  async function add(files) {
    clear();
    await import("../lib/pdf-lib.min.js");
    for (let file of files) {
      try {
        if (file.size > 30000000) throw Error();
        let doc =
          file.type === "application/pdf"
            ? await PDFLib.PDFDocument.load(await file.arrayBuffer())
            : null;
        if (!doc && !["image/jpeg", "image/png"].includes(file.type))
          throw Error();
        let n = doc ? doc.getPageCount() : 1;
        if (n + pages.length > 80) throw Error();
        for (let i = 0; i < n; i++) pages.push({ file, doc, i, r: 0 });
      } catch {
        toast("Periksa format, sandi atau batas 30 MB dan 80 halaman.");
      }
    }
    render();
  }
  async function make(scale) {
    let d = await PDFLib.PDFDocument.create();
    for (let p of pages) {
      let pg;
      if (p.doc) {
        let bitmap = null;
        if (scale < 2200 && p.scanned !== false) {
          let input = await (
            await engine()
          ).getDocument({
            data: new Uint8Array(await p.file.arrayBuffer()),
            isEvalSupported: false,
          }).promise;
          try {
            let page = await input.getPage(p.i + 1);
            p.scanned = !(await page.getTextContent()).items.some((t) =>
              t.str?.trim(),
            );
            if (p.scanned) {
              let base = page.getViewport({ scale: 1 }),
                viewport = page.getViewport({
                  scale: scale / Math.max(base.width, base.height),
                }),
                c = document.createElement("canvas");
              c.width = viewport.width;
              c.height = viewport.height;
              await page.render({ canvasContext: c.getContext("2d"), viewport })
                .promise;
              bitmap = await d.embedJpg(
                await (
                  await new Promise((ok) =>
                    c.toBlob(ok, "image/jpeg", scale / 4000 + 0.35),
                  )
                ).arrayBuffer(),
              );
              pg = d.addPage([base.width, base.height]);
              pg.drawImage(bitmap, {
                x: 0,
                y: 0,
                width: base.width,
                height: base.height,
              });
            }
          } finally {
            input.destroy();
          }
        }
        if (!bitmap) {
          [pg] = await d.copyPages(p.doc, [p.i]);
          d.addPage(pg);
        }
      } else {
        let img = await createImageBitmap(p.file),
          ratio = Math.min(1, scale / Math.max(img.width, img.height)),
          c = document.createElement("canvas");
        c.width = img.width * ratio;
        c.height = img.height * ratio;
        let ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        img.close();
        let jpg = await d.embedJpg(
          await (
            await new Promise((ok) =>
              c.toBlob(ok, "image/jpeg", scale / 4000 + 0.35),
            )
          ).arrayBuffer(),
        );
        pg = d.addPage([595, 842]);
        let factor = Math.min(595 / c.width, 842 / c.height);
        pg.drawImage(jpg, {
          width: c.width * factor,
          height: c.height * factor,
          x: (595 - c.width * factor) / 2,
          y: (842 - c.height * factor) / 2,
        });
      }
      pg.setRotation(PDFLib.degrees((pg.getRotation().angle + p.r) % 360));
    }
    return new Blob([await d.save({ useObjectStreams: true })], {
      type: "application/pdf",
    });
  }
  async function action(k, i) {
    name = document.querySelector("[data-k=filetitle]").value || "Lamaran";
    target = +document.querySelector("[data-k=kb]").value;
    if (k === "pdfview") {
      let d = await (
        await engine()
      ).getDocument({
        data: new Uint8Array(await out.arrayBuffer()),
        isEvalSupported: false,
      }).promise;
      modal('<div id="pre"></div>');
      let box = document.querySelector("#pre");
      try {
        for (
          let n = 1;
          n <= d.numPages && box.isConnected && box.closest("dialog").open;
          n++
        ) {
          let p = await d.getPage(n),
            viewport = p.getViewport({
              scale: 540 / p.getViewport({ scale: 1 }).width,
            }),
            c = document.createElement("canvas");
          if (viewport.height > 4000)
            throw Error("Ukuran halaman terlalu besar");
          c.width = viewport.width;
          c.height = viewport.height;
          c.style.width = "100%";
          box.append(c);
          await p.render({ canvasContext: c.getContext("2d"), viewport })
            .promise;
        }
      } finally {
        d.destroy();
      }
      return;
    }
    clear();
    if (k === "pdfsize") target = i;
    if (k === "pdfclear") pages = [];
    if (k === "pdfrot") pages[i].r = (pages[i].r + 90) % 360;
    if (k === "pdfdel") pages.splice(i, 1);
    if (["pdfup", "pdfdown"].includes(k))
      pages.splice(
        Math.max(0, i + (k === "pdfup" ? -1 : 1)),
        0,
        pages.splice(i, 1)[0],
      );
    if (k === "pdfmake") {
      if (!pages.length || target <= 0)
        throw Error("Tambahkan berkas dan pilih ukuran.");
      out = await make(2200);
      for (let s of [1400, 1000, 720]) {
        if (
          out.size <= target * 1000 ||
          pages.every((x) => x.doc && x.scanned === false)
        )
          break;
        let temp = await make(s);
        if (temp.size < out.size) out = temp;
      }
      src = URL.createObjectURL(out);
      info =
        Math.ceil(out.size / 1000) +
        " KB · " +
        (out.size > target * 1000
          ? tr(
              "Target belum tercapai. Teks PDF dipertahankan. Periksa keterbacaan hasil pindai.",
              "Above target. PDF text preserved. Check scan legibility.",
            )
          : "OK");
      track("pdf");
    }
    render();
  }
  return { view, action, add };
}
