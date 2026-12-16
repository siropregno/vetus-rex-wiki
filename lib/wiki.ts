// Lo que necesita cada página para armarse: el modelo del idioma, los textos, las direcciones y
// la rareza de cada objeto. Solo servidor (lee los JSON del juego).
import { load } from './data'
import { strings, type Strings } from './i18n'
import type { Creature, CreatureStats, Item, Lang, Model, Section } from './model'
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
}

export function wiki(lang: Lang): W {
  const m = load(lang)
  const en = load('en')
  const to = (page: Page) => href(lang, m.sections, page)
  return {
    lang,
    m,
    t: strings(lang),
    to,
    entry: (section, id) => to({ kind: 'entry', section, id }),
    rarity: (id) => rarityKey(en.items[id]?.rarity),
    icon: (id) => iconUrl(m.items[id]),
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

/** Objetos en el orden del juego: por tipo (armas, armaduras...), nivel y nombre. */
export function itemOrder(a: Item, b: Item): number {
  return a.type_order - b.type_order || a.level - b.level || a.name.localeCompare(b.name)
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
