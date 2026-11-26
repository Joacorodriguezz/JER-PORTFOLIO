import type { L } from '../data/types';

/** Textos de interfaz (menÃº, tÃ­tulos, etiquetas). */
export const ui = {
  meta: {
    title: {
      es: 'JoaquÃ­n RodrÃ­guez Â· Desarrollador de software',
      en: 'JoaquÃ­n RodrÃ­guez Â· Software developer',
    },
    description: {
      es: 'Portfolio de JoaquÃ­n RodrÃ­guez, desarrollador de software y estudiante de IngenierÃ­a en Sistemas en La Plata, Argentina.',
      en: 'Portfolio of JoaquÃ­n RodrÃ­guez, software developer and Systems Engineering student in La Plata, Argentina.',
    },
  },
  nav: {
    projects: { es: 'Proyectos', en: 'Projects' },
    experience: { es: 'Experiencia', en: 'Experience' },
    stack: { es: 'Stack', en: 'Stack' },
    contact: { es: 'Contacto', en: 'Contact' },
    label: { es: 'NavegaciÃ³n principal', en: 'Main navigation' },
    langLabel: { es: 'Idioma', en: 'Language' },
  },
  hero: {
    phrase: {
      es: 'Estudio sistemas, desarrollo software y no dejo las cosas a medias.',
      en: 'I study systems, I build software and I donâ€™t leave things half done.',
    },
    name: { es: 'JoaquÃ­n RodrÃ­guez', en: 'JoaquÃ­n RodrÃ­guez' },
    role: {
      es: 'Desarrollador de software Â· La Plata, Argentina',
      en: 'Software developer Â· La Plata, Argentina',
    },
    scroll: { es: 'ScrolleÃ¡', en: 'Scroll' },
    hint: { es: 'Hacele click a la cara.', en: 'Click the face.' },
    portraitAlt: {
      es: 'Retrato en blanco y negro de JoaquÃ­n RodrÃ­guez',
      en: 'Black and white portrait of JoaquÃ­n RodrÃ­guez',
    },
  },
  projects: {
    title: { es: 'Proyectos', en: 'Projects' },
    sub: {
      es: 'Lo que construÃ­ y quÃ© hice en cada uno.',
      en: 'What I built and what I did on each one.',
    },
    problem: { es: 'QuÃ© resuelve', en: 'What it solves' },
    role: { es: 'QuÃ© hice', en: 'What I did' },
    hint: { es: 'ScrolleÃ¡ para girar el disco', en: 'Scroll to spin the disc' },
    goTo: { es: 'Ir al proyecto', en: 'Go to project' },
  },
  experience: {
    title: { es: 'Experiencia', en: 'Experience' },
    sub: {
      es: 'Mi recorrido, aÃ±o por aÃ±o.',
      en: 'My path, year by year.',
    },
    window: { es: 'joaquin@portfolio: ~/experiencia', en: 'joaquin@portfolio: ~/experience' },
    author: { es: 'Autor', en: 'Author' },
    date: { es: 'Fecha', en: 'Date' },
    languages: { es: 'Idiomas', en: 'Languages' },
    certs: { es: 'Certificaciones', en: 'Certifications' },
  },
  stack: {
    title: { es: 'Stack', en: 'Stack' },
    hint: {
      es: 'PasÃ¡ el mouse o tocÃ¡ una tecnologÃ­a para ver dÃ³nde la usÃ©.',
      en: 'Hover or tap a technology to see where I used it.',
    },
    usedIn: { es: 'Usado en', en: 'Used in' },
    none: {
      es: 'TodavÃ­a no estÃ¡ en ningÃºn proyecto de esta pÃ¡gina.',
      en: 'It is not in any project on this page yet.',
    },
  },
  contact: {
    title: { es: 'Hablemos.', en: 'Letâ€™s talk.' },
    lead: {
      es: 'Si tenÃ©s un proyecto o querÃ©s charlar, escribime.',
      en: 'If you have a project or just want to chat, write to me.',
    },
    cv: { es: 'Descargar CV', en: 'Download CV' },
    copy: { es: 'Copiar mail', en: 'Copy email' },
    copied: { es: 'Copiado', en: 'Copied' },
    closing: {
      es: 'Gracias por scrollear hasta el final.',
      en: 'Thanks for scrolling all the way down.',
    },
    footer: { es: 'Hecho con Astro y GSAP.', en: 'Built with Astro and GSAP.' },
  },
} satisfies Record<string, Record<string, L<string>>>;

