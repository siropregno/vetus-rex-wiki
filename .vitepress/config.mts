// Sitio de la wiki de Vetus Rex (VitePress). Ver LEEME.md.
//
// Las páginas de datos las escribe el exportador del juego (tools/wiki_export.gd) en
// generado/: acá solo se acomodan (español en la raíz, inglés en /en/) y se arma el menú
// lateral desde generado/datos/<idioma>.json. Lo escrito a mano va fuera de generado/.
import { defineConfig, type DefaultTheme } from 'vitepress'
import { readFileSync } from 'node:fs'

// Dónde vive: wiki.vetusrex.online (GitHub Pages, ver LEEME.md). El sitio oficial es la web del juego.
const SITE = 'https://wiki.vetusrex.online'
const OFFICIAL = 'https://vetusrex.online'

type Named = { id: string; name: string }
type Model = {
  sections: Record<string, string>
  items: Record<string, Named & { type: string; type_order: number; level: number }>
  creatures: Record<string, Named & { stats: { level: number } }>
  zones: Record<string, Named>
  quests: Record<string, { id: string; title: string; npc_name: string; order: number }>
  recipes: Record<string, Named>
  npcs: Record<string, Named>
}

function load(lang: string): Model {
  return JSON.parse(readFileSync(new URL(`../generado/datos/${lang}.json`, import.meta.url), 'utf-8'))
}

const byName = (a: Named, b: Named) => a.name.localeCompare(b.name)

// Textos del sitio (los de los datos ya vienen traducidos del juego).
const T = {
  es: { start: 'Empezar', home: 'Inicio', controls: 'Controles', items: 'Objetos', creatures: 'Criaturas', zones: 'Zonas', quests: 'Misiones', recipes: 'Recetas', npcs: 'Personajes', all: 'Todos', official: 'Sitio oficial', footer: 'Generado desde los datos del juego.' },
  en: { start: 'Start', home: 'Home', controls: 'Controls', items: 'Items', creatures: 'Creatures', zones: 'Zones', quests: 'Quests', recipes: 'Recipes', npcs: 'Characters', all: 'All', official: 'Official site', footer: 'Generated from the game data.' },
}

function sidebar(lang: 'es' | 'en', prefix: string): DefaultTheme.SidebarItem[] {
  const m = load(lang)
  const t = T[lang]
  const s = m.sections
  const page = (section: string, id: string) => `${prefix}${s[section]}/${id}`

  // Objetos agrupados por tipo, en el orden del juego (armas, armaduras, ..., materiales).
  const items = Object.values(m.items).sort((a, b) => a.type_order - b.type_order || a.level - b.level || a.name.localeCompare(b.name))
  const types: DefaultTheme.SidebarItem[] = []
  for (const item of items) {
    let group = types.find((g) => g.text === item.type)
    if (!group) {
      group = { text: item.type, collapsed: true, items: [] }
      types.push(group)
    }
    group.items!.push({ text: item.name, link: page('items', item.id) })
  }

  const list = (section: keyof typeof T.es, entries: Named[]): DefaultTheme.SidebarItem => ({
    text: t[section],
    link: `${prefix}${s[section]}/`,
    collapsed: true,
    items: entries.map((e) => ({ text: e.name, link: page(section, e.id) })),
  })

  return [
    { text: t.start, items: [{ text: t.home, link: prefix }, { text: t.controls, link: `${prefix}${s.controls}` }] },
    { text: t.items, link: `${prefix}${s.items}/`, collapsed: false, items: types },
    list('creatures', Object.values(m.creatures).sort((a, b) => a.stats.level - b.stats.level || byName(a, b))),
    list('zones', Object.values(m.zones).sort(byName)),
    {
      text: t.quests,
      link: `${prefix}${s.quests}/`,
      collapsed: true,
      items: Object.values(m.quests)
        .sort((a, b) => a.npc_name.localeCompare(b.npc_name) || a.order - b.order)
        .map((q) => ({ text: q.title, link: page('quests', q.id) })),
    },
    list('recipes', Object.values(m.recipes).sort(byName)),
    list('npcs', Object.values(m.npcs).sort(byName)),
  ]
}

function nav(lang: 'es' | 'en', prefix: string): DefaultTheme.NavItem[] {
  const s = load(lang).sections
  const t = T[lang]
  return [
    { text: t.items, link: `${prefix}${s.items}/`, activeMatch: `^${prefix}${s.items}/` },
    { text: t.creatures, link: `${prefix}${s.creatures}/`, activeMatch: `^${prefix}${s.creatures}/` },
    { text: t.quests, link: `${prefix}${s.quests}/`, activeMatch: `^${prefix}${s.quests}/` },
    { text: t.controls, link: `${prefix}${s.controls}` },
    { text: t.official, link: `${OFFICIAL}/${lang}` },
  ]
}

function footer(lang: 'es' | 'en'): DefaultTheme.Footer {
  return { message: `${T[lang].footer} · <a href="${OFFICIAL}/${lang}">vetusrex.online</a>` }
}

export default defineConfig({
  title: 'Vetus Rex',
  cleanUrls: true,
  appearance: 'dark',
  lastUpdated: false,
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }],
    ['meta', { property: 'og:site_name', content: 'Vetus Rex Wiki' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:image', content: `${SITE}/logo.png` }],
  ],
  sitemap: { hostname: SITE },

  // Cada página dice cuál es su dirección (para que Google no la cuente dos veces).
  transformPageData(pageData) {
    const path = pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const url = `${SITE}/${path}`
    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push(['link', { rel: 'canonical', href: url }], ['meta', { property: 'og:url', content: url }])
  },

  // generado/es/... -> /...   generado/en/... -> /en/...   (las portadas son las de acá)
  rewrites: {
    'generado/es/:rest*': ':rest*',
    'generado/en/:rest*': 'en/:rest*',
  },
  srcExclude: ['LEEME.md', 'generado/README.md', 'generado/es/index.md', 'generado/en/index.md'],

  locales: {
    root: {
      label: 'Español',
      lang: 'es',
      description: 'La wiki de Vetus Rex: objetos, criaturas, misiones y recetas.',
      themeConfig: {
        nav: nav('es', '/'),
        sidebar: sidebar('es', '/'),
        outline: { label: 'En esta página' },
        docFooter: { prev: 'Anterior', next: 'Siguiente' },
        darkModeSwitchLabel: 'Apariencia',
        lightModeSwitchTitle: 'Pasar a modo claro',
        darkModeSwitchTitle: 'Pasar a modo oscuro',
        sidebarMenuLabel: 'Menú',
        returnToTopLabel: 'Volver arriba',
        langMenuLabel: 'Cambiar idioma',
        notFound: { title: 'NO ESTÁ ACÁ', quote: 'Esa página no existe (todavía).', linkText: 'Volver al inicio' },
        footer: footer('es'),
      },
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      description: 'The Vetus Rex wiki: items, creatures, quests and recipes.',
      themeConfig: {
        nav: nav('en', '/en/'),
        sidebar: sidebar('en', '/en/'),
        footer: footer('en'),
      },
    },
  },

  themeConfig: {
    logo: '/favicon.png',
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar' },
              modal: {
                displayDetails: 'Ver detalles',
                resetButtonTitle: 'Borrar búsqueda',
                backButtonTitle: 'Cerrar',
                noResultsText: 'Nada con',
                footer: { selectText: 'elegir', navigateText: 'moverse', closeText: 'cerrar' },
              },
            },
          },
        },
      },
    },
  },
})
