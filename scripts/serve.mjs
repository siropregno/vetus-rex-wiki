// npm run preview: sirve out/ como GitHub Pages (mismas reglas: scripts/ghpages.mjs), en
// http://localhost:4173. PORT=xxxx para otro puerto.
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveFile } from './ghpages.mjs'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out')
const PORT = Number(process.env.PORT ?? 4173)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

function walk(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')]
  })
}

export function start(port = PORT) {
  const server = createServer((req, res) => {
    // se relee en cada pedido: después de otro `npm run build` no hay que reiniciar
    const files = new Set(walk(OUT))
    const file = resolveFile(files, req.url ?? '/')
    const status = file ? 200 : 404
    const served = file ?? '404.html'
    res.writeHead(status, { 'content-type': TYPES[path.extname(served)] ?? 'application/octet-stream' })
    res.end(readFileSync(path.join(OUT, served)))
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, () => resolve(server))
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await start()
  console.log(`out/ como en GitHub Pages: http://localhost:${PORT}`)
}
