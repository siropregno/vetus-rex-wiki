// Un artículo por objeto, no uno por material. El juego nombra las variantes "Arco de caza
// (nogal)", "Arco de caza (roble)"...: mismo nombre y, entre paréntesis, de qué está hecho. Acá se
// juntan: el artículo es "Arco de caza" y las variantes se eligen en el desplegable de su página
// (components/Variantes.tsx). Cada variante conserva su dirección (/objetos/hunting_bow_oak).
//
// Solo se juntan las que el juego nombra así. "Lingote de hierro" y "Lingote de acero" son objetos
// distintos: salen de otro lado y sirven para otra cosa.
import type { Item, Model } from './model'

export type Variant = {
  item: Item
  /** "Nogal": lo que va entre paréntesis en el juego. Vacío en un objeto sin variantes. */
  label: string
}

/** Un objeto de la wiki, con sus variantes de menor a mayor nivel (una sola si no tiene). */
export type ItemArticle = { name: string; variants: Variant[] }

/** Objetos en el orden del juego: por tipo (armas, armaduras...), nivel y nombre. */
export function itemOrder(a: Item, b: Item): number {
  return a.type_order - b.type_order || a.level - b.level || a.name.localeCompare(b.name)
}

/** "Arco de caza (nogal)" -> ["Arco de caza", "Nogal"]; sin paréntesis al final, null. */
export function splitVariant(name: string): [base: string, label: string] | null {
  const m = /^(.+?) \(([^()]+)\)$/.exec(name.trim())
  return m ? [m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)] : null
}

/** Todos los objetos, cada uno en un solo artículo, en el orden del juego. */
export function itemArticles(m: Pick<Model, 'items'>): ItemArticle[] {
  const groups = new Map<string, ItemArticle>()
  for (const item of Object.values(m.items).sort(itemOrder)) {
    const split = splitVariant(item.name)
    // sin paréntesis, la clave es el id: dos objetos que se llaman igual no son variantes
    const key = split ? `${item.type_order}/${split[0]}` : item.id
    const group = groups.get(key) ?? { name: split ? split[0] : item.name, variants: [] }
    group.variants.push({ item, label: split ? split[1] : '' })
    groups.set(key, group)
  }
  // un paréntesis suelto no es una variante de nada: se queda con su nombre entero
  return [...groups.values()].map((g) => (g.variants.length > 1 ? g : { name: g.variants[0].item.name, variants: [{ item: g.variants[0].item, label: '' }] }))
}
