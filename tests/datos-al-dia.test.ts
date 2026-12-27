// Que la wiki no se quede atrás del juego sin que nadie lo note (pasó del 16 al 26/12/2026: faltaban
// el Pombero, el Lobizón y las armas de fuego). La red la mira npm run eval:datos; acá, las reglas.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { load } from '@/lib/data'
import { lost, note, sameCommit } from '@/scripts/datos-al-dia.mjs'

const game = { version: '0.2.3.0', build: 59, commit: 'a233129' }

describe('de qué build son los datos', () => {
  it('compara commits enteros y abreviados', () => {
    expect(sameCommit('a233129', 'a233129b0c1d2e3f')).toBe(true)
    expect(sameCommit('a233129', 'b51cfa1')).toBe(false)
    for (const bad of [undefined, '', 'a23', 'staging']) expect(sameCommit(bad, 'a233129')).toBe(false)
  })

  it('no anota una exportación que no es la que tienen los jugadores', () => {
    expect(note({ ...game, exe: 'VetusRex.exe' }, 'a233129b')).toEqual(game)
    expect(() => note(game, 'b51cfa18')).toThrow(/exportá ese commit/)
  })

  it('datos-juego.json dice de qué build salió generado/', () => {
    const n = JSON.parse(readFileSync(path.join(process.cwd(), 'datos-juego.json'), 'utf-8'))
    expect(n.build).toBeGreaterThanOrEqual(59)
    expect(sameCommit(n.commit, n.commit)).toBe(true)
  })
})

describe('datos.yml', () => {
  const yml = readFileSync(path.join(process.cwd(), '.github', 'workflows', 'datos.yml'), 'utf-8')

  it('importa el juego con el mismo Blender que su build, no con el de apt', () => {
    expect(yml).toContain('bash juego/tools/ci/install_blender.sh ~/blender')
    expect(yml).not.toMatch(/apt-get install[^\n]*\bblender\b/)
    expect(yml.indexOf('install_blender.sh ~/blender')).toBeLessThan(yml.indexOf('--headless --import'))
  })

  it('se puede disparar desde la build del juego', () => {
    expect(yml).toMatch(/^  workflow_dispatch:/m)
  })
})

describe('páginas perdidas en una exportación', () => {
  it('las nombra, y no se queja de las nuevas', () => {
    const before = { creatures: { pombero: {}, lobizon: {} }, items: { fire_bow: {} } }
    expect(lost(before, { creatures: { lobizon: {}, nuevo: {} }, items: {} })).toEqual(['items/fire_bow', 'creatures/pombero'])
    expect(lost(before, before)).toEqual([])
  })

  it('lo que faltaba el 26/12 está, en los dos idiomas y con su origen', () => {
    for (const lang of ['es', 'en'] as const) {
      const m = load(lang)
      for (const id of ['pombero', 'lobizon']) expect(m.creatures[id]?.zones.map((z) => z.id)).toEqual(['haunted-forest'])
      for (const id of ['fire_sword', 'fire_bow']) {
        expect(m.items[id]?.sources).toContainEqual(expect.objectContaining({ kind: 'drop', creature: 'fire_spider' }))
        expect(existsSync(path.join(process.cwd(), 'generado', m.items[id].icon))).toBe(true)
      }
    }
  })
})
