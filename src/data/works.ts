import { projects } from './projects';

const link = (id: string, kind: string) => projects.find((p) => p.id === id)?.links.find((l) => l.kind === kind)?.href;
/** Proyectos de los prototipos 3D. Cada uno usa /bloques/<id>-d.jpg (16:10) y <id>-m.jpg (4:5, celular). */
export const works = [
  {
    id: 'fisture', name: 'Fisture', relief: 'calendar', story: '/prototipo-puertas/fisture', prop: '#ffffff', bg: '#c42d1c', fg: '#ffffff',
    text: 'Los partidos de tus equipos, solos en tu calendario. Si reprograman uno, se corrige sin que hagas nada. También tiene un prode.',
    did: 'Lo hice de punta a punta: web, backend en Cloudflare Workers, login y tests.',
    video: '/bloques/fisture.mp4', videoTall: '/bloques/fisture-m.mp4',
    demo: link('fisture', 'demo'), code: link('fisture', 'code'),
  },
  {
    id: 'edith', name: 'Dra. Edith Noriega', relief: 'teeth', prop: '#ffffff', bg: '#4fd6ca', fg: '#0f0a24',
    text: 'El sitio de una ortodoncista con dos consultorios. Los pacientes ven los horarios y piden turno por WhatsApp.',
    did: 'Lo desarrollé con Astro: SEO técnico, lógica de horarios con tests y medición sin cookies.',
    video: '/bloques/edith.mp4', videoTall: '/bloques/edith-m.mp4',
    demo: link('edith', 'demo'), code: link('edith', 'code'),
  },
  {
    id: 'maxwell', name: 'Maxwell S.A.', relief: 'plant', prop: '#1a1038', bg: '#f0803a', fg: '#1a1038',
    text: 'El sitio de una empresa de ingeniería y obra, con una planta industrial en 3D que se recorre con el scroll.',
    did: 'Lo hice con Next.js y Three.js, e incluye un panel para cargar trabajos, noticias y leer consultas.',
    video: '/bloques/maxwell.mp4', videoTall: '/bloques/maxwell-m.mp4',
    demo: 'https://maxwellsa.ar', code: 'https://github.com/Joacorodriguezz/Maxwell-SA',
  },
  {
    id: 'maps', name: 'MAPS Asesores', relief: 'terrain', prop: '#ff6b4a', bg: '#0a5a72', fg: '#ffffff',
    text: 'Web pública con mapa de asesores, intranet para productores y panel de administración.',
    did: 'En Kondor, participé en el relevamiento y los requerimientos de cinco módulos.',
    video: '/bloques/maps.mp4', videoTall: '/bloques/maps-m.mp4',
    demo: link('maps-sitio', 'demo'), code: link('maps-sitio', 'code'),
  },
  {
    id: 'miclub', name: 'MiClub', relief: 'stadium', prop: '#2c7a3f', bg: '#d9e34c', fg: '#1d2408',
    text: 'Gestión de socios y cobro de cuotas para clubes de barrio. La deuda se calcula sola a partir de los movimientos.',
    did: 'Trabajo de la UTN, en un equipo de cuatro. Está en desarrollo, con React, Express y Supabase.',
    video: '/bloques/miclub.mp4', videoTall: '/bloques/miclub-m.mp4',
    code: 'https://github.com/Joacorodriguezz/MiClub',
  },
  {
    id: 'fcm', name: 'App de Medicina', relief: 'campus', prop: '#ffffff', bg: '#0b86b5', fg: '#ffffff',
    text: 'Bosquejo navegable de una app para la Facultad de Ciencias Médicas de la UNLP: cursada, avisos, pedidos y un plano para ubicarse.',
    did: 'Lo hacemos en equipo. Armé el primer bosquejo, el flujo de trabajo del repositorio y los planes de estudio con correlativas.',
    video: '/bloques/fcm.mp4', videoTall: '/bloques/fcm-m.mp4',
  },
] as { id: string; name: string; relief: string; prop: string; story?: string; bg: string; fg: string; text: string; did: string; video?: string; videoTall?: string; demo?: string; code?: string }[];
