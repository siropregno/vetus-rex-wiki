// Prepara public/ antes de `next dev` y `next build` (npm run assets):
//
//   generado/iconos/*      -> public/iconos/      íconos de los objetos (los exporta el juego)
//   generado/datos/*.json  -> public/datos/       los datos del juego, para quien los quiera usar
//   imagenes/**            -> public/img/**.webp  capturas, achicadas a WebP (grande y mediana)
//                             public/img/indice.json  qué imagen va en qué página
//   modelos/m/*            -> public/modelos/m/*  los modelos 3D, si están (scripts/modelos.mjs);
//                             el manifiesto no se publica (ver copyModels)
//
// Falla (sale con 1) si una captura no sigue la regla de imagenes/LEEME.md: así un nombre mal
// escrito no se pierde en silencio. Las capturas ya convertidas y sin cambios no se rehacen.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { MANIFEST, index, plan } from './imagenes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const GEN = path.join(ROOT, 'generado')
const SRC = path.join(ROOT, 'imagenes')
const PUB = path.join(ROOT, 'public')
const OUT = path.join(PUB, 'img')

/** Ancho máximo de la imagen grande (la que se abre al hacer clic) y de la mediana (fichas, galería). */
const LARGE = 1920
const MEDIUM = 640

function listFiles(dir, base = dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full, base))
    else out.push(path.relative(base, full).split(path.sep).join('/'))
  }
  return out
}

// Sincroniza archivo por archivo en vez de borrar la carpeta entera: en Windows, borrar una
// carpeta que `next dev` (u otro proceso) está mirando falla con EPERM.
function copyGenerated() {
  for (const [from, to] of [
    ['iconos', 'iconos'],
    ['datos', 'datos'],
  ]) {
    const src = path.join(GEN, from)
    const dst = path.join(PUB, to)
    if (!existsSync(src)) throw new Error(`falta generado/${from}: corré el exportador del juego (ver LEEME.md)`)
    const wanted = new Set(listFiles(src))
    for (const file of listFiles(dst)) {
      if (!wanted.has(file)) rmSync(path.join(dst, file), { force: true, maxRetries: 5, retryDelay: 100 })
    }
    cpSync(src, dst, { recursive: true, force: true })
  }
}

// Los modelos 3D son opcionales: sin modelos/ la wiki no muestra "Ver en 3D" (lib/modelos.ts).
// Con MODELOS_URL se bajan de otro lado y no se copian (ver LEEME.md, "Modelos 3D").
// Solo los archivos (m/*), nunca modelos/manifest.json: dice qué archivo es qué objeto y el
// navegador no lo necesita (cada página trae sus direcciones). Publicarlo deshace la ventaja de
// los nombres por hash.
function copyModels() {
  const src = path.join(ROOT, 'modelos', 'm')
  const dst = path.join(PUB, 'modelos')
  const wanted = new Set(existsSync(src) && !process.env.MODELOS_URL ? listFiles(src).map((f) => `m/${f}`) : [])
  for (const file of listFiles(dst)) {
    if (!wanted.has(file)) rmSync(path.join(dst, file), { force: true, maxRetries: 5, retryDelay: 100 })
  }
  if (wanted.size) cpSync(src, path.join(dst, 'm'), { recursive: true, force: true })
  return wanted.size
}

function modelIds() {
  const m = JSON.parse(readFileSync(path.join(GEN, 'datos', 'es.json'), 'utf-8'))
  const folders = {}
  const ids = {}
  for (const section of ['items', 'creatures', 'zones', 'quests', 'recipes', 'npcs']) {
    folders[m.sections[section]] = section
    ids[section] = new Set(Object.keys(m[section]))
  }
  return { folders, ids }
}

async function convert(file, out) {
  const src = path.join(SRC, file)
  const large = path.join(OUT, `${out}.webp`)
  const medium = path.join(OUT, `${out}.m.webp`)
  mkdirSync(path.dirname(large), { recursive: true })
  const fresh = existsSync(large) && existsSync(medium) && statSync(large).mtimeMs >= statSync(src).mtimeMs
  if (!fresh) {
    await sharp(src).rotate().resize({ width: LARGE, withoutEnlargement: true }).webp({ quality: 84 }).toFile(large)
    await sharp(src).rotate().resize({ width: MEDIUM, withoutEnlargement: true }).webp({ quality: 80 }).toFile(medium)
  }
  const meta = await sharp(large).metadata()
  return { width: meta.width ?? 0, height: meta.height ?? 0, converted: !fresh }
}

async function images() {
  const { folders, ids } = modelIds()
  const manifestPath = path.join(SRC, MANIFEST)
  let manifest = {}
  if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
    } catch (e) {
      return { errors: [`${MANIFEST}: no es JSON válido (${e.message})`] }
    }
  }
  const { images: list, errors } = plan({ files: listFiles(SRC), manifest, folders, ids })
  if (errors.length) return { errors }

  const sizes = {}
  let converted = 0
  const keep = new Set()
  for (const img of list) {
    const r = await convert(img.file, img.out)
    sizes[img.out] = r
    if (r.converted) converted++
    keep.add(`${img.out}.webp`)
    keep.add(`${img.out}.m.webp`)
  }
  // lo que quedó de capturas que ya no están
  for (const file of listFiles(OUT)) {
    if (file !== 'indice.json' && !keep.has(file)) rmSync(path.join(OUT, file))
  }
  if (existsSync(OUT)) {
    for (const entry of readdirSync(OUT, { withFileTypes: true })) {
      const dir = path.join(OUT, entry.name)
      if (entry.isDirectory() && readdirSync(dir).length === 0) rmSync(dir, { recursive: true })
    }
  }
  mkdirSync(OUT, { recursive: true })
  writeFileSync(path.join(OUT, 'indice.json'), JSON.stringify(index(list, sizes), null, 1) + '\n')
  return { errors: [], count: list.length, converted }
}

copyGenerated()
const models = copyModels()
const r = await images()
if (r.errors.length) {
  console.error(`assets: ${r.errors.length} problema(s) en imagenes/:\n` + r.errors.map((e) => `  - ${e}`).join('\n'))
  process.exit(1)
}
console.log(
  `assets: íconos y datos copiados; ${r.count} captura(s) (${r.converted} convertida(s) ahora); ` +
    (models ? `${models} archivo(s) de modelos 3D` : 'sin modelos 3D'),
)
