'use client'
// Tabla ordenable y filtrable (las listas de objetos, criaturas, misiones...). El HTML sale
// completo del servidor; en el navegador se suma ordenar por columna, filtrar por nombre y
// las pestañas por tipo.
import { useMemo, useState, type ReactNode } from 'react'
import { fold } from '@/lib/format'

export type Column = { label: string; numeric?: boolean; sortable?: boolean; className?: string }
export type Row = {
  key: string
  cells: ReactNode[]
  /** Valor para ordenar, uno por columna. */
  sort: (string | number)[]
  /** Texto para el filtro (el nombre). */
  text: string
  /** Pestaña a la que pertenece (por ejemplo el tipo de objeto). */
  group?: string
}

export default function SortTable({
  columns,
  rows,
  groups,
  allLabel,
  filterLabel,
  caption,
}: {
  columns: Column[]
  rows: Row[]
  groups?: { id: string; label: string; count: number }[]
  allLabel?: string
  filterLabel?: string
  caption?: string
}) {
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null)
  const [group, setGroup] = useState<string | null>(null)
  const [q, setQ] = useState('')

  const shown = useMemo(() => {
    const fq = fold(q.trim())
    let r = rows.filter((row) => (!group || row.group === group) && (!fq || fold(row.text).includes(fq)))
    if (sort) {
      const { col, dir } = sort
      r = [...r].sort((a, b) => {
        const x = a.sort[col]
        const y = b.sort[col]
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
        return c * dir
      })
    }
    return r
  }, [rows, group, q, sort])

  function toggle(col: number) {
    setSort((s) => (s && s.col === col ? (s.dir === 1 ? { col, dir: -1 } : null) : { col, dir: 1 }))
  }

  return (
    <div className="sort-table">
      {(groups || filterLabel) && (
        <div className="table-tools">
          {groups && (
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={group === null} className={group === null ? 'tab active' : 'tab'} onClick={() => setGroup(null)}>
                {allLabel} <span className="tab-count">{rows.length}</span>
              </button>
              {groups.map((g) => (
                <button key={g.id} role="tab" aria-selected={group === g.id} className={group === g.id ? 'tab active' : 'tab'} onClick={() => setGroup(g.id)}>
                  {g.label} <span className="tab-count">{g.count}</span>
                </button>
              ))}
            </div>
          )}
          {filterLabel && (
            <input className="table-filter" type="search" value={q} placeholder={filterLabel} aria-label={filterLabel} onChange={(e) => setQ(e.target.value)} />
          )}
        </div>
      )}
      <div className="table-wrap">
        <table className="wikitable">
          {caption && <caption>{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c, i) => {
                const sortable = c.sortable !== false
                const dir = sort?.col === i ? sort.dir : 0
                return (
                  <th key={i} className={[c.numeric ? 'num' : '', c.className ?? ''].join(' ').trim() || undefined} aria-sort={dir === 1 ? 'ascending' : dir === -1 ? 'descending' : undefined}>
                    {sortable ? (
                      <button className="th-sort" onClick={() => toggle(i)}>
                        {c.label}
                        <span className={`sort-mark${dir ? ' on' : ''}`} aria-hidden>
                          {dir === -1 ? '▼' : dir === 1 ? '▲' : '⇅'}
                        </span>
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.key}>
                {row.cells.map((cell, i) => (
                  <td key={i} className={[columns[i]?.numeric ? 'num' : '', columns[i]?.className ?? ''].join(' ').trim() || undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="empty">
                  —
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
