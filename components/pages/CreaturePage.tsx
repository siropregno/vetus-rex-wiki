// Una criatura: ficha con sus stats, la comparación con su versión élite, poderes, las fases y
// ataques de los jefes (como en el Atlas) y el botín.
import { decimal, int, range } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import { hasElite, type Creature, type CreatureStats } from '@/lib/model'
import { creatureSubtitle, hasChances, type W } from '@/lib/wiki'
import { SECTION_ICON } from '../icons'
import { Article, Infobox, InfoboxImage, With3D, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { EntryLink, Gold, ItemLink, Qty, joined } from '../links'

export function CreaturePage({ w, id }: { w: W; id: string }) {
  const { t, m, lang } = w
  const c = m.creatures[id]
  const s = c.stats
  const shots = shotsOf('creatures', id)
  const elite = hasElite(c) ? c.elite : null
  const zones = joined(c.zones.map((z) => <EntryLink key={z.id} w={w} section="zones" id={z.id} name={z.name} />))
  const chances = hasChances(m)

  const infobox = (
    <Infobox
      title={c.name}
      image={
        <With3D w={w} section="creatures" id={id} noImage={!shots[0]}>
          <InfoboxImage w={w} shot={shots[0]} alt={c.name} fallback={SECTION_ICON.creatures} />
        </With3D>
      }
      groups={[
        {
          rows: [
            [t.rank, creatureSubtitle(c)],
            [t.where, c.zones.length ? zones : null],
          ],
        },
        { title: t.stats, rows: statRows(w, s) },
      ]}
    />
  )

  const sections: ArticleSection[] = [
    elite && {
      title: t.eliteVersion,
      body: <EliteTable w={w} c={c} elite={elite} />,
    },
    s.powers.length > 0 && {
      title: t.powers,
      body: (
        <ul className="powers">
          {s.powers.map((p) => (
            <li key={p.id}>
              <b>{p.name}</b> <span className="muted">({t.powerRank(p.rank)})</span>
            </li>
          ))}
        </ul>
      ),
    },
    ...c.notes.map((n) => ({
      title: n.title,
      body: (
        <dl className="notes">
          {n.rows.map((r, i) => (
            <div key={i} className="note-row">
              <dt>{r.name}</dt>
              <dd>{r.text}</dd>
            </div>
          ))}
        </dl>
      ),
    })),
    {
      title: t.loot,
      body: (
        <>
          <LootTable w={w} st={s} chances={chances} />
          {elite && (
            <div className="subsection">
              <h3>
                {t.loot} ({t.eliteShort})
              </h3>
              <LootTable w={w} st={elite} chances={chances} />
            </div>
          )}
          {!chances && <p className="note">{t.chanceNote}</p>}
        </>
      ),
    },
    ...gallerySection(w, shots),
  ].filter((x): x is ArticleSection => Boolean(x))

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.creatures, href: w.to({ kind: 'index', section: 'creatures' }) }]}
      title={c.name}
      tagline={
        <>
          <span className="chip">{creatureSubtitle(c)}</span>
          <span className="chip">
            {t.level} {range(lang, s.level, s.level_max)}
          </span>
        </>
      }
      infobox={infobox}
      lead={
        <p>
          {fill(t.leadCreature(range(lang, s.level, s.level_max), s.rank), { name: <b>{c.name}</b> })}
          {c.zones.length > 0 && (
            <>
              {' '}
              {t.where}: {zones}.
            </>
          )}
        </p>
      }
      sections={sections}
    />
  )
}

function statRows(w: W, s: CreatureStats): [string, string][] {
  const { t, lang } = w
  return [
    [t.level, range(lang, s.level, s.level_max)],
    [t.health, range(lang, s.health, s.health_max)],
    [t.damage, range(lang, s.damage, s.damage_max)],
    [t.armor, int(lang, s.armor)],
    [t.speed, `${decimal(lang, s.speed)} ${t.speedUnit}`],
  ]
}

function EliteTable({ w, c, elite }: { w: W; c: Creature; elite: CreatureStats }) {
  const { t } = w
  const normal = statRows(w, c.stats)
  const strong = statRows(w, elite)
  return (
    <div className="table-wrap">
      <table className="wikitable compare">
        <thead>
          <tr>
            <th />
            <th className="num">{t.normal}</th>
            <th className="num elite-col">{t.elite}</th>
          </tr>
        </thead>
        <tbody>
          {normal.map(([label, value], i) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="num">{value}</td>
              <td className="num elite-col">{strong[i][1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LootTable({ w, st, chances }: { w: W; st: CreatureStats; chances: boolean }) {
  const { t, lang } = w
  return (
    <div className="table-wrap">
      <table className="wikitable loot">
        <thead>
          <tr>
            <th>{t.item}</th>
            <th className="num">{t.quantity}</th>
            {chances && <th className="num">{t.chance}</th>}
          </tr>
        </thead>
        <tbody>
          {st.drops.map((d) => (
            <tr key={d.item}>
              <td>
                <ItemLink w={w} id={d.item} name={d.name} icon="sm" />
              </td>
              <td className="num">
                <Qty min={d.min} max={d.max} />
              </td>
              {chances && <td className="num">{typeof d.chance === 'number' ? `${d.chance} %` : '—'}</td>}
            </tr>
          ))}
          {st.equipment_chance > 0 && (
            <tr>
              <td className="muted">{t.randomEquipment}</td>
              <td className="num">
                <Qty min={1} />
              </td>
              {chances && <td className="num">{Math.round(st.equipment_chance)} %</td>}
            </tr>
          )}
          {st.gold_max > 0 && (
            <tr>
              <td>{t.gold}</td>
              <td className="num">
                <Gold w={w}>{range(lang, st.gold_min, st.gold_max)}</Gold>
              </td>
              {chances && <td />}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
