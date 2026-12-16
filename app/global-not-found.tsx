// La 404 de todo el sitio (out/404.html; GitHub Pages la muestra para cualquier dirección que no
// existe). En los dos idiomas, con el marco del sitio en español.
import type { Metadata } from 'next'
import { RootLayout } from '@/components/root'
import Shell from '@/components/Shell'
import { strings } from '@/lib/i18n'
import { wiki } from '@/lib/wiki'

export const metadata: Metadata = { title: '404 · Vetus Rex Wiki', robots: { index: false } }

export default function GlobalNotFound() {
  const w = wiki('es')
  const en = strings('en')
  return (
    <RootLayout lang="es">
      <Shell w={w} page={{ kind: 'home' }}>
        <article className="article notfound">
          <p className="notfound-code">404</p>
          <h1 className="title">{w.t.notFoundTitle}</h1>
          <p>{w.t.notFoundText}</p>
          <p>
            <a href="/">{w.t.backHome}</a>
          </p>
          <hr />
          <p lang="en" className="muted">
            {en.notFoundText} <a href="/en/">{en.backHome}</a>
          </p>
        </article>
      </Shell>
    </RootLayout>
  )
}
