// npm run test:e2e: el sitio ya compilado (out/, npm run build) en un navegador de verdad,
// servido como GitHub Pages (scripts/serve.mjs). Prueba lo que necesita JavaScript: búsqueda,
// tooltips del juego, idioma, tablas, página al azar, menú del celular, y que ninguna página
// tire errores en la consola.
//
// Navegador: en Windows usa Edge (ya instalado); en otro lado el Chromium de playwright-core
// (npx playwright-core install chromium). E2E_CHANNEL=chrome|msedge|... para elegir otro.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import sharp from 'sharp'
import { chromium } from 'playwright-core'
import { start } from './serve.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
if (!existsSync(path.join(ROOT, 'out', 'index.html'))) {
  console.error('e2e: falta out/. Corré primero npm run build.')
  process.exit(1)
}

const server = await start(0)
const BASE = `http://localhost:${server.address().port}`
const channel = process.env.E2E_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : undefined)
// sin placa de video (CI), WebGL por software para el visor 3D
const browser = await chromium.launch(channel ? { channel } : { args: ['--enable-unsafe-swiftshader'] })

// Compilada contra R2 (MODELOS_URL, como en CI): las páginas piden los modelos allá. Las pruebas
// no dependen de la red ni del bucket: esos pedidos los contesta un modelo mínimo de acá, con CORS.
// Que R2 ande de verdad se ve en el sitio publicado.
const remoteModels = !existsSync(path.join(ROOT, 'out', 'modelos', 'm'))
const fake = remoteModels ? await fakeModels() : null

async function fakeModels() {
  const doc = new Document()
  const buffer = doc.createBuffer()
  const pos = doc.createAccessor().setType('VEC3').setBuffer(buffer).setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]))
  const mesh = doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', pos))
  doc.createScene().addChild(doc.createNode('modelo').setMesh(mesh))
  return {
    glb: Buffer.from(await new NodeIO().writeBinary(doc)),
    webp: await sharp({ create: { width: 2, height: 2, channels: 4, background: '#808080' } }).webp().toBuffer(),
  }
}

const consoleErrors = []
const failures = []
let passed = 0

/** Una página nueva que anota los errores de consola con la dirección donde pasaron. */
async function open(viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(10_000)
  page.on('pageerror', (e) => consoleErrors.push(`${page.url()}: ${e.message}`))
  if (fake) {
    await page.route(/\/m\/[0-9a-f]{16}\.(glb|webp)$/, (route) => {
      const glb = route.request().url().endsWith('.glb')
      return route.fulfill({
        body: glb ? fake.glb : fake.webp,
        headers: { 'content-type': glb ? 'model/gltf-binary' : 'image/webp', 'access-control-allow-origin': '*' },
      })
    })
  }
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    // el 404 de /no-existe es a propósito (lo prueba la última revisión)
    if (page.url().endsWith('/no-existe') && m.text().includes('404')) return
    consoleErrors.push(`${page.url()}: ${m.text()}`)
  })
  return page
}

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

async function check(name, fn) {
  const page = await open(name.startsWith('celular') ? { width: 390, height: 844 } : undefined)
  try {
    await fn(page)
    passed++
    console.log(`  ok  ${name}`)
  } catch (e) {
    failures.push(name)
    console.log(`  MAL ${name}\n      ${String(e.message).split('\n')[0]}`)
  } finally {
    await page.close()
  }
}

const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

console.log(`e2e en ${BASE} (${channel ?? 'chromium'})`)

await check('portada: la barra propia de la wiki, sin la de la web', async (page) => {
  await page.goto(BASE + '/')
  assert(await page.locator('.wiki-header .brand').isVisible(), 'no está el logo de la wiki')
  assert((await page.locator('a[href$="/news"], a[href$="/ranking"], a[href$="/forum"]').count()) === 0, 'quedaron enlaces de la barra de la web')
  assert((await page.locator('.wiki-header a[href="https://vetusrex.online/es"]').count()) === 1, 'falta el enlace al sitio oficial')
})

await check('portada: la imagen de borde a borde y la ventana encima, sin tapar los botones', async (page) => {
  for (const width of [1920, 1280, 1000, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(BASE + '/')
    const [banner, panel, buttons, bar] = await Promise.all(['.home-banner', '.separator', '.home-banner-ctas', '.wiki-header'].map((s) => page.locator(s).boundingBox()))
    const screen = await page.evaluate(() => document.documentElement.clientWidth)
    assert(banner.x <= 0 && banner.x + banner.width >= screen, `${width}: la imagen no llega a los bordes`)
    assert(Math.abs(banner.y - bar.y - bar.height) <= 1, `${width}: entre la barra y la imagen quedan ${banner.y - bar.y - bar.height}px`)
    assert(banner.y + banner.height - panel.y >= 40, `${width}: la ventana no se mete sobre la imagen`)
    assert(panel.y - buttons.y - buttons.height >= 16, `${width}: la ventana tapa los botones`)
  }
})

// El texto contra el punto más claro de la imagen que tiene detrás: 4,5:1 (WCAG AA). Como en la web.
await check('portada: el texto se lee sobre la imagen', async (page) => {
  const light = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  for (const width of [1920, 1280, 1200, 1000, 800, 700, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(BASE + '/')
    const text = page.locator('.home-banner-text')
    const ink = await text.evaluate((el) => getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number))
    const clip = await text.boundingBox()
    await page.addStyleTag({ content: '.home-banner-content { visibility: hidden }' })
    const px = await sharp(await page.screenshot({ clip })).removeAlpha().raw().toBuffer()
    let back = 0
    for (let i = 0; i < px.length; i += 3) back = Math.max(back, light([px[i], px[i + 1], px[i + 2]]))
    const contrast = (light(ink) + 0.05) / (back + 0.05)
    assert(contrast >= 4.5, `${width}: ${contrast.toFixed(1)}:1`)
  }
})

// Lo que el navegador termina dibujando (tests/estilo.test.tsx mira el HTML y el CSS por separado).
await check('estilo: títulos de un color, las piezas del juego, botones de un tamaño e íconos nítidos', async (page) => {
  const style = (sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop)
  for (const [url, title, panel] of [
    ['/', '.home-banner-title', '.home-box'],
    ['/objetos/', '.content-header-title', '.wikitable'],
    ['/zonas/', '.content-header-title', '.card-link'],
    ['/objetos/redemption_sword', '.title', '.infobox'],
    ['/criaturas/spider_matriarch', '.title', '.infobox'],
  ]) {
    await page.goto(BASE + url)
    assert((await style(title, 'background-image')) === 'none', `${url}: el título tiene degradado`)
    assert((await style(title, '-webkit-text-fill-color')) === (await style(title, 'color')), `${url}: el título no va en su color`)
    assert((await style(title, 'font-family')).includes('Alegreya SC'), `${url}: el título no va en la letra del juego`)
    assert((await style(panel, 'border-image-source')).startsWith('url('), `${url}: ${panel} perdió el marco del juego`)
    assert((await page.locator('.sidebar svg').count()) === 0, `${url}: volvieron los íconos del menú`)
    const heights = await page.locator('.button-a:visible, .button-b:visible').evaluateAll((all) => [...new Set(all.map((b) => b.offsetHeight))])
    assert(heights.length === 1 && heights[0] === 36, `${url}: los botones miden ${heights}`)
    const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/['"]/g, '')) })
    assert(fonts.includes('Alegreya SC') && fonts.includes('Fira Sans'), `${url}: no cargaron las fuentes (${fonts})`)
    assert((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${url}: la página se sale de la pantalla`)
  }
  // épico: el título va en el color exacto de la rareza (ItemUIUtils.gd)
  await page.goto(BASE + '/objetos/redemption_sword')
  assert((await style('.title', 'color')) === 'rgb(155, 91, 216)', 'el título de un épico no es violeta')
  // el ícono de 56 px, al doble: estirado a todo el ancho se ve borroso
  const box = await page.locator('.infobox-icon img').boundingBox()
  assert(Math.round(box.width) === 112, `el ícono de la ficha mide ${box.width}`)
})

await check('búsqueda: "/" para escribir, flechas y Enter', async (page) => {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.keyboard.press('/')
  assert(await page.locator('.search input').evaluate((el) => el === document.activeElement), '"/" no lleva a la búsqueda')
  // "matriarca" a secas es la misión "Matriarca" (coincidencia exacta): primero va ella
  await page.keyboard.type('matriarca')
  const options = page.locator('.search-results [role="option"] .search-name')
  await options.first().waitFor()
  const names = await options.allInnerTexts()
  assert(names[0] === 'Matriarca' && names.includes('Araña matriarca'), `resultados: ${names.join(', ')}`)
  // flecha abajo hasta la criatura y Enter
  for (let i = 0; i < names.indexOf('Araña matriarca'); i++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/criaturas/spider_matriarch')
})

await check('búsqueda: sin resultados lo dice', async (page) => {
  await page.goto(BASE + '/')
  await page.locator('.search input').fill('zzzzqqq')
  await page.locator('.search-empty').filter({ hasText: 'zzzzqqq' }).waitFor()
})

await check('tooltip de un objeto: el del juego', async (page) => {
  await page.goto(BASE + '/objetos/')
  await page.locator('[data-tip="items/redemption_sword"]').first().hover()
  const tip = page.locator('.tooltip')
  await tip.waitFor()
  assert((await tip.locator('.gtip-panel').count()) === 2, 'no son los dos recuadros del juego')
  assert((await tip.locator('.gtip-name').innerText()) === 'Espada de Redención', 'el nombre no es el del objeto')
  assert(await tip.locator('.gtip-name.g-epic').isVisible(), 'el nombre no va en el color de la rareza')
  assert(await tip.locator('.gtip-icon.gf-epic').isVisible(), 'el ícono no lleva el marco de su rareza')
  assert((await tip.locator('.gtip-attr').innerText()).includes('Vitalidad +5'), 'falta el atributo en celeste')
  const body = await tip.innerText()
  assert(body.includes('Pasiva:') && body.indexOf('Pasiva:') < body.indexOf('Vitalidad +5'), 'la pasiva no va antes de los atributos')
  assert(body.includes('La recompensa de Lobbe') && body.indexOf('La recompensa de Lobbe') < body.indexOf('Pasiva:'), 'la descripción no va antes de la pasiva')
  const [base, desc, special] = await Promise.all(['.gtip-base', '.gtip-desc', '.gtip-special'].map((c) => tip.locator(c).boundingBox()))
  const above = desc.y - (base.y + base.height)
  const below = special.y - (desc.y + desc.height)
  assert(above > 0 && Math.abs(above - below) < 1, `la descripción no tiene el mismo aire arriba (${above}) que abajo (${below})`)
  assert((await tip.locator('.gtip-rarity').innerText()) === 'Épico', 'falta la rareza al pie')
  const font = await tip.locator('.gtip').evaluate((el) => getComputedStyle(el).fontFamily)
  assert(font.includes('Fira Sans'), `la fuente es ${font}`)
  await page.mouse.move(1, 1)
  await tip.waitFor({ state: 'detached' })
})

await check('los datos de los tooltips se piden con la versión de su contenido', async (page) => {
  for (const [lang, url] of [['es', '/objetos/'], ['en', '/en/items/']]) {
    const asked = page.waitForRequest((r) => r.url().includes(`/datos/wiki-${lang}.json`))
    await page.goto(BASE + url)
    await page.locator('[data-tip="items/redemption_sword"]').first().hover()
    const sha = createHash('sha256').update(readFileSync(path.join(ROOT, 'out', 'datos', `wiki-${lang}.json`))).digest('hex')
    assert(new URL((await asked).url()).search === `?v=${sha.slice(0, 12)}`, `${(await asked).url()} no lleva la versión del archivo`)
  }
})

await check('tooltip de un consumible: uso y "Clic derecho para usar."', async (page) => {
  await page.goto(BASE + '/objetos/')
  await page.locator('[data-tip="items/regeneration_potion"]').first().hover()
  const tip = page.locator('.tooltip')
  await tip.waitFor()
  const text = await tip.innerText()
  assert(text.includes('Uso: ') && text.includes('Clic derecho para usar.'), text)
})

await check('tooltip de una criatura', async (page) => {
  await page.goto(BASE + '/criaturas/')
  await page.locator('[data-tip="creatures/forest_spider"]').first().hover()
  await page.locator('.tooltip dl.tooltip-rows').waitFor()
})

await check('idioma: la misma página en inglés', async (page) => {
  await page.goto(BASE + '/criaturas/spider_matriarch')
  await page.locator('.lang-toggle').click()
  await page.locator('a.lang-option[hreflang="en"]').click()
  await page.waitForURL('**/en/creatures/spider_matriarch')
  assert((await page.locator('html').getAttribute('lang')) === 'en', 'html lang no es en')
  assert((await page.locator('h1').innerText()).toLowerCase().includes('spider matriarch'), 'el título no está en inglés')
})

await check('tabla: pestañas, filtro y orden', async (page) => {
  await page.goto(BASE + '/objetos/')
  const rows = page.locator('.sort-table tbody tr')
  const total = await rows.count()
  await page.locator('.tabs [role="tab"]').filter({ hasText: 'Material' }).click()
  const types = await page.locator('.sort-table tbody tr td:nth-child(2)').allInnerTexts()
  assert(types.length > 0 && types.length < total && types.every((t) => t === 'Material'), `la pestaña Material muestra: ${[...new Set(types)].join(', ')}`)
  await page.locator('.tabs [role="tab"]').first().click()
  await page.locator('.table-filter').fill('hierro')
  const names = await page.locator('.sort-table tbody tr td:nth-child(1)').allInnerTexts()
  assert(names.length > 0 && names.every((n) => fold(n).includes('hierro')), `el filtro deja: ${names.join(', ')}`)
  await page.locator('.table-filter').fill('')
  await page.locator('th button.th-sort').filter({ hasText: 'Nivel' }).click()
  // un objeto con variantes dice "1–4": se ordena por el menor
  const level = (l) => (l === '—' ? 1 : Number(l.split('–')[0]))
  const levels = (await page.locator('.sort-table tbody tr td:nth-child(4)').allInnerTexts()).map(level)
  assert(levels.every((l, i) => i === 0 || l >= levels[i - 1]), 'no quedó ordenado por nivel')
  await page.locator('th button.th-sort').filter({ hasText: 'Nivel' }).click()
  const desc = (await page.locator('.sort-table tbody tr td:nth-child(4)').allInnerTexts()).map(level)
  assert(desc.every((l, i) => i === 0 || l <= desc[i - 1]), 'el segundo clic no invierte el orden')
})

for (const at of ['', 'celular: ']) {
  await check(`${at}variantes: un solo "Arco de caza", con un desplegable para elegir la madera`, async (page) => {
    await page.goto(BASE + '/objetos/')
    assert((await page.locator('.item-cell > a').filter({ hasText: /^Arco de caza/ }).count()) === 1, 'sigue repetido en la lista')
    await page.locator('.item-cell > a').filter({ hasText: /^Arco de caza/ }).click()
    await page.waitForURL('**/objetos/hunting_bow_walnut')
    assert((await page.locator('h1').innerText()).toLowerCase() === 'arco de caza', 'el título no es el del artículo')
    const menu = page.locator('.variants-menu')
    assert(!(await menu.isVisible()), 'el desplegable arranca abierto')
    await page.locator('.variants-toggle').click()
    assert((await menu.innerText()).split(/\s+/).filter(Boolean).join() === 'Nogal,Roble,Quebracho', 'el desplegable dice más que el material')
    const box = await menu.boundingBox()
    assert(box.x >= 0 && box.x + box.width <= page.viewportSize().width, 'el desplegable se sale de la pantalla')
    await page.keyboard.press('Escape')
    assert(!(await menu.isVisible()), 'Escape no lo cierra')
    await page.locator('.variants-toggle').click()
    await page.locator('h1').click()
    assert(!(await menu.isVisible()), 'un clic afuera no lo cierra')
    await page.locator('.variants-toggle').click()
    await menu.getByRole('link', { name: 'Roble' }).click()
    await page.waitForURL('**/objetos/hunting_bow_oak')
    assert((await page.locator('.variants-toggle').innerText()).includes('Roble'), 'no quedó elegido Roble')
    assert((await page.locator('.infobox').innerText()).includes('14 - 18'), 'la ficha no es la del roble')
  })
}

await check('búsqueda: un objeto con variantes sale una vez', async (page) => {
  await page.goto(BASE + '/')
  const names = async (q) => {
    await page.locator('.search input').fill(q)
    await page.locator('.search-results [role="option"]').first().waitFor()
    return page.locator('.search-results .search-name').allInnerTexts()
  }
  assert((await names('arco de caza')).join() === 'Arco de caza', 'la búsqueda repite el objeto')
  assert((await names('arco de caza roble')).join() === 'Arco de caza (roble)', 'no encuentra la variante')
})

await check('página al azar: lleva a otra página que existe', async (page) => {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.locator('.wiki-header .medal-button').click()
  await page.waitForURL((u) => u.pathname !== '/' && !u.hash)
  await page.waitForLoadState('load')
  assert((await page.locator('.notfound').count()) === 0, `llevó a una página que no existe: ${page.url()}`)
  assert(await page.locator('main#content h1').first().isVisible(), 'la página no tiene título')
})

await check('celular: el menú lateral abre y cierra', async (page) => {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  assert(!(await page.locator('.wiki-header .medal-button').isVisible()), 'el dado no entra en la barra del celular')
  await page.locator('.mobile-toggle').click()
  assert((await page.locator('html').getAttribute('data-nav')) === 'open', 'no abrió')
  // espera a que termine de deslizarse
  await page.waitForFunction(() => document.querySelector('.sidebar').getBoundingClientRect().x >= 0, null, { timeout: 2000 }).catch(() => {
    throw new Error('el menú no está en pantalla')
  })
  await page.locator('.nav-scrim').click({ position: { x: 370, y: 400 } })
  assert((await page.locator('html').getAttribute('data-nav')) !== 'open', 'el fondo no lo cierra')
})

await check('direcciones: las de la wiki vieja andan y lo que no existe da 404', async (page) => {
  for (const url of ['/objetos/long_sword_iron', '/objetos/', '/en/items/', '/controles', '/en/controls']) {
    const r = await page.goto(BASE + url)
    assert(r.status() === 200, `${url} respondió ${r.status()}`)
  }
  const r = await page.goto(BASE + '/no-existe')
  assert(r.status() === 404, `/no-existe respondió ${r.status()}`)
  assert(await page.locator('.notfound').isVisible(), 'no es la página 404')
})

await check('ver en 3D: el botón está en la ficha, abre el visor y vuelve a la imagen', async (page) => {
  for (const url of ['/objetos/redemption_sword', '/objetos/plate_helmet_iron', '/en/items/log_oak']) {
    await page.goto(BASE + url)
    await page.locator('.visor3d-open').click()
    await page.locator('.visor3d-canvas').waitFor()
    await page.locator('.visor3d-status').waitFor({ state: 'detached', timeout: 30_000 })
    await page.locator('.visor3d-back').click()
    assert(await page.locator('.visor3d-open').isVisible(), `${url}: no volvió a la imagen`)
  }
})

// Con los archivos en la compilación (modelos/m/, ver LEEME.md): los modelos de verdad, con sus animaciones.
if (existsSync(path.join(ROOT, 'out', 'modelos', 'm'))) {
  await check('ver en 3D: el modelo recién con el clic, solo y equipado, sin publicar el manifiesto', async (page) => {
    const glb = []
    page.on('request', (r) => r.url().endsWith('.glb') && glb.push(r.url()))
    await page.goto(BASE + '/objetos/redemption_sword')
    await page.waitForLoadState('networkidle')
    assert(glb.length === 0, 'bajó un modelo antes del clic')
    await page.getByRole('button', { name: 'Ver en 3D' }).click()
    await page.locator('.visor3d-canvas').waitFor()
    await page.locator('.visor3d-status').waitFor({ state: 'detached' })
    assert(glb.length === 1, `bajó ${glb.length} modelos para el arma sola`)
    await page.getByRole('button', { name: 'Equipado' }).click()
    await page.getByRole('button', { name: 'Ataque' }).waitFor()
    await page.getByRole('button', { name: 'Ver la imagen' }).click()
    assert(await page.getByRole('button', { name: 'Ver en 3D' }).isVisible(), 'no volvió a la imagen')
    // el manifiesto (qué archivo es qué objeto) no se publica
    const mf = await page.request.get(BASE + '/modelos/manifest.json')
    assert(mf.status() === 404, `/modelos/manifest.json respondió ${mf.status()}`)
  })

  await check('ver en 3D: lo que se recolecta, solo y sin "Equipado"', async (page) => {
    await page.goto(BASE + '/objetos/craft_flower')
    await page.getByRole('button', { name: 'Ver en 3D' }).click()
    await page.locator('.visor3d-status').waitFor({ state: 'detached' })
    assert((await page.getByRole('button', { name: 'Equipado' }).count()) === 0, 'una flor no se equipa')
  })
}

// Una ficha sin imagen muestra el modelo de entrada (con modelos locales o de R2: en CI, de R2).
await check('ver en 3D: sin imagen, el modelo es la imagen (sin clic)', async (page) => {
  const glb = []
  page.on('request', (r) => r.url().endsWith('.glb') && glb.push(r.url()))
  await page.goto(BASE + '/criaturas/forest_spider')
  assert((await page.locator('.visor3d').count()) === 1, 'la criatura perdió su modelo')
  await page.locator('.visor3d-status').waitFor({ state: 'detached', timeout: 30_000 })
  assert(glb.length === 1, `bajó ${glb.length} modelos para la araña`)
  assert(remoteModels !== glb[0].startsWith(BASE), `lo pidió de ${glb[0]}`)
  if (remoteModels) {
    // Solo informa (no falla): qué le contesta el bucket de verdad a la wiki publicada, pedido con
    // este navegador desde esta red.
    const ua = await page.evaluate(() => navigator.userAgent)
    const r = await page.request
      .get(glb[0], { headers: { origin: 'https://wiki.vetusrex.online', 'user-agent': ua }, failOnStatusCode: false })
      .catch((e) => e)
    const h = r.headers?.() ?? {}
    console.log(`  info R2 desde acá: ${r.status?.() ?? r.message}, CORS ${h['access-control-allow-origin'] ?? 'no'}${h['cf-mitigated'] ? `, cf-mitigated ${h['cf-mitigated']}` : ''}`)
  }
  assert((await page.getByRole('button', { name: 'Ver en 3D' }).count()) === 0, 'no hace falta el botón')
  assert((await page.getByRole('button', { name: 'Ver la imagen' }).count()) === 0, 'no hay imagen a la cual volver')
  assert(await page.getByRole('button', { name: 'Muerte' }).isVisible(), 'con sus animaciones')
})

await browser.close()
server.close()

if (consoleErrors.length) {
  failures.push('errores de consola')
  console.log(`  MAL errores de consola:\n${consoleErrors.map((e) => `      ${e}`).join('\n')}`)
} else {
  passed++
  console.log('  ok  sin errores de consola en ninguna página')
}

console.log(`e2e: ${passed} bien, ${failures.length} mal`)
process.exit(failures.length ? 1 : 0)
