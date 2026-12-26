/** Coreografía de cada sala: los objetos hacen algo propio del proyecto en vez de solo flotar. */
export type Actor = {
  /** Lugar a lo ancho de la pantalla, de 0 a 1. */ nx: number;
  /** Desfase propio. */ r: number;
  /** Tamaño. */ k: number;
  /** Está en la fila de abajo. */ row: boolean;
  /** Orden en la fila. */ j: number;
  /** Ángulo de reposo y sentido de giro (engranajes). */ base: number; way: number;
  /** Cuánto puede saltar. */ hop: number;
};
export const pose = { y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, still: 0 };
const TAU = Math.PI * 2;
const wrap = (t: number) => t - Math.floor(t);
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** Deja en `pose` lo que hace el actor en este momento. `turns` es cuánto giró la máquina de la sala. */
export function act(kind: string, a: Actor, t: number, turns: number) {
  Object.assign(pose, { y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, still: a.row ? 1 : 0 });
  if (kind === 'plant') { // máquina: los engranajes de la fila encastran y el scroll los acelera
    pose.rz = a.base + a.way * turns;
    pose.still = a.row ? 1 : 0.7;
  } else if (kind === 'calendar') { // pelotas que pican
    if (!a.row) return;
    const b = wrap(t / (1.05 + a.hop * 0.09) + a.r / TAU);
    pose.y = a.hop * 4 * b * (1 - b);
    pose.rx = t * 1.4 + a.r;
    pose.rz = a.r;
  } else if (kind === 'teeth') { // una sonrisa: la fila sube y baja como una ola suave
    if (!a.row) return;
    const w = Math.sin(t * 1.5 - a.j * 0.55);
    pose.y = w * 0.1 * a.k;
    pose.rz = Math.cos(t * 1.5 - a.j * 0.55) * 0.05;
    pose.ry = (0.5 - a.nx) * 0.7;
  } else if (kind === 'stadium') { // la ola de la tribuna
    const w = Math.max(0, Math.sin(wrap(t * 0.27 - a.nx * 0.62) * TAU)) ** 3;
    pose.y = w * 0.45 * a.k;
    pose.sy = 1 + w * 0.1;
    pose.sx = 1 - w * 0.06;
    pose.rz = a.row ? Math.sin(t * 1.3 + a.r) * 0.05 : 0;
  } else if (kind === 'terrain') { // marcadores que se clavan de a uno
    if (!a.row) return;
    const b = wrap(t * 0.2 - a.j * 0.137);
    if (b < 0.13) { const q = b / 0.13; pose.y = 4 * q * (1 - q) * 0.9 * a.k; pose.sy = 1.08; pose.ry = q * TAU; }
    else { const q = (b - 0.13) * 5 / 0.2, s = Math.exp(-q * 0.22) * Math.cos(q * 0.9); pose.sy = 1 - 0.24 * s * (q < 25 ? 1 : 0); pose.sx = 2 - pose.sy; }
  } else if (kind === 'campus') { // latido: dos golpes que se propagan desde el centro
    const b = wrap(t * 0.8 - Math.abs(a.nx - 0.5) * 0.35);
    const s = Math.exp(-(((b - 0.12) / 0.045) ** 2)) + 0.6 * Math.exp(-(((b - 0.34) / 0.055) ** 2));
    pose.sx = pose.sy = 1 + s * 0.2;
  } else if (kind === 'contact') { // mensajes que aparecen, suben y se van
    const b = wrap(t * 0.085 + a.r / TAU);
    const s = b < 0.06 ? back(b / 0.06) : b > 0.95 ? Math.max(0, 1 - (b - 0.95) / 0.05) ** 2 : 1;
    pose.sx = pose.sy = Math.max(0.001, s);
    pose.y = (b - 0.5) * 1.1;
  }
}

/** Fila de abajo, en primer plano. `u` es el alto visible a esa distancia y `wide` el ancho. */
export function lineup(kind: string, u: number, wide: number, rnd: () => number) {
  const out: (Actor & { x: number; y: number; z: number })[] = [];
  const add = (x: number, y: number, z: number, k: number, more: Partial<Actor> = {}) =>
    out.push({ x, y, z, k, nx: x / wide + 0.5, r: rnd() * TAU, row: true, j: out.length, base: 0, way: 1, hop: 0, ...more });
  const span = (k: number, step: number, f: (x: number, i: number) => void) => {
    const n = Math.ceil(wide / (k * step)) + 1;
    for (let i = 0; i < n; i++) f((i - (n - 1) / 2) * k * step, i);
  };
  if (kind === 'plant') {
    const k = 0.17 * u, dist = 1.12 * k, lean = 0.42;
    const n = Math.ceil(wide / (dist * Math.cos(lean))) + 1;
    let base = 0;
    for (let i = 0; i < n; i++) {
      add((i - (n - 1) / 2) * dist * Math.cos(lean), -0.5 * u + (i % 2 ? 0.46 : 0) * k, 0, k, { base, way: i % 2 ? -1 : 1 });
      base = 2 * (i % 2 ? -lean : lean) + Math.PI - base; // el diente de uno cae en el hueco del otro
    }
  } else if (kind === 'teeth') {
    const k = 0.135 * u;
    span(k, 1.12, (x) => add(x, -0.455 * u - (1 - (2 * x / wide) ** 2) * 0.035 * u, (2 * x / wide) ** 2 * 1.1, k));
  } else if (kind === 'stadium') {
    const k = 0.125 * u;
    span(k, 1.5, (x) => add(x + 0.75 * k, -0.465 * u, -1, k));
    span(k, 1.5, (x) => add(x, -0.53 * u, 0, k * 1.08));
  } else if (kind === 'terrain') {
    const k = 0.115 * u;
    span(k, 1.75, (x, i) => add(x, -0.47 * u, (i % 2) * 0.5, k));
  } else if (kind === 'campus') {
    const k = 0.12 * u;
    span(k, 1.45, (x, i) => add(x, (i % 2 ? -0.445 : -0.495) * u, (i % 2) * -0.6, k));
  } else if (kind === 'calendar') {
    const k = 0.125 * u;
    span(k, 1.9, (x, i) => add(x, 0, (i % 2) * -0.7, k));
  }
  return out;
}
