// El molde de un artículo, al estilo de Wikipedia y Fandom: migas, título, la ficha (infobox) a la
// derecha, una entrada, el índice de contenidos y las secciones.
import type { ReactNode } from 'react'
import { fold } from '@/lib/format'
import { captionOf, type Shot } from '@/lib/images'
import type { Section } from '@/lib/model'
import { view3d } from '@/lib/modelos'
import type { W } from '@/lib/wiki'
import { Icon } from './links'
import Visor3D from './Visor3D'

export type Crumb = { label: string; href?: string }
export type ArticleSection = { title: string; body: ReactNode; id?: string }

/** "Cómo se consigue" -> "como-se-consigue" (el ancla de la sección). */
export function anchor(title: string): string {
  return fold(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function Article({
  w,
  crumbs,
  title,
  titleClass,
  variants,
  infobox,
  lead,
  sections,
  centered,
}: {
  w: W
  crumbs: Crumb[]
  title: string
  titleClass?: string
  /** El desplegable de variantes, debajo del título. */
  variants?: ReactNode
  infobox?: ReactNode
  lead?: ReactNode
  sections: ArticleSection[]
  /** Encabezado centrado, como las páginas de la web (Noticias, Foro): para las portadas de sección. */
  centered?: boolean
}) {
  const shown = sections.filter((s) => s.body !== null && s.body !== undefined && s.body !== false)
  const ids = shown.map((s) => s.id ?? anchor(s.title))
  // en las portadas de sección no hay camino que mostrar: solo quedaría "Wiki"
  const crumbsNav = crumbs.length > 0 && (
    <nav className="crumbs" aria-label="breadcrumbs">
      <a href={w.to({ kind: 'home' })}>{w.t.wiki}</a>
      {crumbs.map((c, i) => (
        <span key={i}>
          <span className="crumb-sep" aria-hidden>
            ›
          </span>
          {c.href ? <a href={c.href}>{c.label}</a> : <span>{c.label}</span>}
        </span>
      ))}
    </nav>
  )
  return (
    <article className={`article${centered ? ' article-centered' : ''}`}>
      {crumbsNav}
      {centered ? (
        <header className="content-header">
          <h1 className="content-header-title">{title}</h1>
          {lead && <div className="content-header-subtitle">{lead}</div>}
        </header>
      ) : (
        <>
          <h1 className={`title ${titleClass ?? ''}`}>{title}</h1>
          {variants}
        </>
      )}
      <div className="article-body">
        {infobox}
        {lead && !centered && <div className="lead">{lead}</div>}
        {shown.length >= 3 && (
          <nav className="toc" aria-label={w.t.contents}>
            <div className="toc-title">{w.t.contents}</div>
            <ol>
              {shown.map((s, i) => (
                <li key={ids[i]}>
                  <a href={`#${ids[i]}`}>
                    <span className="toc-n">{i + 1}</span> {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        {shown.map((s, i) => (
          <section key={ids[i]} id={ids[i]} className="section">
            {s.title && <h2>{s.title}</h2>}
            {s.body}
          </section>
        ))}
      </div>
    </article>
  )
}

export type InfoRow = [label: ReactNode, value: ReactNode]
export type InfoGroup = { title?: string; rows: InfoRow[] }

/** La ficha de la derecha (portable infobox de Fandom): título, imagen y filas de datos. */
export function Infobox({ title, titleClass, image, caption, groups, children }: { title: string; titleClass?: string; image?: ReactNode; caption?: ReactNode; groups: InfoGroup[]; children?: ReactNode }) {
  return (
    <aside className="infobox">
      <div className={`infobox-title ${titleClass ?? ''}`}>{title}</div>
      {image && <figure className="infobox-image">{image}{caption && <figcaption>{caption}</figcaption>}</figure>}
      {groups.map((g, gi) => {
        const rows = g.rows.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false)
        if (rows.length === 0) return null
        return (
          <div className="infobox-group" key={gi}>
            {g.title && <div className="infobox-head">{g.title}</div>}
            <dl>
              {rows.map(([label, value], i) => (
                <div className="infobox-row" key={i}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      })}
      {children}
    </aside>
  )
}

/**
 * La imagen de la ficha: la captura principal o, si no hay, el ícono grande, con "Ver en 3D" debajo
 * si la página tiene modelo (lib/modelos.ts). Sin captura ni ícono, el modelo ocupa su lugar desde
 * el principio; y si tampoco hay modelo, null: la ficha va sin imagen, sin un cuadro vacío.
 */
export function infoboxImage(w: W, { section, id, shot, icon, alt }: { section: Section; id: string; shot?: Shot; icon?: string; alt: string }): ReactNode {
  const image = shot ? (
    <a href={shot.src} data-lightbox className="shot">
      <img src={shot.medium} alt={captionOf(shot, w.lang) ?? alt} width={shot.width} height={shot.height} decoding="async" />
    </a>
  ) : icon ? (
    <div className="infobox-icon">
      <Icon src={icon} size="lg" alt={alt} />
    </div>
  ) : null
  const view = section === 'items' || section === 'creatures' || section === 'npcs' ? view3d(section, id) : null
  if (!view) return image
  return (
    <Visor3D view={view} labels={w.t.view3d} start={!image}>
      {image}
    </Visor3D>
  )
}

/** Las capturas que siguen a la principal (Fandom: "Galería"). */
export function Gallery({ w, shots }: { w: W; shots: Shot[] }) {
  if (shots.length === 0) return null
  return (
    <div className="gallery">
      {shots.map((s) => (
        <figure key={s.src}>
          <a href={s.src} data-lightbox className="shot">
            <img src={s.medium} alt={captionOf(s, w.lang) ?? ''} width={s.width} height={s.height} loading="lazy" decoding="async" />
          </a>
          {captionOf(s, w.lang) && <figcaption>{captionOf(s, w.lang)}</figcaption>}
        </figure>
      ))}
    </div>
  )
}

/** La sección "Galería" de un artículo: las capturas después de la principal. */
export function gallerySection(w: W, shots: Shot[]): ArticleSection[] {
  return shots.length > 1 ? [{ title: w.t.gallery, body: <Gallery w={w} shots={shots.slice(1)} /> }] : []
}
