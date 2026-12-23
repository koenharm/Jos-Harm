// Firebase Cloud Messaging — ontvangt pushberichten terwijl de app dicht is
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyAlBj9lTKbI6I1Cl4HTGIVS9A5hiCzPQ14",
  databaseURL: "https://jos-harm-werkplaats-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "jos-harm-werkplaats",
  messagingSenderId: "125238066819",
  appId: "1:125238066819:web:942b468c85591691cc65b6"
});
try {
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const title = (payload.data && payload.data.title) || (payload.notification && payload.notification.title) || 'Werkplaats';
    const body = (payload.data && payload.data.body) || (payload.notification && payload.notification.body) || '';
    self.registration.showNotification(title, { body, icon: './icon-192.png', badge: './icon-192.png' });
  });
} catch (e) { /* messaging niet beschikbaar */ }

const CACHE_NAME = 'werkplaats-v107';
// Haardfoto's: één keer ophalen en bewaren, ook na een nieuwe versie van de app.
const FOTO_CACHE = 'haardfotos';
const APP_SHELL = ['./', './index.html', './manifest.json', './calculatie.html', './calculatie-manifest.json', './klussen.html', './klussen-manifest.json', './klussen-192.png', './icon-192.png', './icon-512.png', './assets/front-gas-wide3.jpg', './assets/front-hout-wide.jpg', './assets/front-bio-wide.jpg', './assets/front-elek-wide.jpg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== FOTO_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
      const existing = clientsArr.find((c) => c.url.includes('index.html'));
      if (existing) return existing.focus();
      return self.clients.openWindow('./index.html');
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && /\/fotos\/.+\.webp$/.test(url.pathname)) {
    event.respondWith(caches.open(FOTO_CACHE).then((cache) => cache.match(event.request).then((hit) => hit ||
      fetch(event.request).then((response) => {
        if (response.ok) cache.put(event.request, response.clone()).catch(() => {});
        return response;
      }))));
    return;
  }
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
