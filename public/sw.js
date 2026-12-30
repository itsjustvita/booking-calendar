/*
 * Zeigt ohne Verbindung einen Hinweis statt der Fehlerseite des Browsers.
 * Buchungen werden bewusst nicht gespeichert: Ein veralteter Kalender würde zu falschen Zusagen verleiten.
 */
const CACHE = 'offline-hinweis-v1';
const OFFLINE_PAGE = '/offline.html';

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE_PAGE, { cache: 'reload' }))));
});

self.addEventListener('activate', (event) => {
    // Die alte App hat unter derselben Adresse Seiten dauerhaft gespeichert. Die müssen weg.
    event.waitUntil(
        caches
            .keys()
            .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.mode === 'navigate') {
        event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_PAGE)));
    }
});
