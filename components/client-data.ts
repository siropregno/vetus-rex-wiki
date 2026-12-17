// Baja /datos/wiki-<idioma>.json una sola vez (búsqueda, tooltips, página al azar).
import type { ClientData } from '@/lib/client-data'
import type { Lang } from '@/lib/model'

const pending = new Map<Lang, Promise<ClientData>>()

export function getClientData(lang: Lang): Promise<ClientData> {
  let p = pending.get(lang)
  if (!p) {
    p = fetch(`/datos/wiki-${lang}.json`).then((r) => {
      if (!r.ok) throw new Error(`wiki-${lang}.json: ${r.status}`)
      return r.json() as Promise<ClientData>
    })
    p.catch(() => pending.delete(lang))
    pending.set(lang, p)
  }
  return p
}
