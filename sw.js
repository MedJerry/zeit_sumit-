// Zeit service worker: network-first, with offline support. App enhancements are
// injected only into /app/ responses; the public website is served unchanged.
const CACHE = 'zeit-v10';
const PRECACHE = ['/', '/app/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/app/enhancements.css', '/app/enhancements.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isAppPage(url) {
  return url.pathname === '/app/' || url.pathname === '/app/index.html';
}

async function getAppResponse(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (!response.ok) return response;
    const html = await response.text();
    const enhanced = html
      .replace('</head>', '<link rel="stylesheet" href="/app/enhancements.css"></head>')
      .replace('</body>', '<script src="/app/enhancements.js" defer></script></body>');
    const headers = new Headers(response.headers);
    ['content-length', 'content-encoding', 'etag', 'last-modified'].forEach((name) => headers.delete(name));
    headers.set('content-type', 'text/html; charset=utf-8');
    const result = new Response(enhanced, { status: response.status, statusText: response.statusText, headers });
    await cache.put(request, result.clone());
    return result;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const fallback = await cache.match('/app/');
    if (fallback) return fallback;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const url = new URL(event.request.url);
  if (isAppPage(url)) {
    event.respondWith(getAppResponse(event.request));
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/app/')))
  );
});
