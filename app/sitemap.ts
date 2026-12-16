// /sitemap.xml: todas las páginas en los dos idiomas, cada una con su par en el otro.
import type { MetadataRoute } from 'next'
import { load } from '@/lib/data'
import { allPages, canonical } from '@/lib/routes'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const es = load('es')
  const en = load('en')
  return allPages(es).flatMap((page) => {
    const languages = { es: canonical('es', es.sections, page), en: canonical('en', en.sections, page) }
    return [
      { url: languages.es, alternates: { languages } },
      { url: languages.en, alternates: { languages } },
    ]
  })
}
