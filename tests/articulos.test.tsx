// Un artículo por objeto: las variantes de material ("Arco de caza (nogal)", "(roble)"...) van
// juntas en la lista, la búsqueda y los contadores, y se eligen en el desplegable de la página.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ItemIndex } from '@/components/pages/Indexes'
import { ItemPage } from '@/components/pages/ItemPage'
import { itemArticles, splitVariant } from '@/lib/articulos'
import { clientData } from '@/lib/client-data'
import { LANGS, type Item } from '@/lib/model'
import { wiki } from '@/lib/wiki'

const item = (id: string, name: string, level = 1, type_order = 0): Item => ({ id, name, level, type_order, type: '', rarity: '', description: '', icon: '', stats: [], sources: [], uses: [] })
const group = (...items: Item[]) => itemArticles({ items: Object.fromEntries(items.map((i) => [i.id, i])) }).map((a) => [a.name, ...a.variants.map((v) => `${v.item.id}:${v.label}`)])

describe('itemArticles', () => {
  it('junta las variantes, de menor a mayor nivel', () => {
    expect(group(item('q', 'Arco (quebracho)', 4), item('r', 'Arco (roble)', 3), item('n', 'Arco (nogal)', 1))).toEqual([['Arco', 'n:Nogal', 'r:Roble', 'q:Quebracho']])
  })

  it('un paréntesis suelto conserva su nombre', () => {
    expect(group(item('a', 'Llave (oxidada)'))).toEqual([['Llave (oxidada)', 'a:']])
  })

  it('no junta dos que solo se llaman igual, ni de distinto tipo', () => {
    expect(group(item('a', 'Amuleto'), item('b', 'Amuleto'))).toHaveLength(2)
    expect(group(item('a', 'Cuero (curtido)', 1, 1), item('b', 'Cuero (crudo)', 1, 2))).toEqual([
      ['Cuero (curtido)', 'a:'],
      ['Cuero (crudo)', 'b:'],
    ])
  })

  it('splitVariant solo mira el paréntesis del final', () => {
    expect(splitVariant('Arco de caza (nogal)')).toEqual(['Arco de caza', 'Nogal'])
    expect(splitVariant('Lingote de hierro')).toBeNull()
    expect(splitVariant('Poción (rara) de vida')).toBeNull()
  })
})

describe('los datos del juego', () => {
  const ids = (lang: 'es' | 'en') => wiki(lang).items.map((a) => a.variants.map((v) => v.item.id).sort().join()).sort()

  it('los mismos artículos en los dos idiomas (una traducción no los separa ni los mezcla)', () => {
    expect(ids('en')).toEqual(ids('es'))
  })

  it.each(LANGS)('cada objeto está en un solo artículo y ningún nombre se repite (%s)', (lang) => {
    const w = wiki(lang)
    const all = w.items.flatMap((a) => a.variants.map((v) => v.item.id))
    expect(all.sort()).toEqual(Object.keys(w.m.items).sort())
    const names = w.items.map((a) => a.name)
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
    expect(w.count('items')).toBe(w.items.length)
    expect(w.items.length).toBeLessThan(all.length)
  })

  it('"Arco de caza" es uno, con sus tres maderas', () => {
    const bow = wiki('es').items.filter((a) => a.name.startsWith('Arco de caza'))
    expect(bow).toHaveLength(1)
    expect(bow[0].variants.map((v) => [v.label, v.item.level])).toEqual([
      ['Nogal', 1],
      ['Roble', 3],
      ['Quebracho', 4],
    ])
  })
})

describe.each(LANGS)('en el sitio (%s)', (lang) => {
  const w = wiki(lang)

  it('la lista tiene una fila por artículo', () => {
    const out = renderToStaticMarkup(<ItemIndex w={w} />)
    expect(out.match(/<tr/g)).toHaveLength(w.items.length + 1)
  })

  it('cada página lleva el nombre del artículo y enlaza a todas sus variantes', () => {
    for (const { name, variants } of w.items) {
      for (const v of variants) {
        const out = renderToStaticMarkup(<ItemPage w={w} id={v.item.id} />).replace(/&#x27;/g, "'")
        expect(out, v.item.id).toMatch(new RegExp(`<h1 [^>]*>${name.replace(/[()]/g, '\\$&')}</h1>`))
        const menu = out.slice(out.indexOf('class="variants-menu"'), out.indexOf('</details>'))
        if (variants.length === 1) {
          expect(out, v.item.id).not.toContain('class="variants"')
          continue
        }
        for (const o of variants) expect(menu, v.item.id).toContain(`href="${w.entry('items', o.item.id)}"`)
        expect(menu.match(/aria-current/g), v.item.id).toHaveLength(1)
        // solo el material: ni nivel, ni stats, ni miniaturas
        expect([...menu.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((a) => a[1]), v.item.id).toEqual(variants.map((o) => o.label))
        expect(menu, v.item.id).toContain(`href="${w.entry('items', v.item.id)}" aria-current="page"`)
      }
    }
  })

  it('"Página al azar" no repite un objeto por tener variantes', () => {
    const { pages } = clientData(lang)
    expect(new Set(pages).size).toBe(pages.length)
    expect(pages).toHaveLength(w.total)
  })
})
