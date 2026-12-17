// Lo común a los dos layouts raíz (español e inglés) y a la página 404: <html>, estilos y
// metadatos de base.
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { strings } from '@/lib/i18n'
import type { Lang } from '@/lib/model'
import { SITE } from '@/lib/routes'
import '@/styles/wiki.css'

export function rootMetadata(lang: Lang): Metadata {
  const t = strings(lang)
  return {
    metadataBase: new URL(SITE),
    title: { default: t.site, template: `%s · ${t.site}` },
    description: t.siteDescription,
    icons: { icon: '/favicon.png' },
    applicationName: t.site,
  }
}

export const rootViewport: Viewport = { themeColor: '#050403', colorScheme: 'dark' }

export function RootLayout({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang}>
      <head>
        {/* Las fuentes de la web (vetus-rex-web, src/index.css): adorn-serif (Adobe Fonts, el mismo
            kit) para títulos y menús, Candara para el texto. */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
        <link rel="stylesheet" href="https://use.typekit.net/mer2bye.css" />
        <link rel="preload" href="/fonts/Candara.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  )
}
