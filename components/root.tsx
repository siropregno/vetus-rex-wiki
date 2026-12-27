// Lo común a los dos layouts raíz (español e inglés) y a la página 404: <html>, estilos y
// metadatos de base.
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { clientDataVersion } from '@/lib/client-data'
import { strings } from '@/lib/i18n'
import type { Lang } from '@/lib/model'
import { SITE } from '@/lib/routes'
import '@/styles/game-ui.css'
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

export const rootViewport: Viewport = { themeColor: '#050302', colorScheme: 'dark' }

export function RootLayout({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    // data-datos: la versión de los datos que pide el navegador (components/client-data.ts)
    <html lang={lang} data-datos={clientDataVersion(lang)}>
      <head>
        {/* Las letras del juego (styles/game-ui.css): Fira Sans para el texto, Alegreya SC para los títulos. */}
        <link rel="preload" href="/game-ui/FiraSans-Regular.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/game-ui/AlegreyaSC-Bold.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  )
}
