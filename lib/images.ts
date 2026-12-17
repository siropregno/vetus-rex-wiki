// Las capturas de cada página: las ordena y achica scripts/assets.mjs desde imagenes/ y deja
// la lista en public/img/indice.json. Sin capturas (o sin correr assets) no hay imágenes: las
// fichas muestran el ícono o un "sin imagen todavía". Solo servidor.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Lang, Section } from './model'

export type Shot = {
  src: string
  medium: string
  width: number
  height: number
  caption: { es: string; en: string } | null
}

let cache: Record<string, Shot[]> | null = null

function all(): Record<string, Shot[]> {
  if (!cache) {
    const file = path.join(process.cwd(), 'public', 'img', 'indice.json')
    cache = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf-8')) as Record<string, Shot[]>) : {}
  }
  return cache
}

/** Las imágenes de una página, la principal primero. */
export function shotsOf(section: Section, id: string): Shot[] {
  return all()[`${section}/${id}`] ?? []
}

export function captionOf(shot: Shot, lang: Lang): string | null {
  return shot.caption?.[lang] ?? null
}
