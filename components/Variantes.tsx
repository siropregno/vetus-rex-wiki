'use client'
// El desplegable de variantes debajo del título de un objeto ("Nogal · Nivel 1"). Es un <details>
// con enlaces: anda sin JavaScript y cada variante es una página. Acá solo se suma lo que se espera
// de un desplegable: un clic afuera o Escape lo cierran.
import { useEffect, useRef } from 'react'

export type VariantOption = { href: string; name: string; detail: string; icon?: string; current: boolean }

export default function Variantes({ label, options }: { label: string; options: VariantOption[] }) {
  const box = useRef<HTMLDetailsElement>(null)
  const current = options.find((o) => o.current) ?? options[0]

  useEffect(() => {
    function click(e: MouseEvent) {
      if (box.current?.open && !box.current.contains(e.target as Node)) box.current.open = false
    }
    function key(e: KeyboardEvent) {
      if (e.key !== 'Escape' || !box.current?.open) return
      box.current.open = false
      box.current.querySelector('summary')?.focus()
    }
    document.addEventListener('click', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('click', click)
      document.removeEventListener('keydown', key)
    }
  }, [])

  return (
    <details className="variants" ref={box}>
      <summary className="variants-toggle">
        <span className="variants-label">{label}</span> <span className="variants-name">{current.name}</span> <span className="variants-detail">{current.detail}</span>
        <span className="variants-arrow" aria-hidden>
          ▼
        </span>
      </summary>
      <ul className="variants-menu">
        {options.map((o) => (
          <li key={o.href}>
            <a href={o.href} aria-current={o.current ? 'page' : undefined}>
              {o.icon && <img className="ico ico-sm" src={o.icon} alt="" width={56} height={56} />}
              <span className="variants-name">{o.name}</span> <span className="variants-detail">{o.detail}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
