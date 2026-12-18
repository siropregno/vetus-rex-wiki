// La búsqueda de la barra de arriba (al estilo de Wowhead: escribís y aparecen las páginas).
// Puro: el índice lo arma el servidor (lib/client-data.ts) y la búsqueda corre en el navegador.
import { fold } from './format'
import type { Rarity } from './rarity'

export type SearchEntry = {
  /** Nombre visible. */
  name: string
  /** Qué es ("Arma · Nivel 3", "Criatura · Nivel 10"). */
  sub: string
  href: string
  /** Ícono del objeto, si tiene. */
  icon?: string
  rarity?: Rarity
  /** Orden de la sección (objetos primero), para desempatar. */
  group: number
  /** En la variante de un objeto ("Arco de caza (nogal)"), el nombre de su artículo ("Arco de caza"). */
  variantOf?: string
}

/** Qué tan bien coincide (menos es mejor); null si no coincide. */
export function score(name: string, query: string): number | null {
  const n = fold(name).trim()
  const q = fold(query).trim().replace(/\s+/g, ' ')
  if (!q) return null
  if (n === q) return 0
  if (n.startsWith(q)) return 1
  const words = n.split(/[\s()\-·,.:]+/).filter(Boolean)
  if (words.some((w) => w.startsWith(q))) return 2
  if (n.includes(q)) return 3
  // varias palabras en cualquier orden: "hierro espada" encuentra "Espada larga (hierro)"
  const tokens = q.split(' ')
  if (tokens.length > 1 && tokens.every((t) => words.some((w) => w.startsWith(t)))) return 4
  return null
}

export function search(entries: readonly SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const hits: { e: SearchEntry; s: number }[] = []
  for (const e of entries) {
    // "arco de caza" ya encuentra el artículo: sus variantes solo aparecen si se las busca por lo suyo
    if (e.variantOf && score(e.variantOf, query) !== null) continue
    const s = score(e.name, query)
    if (s !== null) hits.push({ e, s })
  }
  hits.sort((a, b) => a.s - b.s || a.e.group - b.e.group || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name))
  return hits.slice(0, limit).map((h) => h.e)
}
