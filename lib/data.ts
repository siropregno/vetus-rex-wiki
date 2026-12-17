// Lee los datos del juego (generado/datos/<idioma>.json) una vez por build. Solo del lado del
// servidor (usa fs): los componentes de cliente reciben lo que necesitan ya armado.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Lang, Model } from './model'

const cache = new Map<Lang, Model>()

export const DATA_DIR = path.join(process.cwd(), 'generado', 'datos')

export function load(lang: Lang): Model {
  let m = cache.get(lang)
  if (!m) {
    m = JSON.parse(readFileSync(path.join(DATA_DIR, `${lang}.json`), 'utf-8')) as Model
    cache.set(lang, m)
  }
  return m
}
