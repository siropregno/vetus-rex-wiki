// Sitio estático (GitHub Pages, ver LEEME.md): `next build` deja todo en out/.
//
// trailingSlash: false porque así eran las direcciones con VitePress (/objetos/long_sword_iron);
// los índices (/objetos/) los completa scripts/postbuild.mjs copiando objetos.html a
// objetos/index.html. Los enlaces del sitio son <a> comunes: cada página es un HTML entero.
import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
  experimental: {
    // app/global-not-found.tsx: hay dos layouts raíz (español e inglés), no uno.
    globalNotFound: true,
  },
}

export default config
