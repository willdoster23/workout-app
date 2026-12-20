// Offline support. Serves cached files instantly, refreshes the cache in the
// background, so an update you push shows up on the *second* launch after it.
// When you add or remove a file, update FILES and bump CACHE.
const CACHE = "tl-v1";
const FILES = [
  "./", "index.html", "manifest.webmanifest", "css/style.css",
  "js/app.js", "js/nav.js", "js/config.js", "js/store.js", "js/sync.js", "js/ui.js",
  "js/screens/home.js", "js/screens/start.js", "js/screens/workout.js", "js/screens/picker.js",
  "js/screens/exercise.js", "js/screens/history.js", "js/screens/detail.js", "js/screens/settings.js",
  "icons/icon-180.png", "icons/icon-512.png",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // never touch GitHub API calls
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request)
      .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
      .catch(() => cached);
    if (cached) { e.waitUntil(fresh); return cached; }
    return fresh;
  }));
});
