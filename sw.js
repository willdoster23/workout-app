// Offline support. Network first (so a push shows up on the next launch), falling
// back to the cache when offline or when the network takes over 3 s (gym signal).
// When you add or remove a file, update FILES and bump CACHE.
const CACHE = "tl-v10";
const FILES = [
  "./", "index.html", "manifest.webmanifest", "css/style.css",
  "js/app.js", "js/nav.js", "js/config.js", "js/store.js", "js/sync.js", "js/ui.js",
  "js/screens/home.js", "js/screens/start.js", "js/screens/workout.js", "js/screens/picker.js",
  "js/screens/exercise.js", "js/screens/history.js", "js/screens/detail.js", "js/screens/settings.js",
  "icons/icon-180.png", "icons/icon-512.png",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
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
  e.respondWith(caches.open(CACHE).then(cache => {
    // By URL: page loads can't be re-fetched with options. no-cache skips the 10-min HTTP cache.
    const fresh = fetch(e.request.url, { cache: "no-cache" })
      .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; });
    e.waitUntil(fresh.catch(() => {})); // keep refreshing the cache even if the cache answered first
    const fallback = () => cache.match(e.request, { ignoreSearch: true });
    const slow = new Promise(r => setTimeout(r, 3000)).then(fallback);
    return Promise.race([fresh.catch(fallback), slow.then(c => c || fresh)])
      .then(res => res || fresh);
  }));
});
