'use client'
// Lo chico que necesita JavaScript en todas las páginas: el menú de idioma con bandera (el mismo
// de la web), el botón de menú del celular, la página al azar y el visor de capturas.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Lang } from '@/lib/model'
import { getClientData } from './client-data'

// Las banderas de la web (vetus-rex-web, Navbar.jsx).
function FlagAR() {
  return (
    <svg className="lang-flag" viewBox="0 0 60 30" aria-hidden>
      <rect width="60" height="30" fill="#FFF" />
      <rect width="60" height="10" fill="#74ACDF" />
      <rect y="20" width="60" height="10" fill="#74ACDF" />
      <circle cx="30" cy="15" r="3.5" fill="#F6B40E" />
    </svg>
  )
}

function FlagUS() {
  return (
    <svg className="lang-flag" viewBox="0 0 60 30" aria-hidden>
      <rect width="60" height="30" fill="#B22234" />
      <g fill="#FFF">
        {[1, 3, 5, 7, 9, 11].map((i) => (
          <rect key={i} y={(i * 30) / 13} width="60" height={30 / 13} />
        ))}
      </g>
      <rect width="24" height="16.15" fill="#3C3B6E" />
    </svg>
  )
}

const LANG_NAME: Record<Lang, string> = { es: 'Español', en: 'English' }
const FLAG: Record<Lang, () => ReactNode> = { es: FlagAR, en: FlagUS }

/** El idioma: la misma página en el otro idioma. */
export function LangMenu({ current, hrefs, label }: { current: Lang; hrefs: Record<Lang, string>; label: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [open])
  const Current = FLAG[current]
  return (
    <div className={`lang-dropdown${open ? ' open' : ''}`}>
      <button
        className="lang-toggle"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!open)
        }}
      >
        <Current />
        <span className="lang-arrow">▼</span>
      </button>
      <div className={`lang-menu${open ? ' open' : ''}`}>
        {(['en', 'es'] as Lang[]).map((l, i) => {
          const Flag = FLAG[l]
          return (
            <div key={l}>
              {i > 0 && <div className="dropdown-divider" />}
              <a className={`lang-option${l === current ? ' active' : ''}`} href={hrefs[l]} hrefLang={l} lang={l}>
                <Flag /> {LANG_NAME[l]}
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Las tres rayas de la web: abren el menú de la wiki en el celular. */
export function MenuButton({ label }: { label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      className={`mobile-toggle${open ? ' active' : ''}`}
      aria-label={label}
      aria-expanded={open}
      onClick={() => {
        const root = document.documentElement
        const next = root.dataset.nav !== 'open'
        root.dataset.nav = next ? 'open' : ''
        setOpen(next)
      }}
    >
      <span />
      <span />
      <span />
    </button>
  )
}

export function RandomPage({ lang, className, label, children }: { lang: Lang; className?: string; label?: string; children: ReactNode }) {
  return (
    <a
      href="#"
      className={className}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.preventDefault()
        getClientData(lang).then((d) => {
          const here = window.location.pathname
          const pages = d.pages.filter((p) => p !== here)
          window.location.href = pages[Math.floor(Math.random() * pages.length)] ?? '/'
        })
      }}
    >
      {children}
    </a>
  )
}

/** Un clic en un enlace con data-lightbox abre la captura grande encima de la página. */
export function Lightbox({ closeLabel }: { closeLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [shot, setShot] = useState<{ src: string; alt: string } | null>(null)

  useEffect(() => {
    function click(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const a = (e.target as Element | null)?.closest?.('a[data-lightbox]') as HTMLAnchorElement | null
      if (!a) return
      e.preventDefault()
      setShot({ src: a.href, alt: a.querySelector('img')?.alt ?? '' })
      dialog.current?.showModal()
    }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [])

  return (
    <dialog ref={dialog} className="lightbox" onClick={() => dialog.current?.close()} onClose={() => setShot(null)}>
      {shot && <img src={shot.src} alt={shot.alt} />}
      {shot?.alt && <p>{shot.alt}</p>}
      <button className="lightbox-close" aria-label={closeLabel}>
        ×
      </button>
    </dialog>
  )
}

/** El fondo oscuro detrás del menú abierto en el celular: un toque lo cierra. */
export function NavScrim() {
  return (
    <div
      className="nav-scrim"
      aria-hidden
      onClick={() => {
        document.documentElement.dataset.nav = ''
        document.querySelector('.mobile-toggle')?.classList.remove('active')
      }}
    />
  )
}
