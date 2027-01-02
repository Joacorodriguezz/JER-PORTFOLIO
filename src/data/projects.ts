import type { L } from './types';

export type Media =
  | { type: 'image'; src: string; alt: L<string> }
  | { type: 'video'; src: string; poster?: string; alt: L<string> }
  | { type: 'placeholder'; label: L<string> };

export interface ProjectLink {
  kind: 'demo' | 'code';
  label: L<string>;
  href: string;
}

export interface Project {
  id: string;
  name: string;
  badge: L<string>;
  /** Qué problema resuelve. */
  problem: L<string>;
  /** Qué hice yo. */
  role: L<string>;
  /** Ids de `stack.ts`. */
  stack: string[];
  /** Tecnologías que no están en el stack principal. */
  extra?: string[];
  links: ProjectLink[];
  media: Media;
  note?: L<string>;
}

export const projects: Project[] = [
  {
    id: 'fisture',
    name: 'Fisture',
    badge: { es: 'Proyecto personal', en: 'Personal project' },
    problem: {
      es: 'Cargar a mano los partidos de tus equipos en el calendario es un fastidio. Fisture los agrega a Google Calendar u Outlook, los actualiza solo si reprograman un partido y avisa antes de cada uno. Es gratis y cubre muchas ligas.',
      en: 'Adding your teams’ matches to your calendar by hand is a chore. Fisture puts them in Google Calendar or Outlook, updates them on its own when a match is rescheduled and sends reminders. It is free and covers many leagues.',
    },
    role: {
      es: 'Lo armé de punta a punta: la web con islands de React sobre Astro, el backend en Cloudflare Workers con D1, el login con Google y Microsoft, y los tests unitarios, e2e y de accesibilidad.',
      en: 'I built it end to end: the site with React islands on Astro, the backend on Cloudflare Workers with D1, login with Google and Microsoft, and unit, e2e and accessibility tests.',
    },
    stack: ['astro', 'react', 'tailwind', 'cloudflare', 'drizzle', 'vitest', 'playwright'],
    extra: ['Arctic (OAuth)', 'axe-core', 'Cloudflare Pages'],
    links: [
      { kind: 'demo', label: { es: 'Ver sitio', en: 'Live site' }, href: 'https://fisture.com' },
      {
        kind: 'code',
        label: { es: 'Código', en: 'Code' },
        href: 'https://github.com/Joacorodriguezz/Fisture',
      },
    ],
    media: {
      type: 'image',
      src: '/shots/fisture.png',
      alt: { es: 'Captura de la home de Fisture', en: 'Screenshot of the Fisture home page' },
    },
  },
  {
    id: 'edith',
    name: 'Dra. Edith Noriega',
    badge: { es: 'Sitio para cliente', en: 'Client site' },
    problem: {
      es: 'Sitio para una odontóloga y ortodoncista con consultorios en La Plata y Quilmes. Los pacientes ven los horarios de cada consultorio y piden turno por WhatsApp.',
      en: 'Website for a dentist and orthodontist with offices in La Plata and Quilmes. Patients see each office’s hours and book through WhatsApp.',
    },
    role: {
      es: 'Lo desarrollé con Astro 5 sin frameworks de UI. Hice el SEO técnico (canonical, Open Graph generado en el build, JSON-LD y sitemap), la medición de contactos por WhatsApp sin cookies, la lógica de horarios con tests y chequeos automáticos después del build.',
      en: 'I built it with Astro 5 and no UI framework. I did the technical SEO (canonical, Open Graph generated at build, JSON-LD and sitemap), WhatsApp contact tracking without cookies, the opening-hours logic with tests and automatic post-build checks.',
    },
    stack: ['astro', 'htmlcss'],
    extra: ['Vercel', 'JSON-LD'],
    links: [
      {
        kind: 'demo',
        label: { es: 'Ver sitio', en: 'Live site' },
        href: 'https://dra-edith-noriega.vercel.app',
      },
      {
        kind: 'code',
        label: { es: 'Código', en: 'Code' },
        href: 'https://github.com/Joacorodriguezz/Dra.-Edith-Noriega',
      },
    ],
    media: {
      type: 'image',
      src: '/shots/edith.png',
      alt: {
        es: 'Captura de la home del sitio de la Dra. Edith Noriega',
        en: 'Screenshot of Dr. Edith Noriega’s website home page',
      },
    },
  },
  {
    id: 'forever',
    name: 'Club For Ever',
    badge: { es: 'Proyecto académico · en equipo', en: 'Academic project · team' },
    problem: {
      es: 'Sistema para gestionar las cuotas del Club For Ever de La Plata, con pagos por Mercado Pago.',
      en: 'System to manage the membership fees of Club For Ever in La Plata, with payments through Mercado Pago.',
    },
    // TODO: completar qué parte hice yo en este proyecto.
    role: {
      es: 'Proyecto académico hecho en equipo, con TypeScript, Express y Prisma sobre PostgreSQL en Supabase.',
      en: 'Academic team project, built with TypeScript, Express and Prisma on PostgreSQL in Supabase.',
    },
    stack: ['typescript', 'express', 'prisma', 'supabase', 'postgres'],
    extra: ['Mercado Pago'],
    links: [
      {
        kind: 'code',
        label: { es: 'Código', en: 'Code' },
        href: 'https://github.com/lucaslegor/forever',
      },
    ],
    media: {
      type: 'placeholder',
      label: { es: 'Demo en video próximamente', en: 'Video demo coming soon' },
    },
    note: { es: 'No tiene deploy público.', en: 'There is no public deployment.' },
  },
  {
    id: 'maps-sitio',
    name: 'MAPS · Sitio web e intranet',
    badge: { es: 'Kondor · cliente MAPS', en: 'Kondor · client MAPS' },
    problem: {
      es: 'Web pública con mapa de asesores y perfil de productor, intranet para productores (dashboard, biblioteca digital y perfil) y panel de administración.',
      en: 'Public website with an advisor map and producer profiles, a producer intranet (dashboard, digital library and profile) and an admin panel.',
    },
    role: {
      es: 'Participé en el relevamiento y los requerimientos de cinco módulos, entre ellos la API de mapas y una redirección segura al sistema de la aseguradora.',
      en: 'I took part in discovery and requirements for five modules, including the maps API and a secure redirect to the insurer’s system.',
    },
    stack: ['typescript', 'react', 'node', 'sql'],
    extra: ['API REST'],
    links: [
      {
        kind: 'demo',
        label: { es: 'Ver sitio', en: 'Live site' },
        href: 'https://mapsasesores.com.ar',
      },
      {
        kind: 'code',
        label: { es: 'Código', en: 'Code' },
        href: 'https://github.com/Kondor-Corporate/MAPS-Landingpage',
      },
    ],
    media: {
      type: 'placeholder',
      label: { es: 'Video de la intranet próximamente', en: 'Intranet video coming soon' },
    },
    note: {
      es: 'La intranet tiene acceso restringido.',
      en: 'The intranet is access restricted.',
    },
  },
];

