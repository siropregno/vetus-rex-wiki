// Cómo GitHub Pages encuentra el archivo de una dirección, para revisar out/ antes de publicar
// (scripts/postbuild.mjs) y para servirlo igual en local (scripts/serve.mjs). Puro.
//
//   /objetos/long_sword_iron   -> objetos/long_sword_iron.html (o el archivo exacto, o .../index.html)
//   /objetos/                  -> objetos/index.html
//   /                          -> index.html
// Lo que no encuentra: 404.html.

/** La ruta de una dirección ("/objetos/x?y#z" -> "objetos/x"), sin decodificar a medias. */
export function pathOf(url) {
  const clean = url.split('#')[0].split('?')[0]
  return decodeURIComponent(clean)
}

/**
 * El archivo (relativo a out/, con "/") que sirve esa dirección, o null.
 * files: Set con todos los archivos de out/.
 */
export function resolveFile(files, url) {
  const p = pathOf(url)
  if (!p.startsWith('/')) return null
  const rel = p.slice(1)
  if (rel === '' || rel.endsWith('/')) {
    const index = `${rel}index.html`
    return files.has(index) ? index : null
  }
  if (files.has(rel)) return rel
  if (files.has(`${rel}.html`)) return `${rel}.html`
  if (files.has(`${rel}/index.html`)) return `${rel}/index.html`
  return null
}

/** Las direcciones que tenía la wiki con VitePress, desde las páginas Markdown que escribe el exportador. */
export function legacyUrls(mdFiles) {
  const urls = []
  for (const f of mdFiles) {
    const m = /^(es|en)\/(.+)\.md$/.exec(f)
    if (!m) continue
    const base = m[1] === 'es' ? '/' : '/en/'
    const rest = m[2] === 'index' ? '' : m[2].endsWith('/index') ? m[2].slice(0, -'index'.length) : m[2]
    urls.push(base + rest)
  }
  return urls
}

/** Los href y src internos ("/...") de un HTML. */
export function internalLinks(html) {
  const out = []
  for (const m of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
    const url = m[1].replace(/&amp;/g, '&')
    if (url.startsWith('//')) continue
    out.push(url)
  }
  return out
}
