// El contrato con el juego: la forma de generado/datos/<idioma>.json, que escribe
// tools/wiki/WikiExport.gd (build()) en el repo del juego. Si el exportador cambia un campo,
// se cambia acá y tests/contrato.test.ts dice qué se rompió.
//
// Los textos ya vienen traducidos (nombres, tipos, rarezas, líneas de stats). Los ids son los
// mismos en los dos idiomas: con eso se enlaza una página con su versión en el otro.

export type Lang = 'es' | 'en'
export const LANGS: readonly Lang[] = ['es', 'en']

/** Las secciones con una página por entrada. */
export type Section = 'items' | 'creatures' | 'zones' | 'quests' | 'recipes' | 'npcs'
export const SECTIONS: readonly Section[] = ['items', 'creatures', 'zones', 'quests', 'recipes', 'npcs']

export type Ref = { id: string; name: string }

export type Source =
  | { kind: 'drop'; creature: string; creature_name: string; elite: boolean; quest?: string; quest_name?: string }
  | { kind: 'equipment'; creature: string; creature_name: string; elite: boolean }
  | { kind: 'shop'; npc: string; npc_name: string; price: number }
  | { kind: 'craft'; recipe: string; station: string; station_name: string }
  | { kind: 'gather'; zone: string; zone_name: string }
  | { kind: 'quest'; quest: string; quest_name: string; choice?: boolean }
  /** material: el nombre del material, ya traducido ("Bronce"); no es un id. */
  | { kind: 'salvage'; material: string }
  | { kind: 'start' }

export type Use =
  | { kind: 'recipe'; recipe: string; result: string; result_name: string; station: string; station_name: string }
  | { kind: 'quest'; quest: string; quest_name: string }

export type Item = {
  id: string
  name: string
  description: string
  /** Traducido ("Arma", "Weapon"); type_order es la clave estable. */
  type: string
  type_order: number
  /** Traducida ("Común", "Common"). La clave estable sale del modelo en inglés: lib/rarity.ts. */
  rarity: string
  level: number
  /** "iconos/<id>.png", relativo a generado/. Vacío si no tiene. */
  icon: string
  /** Líneas del tooltip del juego, ya armadas ("Daño: 14 - 18", "Una mano"). */
  stats: string[]
  sources: Source[]
  uses: Use[]
}

export type Drop = { item: string; name: string; min: number; max: number; chance?: number }
export type Power = { id: string; name: string; rank: number }

export type CreatureStats = {
  level: number
  level_max: number
  rank: string
  health: number
  health_max: number
  damage: number
  damage_max: number
  armor: number
  speed: number
  powers: Power[]
  drops: Drop[]
  /** Sin porcentajes publicados: 1 si puede tirar equipo, 0 si no. Con porcentajes: el %. */
  equipment_chance: number
  gold_min: number
  gold_max: number
}

export type NoteSection = { title: string; rows: { name: string; text: string }[] }

export type Creature = {
  id: string
  name: string
  subtitle: string
  zones: Ref[]
  stats: CreatureStats
  notes: NoteSection[]
  /** {} si no tiene versión élite (o si publico.cfg las oculta). */
  elite: CreatureStats | Record<string, never>
}

export type Zone = { id: string; name: string; creatures: Ref[]; materials: Ref[] }

export type Quest = {
  id: string
  title: string
  description: string
  npc: string
  npc_name: string
  /** Lugar en la cadena de misiones de su NPC, desde 1. */
  order: number
  required_level: number
  objectives: { text: string; count: number }[]
  xp: number
  gold: number
  items: Ref[]
  choices: Ref[]
}

export type Recipe = {
  id: string
  result: string
  result_name: string
  result_quantity: number
  ingredients: (Ref & { quantity: number })[]
  seconds: number
}

/** Una estación de fabricación (Herrería, Alquimia...): la sección "recetas" es una por estación. */
export type Station = { id: string; name: string; recipes: Recipe[] }

export type Npc = { id: string; name: string; role: string; quests: { id: string; title: string }[]; shop: (Ref & { price: number })[] }

export type ControlGroup = { title: string; actions: { id: string; key: string; name: string }[] }

export type Model = {
  lang: Lang
  /** Carpeta (y dirección) de cada sección en este idioma: items -> "objetos". */
  sections: Record<Section | 'controls', string>
  items: Record<string, Item>
  creatures: Record<string, Creature>
  zones: Record<string, Zone>
  quests: Record<string, Quest>
  recipes: Record<string, Station>
  npcs: Record<string, Npc>
  controls: ControlGroup[]
}

export function hasElite(c: Creature): c is Creature & { elite: CreatureStats } {
  return Object.keys(c.elite).length > 0
}

/** El nombre (o título) de una entrada, sea de la sección que sea. */
export function entryName(m: Model, section: Section, id: string): string | undefined {
  if (section === 'quests') return m.quests[id]?.title
  return (m[section] as Record<string, { name: string }>)[id]?.name
}
