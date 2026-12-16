// Los textos del sitio: los dos idiomas con las mismas claves y nada vacío. El tipo ya obliga a
// que estén las claves; esto cubre lo que el tipo no ve (textos vacíos, plantillas sin {marca}).
import { describe, expect, it } from 'vitest'
import { STRINGS } from '@/lib/i18n'

type Tree = { [k: string]: unknown }

function leaves(o: Tree, prefix = ''): [string, unknown][] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? leaves(v as Tree, `${prefix}${k}.`) : [[`${prefix}${k}`, v] as [string, unknown]],
  )
}

const es = leaves(STRINGS.es as unknown as Tree)
const en = leaves(STRINGS.en as unknown as Tree)

describe('i18n', () => {
  it('las mismas claves en los dos idiomas', () => {
    expect(en.map(([k]) => k)).toEqual(es.map(([k]) => k))
  })

  it('el mismo tipo en cada clave', () => {
    const types = (l: [string, unknown][]) => l.map(([k, v]) => `${k}:${typeof v}`)
    expect(types(en)).toEqual(types(es))
  })

  it('ningún texto vacío', () => {
    for (const [k, v] of [...es, ...en]) if (typeof v === 'string') expect(v.trim(), k).not.toBe('')
  })

  it('las plantillas tienen las mismas {marcas} en los dos idiomas', () => {
    const marks = (s: unknown) => (typeof s === 'string' ? [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort() : [])
    const enMap = new Map(en)
    for (const [k, v] of es) expect(marks(enMap.get(k)), k).toEqual(marks(v))
  })

  it('las funciones devuelven texto en los dos idiomas', () => {
    expect(STRINGS.es.articles(89)).toBe('89 artículos')
    expect(STRINGS.en.articles(89)).toBe('89 articles')
  })
})
