// La regla de imagenes/ (scripts/imagenes.mjs): qué captura va en qué página.
import { describe, expect, it } from 'vitest'
import { ignored, index, pageKey, plan, targetOf } from '@/scripts/imagenes.mjs'

const folders = { objetos: 'items', criaturas: 'creatures', zonas: 'zones' }
const ids = {
  items: new Set(['plate_helmet_bronze', 'plate_chestplate_bronze', 'plate_leggings_bronze', 'plate_gloves_bronze', 'long_sword_iron']),
  creatures: new Set(['spider_matriarch', 'spider']),
  // una zona con guion: "cave-ruins" no es "cave" número "ruins", y "camp-2" es una zona aparte
  zones: new Set(['cave-ruins', 'camp', 'camp-2']),
}

describe('targetOf', () => {
  it('el id exacto es la imagen principal', () => {
    expect(targetOf('criaturas/spider_matriarch.jpg', folders, ids)).toEqual({ target: 'creatures/spider_matriarch', order: 1 })
  })

  it('-N con N >= 2 es una imagen más de la misma página', () => {
    expect(targetOf('criaturas/spider_matriarch-3.png', folders, ids)).toEqual({ target: 'creatures/spider_matriarch', order: 3 })
  })

  it('-1 no vale (la principal va sin número)', () => {
    expect(targetOf('criaturas/spider-1.png', folders, ids)).toBeNull()
  })

  it('el nombre entero gana sobre el número', () => {
    expect(targetOf('zonas/cave-ruins.jpg', folders, ids)).toEqual({ target: 'zones/cave-ruins', order: 1 })
    expect(targetOf('zonas/camp-2.jpg', folders, ids)).toEqual({ target: 'zones/camp-2', order: 1 })
    expect(targetOf('zonas/camp-3.jpg', folders, ids)).toEqual({ target: 'zones/camp', order: 3 })
  })

  it('carpeta desconocida, id desconocido o subcarpeta: null', () => {
    expect(targetOf('items/long_sword_iron.png', folders, ids)).toBeNull()
    expect(targetOf('objetos/no_existe.png', folders, ids)).toBeNull()
    expect(targetOf('objetos/sub/long_sword_iron.png', folders, ids)).toBeNull()
    expect(targetOf('long_sword_iron.png', folders, ids)).toBeNull()
  })
})

describe('pageKey', () => {
  it('carpeta en español -> sección', () => {
    expect(pageKey('objetos/plate_helmet_bronze', folders, ids)).toBe('items/plate_helmet_bronze')
    expect(pageKey('objetos/nada', folders, ids)).toBeNull()
    expect(pageKey('objetos', folders, ids)).toBeNull()
  })
})

describe('ignored', () => {
  it('la guía, el manifiesto y los ocultos no son capturas', () => {
    expect(ignored('LEEME.md')).toBe(true)
    expect(ignored('galeria.json')).toBe(true)
    expect(ignored('objetos/.DS_Store')).toBe(true)
    expect(ignored('objetos/long_sword_iron.png')).toBe(false)
  })
})

describe('plan', () => {
  it('un conjunto de armadura en las cuatro piezas, con texto al pie', () => {
    const r = plan({
      files: ['objetos/plate_helmet_bronze.jpg', 'objetos/conjunto_placas_bronce.jpg', 'galeria.json', 'LEEME.md'],
      manifest: {
        'objetos/conjunto_placas_bronce.jpg': {
          paginas: ['objetos/plate_helmet_bronze', 'objetos/plate_chestplate_bronze', 'objetos/plate_leggings_bronze', 'objetos/plate_gloves_bronze'],
          texto: { es: 'El conjunto de placas de bronce', en: 'The bronze plate set' },
        },
      },
      folders,
      ids,
    })
    expect(r.errors).toEqual([])
    const set = r.images.find((i) => i.file === 'objetos/conjunto_placas_bronce.jpg')!
    expect(set.targets.map((t) => t.key)).toEqual(['items/plate_helmet_bronze', 'items/plate_chestplate_bronze', 'items/plate_leggings_bronze', 'items/plate_gloves_bronze'])
    expect(set.caption).toEqual({ es: 'El conjunto de placas de bronce', en: 'The bronze plate set' })

    // en el casco, la captura propia va primero y la del conjunto después
    const idx = index(r.images, {})
    expect(idx['items/plate_helmet_bronze'].map((s) => s.src)).toEqual(['/img/objetos/plate_helmet_bronze.webp', '/img/objetos/conjunto_placas_bronce.webp'])
    expect(idx['items/plate_chestplate_bronze']).toHaveLength(1)
  })

  it('un nombre que no sigue la regla es un error (no se pierde en silencio)', () => {
    const r = plan({ files: ['criaturas/arana.jpg'], manifest: {}, folders, ids })
    expect(r.images).toEqual([])
    expect(r.errors[0]).toMatch(/criaturas\/arana\.jpg: no sé en qué página va/)
  })

  it('solo imágenes', () => {
    const r = plan({ files: ['criaturas/spider.gif'], manifest: {}, folders, ids })
    expect(r.errors[0]).toMatch(/solo van imágenes/)
  })

  it('mismo nombre con otra extensión choca', () => {
    const r = plan({ files: ['criaturas/spider.jpg', 'criaturas/spider.png'], manifest: {}, folders, ids })
    expect(r.images).toHaveLength(1)
    expect(r.errors[0]).toMatch(/choca con/)
  })

  it('errores del manifiesto: archivo que no está, página que no existe, texto mal formado', () => {
    const r = plan({
      files: ['criaturas/spider.jpg'],
      manifest: {
        'criaturas/no_esta.jpg': { paginas: ['criaturas/spider'] },
        'criaturas/spider.jpg': { paginas: ['criaturas/nadie'], texto: 'solo en español' },
      },
      folders,
      ids,
    })
    expect(r.errors).toEqual([
      expect.stringMatching(/"criaturas\/no_esta\.jpg" no está en imagenes/),
      expect.stringMatching(/va en "criaturas\/nadie", que no es una página/),
      expect.stringMatching(/el "texto" de "criaturas\/spider\.jpg"/),
    ])
  })

  it('un manifiesto que no es un objeto', () => {
    const r = plan({ files: [], manifest: [], folders, ids })
    expect(r.errors[0]).toMatch(/tiene que ser un objeto/)
  })

  it('la salida va en minúsculas y las imágenes de una página quedan en orden', () => {
    const r = plan({ files: ['criaturas/spider-3.PNG', 'criaturas/spider.jpg', 'criaturas/spider-2.jpg'], manifest: {}, folders, ids })
    expect(r.errors).toEqual([])
    const idx = index(r.images, { 'criaturas/spider': { width: 1920, height: 1080 } })
    expect(idx['creatures/spider'].map((s) => s.src)).toEqual(['/img/criaturas/spider.webp', '/img/criaturas/spider-2.webp', '/img/criaturas/spider-3.webp'])
    expect(idx['creatures/spider'][0]).toMatchObject({ medium: '/img/criaturas/spider.m.webp', width: 1920, height: 1080, caption: null })
  })
})
