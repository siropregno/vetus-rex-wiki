// Empaqueta para la web los modelos 3D que exporta el juego (tools/wiki_models.gd):
//
//   npm run modelos -- <carpeta del exportador>      (o node scripts/modelos.mjs <carpeta> [salida])
//
// Lo que sale es lo que usan los botones "Ver en 3D": modelos/manifest.json (va a git: qué páginas
// tienen modelo) y modelos/m/* (los archivos: van al bucket de R2 con npm run modelos:subir; en
// local, scripts/assets.mjs los copia a public/modelos/m/). Ver LEEME.md, "Modelos 3D".
//
// - Solo las animaciones que muestra la wiki.
// - Sin metadatos ni nombres internos (generador, mallas, materiales, huesos): los nodos pasan a
//   n0, n1… (three.js engancha cada pista de animación a su nodo por nombre, así que hace falta
//   alguno); quedan los de los enganches (…_container) y los de las animaciones.
// - El aviso de derechos adentro de cada archivo (asset.copyright).
// - Comprimido: dedup + weld + resample + quantize + meshopt (lo descomprime el visor).
// - Cada archivo se llama como el hash de su contenido: la dirección no dice qué es ni deja
//   adivinar las demás.
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, quantize, resample, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const [, , inDir, outArg] = process.argv
if (!inDir || !existsSync(path.join(inDir, 'manifest.json'))) {
  console.error('uso: node scripts/modelos.mjs <carpeta que escribió tools/wiki_models.gd> [salida]')
  process.exit(1)
}
const outDir = outArg ?? 'modelos'
const COPYRIGHT = '© Vetus Rex. Todos los derechos reservados. Solo para ver en wiki.vetusrex.online.'
const BODY_ANIMS = ['idle', 'idle_combat', 'idle_combat_twohands', 'idle_combat_bow', 'attack', 'attack_stab',
  'attack_twohands', 'attack_bow', 'cast', 'runfront', 'get_hit', 'jump']
const MOB_ANIMS = ['idle', 'walk', 'attack', 'get_hit', 'dies']

await MeshoptEncoder.ready
await MeshoptDecoder.ready
// Solo errores: Godot marca cada archivo con su extensión GODOT_single_root, que acá se descarta
// (mejor: no dice con qué motor se hizo) y avisaría una vez por archivo.
const io = new NodeIO()
  .setLogger(new Logger(Logger.Verbosity.ERROR))
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

const raw = JSON.parse(readFileSync(path.join(inDir, 'manifest.json'), 'utf-8'))
mkdirSync(path.join(outDir, 'm'), { recursive: true })
const done = new Map()
const written = new Set()

function save(bytes, ext) {
  const name = `m/${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${ext}`
  writeFileSync(path.join(outDir, name), bytes)
  written.add(name)
  return name
}

async function glb(rel, keepAnims) {
  if (!rel) return rel
  if (done.has(rel)) return done.get(rel)
  const doc = await io.read(path.join(inDir, rel))
  const root = doc.getRoot()
  if (keepAnims) for (const a of root.listAnimations()) if (!keepAnims.includes(a.getName())) a.dispose()
  root.listNodes().forEach((n, i) => {
    if (!n.getName().endsWith('_container')) n.setName(`n${i}`)
    n.setExtras({})
  })
  for (const list of [root.listMeshes(), root.listMaterials(), root.listTextures(), root.listSkins(), root.listAccessors(), root.listBuffers(), root.listScenes()]) {
    for (const x of list) {
      x.setName('')
      x.setExtras({})
    }
  }
  for (const t of root.listTextures()) t.setURI('')
  const asset = root.getAsset()
  asset.generator = 'Vetus Rex wiki'
  asset.copyright = COPYRIGHT
  asset.extras = {}
  // keepAttributes: el cuerpo tiene materiales sin textura (los pinta el visor) y prune le sacaría
  // las UV; dedup sin MATERIAL: pecho, guantes y piernas son tres materiales iguales que el visor
  // pinta por separado.
  await doc.transform(
    prune({ keepLeaves: true, keepAttributes: true }),
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }),
    weld(),
    resample(),
    quantize(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  )
  const name = save(await io.writeBinary(doc), 'glb')
  done.set(rel, name)
  return name
}

function tex(rel) {
  if (!rel) return rel
  if (!done.has(rel)) done.set(rel, save(readFileSync(path.join(inDir, rel)), 'webp'))
  return done.get(rel)
}

// El manifiesto de la wiki: por id, sin nombres (la wiki ya los tiene en los dos idiomas).
const out = { version: raw.version ?? 1, items: {}, creatures: {}, npcs: {}, character: null }
for (const it of raw.items) {
  // slot vacío: no se equipa (lo que se recolecta, como se ve en el mundo); la wiki lo muestra solo
  const e = { slot: it.slot, weapon_type: it.weapon_type, two_handed: !!it.two_handed }
  if (it.model) e.model = await glb(it.model)
  if (it.texture) Object.assign(e, { texture: tex(it.texture), surface: it.surface })
  if (it.glow) e.glow = it.glow
  if (e.model || e.texture) out.items[it.id] = e
}
for (const c of raw.creatures) {
  out.creatures[c.id] = { model: await glb(c.model), scale: c.scale, animations: c.animations.filter((a) => MOB_ANIMS.includes(a)) }
}
const ch = raw.character
out.character = {
  model: await glb(ch.model, BODY_ANIMS),
  animations: ch.animations.filter((a) => BODY_ANIMS.includes(a)),
  skin_shade: tex(ch.skin_shade),
  outfit_base: tex(ch.outfit_base),
  skin_tones: ch.skin_tones,
  hair_colors: ch.hair_colors,
  hair_styles: await Promise.all(ch.hair_styles.map((h) => glb(h))),
  faces: [],
  default_skin: ch.default_skin,
  default_hair_color: ch.default_hair_color,
}
for (const f of ch.faces) out.character.faces.push({ model: await glb(f.model), shade: tex(f.shade), drawing: tex(f.drawing) })
for (const n of raw.npcs) {
  const props = []
  for (const p of n.props) props.push({ container: p.container, model: await glb(p.model), transform: p.transform })
  out.npcs[n.id] = { skin: n.skin, face: n.face, hair: n.hair, hair_color: n.hair_color, outfit: n.outfit.map(tex), props }
}
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(out, null, 1) + '\n')

// lo que quedó de una exportación anterior
for (const f of readdirSync(path.join(outDir, 'm'))) if (!written.has(`m/${f}`)) rmSync(path.join(outDir, 'm', f))
const size = [...written].reduce((s, f) => s + statSync(path.join(outDir, f)).size, 0)
console.log(
  `modelos: ${Object.keys(out.items).length} objetos, ${Object.keys(out.creatures).length} criaturas, ${Object.keys(out.npcs).length} personajes; ` +
    `${written.size} archivos, ${(size / 1048576).toFixed(2)} MB en ${outDir}/`,
)
