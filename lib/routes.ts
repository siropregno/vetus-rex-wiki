// Direcciones del sitio. Las mismas que tenía con VitePress, para no romper links de afuera:
//   español en la raíz:  /  /objetos/  /objetos/long_sword_iron  /controles
//   inglés en /en/:      /en/  /en/items/  /en/items/long_sword_iron  /en/controls
// La carpeta de cada sección sale de los datos (sections), en el idioma de la página.
// Puro: sin fs, lo usan también los componentes de cliente.
import { SECTIONS, entryName, type Lang, type Model, type Section } from './model'

export const SITE = 'https://wiki.vetusrex.online'
export const OFFICIAL = 'https://vetusrex.online'

export type Page =
  | { kind: 'home' }
  | { kind: 'controls' }
  | { kind: 'index'; section: Section }
  | { kind: 'entry'; section: Section; id: string }

export type Sections = Model['sections']

/** La parte de la dirección después del prefijo del idioma ("/" o "/en/"), en pedazos. */
export function segments(sections: Sections, page: Page): string[] {
  switch (page.kind) {
    case 'home':
      return []
    case 'controls':
      return [sections.controls]
    case 'index':
      return [sections[page.section]]
    case 'entry':
      return [sections[page.section], page.id]
  }
}

/** La dirección de una página. Los índices llevan barra al final (/objetos/), como antes. */
export function href(lang: Lang, sections: Sections, page: Page): string {
  const base = lang === 'es' ? '/' : '/en/'
  const parts = segments(sections, page).map(encodeURIComponent)
  if (parts.length === 0) return base
  return base + parts.join('/') + (page.kind === 'index' ? '/' : '')
}

export function canonical(lang: Lang, sections: Sections, page: Page): string {
  return SITE + href(lang, sections, page)
}

/** Qué página es una dirección (los pedazos después del prefijo del idioma); null si no existe. */
export function resolve(m: Model, parts: readonly string[] | undefined): Page | null {
  const p = (parts ?? []).map((s) => decodeURIComponent(s))
  if (p.length === 0) return { kind: 'home' }
  const section = SECTIONS.find((s) => m.sections[s] === p[0])
  if (p.length === 1) {
    if (p[0] === m.sections.controls) return { kind: 'controls' }
    return section ? { kind: 'index', section } : null
  }
  if (p.length === 2 && section && entryName(m, section, p[1]) !== undefined) {
    return { kind: 'entry', section, id: p[1] }
  }
  return null
}

/** Todas las páginas de un idioma: portada, controles, un índice por sección y cada entrada. */
export function allPages(m: Model): Page[] {
  const pages: Page[] = [{ kind: 'home' }, { kind: 'controls' }]
  for (const section of SECTIONS) {
    pages.push({ kind: 'index', section })
    for (const id of Object.keys(m[section])) pages.push({ kind: 'entry', section, id })
  }
  return pages
}
