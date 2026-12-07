// Self-unregistering cleanup Service Worker to remove stale registrations and caches
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
        await self.registration.unregister();
        const clientsList = await self.clients.matchAll({ type: 'window' });
        for (const client of clientsList) {
          client.navigate(client.url);
        }
      } catch {
        // ignore cleanup errors
      }
    })()
  );
});
