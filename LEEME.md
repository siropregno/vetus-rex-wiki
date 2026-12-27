# Wiki de Vetus Rex (sitio)

La wiki del juego para jugadores, en [wiki.vetusrex.online](https://wiki.vetusrex.online). Hecha con
[Next.js](https://nextjs.org) como sitio estático: español en la raíz, inglés en `/en/`.

- **Estructura de wiki:** menú lateral y fichas como Wikipedia y Fandom; búsqueda al escribir y
  tooltips de objetos y criaturas al pasar el mouse, como Wowhead.
- **Conectada al juego:** cada página sale de los datos que exporta el juego
  (`generado/datos/es.json` y `en.json`). Si cambia el juego, se exporta y la wiki cambia.
- **La cara del juego:** la misma interfaz que el juego y que [vetusrex.online](https://vetusrex.online)
  (repo `vetus-rex-web`): ventanas de cuero, botones y letras. La wiki es un sitio aparte, con su
  propia barra y su propio pie. Ver "Estilo".
- **El tooltip del juego:** el de los objetos es copia del que se ve adentro del juego
  (`scenes/ui/ItemTooltip.tscn`): mismos recuadros, colores, marco de rareza en el ícono y fuente.
- **Ver en 3D:** las fichas de armas, armaduras, criaturas y personajes tienen el modelo del juego
  para girarlo, con sus animaciones (ver "Modelos 3D").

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
| `modelos/` | Los modelos 3D empaquetados (`scripts/modelos.mjs`): el manifiesto va a git y los archivos (`m/`), a Cloudflare R2. Ver "Modelos 3D" | **No**: se rehace con cada exportación |
| `generado/` | Lo que escribe el exportador del juego: `datos/*.json` (de acá salen las páginas), `iconos/` y las páginas Markdown de la wiki vieja (solo se usan para revisar que sus direcciones sigan andando) | **No**: se rehace en cada exportación |
| `imagenes/` | Las capturas: criaturas, personajes, zonas, armaduras puestas, materiales en el mundo. Ver [imagenes/LEEME.md](imagenes/LEEME.md) | Sí |
| `lib/` | Lo que no dibuja: el contrato con los datos (`model.ts`), direcciones (`routes.ts`), textos en los dos idiomas (`i18n.ts`), búsqueda, formatos, el tooltip del juego (`game-tooltip.ts`) | Sí |
| `components/` | El marco (`Shell.tsx`: barra, menú, pie), las fichas y las páginas de cada sección (`pages/`) | Sí |
| `app/` | Las rutas de Next: una por idioma (`(es)`, `(en)`), el 404, el sitemap y el JSON que usa el navegador (`datos/wiki-*.json`) | Rara vez |
| `styles/wiki.css` | Todo el estilo: cómo se arman las piezas del juego, su tooltip, los cortes para celular | Sí |
| `styles/game-ui.css`, `public/game-ui/` | La interfaz del juego (colores, marcos, texturas y fuentes). Los escribe la web: ver "Estilo" | No |
| `scripts/` | `assets.mjs` (capturas e íconos), `postbuild.mjs` (revisa `out/`), `serve.mjs` (sirve como GitHub Pages), `e2e.mjs` (navegador), `datos-al-dia.mjs` (si la wiki quedó atrás del juego) | Rara vez |
| `datos-juego.json` | De qué build del juego salió `generado/` | **No**: lo escribe `npm run eval:datos -- --anotar` |
| `tests/` | Pruebas de compuerta (vitest) | Sí |
| `public/` | Logo y banner (los de la web), favicon, `CNAME`, `robots.txt` | Sí |

## Estilo

La wiki se ve como el juego: ventanas de cuero con marco de oro, botones de piedra ceniza y de brasa,
títulos en Alegreya SC. Los colores, marcos, texturas y fuentes son los tokens `--g-*` de
`styles/game-ui.css`, que sale de `assets/ui/Theme.tres` del juego. **No se edita a mano**: si cambia la
interfaz del juego, correr `npm run game-ui` en `vetus-rex-web`, que lo escribe acá y en la web.

- Ventana de cuero: el menú, la ficha, las tablas, las recetas y las cajas de la portada.
- En la portada la imagen va de borde a borde y sin marco, y la ventana de las secciones se le mete encima
  (`--home-overlap`), igual que en la web.
- El texto del artículo va directo sobre la página, sin fondo ni borde, como las noticias de la web.
- Tarjetas y capturas: el borde fino de la galería de la web, con la imagen hasta el borde.
- El fondo de la página es casi negro (`--page`), bastante más oscuro que las ventanas.
- Los botones miden todos lo mismo: 36 px, como en el juego.
- Los colores de rareza son exactamente los del juego.

Lo que no va:

- **Títulos en degradado ni enormes.** Un solo color (el dorado del juego), o el de la rareza en los objetos.
- **Íconos de sección.** El menú y las secciones de la portada son texto; un ícono dibujado solo va
  adentro de un botón. Los dibujos de la wiki son los objetos del juego.
- **Etiquetas con gema** debajo del título: tipo, rareza, nivel y rango ya están en la primera
  oración y en la ficha.
- **Cuadros de "sin imagen todavía".** Sin captura ni modelo 3D, la ficha va sin imagen.
- **Miniaturas en las tarjetas** de zonas y de recetas: van el nombre y las cantidades.
- **Criatura destacada en la portada.** Van dos cajas: los objetos más raros y para empezar.

`tests/estilo.test.tsx` lo revisa en todas las páginas, en los dos idiomas.

## Un artículo por objeto

El juego tiene un objeto por material: "Arco de caza (nogal)", "(roble)" y "(quebracho)". En la wiki
son un solo artículo, "Arco de caza", con un desplegable debajo del título para elegir la variante:
solo el nombre del material, porque el nivel y los stats están en la ficha. En la lista, en la búsqueda, en la página al azar y en las
cantidades del menú cuentan una vez.

- Cada variante conserva su dirección (`/objetos/hunting_bow_oak`): los enlaces de afuera siguen
  andando, y buscar "arco roble" lleva a la de roble.
- Se agrupan solos (`lib/articulos.ts`): mismo tipo y mismo nombre antes del paréntesis, en los dos
  idiomas. Un material nuevo exportado del juego aparece en el desplegable sin tocar nada.
- Lingotes, troncos, tablas y trozos quedan separados: el juego no los nombra con paréntesis y son
  materiales distintos.
- El desplegable (`components/Variantes.tsx`) es un `<details>` con enlaces: anda sin JavaScript.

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

Las dos del juego, en `public/game-ui/` (recortadas a los caracteres que usan los sitios) y con su
licencia OFL al lado: **Fira Sans** para el texto y **Alegreya SC** para títulos y pestañas.

## Pruebas

- **`npm test`** (vitest, `tests/`): direcciones y paridad con la wiki vieja, búsqueda, formatos,
  la regla de las capturas, cómo GitHub Pages encuentra cada archivo, el contrato con los datos
  del juego (ninguna referencia colgada, mismos ids en los dos idiomas), los textos, el tooltip
  del juego con los datos reales, el marco (que la barra sea la de la wiki y no la de la web) y el
  estilo (ver "Estilo") y las variantes (ver "Un artículo por objeto").
  Corre en cada commit: `npm install` configura `.githooks/pre-commit`.
- **`npm run test:e2e`** (`scripts/e2e.mjs`): el sitio compilado en un navegador: búsqueda con
  teclado, tooltips, cambio de idioma, tablas, variantes, página al azar, menú del celular, el estilo ya
  dibujado, 404 y ningún error en la consola. En Windows usa Edge; en Linux, `npx playwright-core install chromium`.

## El caché del navegador

GitHub Pages le dice al navegador que guarde todo 10 minutos. Los datos de la búsqueda y los tooltips
(`/datos/wiki-*.json`) se piden con la versión de su contenido (`?v=...`, `clientDataVersion` en
`lib/client-data.ts`): después de publicar, con recargar la página ya se ven los nuevos.

## Cada vez que cambian los datos

Lo hace solo `.github/workflows/datos.yml`: mira qué build tienen los jugadores (el manifiesto del
launcher) y, si la wiki es de otra, exporta ese commit, lo sube a `main` y publica. Lo dispara la
build del juego al publicar un PR con la etiqueta `release`; además corre todos los días, por si ese
aviso falla.
Si faltan páginas que estaban, no publica: para sacar algo a propósito se corre a mano con "Aceptar que
falten páginas". Necesita estos secretos del repo:

- `GAME_REPO_TOKEN`: lectura de `siropregno/Vetus-Rex`, como el de `vetus-rex-web`. Sin él, falla
  cuando la wiki queda atrasada.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y `R2_BUCKET`: las de `.env.r2`. Sin
  ellas los datos se actualizan igual y los modelos 3D quedan como estaban.

`npm run eval:datos` dice si la wiki está al día (`datos-juego.json` guarda de qué build salió).

### A mano

Desde el repo del juego, en el commit que tienen los jugadores (no en trabajo sin publicar) y con
el proyecto ya importado en el editor:

```bash
_godot/Godot_v4.8-stable_win64_console.exe --headless --path . -s tools/wiki_export.gd
```

Eso reescribe `generado/`: por defecto `../Vetus-Rex-Wiki/generado` visto desde el repo del juego;
si esta carpeta está en otro lado, se agrega `-- --out=<ruta a esta carpeta>/generado`.
Y en esta carpeta:

```bash
npm run eval:datos -- --anotar <commit del juego>   # falla si no es el que tienen los jugadores
npm test && npm run build     # control: el contrato con los datos y los enlaces
git add -A generado datos-juego.json
git commit -m "Datos de la versión 0.x"
git push                      # el workflow publica solo
```

Si el exportador cambia la forma de los datos, `tests/contrato.test.ts` dice qué se rompió y
`lib/model.ts` es el lugar para acompañar el cambio. Los modelos 3D tienen sus propios pasos,
antes del commit: ver "Modelos 3D".

## Modelos 3D

El botón **Ver en 3D** de una ficha cambia la imagen por el modelo del juego, que se puede girar
y acercar. Las armas y los cascos se ven solos o puestos en un personaje (con reposo, guardia y
ataque según el arma). Las pecheras, guantes y perneras son ropa pintada sobre el cuerpo y se ven
puestas. Lo que se recolecta (la margarita, la calabaza, los troncos) se ve solo, como en el
mundo. Las criaturas tienen sus animaciones y los personajes, su ropa del juego. Nada de 3D se
baja hasta el clic: ni three.js (`lib/visor3d.ts`) ni el modelo. Salvo en las fichas sin imagen
(hoy, criaturas y personajes: todavía no hay capturas en `imagenes/`): ahí el modelo ocupa el
lugar de la imagen desde que se abre la página. Cuando una ficha tenga captura, vuelve a la imagen
con el botón.

### Cómo se actualizan

Salen del juego, como los datos, y se actualizan junto con ellos. Primero, desde el repo del
juego (con el proyecto importado), el exportador saca un `.glb` por cada cosa que la wiki publica.
Usa el mismo filtro que los datos, `publico.cfg`, así que lo oculto no se exporta:

```bash
_godot/Godot_v4.8-stable_win64_console.exe --headless --path . -s tools/wiki_models.gd -- --out=<carpeta temporal>
```

Después, en esta carpeta y en este orden:

```bash
npm run modelos -- <carpeta temporal>   # deja modelos/manifest.json y modelos/m/*
npm run modelos:subir                   # sube a R2 los archivos nuevos (con las claves de .env.r2)
npm test && npm run build
git add -A generado modelos             # entra solo el manifiesto: modelos/m/ está en .gitignore
git commit -m "Datos de la versión 0.x"
git push                                # el workflow publica solo
```

Primero se sube y después se publica el manifiesto: al revés, por un rato las páginas pedirían
archivos que todavía no están. Lo que ya no usa ninguna página queda en el bucket hasta que se
corre `npm run modelos:subir -- --borrar`. Eso se hace con la wiki nueva ya publicada, porque
antes la que está en línea todavía lo pide. `-- --probar` dice qué haría sin tocar nada.

`scripts/modelos.mjs` deja en cada modelo solo las animaciones que usa la wiki y le borra los
nombres internos y los metadatos. Además le pone adentro el aviso de derechos, lo comprime
(meshopt, unos 1,8 MB todo) y lo nombra por el hash de su contenido: un archivo que ya está en el
bucket es el mismo y no se vuelve a subir. El manifiesto (qué archivo es qué objeto) se usa solo
al compilar y no se publica: cada página ya trae las direcciones de sus modelos.

### Dónde están: Cloudflare R2

Los archivos no van a este repo, que es público: con un `git clone` cualquiera se llevaría todos
juntos, y en el historial quedarían para siempre aunque después se borren. Van a un bucket de
Cloudflare R2 con dominio propio, `modelos.vetusrex.online`, donde se puede borrar o reemplazar un
modelo y limitar desde qué sitios se piden. A esta escala entra en el plan gratis (10 GB y
descargas sin costo).

- **De dónde los bajan las páginas:** `MODELOS_URL` al compilar. En el deploy es una variable del
  repo (paso 5 de abajo). Sin ella ni `modelos/m/`, del bucket público (`PUBLIC_MODELS` en
  `lib/modelos.ts`): "Ver en 3D" está siempre, también en un clon recién bajado.
- **En local:** con `modelos/m/` y sin `MODELOS_URL`, `npm run dev` y `npm run build` los sirven
  desde el mismo sitio (`public/modelos/m/`). Con `MODELOS_URL=https://modelos.vetusrex.online/`,
  desde R2.
- **Las claves para subir:** en `.env.r2` en esta carpeta (está en `.gitignore`), solo en la PC
  de quien actualiza la wiki:

  ```
  R2_ACCOUNT_ID=<el Account ID de Cloudflare>
  R2_ACCESS_KEY_ID=<Access Key ID del token>
  R2_SECRET_ACCESS_KEY=<Secret Access Key del token>
  R2_BUCKET=vetus-rex-modelos
  ```

### Configurar R2 (una sola vez)

Ya está hecho (2026-12-17); queda por si hay que rehacerlo. En el panel de Cloudflare, en la cuenta
donde está `vetusrex.online`:

1. **R2 object storage > Create bucket:** `vetus-rex-modelos`.
2. **El bucket > Settings > Custom Domains > Add:** `modelos.vetusrex.online` > Continue >
   Connect Domain, y esperar a que diga *Active*. El acceso por `r2.dev` queda apagado: con el
   dominio propio no hace falta.
3. **El bucket > Settings > CORS Policy > Add CORS policy > JSON** (la wiki pide los modelos
   desde otro subdominio; los `localhost` son para probar con `npm run dev` y `npm run preview`):

   ```json
   [
     {
       "AllowedOrigins": ["https://wiki.vetusrex.online", "http://localhost:3000", "http://localhost:4173"],
       "AllowedMethods": ["GET"],
       "MaxAgeSeconds": 86400
     }
   ]
   ```

4. **R2 object storage > Overview > API Tokens > Manage > Create Account API token:** permiso
   **Object Read & Write**, solo para el bucket `vetus-rex-modelos`. Da el *Access Key ID* y el
   *Secret Access Key* (este se ve una sola vez): van al `.env.r2` de quien sube, con el Account ID.
5. **GitHub, este repo > Settings > Secrets and variables > Actions > Variables > New repository
   variable:** `MODELOS_URL` = `https://modelos.vetusrex.online/`.

6. **Opcional, en la zona `vetusrex.online` > Caching > Cache Rules > Create rule:** si el
   hostname es `modelos.vetusrex.online`, *Eligible for cache*. Sin esto Cloudflare guarda las
   texturas (`.webp`) pero no los `.glb`, que se le piden a R2 cada vez (igual entra en el plan
   gratis: 10 millones de lecturas por mes).

Después, la primera subida: `npm run modelos:subir` y el push del manifiesto.

## Publicación

`.github/workflows/deploy.yml`, en cada push a `main`: `npm ci`, `npm test`, `npm run build`,
`npm run test:e2e` en Chromium y publica `out/` en GitHub Pages. En los pull requests corre todo
menos la publicación.

Ya configurado: el repo público `siropregno/vetus-rex-wiki`, **Settings > Pages > Source: GitHub
Actions** con el dominio `wiki.vetusrex.online` y HTTPS, y en Cloudflare un **CNAME** `wiki` hacia
`siropregno.github.io` en **Solo DNS** (con la nube naranja GitHub no puede comprobar el dominio ni
renovar el certificado). `public/CNAME` queda por si alguna vez se publica desde una rama.
