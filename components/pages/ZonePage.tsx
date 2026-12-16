// Una zona: qué criaturas aparecen (con su nivel) y qué se recolecta.
import { int, range } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import { creatureSubtitle, type W } from '@/lib/wiki'
import { SECTION_ICON } from '../icons'
import { Article, Infobox, InfoboxImage, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { CreatureLink, ItemLink } from '../links'

export function ZonePage({ w, id }: { w: W; id: string }) {
  const { t, m, lang } = w
  const z = m.zones[id]
  const shots = shotsOf('zones', id)
  const creatures = z.creatures.map((c) => m.creatures[c.id]).filter(Boolean)
  const levels = creatures.flatMap((c) => [c.stats.level, c.stats.level_max])

  const infobox = (
    <Infobox
      title={z.name}
      image={<InfoboxImage w={w} shot={shots[0]} alt={z.name} fallback={SECTION_ICON.zones} />}
      groups={[
        {
          rows: [
            [t.level, levels.length ? range(lang, Math.min(...levels), Math.max(...levels)) : null],
            [t.sections.creatures, z.creatures.length ? String(z.creatures.length) : null],
            [t.materialsHere, z.materials.length ? String(z.materials.length) : null],
          ],
        },
      ]}
    />
  )

  const sections: ArticleSection[] = [
    z.creatures.length > 0 && {
      title: t.creaturesHere,
      body: (
        <div className="table-wrap">
          <table className="wikitable">
            <thead>
              <tr>
                <th>{t.name}</th>
                <th className="num">{t.level}</th>
                <th>{t.rank}</th>
                <th className="num">{t.health}</th>
              </tr>
            </thead>
            <tbody>
              {z.creatures.map((ref) => {
                const c = m.creatures[ref.id]
                return (
                  <tr key={ref.id}>
                    <td>
                      <CreatureLink w={w} id={ref.id} name={ref.name} />
                    </td>
                    <td className="num">{c ? range(lang, c.stats.level, c.stats.level_max) : '—'}</td>
                    <td>{c ? creatureSubtitle(c) : '—'}</td>
                    <td className="num">{c ? int(lang, c.stats.health) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ),
    },
    z.materials.length > 0 && {
      title: t.materialsHere,
      body: (
        <ul className="item-grid">
          {z.materials.map((mat) => (
            <li key={mat.id}>
              <ItemLink w={w} id={mat.id} name={mat.name} icon="md" />
            </li>
          ))}
        </ul>
      ),
    },
    ...gallerySection(w, shots),
  ].filter((x): x is ArticleSection => Boolean(x))

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.zones, href: w.to({ kind: 'index', section: 'zones' }) }]}
      title={z.name}
      infobox={infobox}
      lead={<p>{fill(t.leadZone, { name: <b>{z.name}</b> })}</p>}
      sections={sections}
    />
  )
}
