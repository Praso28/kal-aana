// Lets the app open inside a bank branch with a weak or missing signal.
// lib/offline.ts decides what is saved. This file only answers from it.
const CACHE = 'kal-aana'
const PATIENCE_MS = 3000

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // Build files have a new name whenever their content changes, so a saved one is always right.
  if (url.pathname.startsWith('/_next/static/')) event.respondWith(savedFirst(request))
  else if (request.mode === 'navigate') event.respondWith(networkFirst(request, url.pathname))
  else if (url.pathname.startsWith('/audio/')) event.respondWith(networkFirst(request, request))
})

const saved = async key => (await caches.open(CACHE)).match(key)

async function savedFirst(request) {
  return (await saved(request)) ?? fetch(request)
}

/** Uses the network unless it fails, errors or keeps the user waiting while there is a saved copy. */
async function networkFirst(request, key) {
  const network = fetch(request)
  const patience = new Promise(resolve => setTimeout(resolve, PATIENCE_MS))
  const response = await Promise.race([network, patience]).catch(() => undefined)
  if (response && response.status < 500) return response
  return (await saved(key)) ?? response ?? network
}
