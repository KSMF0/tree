/* The copy used to be locked, and a worker at this address opened its files on the visitor's device.
   Whoever entered back then still has that worker: this one replaces it, clears what it kept and leaves. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  await caches.delete("files");
  indexedDB.deleteDatabase("gate");
  const pages = await self.clients.matchAll({ type: "window" });
  await self.registration.unregister();
  for (const p of pages) if (p.navigate) p.navigate(p.url).catch(() => { /* the next page comes from the site itself anyway */ });
})()));
