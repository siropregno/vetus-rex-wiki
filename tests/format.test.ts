import { describe, expect, it } from 'vitest'
import { decimal, fold, int, range, statLine } from '@/lib/format'
import { RARITIES, rarityKey } from '@/lib/rarity'

describe('números', () => {
  it('miles con punto en español y coma en inglés', () => {
    expect(int('es', 6000)).toBe('6.000')
    expect(int('en', 6000)).toBe('6,000')
  })

  it('un decimal fijo', () => {
    expect(decimal('es', 3)).toBe('3,0')
    expect(decimal('en', 3)).toBe('3.0')
  })

  it('rango con guion corto, o un solo valor', () => {
    expect(range('es', 5, 5)).toBe('5')
    expect(range('es', 58, 173)).toBe('58–173')
    expect(range('en', 1000, 2000)).toBe('1,000–2,000')
  })
})

describe('statLine', () => {
  it('"Etiqueta: valor"', () => {
    expect(statLine('Daño: 14 - 18')).toEqual({ label: 'Daño', value: '14 - 18' })
  })
  it('sin ": " es una etiqueta', () => {
    expect(statLine('Una mano')).toEqual({ tag: 'Una mano' })
    expect(statLine(': raro')).toEqual({ tag: ': raro' })
  })
  it('solo corta en el primer ": "', () => {
    expect(statLine('Pasiva: envenena: 6 s')).toEqual({ label: 'Pasiva', value: 'envenena: 6 s' })
  })
})

describe('fold', () => {
  it('saca tildes y mayúsculas', () => {
    expect(fold('Araña Élite')).toBe('arana elite')
  })
})

describe('rarityKey', () => {
  it('del nombre en inglés', () => {
    expect(rarityKey('Epic')).toBe('epic')
    expect(rarityKey(' Rare ')).toBe('rare')
  })
  it('lo desconocido es común', () => {
    expect(rarityKey('Mythic')).toBe('common')
    expect(rarityKey(undefined)).toBe('common')
  })
  it('el orden va de común a legendario', () => {
    expect(RARITIES[0]).toBe('common')
    expect(RARITIES.at(-1)).toBe('legendary')
  })
})
