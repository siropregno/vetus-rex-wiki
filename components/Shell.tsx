// El marco de todas las páginas. La wiki es un sitio aparte de la web (vetusrex.online), con su
// propia barra y su propio pie, pero con la misma cara: el negro de la barra con el filo de
// bronce, el logo, los botones de medallón, las ranuras talladas y el menú de idioma con bandera.
// Estructura de wiki: arriba la búsqueda (Fandom, Wowhead), a la izquierda el menú (Wikipedia).
import type { ReactNode } from 'react'
import { faInstagram, faXTwitter, faYoutube } from '@fortawesome/free-brands-svg-icons'
import { faArrowUpRightFromSquare, faDatabase, faDice, faHouse } from '@fortawesome/free-solid-svg-icons'
import { load } from '@/lib/data'
import { SECTIONS, type Lang } from '@/lib/model'
import { OFFICIAL, href, type Page } from '@/lib/routes'
import type { W } from '@/lib/wiki'
import { LangMenu, Lightbox, MenuButton, NavScrim, RandomPage } from './Chrome'
import { Fa } from './Fa'
import { SECTION_ICON } from './icons'
import Search from './Search'
import Tooltips from './Tooltips'

/** Las redes del juego (las mismas que enlaza la web). */
const SOCIALS = [
  { label: 'X / Twitter', href: 'https://x.com/vetusrex', icon: faXTwitter },
  { label: 'Instagram', href: 'https://instagram.com/vetusrexofficial', icon: faInstagram },
  { label: 'YouTube', href: 'https://youtube.com/@vetusrexofficial', icon: faYoutube },
]

export default function Shell({ w, page, hero, children }: { w: W; page: Page; hero?: ReactNode; children: ReactNode }) {
  const { t, lang, m } = w
  const other: Lang = lang === 'es' ? 'en' : 'es'
  const hrefs: Record<Lang, string> = { [lang]: href(lang, m.sections, page), [other]: href(other, load(other).sections, page) } as Record<Lang, string>
  const active = page.kind === 'index' || page.kind === 'entry' ? page.section : page.kind
  const count = (s: (typeof SECTIONS)[number]) => Object.keys(m[s]).length
  const total = SECTIONS.reduce((n, s) => n + count(s), 0)
  const home = w.to({ kind: 'home' })
  const official = `${OFFICIAL}/${lang}`

  return (
    <>
      <a className="skip" href="#content">
        {t.skip}
      </a>

      <header className="wiki-header">
        <div className="wiki-header-inner">
          <MenuButton label={t.menu} />
          <a className="brand" href={home} aria-label={t.site}>
            <img src="/logo-nav.webp" alt="" width={311} height={132} />
            <span className="brand-wiki">{t.wiki}</span>
          </a>
          <Search lang={lang} placeholder={t.search} hint={t.searchHint} noResults={t.noResults('{q}')} />
          <div className="header-actions">
            <RandomPage lang={lang} className="medal-button" label={t.random}>
              <Fa icon={faDice} />
            </RandomPage>
            <LangMenu current={lang} hrefs={hrefs} label={t.changeLanguage} />
            <a className="button-b button-sm header-official" href={official}>
              {t.official} <Fa icon={faArrowUpRightFromSquare} />
            </a>
          </div>
        </div>
      </header>

      {hero}

      <div className="layout">
        <aside className="sidebar" aria-label={t.navigation}>
          <div className="nav-block">
            <div className="nav-head">{t.wiki}</div>
            <ul>
              <li className={active === 'home' ? 'active' : undefined}>
                <a href={home}>
                  <Fa icon={faHouse} className="nav-icon" />
                  <span className="nav-label">{t.home}</span>
                </a>
              </li>
              {SECTIONS.map((s) => (
                <li key={s} className={active === s ? 'active' : undefined}>
                  <a href={w.to({ kind: 'index', section: s })}>
                    <Fa icon={SECTION_ICON[s]} className="nav-icon" />
                    <span className="nav-label">{t.sections[s]}</span>
                    <span className="nav-count">{count(s)}</span>
                  </a>
                </li>
              ))}
              <li className={active === 'controls' ? 'active' : undefined}>
                <a href={w.to({ kind: 'controls' })}>
                  <Fa icon={SECTION_ICON.controls} className="nav-icon" />
                  <span className="nav-label">{t.controls}</span>
                </a>
              </li>
            </ul>
          </div>
          <div className="nav-block">
            <div className="nav-head">{t.tools}</div>
            <ul>
              <li>
                <RandomPage lang={lang}>
                  <Fa icon={faDice} className="nav-icon" />
                  <span className="nav-label">{t.random}</span>
                </RandomPage>
              </li>
              <li>
                <a href={`/datos/${lang}.json`}>
                  <Fa icon={faDatabase} className="nav-icon" />
                  <span className="nav-label">{t.rawData}</span>
                </a>
              </li>
              <li>
                <a href={official}>
                  <Fa icon={faArrowUpRightFromSquare} className="nav-icon" />
                  <span className="nav-label">{t.official}</span>
                </a>
              </li>
            </ul>
          </div>
        </aside>
        <NavScrim />

        <main id="content" className="content">
          {children}
        </main>
      </div>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-col footer-about">
            <a className="footer-brand" href={home}>
              <img src="/logo-nav.webp" alt="Vetus Rex" width={311} height={132} loading="lazy" />
              <span className="brand-wiki">{t.wiki}</span>
            </a>
            <p>{t.tagline}</p>
            <p className="footer-count">{t.articles(total)}</p>
          </div>
          <div className="footer-col">
            <h3 className="footer-heading">{t.wiki}</h3>
            <nav className="footer-links footer-links-2" aria-label={t.wiki}>
              {SECTIONS.map((s) => (
                <a key={s} href={w.to({ kind: 'index', section: s })}>
                  {t.sections[s]}
                </a>
              ))}
              <a href={w.to({ kind: 'controls' })}>{t.controls}</a>
            </nav>
          </div>
          <div className="footer-col">
            <h3 className="footer-heading">{t.siteShort}</h3>
            <nav className="footer-links" aria-label={t.siteShort}>
              <a href={official}>{t.official}</a>
              <a href={`${official}/support`}>{t.support}</a>
            </nav>
            <div className="footer-socials">
              {SOCIALS.map((s) => (
                <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                  <Fa icon={s.icon} />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p className="footer-copy">{t.rights}</p>
          <p className="footer-copy">{t.footer}</p>
        </div>
      </footer>

      <Tooltips lang={lang} useHint={t.useHint} />
      <Lightbox closeLabel={t.close} />
    </>
  )
}
