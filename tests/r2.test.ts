// La subida a R2 (scripts/r2.mjs) contra un bucket de mentira en la misma máquina: qué sube,
// con qué cabeceras y firma, qué saltea y qué borra. Sin red ni claves de verdad.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { endpointFrom, subir } from '@/scripts/r2.mjs'

type Put = { key: string; type?: string; cache?: string; auth?: string; size: number }
const bucket = new Map<string, Buffer>()
let puts: Put[] = []
let deletes: string[] = []
let server: Server
let endpoint = ''
let dir = ''

function body(req: IncomingMessage): Promise<Buffer> {
  return new Promise((ok) => {
    const parts: Buffer[] = []
    req.on('data', (c) => parts.push(c))
    req.on('end', () => ok(Buffer.concat(parts)))
  })
}

beforeAll(async () => {
  // Un R2 mínimo: ListObjectsV2 de a 2 claves (para probar las páginas), PUT y DELETE.
  server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x')
    if (!url.pathname.startsWith('/modelos-prueba')) return res.writeHead(404).end()
    if (!String(req.headers.authorization ?? '').startsWith('AWS4-HMAC-SHA256 ')) return res.writeHead(403).end('<Error>sin firma</Error>')
    const key = decodeURIComponent(url.pathname.replace(/^\/modelos-prueba\/?/, ''))
    if (req.method === 'GET' && !key) {
      const all = [...bucket.keys()].filter((k) => k.startsWith(url.searchParams.get('prefix') ?? '')).sort()
      const from = Number(url.searchParams.get('continuation-token') ?? 0)
      const page = all.slice(from, from + 2)
      const more = from + 2 < all.length
      res.writeHead(200, { 'content-type': 'application/xml' })
      return res.end(
        `<ListBucketResult>${page.map((k) => `<Contents><Key>${k}</Key></Contents>`).join('')}` +
          `<IsTruncated>${more}</IsTruncated>${more ? `<NextContinuationToken>${from + 2}</NextContinuationToken>` : ''}</ListBucketResult>`,
      )
    }
    if (req.method === 'PUT') {
      const b = await body(req)
      bucket.set(key, b)
      puts.push({ key, type: req.headers['content-type'], cache: req.headers['cache-control'], auth: req.headers.authorization, size: b.length })
      return res.writeHead(200).end()
    }
    if (req.method === 'DELETE') {
      deletes.push(key)
      bucket.delete(key)
      return res.writeHead(204).end()
    }
    res.writeHead(400).end()
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

  dir = mkdtempSync(path.join(tmpdir(), 'modelos-'))
  mkdirSync(path.join(dir, 'm'))
  writeFileSync(path.join(dir, 'manifest.json'), '{"secreto": true}')
  writeFileSync(path.join(dir, 'm', '0123456789abcdef.glb'), Buffer.from('glTF uno'))
  writeFileSync(path.join(dir, 'm', 'fedcba9876543210.webp'), Buffer.from('RIFF dos'))
  writeFileSync(path.join(dir, 'm', 'aaaaaaaaaaaaaaaa.glb'), Buffer.from('glTF tres'))
})

afterAll(() => {
  server.close()
  rmSync(dir, { recursive: true, force: true })
})

beforeEach(() => {
  puts = []
  deletes = []
})

const opts = () => ({ dir, endpoint, bucket: 'modelos-prueba', accessKeyId: 'CLAVEPRUEBA', secretAccessKey: 'secreto-de-prueba' })

describe('subida a R2', () => {
  it('con --probar no toca el bucket', async () => {
    const r = await subir({ ...opts(), probar: true })
    expect(r.uploaded).toHaveLength(3)
    expect(puts).toHaveLength(0)
    expect(bucket.size).toBe(0)
  })

  it('sube los archivos firmados, con su tipo y caché de un año; el manifiesto no', async () => {
    const r = await subir(opts())
    expect(r.uploaded.sort()).toEqual(['m/0123456789abcdef.glb', 'm/aaaaaaaaaaaaaaaa.glb', 'm/fedcba9876543210.webp'])
    expect([...bucket.keys()].some((k) => k.includes('manifest'))).toBe(false)
    const glb = puts.find((p) => p.key.endsWith('.glb'))!
    expect(glb.type).toBe('model/gltf-binary')
    expect(puts.find((p) => p.key.endsWith('.webp'))!.type).toBe('image/webp')
    expect(glb.cache).toBe('public, max-age=31536000, immutable')
    expect(glb.auth).toMatch(/^AWS4-HMAC-SHA256 Credential=CLAVEPRUEBA\/\d{8}\/auto\/s3\/aws4_request/)
    expect(String(bucket.get('m/0123456789abcdef.glb'))).toBe('glTF uno')
  })

  it('lo que ya está se saltea (aunque la lista venga en varias páginas)', async () => {
    const r = await subir(opts())
    expect(r.uploaded).toHaveLength(0)
    expect(r.present).toBe(3)
    expect(puts).toHaveLength(0)
  })

  it('lo que ya no se usa queda, salvo con --borrar', async () => {
    rmSync(path.join(dir, 'm', 'aaaaaaaaaaaaaaaa.glb'))
    const sin = await subir(opts())
    expect(sin.extra).toEqual(['m/aaaaaaaaaaaaaaaa.glb'])
    expect(deletes).toHaveLength(0)
    const con = await subir({ ...opts(), borrar: true })
    expect(con.deleted).toEqual(['m/aaaaaaaaaaaaaaaa.glb'])
    expect(bucket.has('m/aaaaaaaaaaaaaaaa.glb')).toBe(false)
  })

  it('se niega si en modelos/m hay algo que no salió del empaquetado', async () => {
    writeFileSync(path.join(dir, 'm', 'nombre-legible.glb'), 'x')
    await expect(subir(opts())).rejects.toThrow(/nombre-legible\.glb/)
    rmSync(path.join(dir, 'm', 'nombre-legible.glb'))
  })

  it('con claves que el bucket rechaza, falla con el motivo', async () => {
    const original = server.listeners('request')[0] as (...a: unknown[]) => void
    server.removeAllListeners('request')
    server.on('request', (_req, res) => res.writeHead(403).end('<Error><Code>SignatureDoesNotMatch</Code></Error>'))
    await expect(subir(opts())).rejects.toThrow(/403 .*SignatureDoesNotMatch/)
    server.removeAllListeners('request')
    server.on('request', original)
  })
})

describe('endpoint de R2', () => {
  const ID = '0123456789abcdef0123456789abcdef'
  it('del Account ID, o de la dirección entera pegada en su lugar', () => {
    expect(endpointFrom({ R2_ACCOUNT_ID: ID })).toBe(`https://${ID}.r2.cloudflarestorage.com`)
    expect(endpointFrom({ R2_ACCOUNT_ID: ` https://${ID}.r2.cloudflarestorage.com/ ` })).toBe(`https://${ID}.r2.cloudflarestorage.com`)
  })

  it('R2_ENDPOINT manda', () => {
    expect(endpointFrom({ R2_ENDPOINT: 'http://127.0.0.1:9000', R2_ACCOUNT_ID: ID })).toBe('http://127.0.0.1:9000')
  })

  it('cualquier otra cosa se rechaza con un mensaje claro', () => {
    expect(() => endpointFrom({ R2_ACCOUNT_ID: 'vetusrex' })).toThrow(/Account ID/)
  })
})
