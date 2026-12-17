// El marco de las páginas. La wiki es un sitio aparte de la web: su barra es propia (logo con
// "Wiki", búsqueda, azar, idioma, sitio oficial) y no repite la barra de la web (Inicio,
// Noticias, Ranking, Galería, Foro). Lo que comparte con la web es el estilo, no la navegación.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Shell from '@/components/Shell'
import { OFFICIAL, type Page } from '@/lib/routes'
import { wiki } from '@/lib/wiki'
import type { Lang } from '@/lib/model'

function html(lang: Lang, page: Page) {
  return renderToStaticMarkup(
    <Shell w={wiki(lang)} page={page}>
      <p>contenido</p>
    </Shell>,
  )
}

/** El pedazo de HTML de un elemento por su clase (el primero), hasta su cierre. */
function block(src: string, tag: string, cls: string) {
  const start = src.indexOf(`<${tag} class="${cls}"`)
  expect(start, `<${tag} class="${cls}">`).toBeGreaterThanOrEqual(0)
  return src.slice(start, src.indexOf(`</${tag}>`, start))
}

const creature: Page = { kind: 'entry', section: 'creatures', id: 'spider_matriarch' }

describe('Shell', () => {
  it('no repite la barra de la web', () => {
    for (const lang of ['es', 'en'] as const) {
      const out = html(lang, { kind: 'home' })
      expect(out).not.toMatch(/\/(news|ranking|gallery|forum)"/)
      expect(out).not.toContain('nav-link')
      expect(out).not.toContain('class="navbar"')
    }
  })

  it('la barra propia: logo de la wiki a la portada, búsqueda, azar, idioma y sitio oficial', () => {
    const header = block(html('es', creature), 'header', 'wiki-header')
    expect(header).toContain('<a class="brand" href="/"')
    expect(header).toContain('class="brand-wiki">Wiki<')
    expect(header).toContain('role="search"')
    expect(header).toContain('aria-label="Página al azar"')
    expect(header).toContain('class="lang-dropdown"')
    expect(header).toContain(`href="${OFFICIAL}/es"`)
  })

  it('en inglés, el logo va a /en/ y el sitio oficial a /en', () => {
    const header = block(html('en', creature), 'header', 'wiki-header')
    expect(header).toContain('<a class="brand" href="/en/"')
    expect(header).toContain(`href="${OFFICIAL}/en"`)
  })

  it('el idioma lleva a la misma página en el otro idioma', () => {
    const out = html('es', creature)
    expect(out).toContain('href="/en/creatures/spider_matriarch"')
    expect(out).toContain('href="/criaturas/spider_matriarch"')
  })

  it('el menú lateral marca la sección de la página', () => {
    const aside = block(html('es', creature), 'aside', 'sidebar')
    expect(aside).toMatch(/<li class="active"><a href="\/criaturas\/">/)
    expect(aside.match(/class="active"/g)).toHaveLength(1)
  })

  it('el pie es el de la wiki: secciones, sitio oficial, redes y derechos', () => {
    const footer = block(html('es', { kind: 'home' }), 'footer', 'footer')
    expect(footer).toContain('href="/objetos/"')
    expect(footer).toContain('href="/controles"')
    expect(footer).toContain(`href="${OFFICIAL}/es/support"`)
    expect(footer).toContain('aria-label="YouTube"')
    expect(footer).toContain('TikiTiki Studios')
  })

  it('el contenido va en main#content', () => {
    expect(html('es', { kind: 'home' })).toMatch(/<main id="content" class="content"><p>contenido<\/p><\/main>/)
  })
})
