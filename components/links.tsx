// Enlaces a otras páginas de la wiki. Los de objetos y criaturas llevan data-tip: al pasar el
// mouse aparece su tooltip (components/Tooltips.tsx), como en Wowhead.
import { Fragment, type ReactNode } from 'react'
import type { Section } from '@/lib/model'
import type { W } from '@/lib/wiki'

export function Icon({ src, size = 'sm', alt = '' }: { src?: string; size?: 'xs' | 'sm' | 'md' | 'lg'; alt?: string }) {
  if (!src) return <span className={`ico ico-${size} ico-empty`} aria-hidden />
  return <img className={`ico ico-${size}`} src={src} alt={alt} loading="lazy" decoding="async" width={56} height={56} />
}

/** Un objeto: ícono chico y nombre en el color de su rareza. */
export function ItemLink({ w, id, name, icon = 'xs', children }: { w: W; id: string; name?: string; icon?: 'xs' | 'sm' | 'md' | false; children?: ReactNode }) {
  const item = w.m.items[id]
  const label = name ?? item?.name ?? id
  if (!item) return <span className="missing">{label}</span>
  return (
    <a className={`item-link r-${w.rarity(id)}`} href={w.entry('items', id)} data-tip={`items/${id}`}>
      {icon && <Icon src={w.icon(id)} size={icon} />}
      <span>{label}</span>
      {children}
    </a>
  )
}

export function CreatureLink({ w, id, name, elite }: { w: W; id: string; name?: string; elite?: boolean }) {
  const c = w.m.creatures[id]
  const label = name ?? c?.name ?? id
  if (!c) return <span className="missing">{label}</span>
  return (
    <a href={w.entry('creatures', id)} data-tip={`creatures/${id}`}>
      {label}
      {elite && <span className="badge badge-elite">{w.t.eliteShort}</span>}
    </a>
  )
}

/** Zonas, misiones, estaciones y personajes. */
export function EntryLink({ w, section, id, name }: { w: W; section: Exclude<Section, 'items' | 'creatures'>; id: string; name: string }) {
  const exists = section === 'quests' ? w.m.quests[id] : w.m[section][id]
  if (!exists) return <span className="missing">{name}</span>
  return <a href={w.entry(section, id)}>{name}</a>
}

/** "×3" o "×1–3". */
export function Qty({ min, max = min }: { min: number; max?: number }) {
  return <span className="qty">×{min === max ? min : `${min}–${max}`}</span>
}

/** Una cantidad de oro con su moneda. */
export function Gold({ w, children }: { w: W; children: ReactNode }) {
  return (
    <span className="gold">
      {children}&nbsp;<span className="coin" aria-label={w.t.gold}>{w.t.goldUnit}</span>
    </span>
  )
}

/** Separa con comas una lista de nodos. */
export function joined(nodes: ReactNode[], sep: ReactNode = ', '): ReactNode[] {
  return nodes.flatMap((n, i) => [
    ...(i === 0 ? [] : [<Fragment key={`s${i}`}>{sep}</Fragment>]),
    <Fragment key={i}>{n}</Fragment>,
  ])
}
