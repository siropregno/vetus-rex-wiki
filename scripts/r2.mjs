// Sube los modelos 3D (modelos/m/*) al bucket de Cloudflare R2 desde donde los baja la wiki
// publicada (MODELOS_URL; ver LEEME.md, "Modelos 3D"):
//
//   npm run modelos:subir                 sube lo que falta
//   npm run modelos:subir -- --probar     dice qué haría, sin tocar el bucket
//   npm run modelos:subir -- --borrar     además borra del bucket lo que ya no usa ninguna página
//
// Las claves van en variables de entorno o en .env.r2 (fuera de git):
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
// R2_ENDPOINT reemplaza a https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com (lo usan las pruebas).
//
// Cada archivo se llama como el hash de su contenido: si ya está en el bucket es el mismo, y se
// saltea. El manifiesto (qué archivo es qué objeto) no se sube nunca.
import { AwsClient } from 'aws4fetch'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = { '.glb': 'model/gltf-binary', '.webp': 'image/webp' }
// lo que escribe scripts/modelos.mjs: 16 cifras hexadecimales del hash
const NAME = /^[0-9a-f]{16}\.(glb|webp)$/
// el contenido de una dirección no cambia nunca: que el navegador y Cloudflare lo guarden un año
const CACHE = 'public, max-age=31536000, immutable'

/**
 * La dirección del endpoint S3: R2_ENDPOINT si está; si no, la del Account ID. Acepta también la
 * dirección entera en R2_ACCOUNT_ID, porque Cloudflare la muestra al lado del ID y es fácil pegarla.
 */
export function endpointFrom(env) {
  if (env.R2_ENDPOINT) return env.R2_ENDPOINT.trim()
  const id = (env.R2_ACCOUNT_ID ?? '').trim()
  const m = id.match(/^https:\/\/([0-9a-f]{32})\.r2\.cloudflarestorage\.com\/?$/i)
  if (m) return `https://${m[1]}.r2.cloudflarestorage.com`
  if (!/^[0-9a-f]{32}$/i.test(id)) throw new Error('R2_ACCOUNT_ID tiene que ser el Account ID de Cloudflare (32 letras y números)')
  return `https://${id}.r2.cloudflarestorage.com`
}

/** Las claves del bucket bajo m/, página por página (ListObjectsV2 da hasta 1000 por vez). */
async function list(client, base) {
  const keys = new Set()
  let token = null
  do {
    const q = new URLSearchParams({ 'list-type': '2', prefix: 'm/' })
    if (token) q.set('continuation-token', token)
    const r = await client.fetch(`${base}?${q}`)
    const xml = await r.text()
    if (!r.ok) throw new Error(`listar el bucket: ${r.status} ${xml.slice(0, 200)}`)
    for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.add(m[1])
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (xml.match(/<NextContinuationToken>([^<]+)</)?.[1] ?? null) : null
  } while (token)
  return keys
}

/**
 * Deja el bucket al día con modelos/m. Devuelve qué subió, qué ya estaba y qué sobra (o borró).
 * @param {{ dir: string, endpoint: string, bucket: string, accessKeyId: string, secretAccessKey: string, borrar?: boolean, probar?: boolean }} o
 */
export async function subir(o) {
  const client = new AwsClient({ accessKeyId: o.accessKeyId, secretAccessKey: o.secretAccessKey, service: 's3', region: 'auto' })
  const base = `${o.endpoint.replace(/\/+$/, '')}/${o.bucket}`
  const mDir = path.join(o.dir, 'm')
  if (!existsSync(mDir)) throw new Error(`no está ${mDir}: corré primero scripts/modelos.mjs`)
  const all = readdirSync(mDir)
  const odd = all.filter((f) => !NAME.test(f))
  if (odd.length) throw new Error(`en modelos/m hay archivos que no salieron de scripts/modelos.mjs: ${odd.join(', ')}`)
  const local = all.map((f) => `m/${f}`)
  const remote = await list(client, base)
  const missing = local.filter((k) => !remote.has(k))
  const extra = [...remote].filter((k) => !local.includes(k))
  if (!o.probar) {
    for (const key of missing) {
      const r = await client.fetch(`${base}/${key}`, {
        method: 'PUT',
        body: readFileSync(path.join(o.dir, key)),
        headers: { 'content-type': TYPES[path.extname(key)], 'cache-control': CACHE },
      })
      if (!r.ok) throw new Error(`subir ${key}: ${r.status} ${(await r.text()).slice(0, 200)}`)
    }
    if (o.borrar) {
      for (const key of extra) {
        const r = await client.fetch(`${base}/${key}`, { method: 'DELETE' })
        if (!r.ok && r.status !== 404) throw new Error(`borrar ${key}: ${r.status}`)
      }
    }
  }
  return { uploaded: missing, present: local.length - missing.length, extra, deleted: o.borrar && !o.probar ? extra : [] }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const envFile = path.join(root, '.env.r2')
  if (existsSync(envFile)) process.loadEnvFile(envFile)
  const env = process.env
  const need = ['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', ...(env.R2_ENDPOINT ? [] : ['R2_ACCOUNT_ID'])]
  const absent = need.filter((k) => !env[k])
  if (absent.length) {
    console.error(`r2: faltan ${absent.join(', ')} (en el entorno o en .env.r2; ver LEEME.md, "Modelos 3D")`)
    process.exit(1)
  }
  const args = process.argv.slice(2)
  const probar = args.includes('--probar')
  try {
    const r = await subir({
      dir: path.join(root, 'modelos'),
      endpoint: endpointFrom(env),
      bucket: env.R2_BUCKET.trim(),
      accessKeyId: env.R2_ACCESS_KEY_ID.trim(),
      secretAccessKey: env.R2_SECRET_ACCESS_KEY.trim(),
      borrar: args.includes('--borrar'),
      probar,
    })
    const verb = probar ? 'subiría' : 'subidos'
    let msg = `r2${probar ? ' (prueba, sin cambios)' : ''}: ${r.uploaded.length} ${verb}, ${r.present} ya estaban`
    if (r.deleted.length) msg += `, ${r.deleted.length} borrados`
    else if (r.extra.length) msg += `; ${r.extra.length} en el bucket que ya no usa ninguna página (--borrar los saca)`
    console.log(msg)
  } catch (e) {
    console.error(`r2: ${e.message}`)
    process.exit(1)
  }
}
