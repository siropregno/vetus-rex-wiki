// Una estación de fabricación (Herrería, Alquimia, Carpintería): sus recetas, agrupadas por el
// tipo de lo que fabrican (lingotes y materiales, armaduras, armas...).
import { shotsOf } from '@/lib/images'
import type { Recipe } from '@/lib/model'
import type { W } from '@/lib/wiki'
import { SECTION_ICON } from '../icons'
import { Article, Infobox, InfoboxImage, gallerySection, type ArticleSection } from '../article'
import { fill } from '../fill'
import { ItemLink, Qty } from '../links'

export function StationPage({ w, id }: { w: W; id: string }) {
  const { t, m } = w
  const st = m.recipes[id]
  const shots = shotsOf('recipes', id)

  // por tipo del resultado, en el orden del juego
  const groups = new Map<number, { label: string; recipes: Recipe[] }>()
  for (const r of st.recipes) {
    const item = m.items[r.result]
    const key = item?.type_order ?? 99
    const g = groups.get(key) ?? { label: item?.type ?? t.result, recipes: [] }
    g.recipes.push(r)
    groups.set(key, g)
  }
  const ordered = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g)

  const infobox = (
    <Infobox
      title={st.name}
      image={<InfoboxImage w={w} shot={shots[0]} alt={st.name} fallback={SECTION_ICON.recipes} />}
      groups={[{ rows: [[t.sections.recipes, String(st.recipes.length)], ...ordered.map((g) => [g.label, String(g.recipes.length)] as [string, string])] }]}
    />
  )

  const sections: ArticleSection[] = [
    ...ordered.map((g) => ({
      title: g.label,
      body: (
        <div className="table-wrap">
          <table className="wikitable recipes">
            <thead>
              <tr>
                <th>{t.result}</th>
                <th>{t.ingredients}</th>
                <th className="num">{t.time}</th>
              </tr>
            </thead>
            <tbody>
              {g.recipes.map((r) => (
                <tr key={r.id}>
                  <td>
                    <ItemLink w={w} id={r.result} name={r.result_name} icon="sm">
                      {r.result_quantity > 1 && <Qty min={r.result_quantity} />}
                    </ItemLink>
                  </td>
                  <td>
                    <div className="ingredients">
                      {r.ingredients.map((ing) => (
                        <ItemLink key={ing.id} w={w} id={ing.id} name={ing.name} icon="xs">
                          <Qty min={ing.quantity} />
                        </ItemLink>
                      ))}
                    </div>
                  </td>
                  <td className="num">{t.seconds(r.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    })),
    ...gallerySection(w, shots),
  ]

  return (
    <Article
      w={w}
      crumbs={[{ label: t.sections.recipes, href: w.to({ kind: 'index', section: 'recipes' }) }]}
      title={st.name}
      tagline={<span className="chip">{t.station}</span>}
      infobox={infobox}
      lead={<p>{fill(t.leadStation(t.recipesCount(st.recipes.length)), { name: <b>{st.name}</b> })}</p>}
      sections={sections}
    />
  )
}
