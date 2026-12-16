// Una misión: quién la da, el texto, los objetivos, las recompensas y su lugar en la cadena de
// misiones de ese personaje.
import { int } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import type { Quest } from '@/lib/model'
import type { W } from '@/lib/wiki'
import { SECTION_ICON } from '../icons'
import { Article, Infobox, InfoboxImage, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { EntryLink, Gold, ItemLink } from '../links'

export function questChain(w: W, q: Quest): Quest[] {
  return Object.values(w.m.quests)
    .filter((x) => x.npc === q.npc)
    .sort((a, b) => a.order - b.order)
}

export function QuestPage({ w, id }: { w: W; id: string }) {
  const { t, m, lang } = w
  const q = m.quests[id]
  const shots = shotsOf('quests', id)
  const chain = questChain(w, q)
  const npc = <EntryLink w={w} section="npcs" id={q.npc} name={q.npc_name} />
  // objetos que pide o que solo caen con esta misión activa
  const questItems = Object.values(m.items).filter(
    (it) => it.uses.some((u) => u.kind === 'quest' && u.quest === id) || it.sources.some((s) => s.kind === 'drop' && s.quest === id),
  )

  const infobox = (
    <Infobox
      title={q.title}
      image={shots[0] ? <InfoboxImage w={w} shot={shots[0]} alt={q.title} fallback={SECTION_ICON.quests} /> : undefined}
      groups={[
        {
          rows: [
            [t.givenBy, npc],
            [t.requiredLevel, String(q.required_level)],
            [t.questChain, chain.length > 1 ? `${q.order} / ${chain.length}` : null],
          ],
        },
        {
          title: t.rewards,
          rows: [
            [t.xp, q.xp ? int(lang, q.xp) : null],
            [t.gold, q.gold ? <Gold w={w}>{int(lang, q.gold)}</Gold> : null],
          ],
        },
      ]}
    />
  )

  const sections: ArticleSection[] = [
    q.description && { title: t.description, body: <blockquote className="quest-text">{q.description}</blockquote> },
    q.objectives.length > 0 && {
      title: t.objectives,
      body: (
        <ul className="objectives">
          {q.objectives.map((o, i) => (
            <li key={i}>
              {o.text}
              {o.count > 1 && <span className="muted"> ×{o.count}</span>}
            </li>
          ))}
        </ul>
      ),
    },
    questItems.length > 0 && {
      title: t.sections.items,
      body: (
        <ul className="item-grid">
          {questItems.map((it) => (
            <li key={it.id}>
              <ItemLink w={w} id={it.id} icon="md" />
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: t.rewards,
      body: (
        <>
          <ul className="rewards">
            {q.xp > 0 && (
              <li>
                <span className="xp">{int(lang, q.xp)}</span> {t.xp.toLowerCase()}
              </li>
            )}
            {q.gold > 0 && (
              <li>
                <Gold w={w}>{int(lang, q.gold)}</Gold>
              </li>
            )}
          </ul>
          {q.items.length > 0 && (
            <ul className="item-grid">
              {q.items.map((r) => (
                <li key={r.id}>
                  <ItemLink w={w} id={r.id} name={r.name} icon="md" />
                </li>
              ))}
            </ul>
          )}
          {q.choices.length > 0 && (
            <div className="subsection">
              <h3>{t.chooseOne}</h3>
              <ul className="item-grid">
                {q.choices.map((r) => (
                  <li key={r.id}>
                    <ItemLink w={w} id={r.id} name={r.name} icon="md" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ),
    },
    chain.length > 1 && {
      title: t.questChain,
      body: (
        <ol className="chain">
          {chain.map((x) => (
            <li key={x.id} className={x.id === id ? 'current' : undefined}>
              {x.id === id ? <b>{x.title}</b> : <EntryLink w={w} section="quests" id={x.id} name={x.title} />}
              <span className="muted">
                {' '}
                · {t.level} {x.required_level}
              </span>
            </li>
          ))}
        </ol>
      ),
    },
    ...gallerySection(w, shots),
  ].filter((x): x is ArticleSection => Boolean(x))

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.quests, href: w.to({ kind: 'index', section: 'quests' }) }, { label: q.npc_name, href: w.entry('npcs', q.npc) }]}
      title={q.title}
      tagline={
        <>
          <span className="chip">{t.quest}</span>
          <span className="chip">
            {t.level} {q.required_level}
          </span>
        </>
      }
      infobox={infobox}
      lead={<p>{fill(t.leadQuest(q.required_level), { name: <b>{q.title}</b>, npc })}</p>}
      sections={sections}
    />
  )
}
