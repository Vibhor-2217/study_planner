/* Offline-first service worker. Bump VERSION when you change files so phones pick up updates. */
const VERSION = 'ns-v1';
const CONTENT = ['start-here', 'dsa-foundations', 'dsa-patterns', 'sd-fundamentals', 'sd-case-studies', 'os', 'dbms', 'networks', 'oop-lld', 'cpp', 'python-for-ml', 'math-for-ml', 'ml-foundations', 'deep-learning', 'genai-llms', 'ai-frontier', 'behavioral'];
const SHELL = [
  './', 'index.html', 'css/app.css', 'js/data.js', 'js/app.js', 'vendor/marked.min.js', 'vendor/highlight.min.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/bebas-neue-400-latin.woff2', 'fonts/bebas-neue-400-latin-ext.woff2', 'fonts/inter-latin.woff2', 'fonts/inter-latin-ext.woff2',
  'fonts/jetbrains-mono-latin.woff2', 'fonts/jetbrains-mono-latin-ext.woff2',
  ...CONTENT.map((c) => `content/${c}.md`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Stale-while-revalidate for same-origin GETs: instant offline loads, fresh content on the next open.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const key = url.pathname.endsWith('/') ? './' : e.request;
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
