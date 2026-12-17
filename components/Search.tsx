'use client'
// La búsqueda de arriba: escribís y aparecen las páginas, con su ícono y qué son. Flechas para
// moverse, Enter para ir, Esc para cerrar, "/" desde cualquier lado para empezar a escribir.
import { useEffect, useId, useRef, useState } from 'react'
import type { Lang } from '@/lib/model'
import { search, type SearchEntry } from '@/lib/search'
import { getClientData } from './client-data'

export default function Search({ lang, placeholder, hint, noResults }: { lang: Lang; placeholder: string; hint: string; noResults: string }) {
  const [entries, setEntries] = useState<SearchEntry[] | null>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()

  const hits = entries && q.trim() ? search(entries, q, 10) : []

  function load() {
    if (!entries) getClientData(lang).then((d) => setEntries(d.search), () => setEntries([]))
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function go(entry: SearchEntry | undefined) {
    if (entry) window.location.href = entry.href
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, Math.max(hits.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(hits[active] ?? hits[0])
    } else if (e.key === 'Escape') {
      setOpen(false)
      input.current?.blur()
    }
  }

  const showList = open && q.trim().length > 0
  return (
    <div className="search" role="search">
      <svg className="search-icon" viewBox="0 0 24 24" aria-hidden>
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        ref={input}
        type="search"
        value={q}
        placeholder={placeholder}
        aria-label={placeholder}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && hits[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        onFocus={() => {
          load()
          setOpen(true)
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
      />
      <kbd className="search-key" aria-hidden>
        /
      </kbd>
      {showList && (
        <ul className="search-results" id={listId} role="listbox">
          {entries === null ? (
            <li className="search-empty">…</li>
          ) : hits.length === 0 ? (
            <li className="search-empty">{noResults.replace('{q}', q.trim())}</li>
          ) : (
            hits.map((h, i) => (
              <li key={h.href} id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : undefined} onMouseEnter={() => setActive(i)}>
                <a href={h.href} onMouseDown={(e) => e.preventDefault()} onClick={() => go(h)}>
                  {h.icon ? <img className="ico ico-sm" src={h.icon} alt="" width={56} height={56} /> : <span className="ico ico-sm ico-letter">{h.name.slice(0, 1)}</span>}
                  <span className="search-text">
                    <span className={h.rarity ? `search-name r-${h.rarity}` : 'search-name'}>{h.name}</span>
                    <span className="search-sub">{h.sub}</span>
                  </span>
                </a>
              </li>
            ))
          )}
        </ul>
      )}
      {open && !q.trim() && <div className="search-results search-hint">{hint}</div>}
    </div>
  )
}
