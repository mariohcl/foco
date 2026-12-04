# Foco

Juego simple de búsqueda visual: encuentra los números en orden antes de que se acabe el tiempo.

HTML, CSS y JavaScript, sin librerías ni build. Abre `index.html` y listo.

## Niveles

| Nivel   | Números | Tiempo | Detalle |
|---------|---------|--------|---------|
| Fácil   | 16 (4×4) | 40 s | Los encontrados quedan marcados |
| Normal  | 25 (5×5) | 40 s | Sin marcas, un poco de variación |
| Difícil | 36 (6×6) | 35 s | Números girados, tamaños y colores mezclados |

Los niveles se cambian en `js/game.js`, en el objeto `LEVELS`.

## Diseños

El botón de la cabecera cambia el diseño del sitio: Juguete, Neón, Pixel y Tecno. El juego es el mismo en todos.
Cada diseño es un bloque de variables en `css/style.css` y la lista está en `js/theme.js`. La elección se guarda en el navegador.

## Páginas

- `index.html`: el juego.
- `about.html`: qué es, privacidad (qué se guarda) y créditos.

## Notas

- Antes de jugar hay una cuenta regresiva de 3 segundos.
- La mejor marca de cada nivel se guarda en `localStorage`.
- Colores de la [Aussie Palette](https://flatuicolors.com/palette/au).

## Créditos

Diseñado y desarrollado por [NodoPixel](https://nodopixel.cl).
