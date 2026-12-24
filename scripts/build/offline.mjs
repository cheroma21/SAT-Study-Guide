// Makes a web build installable and able to open without a connection: app.webmanifest, icon-512.png and sw.js.
//   node scripts/build/offline.mjs dist/sat       (last step of a build, when the files have their final names)
import { createHash } from 'node:crypto'
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
const dir = process.argv[2], id = basename(dir)
const APP = { sat: ['Lodestar', 'Practice for the digital SAT'], mathcounts: ['Numera', 'Practice for MathCounts'] }[id]
if (!APP) throw new Error('usage: node scripts/build/offline.mjs dist/sat|dist/mathcounts')

copyFileSync(`editions/${id}/icons/512x512.png`, join(dir, 'icon-512.png'))
writeFileSync(join(dir, 'app.webmanifest'), JSON.stringify({
  id: './', start_url: './', scope: './', name: APP[0], short_name: APP[0], description: APP[1], lang: 'en', display: 'standalone',
  background_color: '#f5f5f5', theme_color: '#f5f5f5',
  icons: [{ src: 'icon.png', sizes: '256x256', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
}))

const files = ['index.html', 'app.webmanifest', 'icon.png', 'icon-512.png', 'licenses.txt', ...readdirSync(join(dir, 'a')).sort().map((f) => `a/${f}`)]
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync(join(dir, f)))
const cache = `study-${id}-${hash.digest('hex').slice(0, 12)}`

// Every version has its own cache and is served whole, so files of two versions never mix.
writeFileSync(join(dir, 'sw.js'), `const CACHE = ${JSON.stringify(cache)}, PREFIX = ${JSON.stringify(`study-${id}-`)}
const FILES = ${JSON.stringify(files)}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('message', (e) => { if (e.data === 'start') self.skipWaiting() })
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), scope = self.registration.scope
  if (e.request.method !== 'GET' || !url.href.startsWith(scope)) return
  const file = e.request.mode === 'navigate' && url.origin + url.pathname === scope ? 'index.html' : url.href.slice(scope.length).split(/[?#]/)[0]
  if (!FILES.includes(file)) return
  e.respondWith(caches.open(CACHE).then((c) => c.match(new URL(file, scope).href)).then((r) => r || fetch(e.request)))
})
`)
console.log(`${dir}: ${cache}, ${files.length} files kept for offline use`)
