// Vercel Node.js function. No API keys or backend URL in client assets.
module.exports = async function cvpro(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const fail = (status, code, message) =>
    res.status(status).json({ ok: false, error: { code, message } });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(405, "METHOD", "Gunakan POST.");
  }
  const endpoint = String(process.env.CVPRO_GAS_URL || "").trim();
  if (
    !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
      endpoint,
    )
  )
    return fail(503, "CONFIG", "Layanan belum tersedia. Hubungi pengelola.");
  // Only the production origin can initiate browser requests. Apps Script still enforces authentication, roles and quota.
  if (
    req.headers.origin &&
    req.headers.origin !== "https://" + req.headers.host
  )
    return fail(403, "ORIGIN", "Permintaan lintas situs ditolak.");
  if (req.headers["sec-fetch-site"] === "cross-site")
    return fail(403, "ORIGIN", "Permintaan lintas situs ditolak.");
  const invalid = () => fail(400, "INPUT", "Permintaan tidak valid.");
  let body, action;
  try {
    const raw = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : req.body;
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (
      typeof parsed?.action !== "string" ||
      !parsed.action ||
      typeof parsed.payload !== "object" ||
      !parsed.payload ||
      Array.isArray(parsed.payload)
    )
      return invalid();
    action = parsed.action;
    body = JSON.stringify({
      action,
      token: typeof parsed.token === "string" ? parsed.token : "",
      payload: parsed.payload,
    });
    if (body.length > 46000) return fail(413, "SIZE", "Data terlalu panjang.");
  } catch {
    return invalid();
  }
  try {
    const signal = AbortSignal.timeout(action === "ai" ? 165000 : 40000);
    const opts = { redirect: "manual", signal };
    let response = await fetch(endpoint, {
      ...opts,
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });
    // ContentService returns a signed download URL. Do not forward cookies, tokens or POST data to it.
    if (response.status === 302 || response.status === 303) {
      const destination = new URL(response.headers.get("location"));
      if (
        destination.origin !== "https://script.googleusercontent.com" ||
        destination.username ||
        destination.password
      )
        throw Error();
      response = await fetch(destination, opts);
    }
    if (!response.ok) throw Error();
    const data = await response.json();
    if (typeof data?.ok !== "boolean") throw Error();
    return res.status(200).json(data);
  } catch (e) {
    if (e?.name === "TimeoutError")
      return fail(504, "TIMEOUT", "Waktu tunggu habis. Coba lagi.");
    return fail(
      502,
      "UPSTREAM",
      "Layanan tidak dapat dihubungi. Coba lagi nanti.",
    );
  }
};
