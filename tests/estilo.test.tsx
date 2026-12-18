// La cara de la wiki: poco adorno y piedra. Lo que no tiene que volver (íconos de sección,
// etiquetas con gema, títulos en degradado, cuadros vacíos de "sin imagen"), lo que no se toca (los
// paneles astillados, los botones de medallón, las pestañas talladas) y que, al sacar las
// etiquetas, lo que decían siga estando en la ficha. Las reglas, arriba de todo en styles/wiki.css.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { renderPage } from '@/components/render'
import { range } from '@/lib/format'
import type { Lang } from '@/lib/model'
import { view3d } from '@/lib/modelos'
import { allPages, segments, type Page } from '@/lib/routes'
import { creatureSubtitle, wiki } from '@/lib/wiki'

const LANGS: Lang[] = ['es', 'en']

async function html(lang: Lang, page: Page): Promise<string> {
  const ruta = segments(wiki(lang).m.sections, page)
  return renderToStaticMarkup(await renderPage(lang, { params: Promise.resolve({ ruta }) }))
}

const rendered = await Promise.all(
  LANGS.flatMap((lang) => allPages(wiki(lang).m).map(async (page) => ({ lang, page, name: `${lang} ${JSON.stringify(page)}`, out: await html(lang, page) }))),
)

const css = readFileSync(path.resolve(import.meta.dirname, '../styles/wiki.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

/** Lo que declara la regla con exactamente este selector (solo o en una lista). */
function rule(selector: string): string {
  const bodies = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(',').some((s) => s.trim() === selector)).map((m) => m[2])
  expect(bodies.length, `no hay regla ${selector}`).toBeGreaterThan(0)
  return bodies.join('\n')
}

/** El texto de un pedazo de HTML, sin marcas. */
const text = (s: string) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')

const slice = (s: string, tag: string, cls: string) => {
  const i = s.indexOf(`<${tag} class="${cls}"`)
  return i < 0 ? '' : s.slice(i, s.indexOf(`</${tag}>`, i))
}

describe('sin adornos de más', () => {
  it('el menú lateral y la franja de secciones son solo texto', () => {
    for (const { name, page, out } of rendered) {
      expect(slice(out, 'aside', 'sidebar'), name).not.toContain('<svg')
      if (page.kind === 'home') expect(slice(out, 'nav', 'separator'), name).toMatch(/separator-label(?![\s\S]*<svg)/)
    }
  })

  it('los íconos dibujados quedan solo adentro de un botón', () => {
    for (const { name, out } of rendered) {
      const loose = out.replace(/<(a|button)\b[^>]*class="[^"]*(?:button|visor3d)[^"]*"[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<div class="footer-socials">[\s\S]*?<\/div>/g, '')
      expect(loose, name).not.toContain('class="fa ')
    }
  })

  it('sin etiquetas con gema, medallones de adorno ni rombos', () => {
    for (const { name, out } of rendered) expect(out, name).not.toMatch(/class="(chip|badge|medal|site-sub|title-ornament)[ "]/)
  })

  it('la portada tiene dos cajas: los objetos más raros y para empezar (sin criatura destacada)', () => {
    for (const { lang, name, page, out } of rendered) {
      if (page.kind !== 'home') continue
      const { t } = wiki(lang)
      expect([...out.matchAll(/class="home-box-title">([^<]*)</g)].map((m) => m[1]), name).toEqual([t.epicItems, t.newcomers])
    }
  })

  it('las cartas de zonas, recetas y personajes van sin miniaturas de objetos', () => {
    for (const { name, page, out } of rendered) {
      if (page.kind !== 'index' || !['zones', 'recipes', 'npcs'].includes(page.section)) continue
      expect(slice(out, 'ul', 'cards'), name).toContain('card-title')
      expect(slice(out, 'ul', 'cards'), name).not.toContain('class="ico')
    }
  })

  it('una ficha sin imagen va sin cuadro vacío', () => {
    for (const { name, out } of rendered) expect(out, name).not.toMatch(/<figure class="infobox-image"><\/figure>|class="card-image"><\/div>|noimg/)
  })

  it('ningún texto en degradado', () => {
    expect(css).not.toMatch(/background-clip:\s*text|text-fill-color/)
    for (const s of [".title:not([class*='r-'])", '.content-header-title', '.home-banner-title']) expect(rule(s)).toContain('color: var(--bone)')
  })
})

describe('lo que hace que se vea Vetus Rex', () => {
  it('los paneles son de piedra con bordes astillados', () => {
    for (const s of ['.article', '.infobox', '.home-box', '.card-link', '.recipe-card']) {
      expect(rule(s), s).toContain('clip-path: var(--chipped)')
      expect(rule(s), s).toContain('var(--carved')
    }
  })

  it('los botones son los del juego: cápsula con aro de bronce y medallones', () => {
    expect(rule('.button-b')).toContain('var(--gold-ring) border-box')
    expect(rule('.button-a')).toContain('var(--face-ember)')
    expect(rule('.medal-button')).toContain('var(--medal-shadow)')
    expect(rule('.footer-socials a')).toContain('var(--medal-shadow)')
  })

  it('las tablas, los contenidos y el texto de las misiones van en su recuadro; los objetos, sueltos', () => {
    expect(rule('.wikitable')).toContain('box-shadow: var(--panel-bevel)')
    expect(rule('.item-grid li')).not.toMatch(/background|box-shadow/)
    for (const s of ['.toc', '.quest-text']) expect(rule(s), s).toContain('box-shadow: var(--slot-shadow)')
  })

  it('las categorías de la lista de objetos van en recuadros tallados', () => {
    expect(rule('.tabs')).toContain('var(--slot-ring)')
    expect(rule('.tab.active')).toContain('background: var(--panel-2)')
  })

  it('todas las variables que se usan están definidas', () => {
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    const missing = [...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((v) => !defined.has(v))
    expect(missing).toEqual([])
  })
})

describe('ver en 3D no es adorno', () => {
  it('cada objeto, criatura y personaje con modelo tiene el visor en su ficha', () => {
    let n = 0
    for (const { name, page, out } of rendered) {
      if (page.kind !== 'entry' || (page.section !== 'items' && page.section !== 'creatures' && page.section !== 'npcs')) continue
      if (!view3d(page.section, page.id)) continue
      n++
      expect(slice(out, 'aside', 'infobox'), name).toMatch(/class="(button-b button-sm visor3d-open|visor3d-stage)"/)
    }
    // todas las criaturas y los personajes, y buena parte de los objetos, en los dos idiomas
    expect(n).toBeGreaterThan(100)
  })
})

describe('lo que decían las etiquetas sigue en el artículo', () => {
  it.each(LANGS)('tipo, rareza, nivel, rango, oficio y estación (%s)', (lang) => {
    const { m, t } = wiki(lang)
    for (const { name, page, out } of rendered.filter((r) => r.lang === lang)) {
      if (page.kind !== 'entry') continue
      const body = text(slice(out, 'article', 'article')).toLowerCase()
      const has = (s: string | number) => expect(body, `${name}: ${s}`).toContain(String(s).toLowerCase())
      if (page.section === 'items') {
        const it = m.items[page.id]
        has(it.type)
        has(it.rarity)
        if (it.level > 1) has(it.level)
      } else if (page.section === 'creatures') {
        const c = m.creatures[page.id]
        has(creatureSubtitle(c))
        has(`${t.level} ${range(lang, c.stats.level, c.stats.level_max)}`)
      } else if (page.section === 'npcs') {
        has(m.npcs[page.id].role)
      } else if (page.section === 'quests') {
        has(`${t.requiredLevel} ${m.quests[page.id].required_level}`)
      } else if (page.section === 'recipes') {
        has(t.station)
      }
    }
  })
})
