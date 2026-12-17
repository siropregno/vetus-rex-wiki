# Capturas de la wiki

Las imágenes de las páginas (criaturas, personajes, zonas, armaduras puestas, materiales en el
mundo...) van en esta carpeta. `npm run dev` y `npm run build` las achican a WebP solas
(`scripts/assets.mjs`): podés dejar PNG o JPG del tamaño que salgan del juego.

## La regla: el nombre dice la página

```
imagenes/<carpeta>/<id>.png       la imagen principal de esa página (va en la ficha)
imagenes/<carpeta>/<id>-2.png     más imágenes de la misma página (van a la galería)
imagenes/<carpeta>/<id>-3.jpg     ...
```

- `<carpeta>` es la de la dirección en español: `objetos`, `criaturas`, `zonas`, `misiones`,
  `recetas` o `personajes`.
- `<id>` es el final de la dirección de la página. Para
  `wiki.vetusrex.online/criaturas/spider_matriarch` va `criaturas/spider_matriarch.png`.
- Extensiones: `.png`, `.jpg`, `.jpeg`, `.webp`.
- La principal va sin número; las demás desde `-2`.

Ejemplos:

| Archivo | Página |
|---|---|
| `criaturas/spider_matriarch.png` | Araña matriarca: la ficha |
| `criaturas/spider_matriarch-2.jpg` | Araña matriarca: galería |
| `personajes/lobbe.png` | Lobbe |
| `zonas/cave-ruins.png` | Ruinas de la Cueva |
| `objetos/log_oak.png` | Tronco de roble (por ejemplo, el árbol en el mundo) |

Si un nombre no coincide con ninguna página, `npm run dev` y `npm run build` fallan y dicen cuál
archivo es y por qué: una captura mal nombrada no se pierde en silencio.

## Una imagen en varias páginas, y texto al pie: `galeria.json`

Un conjunto de armadura puesto es una sola captura que va en las cuatro piezas. Para eso, y para
poner un texto debajo de cualquier imagen, está `imagenes/galeria.json` (opcional):

```json
{
  "objetos/placas_bronce.png": {
    "paginas": [
      "objetos/plate_helmet_bronze",
      "objetos/plate_chestplate_bronze",
      "objetos/plate_leggings_bronze",
      "objetos/plate_gloves_bronze"
    ],
    "texto": {
      "es": "El conjunto de placas de bronce, completo.",
      "en": "The full bronze plate set."
    }
  },
  "criaturas/spider_matriarch-2.jpg": {
    "texto": { "es": "Pone sacos de huevos al 66 % y al 33 % de vida.", "en": "She lays egg sacs at 66% and 33% health." }
  }
}
```

- La clave es el archivo, dentro de `imagenes/`.
- `paginas`: en qué páginas más aparece, con la misma forma `<carpeta>/<id>`. En cada pieza va
  después de su propia captura (si tiene).
- `texto`: opcional, en los dos idiomas.
- Un archivo que solo está en `galeria.json` puede tener cualquier nombre (como
  `placas_bronce.png`), siempre que esté en una de las carpetas de arriba.

## Qué capturar

- **Criaturas y personajes:** de cuerpo entero, de frente o de tres cuartos. Las élites, como
  imagen extra de su criatura (`criaturas/forest_spider-2.png`).
- **Armaduras:** el conjunto puesto (con `galeria.json`) y, si se quiere, cada pieza.
- **Materiales:** donde se recolectan en el mundo (el árbol, la veta, la flor).
- **Zonas:** un plano general que se reconozca.

Sin HUD (o con el mínimo), 16:9, y sin nombres de jugadores reales a la vista.
