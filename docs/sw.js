const cacheName = 'szte-gradebook-v1'
const root = self.registration.scope
const assets = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)))
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  const path = request.url.split('?')[0]
  const key = path === root + 'index.html' ? root : path
  if (request.method !== 'GET' || !assets.some(asset => new URL(asset, root).href === key)) return
  // Prefer current grades UI online and keep a local copy for offline launches.
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(request)
      if (response.ok) await cache.put(key, response.clone()).catch(() => {})
      return response
    } catch {
      return (await cache.match(key)) || Response.error()
    }
  })())
})
