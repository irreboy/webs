# webs

Demos de diseño web de [Juan Prada](https://irreboy.github.io/Portafolio/). Cada carpeta es un sitio estático independiente (HTML/CSS/JS, sin build).

| Demo | Tipo |
|---|---|
| [`sindicato/`](sindicato/) | Rediseño institucional (propuesta) |
| [`tienda/`](tienda/) | Tienda online con carrito y checkout simulado |
| [`landing/`](landing/) | Landing page de producto |
| [`vitrina/`](vitrina/) | Vitrina / catálogo |
| [`panel/`](panel/) | Panel operacional |
| [`tazas/`](tazas/) | Experiencia 3D (GSAP + three.js) |
| [`anio-redondo/`](anio-redondo/) | Experiencia 3D por festividades |

Todas las marcas y datos son ficticios.

## Publicar con GitHub Pages
Repo → Settings → Pages → Source: `main` / root. Quedará en `https://irreboy.github.io/webs/` y cada demo en `/webs/<carpeta>/`.

## Animación
GSAP + ScrollTrigger + SplitText compartidos en `vendor/` (rutas `../vendor/`). Todas las demos respetan `prefers-reduced-motion`.
