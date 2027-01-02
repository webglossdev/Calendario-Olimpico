/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Service Worker (Offline-resilient Shell)
   GNU AGPLv3 · Zero Dependencies
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

const CACHE_NAME = 'co-v2027-4';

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
    if (req.method !== 'GET' || req.headers.has('range')) return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.well-known/') || url.pathname.endsWith('/sw.js')) return;

    const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/';
    const isJson = url.pathname.endsWith('.json');
    const isStaticAsset = /\.(css|js)$/i.test(url.pathname);

    if (isHtml || isJson) {
        const cacheKey = isHtml ? url.pathname : req;
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME)
                            .then((cache) => cache.put(cacheKey, copy))
                            .catch(() => {});
                    }
                    return res;
                })
                .catch(() =>
                    caches.match(cacheKey)
                        .then((cached) => cached || (isHtml ? caches.match(req, { ignoreSearch: true }) : undefined))
                        .then((cached) => cached || (isHtml ? caches.match('index.html') : undefined))
                        .then((cached) => cached || Response.error())
                )
        );
        return;
    }

    if (isStaticAsset) {
        event.respondWith(
            caches.match(req).then((cached) => {
                const networkFetch = fetch(req)
                    .then((res) => {
                        if (res && res.ok && res.type === 'basic') {
                            const copy = res.clone();
                            caches.open(CACHE_NAME)
                                .then((cache) => cache.put(req, copy))
                                .catch(() => {});
                        }
                        return res;
                    })
                    .catch(() => cached || Response.error());

                if (cached) {
                    event.waitUntil(networkFetch);
                    return cached;
                }
                return networkFetch;
            })
        );
    }
});
