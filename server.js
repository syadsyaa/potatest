// Local development only. Serve the same static directory that goes to a host.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const root = new URL('./public/', import.meta.url)
const types = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  txt: 'text/plain',
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = req.url.split('?')[0].slice(1) || 'index.html'
  const url = new URL('./' + path, root)
  const type = types[path.split('.').pop()]
  const data =
    type && url.href.startsWith(root.href)
      ? await readFile(url).catch(() => null)
      : null
  if (!data) {
    res.writeHead(404)
    res.end('Not found')
    return
  }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(data)
}).listen(port, '127.0.0.1', () =>
  console.log('PotaTest • http://127.0.0.1:' + port),
)
