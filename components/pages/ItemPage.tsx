// Un objeto: el desplegable con sus variantes, si tiene (nogal, roble...), la ficha con sus stats (las líneas del tooltip del juego), de dónde sale (agrupado
// como en Wowhead: botín, tiendas, fabricación...) y para qué sirve.
import type { ReactNode } from 'react'
import { range, statLine } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import type { Item, Source } from '@/lib/model'
import type { W } from '@/lib/wiki'
import { Article, Infobox, infoboxImage, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { CreatureLink, EntryLink, Gold, ItemLink, Qty, joined } from '../links'
import Variantes from '../Variantes'

type Kind = Source['kind']
const SOURCE_ORDER: Kind[] = ['drop', 'equipment', 'quest', 'shop', 'craft', 'gather', 'salvage', 'start']

export function ItemPage({ w, id }: { w: W; id: string }) {
  const { t, m } = w
  const item = m.items[id]
  const shots = shotsOf('items', id)
  const rarity = w.rarity(id)
  const lines = item.stats.map(statLine)
  const tags = lines.flatMap((l) => ('tag' in l ? [l.tag] : []))
  const rows = lines.flatMap((l) => ('label' in l ? [[l.label, l.value] as [string, string]] : []))

  const article = w.items.find((a) => a.variants.some((v) => v.item.id === id))!

  const infobox = (
    <Infobox
      title={item.name}
      image={infoboxImage(w, { section: 'items', id, shot: shots[0], icon: w.icon(id), alt: item.name })}
      groups={[
        {
          rows: [
            [t.type, item.type],
            [t.rarity, <span className={`r-${rarity}`}>{item.rarity}</span>],
            [t.properties, tags.length ? tags.join(' · ') : null],
          ],
        },
        { title: t.stats, rows },
      ]}
    />
  )

  const sections: ArticleSection[] = [
    { title: t.howToGet, body: item.sources.length ? <Sources w={w} item={item} /> : null },
    { title: t.usedIn, body: item.uses.length ? <Uses w={w} item={item} /> : null },
    ...gallerySection(w, shots),
  ]

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.items, href: w.to({ kind: 'index', section: 'items' }) }, { label: item.type }]}
      title={article.name}
      titleClass={`r-${rarity}`}
      variants={
        article.variants.length > 1 && (
          <Variantes
            label={t.variant}
            options={article.variants.map((v) => ({
              href: w.entry('items', v.item.id),
              name: v.label,
              detail: [`${t.level} ${v.item.level}`, mainStat(w, v.item)].filter(Boolean).join(' · '),
              icon: w.icon(v.item.id),
              current: v.item.id === id,
            }))}
          />
        )
      }
      infobox={infobox}
      lead={
        <>
          <p>{fill(t.leadItem(item.type, item.rarity, item.level), { name: <b>{item.name}</b> })}</p>
          {item.description && <blockquote className="flavor">{item.description}</blockquote>}
        </>
      }
      sections={sections}
    />
  )
}

/** Lo que cambia de una variante a otra y se quiere comparar: "Daño 14 - 18" o "Armadura 8". */
function mainStat(w: W, item: Item): string | null {
  for (const l of item.stats.map(statLine)) if ('label' in l && (l.label === w.t.damage || l.label === w.t.armor)) return `${l.label} ${l.value}`
  return null
}

function Sources({ w, item }: { w: W; item: Item }) {
  const { t } = w
  const byKind = new Map<Kind, Source[]>()
  for (const s of item.sources) byKind.set(s.kind, [...(byKind.get(s.kind) ?? []), s])
  return (
    <>
      {SOURCE_ORDER.filter((k) => byKind.has(k)).map((k) => (
        <div className="subsection" key={k}>
          <h3>{t.src[k]}</h3>
          <SourceGroup w={w} item={item} kind={k} list={byKind.get(k)!} />
        </div>
      ))}
    </>
  )
}

function SourceGroup({ w, item, kind, list }: { w: W; item: Item; kind: Kind; list: Source[] }): ReactNode {
  const { t, m, lang } = w
  switch (kind) {
    case 'drop':
    case 'equipment': {
      const drops = list as Extract<Source, { kind: 'drop' | 'equipment' }>[]
      return (
        <>
          {kind === 'equipment' && <p className="note">{t.equipmentNote}</p>}
          <div className="table-wrap">
            <table className="wikitable">
              <thead>
                <tr>
                  <th>{t.sections.creatures}</th>
                  <th className="num">{t.level}</th>
                  {kind === 'drop' && <th className="num">{t.quantity}</th>}
                  <th>{t.zone}</th>
                </tr>
              </thead>
              <tbody>
                {drops.map((s, i) => {
                  const c = m.creatures[s.creature]
                  const st = c && (s.elite && 'level' in c.elite ? c.elite : c.stats)
                  const drop = st?.drops.find((d) => d.item === item.id)
                  const quest = s.kind === 'drop' && s.quest ? s : null
                  return (
                    <tr key={i}>
                      <td>
                        <CreatureLink w={w} id={s.creature} name={s.creature_name} elite={s.elite} />
                        {quest?.quest && quest.quest_name && (
                          <div className="cell-note">{fill(t.dropOnlyQuest('{q}'), { q: <EntryLink w={w} section="quests" id={quest.quest} name={quest.quest_name} /> })}</div>
                        )}
                      </td>
                      <td className="num">{st ? range(lang, st.level, st.level_max) : '—'}</td>
                      {kind === 'drop' && <td className="num">{drop ? <Qty min={drop.min} max={drop.max} /> : '—'}</td>}
                      <td>{c ? joined(c.zones.map((z) => <EntryLink key={z.id} w={w} section="zones" id={z.id} name={z.name} />)) : null}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )
    }
    case 'shop':
      return (
        <div className="table-wrap">
          <table className="wikitable">
            <thead>
              <tr>
                <th>{t.npc}</th>
                <th>{t.role}</th>
                <th className="num">{t.price}</th>
              </tr>
            </thead>
            <tbody>
              {(list as Extract<Source, { kind: 'shop' }>[]).map((s) => (
                <tr key={s.npc}>
                  <td>
                    <EntryLink w={w} section="npcs" id={s.npc} name={s.npc_name} />
                  </td>
                  <td>{m.npcs[s.npc]?.role}</td>
                  <td className="num">
                    <Gold w={w}>{s.price}</Gold>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'craft':
      return (
        <>
          {(list as Extract<Source, { kind: 'craft' }>[]).map((s) => {
            const recipe = m.recipes[s.station]?.recipes.find((r) => r.id === s.recipe)
            if (!recipe) return null
            return (
              <div className="recipe-card" key={s.recipe}>
                <div className="recipe-ingredients">
                  {recipe.ingredients.map((ing) => (
                    <ItemLink key={ing.id} w={w} id={ing.id} name={ing.name} icon="sm">
                      <Qty min={ing.quantity} />
                    </ItemLink>
                  ))}
                </div>
                <div className="recipe-arrow" aria-hidden>
                  →
                </div>
                <div className="recipe-result">
                  <ItemLink w={w} id={recipe.result} name={recipe.result_name} icon="sm">
                    {recipe.result_quantity > 1 && <Qty min={recipe.result_quantity} />}
                  </ItemLink>
                </div>
                <div className="recipe-meta">
                  <EntryLink w={w} section="recipes" id={s.station} name={s.station_name} /> · {t.seconds(recipe.seconds)}
                </div>
              </div>
            )
          })}
        </>
      )
    case 'quest':
      return (
        <ul>
          {(list as Extract<Source, { kind: 'quest' }>[]).map((s) => {
            const q = m.quests[s.quest]
            return (
              <li key={s.quest}>
                <EntryLink w={w} section="quests" id={s.quest} name={s.quest_name} />
                {s.choice && <span className="muted"> ({t.choiceReward})</span>}
                {q && (
                  <span className="muted">
                    {' '}
                    · {t.givenBy} <EntryLink w={w} section="npcs" id={q.npc} name={q.npc_name} />
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )
    case 'gather':
      return (
        <p>
          {t.gatherText}{' '}
          {joined((list as Extract<Source, { kind: 'gather' }>[]).map((s) => <EntryLink key={s.zone} w={w} section="zones" id={s.zone} name={s.zone_name} />))}.
        </p>
      )
    case 'salvage':
      return (
        <ul>
          {(list as Extract<Source, { kind: 'salvage' }>[]).map((s) => (
            <li key={s.material}>{t.salvageText(s.material)}</li>
          ))}
        </ul>
      )
    case 'start':
      return <p>{t.startText}</p>
  }
}

function Uses({ w, item }: { w: W; item: Item }) {
  const { t, m } = w
  const recipes = item.uses.filter((u) => u.kind === 'recipe')
  const quests = item.uses.filter((u) => u.kind === 'quest')
  return (
    <>
      {recipes.length > 0 && (
        <div className="subsection">
          <h3>{t.usedInRecipes}</h3>
          <div className="table-wrap">
            <table className="wikitable">
              <thead>
                <tr>
                  <th>{t.result}</th>
                  <th className="num">{t.quantity}</th>
                  <th>{t.station}</th>
                </tr>
              </thead>
              <tbody>
                {recipes.map((u) => {
                  const need = m.recipes[u.station]?.recipes.find((r) => r.id === u.recipe)?.ingredients.find((i) => i.id === item.id)
                  return (
                    <tr key={u.recipe}>
                      <td>
                        <ItemLink w={w} id={u.result} name={u.result_name} icon="sm" />
                      </td>
                      <td className="num">{need ? <Qty min={need.quantity} /> : '—'}</td>
                      <td>
                        <EntryLink w={w} section="recipes" id={u.station} name={u.station_name} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {quests.length > 0 && (
        <div className="subsection">
          <h3>{t.usedInQuests}</h3>
          <ul>
            {quests.map((u) => (
              <li key={u.quest}>
                <EntryLink w={w} section="quests" id={u.quest} name={u.quest_name} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
