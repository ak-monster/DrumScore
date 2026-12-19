/*
 * 鼓谱工坊 · 离线缓存 Service Worker
 * 仅缓存应用自身的静态文件；不发起任何第三方请求，也不缓存用户曲谱到网络。
 */
const CACHE_NAME = 'drumscore-offline-v2.1.0';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './vendor/score-core.js',
  './vendor/pdf.js',
  './vendor/zip.js',
  './manifest.json',
  './manifest-tablet.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf('drumscore-') === 0 && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // 不拦截/不请求跨域资源

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html')
        .then((cached) => cached || fetch(request))
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Cache First：离线时完全由本地缓存响应；在线时若缓存缺失才回源同源静态文件。
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
