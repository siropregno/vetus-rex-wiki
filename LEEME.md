# Wiki de Vetus Rex (sitio)

La wiki del juego para jugadores, en [wiki.vetusrex.online](https://wiki.vetusrex.online). Hecha con
[Next.js](https://nextjs.org) como sitio estático: español en la raíz, inglés en `/en/`.

- **Estructura de wiki:** menú lateral y fichas como Wikipedia y Fandom; búsqueda al escribir y
  tooltips de objetos y criaturas al pasar el mouse, como Wowhead.
- **Conectada al juego:** cada página sale de los datos que exporta el juego
  (`generado/datos/es.json` y `en.json`). Si cambia el juego, se exporta y la wiki cambia.
- **La cara de la web:** los colores, las fuentes, los paneles tallados y los botones de
  medallón de [vetusrex.online](https://vetusrex.online) (repo `vetus-rex-web`, `src/index.css`).
  La wiki es un sitio aparte, con su propia barra y su propio pie, pero se ve de la misma familia.
- **El tooltip del juego:** el de los objetos es copia del que se ve adentro del juego
  (`scenes/ui/ItemTooltip.tscn`): mismos recuadros, colores, marco de rareza en el ícono y fuente.

## Cómo se usa

```bash
npm install            # la primera vez (también activa el pre-commit, ver "Pruebas")
npm run dev            # http://localhost:3000, se actualiza solo
npm run build          # el sitio estático en out/
npm run preview        # sirve out/ como GitHub Pages en http://localhost:4173
npm test               # pruebas de compuerta (~1 s)
npm run test:e2e       # el sitio compilado en un navegador (después de npm run build)
```

`dev` y `build` corren antes `npm run assets` (`scripts/assets.mjs`): copian los íconos y los datos
del juego a `public/` y achican las capturas de `imagenes/` a WebP.

## Qué hay acá

| Carpeta / archivo | Qué es | ¿Se edita a mano? |
|---|---|---|
| `generado/` | Lo que escribe el exportador del juego: `datos/*.json` (de acá salen las páginas), `iconos/` y las páginas Markdown de la wiki vieja (solo se usan para revisar que sus direcciones sigan andando) | **No**: se rehace en cada exportación |
| `imagenes/` | Las capturas: criaturas, personajes, zonas, armaduras puestas, materiales en el mundo. Ver [imagenes/LEEME.md](imagenes/LEEME.md) | Sí |
| `lib/` | Lo que no dibuja: el contrato con los datos (`model.ts`), direcciones (`routes.ts`), textos en los dos idiomas (`i18n.ts`), búsqueda, formatos, el tooltip del juego (`game-tooltip.ts`) | Sí |
| `components/` | El marco (`Shell.tsx`: barra, menú, pie), las fichas y las páginas de cada sección (`pages/`) | Sí |
| `app/` | Las rutas de Next: una por idioma (`(es)`, `(en)`), el 404, el sitemap y el JSON que usa el navegador (`datos/wiki-*.json`) | Rara vez |
| `styles/wiki.css` | Todo el estilo: los tokens de la web, el tooltip del juego, los cortes para celular | Sí |
| `scripts/` | `assets.mjs` (capturas e íconos), `postbuild.mjs` (revisa `out/`), `serve.mjs` (sirve como GitHub Pages), `e2e.mjs` (navegador) | Rara vez |
| `tests/` | Pruebas de compuerta (vitest) | Sí |
| `public/` | Logo y banner (los de la web), favicon, fuentes, `CNAME`, `robots.txt` | Sí |

## Las direcciones

Las mismas que tenía la wiki con VitePress, para no romper enlaces de afuera:

```
/                          portada            /en/
/objetos/                  lista              /en/items/
/objetos/long_sword_iron   una página         /en/items/long_sword_iron
/controles                 controles          /en/controls
```

Las carpetas de cada sección vienen en los datos (`sections`). `npm run build` falla si una dirección
de la wiki vieja ya no existe, si un enlace interno apunta a una página que no está o si falta el
404 (`scripts/postbuild.mjs`).

## Fuentes

- **Candara**, el texto, igual que la web (copiada de `vetus-rex-web/src/assets`).
- **adorn-serif**, títulos y menús, del kit de Adobe Fonts de la web (`use.typekit.net/mer2bye.css`).
- **Fira Sans**, solo en el tooltip de objetos: es la fuente de la UI del juego. Licencia OFL en
  `public/fonts/FiraSans-OFL.txt`.

## Pruebas

- **`npm test`** (vitest, `tests/`): direcciones y paridad con la wiki vieja, búsqueda, formatos,
  la regla de las capturas, cómo GitHub Pages encuentra cada archivo, el contrato con los datos
  del juego (ninguna referencia colgada, mismos ids en los dos idiomas), los textos, el tooltip
  del juego con los datos reales y el marco (que la barra sea la de la wiki y no la de la web).
  Corre en cada commit: `npm install` configura `.githooks/pre-commit`.
- **`npm run test:e2e`** (`scripts/e2e.mjs`): el sitio compilado en un navegador: búsqueda con
  teclado, tooltips, cambio de idioma, tablas, página al azar, menú del celular, 404 y ningún
  error en la consola. En Windows usa Edge; en Linux, `npx playwright-core install chromium`.

## Cada vez que cambian los datos

Desde el repo del juego, en el commit que tienen los jugadores (no en trabajo sin publicar) y con
el proyecto ya importado en el editor:

```bash
_godot/Godot_v4.8-stable_win64_console.exe --headless --path . -s tools/wiki_export.gd
```

Eso reescribe `generado/`: por defecto `../Vetus-Rex-Wiki/generado` visto desde el repo del juego;
si esta carpeta está en otro lado, se agrega `-- --out=<ruta a esta carpeta>/generado`.
Y en esta carpeta:

```bash
npm test && npm run build     # control: el contrato con los datos y los enlaces
git add -A generado
git commit -m "Datos de la versión 0.x"
git push                      # el workflow publica solo
```

Si el exportador cambia la forma de los datos, `tests/contrato.test.ts` dice qué se rompió y
`lib/model.ts` es el lugar para acompañar el cambio.

## Publicación

`.github/workflows/deploy.yml`, en cada push a `main`: `npm ci`, `npm test`, `npm run build`,
`npm run test:e2e` en Chromium y publica `out/` en GitHub Pages. En los pull requests corre todo
menos la publicación.

Ya configurado: el repo público `siropregno/vetus-rex-wiki`, **Settings > Pages > Source: GitHub
Actions** con el dominio `wiki.vetusrex.online` y HTTPS, y en Cloudflare un **CNAME** `wiki` hacia
`siropregno.github.io` en **Solo DNS** (con la nube naranja GitHub no puede comprobar el dominio ni
renovar el certificado). `public/CNAME` queda por si alguna vez se publica desde una rama.

Más adelante: que el workflow de releases del juego corra el exportador y empuje `generado/` a este
repo solo (necesita un token con permiso de escritura en el repo de la wiki).
