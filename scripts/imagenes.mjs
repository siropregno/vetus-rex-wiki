// Qué captura va en qué página: la regla de imagenes/ (ver imagenes/LEEME.md). Puro, sin
// disco: lo usa scripts/assets.mjs y lo prueba tests/imagenes.test.ts.
//
//   imagenes/<carpeta>/<id>.<ext>      la imagen principal de esa página (va en la ficha)
//   imagenes/<carpeta>/<id>-<n>.<ext>  más imágenes de la misma página (van a la galería), n >= 2
//   imagenes/galeria.json              opcional: texto al pie, y una imagen en varias páginas
//                                      (por ejemplo un conjunto de armadura en cada pieza)
//
// <carpeta> es la de la dirección en español (objetos, criaturas, zonas, misiones, recetas,
// personajes) y <id> el de la página: /criaturas/spider_matriarch -> criaturas/spider_matriarch.jpg

/**
 * @typedef {{ es: string, en: string }} Caption
 * @typedef {{ key: string, order: number }} Target
 * @typedef {{ file: string, out: string, targets: Target[], caption: Caption | null }} PlannedImage
 * @typedef {{ order: number, src: string, medium: string, width: number, height: number, caption: Caption | null }} IndexedShot
 * @typedef {Record<string, string>} Folders  carpeta en español -> sección ({objetos: items})
 * @typedef {Record<string, Set<string>>} Ids  sección -> ids de sus páginas
 */

export const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']
export const MANIFEST = 'galeria.json'

/** Archivos que no son imágenes de la wiki (la guía, el manifiesto, los ocultos). @param {string} file */
export function ignored(file) {
  const base = file.split('/').pop() ?? ''
  return base.startsWith('.') || base.toLowerCase().endsWith('.md') || file === MANIFEST
}

/** @param {string} file */
function ext(file) {
  const dot = file.lastIndexOf('.')
  return dot < 0 ? '' : file.slice(dot).toLowerCase()
}

/** @param {string} file */
function stem(file) {
  const dot = file.lastIndexOf('.')
  return dot < 0 ? file : file.slice(0, dot)
}

/**
 * La página de un archivo por su nombre: "criaturas/spider_matriarch-2.jpg" ->
 * {target: "creatures/spider_matriarch", order: 2}. null si el nombre no sigue la regla.
 * El nombre entero gana: una zona "cave-ruins" no se lee como "cave" número "ruins".
 * @param {string} file
 * @param {Folders} folders
 * @param {Ids} ids
 * @returns {{ target: string, order: number } | null}
 */
export function targetOf(file, folders, ids) {
  const parts = file.split('/')
  if (parts.length !== 2) return null
  const section = folders[parts[0]]
  if (!section) return null
  const name = stem(parts[1])
  if (ids[section]?.has(name)) return { target: `${section}/${name}`, order: 1 }
  const m = /^(.+)-(\d+)$/.exec(name)
  if (m && ids[section]?.has(m[1]) && Number(m[2]) >= 2) return { target: `${section}/${m[1]}`, order: Number(m[2]) }
  return null
}

/**
 * "objetos/plate_helmet_bronze" (como en galeria.json) -> "items/plate_helmet_bronze"; null si no existe.
 * @param {unknown} page
 * @param {Folders} folders
 * @param {Ids} ids
 * @returns {string | null}
 */
export function pageKey(page, folders, ids) {
  const parts = String(page).split('/')
  if (parts.length !== 2) return null
  const section = folders[parts[0]]
  return section && ids[section]?.has(parts[1]) ? `${section}/${parts[1]}` : null
}

/**
 * El plan: cada imagen, dónde se escribe (sin extensión) y en qué páginas va.
 * files: rutas dentro de imagenes/ con "/", manifest: galeria.json leído (o {}),
 * folders: {objetos: "items", ...}, ids: {items: Set, ...}.
 * Devuelve {images: [{file, out, targets: [{key, order}], caption}], errors: [texto]}.
 * @param {{ files: string[], manifest: unknown, folders: Folders, ids: Ids }} args
 * @returns {{ images: PlannedImage[], errors: string[] }}
 */
export function plan({ files, manifest: raw, folders, ids }) {
  /** @type {string[]} */
  const errors = []
  /** @type {PlannedImage[]} */
  const images = []
  /** @type {Record<string, any>} */
  let manifest = /** @type {any} */ (raw)
  const present = new Set(files)
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
    errors.push(`${MANIFEST}: tiene que ser un objeto {"carpeta/archivo.jpg": {...}}`)
    manifest = {}
  }
  for (const [file, entry] of Object.entries(manifest)) {
    if (!present.has(file)) errors.push(`${MANIFEST}: "${file}" no está en imagenes/`)
    if (entry === null || typeof entry !== 'object') {
      errors.push(`${MANIFEST}: "${file}" tiene que ser un objeto con "paginas" y/o "texto"`)
      continue
    }
    for (const page of entry.paginas ?? []) {
      if (!pageKey(page, folders, ids)) errors.push(`${MANIFEST}: "${file}" va en "${page}", que no es una página de la wiki`)
    }
    const texto = entry.texto
    if (texto !== undefined && (typeof texto !== 'object' || typeof texto.es !== 'string' || typeof texto.en !== 'string')) {
      errors.push(`${MANIFEST}: el "texto" de "${file}" tiene que ser {"es": "...", "en": "..."}`)
    }
  }
  const sorted = [...files].sort()
  const outs = new Map()
  sorted.forEach((file, index) => {
    if (ignored(file)) return
    if (!EXTENSIONS.includes(ext(file))) {
      errors.push(`${file}: solo van imágenes ${EXTENSIONS.join(', ')}`)
      return
    }
    const entry = manifest[file] ?? {}
    /** @type {Target[]} */
    const targets = []
    const own = targetOf(file, folders, ids)
    if (own) targets.push({ key: own.target, order: own.order })
    for (const page of entry.paginas ?? []) {
      const key = pageKey(page, folders, ids)
      if (key && !targets.some((t) => t.key === key)) targets.push({ key, order: 1000 + index })
    }
    if (targets.length === 0) {
      errors.push(
        `${file}: no sé en qué página va. Nombralo <carpeta>/<id>.jpg (por ejemplo criaturas/spider_matriarch.jpg) o ponelo en ${MANIFEST} con "paginas"`,
      )
      return
    }
    const out = stem(file).toLowerCase()
    if (outs.has(out)) {
      errors.push(`${file}: choca con ${outs.get(out)} (mismo nombre con otra extensión)`)
      return
    }
    outs.set(out, file)
    images.push({ file, out, targets, caption: entry.texto ?? null })
  })
  return { images, errors }
}

/**
 * El índice que lee el sitio: {"creatures/spider_matriarch": [imagen, ...]}, la principal primero.
 * @param {PlannedImage[]} images
 * @param {Record<string, { width: number, height: number }>} sizes
 * @returns {Record<string, IndexedShot[]>}
 */
export function index(images, sizes) {
  /** @type {Record<string, IndexedShot[]>} */
  const byKey = {}
  for (const img of images) {
    const size = sizes[img.out]
    for (const t of img.targets) {
      ;(byKey[t.key] ??= []).push({
        order: t.order,
        src: `/img/${img.out}.webp`,
        medium: `/img/${img.out}.m.webp`,
        width: size?.width ?? 0,
        height: size?.height ?? 0,
        caption: img.caption,
      })
    }
  }
  for (const list of Object.values(byKey)) list.sort((a, b) => a.order - b.order)
  return byKey
}
