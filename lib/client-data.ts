// Lo que el navegador baja una sola vez por idioma (/datos/wiki-es.json, wiki-en.json): el
// índice de la búsqueda y los tooltips de objetos y criaturas (al pasar el mouse por un enlace,
// como en Wowhead). Lo arma el servidor en el build; los componentes de cliente solo importan
// los tipos.
import { decimal, int, range } from './format'
import { gameTooltip, type GameTooltip } from './game-tooltip'
import { shotsOf } from './images'
import { SECTIONS, type Lang } from './model'
import type { Rarity } from './rarity'
import type { SearchEntry } from './search'
import { creatureOrder, creatureSubtitle, itemOrder, wiki } from './wiki'

/** Un objeto: se dibuja como el tooltip del juego (lib/game-tooltip.ts). */
export type ItemTip = {
  kind: 'item'
  name: string
  rarity: Rarity
  rarityName: string
  icon?: string
  game: GameTooltip
}

export type CreatureTip = {
  kind: 'creature'
  name: string
  sub: string
  image?: string
  rows: [string, string][]
}

export type Tip = ItemTip | CreatureTip

export type ClientData = {
  lang: Lang
  search: SearchEntry[]
  /** "items/<id>" o "creatures/<id>" -> tooltip. */
  tips: Record<string, Tip>
  /** Todas las páginas, para "Página al azar". */
  pages: string[]
}

export function clientData(lang: Lang): ClientData {
  const w = wiki(lang)
  const { m, t } = w
  const search: SearchEntry[] = []
  const tips: Record<string, Tip> = {}
  const group = (s: (typeof SECTIONS)[number]) => SECTIONS.indexOf(s)

  for (const item of Object.values(m.items).sort(itemOrder)) {
    const href = w.entry('items', item.id)
    search.push({
      name: item.name,
      sub: item.level > 1 ? `${item.type} · ${t.level} ${item.level}` : item.type,
      href,
      icon: w.icon(item.id),
      rarity: w.rarity(item.id),
      group: group('items'),
    })
    tips[`items/${item.id}`] = {
      kind: 'item',
      name: item.name,
      rarity: w.rarity(item.id),
      rarityName: item.rarity,
      icon: w.icon(item.id),
      game: gameTooltip(item, lang),
    }
  }
  for (const c of Object.values(m.creatures).sort(creatureOrder)) {
    const s = c.stats
    search.push({ name: c.name, sub: `${t.sections.creatures} · ${t.level} ${range(lang, s.level, s.level_max)}`, href: w.entry('creatures', c.id), group: group('creatures') })
    tips[`creatures/${c.id}`] = {
      kind: 'creature',
      name: c.name,
      sub: creatureSubtitle(c),
      image: shotsOf('creatures', c.id)[0]?.medium,
      rows: [
        [t.level, range(lang, s.level, s.level_max)],
        [t.health, range(lang, s.health, s.health_max)],
        [t.damage, range(lang, s.damage, s.damage_max)],
        [t.armor, int(lang, s.armor)],
        [t.speed, `${decimal(lang, s.speed)} ${t.speedUnit}`],
      ],
    }
  }
  for (const z of Object.values(m.zones)) search.push({ name: z.name, sub: t.zone, href: w.entry('zones', z.id), group: group('zones') })
  for (const q of Object.values(m.quests)) search.push({ name: q.title, sub: `${t.quest} · ${q.npc_name}`, href: w.entry('quests', q.id), group: group('quests') })
  for (const s of Object.values(m.recipes)) search.push({ name: s.name, sub: `${t.station} · ${t.recipesCount(s.recipes.length)}`, href: w.entry('recipes', s.id), group: group('recipes') })
  for (const n of Object.values(m.npcs)) search.push({ name: n.name, sub: `${t.npc} · ${n.role}`, href: w.entry('npcs', n.id), group: group('npcs') })
  for (const section of SECTIONS) search.push({ name: t.sections[section], sub: t.wiki, href: w.to({ kind: 'index', section }), group: SECTIONS.length })
  search.push({ name: t.controls, sub: t.wiki, href: w.to({ kind: 'controls' }), group: SECTIONS.length })

  const pages = search.filter((e) => e.group < SECTIONS.length).map((e) => e.href)
  return { lang, search, tips, pages }
}
