/* Dice Chess service worker: app shell for offline play. Bump VERSION to drop old caches. */
const VERSION = 'dc-v2';
const SHELL = ['/', '/icon-192.png', '/icon-512.png', '/pieces/w-knight.svg'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

const cacheable = res => res && res.ok && res.type === 'basic';

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname === '/ws' || url.pathname.startsWith('/api/') || url.pathname === '/health' || url.pathname === '/sw.js') return;
    // Live data and Next.js RSC payloads are network-only: never serve or store a stale copy.
    if (req.headers.has('rsc') || req.headers.has('next-router-state-tree') || url.searchParams.has('_rsc')
        || (req.headers.get('accept') || '').includes('text/x-component')) return;

    // Pages: network first so a deploy shows up at once, cached copy (or the game) when offline.
    if (req.mode === 'navigate') {
        e.respondWith((async () => {
            try {
                const res = await fetch(req);
                if (cacheable(res)) { const c = await caches.open(VERSION); c.put(req, res.clone()); }
                return res;
            } catch {
                return (await caches.match(req)) || (await caches.match('/')) || Response.error();
            }
        })());
        return;
    }

    // Hashed build files and the versioned Stockfish folder never change: cache first.
    if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/engine/')) {
        e.respondWith((async () => {
            const hit = await caches.match(req);
            if (hit) return hit;
            const res = await fetch(req);
            if (cacheable(res)) { const c = await caches.open(VERSION); c.put(req, res.clone()); }
            return res;
        })());
        return;
    }

    // Everything else (piece images, icons, manifest): serve cached, refresh in the background.
    e.respondWith((async () => {
        const c = await caches.open(VERSION);
        const hit = await c.match(req);
        const net = fetch(req).then(res => { if (cacheable(res)) c.put(req, res.clone()); return res; }).catch(() => null);
        return hit || (await net) || Response.error();
    })());
});
