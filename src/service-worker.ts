/// <reference lib="webworker" />
/* eslint-disable no-restricted-globals */

// Offline support. react-scripts build compiles this file with Workbox's InjectManifest,
// replacing self.__WB_MANIFEST with every hashed JS/CSS/font file plus index.html.
// It is not used by `yarn start`.

import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope;

const PUBLIC_URL = process.env.PUBLIC_URL;

clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

// Every in-app URL (/, /dungeon/<slug>) is the same single-page app.
const FILE_EXTENSION = /\/[^/?]+\.[^/]+$/;
registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') return false;
    if (url.pathname.startsWith('/_')) return false; // Vercel analytics and other platform paths
    if (FILE_EXTENSION.test(url.pathname)) return false;
    return true;
  },
  createHandlerBoundToURL(`${PUBLIC_URL}/index.html`),
);

// Files from public/ (icons, manifest) have no content hash, so Workbox can't precache
// them by revision. Serve them from cache and refresh them in the background.
const STATIC_CACHE = 'static-files';
const STATIC_FILES = [
  'manifest.json',
  'favicon.ico',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'apple-touch-icon.png',
  'android-chrome-192x192.png',
  'android-chrome-512x512.png',
].map((file) => `${PUBLIC_URL}/${file}`);

registerRoute(
  ({ url, request }) =>
    url.origin === self.location.origin &&
    request.mode !== 'navigate' &&
    STATIC_FILES.includes(url.pathname),
  new StaleWhileRevalidate({
    cacheName: STATIC_CACHE,
    plugins: [new ExpirationPlugin({ maxEntries: 20 })],
  }),
);

// The first visit fetched these before the worker was in control, so fetch them again
// now; otherwise an offline launch from the home screen would have no icon or manifest.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_FILES))
      .catch(() => undefined), // icons are nice to have; never block installing over them
  );
});

// The page asks a waiting worker to take over when the player taps "Reload".
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
