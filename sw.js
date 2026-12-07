const CACHE = 'anu-timer-v10';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './quotes.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function store(req, res) {
  if (res && res.status === 200) {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy));
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const same = req.url.startsWith(self.location.origin);
  const font = /fonts\.(googleapis|gstatic)\.com/.test(req.url);
  if (!same && !font) return;

  // The app page itself: newest version when online, saved copy when offline.
  if (req.mode === 'navigate' || (same && /\/(index\.html)?$/.test(new URL(req.url).pathname))) {
    e.respondWith(
      fetch(req).then(res => store(req, res))
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Icons, fonts and other files: saved copy first, refreshed in the background.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => store(req, res)).catch(() => hit);
      return hit || net;
    })
  );
});
