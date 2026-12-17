// Después de `next build` (npm run build): deja out/ listo para GitHub Pages y lo revisa.
//
// 1. Saca lo de la navegación del lado del cliente de Next (*.txt y __next.*): el sitio usa
//    enlaces comunes, cada HTML trae lo suyo. Además, una carpeta objetos/long_sword_iron/ al
//    lado de objetos/long_sword_iron.html confundiría a GitHub Pages.
// 2. Copia objetos.html -> objetos/index.html (y en.html -> en/index.html...): /objetos/ con
//    barra, como con VitePress, sigue andando.
// 3. Falla si:
//    - alguna dirección de la wiki vieja (una por página Markdown de generado/) no existe,
//    - algún enlace o imagen interno ("/...") de cualquier página no existe,
//    - alguna dirección del sitemap no existe, o falta 404.html.
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { internalLinks, legacyUrls, resolveFile } from './ghpages.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'out')

function walk(dir, base = dir) {
  const out = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    const rel = path.relative(base, full).split(path.sep).join('/')
    if (e.isDirectory()) out.push(rel + '/', ...walk(full, base))
    else out.push(rel)
  }
  return out
}

if (!existsSync(OUT)) {
  console.error('postbuild: no hay out/ (¿falló next build?)')
  process.exit(1)
}

// 1. lo de la navegación del cliente
let removed = 0
for (const rel of walk(OUT).reverse()) {
  const name = rel.replace(/\/$/, '').split('/').pop()
  const full = path.join(OUT, rel)
  if (!existsSync(full)) continue
  const isRsc = name.startsWith('__next.') || (rel.endsWith('.txt') && existsSync(full.replace(/\.txt$/, '.html')))
  if (isRsc) {
    rmSync(full, { recursive: true, force: true })
    removed++
  } else if (rel.endsWith('/') && readdirSync(full).length === 0) {
    rmSync(full, { recursive: true })
  }
}

// 2. índices con barra
let copied = 0
for (const rel of walk(OUT)) {
  if (!rel.endsWith('.html') || rel.endsWith('/index.html') || rel === 'index.html') continue
  const dir = path.join(OUT, rel.slice(0, -'.html'.length))
  if (existsSync(dir) && statSync(dir).isDirectory() && !existsSync(path.join(dir, 'index.html'))) {
    copyFileSync(path.join(OUT, rel), path.join(dir, 'index.html'))
    copied++
  }
}

// 3. revisión
const files = new Set(walk(OUT).filter((f) => !f.endsWith('/')))
const problems = []

const md = walk(path.join(ROOT, 'generado')).filter((f) => f.endsWith('.md'))
const legacy = legacyUrls(md)
for (const url of legacy) if (!resolveFile(files, url)) problems.push(`dirección de la wiki vieja sin página: ${url}`)

const html = [...files].filter((f) => f.endsWith('.html'))
let links = 0
for (const f of html) {
  const seen = new Set()
  for (const url of internalLinks(readFileSync(path.join(OUT, f), 'utf-8'))) {
    if (seen.has(url)) continue
    seen.add(url)
    links++
    if (!resolveFile(files, url)) problems.push(`${f}: enlace roto ${url}`)
  }
}

const sitemap = existsSync(path.join(OUT, 'sitemap.xml')) ? readFileSync(path.join(OUT, 'sitemap.xml'), 'utf-8') : ''
const sitemapUrls = [...sitemap.matchAll(/<loc>https:\/\/wiki\.vetusrex\.online([^<]*)<\/loc>/g)].map((m) => m[1] || '/')
if (sitemapUrls.length === 0) problems.push('sitemap.xml vacío o ausente')
for (const url of sitemapUrls) if (!resolveFile(files, url)) problems.push(`sitemap: ${url} no existe`)
if (!files.has('404.html')) problems.push('falta 404.html')

if (problems.length) {
  console.error(`postbuild: ${problems.length} problema(s):\n` + problems.slice(0, 60).map((p) => `  - ${p}`).join('\n'))
  process.exit(1)
}
console.log(
  `postbuild: ${html.length} páginas HTML, ${links} enlaces internos y ${legacy.length} direcciones de la wiki vieja revisados; ` +
    `${sitemapUrls.length} en el sitemap. Sacados ${removed} archivos de navegación del cliente, ${copied} índices con barra.`,
)
