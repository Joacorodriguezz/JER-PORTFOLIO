import type { L } from './types';

/**
 * Datos de experiencia y educación, independientes del componente.
 * Cualquier diseño (git log, línea de tiempo, lista) puede consumirlos.
 */
export interface Entry {
  id: string;
  /** Rama del grafo: trabajo o facultad. */
  branch: 'trabajo' | 'facultad';
  kind: 'work' | 'edu';
  /** Hash corto decorativo para el diseño `git log`. */
  hash: string;
  period: L<string>;
  /** Rol / título. */
  title: L<string>;
  org: string;
  /** Logros o detalles, uno por línea. */
  body: L<string[]>;
  tags?: string[];
}

export interface Milestone {
  id: string;
  tag: string;
  hash: string;
  year: string;
  text: L<string>;
}

export const entries: Entry[] = [
  {
    id: 'kondor',
    branch: 'trabajo',
    kind: 'work',
    hash: '9c1e4a7',
    period: { es: '2026 a hoy', en: '2026 to present' },
    title: { es: 'Desarrollador de software', en: 'Software developer' },
    org: 'Kondor',
    body: {
      es: [
        'Equipo de 4 personas. El cliente es MAPS, del rubro seguros.',
        'Portal de solicitudes: armé el baseline funcional, un prototipo navegable y la documentación de arquitectura (ADR, diseño técnico, trazabilidad de requisitos). Reviso los PRs del equipo.',
        'Sitio e intranet de productores: relevé y escribí los requerimientos de cinco módulos, entre ellos la API de mapas y la redirección segura al sistema de la aseguradora.',
      ],
      en: [
        'Team of 4. The client is MAPS, an insurance company.',
        'Requests portal: I built the functional baseline, a clickable prototype and the architecture documentation (ADRs, technical design, requirements traceability). I review the team’s PRs.',
        'Producer website and intranet: I gathered and wrote the requirements for five modules, including the maps API and the secure redirect to the insurer’s system.',
      ],
    },
    tags: ['React', 'Node.js', 'TypeScript', 'APIs REST', 'SQL', 'Git', 'Jira', 'Notion'],
  },
  {
    id: 'utn',
    branch: 'facultad',
    kind: 'edu',
    hash: '4be07d2',
    period: { es: '2023 a dic 2027 (estimado)', en: '2023 to Dec 2027 (expected)' },
    title: { es: 'Ingeniería en Sistemas de Información', en: 'Information Systems Engineering' },
    org: 'UTN FRLP',
    body: {
      es: ['Cursando 4.º año.'],
      en: ['Currently in 4th year.'],
    },
  },
  {
    id: 'maxwell',
    branch: 'trabajo',
    kind: 'work',
    hash: 'd83f5b0',
    period: { es: 'ene 2023 a jul 2025', en: 'Jan 2023 to Jul 2025' },
    title: { es: 'Analista de soporte IT', en: 'IT support analyst' },
    org: 'Maxwell S.A.',
    body: {
      es: [
        'Incidentes de primer y segundo nivel en equipos Windows y Linux, y gestión de accesos de usuarios.',
        'Bases de datos SQL Server y documentación.',
        'Automaticé procesos administrativos, puse en marcha un servidor de almacenamiento remoto con acceso por VPN y migré el correo a Google Cloud.',
      ],
      en: [
        'First and second level incidents on Windows and Linux machines, and user access management.',
        'SQL Server databases and documentation.',
        'I automated administrative processes, set up a remote storage server with VPN access and migrated email to Google Cloud.',
      ],
    },
    tags: ['SQL Server', 'Windows', 'Linux', 'VPN', 'Google Cloud'],
  },
  {
    id: 'streambe',
    branch: 'facultad',
    kind: 'edu',
    hash: '1a62c9e',
    period: { es: 'ago a dic 2022', en: 'Aug to Dec 2022' },
    title: { es: 'Bootcamp de Desarrollo Web Full Stack', en: 'Full Stack Web Development bootcamp' },
    org: 'Streambe',
    body: {
      es: ['Formación intensiva en desarrollo web.'],
      en: ['Intensive training in web development.'],
    },
  },
];

/** Logro destacado, mostrado como tag entre los commits. */
export const milestone: Milestone = {
  id: 'rally',
  tag: 'v2024-rally',
  hash: '7f30e1c',
  year: '2024',
  text: {
    es: 'Primer lugar en la categoría Innovación, Rally Latinoamericano de Innovación 2024.',
    en: 'First place in the Innovation category, Rally Latinoamericano de Innovación 2024.',
  },
};

export const certifications: { name: string; detail: L<string> }[] = [
  {
    name: 'claude-code-in-action',
    detail: { es: 'Anthropic, 2026', en: 'Anthropic, 2026' },
  },
  {
    name: 'first-certificate-in-english',
    detail: { es: 'Cambridge, 2023', en: 'Cambridge, 2023' },
  },
  {
    name: 'aleman-a1.1-a1.2',
    detail: { es: 'Alemán A1.1 y A1.2', en: 'German A1.1 and A1.2' },
  },
];

export const languages: { name: L<string>; level: L<string> }[] = [
  { name: { es: 'Español', en: 'Spanish' }, level: { es: 'nativo', en: 'native' } },
  { name: { es: 'Inglés', en: 'English' }, level: { es: 'C1', en: 'C1' } },
  { name: { es: 'Alemán', en: 'German' }, level: { es: 'B1', en: 'B1' } },
];

/**
 * Vista por años (diseño "años gigantes"). Reusa los textos de `entries` y `milestone`.
 * Para otro diseño alcanza con ignorar este export y usar `entries`.
 */
export interface YearItem {
  id: string;
  kind: 'work' | 'edu' | 'award' | 'cert' | 'end';
  title: L<string>;
  org?: string;
  period?: L<string>;
  body?: L<string[]>;
  tags?: string[];
}
export interface YearBlock {
  year: number;
  items: YearItem[];
}

const entry = (id: string) => entries.find((e) => e.id === id)!;
const fromEntry = (id: string): YearItem => {
  const e = entry(id);
  return { id: e.id, kind: e.kind, title: e.title, org: e.org, period: e.period, body: e.body, tags: e.tags };
};

export const years: YearBlock[] = [
  { year: 2022, items: [fromEntry('streambe')] },
  { year: 2023, items: [fromEntry('maxwell'), fromEntry('utn')] },
  {
    year: 2024,
    items: [
      {
        id: milestone.id,
        kind: 'award',
        title: { es: 'Primer lugar en Innovación', en: 'First place in Innovation' },
        org: 'Rally Latinoamericano de Innovación',
        body: { es: [milestone.text.es], en: [milestone.text.en] },
      },
    ],
  },
  {
    year: 2025,
    items: [
      {
        id: 'maxwell-end',
        kind: 'end',
        title: { es: 'Fin de mi etapa en Maxwell S.A.', en: 'End of my time at Maxwell S.A.' },
        period: { es: 'jul 2025', en: 'Jul 2025' },
      },
      {
        id: 'german',
        kind: 'cert',
        title: { es: 'Alemán A1.1 y A1.2', en: 'German A1.1 and A1.2' },
      },
    ],
  },
  {
    year: 2026,
    items: [
      fromEntry('kondor'),
      {
        id: 'claude-code',
        kind: 'cert',
        title: { es: 'Claude Code in Action', en: 'Claude Code in Action' },
        org: 'Anthropic',
      },
    ],
  },
];
