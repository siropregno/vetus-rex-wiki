// La cara de la wiki: la interfaz del juego y poco adorno. Lo que no tiene que volver (íconos de
// sección, etiquetas con gema, títulos en degradado, cuadros vacíos de "sin imagen"), las piezas del
// juego (ventanas de cuero, cápsulas, pestañas) armadas con sus tokens, y que lo que decían las
// etiquetas siga estando en la ficha. Las reglas, arriba de todo en styles/wiki.css.
import { existsSync, readFileSync } from 'node:fs'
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

const root = path.resolve(import.meta.dirname, '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
const css = read('styles/wiki.css')
/** Los tokens del juego: los escribe scripts/game_ui.py de la web. */
const game = read('styles/game-ui.css')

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

  it('ningún texto en degradado: los títulos, en el dorado del juego', () => {
    expect(css).not.toMatch(/background-clip:\s*text|text-fill-color/)
    for (const s of [".title:not([class*='r-'])", '.content-header-title', '.home-banner-title']) expect(rule(s)).toContain('color: var(--g-title-color)')
  })
})

describe('la interfaz del juego', () => {
  it('las ventanas son de cuero con el marco de oro', () => {
    for (const s of ['.sidebar', '.infobox', '.home-box', '.separator', '.wikitable', '.recipe-card']) {
      expect(rule(s), s).toMatch(/background: var\(--g-window(-low)?-bg\)/)
      expect(rule(s), s).toContain('border-image: var(--g-window-frame)')
    }
  })

  it('la portada: la imagen va sin marco y la ventana de las secciones se le mete encima', () => {
    expect(rule('.home-banner')).not.toMatch(/border|box-shadow|width/)
    expect(rule('.separator')).toContain('margin: calc(-1 * var(--home-overlap)) auto 0')
    expect(rule('.home-banner-inner')).toContain('var(--home-overlap)') // para no tapar los botones
  })

  it('el texto del artículo va directo sobre la página, sin fondo ni borde', () => {
    for (const s of ['.article', '.article-body', '.content']) expect(rule(s), s).not.toMatch(/background|border/)
  })

  it('las tarjetas y las capturas llevan el borde fino de la galería de la web, sin cuero', () => {
    for (const s of ['.card-link', '.gallery img']) {
      expect(rule(s), s).toContain('border-image: var(--g-chat-frame)')
      expect(rule(s), s).toContain('background: var(--g-thin-solid)')
    }
  })

  it('los botones son las cápsulas del juego y miden todos lo mismo', () => {
    expect(rule('.button-b')).toContain('--face: var(--g-btn-dark-normal)')
    expect(rule('.button-a')).toContain('--face: var(--g-btn-ember-normal)')
    expect(css.match(/height: var\(--g-btn-height\)/g)).toHaveLength(1)
    expect(css).not.toContain('button-sm')
    for (const s of ['.medal-button', '.footer-socials a', '.lightbox-close']) expect(rule(s), s).toContain('background: var(--g-round-normal)')
  })

  it('las categorías de la lista de objetos son las pestañas del juego', () => {
    expect(rule('.tab')).toContain('border-image: var(--g-tab-frame)')
    expect(rule('.tab.active')).toContain('--tab: var(--g-tab-open)')
    expect(rule('.item-grid li')).not.toMatch(/background|box-shadow/)
  })

  it('las rarezas son exactamente las del juego', () => {
    for (const r of ['common', 'uncommon', 'rare', 'epic', 'legendary']) {
      expect(rule(`.r-${r}`)).toContain(`color: var(--g-rarity-${r})`)
      expect(rule(`.g-${r}`)).toContain(`color: var(--g-rarity-${r})`)
    }
  })

  it('el fondo de la página es bastante más oscuro que las ventanas', () => {
    const light = (hex: string) => [1, 3, 5].reduce((sum, i, n) => sum + parseInt(hex.slice(i, i + 2), 16) * [0.2126, 0.7152, 0.0722][n], 0)
    const page = css.match(/--page: (#\w{6})/)![1]
    const panel = game.match(/--g-panel: (#\w{6})/)![1]
    expect(light(panel) / light(page)).toBeGreaterThan(3)
  })

  it('los colores salen del juego: en wiki.css no hay ninguno escrito a mano, salvo el fondo y sus sombras', () => {
    const rules = css.replace(/:root \{[\s\S]*?\n\}/, '').replace(/mask-image:[^;]*;/g, '') // en una máscara, el negro no es un color
    expect(rules.match(/#[0-9a-f]{3,8}\b|rgba?\((?!var)[^)]*\)/gi)).toEqual(['#bebebe']) // el gris de Godot del tooltip
    expect(css + read('components/root.tsx')).not.toMatch(/Candara|adorn|typekit/i)
  })

  it('todas las variables que se usan están definidas y las texturas y fuentes existen', () => {
    const defined = new Set([...(css + game).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    const missing = [...(css + game).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((v) => !defined.has(v))
    expect(missing).toEqual([])
    const files = [...(css + game + read('components/root.tsx')).matchAll(/["'(](\/(?:game-ui|banner)[^"')]*)["')]/g)].map((m) => m[1])
    expect(files.length).toBeGreaterThan(5)
    expect(files.filter((f) => !existsSync(path.join(root, 'public', f)))).toEqual([])
  })
})

describe('ver en 3D no es adorno', () => {
  it('cada objeto, criatura y personaje con modelo tiene el visor en su ficha', () => {
    let n = 0
    for (const { name, page, out } of rendered) {
      if (page.kind !== 'entry' || (page.section !== 'items' && page.section !== 'creatures' && page.section !== 'npcs')) continue
      if (!view3d(page.section, page.id)) continue
      n++
      expect(slice(out, 'aside', 'infobox'), name).toMatch(/class="(button-b visor3d-open|visor3d-stage)"/)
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
