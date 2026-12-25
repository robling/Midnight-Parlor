// Only the generic launcher and icons may be stored. Always use the network
// for game resources, invitations, API calls and room state.
const VERSION = 'midnight-launch-v1';
const LAUNCH = '/pwa/launch.html';
const assets = [LAUNCH, '/pwa/icon-192.png', '/pwa/icon-512.png', '/pwa/icon-180.png', '/manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('midnight-launch-') && name !== VERSION) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const asset = !url.search && assets.includes(url.pathname);
  if (!asset && (req.mode !== 'navigate' || url.pathname.startsWith('/api/'))) return;
  event.respondWith(fetch(req).catch(async () => {
    const cache = await caches.open(VERSION);
    return (await cache.match(asset ? url.pathname : LAUNCH)) || Response.error();
  }));
});
