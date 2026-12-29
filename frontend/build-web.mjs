import { cp, readdir, readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

// 只有独立网页版需要缓存。桌面版直接读 Go 内嵌的资源。
const web = '../bin/web'
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(item => item.isFile())
  .map(item => (item.parentPath + '/' + item.name).replaceAll('\\', '/').replace(/^dist\//, ''))
await cp('dist', web, { recursive: true })
const html = await readFile('dist/index.html', 'utf8')
await writeFile(web + '/index.html', html.replace('</head>', `  <link rel="manifest" href="/academy.webmanifest" />
    <meta name="theme-color" content="#daf3ff" />
    <script src="/offline.js" defer></script>
  </head>`))
await writeFile(web + '/academy.webmanifest', JSON.stringify({
  name: '奇幻学园', short_name: '奇幻学园', start_url: '/', display: 'standalone',
  lang: 'zh-CN', background_color: '#daf3ff', theme_color: '#daf3ff',
  icons: [{ src: '/academy.svg', sizes: 'any', type: 'image/svg+xml' }],
}))
await writeFile(web + '/academy.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="27" fill="#afe5ef"/>
  <ellipse cx="64" cy="86" rx="51" ry="23" fill="#ffe2a2"/>
  <ellipse cx="64" cy="78" rx="47" ry="20" fill="#7bbf75"/>
  <path d="M64 16 76 41 104 45 84 65 89 93 64 80 39 93 44 65 24 45 52 41Z" fill="#ffce46" stroke="#995226" stroke-width="5" stroke-linejoin="round"/>
</svg>`)
await writeFile(web + '/offline.js', `if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(error => console.warn('离线资源未保存', error))
}`)
files.push('offline.js', 'academy.webmanifest', 'academy.svg')
await writeFile(web + '/sw.js', `const version = 'fantasy-academy-${randomUUID()}'
const resources = ${JSON.stringify(files.map(file => '/' + file))}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(resources)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('fantasy-academy-') && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (url.origin !== self.location.origin || event.request.method !== 'GET' || !resources.includes(path)) return
  event.respondWith(caches.open(version).then(async cache => await cache.match(path) || fetch(event.request)))
})`)
