import { describe, expect, it } from 'vitest'
import { score, search, type SearchEntry } from '@/lib/search'

const e = (name: string, group = 0): SearchEntry => ({ name, sub: '', href: `/${name}`, group })

describe('score', () => {
  it('exacto < empieza < palabra < contiene < palabras sueltas', () => {
    expect(score('Espada larga (hierro)', 'espada larga (hierro)')).toBe(0)
    expect(score('Espada larga (hierro)', 'espada')).toBe(1)
    expect(score('Espada larga (hierro)', 'larga')).toBe(2)
    expect(score('Espada larga (hierro)', 'ada lar')).toBe(3)
    expect(score('Espada larga (hierro)', 'hierro espada')).toBe(4)
  })

  it('sin tildes ni mayúsculas', () => {
    expect(score('Araña matriarca', 'ARANA')).toBe(1)
    expect(score('Escudo élite', 'elite')).toBe(2)
  })

  it('lo que no coincide, o una búsqueda vacía, es null', () => {
    expect(score('Espada', 'hacha')).toBeNull()
    expect(score('Espada', '   ')).toBeNull()
    expect(score('Espada larga', 'espada hacha')).toBeNull()
  })

  it('junta los espacios de más', () => {
    expect(score('Espada larga', 'espada    larga')).toBe(0)
  })
})

describe('search', () => {
  it('ordena por coincidencia, después por sección y por largo', () => {
    const entries = [e('Colmillo de araña', 0), e('Araña matriarca', 1), e('Araña', 1), e('Seda de araña', 0)]
    expect(search(entries, 'araña').map((x) => x.name)).toEqual(['Araña', 'Araña matriarca', 'Seda de araña', 'Colmillo de araña'])
  })

  it('respeta el límite', () => {
    const entries = Array.from({ length: 20 }, (_, i) => e(`Espada ${i}`))
    expect(search(entries, 'espada', 5)).toHaveLength(5)
  })

  it('sin coincidencias, nada', () => {
    expect(search([e('Espada')], 'zzz')).toEqual([])
  })
})
