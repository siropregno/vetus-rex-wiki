// El contrato con el exportador del juego (lib/model.ts <- tools/wiki/WikiExport.gd). Si el
// juego cambia la forma de los datos o deja una referencia colgada, esto falla antes de publicar
// una página con un enlace roto.
import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { load } from '@/lib/data'
import { LANGS, SECTIONS, type Lang, type Model } from '@/lib/model'
import { RARITIES } from '@/lib/rarity'

const models: Record<Lang, Model> = { es: load('es'), en: load('en') }

/** Todas las referencias de una entrada a otra, como "items/long_sword_iron". */
function refs(m: Model): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = []
  const add = (from: string, section: string, id: string) => out.push({ from, to: `${section}/${id}` })
  for (const it of Object.values(m.items)) {
    const from = `items/${it.id}`
    for (const s of it.sources) {
      if (s.kind === 'drop' || s.kind === 'equipment') add(from, 'creatures', s.creature)
      if (s.kind === 'drop' && s.quest) add(from, 'quests', s.quest)
      if (s.kind === 'shop') add(from, 'npcs', s.npc)
      if (s.kind === 'craft') add(from, 'recipes', s.station)
      if (s.kind === 'gather') add(from, 'zones', s.zone)
      if (s.kind === 'quest') add(from, 'quests', s.quest)
      // salvage.material es texto ("Bronce"), no un id: no enlaza a nada
    }
    for (const u of it.uses) {
      if (u.kind === 'recipe') {
        add(from, 'items', u.result)
        add(from, 'recipes', u.station)
      }
      if (u.kind === 'quest') add(from, 'quests', u.quest)
    }
  }
  for (const c of Object.values(m.creatures)) {
    const from = `creatures/${c.id}`
    for (const z of c.zones) add(from, 'zones', z.id)
    const stats = 'drops' in c.elite ? [c.stats, c.elite] : [c.stats]
    for (const st of stats) for (const d of st.drops) add(from, 'items', d.item)
  }
  for (const z of Object.values(m.zones)) {
    for (const c of z.creatures) add(`zones/${z.id}`, 'creatures', c.id)
    for (const it of z.materials) add(`zones/${z.id}`, 'items', it.id)
  }
  for (const q of Object.values(m.quests)) {
    const from = `quests/${q.id}`
    add(from, 'npcs', q.npc)
    for (const it of [...q.items, ...q.choices]) add(from, 'items', it.id)
  }
  for (const st of Object.values(m.recipes)) {
    for (const r of st.recipes) {
      add(`recipes/${st.id}`, 'items', r.result)
      for (const ing of r.ingredients) add(`recipes/${st.id}`, 'items', ing.id)
    }
  }
  for (const n of Object.values(m.npcs)) {
    for (const q of n.quests) add(`npcs/${n.id}`, 'quests', q.id)
    for (const it of n.shop) add(`npcs/${n.id}`, 'items', it.id)
  }
  return out
}

describe.each(LANGS)('datos en %s', (lang) => {
  const m = models[lang]

  it('trae todas las secciones, con su carpeta', () => {
    expect(m.lang).toBe(lang)
    for (const s of [...SECTIONS, 'controls'] as const) expect(m.sections[s]).toMatch(/^[a-z]+$/)
    for (const s of SECTIONS) expect(Object.keys(m[s]).length).toBeGreaterThan(0)
    expect(m.controls.length).toBeGreaterThan(0)
  })

  it('las carpetas no se repiten', () => {
    const folders = Object.values(m.sections)
    expect(new Set(folders).size).toBe(folders.length)
  })

  it('cada entrada guarda su propio id', () => {
    for (const s of SECTIONS) for (const [id, e] of Object.entries(m[s])) expect((e as { id: string }).id).toBe(id)
  })

  it('ninguna referencia queda colgada', () => {
    const missing = refs(m).filter(({ to }) => {
      const [section, id] = to.split('/') as [keyof Model, string]
      return !(m[section] as Record<string, unknown>)[id]
    })
    expect(missing).toEqual([])
  })

  it('los íconos de los objetos existen', () => {
    const missing = Object.values(m.items).filter((it) => it.icon && !existsSync(path.join(process.cwd(), 'generado', it.icon)))
    expect(missing.map((it) => it.icon)).toEqual([])
  })

  it('nombres y títulos no vacíos', () => {
    for (const s of SECTIONS) {
      for (const e of Object.values(m[s]) as { name?: string; title?: string }[]) expect((e.name ?? e.title ?? '').trim()).not.toBe('')
    }
  })

  it('los rangos van de menor a mayor', () => {
    for (const c of Object.values(m.creatures)) {
      const st = c.stats
      expect(st.level_max).toBeGreaterThanOrEqual(st.level)
      expect(st.damage_max).toBeGreaterThanOrEqual(st.damage)
      expect(st.gold_max).toBeGreaterThanOrEqual(st.gold_min)
      for (const d of st.drops) expect(d.max).toBeGreaterThanOrEqual(d.min)
    }
  })
})

describe('los dos idiomas', () => {
  it('tienen los mismos ids (con eso se enlaza una página con su traducción)', () => {
    for (const s of SECTIONS) expect(Object.keys(models.en[s]).sort()).toEqual(Object.keys(models.es[s]).sort())
  })

  it('cada objeto tiene una rareza que el sitio conoce (sale del inglés)', () => {
    const unknown = Object.values(models.en.items).filter((it) => !(RARITIES as readonly string[]).includes(it.rarity.trim().toLowerCase()))
    expect(unknown.map((it) => `${it.id}: ${it.rarity}`)).toEqual([])
  })

  it('las mismas fuentes y usos en los dos idiomas', () => {
    for (const id of Object.keys(models.es.items)) {
      expect(models.en.items[id].sources.map((s) => s.kind)).toEqual(models.es.items[id].sources.map((s) => s.kind))
      expect(models.en.items[id].uses.map((u) => u.kind)).toEqual(models.es.items[id].uses.map((u) => u.kind))
    }
  })
})
