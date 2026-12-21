// Service Worker for NasDem Digital Sulut PWA
const CACHE_NAME = 'nasdem-sulut-v8';
const PRECACHE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/manifest.webmanifest?v=8',
  '/icons/icon-192.png',
  '/icons/icon-192.png?v=8',
  '/icons/icon-512.png',
  '/icons/icon-512.png?v=8',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-192.png?v=8',
  '/icons/icon-maskable-512.png',
  '/icons/icon-maskable-512.png?v=8',
  '/icons/badge-96.png',
  '/icons/apple-touch-icon.png',
  '/icons/apple-touch-icon.png?v=8',
  '/icons/favicon-32x32.png',
  '/icons/favicon-16x16.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('Precache partial warning:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Jangan sentuh di localhost atau lingkungan pengembangan agar live-reload bekerja instan
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return;
  }

  // Jangan sentuh API request atau auth (selalu network langsung)
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.includes('/auth') ||
    url.hostname.includes('supabase')
  ) {
    return;
  }

  // Navigasi halaman HTML: Network First dengan fallback cache
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match('/') || caches.match(event.request);
      })
    );
    return;
  }

  // Aset statis, icon & bundle Vite ber-hash (/assets/*): Cache First agar cold-start PWA instan
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ico')
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
  }
});

// Web Push Notification (berjalan meskipun PWA / browser sedang ditutup)
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json() || {};
    } catch {
      payload = { body: event.data.text() || '' };
    }
  }

  const title = payload.title || 'Pesan Baru · NasDem Sulut';
  const body = payload.body || 'Ada pesan baru masuk di kotak pesan Anda.';
  const tag = payload.tag || 'nasdem-chat-notif';
  const targetUrl = payload.url || '/?openChat=1';

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const hasVisibleClient = windowClients.some(
        (c) => c.visibilityState === 'visible' && c.focused
      );
      if (hasVisibleClient) {
        return;
      }

      await self.registration.showNotification(title, {
        body,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag,
        renotify: true,
        silent: false,
        vibrate: [200, 100, 200],
        timestamp: Date.now(),
        data: {
          url: targetUrl,
          threadId: payload.threadId || '',
          peerId: payload.peerId || '',
        },
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const targetUrl = notifData.url || '/?openChat=1';

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        try {
          if (client.url.startsWith(self.location.origin) && 'focus' in client) {
            await client.focus();
            client.postMessage({
              type: 'OPEN_CHAT_NOTIFICATION',
              threadId: notifData.threadId || '',
              peerId: notifData.peerId || '',
            });
            return;
          }
        } catch {
          /* lanjut buka window baru bila gagal fokus */
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

