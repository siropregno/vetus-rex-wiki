// Baja /datos/wiki-<idioma>.json una sola vez (búsqueda, tooltips, página al azar), con la versión
// que trae la página en <html data-datos> (clientDataVersion): así nunca usa uno viejo guardado.
import type { ClientData } from '@/lib/client-data'
import type { Lang } from '@/lib/model'

const pending = new Map<Lang, Promise<ClientData>>()

export function getClientData(lang: Lang): Promise<ClientData> {
  let p = pending.get(lang)
  if (!p) {
    p = fetch(`/datos/wiki-${lang}.json?v=${document.documentElement.dataset.datos}`).then((r) => {
      if (!r.ok) throw new Error(`wiki-${lang}.json: ${r.status}`)
      return r.json() as Promise<ClientData>
    })
    p.catch(() => pending.delete(lang))
    pending.set(lang, p)
  }
  return p
}
