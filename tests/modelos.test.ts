// Los modelos 3D (lib/modelos.ts): qué visor arma cada página, y que lo que empaquetó
// scripts/modelos.mjs coincida con los datos de la wiki. Sin modelos/ (como en el deploy hasta
// que se decida dónde se alojan) solo corren las del armado, con un manifiesto de prueba.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { load } from '@/lib/data'
import { PUBLIC_MODELS, modelBase, viewsFrom, type ModelManifest } from '@/lib/modelos'

const fixture: ModelManifest = {
  version: 1,
  items: {
    sword: { slot: 'MAIN_HAND', weapon_type: 'one_handed', two_handed: false, model: 'm/s.glb', glow: '#2eff38' },
    iron_spear: { slot: 'MAIN_HAND', weapon_type: 'two_handed', two_handed: true, model: 'm/p.glb' },
    shield: { slot: 'OFF_HAND', weapon_type: 'none', two_handed: false, model: 'm/sh.glb' },
    helmet: { slot: 'HEAD', weapon_type: 'none', two_handed: false, model: 'm/h.glb' },
    gloves: { slot: 'GLOVES', weapon_type: 'none', two_handed: false, texture: 'm/g.webp', surface: 1 },
    broken: { slot: 'CHEST', weapon_type: 'none', two_handed: false, texture: 'm/b.webp', surface: 7 },
    craft_flower: { slot: '', two_handed: false, model: 'm/f.glb' },
  },
  creatures: { spider: { model: 'm/a.glb', scale: 0.55, animations: ['idle', 'walk', 'dies'] } },
  npcs: {
    nivo: { skin: 3, face: 1, hair: 2, hair_color: 4, outfit: ['m/o.webp', '', 'm/o.webp'], props: [{ container: 'head_container', model: 'm/hat.glb', transform: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.1, 0] }] },
  },
  character: {
    model: 'm/body.glb',
    animations: ['idle', 'attack'],
    skin_shade: 'm/shade.webp',
    outfit_base: 'm/base.webp',
    skin_tones: ['#f6d4b6', '#ecba8e', '#ffb15c'],
    hair_colors: ['#343c3f', '#483c31'],
    hair_styles: ['', 'm/hair.glb'],
    faces: [{ model: 'm/face.glb', shade: 'm/fs.webp', drawing: 'm/fd.webp' }],
    default_skin: 2,
    default_hair_color: 1,
  },
}
const v = viewsFrom(fixture, (rel) => `https://cdn.test/${rel}`)

describe('visor 3D: qué arma cada página', () => {
  it('un arma: sola o en la mano, con su brillo y las direcciones completas', () => {
    const s = v.item('sword')
    expect(s?.kind).toBe('object')
    if (s?.kind !== 'object') return
    expect(s.model).toBe('https://cdn.test/m/s.glb')
    expect(s.glow).toBe('#2eff38')
    expect(s.look.weapon).toMatchObject({ model: 'https://cdn.test/m/s.glb', type: 'one_handed', spear: false, offHand: false })
    expect(s.character.model).toBe('https://cdn.test/m/body.glb')
    expect(s.character.hairStyles).toEqual(['', 'https://cdn.test/m/hair.glb'])
  })

  it('la lanza ataca de punta y lo de la otra mano va en la izquierda', () => {
    const p = v.item('iron_spear')
    const sh = v.item('shield')
    expect(p?.kind === 'object' && p.look.weapon?.spear).toBe(true)
    expect(sh?.kind === 'object' && sh.look.weapon?.offHand).toBe(true)
  })

  it('un casco va en la cabeza (y no lleva arma)', () => {
    const h = v.item('helmet')
    expect(h?.kind === 'object' && h.look.head).toBe('https://cdn.test/m/h.glb')
    expect(h?.kind === 'object' && h.look.weapon).toBeUndefined()
  })

  it('lo que se recolecta (no se equipa) se ve solo, sin personaje', () => {
    expect(v.item('craft_flower')).toEqual({ kind: 'prop', model: 'https://cdn.test/m/f.glb' })
  })

  it('una pieza pintada sobre el cuerpo: solo puesta, en su capa, con el aspecto de base', () => {
    const g = v.item('gloves')
    expect(g?.kind).toBe('worn')
    if (g?.kind !== 'worn') return
    expect(g.look.outfit).toEqual([null, 'https://cdn.test/m/g.webp', null])
    expect(g.look).toMatchObject({ skin: 2, hairColor: 1, face: 0, hair: 1 })
  })

  it('sin modelo o con una capa que no existe, no hay visor', () => {
    expect(v.item('broken')).toBeNull()
    expect(v.item('nada')).toBeNull()
    expect(v.creature('nada')).toBeNull()
    expect(v.npc('nada')).toBeNull()
  })

  it('una criatura, con sus animaciones', () => {
    expect(v.creature('spider')).toEqual({ kind: 'creature', model: 'https://cdn.test/m/a.glb', animations: ['idle', 'walk', 'dies'] })
  })

  it('un personaje: su ropa (la capa vacía queda la de base) y lo que lleva colgado', () => {
    const n = v.npc('nivo')
    expect(n?.kind).toBe('npc')
    if (n?.kind !== 'npc') return
    expect(n.look).toMatchObject({ skin: 3, face: 1, hair: 2, hairColor: 4 })
    expect(n.look.outfit).toEqual(['https://cdn.test/m/o.webp', null, 'https://cdn.test/m/o.webp'])
    expect(n.look.props?.[0]).toMatchObject({ container: 'head_container', model: 'https://cdn.test/m/hat.glb' })
  })
})

describe('visor 3D: de dónde se bajan', () => {
  it('MODELOS_URL manda, con o sin barra al final', () => {
    expect(modelBase('https://modelos.vetusrex.online', false)).toBe('https://modelos.vetusrex.online/')
    expect(modelBase('https://modelos.vetusrex.online/', true)).toBe('https://modelos.vetusrex.online/')
  })

  it('sin MODELOS_URL, del mismo sitio solo si están los archivos', () => {
    expect(modelBase(undefined, true)).toBe('/modelos/')
    expect(modelBase('', true)).toBe('/modelos/')
  })

  it('sin MODELOS_URL ni archivos (un clon con npm run dev), del bucket público: el visor no se pierde', () => {
    expect(modelBase(undefined, false)).toBe(PUBLIC_MODELS)
    expect(modelBase('  ', false)).toBe(PUBLIC_MODELS)
  })
})

const DIR = path.join(process.cwd(), 'modelos')
const built = existsSync(path.join(DIR, 'manifest.json'))

describe.skipIf(!built)('visor 3D: modelos/ coincide con los datos', () => {
  const mf = built ? (JSON.parse(readFileSync(path.join(DIR, 'manifest.json'), 'utf-8')) as ModelManifest) : null
  const m = load('es')

  it('cada objeto, criatura y personaje con modelo existe en la wiki', () => {
    for (const id of Object.keys(mf!.items)) expect(m.items[id], `items/${id}`).toBeDefined()
    for (const id of Object.keys(mf!.creatures)) expect(m.creatures[id], `creatures/${id}`).toBeDefined()
    for (const id of Object.keys(mf!.npcs)) expect(m.npcs[id], `npcs/${id}`).toBeDefined()
  })

  // con los modelos alojados aparte (MODELOS_URL) acá queda solo el manifiesto
  it.skipIf(!existsSync(path.join(DIR, 'm')))('cada archivo que nombra el manifiesto está', () => {
    const files = new Set<string>()
    const add = (f?: string) => f && files.add(f)
    for (const it of Object.values(mf!.items)) (add(it.model), add(it.texture))
    for (const c of Object.values(mf!.creatures)) add(c.model)
    for (const n of Object.values(mf!.npcs)) (n.outfit.forEach(add), n.props.forEach((p) => add(p.model)))
    const ch = mf!.character
    ;[ch.model, ch.skin_shade, ch.outfit_base, ...ch.hair_styles, ...ch.faces.flatMap((f) => [f.model, f.shade, f.drawing])].forEach(add)
    for (const f of files) expect(existsSync(path.join(DIR, f)), f).toBe(true)
  })

  it('las armaduras pintadas usan una de las tres capas del cuerpo', () => {
    for (const [id, it] of Object.entries(mf!.items)) if (it.texture) expect([0, 1, 2], id).toContain(it.surface)
  })
})
