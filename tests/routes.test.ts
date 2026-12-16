// Las direcciones: cada página tiene una sola, vuelve a la misma página al leerla, y las de la
// wiki vieja (VitePress) siguen existiendo.
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { load } from '@/lib/data'
import { LANGS } from '@/lib/model'
import { SITE, allPages, canonical, href, resolve, segments } from '@/lib/routes'
import { legacyUrls } from '@/scripts/ghpages.mjs'

const es = load('es')
const en = load('en')

function mdFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? mdFiles(path.join(dir, e.name), base) : e.name.endsWith('.md') ? [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')] : [],
  )
}

describe('href', () => {
  it('español en la raíz, inglés en /en/', () => {
    expect(href('es', es.sections, { kind: 'home' })).toBe('/')
    expect(href('en', en.sections, { kind: 'home' })).toBe('/en/')
  })

  it('los índices llevan barra al final y las entradas no', () => {
    expect(href('es', es.sections, { kind: 'index', section: 'items' })).toBe('/objetos/')
    expect(href('en', en.sections, { kind: 'index', section: 'items' })).toBe('/en/items/')
    expect(href('es', es.sections, { kind: 'entry', section: 'creatures', id: 'spider_matriarch' })).toBe('/criaturas/spider_matriarch')
    expect(href('en', en.sections, { kind: 'entry', section: 'creatures', id: 'spider_matriarch' })).toBe('/en/creatures/spider_matriarch')
  })

  it('controles sin barra', () => {
    expect(href('es', es.sections, { kind: 'controls' })).toBe('/controles')
    expect(href('en', en.sections, { kind: 'controls' })).toBe('/en/controls')
  })

  it('codifica lo que no es seguro en una dirección', () => {
    expect(href('es', es.sections, { kind: 'entry', section: 'items', id: 'a b' })).toBe('/objetos/a%20b')
  })

  it('canonical es la dirección completa del sitio', () => {
    expect(canonical('es', es.sections, { kind: 'index', section: 'zones' })).toBe(`${SITE}/zonas/`)
  })
})

describe('resolve', () => {
  it.each(LANGS)('cada página de %s vuelve a sí misma', (lang) => {
    const m = load(lang)
    for (const page of allPages(m)) expect(resolve(m, segments(m.sections, page))).toEqual(page)
  })

  it('lo que no existe es null', () => {
    expect(resolve(es, ['nada'])).toBeNull()
    expect(resolve(es, ['objetos', 'no_existe'])).toBeNull()
    expect(resolve(es, ['objetos', 'long_sword_iron', 'extra'])).toBeNull()
    // una carpeta en inglés no vale en español
    expect(resolve(es, ['items'])).toBeNull()
  })

  it('una entrada en la sección equivocada es null', () => {
    expect(resolve(es, ['criaturas', 'long_sword_iron'])).toBeNull()
  })
})

describe('allPages', () => {
  it.each(LANGS)('%s: sin direcciones repetidas', (lang) => {
    const m = load(lang)
    const urls = allPages(m).map((p) => href(lang, m.sections, p))
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('los dos idiomas tienen las mismas páginas', () => {
    expect(allPages(en)).toEqual(allPages(es))
  })
})

describe('la wiki vieja', () => {
  const legacy = legacyUrls(mdFiles(path.join(process.cwd(), 'generado')))
  const current = new Set(LANGS.flatMap((lang) => allPages(load(lang)).map((p) => href(lang, load(lang).sections, p))))

  it('hay direcciones viejas para revisar', () => {
    expect(legacy.length).toBeGreaterThan(50)
  })

  it('cada dirección vieja es una página del sitio', () => {
    expect(legacy.filter((u) => !current.has(u))).toEqual([])
  })

  it('cada página del sitio existía en la wiki vieja', () => {
    const old = new Set(legacy)
    expect([...current].filter((u) => !old.has(u))).toEqual([])
  })
})
