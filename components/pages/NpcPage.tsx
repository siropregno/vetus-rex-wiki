// Un personaje: su oficio, las misiones que da (en orden) y lo que vende.
import { int } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import type { W } from '@/lib/wiki'
import { SECTION_ICON } from '../icons'
import { Article, Infobox, InfoboxImage, With3D, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { EntryLink, Gold, ItemLink } from '../links'

export function NpcPage({ w, id }: { w: W; id: string }) {
  const { t, m, lang } = w
  const n = m.npcs[id]
  const shots = shotsOf('npcs', id)

  const infobox = (
    <Infobox
      title={n.name}
      image={
        <With3D w={w} section="npcs" id={id} noImage={!shots[0]}>
          <InfoboxImage w={w} shot={shots[0]} alt={n.name} fallback={SECTION_ICON.npcs} />
        </With3D>
      }
      groups={[
        {
          rows: [
            [t.role, n.role],
            [t.quests, n.quests.length ? String(n.quests.length) : null],
            [t.shop, n.shop.length ? t.itemsCount(n.shop.length) : null],
          ],
        },
      ]}
    />
  )

  const sections: ArticleSection[] = [
    n.quests.length > 0 && {
      title: t.quests,
      body: (
        <div className="table-wrap">
          <table className="wikitable">
            <thead>
              <tr>
                <th className="num">#</th>
                <th>{t.quest}</th>
                <th className="num">{t.level}</th>
                <th className="num">{t.xp}</th>
                <th className="num">{t.gold}</th>
              </tr>
            </thead>
            <tbody>
              {n.quests.map((ref, i) => {
                const q = m.quests[ref.id]
                return (
                  <tr key={ref.id}>
                    <td className="num muted">{i + 1}</td>
                    <td>
                      <EntryLink w={w} section="quests" id={ref.id} name={ref.title} />
                    </td>
                    <td className="num">{q?.required_level ?? '—'}</td>
                    <td className="num">{q ? int(lang, q.xp) : '—'}</td>
                    <td className="num">{q?.gold ? <Gold w={w}>{int(lang, q.gold)}</Gold> : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ),
    },
    n.shop.length > 0 && {
      title: t.shop,
      body: (
        <div className="table-wrap">
          <table className="wikitable">
            <thead>
              <tr>
                <th>{t.item}</th>
                <th>{t.type}</th>
                <th className="num">{t.price}</th>
              </tr>
            </thead>
            <tbody>
              {n.shop.map((s) => (
                <tr key={s.id}>
                  <td>
                    <ItemLink w={w} id={s.id} name={s.name} icon="sm" />
                  </td>
                  <td className="muted">{m.items[s.id]?.type}</td>
                  <td className="num">
                    <Gold w={w}>{int(lang, s.price)}</Gold>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
    ...gallerySection(w, shots),
  ].filter((x): x is ArticleSection => Boolean(x))

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.npcs, href: w.to({ kind: 'index', section: 'npcs' }) }]}
      title={n.name}
      tagline={<span className="chip">{n.role}</span>}
      infobox={infobox}
      lead={<p>{fill(t.leadNpc(n.role), { name: <b>{n.name}</b> })}</p>}
      sections={sections}
    />
  )
}
