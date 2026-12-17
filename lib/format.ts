// Números y rangos como los muestra el juego, en el idioma de la página. Puro.
import type { Lang } from './model'

const LOCALE: Record<Lang, string> = { es: 'es-AR', en: 'en-US' }

/** 6000 -> "6.000" (es) / "6,000" (en). */
export function int(lang: Lang, n: number): string {
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(n)
}

/** Con un decimal fijo: 3 -> "3,0" (es) / "3.0" (en). */
export function decimal(lang: Lang, n: number): string {
  return new Intl.NumberFormat(LOCALE[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)
}

/** Un valor o un rango: (5, 5) -> "5"; (8, 11) -> "8–11". */
export function range(lang: Lang, min: number, max: number): string {
  return min === max ? int(lang, min) : `${int(lang, min)}–${int(lang, max)}`
}

/** Una línea del tooltip del juego, "Daño: 14 - 18" -> {label: "Daño", value: "14 - 18"}; sin ":" es una etiqueta ("Una mano"). */
export function statLine(line: string): { label: string; value: string } | { tag: string } {
  const i = line.indexOf(': ')
  if (i <= 0) return { tag: line }
  return { label: line.slice(0, i), value: line.slice(i + 2) }
}

/** Para buscar y ordenar sin que importen mayúsculas ni tildes: "Araña Élite" -> "arana elite". */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
