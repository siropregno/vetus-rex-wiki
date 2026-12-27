// El tooltip de objetos como el del juego (lib/game-tooltip.ts <- ItemTooltip.gd): qué línea va
// en qué lugar y en qué color. Con líneas de ejemplo y con los datos reales del exportador.
import { describe, expect, it } from 'vitest'
import { clientData, clientDataVersion, type ItemTip } from '@/lib/client-data'
import { load } from '@/lib/data'
import { LANGS } from '@/lib/model'
import { gameTooltip, isAttribute, isEffect, isTag, SHOW_DESCRIPTION } from '@/lib/game-tooltip'

describe('clasificar líneas', () => {
  it('atributos: "Nombre +N" o "+N%", sin dos puntos', () => {
    expect(isAttribute('Vitalidad +5')).toBe(true)
    expect(isAttribute('Salud +9%')).toBe(true)
    expect(isAttribute('Daño -2')).toBe(true)
    expect(isAttribute('Daño: 14 - 18')).toBe(false)
    expect(isAttribute('Una mano')).toBe(false)
  })

  it('efectos: "Pasiva:" y "Uso:" en el idioma de la página', () => {
    expect(isEffect('Pasiva: envenena 6 s', 'es')).toBe(true)
    expect(isEffect('Uso: Restaura 30% de tu vida.', 'es')).toBe(true)
    expect(isEffect('Passive: poisons for 6 s', 'en')).toBe(true)
    expect(isEffect('Passive: poisons for 6 s', 'es')).toBe(false)
    expect(isEffect('Peso: 2 kg', 'es')).toBe(false)
  })

  it('etiquetas sueltas', () => {
    expect(isTag('Una mano')).toBe(true)
    expect(isTag('Arco · Dos manos')).toBe(true)
    expect(isTag('Peso: 2 kg')).toBe(false)
    expect(isTag('Vitalidad +5')).toBe(false)
  })
})

describe('gameTooltip', () => {
  it('un arma épica: tipo y ranura arriba; base en marfil, atributo en celeste, pasiva en verde; sin descripción', () => {
    const g = gameTooltip(
      {
        type: 'Arma',
        description: 'La recompensa de Lobbe.',
        stats: ['Una mano', 'Mano principal', 'Daño: 26 - 36', 'Velocidad de ataque: Media', 'Rango: 1 m', 'Nivel requerido: 10', 'Vitalidad +5', 'Pasiva: envenena 6 s (12% del golpe por segundo). Cada 8 s.', 'Peso: 2 kg'],
      },
      'es',
    )
    expect(g).toEqual({
      subtitle: 'Una mano · Mano principal',
      equipable: true,
      description: '',
      base: ['Daño: 26 - 36', 'Velocidad de ataque: Media', 'Rango: 1 m', 'Nivel requerido: 10', 'Peso: 2 kg'],
      attributes: ['Vitalidad +5'],
      effects: ['Pasiva: envenena 6 s (12% del golpe por segundo). Cada 8 s.'],
      info: [],
      hint: false,
    })
  })

  it('una armadura: la ranura arriba y el material con la base', () => {
    const g = gameTooltip({ type: 'Armadura', description: 'Un yelmo.', stats: ['Cabeza', 'Armadura: 8', 'Nivel requerido: 1', 'Material: Bronce', 'Peso: 2 kg'] }, 'es')
    expect(g.subtitle).toBe('Cabeza')
    expect(g.base).toEqual(['Armadura: 8', 'Nivel requerido: 1', 'Material: Bronce', 'Peso: 2 kg'])
  })

  it('un material: el tipo arriba, la descripción en gris y el peso en verde', () => {
    const g = gameTooltip({ type: 'Material', description: 'Hilo de seda fino.', stats: ['Peso: 0,005 kg'] }, 'es')
    expect(g).toMatchObject({ subtitle: 'Material', equipable: false, description: 'Hilo de seda fino.', base: [], info: ['Peso: 0,005 kg'], hint: false })
  })

  it('un consumible: el efecto de uso en verde y "Clic derecho para usar." debajo', () => {
    const g = gameTooltip({ type: 'Consumible', description: 'Una poción.', stats: ['Uso: Restaura 30% de tu vida.', 'Peso: 0,2 kg'] }, 'es')
    expect(g).toMatchObject({ effects: ['Uso: Restaura 30% de tu vida.'], info: ['Peso: 0,2 kg'], hint: true })
  })

  it('en inglés igual', () => {
    const g = gameTooltip({ type: 'Consumable', description: 'A potion.', stats: ['Use: Restores 30% of your health.', 'Weight: 0.2 kg'] }, 'en')
    expect(g).toMatchObject({ subtitle: 'Consumable', effects: ['Use: Restores 30% of your health.'], hint: true })
  })
})

describe.each(LANGS)('con los datos del juego en %s', (lang) => {
  const m = load(lang)
  const tips = clientData(lang).tips

  it('cada objeto tiene su tooltip, y ninguna línea se pierde ni se repite', () => {
    for (const it of Object.values(m.items)) {
      const tip = tips[`items/${it.id}`] as ItemTip
      expect(tip?.kind).toBe('item')
      const g = tip.game
      const tags = g.equipable ? g.subtitle.split(' · ') : []
      const shown = [...g.base, ...g.attributes, ...g.effects, ...g.info]
      // las etiquetas del subtítulo, más las líneas de abajo, son exactamente las del exportador
      expect([...shown].sort(), it.id).toEqual(it.stats.filter((l) => !isTag(l)).sort())
      expect(tags.length > 0 ? it.stats.filter(isTag).join(' · ') : '', it.id).toBe(tags.join(' · '))
    }
  })

  it('de lo que es equipo, solo las de Redención y las de Fuego muestran su descripción', () => {
    const shown = Object.values(m.items).filter((it) => {
      const g = (tips[`items/${it.id}`] as ItemTip).game
      if (g.description) expect(g.description, it.id).toBe(it.description)
      return g.equipable && g.description
    })
    expect(shown.map((it) => it.id).sort()).toEqual([...SHOW_DESCRIPTION].sort())
  })

  it('armas y armaduras son equipo; materiales y consumibles no', () => {
    for (const it of Object.values(m.items)) {
      const g = (tips[`items/${it.id}`] as ItemTip).game
      const english = load('en').items[it.id].type
      if (english === 'Weapon' || english === 'Armor') expect(g.equipable, it.id).toBe(true)
      if (english === 'Material' || english === 'Consumable') expect(g.equipable, it.id).toBe(false)
    }
  })

  it('cada consumible con efecto de uso lleva la ayuda', () => {
    for (const it of Object.values(m.items)) {
      const g = (tips[`items/${it.id}`] as ItemTip).game
      if (!g.equipable && g.effects.length > 0) expect(g.hint, it.id).toBe(true)
    }
  })
})

it('la versión de los datos es fija y distinta por idioma', () => {
  expect(clientDataVersion('es')).toMatch(/^[0-9a-f]{12}$/)
  expect(clientDataVersion('es')).toBe(clientDataVersion('es'))
  expect(clientDataVersion('es')).not.toBe(clientDataVersion('en'))
})
