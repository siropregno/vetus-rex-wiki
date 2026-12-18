// La portada. Arriba, el banner con el arte del juego y la franja de piedra con las secciones.
// Abajo, los objetos más raros y para empezar.
import type { ReactNode } from 'react'
import { faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { itemOrder } from '@/lib/articulos'
import { SECTIONS } from '@/lib/model'
import { RARITIES } from '@/lib/rarity'
import type { W } from '@/lib/wiki'
import { Fa } from '../Fa'
import { fill } from '../fill'
import { EntryLink, ItemLink } from '../links'

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="home-box">
      <h2 className="home-box-title">{title}</h2>
      <div className="home-box-body">{children}</div>
    </section>
  )
}

/** El banner y la franja de secciones: van a lo ancho, arriba del menú lateral. */
export function HomeHero({ w }: { w: W }) {
  const { t } = w
  return (
    <>
      <section className="home-banner">
        <div className="home-banner-bg" aria-hidden />
        <div className="home-banner-overlay" aria-hidden />
        <div className="home-banner-inner">
          <div className="home-banner-content">
            <h1 className="home-banner-title">{fill(t.welcome, { accent: <span className="accent">Vetus Rex</span> })}</h1>
            <p className="home-banner-text">{t.welcomeText}</p>
            <div className="home-banner-ctas">
              <a className="button-a" href={w.to({ kind: 'index', section: 'items' })}>
                {t.sections.items} <Fa icon={faArrowRight} />
              </a>
              <a className="button-b" href={w.to({ kind: 'index', section: 'creatures' })}>
                {t.sections.creatures}
              </a>
            </div>
          </div>
        </div>
      </section>
      <nav className="separator" aria-label={t.explore}>
        <ul className="separator-inner">
          {SECTIONS.map((s) => (
            <li key={s}>
              <a className="separator-item" href={w.to({ kind: 'index', section: s })}>
                <span className="separator-label">{t.sections[s]}</span>
                <span className="separator-desc">{t.sectionIntro[s]}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

export function Home({ w }: { w: W }) {
  const { t, m } = w

  const rare = w.items
    .map((a) => a.variants[0].item)
    .filter((it) => RARITIES.indexOf(w.rarity(it.id)) >= RARITIES.indexOf('rare'))
    .sort((a, b) => RARITIES.indexOf(w.rarity(b.id)) - RARITIES.indexOf(w.rarity(a.id)) || itemOrder(a, b))
  const firstQuests = Object.values(m.quests)
    .filter((q) => q.order === 1)
    .sort((a, b) => a.required_level - b.required_level || a.title.localeCompare(b.title))

  return (
    <div className="home">
      <div className="home-grid">
        {rare.length > 0 && (
          <Box title={t.epicItems}>
            <ul className="item-grid">
              {rare.map((it) => (
                <li key={it.id}>
                  <ItemLink w={w} id={it.id} icon="md" />
                </li>
              ))}
            </ul>
          </Box>
        )}
        <Box title={t.newcomers}>
          <p>{t.newcomersText}</p>
          <ul className="home-list">
            <li>
              <a href={w.to({ kind: 'controls' })}>{t.controls}</a>
            </li>
          </ul>
          {firstQuests.length > 0 && (
            <>
              <h3>{t.firstQuests}</h3>
              <ul className="home-list">
                {firstQuests.map((q) => (
                  <li key={q.id}>
                    <EntryLink w={w} section="quests" id={q.id} name={q.title} />
                    <div className="muted small">
                      {q.npc_name} · {t.level} {q.required_level}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Box>
      </div>
    </div>
  )
}
