// Cómo GitHub Pages encuentra cada archivo (scripts/ghpages.mjs): lo que usa postbuild para
// revisar los enlaces y serve.mjs para servir en local igual que en el sitio publicado.
import { describe, expect, it } from 'vitest'
import { internalLinks, legacyUrls, pathOf, resolveFile } from '@/scripts/ghpages.mjs'

const files = new Set(['index.html', '404.html', 'objetos.html', 'objetos/index.html', 'objetos/long_sword_iron.html', 'controles.html', 'en/index.html', 'logo.png', 'datos/es.json'])

describe('resolveFile', () => {
  it('la raíz y las carpetas con barra van a index.html', () => {
    expect(resolveFile(files, '/')).toBe('index.html')
    expect(resolveFile(files, '/objetos/')).toBe('objetos/index.html')
    expect(resolveFile(files, '/en/')).toBe('en/index.html')
  })

  it('sin barra: el archivo exacto, después .html, después /index.html', () => {
    expect(resolveFile(files, '/logo.png')).toBe('logo.png')
    expect(resolveFile(files, '/objetos/long_sword_iron')).toBe('objetos/long_sword_iron.html')
    expect(resolveFile(files, '/objetos')).toBe('objetos.html')
    expect(resolveFile(files, '/en')).toBe('en/index.html')
  })

  it('ignora query y ancla', () => {
    expect(resolveFile(files, '/controles?x=1#teclas')).toBe('controles.html')
  })

  it('lo que no existe es null (GitHub Pages sirve 404.html)', () => {
    expect(resolveFile(files, '/no-existe')).toBeNull()
    expect(resolveFile(files, '/criaturas/')).toBeNull()
    expect(resolveFile(files, 'relativo')).toBeNull()
  })
})

describe('pathOf', () => {
  it('decodifica y corta', () => {
    expect(pathOf('/a%20b?q#h')).toBe('/a b')
  })
})

describe('legacyUrls', () => {
  it('las páginas Markdown de VitePress como direcciones', () => {
    expect(legacyUrls(['es/index.md', 'es/objetos/index.md', 'es/objetos/long_sword_iron.md', 'en/index.md', 'en/controls.md', 'README.md', 'es/x.txt'])).toEqual([
      '/',
      '/objetos/',
      '/objetos/long_sword_iron',
      '/en/',
      '/en/controls',
    ])
  })
})

describe('internalLinks', () => {
  it('href y src que empiezan con /, sin los de otro dominio', () => {
    const html = '<a href="/objetos/">x</a><img src="/logo.png"><a href="https://vetusrex.online">y</a><script src="//cdn.x/y.js"></script><a href="/a?b=1&amp;c=2">z</a>'
    expect(internalLinks(html)).toEqual(['/objetos/', '/logo.png', '/a?b=1&c=2'])
  })
})
