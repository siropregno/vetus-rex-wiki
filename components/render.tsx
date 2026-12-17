// De una dirección a su página: qué componente la arma y qué metadatos lleva (título,
// descripción, canonical, la versión en el otro idioma, la imagen para compartir).
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { load } from '@/lib/data'
import { range } from '@/lib/format'
import { shotsOf } from '@/lib/images'
import { entryName, type Lang } from '@/lib/model'
import { SITE, allPages, canonical, resolve, segments, type Page } from '@/lib/routes'
import { creatureSubtitle, wiki, type W } from '@/lib/wiki'
import { CreaturePage } from './pages/CreaturePage'
import { Home, HomeHero } from './pages/Home'
import { Controls, CreatureIndex, ItemIndex, NpcIndex, QuestIndex, StationIndex, ZoneIndex } from './pages/Indexes'
import { ItemPage } from './pages/ItemPage'
import { NpcPage } from './pages/NpcPage'
import { QuestPage } from './pages/QuestPage'
import { StationPage } from './pages/StationPage'
import { ZonePage } from './pages/ZonePage'
import Shell from './Shell'

export type RouteProps = { params: Promise<{ ruta?: string[] }> }

/** Para generateStaticParams: todas las páginas del idioma, como pedazos de dirección. */
export function staticParams(lang: Lang): { ruta: string[] }[] {
  const m = load(lang)
  return allPages(m).map((p) => ({ ruta: segments(m.sections, p) }))
}

async function pageOf(lang: Lang, props: RouteProps): Promise<{ w: W; page: Page }> {
  const { ruta } = await props.params
  const w = wiki(lang)
  const page = resolve(w.m, ruta)
  if (!page) notFound()
  return { w, page }
}

const INDEX = { items: ItemIndex, creatures: CreatureIndex, zones: ZoneIndex, quests: QuestIndex, recipes: StationIndex, npcs: NpcIndex }
const ENTRY = { items: ItemPage, creatures: CreaturePage, zones: ZonePage, quests: QuestPage, recipes: StationPage, npcs: NpcPage }

function body(w: W, page: Page) {
  switch (page.kind) {
    case 'home':
      return <Home w={w} />
    case 'controls':
      return <Controls w={w} />
    case 'index': {
      const Index = INDEX[page.section]
      return <Index w={w} />
    }
    case 'entry': {
      const Entry = ENTRY[page.section]
      return <Entry w={w} id={page.id} />
    }
  }
}

export async function renderPage(lang: Lang, props: RouteProps) {
  const { w, page } = await pageOf(lang, props)
  return (
    <Shell w={w} page={page} hero={page.kind === 'home' ? <HomeHero w={w} /> : undefined}>
      {body(w, page)}
    </Shell>
  )
}

function titleOf(w: W, page: Page): string {
  const { t, m } = w
  switch (page.kind) {
    case 'home':
      return t.site
    case 'controls':
      return t.controls
    case 'index':
      return t.sections[page.section]
    case 'entry':
      return entryName(m, page.section, page.id) ?? page.id
  }
}

function clip(s: string, n = 160): string {
  return s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`
}

function descriptionOf(w: W, page: Page): string {
  const { t, m, lang } = w
  if (page.kind === 'home') return t.siteDescription
  if (page.kind === 'controls') return t.controlsIntro
  if (page.kind === 'index') return t.sectionIntro[page.section]
  const id = page.id
  switch (page.section) {
    case 'items': {
      const it = m.items[id]
      return clip([`${it.type} · ${it.rarity}.`, it.description, it.stats.join(' · ')].filter(Boolean).join(' '))
    }
    case 'creatures': {
      const c = m.creatures[id]
      const where = c.zones.map((z) => z.name).join(', ')
      return clip(`${creatureSubtitle(c)} · ${t.level} ${range(lang, c.stats.level, c.stats.level_max)}.${where ? ` ${t.where}: ${where}.` : ''} ${t.loot}: ${c.stats.drops.map((d) => d.name).join(', ')}.`)
    }
    case 'zones': {
      const z = m.zones[id]
      return clip(`${t.creaturesHere}: ${z.creatures.map((c) => c.name).join(', ') || '—'}. ${t.materialsHere}: ${z.materials.map((x) => x.name).join(', ') || '—'}.`)
    }
    case 'quests':
      return clip(m.quests[id].description || `${t.givenBy}: ${m.quests[id].npc_name}`)
    case 'recipes':
      return clip(`${m.recipes[id].name}: ${t.recipesCount(m.recipes[id].recipes.length)}. ${m.recipes[id].recipes.map((r) => r.result_name).join(', ')}.`)
    case 'npcs': {
      const n = m.npcs[id]
      return clip(`${n.role}. ${n.quests.map((q) => q.title).join(', ')}`)
    }
  }
}

function imageOf(w: W, page: Page): string {
  if (page.kind === 'entry') {
    const shot = shotsOf(page.section, page.id)[0]
    if (shot) return SITE + shot.medium
    if (page.section === 'items' && w.icon(page.id)) return SITE + w.icon(page.id)
  }
  return `${SITE}/logo.png`
}

export async function pageMetadata(lang: Lang, props: RouteProps): Promise<Metadata> {
  const { w, page } = await pageOf(lang, props)
  const title = titleOf(w, page)
  const description = descriptionOf(w, page)
  const url = canonical(lang, w.m.sections, page)
  const es = canonical('es', load('es').sections, page)
  const en = canonical('en', load('en').sections, page)
  return {
    title: page.kind === 'home' ? { absolute: w.t.site } : title,
    description,
    alternates: { canonical: url, languages: { es, en, 'x-default': es } },
    openGraph: {
      title: page.kind === 'home' ? w.t.site : `${title} · ${w.t.site}`,
      description,
      url,
      siteName: w.t.site,
      type: 'website',
      locale: lang === 'es' ? 'es_AR' : 'en_US',
      images: [imageOf(w, page)],
    },
    twitter: { card: 'summary' },
  }
}
