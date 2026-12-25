/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Service Worker (Offline-resilient Shell)
   GNU AGPLv3 · Zero Dependencies
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

const CACHE_NAME = 'co-v2027-1';

const PRECACHE_ASSETS = [
    './',
    'index.html',
    'calendario.html',
    'provas.html',
    'programas.html',
    'privacidade.html',
    'glossario.html',
    '404.html',
    'tokens.css',
    'styles.css',
    'theme-init.js',
    'shared-shell.js',
    'dados.js',
    'app.js',
    'calendario.js',
    'provas.js',
    'programas.js',
    'privacidade.js',
    'glossario.js',
    'manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/')) return;

    const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/';
    const isJson = url.pathname.endsWith('.json');
    const isStaticAsset = /\.(css|js)$/i.test(url.pathname);

    if (isHtml || isJson) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok) {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                    }
                    return res;
                })
                .catch(() => caches.match(req).then((cached) => cached || (isHtml ? caches.match('index.html') : undefined)))
        );
        return;
    }

    if (isStaticAsset) {
        event.respondWith(
            caches.match(req).then((cached) => {
                const networkFetch = fetch(req)
                    .then((res) => {
                        if (res && res.ok) {
                            const copy = res.clone();
                            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                        }
                        return res;
                    })
                    .catch(() => cached);
                return cached || networkFetch;
            })
        );
    }
});
