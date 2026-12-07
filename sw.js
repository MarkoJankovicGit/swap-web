// Swap PWA: caches the whole app on install so it works offline.
const CACHE = 'swap-71272897';
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "assets/music.mp3",
  "assets/img/illo-a1.png",
  "assets/img/illo-a2.png",
  "assets/img/illo-a3.png",
  "assets/img/illo-a4.png",
  "assets/img/illo-a5.png",
  "assets/img/illo-a6.png",
  "assets/img/illo-c1.png",
  "assets/img/illo-d1.png",
  "assets/img/illo-d2.png",
  "assets/img/illo-d3.png",
  "assets/img/illo-f1.png",
  "assets/img/illo-m1.png",
  "assets/img/illo-m2.png",
  "assets/img/illo-s1.png",
  "assets/img/mark-calendar.png",
  "assets/img/mark-card.png",
  "assets/img/mark-circle.png",
  "assets/img/mark-happy.png",
  "assets/img/mark-hello.png",
  "assets/img/mark-hmm.png",
  "assets/img/mark-point.png",
  "assets/img/mark-rest.png",
  "assets/img/mark-run.png",
  "assets/audio/a1.mp3",
  "assets/audio/a2.mp3",
  "assets/audio/a3.mp3",
  "assets/audio/a4.mp3",
  "assets/audio/a5.mp3",
  "assets/audio/a6.mp3",
  "assets/audio/c1.mp3",
  "assets/audio/d1.mp3",
  "assets/audio/d2.mp3",
  "assets/audio/d3.mp3",
  "assets/audio/f1.mp3",
  "assets/audio/m1.mp3",
  "assets/audio/m2.mp3",
  "assets/audio/s1.mp3"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Audio elements ask for byte ranges; answer them from the cached file.
async function rangeResponse(req, res) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  const size = buf.byteLength;
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const cached = await caches.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await caches.match('index.html') : null);
      if (cached) return req.headers.has('range') ? rangeResponse(req, cached) : cached;
      return fetch(req);
    })());
    return;
  }
  if (url.host.endsWith('fonts.googleapis.com') || url.host.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
