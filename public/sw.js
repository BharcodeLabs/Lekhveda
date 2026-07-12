// Minimal service worker. Its only job is to exist and control the page,
// which is what makes Chrome/Android consider this an installable app.
// It doesn't cache anything, so it never serves stale data - every
// request still goes to the network as normal.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Intentionally empty: let the browser handle every request normally.
});
