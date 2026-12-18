// Los modelos 3D de cada página (el botón "Ver en 3D" de la ficha). Los empaqueta
// scripts/modelos.mjs en modelos/ y scripts/assets.mjs los copia a public/modelos/. El manifiesto
// (en git) dice qué páginas tienen modelo. Solo servidor: arma lo que recibe el visor
// (components/Visor3D.tsx), con las direcciones ya resueltas.
//
// De dónde los baja el navegador: MODELOS_URL al compilar (ver LEEME.md, "Modelos 3D"); sin ella,
// de /modelos/ en el mismo sitio si están los archivos (modelos/m/); y si tampoco, del bucket
// público de R2. Así el visor está siempre, también en un clon recién bajado con `npm run dev`.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/** Lo que escribe scripts/modelos.mjs en modelos/manifest.json. Direcciones relativas (m/<hash>). */
export type ModelManifest = {
  version: number
  /** slot vacío: no se equipa (lo que se recolecta, como se ve en el mundo). */
  items: Record<string, { slot: string; weapon_type?: string; two_handed: boolean; model?: string; texture?: string; surface?: number; glow?: string }>
  creatures: Record<string, { model: string; scale: number; animations: string[] }>
  npcs: Record<string, { skin: number; face: number; hair: number; hair_color: number; outfit: string[]; props: { container: string; model: string; transform: number[] }[] }>
  character: {
    model: string
    animations: string[]
    skin_shade: string
    outfit_base: string
    skin_tones: string[]
    hair_colors: string[]
    hair_styles: string[]
    faces: { model: string; shade: string; drawing: string }[]
    default_skin: number
    default_hair_color: number
  }
}

/** El cuerpo del personaje, con lo que hace falta para vestirlo (direcciones completas). */
export type CharacterData = {
  model: string
  animations: string[]
  skinShade: string
  outfitBase: string
  skinTones: string[]
  hairColors: string[]
  hairStyles: string[]
  faces: { model: string; shade: string; drawing: string }[]
}

export type Weapon = { model: string; glow?: string; type: string; twoHanded: boolean; spear: boolean; offHand: boolean }

/** Un personaje vestido: tono de piel, cara, pelo y lo que tiene puesto. */
export type Look = {
  skin: number
  face: number
  hair: number
  hairColor: number
  /** Las tres capas del cuerpo (pecho, guantes, piernas): una textura o la ropa de base. */
  outfit: (string | null)[]
  head?: string
  weapon?: Weapon
  props?: { container: string; model: string; transform: number[] }[]
}

/** Lo que muestra el visor de una página. */
export type View3D =
  /** Un arma o un casco: solo, o puesto en un personaje. */
  | { kind: 'object'; model: string; glow?: string; character: CharacterData; look: Look }
  /** Algo que no se equipa (una flor, un tronco): solo, girando. */
  | { kind: 'prop'; model: string }
  /** Una pieza de armadura que se pinta sobre el cuerpo: solo puesta. */
  | { kind: 'worn'; character: CharacterData; look: Look }
  | { kind: 'creature'; model: string; animations: string[] }
  | { kind: 'npc'; character: CharacterData; look: Look }

let cache: ModelManifest | null | undefined

function manifest(): ModelManifest | null {
  if (cache === undefined) {
    const file = path.join(process.cwd(), 'modelos', 'manifest.json')
    cache = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf-8')) as ModelManifest) : null
  }
  return cache
}

/** El bucket de R2 de la wiki publicada (acepta pedidos desde localhost:3000 y :4173). */
export const PUBLIC_MODELS = 'https://modelos.vetusrex.online/'

/** La dirección base de los modelos. */
export function modelBase(url: string | undefined, localFiles: boolean): string {
  const b = url?.trim() || (localFiles ? '/modelos/' : PUBLIC_MODELS)
  return b.endsWith('/') ? b : `${b}/`
}

/** Las piezas son de la wiki: los ids de los datos del juego. Se puede probar con un manifiesto a mano. */
/** Lo que tiene un modelo que se lleva puesto (arma, escudo, casco); lo demás se ve solo. */
const EQUIP_SLOTS = ['MAIN_HAND', 'OFF_HAND', 'HEAD']

export function viewsFrom(mf: ModelManifest, url: (rel: string) => string) {
  const ch = mf.character
  const character: CharacterData = {
    model: url(ch.model),
    animations: ch.animations,
    skinShade: url(ch.skin_shade),
    outfitBase: url(ch.outfit_base),
    skinTones: ch.skin_tones,
    hairColors: ch.hair_colors,
    hairStyles: ch.hair_styles.map((h) => (h ? url(h) : '')),
    faces: ch.faces.map((f) => ({ model: url(f.model), shade: url(f.shade), drawing: url(f.drawing) })),
  }
  // el de las fichas: el tono y el pelo de base del juego, cara 1, pelo corto
  const plain = (): Look => ({ skin: ch.default_skin, face: 0, hair: 1, hairColor: ch.default_hair_color, outfit: [null, null, null] })

  return {
    item(id: string): View3D | null {
      const it = mf.items[id]
      if (!it) return null
      const look = plain()
      if (it.texture) {
        const i = it.surface ?? 0
        if (i < 0 || i > 2) return null
        look.outfit[i] = url(it.texture)
        return { kind: 'worn', character, look }
      }
      if (!it.model) return null
      if (!EQUIP_SLOTS.includes(it.slot)) return { kind: 'prop', model: url(it.model) }
      if (it.slot === 'HEAD') look.head = url(it.model)
      else look.weapon = { model: url(it.model), glow: it.glow, type: it.weapon_type ?? 'none', twoHanded: it.two_handed, spear: id.includes('spear'), offHand: it.slot === 'OFF_HAND' }
      return { kind: 'object', model: url(it.model), glow: it.glow, character, look }
    },
    creature(id: string): View3D | null {
      const c = mf.creatures[id]
      return c ? { kind: 'creature', model: url(c.model), animations: c.animations } : null
    },
    npc(id: string): View3D | null {
      const n = mf.npcs[id]
      if (!n) return null
      const look: Look = {
        skin: n.skin,
        face: n.face,
        hair: n.hair,
        hairColor: n.hair_color,
        outfit: n.outfit.map((o) => (o ? url(o) : null)),
        props: n.props.map((p) => ({ container: p.container, model: url(p.model), transform: p.transform })),
      }
      return { kind: 'npc', character, look }
    },
  }
}

type Views = ReturnType<typeof viewsFrom>
let views: Views | null | undefined

/** El visor de un objeto, una criatura o un personaje; null si no tiene modelo. */
export function view3d(section: 'items' | 'creatures' | 'npcs', id: string): View3D | null {
  if (views === undefined) {
    const mf = manifest()
    const base = modelBase(process.env.MODELOS_URL, existsSync(path.join(process.cwd(), 'modelos', 'm')))
    views = mf ? viewsFrom(mf, (rel) => base + rel) : null
  }
  if (!views) return null
  return section === 'items' ? views.item(id) : section === 'creatures' ? views.creature(id) : views.npc(id)
}
