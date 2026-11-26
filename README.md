# Portfolio de JoaquÃ­n RodrÃ­guez

Astro + TypeScript, GSAP (ScrollTrigger) y Lenis. Blanco y negro, en espaÃ±ol (`/`) e inglÃ©s (`/en/`).

## CÃ³mo correrlo

```bash
npm install
npm run dev       # desarrollo en http://localhost:4321
npm run build     # build estÃ¡tico en dist/
npm run preview   # sirve dist/
npm run check     # astro check (tipos)
```

## DÃ³nde estÃ¡ cada cosa

- `src/data/`: contenido con idioma (`projects.ts`, `experience.ts`, `stack.ts`) y config (`site.ts`: mail, links, CV).
- `src/i18n/ui.ts`: textos de interfaz ES/EN.
- `src/components/`: una secciÃ³n por componente. `GitLog.astro` recibe los datos de experiencia por props, asÃ­ que se puede cambiar por otro diseÃ±o sin tocar `experience.ts`.
- `src/scripts/`: animaciones (`hero`, `portrait`, `liquid`, `projects`, `experience`, `stack`, `contact`) y `smooth.ts` (Lenis).
- `public/shots/`: capturas de Fisture y Dra. Edith Noriega. Las tarjetas aceptan tambiÃ©n `type: 'video'` (mp4/webm) en `projects.ts`.

## Pendientes

- Subir el CV real a `public/cv.pdf` (el botÃ³n ya apunta a `/cv.pdf`).
- Completar en `projects.ts` quÃ© parte hice yo en Club For Ever.
- Agregar los videos de Club For Ever y de la intranet de MAPS cuando existan.

## Deploy

Pensado para Vercel (sitio estÃ¡tico, sin configuraciÃ³n extra).

