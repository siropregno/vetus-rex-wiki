// La rareza de un objeto, como clave estable para el color.
//
// El JSON trae la rareza ya traducida ("Común", "Épico"). La clave sale del modelo en inglés,
// que es el texto fuente del juego (ItemData.get_rarity_name(): "Common", "Rare", "Epic"...).
// Los colores son los del juego: ItemUIUtils.get_rarity_color (ver styles/wiki.css, .r-*).
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
export type Rarity = (typeof RARITIES)[number]

export function rarityKey(englishName: string | undefined): Rarity {
  const k = (englishName ?? '').trim().toLowerCase()
  return (RARITIES as readonly string[]).includes(k) ? (k as Rarity) : 'common'
}
