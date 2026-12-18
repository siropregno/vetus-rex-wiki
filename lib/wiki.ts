// Lo que necesita cada página para armarse: el modelo del idioma, los textos, las direcciones y
// la rareza de cada objeto. Solo servidor (lee los JSON del juego).
import { itemArticles, type ItemArticle } from './articulos'
import { load } from './data'
import { strings, type Strings } from './i18n'
import { SECTIONS, type Creature, type CreatureStats, type Item, type Lang, type Model, type Section } from './model'
import { rarityKey, type Rarity } from './rarity'
import { href, type Page } from './routes'

export type W = {
  lang: Lang
  m: Model
  t: Strings
  /** La dirección de una página en este idioma. */
  to: (page: Page) => string
  entry: (section: Section, id: string) => string
  rarity: (itemId: string) => Rarity
  icon: (itemId: string) => string | undefined
  /** Los objetos, uno por artículo (las variantes de material van juntas: lib/articulos.ts). */
  items: ItemArticle[]
  /** Cuántos artículos tiene una sección. */
  count: (section: Section) => number
  /** Cuántos artículos tiene la wiki. */
  total: number
}

export function wiki(lang: Lang): W {
  const m = load(lang)
  const en = load('en')
  const to = (page: Page) => href(lang, m.sections, page)
  const items = itemArticles(m)
  const count = (s: Section) => (s === 'items' ? items.length : Object.keys(m[s]).length)
  return {
    lang,
    m,
    t: strings(lang),
    to,
    entry: (section, id) => to({ kind: 'entry', section, id }),
    rarity: (id) => rarityKey(en.items[id]?.rarity),
    icon: (id) => iconUrl(m.items[id]),
    items,
    count,
    total: SECTIONS.reduce((n, s) => n + count(s), 0),
  }
}

export function iconUrl(item: Item | undefined): string | undefined {
  return item?.icon ? `/${item.icon}` : undefined
}

/** "Monstruo · Normal"; si el subtítulo es el rango ("Único"), una sola vez. Como el exportador. */
export function creatureSubtitle(c: Creature): string {
  const rank = c.stats.rank
  return !c.subtitle || c.subtitle === rank ? rank : `${c.subtitle} · ${rank}`
}

export function creatureOrder(a: Creature, b: Creature): number {
  return a.stats.level - b.stats.level || a.name.localeCompare(b.name)
}

/** Si los datos traen porcentajes de botín (publico.cfg: porcentajes_de_drop). */
export function hasChances(m: Model): boolean {
  return Object.values(m.creatures).some((c) =>
    [c.stats, c.elite as CreatureStats].some((s) => s?.drops?.some((d) => typeof d.chance === 'number')),
  )
}
