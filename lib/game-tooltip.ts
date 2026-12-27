// El tooltip de un objeto armado como el del juego (scenes/ui/ItemTooltip.tscn y
// scripts/ui/ItemTooltip.gd en el repo del juego). Puro: lo usa lib/client-data.ts y lo prueba
// tests/game-tooltip.test.ts.
//
// El exportador manda las líneas del tooltip en una sola lista (WikiExport.gd, _stat_lines):
//   [tipo de arma] [ranura] [Daño] [Velocidad] [Armadura] [Rango] [Nivel requerido]
//   [atributos "Vitalidad +5"] [efecto "Pasiva: ..."] [Material] [efecto "Uso: ..."] [Peso]
// Acá se reparten como las muestra el juego:
//
//   recuadro de arriba: ícono con el marco de su rareza, nombre en el color de la rareza y
//                       debajo el tipo (en equipo: "Una mano · Mano principal")
//   recuadro de abajo:  equipo:  las líneas base en marfil (BonusStats), la descripción en gris
//                                (solo SHOW_DESCRIPTION), la pasiva en verde (Passive) y los
//                                atributos en celeste (SpecialEffects)
//                       lo demás: la descripción en gris, el efecto de uso en verde con
//                                "Clic derecho para usar." en gris, y el resto en verde
//                                (SpecialEffects, cuyo color de fábrica es verde)
//                       al final la rareza, en cursiva y en su color (ItemRarity)
import type { Lang } from './model'

/** Cómo empieza cada efecto en el juego: WeaponEffects.describe ("Passive: ...") y ConsumableEffect.describe ("Use: ..."). */
export const EFFECT_LABELS: Record<Lang, { passive: string; use: string }> = {
  es: { passive: 'Pasiva', use: 'Uso' },
  en: { passive: 'Passive', use: 'Use' },
}

/** Las armas que muestran su descripción en el tooltip: las que tienen show_description en
 *  ItemDatabase.gd (repo del juego). El exportador no lo manda: si allá cambia, se cambia acá. */
export const SHOW_DESCRIPTION: ReadonlySet<string> = new Set([
  'redemption_sword',
  'redemption_staff',
  'redemption_spear',
  'redemption_bow',
  'fire_sword',
  'fire_bow',
])

export type GameTooltip = {
  /** Debajo del nombre: el tipo de arma y la ranura en equipo, el tipo de objeto en lo demás. */
  subtitle: string
  /** true en equipo (armas, armaduras): el exportador siempre manda su ranura. */
  equipable: boolean
  /** En lo que no es equipo, siempre; en equipo, solo las de SHOW_DESCRIPTION. */
  description: string
  /** Marfil: daño, velocidad, armadura, rango, nivel, material, peso (en equipo). */
  base: string[]
  /** Celeste: "Vitalidad +5" (ItemTooltip.attribute_line). */
  attributes: string[]
  /** Verde: "Pasiva: ..." en armas, "Uso: ..." en consumibles. */
  effects: string[]
  /** Verde, en lo que no es equipo: peso y lo demás (el color de fábrica de SpecialEffects). */
  info: string[]
  /** Gris, debajo del efecto de uso. */
  hint: boolean
}

/** "Vitalidad +5", "Salud +9%": sin ":" (ItemTooltip.attribute_line). */
export function isAttribute(line: string): boolean {
  return /^[^:]+ [+-]\d+%?$/.test(line)
}

export function isEffect(line: string, lang: Lang): boolean {
  const { passive, use } = EFFECT_LABELS[lang]
  return line.startsWith(`${passive}: `) || line.startsWith(`${use}: `)
}

/** Una etiqueta suelta ("Una mano", "Cabeza"): sin "Etiqueta: valor" y sin ser atributo. */
export function isTag(line: string): boolean {
  return !line.includes(': ') && !isAttribute(line)
}

export function gameTooltip(item: { id?: string; type: string; description: string; stats: readonly string[] }, lang: Lang): GameTooltip {
  const tags = item.stats.filter(isTag)
  const equipable = tags.length > 0
  const attributes = item.stats.filter(isAttribute)
  const effects = item.stats.filter((l) => isEffect(l, lang))
  const rest = item.stats.filter((l) => !isTag(l) && !isAttribute(l) && !isEffect(l, lang))
  const usable = effects.some((l) => l.startsWith(`${EFFECT_LABELS[lang].use}: `))
  return {
    subtitle: equipable ? tags.join(' · ') : item.type,
    equipable,
    description: !equipable || SHOW_DESCRIPTION.has(item.id ?? '') ? item.description : '',
    base: equipable ? rest : [],
    attributes,
    effects,
    info: equipable ? [] : rest,
    hint: !equipable && usable,
  }
}
