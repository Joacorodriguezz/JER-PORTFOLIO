import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, lerp } from '../motion';

/** Tablero apaisado para computadora y vertical para celular. */
export const board = (tall: boolean) => (tall ? { w: 10, d: 12.5 } : { w: 16, d: 10 });
const smooth = (t: number) => t * t * (3 - 2 * t);
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Relieve propio de cada proyecto: altura en un punto. u, v van de 0 a 1; x, z son la posición real. */
export type Relief = (u: number, v: number, x: number, z: number, tall: boolean) => number;

/** Calendario: una grilla de días, cada uno a una altura. */
export const days = (tall: boolean) => (tall ? { cols: 5, rows: 5 } : { cols: 7, rows: 4 });
export const dayHeight = (c: number, r: number) => 0.35 + hash(c * 3.1 + r * 17) * 1.1;
const calendar: Relief = (u, v, _x, _z, tall) => {
  const { cols, rows } = days(tall);
  const c = Math.min(cols - 1, Math.floor(u * cols));
  const r = Math.min(rows - 1, Math.floor(v * rows));
  const fu = Math.abs(u * cols - c - 0.5);
  const fv = Math.abs(v * rows - r - 0.5);
  return fu > 0.45 || fv > 0.45 ? 0 : dayHeight(c, r);
};

/** Dos hileras de dientes torcidos, que la ortodoncia (el scroll) alinea. */
const teeth: Relief = (u, v, _x, _z, tall) => {
  const cols = tall ? 6 : 10;
  const row = v < 0.5 ? 0 : 1;
  const c = Math.min(cols - 1, Math.floor(u * cols));
  const k = c + row * 31;
  const x = (u * cols - c - 0.5) * 2;
  const y = ((v * 2 - row - 0.5) * 2 + (hash(k) - 0.5) * 0.5) / 0.85;
  const turn = (hash(k + 5) - 0.5) * 0.9;
  const rx = (x + y * turn) / 0.94;
  const d = Math.pow(Math.abs(rx), 3.2) + Math.pow(Math.abs(y), 3.2);
  return d > 1 ? 0 : 0.35 + Math.pow(1 - d, 0.45) * (0.9 + hash(k + 9) * 1.1);
};

/** Planta industrial: torres, tanques, un puente de cañerías y bombas. */
const plant: Relief = (_u, _v, x0, z0, tall) => {
  // En vertical, la misma planta girada un cuarto de vuelta.
  const x = tall ? z0 * 1.22 : x0;
  const z = tall ? -x0 * 0.98 : z0;
  const at = (cx: number, cz: number) => Math.hypot(x - cx, z - cz);
  let h = 0;
  for (const [cx, cz, r, top] of [[-5.6, -2.4, 0.95, 4.6], [-3.1, -3.1, 0.7, 3.3], [-1.2, -3.2, 0.5, 2.5]]) {
    const d = at(cx, cz);
    if (d < r) h = Math.max(h, top);
    else if (d < r + 0.42) h = Math.max(h, top * 0.55); // plataforma
  }
  for (const [cx, cz, r] of [[3.1, -2.6, 1.45], [6.2, -2.6, 1.2], [6.2, 0.4, 1.2]]) {
    const d = at(cx, cz);
    if (d < r) h = Math.max(h, 1.35 + Math.sqrt(1 - (d / r) ** 2) * 0.55);
  }
  if (Math.abs(z - 1.1) < 0.95 && x > -6.8 && x < 4.2) {
    const pipe = Math.abs(((z - 1.1 + 0.95) % 0.63) - 0.315) < 0.17;
    const frame = Math.abs(((x + 6.8) % 1.83) - 0.91) < 0.16;
    h = Math.max(h, frame ? 1.9 : pipe ? 1.45 : 0.25);
  }
  for (let i = 0; i < 6; i++) if (Math.abs(x + 5.9 - i * 1.83) < 0.5 && Math.abs(z - 3.3) < 0.42) h = Math.max(h, 0.7);
  return h;
};

/** Terreno con curvas de nivel escalonadas. */
const terrain: Relief = (u, v) => {
  const h =
    1.9 * Math.exp(-((u - 0.68) ** 2 * 14 + (v - 0.36) ** 2 * 11)) +
    1.4 * Math.exp(-((u - 0.27) ** 2 * 22 + (v - 0.62) ** 2 * 13)) +
    0.28 * Math.sin(u * 13 + v * 5) * Math.cos(v * 11);
  return Math.max(0, Math.round((h + 0.25) * 6) / 6);
};

/** Cancha con las líneas marcadas y tribunas escalonadas alrededor. */
export const pitch = (tall: boolean) => (tall ? { a: 4.1, b: 2.75 } : { a: 5.4, b: 2.7 });
const stadium: Relief = (_u, _v, x0, z0, tall) => {
  const { a, b } = pitch(tall);
  const x = Math.abs(tall ? z0 : x0);
  const z = Math.abs(tall ? x0 : z0);
  const out = Math.hypot(Math.max(0, x - a + 0.9), Math.max(0, z - b + 0.9)) - 0.9;
  if (out > 0.45) return 0.5 + Math.min(5, Math.floor((out - 0.45) / 0.34)) * 0.42;
  const on = (d: number) => Math.abs(d) < 0.085;
  const inside = x < a - 0.2 && z < b - 0.2;
  const line =
    (inside && (on(x) || on(Math.hypot(x, z) - 0.95))) ||
    (z < b - 0.12 && on(x - a + 0.2)) || (x < a - 0.12 && on(z - b + 0.2)) ||
    (x > a - 1.35 && x < a - 0.2 && on(z - 1.35)) || (z < 1.35 && on(x - a + 1.35));
  return line ? 0.28 : 0.02;
};

/** Plano de la facultad: cada edificio con su altura. */
const BUILDINGS: [string, number][] = [
  ['M97 80H127V190H97Z', 0.8],
  ['M158 122H210V240H158Z', 1.3],
  ['M218 100H322V140Q270 178 218 140Z', 1.0],
  ['M327 118H385V100H487V182H455V210H437V188H327Z', 1.7],
  ['M100 265L148 250L196 412H150Z', 1.5],
  ['M440 252L488 262L450 412H404Z', 1.5],
  ['M248 296Q300 270 356 296L330 412H275Z', 2.1],
  ['M98 410Q300 398 502 410L496 452Q300 438 104 452Z', 1.8],
];
let campusTest: ((x: number, y: number) => number) | undefined;
const campus: Relief = (u, v) => {
  if (!campusTest) {
    const ctx = document.createElement('canvas').getContext('2d')!;
    const shapes = BUILDINGS.map(([d, h]) => [new Path2D(d), h] as const);
    campusTest = (x, y) => Math.max(0, ...shapes.map(([p, h]) => (ctx.isPointInPath(p, x, y) ? h : 0)));
  }
  return campusTest(78 + u * 444, 62 + v * 408);
};

/** Escalera de años: columnas en computadora, filas en celular. */
const STEPS = [0.3, 0.9, 1.6, 2.4, 3.3];
const years: Relief = (u, v, _x, _z, tall) => STEPS[Math.min(4, Math.floor((tall ? 1 - v : u) * 5))];

/** Un relieve por proyecto: la página lo elige con `data-relief`. */
export const RELIEFS: Record<string, Relief> = { calendar, teeth, plant, terrain, stadium, campus, years };

export interface FieldState {
  /** Escena de salida y de llegada (0 = nombre) y avance entre ambas. */
  from: number;
  to: number;
  t: number;
  /** Cuánto relieve queda en la escena de llegada: 1 = todo, 0 = pantalla plana. */
  relief: number;
  time: number;
  pointer: THREE.Vector3 | null;
}

export function createField(nx: number, nz: number, tall: boolean, nameHeights: Float32Array, reliefs: Relief[], maps: THREE.Texture[]) {
  const { w: WIDTH, d: DEPTH } = board(tall);
  const count = nx * nz;
  const c = WIDTH / nx;
  const geo = new RoundedBoxGeometry(c * 0.985, c * 0.985, c * 0.985, 1, c * 0.07);
  const cell = new Float32Array(count * 2);
  const swap = new THREE.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  const relief = [nameHeights, ...reliefs.map(() => new Float32Array(count))];
  const delay = new Float32Array(count);
  const rnd = new Float32Array(count);
  const edge = new Float32Array(count); // 0 en el borde: ahí el tablero se hunde en el piso
  const push = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const ix = i % nx;
    const iz = Math.floor(i / nx);
    const u = (ix + 0.5) / nx;
    const v = (iz + 0.5) / nz;
    cell[i * 2] = ix;
    cell[i * 2 + 1] = iz;
    rnd[i] = hash(i);
    delay[i] = u * 0.72 + v * 0.18 + rnd[i] * 0.1;
    edge[i] = smooth(clamp(Math.min(u, 1 - u) / 0.1)) * smooth(clamp(Math.min(v, 1 - v) / 0.12));
    reliefs.forEach((f, k) => (relief[k + 1][i] = f(u, v, (u - 0.5) * WIDTH, (v - 0.5) * DEPTH, tall)));
  }
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  geo.setAttribute('aSwap', swap);

  const uniforms = { mapA: { value: maps[0] }, mapB: { value: maps[1] }, grid: { value: new THREE.Vector2(nx, nz) }, size: { value: c } };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aCell; attribute float aSwap; uniform vec2 grid; uniform float size;
        varying vec2 vTile; varying vec2 vMid; varying float vTop; varying float vSwap;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTile = (aCell + clamp(position.xz / size + .5, 0., 1.)) / grid; vTile.y = 1. - vTile.y;
        vMid = (aCell + .5) / grid; vMid.y = 1. - vMid.y;
        vTop = step(.35, abs(normal.y)); vSwap = aSwap;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D mapA; uniform sampler2D mapB; varying vec2 vTile; varying vec2 vMid; varying float vTop; varying float vSwap;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = mix(vMid, vTile, step(.5, vTop));
        diffuseColor.rgb = mix(texture2D(mapA, q).rgb, texture2D(mapB, q).rgb, step(.5, vSwap));`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const SLAB = 0.3; // alto de la pantalla ya armada
  const m = mesh.instanceMatrix.array as Float32Array;

  function update(s: FieldState, dt: number) {
    uniforms.mapA.value = maps[s.from];
    uniforms.mapB.value = maps[s.to];
    const A = relief[s.from];
    const B = relief[s.to];
    const kp = 1 - Math.exp(-dt * 7);
    const calm = s.to > 0 && s.t >= 1 ? lerp(0.45, 1, s.relief) : 1;
    for (let i = 0; i < count; i++) {
      const x = (cell[i * 2] + 0.5) * c - WIDTH / 2;
      const z = (cell[i * 2 + 1] + 0.5) * c - DEPTH / 2;
      const t = s.to === s.from ? 0 : clamp((s.t * 1.55 - delay[i]) / 0.55);
      const e = smooth(t);
      // Reposo: el nombre respira con una ola suave; una pantalla es una losa plana.
      const ha = s.from === 0 ? A[i] + (0.05 * Math.sin(x * 0.7 + z * 0.5 + s.time * 1.3) + 0.12) * edge[i] - 0.06 : SLAB;
      const hb = s.to === 0 ? A[i] : SLAB + B[i] * s.relief;
      const air = Math.sin(Math.PI * t);
      let top = lerp(ha, hb, e) + air * (1.6 + rnd[i] * 2.6);
      // El cursor levanta los bloques que toca, y tardan en volver.
      let target = 0;
      if (s.pointer) {
        const d2 = (x - s.pointer.x) ** 2 + (z - s.pointer.z) ** 2;
        if (d2 < 9) target = Math.exp(-d2 * 0.9) * (0.75 + rnd[i] * 0.6) * calm;
      }
      push[i] += (target - push[i]) * (target > push[i] ? kp * 1.6 : kp * 0.45);
      top += push[i];

      const ang = t <= 0 || t >= 1 ? 0 : (t < 0.5 ? e : e - 1) * Math.PI;
      const tall = lerp((top + 0.25) / c, 1, clamp(air * 3));
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const o = i * 16;
      // Giro sobre el eje Z, con escala en Y para que la columna llegue al piso.
      m[o] = cs; m[o + 1] = sn; m[o + 2] = 0; m[o + 3] = 0;
      m[o + 4] = -sn * tall; m[o + 5] = cs * tall; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = 0; m[o + 9] = 0; m[o + 10] = 1; m[o + 11] = 0;
      m[o + 12] = x; m[o + 13] = top - (tall * c) / 2; m[o + 14] = z; m[o + 15] = 1;
      (swap.array as Float32Array)[i] = t >= 0.5 ? 1 : 0;
    }
    mesh.instanceMatrix.needsUpdate = true;
    swap.needsUpdate = true;
  }
  return { mesh, update, slab: SLAB };
}

/** Pinta los años sobre la escalera. */
export function drawYears(tall: boolean, ink: string) {
  const cv = document.createElement('canvas');
  const W = (cv.width = tall ? 1000 : 1600);
  const H = (cv.height = tall ? 1250 : 1000);
  const x = cv.getContext('2d')!;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  ['#4fd6ca', '#f0803a', '#d9e34c', '#ff9fc0', '#f7a80d'].forEach((color, i) => {
    x.fillStyle = color;
    if (tall) x.fillRect(0, H - (i + 1) * (H / 5), W, H / 5);
    else x.fillRect(i * (W / 5), 0, W / 5, H);
    x.fillStyle = ink;
    if (tall) {
      x.font = '900 230px "Archivo Variable"';
      x.fillText(String(2022 + i), W / 2, H - (i + 0.5) * (H / 5) + 12);
    } else {
      x.font = '900 245px "Archivo Variable"';
      x.fillText('20', (i + 0.5) * (W / 5), 610);
      x.fillText(String(22 + i), (i + 0.5) * (W / 5), 830);
    }
  });
  return cv;
}

/** Dibuja el nombre y devuelve la textura y la altura de cada bloque. */
export function drawName(nx: number, nz: number, tall: boolean, ground: string, ink: string) {
  const cv = document.createElement('canvas');
  const CW = tall ? 1000 : 1600;
  const CH = tall ? 1250 : 1000;
  cv.width = CW;
  cv.height = CH;
  const x = cv.getContext('2d', { willReadFrequently: true })!;
  const paint = (bg: string, fg: string) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, CW, CH);
    x.fillStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    // En vertical usa la letra condensada: así entra más alta y llena la pantalla.
    const face = tall ? '900 extra-condensed' : '900';
    for (const [word, y] of tall ? ([['Joaquín', 560], ['Rodríguez', 930]] as const) : ([['Joaquín', 425], ['Rodríguez', 790]] as const)) {
      x.font = `${face} 300px "Archivo Variable"`;
      const size = Math.min(tall ? 440 : 390, (300 * CW * 0.95) / x.measureText(word).width);
      x.font = `${face} ${size}px "Archivo Variable"`;
      x.fillText(word, CW / 2, y);
    }
  };
  paint('#000', '#fff');
  const small = document.createElement('canvas');
  small.width = nx;
  small.height = nz;
  const s = small.getContext('2d')!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(cv, 0, 0, nx, nz);
  const px = s.getImageData(0, 0, nx, nz).data;
  const heights = new Float32Array(nx * nz);
  for (let i = 0; i < heights.length; i++) heights[i] = px[i * 4] > 105 ? 0.85 : 0;
  // El color va por bloque, así la letra y su relieve coinciden justo.
  const tex = document.createElement('canvas');
  tex.width = nx * 4;
  tex.height = nz * 4;
  const t = tex.getContext('2d')!;
  for (let i = 0; i < heights.length; i++) {
    t.fillStyle = heights[i] ? ink : ground;
    t.fillRect((i % nx) * 4, Math.floor(i / nx) * 4, 4, 4);
  }
  return { canvas: tex, heights };
}
