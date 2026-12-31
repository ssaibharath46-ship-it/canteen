// CanteenAI service worker.
// - Opens the app when there is no internet (saved pages, code and menu photos).
// - Shows "your food is ready" alerts even when the app is closed.
// It never stores or touches orders, payments, logins or any API call.
const V = "v2";
const STATIC = "canteenai-static-" + V, PAGES = "canteenai-pages-" + V, IMGS = "canteenai-images-" + V;
const KEEP = [STATIC, PAGES, IMGS];
const SHELL = ["/offline.html", "/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(name, max) {
  const c = await caches.open(name); const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Pages: always try the internet first (so updates arrive), fall back to the last saved copy, then the offline screen.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok && res.type === "basic" && !res.redirected) { const c = await caches.open(PAGES); c.put(req, res.clone()); }
        return res;
      } catch (err) {
        return (await caches.match(req, { ignoreSearch: true })) || (await caches.match("/offline.html"));
      }
    })());
    return;
  }

  // App code and icons: these files never change once published, so serve the saved copy first.
  if (url.origin === self.location.origin && (url.pathname.startsWith("/_next/static/") || /^\/(icon-|apple-touch-icon)/.test(url.pathname))) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(async (res) => {
      if (res.ok) { const c = await caches.open(STATIC); c.put(req, res.clone()); }
      return res;
    })));
    return;
  }

  // Menu photos: show instantly from the phone, refresh quietly in the background.
  if (url.hostname.endsWith(".supabase.co") && url.pathname.includes("/storage/v1/object/public/menu-images/")) {
    e.respondWith((async () => {
      const c = await caches.open(IMGS); const hit = await c.match(req);
      const net = fetch(req).then(async (res) => { if (res.ok || res.type === "opaque") { await c.put(req, res.clone()); trim(IMGS, 80); } return res; }).catch(() => hit);
      return hit || net;
    })());
  }
});

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) {}
  event.waitUntil(self.registration.showNotification(d.title || "CanteenAI", {
    body: d.body || "", icon: "/icon-192.png", badge: "/icon-192.png", tag: d.tag || "canteenai",
    vibrate: [200, 100, 200, 100, 300], requireInteraction: true, data: { url: d.url || "/student" },
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/student";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
