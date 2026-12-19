const key = "cvpro-static-190-short",
  assets = [
    "./",
    "./index.html",
    "./style.css",
    "./manifest.json",
    "./assets/192.png",
    "./assets/512.png",
    "./assets/hero.webp",
    ...["anton", "caveat", "jakarta", "barlow"].map(
      (f) => "./assets/" + f + ".woff2",
    ),
    ...[
      "ai-setup",
      "bilingual",
      "english",
      "ai-link",
      "summary",
      "app",
      "icons",
      "config",
      "api",
      "admin",
      "pdf",
      "data",
    ].map((f) => "./js/" + f + ".js"),
  ];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll(
          assets.map(
            (f) =>
              new Request(new URL(f, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(
          ks
            .filter((k) => k.startsWith("cvpro-static-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  let r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    !u.href.startsWith(self.registration.scope) ||
    (!assets.some((f) => new URL(f, self.registration.scope).href === u.href) &&
      !u.href.startsWith(self.registration.scope + "lib/"))
  )
    return;
  if (u.pathname.endsWith("/js/config.js")) {
    e.respondWith(
      caches.open(key).then(async (c) => {
        try {
          const res = await fetch(r, { cache: "no-store" });
          if (res.ok) {
            await c.put(r, res.clone());
            return res;
          }
        } catch {}
        return (await c.match(r)) || Response.error();
      }),
    );
    return;
  }
  e.respondWith(
    caches.open(key).then(
      async (c) =>
        (await c.match(r)) ||
        fetch(r).then((res) => {
          if (res.ok) c.put(r, res.clone());
          return res;
        }),
    ),
  );
});
