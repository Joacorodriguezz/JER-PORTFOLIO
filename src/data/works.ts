import { projects } from './projects';
import type { L } from './types';

const link = (id: string, kind: string) => projects.find((p) => p.id === id)?.links.find((l) => l.kind === kind)?.href;
/** Proyectos de los prototipos 3D. Cada uno usa /bloques/<id>-d.jpg (16:10) y <id>-m.jpg (4:5, celular). */
export const works = [
  {
    id: 'fisture', name: { es: 'Fisture', en: 'Fisture' }, relief: 'calendar', story: { es: '/prototipo-puertas/fisture', en: '/en/fisture' }, prop: '#ffffff', bg: '#c42d1c', fg: '#ffffff',
    text: {
      es: 'Los partidos de tus equipos, solos en tu calendario. Si reprograman uno, se corrige sin que hagas nada. También tiene un prode.',
      en: 'Your teams’ matches, straight into your calendar. If one is rescheduled, it gets corrected without you doing anything. It also has a prediction game.',
    },
    did: {
      es: 'Lo hice de punta a punta: web, backend en Cloudflare Workers, login y tests.',
      en: 'I built it end to end: site, backend on Cloudflare Workers, login and tests.',
    },
    video: '/bloques/fisture.mp4', videoTall: '/bloques/fisture-m.mp4',
    demo: link('fisture', 'demo'), code: link('fisture', 'code'),
  },
  {
    id: 'edith', name: { es: 'Dra. Edith Noriega', en: 'Dr. Edith Noriega' }, relief: 'teeth', prop: '#ffffff', bg: '#4fd6ca', fg: '#0f0a24',
    text: {
      es: 'El sitio de una ortodoncista con dos consultorios. Los pacientes ven los horarios y piden turno por WhatsApp.',
      en: 'The website of an orthodontist with two offices. Patients check the opening hours and book through WhatsApp.',
    },
    did: {
      es: 'Lo desarrollé con Astro: SEO técnico, lógica de horarios con tests y medición sin cookies.',
      en: 'I built it with Astro: technical SEO, opening-hours logic with tests, and cookie-free analytics.',
    },
    video: '/bloques/edith.mp4', videoTall: '/bloques/edith-m.mp4',
    demo: link('edith', 'demo'), code: link('edith', 'code'),
  },
  {
    id: 'maxwell', name: { es: 'Maxwell S.A.', en: 'Maxwell S.A.' }, relief: 'plant', prop: '#1a1038', bg: '#f0803a', fg: '#1a1038',
    text: {
      es: 'El sitio de una empresa de ingeniería y obra, con una planta industrial en 3D que se recorre con el scroll.',
      en: 'The website of an engineering and construction company, with a 3D industrial plant you travel through as you scroll.',
    },
    did: {
      es: 'Lo hice con Next.js y Three.js, e incluye un panel para cargar trabajos, noticias y leer consultas.',
      en: 'I built it with Next.js and Three.js. It includes a panel to publish projects and news and to read enquiries.',
    },
    video: '/bloques/maxwell.mp4', videoTall: '/bloques/maxwell-m.mp4',
    demo: 'https://maxwellsa.ar', code: 'https://github.com/Joacorodriguezz/Maxwell-SA',
  },
  {
    id: 'maps', name: { es: 'MAPS Asesores', en: 'MAPS Asesores' }, relief: 'terrain', prop: '#ff6b4a', bg: '#0a5a72', fg: '#ffffff',
    text: {
      es: 'Web pública con mapa de asesores, intranet para productores y panel de administración.',
      en: 'Public website with an advisor map, an intranet for producers and an admin panel.',
    },
    did: {
      es: 'En Kondor, participé en el relevamiento y los requerimientos de cinco módulos.',
      en: 'At Kondor, I took part in discovery and requirements for five modules.',
    },
    video: '/bloques/maps.mp4', videoTall: '/bloques/maps-m.mp4',
    demo: link('maps-sitio', 'demo'), code: link('maps-sitio', 'code'),
  },
  {
    id: 'miclub', name: { es: 'MiClub', en: 'MiClub' }, relief: 'stadium', prop: '#2c7a3f', bg: '#d9e34c', fg: '#1d2408',
    text: {
      es: 'Gestión de socios y cobro de cuotas para clubes de barrio. La deuda se calcula sola a partir de los movimientos.',
      en: 'Membership management and fee collection for neighborhood clubs. What each member owes is worked out from their transactions.',
    },
    did: {
      es: 'Trabajo de la UTN, en un equipo de cuatro. Está en desarrollo, con React, Express y Supabase.',
      en: 'A UTN university project, in a team of four. It is in development, with React, Express and Supabase.',
    },
    video: '/bloques/miclub.mp4', videoTall: '/bloques/miclub-m.mp4',
    code: 'https://github.com/Joacorodriguezz/MiClub',
  },
  {
    id: 'fcm', name: { es: 'App de Medicina', en: 'Med school app' }, relief: 'campus', prop: '#ffffff', bg: '#0b86b5', fg: '#ffffff',
    text: {
      es: 'Bosquejo navegable de una app para la Facultad de Ciencias Médicas de la UNLP: cursada, avisos, pedidos y un plano para ubicarse.',
      en: 'A clickable draft of an app for the UNLP medical school: courses, notices, requests and a floor plan to find your way around.',
    },
    did: {
      es: 'Lo hacemos en equipo. Armé el primer bosquejo, el flujo de trabajo del repositorio y los planes de estudio con correlativas.',
      en: 'We are building it as a team. I made the first draft, the repository workflow and the degree plans with their prerequisites.',
    },
    video: '/bloques/fcm.mp4', videoTall: '/bloques/fcm-m.mp4',
  },
] as { id: string; name: L<string>; relief: string; prop: string; story?: L<string>; bg: string; fg: string; text: L<string>; did: L<string>; video?: string; videoTall?: string; demo?: string; code?: string }[];
