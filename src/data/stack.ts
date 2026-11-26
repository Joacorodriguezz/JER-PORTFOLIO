import type { L } from './types';

export interface StackItem {
  id: string;
  label: string;
  /** DÃ³nde lo usÃ© fuera de los proyectos del disco (trabajo, cursos). */
  also?: L<string>;
}
export interface StackGroup {
  id: string;
  title: L<string>;
  items: StackItem[];
}

export const stackGroups: StackGroup[] = [
  {
    id: 'lang',
    title: { es: 'Lenguajes', en: 'Languages' },
    items: [
      { id: 'javascript', label: 'JavaScript' },
      { id: 'typescript', label: 'TypeScript' },
      { id: 'python', label: 'Python' },
      { id: 'sql', label: 'SQL' },
    ],
  },
  {
    id: 'front',
    title: { es: 'Frontend', en: 'Frontend' },
    items: [
      { id: 'react', label: 'React' },
      { id: 'astro', label: 'Astro' },
      { id: 'tailwind', label: 'Tailwind' },
      { id: 'htmlcss', label: 'HTML/CSS' },
    ],
  },
  {
    id: 'back',
    title: { es: 'Backend y datos', en: 'Backend and data' },
    items: [
      { id: 'node', label: 'Node.js' },
      { id: 'express', label: 'Express' },
      { id: 'fastify', label: 'Fastify' },
      { id: 'prisma', label: 'Prisma' },
      { id: 'drizzle', label: 'Drizzle' },
      { id: 'postgres', label: 'PostgreSQL' },
      { id: 'supabase', label: 'Supabase' },
      { id: 'sqlserver', label: 'SQL Server', also: { es: 'Maxwell S.A.', en: 'Maxwell S.A.' } },
      { id: 'cloudflare', label: 'Cloudflare Workers/D1' },
    ],
  },
  {
    id: 'tools',
    title: { es: 'Herramientas', en: 'Tools' },
    items: [
      { id: 'git', label: 'Git', also: { es: 'Kondor', en: 'Kondor' } },
      { id: 'github', label: 'GitHub' },
      { id: 'jira', label: 'Jira', also: { es: 'Kondor', en: 'Kondor' } },
      { id: 'notion', label: 'Notion', also: { es: 'Kondor', en: 'Kondor' } },
      { id: 'trello', label: 'Trello' },
      { id: 'vitest', label: 'Vitest' },
      { id: 'playwright', label: 'Playwright' },
      { id: 'docker', label: 'Docker' },
      {
        id: 'claudecode',
        label: 'Claude Code',
        also: {
          es: 'CertificaciÃ³n Claude Code in Action',
          en: 'Claude Code in Action certification',
        },
      },
    ],
  },
];

export const allTech = stackGroups.flatMap((g) => g.items);
export const techLabel = (id: string) => allTech.find((x) => x.id === id)?.label ?? id;

