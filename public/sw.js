// Früher lief an dieser Adresse eine andere App mit eigenem Offline-Speicher. Dieses Skript räumt ihn auf, meldet sich ab und öffnet das Spiel.
// Der Speicher des Spiels (npd-…) bleibt, es hat unter drift/ seinen eigenen Service Worker.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^workbox-|^wetter$|^orte$/.test(k)) await caches.delete(k);
  await self.clients.claim(); const home = new URL('./', self.registration.scope).href, open = await self.clients.matchAll({ type: 'window' });
  await self.registration.unregister(); for (const w of open) if (w.url.startsWith(home) && !w.url.startsWith(home + 'drift/')) w.navigate(home + 'drift/').catch(() => {});
})()));
