// Las portadas de cada sección: tablas ordenables (objetos, criaturas, misiones) y fichas en
// cuadrícula (zonas, estaciones, personajes), al estilo de las categorías de Fandom.
import type { ReactNode } from 'react'
import { int, range } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import type { Section } from '@/lib/model'
import { RARITIES } from '@/lib/rarity'
import { creatureOrder, creatureSubtitle, type W } from '@/lib/wiki'
import { anchor, Article } from '../article'
import { CreatureLink, EntryLink, Gold, Icon, ItemLink, joined } from '../links'
import SortTable, { type Row } from '../SortTable'

function IndexPage({ w, section, children }: { w: W; section: Section; children: ReactNode }) {
  const { t } = w
  return (
    <Article
      w={w}
      crumbs={[]}
      title={t.sections[section]}
      lead={t.sectionIntro[section]}
      centered
      sections={[{ title: '', id: 'lista', body: children }]}
    />
  )
}

export function ItemIndex({ w }: { w: W }) {
  const { t, lang } = w
  const types = new Map<string, { id: string; label: string; count: number; order: number }>()
  for (const { variants } of w.items) {
    const it = variants[0].item
    const id = anchor(it.type)
    const g = types.get(id) ?? { id, label: it.type, count: 0, order: it.type_order }
    g.count++
    types.set(id, g)
  }
  // una fila por artículo; lo de la fila es lo de su primera variante, la de menor nivel
  const rows: Row[] = w.items.map(({ name, variants }, i) => {
    const it = variants[0].item
    const top = variants[variants.length - 1].item.level
    return {
      key: it.id,
      // el filtro también encuentra por material: "roble"
      text: [name, ...variants.map((v) => v.label)].join(' '),
      group: anchor(it.type),
      sort: [name, it.type_order * 1000 + i, RARITIES.indexOf(w.rarity(it.id)), it.level],
      cells: [
        <div key="n" className="item-cell">
          <ItemLink w={w} id={it.id} name={name} icon="sm" />
          {variants.length > 1 && (
            <span className="item-variants">
              {joined(
                variants.map((v) => (
                  <a key={v.item.id} href={w.entry('items', v.item.id)} data-tip={`items/${v.item.id}`}>
                    {v.label}
                  </a>
                )),
                ' · ',
              )}
            </span>
          )}
        </div>,
        it.type,
        <span className={`r-${w.rarity(it.id)}`}>{it.rarity}</span>,
        top > 1 ? range(lang, it.level, top) : '—',
      ],
    }
  })
  return (
    <IndexPage w={w} section="items">
      <SortTable
        columns={[{ label: t.name }, { label: t.type }, { label: t.rarity }, { label: t.level, numeric: true }]}
        rows={rows}
        groups={[...types.values()].sort((a, b) => a.order - b.order).map(({ id, label, count }) => ({ id, label, count }))}
        allLabel={t.all}
        filterLabel={t.filter}
      />
    </IndexPage>
  )
}

export function CreatureIndex({ w }: { w: W }) {
  const { t, m, lang } = w
  const rows: Row[] = Object.values(m.creatures)
    .sort(creatureOrder)
    .map((c) => ({
      key: c.id,
      text: c.name,
      sort: [c.name, c.stats.level, creatureSubtitle(c), c.stats.health, c.stats.damage, c.zones.map((z) => z.name).join()],
      cells: [
        <CreatureLink key="n" w={w} id={c.id} />,
        range(lang, c.stats.level, c.stats.level_max),
        creatureSubtitle(c),
        int(lang, c.stats.health),
        range(lang, c.stats.damage, c.stats.damage_max),
        joined(c.zones.map((z) => <EntryLink key={z.id} w={w} section="zones" id={z.id} name={z.name} />)),
      ],
    }))
  return (
    <IndexPage w={w} section="creatures">
      <SortTable
        columns={[{ label: t.name }, { label: t.level, numeric: true }, { label: t.rank }, { label: t.health, numeric: true }, { label: t.damage, numeric: true }, { label: t.where }]}
        rows={rows}
        filterLabel={t.filter}
      />
    </IndexPage>
  )
}

export function QuestIndex({ w }: { w: W }) {
  const { t, m, lang } = w
  const rows: Row[] = Object.values(m.quests)
    .sort((a, b) => a.required_level - b.required_level || a.npc_name.localeCompare(b.npc_name) || a.order - b.order)
    .map((q) => ({
      key: q.id,
      text: q.title,
      sort: [q.title, q.npc_name, q.required_level, q.xp, q.gold, q.items.length + q.choices.length],
      cells: [
        <EntryLink key="q" w={w} section="quests" id={q.id} name={q.title} />,
        <EntryLink key="n" w={w} section="npcs" id={q.npc} name={q.npc_name} />,
        q.required_level,
        int(lang, q.xp),
        q.gold ? <Gold w={w}>{int(lang, q.gold)}</Gold> : '—',
        <span key="r" className="icon-row">
          {[...q.items, ...q.choices].map((r) => (
            <a key={r.id} href={w.entry('items', r.id)} data-tip={`items/${r.id}`} aria-label={r.name}>
              <Icon src={w.icon(r.id)} size="sm" alt={r.name} />
            </a>
          ))}
        </span>,
      ],
    }))
  return (
    <IndexPage w={w} section="quests">
      <SortTable
        columns={[
          { label: t.quest },
          { label: t.givenBy },
          { label: t.level, numeric: true },
          { label: t.xp, numeric: true },
          { label: t.gold, numeric: true },
          { label: t.rewards, sortable: false },
        ]}
        rows={rows}
        filterLabel={t.filter}
      />
    </IndexPage>
  )
}

/** Una ficha de la cuadrícula: la captura de la página, si hay, el nombre y una línea. */
function Card({ w, section, id, title, sub }: { w: W; section: Section; id: string; title: string; sub: ReactNode }) {
  const shot = shotsOf(section, id)[0]
  return (
    <li className="card">
      <a href={w.entry(section, id)} className="card-link">
        {shot && (
          <div className="card-image">
            <img src={shot.medium} alt="" loading="lazy" decoding="async" width={shot.width} height={shot.height} />
          </div>
        )}
        <div className="card-body">
          <div className="card-title">{title}</div>
          <div className="card-sub">{sub}</div>
        </div>
      </a>
    </li>
  )
}

export function ZoneIndex({ w }: { w: W }) {
  const { t, m } = w
  const zones = Object.values(m.zones).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <IndexPage w={w} section="zones">
      <ul className="cards">
        {zones.map((z) => (
          <Card
            key={z.id}
            w={w}
            section="zones"
            id={z.id}
            title={z.name}
            sub={[t.creaturesCount(z.creatures.length), z.materials.length ? t.itemsCount(z.materials.length) : null].filter(Boolean).join(' · ')}
          />
        ))}
      </ul>
    </IndexPage>
  )
}

export function StationIndex({ w }: { w: W }) {
  const { t, m } = w
  const stations = Object.values(m.recipes).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <IndexPage w={w} section="recipes">
      <ul className="cards">
        {stations.map((s) => (
          <Card
            key={s.id}
            w={w}
            section="recipes"
            id={s.id}
            title={s.name}
            sub={t.recipesCount(s.recipes.length)}
          />
        ))}
      </ul>
    </IndexPage>
  )
}

export function NpcIndex({ w }: { w: W }) {
  const { t, m } = w
  const npcs = Object.values(m.npcs).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <IndexPage w={w} section="npcs">
      <ul className="cards">
        {npcs.map((n) => (
          <Card
            key={n.id}
            w={w}
            section="npcs"
            id={n.id}
            title={n.name}
            sub={[n.role, n.quests.length ? t.questsCount(n.quests.length) : null, n.shop.length ? `${t.shop}: ${t.itemsCount(n.shop.length)}` : null].filter(Boolean).join(' · ')}
          />
        ))}
      </ul>
    </IndexPage>
  )
}

export function Controls({ w }: { w: W }) {
  const { t, m } = w
  return (
    <Article
      w={w}
      crumbs={[]}
      title={t.controls}
      lead={t.controlsIntro}
      centered
      sections={m.controls.map((g) => ({
        title: g.title,
        body: (
          <div className="table-wrap">
            <table className="wikitable controls">
              <thead>
                <tr>
                  <th>{t.action}</th>
                  <th>{t.key}</th>
                </tr>
              </thead>
              <tbody>
                {g.actions.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>
                      {joined(
                        a.key.split(/(?<=\S)\s*\+\s*(?=\S)/).map((k, i) => <kbd key={i}>{k}</kbd>),
                        <span className="kbd-plus">+</span>,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      }))}
    />
  )
}
