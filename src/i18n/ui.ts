import type { L } from '../data/types';

/** Textos de interfaz (menú, títulos, etiquetas). */
export const ui = {
  meta: {
    title: {
      es: 'Joaquín Rodríguez · Desarrollador de software',
      en: 'Joaquín Rodríguez · Software developer',
    },
    description: {
      es: 'Portfolio de Joaquín Rodríguez, desarrollador de software y estudiante de Ingeniería en Sistemas en La Plata, Argentina.',
      en: 'Portfolio of Joaquín Rodríguez, software developer and Systems Engineering student in La Plata, Argentina.',
    },
  },
  nav: {
    projects: { es: 'Proyectos', en: 'Projects' },
    experience: { es: 'Experiencia', en: 'Experience' },
    stack: { es: 'Stack', en: 'Stack' },
    contact: { es: 'Contacto', en: 'Contact' },
    label: { es: 'Navegación principal', en: 'Main navigation' },
    langLabel: { es: 'Idioma', en: 'Language' },
  },
  hero: {
    phrase: {
      es: 'Estudio sistemas, desarrollo software y no dejo las cosas a medias.',
      en: 'I study systems, I build software and I don’t leave things half done.',
    },
    name: { es: 'Joaquín Rodríguez', en: 'Joaquín Rodríguez' },
    role: {
      es: 'Desarrollador de software · La Plata, Argentina',
      en: 'Software developer · La Plata, Argentina',
    },
    scroll: { es: 'Scrolleá', en: 'Scroll' },
    hint: { es: 'Hacele click a la cara.', en: 'Click the face.' },
    portraitAlt: {
      es: 'Retrato en blanco y negro de Joaquín Rodríguez',
      en: 'Black and white portrait of Joaquín Rodríguez',
    },
  },
  projects: {
    title: { es: 'Proyectos', en: 'Projects' },
    sub: {
      es: 'Lo que construí y qué hice en cada uno.',
      en: 'What I built and what I did on each one.',
    },
    problem: { es: 'Qué resuelve', en: 'What it solves' },
    role: { es: 'Qué hice', en: 'What I did' },
    hint: { es: 'Scrolleá para girar el disco', en: 'Scroll to spin the disc' },
    goTo: { es: 'Ir al proyecto', en: 'Go to project' },
  },
  experience: {
    title: { es: 'Experiencia', en: 'Experience' },
    sub: {
      es: 'Mi recorrido, año por año.',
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
      es: 'Pasá el mouse o tocá una tecnología para ver dónde la usé.',
      en: 'Hover or tap a technology to see where I used it.',
    },
    usedIn: { es: 'Usado en', en: 'Used in' },
    none: {
      es: 'Todavía no está en ningún proyecto de esta página.',
      en: 'It is not in any project on this page yet.',
    },
  },
  contact: {
    title: { es: 'Hablemos.', en: 'Let’s talk.' },
    lead: {
      es: 'Si tenés un proyecto o querés charlar, escribime.',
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

