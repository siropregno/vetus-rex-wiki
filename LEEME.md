# Wiki de Vetus Rex (sitio)

El sitio de la wiki para jugadores, hecho con [VitePress](https://vitepress.dev). Español en la raíz,
inglés en `/en/`, búsqueda incluida, con los colores y las fuentes del juego.

## Qué hay acá

| Carpeta / archivo | Qué es | ¿Se edita a mano? |
|---|---|---|
| `generado/` | Lo que escribe el exportador del juego (`tools/wiki_export.gd`): páginas en Markdown, `datos/*.json` e `iconos/` | **No**: se borra y se rehace en cada exportación |
| `index.md`, `en/index.md` | Portadas | Sí |
| `.vitepress/config.mts` | Idiomas, menú lateral (se arma desde `generado/datos/<idioma>.json`), búsqueda | Sí |
| `.vitepress/theme/style.css` | Colores (`UiPalette` del juego) y fuentes (Fira Sans, Alegreya SC) | Sí |
| `public/` | Logo, ícono y fuentes (con sus licencias OFL) | Sí |

Las guías escritas a mano (primeros pasos, lore) van en carpetas propias fuera de `generado/`
(por ejemplo `guias/` y `en/guides/`) y se suman al menú en `config.mts`. Pueden enlazar a las
páginas generadas con rutas como `/objetos/spider_silk` o `../objetos/spider_silk.md`.

## Cómo se usa

```bash
npm install            # la primera vez
npm run dev            # http://localhost:5173, se actualiza solo
npm run build          # el sitio estático en .vitepress/dist
npm run preview        # mirar lo compilado
```

Para actualizar los datos, desde el repo del juego (con el proyecto ya importado en el editor):

```bash
"$GODOT" --headless --path . -s tools/wiki_export.gd
```

Eso reescribe `generado/` (por defecto, `../Vetus-Rex-Wiki/generado` visto desde el repo).
`npm run build` falla si algún link apunta a una página que no existe: sirve de control.

## Publicarlo en wiki.vetusrex.online

Igual que la web del juego (`siropregno/Vetus-Rex-web`): un repo público, GitHub Pages compilando
con un workflow y el DNS en Cloudflare. Ya está preparado acá:

- `.github/workflows/deploy.yml`: en cada push a `main` corre `npm ci` y `npm run build` (que falla
  si hay links rotos) y publica `.vitepress/dist` en GitHub Pages.
- `SITE` en `.vitepress/config.mts`: el sitemap, la dirección de cada página (`canonical`) y la
  imagen para compartir. `public/robots.txt` apunta al sitemap.
- "Sitio oficial" en el menú y en la portada, y vetusrex.online en el pie, en los dos idiomas.
- `public/CNAME`. Con un workflow, GitHub no lo lee: el dominio se pone en Settings (paso 4). Queda
  por si alguna vez se publica desde una rama.

### Lo que hace Siro, una sola vez

1. Crear el repo **público** `siropregno/Vetus-Rex-wiki`, vacío (sin README ni licencia), y
   sumar a Tomás (Nethercap) en Settings > Collaborators. Tomás sube esta carpeta, que ya es un
   repo con `origin` apuntando ahí (`node_modules/` y lo compilado no suben, están en
   `.gitignore`): `git push -u origin main`.

2. En el repo, **Settings > Pages > Source: GitHub Actions**. Después, en **Actions**, volver a
   correr "Publicar la wiki" si el primer push salió antes de ese cambio.
3. En **Cloudflare**, DNS de vetusrex.online: un registro **CNAME**, nombre `wiki`, destino
   `siropregno.github.io`, en **Solo DNS** (nube gris). Con la nube naranja GitHub no puede
   comprobar el dominio ni sacar el certificado; si después se quiere el proxy, como el dominio
   principal, se prende una vez que GitHub ya muestra el certificado (con SSL/TLS en "Full").
4. **Settings > Pages > Custom domain:** `wiki.vetusrex.online`, guardar, esperar el chequeo de DNS
   y marcar **Enforce HTTPS** (el certificado puede tardar un rato).
5. Recomendado: verificar vetusrex.online en la cuenta (Settings de la cuenta > Pages > Add a
   domain, con un registro TXT en Cloudflare), así nadie más puede publicar un subdominio suyo en
   GitHub Pages.
6. Mergear el enlace "Wiki" de la web (`Vetus-Rex-web`, rama `enlace-wiki`: menú, pie y los tres
   idiomas, con su test).

### Cada vez que cambian los datos

Desde el repo del juego, en el commit que tienen los jugadores (no en trabajo sin publicar) y con
el proyecto ya importado en el editor:

```bash
_godot/Godot_v4.8-stable_win64_console.exe --headless --path . -s tools/wiki_export.gd
```

Y en esta carpeta:

```bash
npm run build                 # control: falla si quedó un link roto
git add -A generado
git commit -m "Datos de la versión 0.x"
git push                      # el workflow publica solo
```

Más adelante: que el workflow de releases del juego corra el exportador y empuje `generado/` a
este repo solo (necesita un token con permiso de escritura en el repo de la wiki).
