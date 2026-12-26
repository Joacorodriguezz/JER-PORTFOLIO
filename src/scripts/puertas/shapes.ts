import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import glyphs from './glyphs.json';

/** Letras de Archivo Black trazadas una sola vez: listas de puntos [x, y, x, y…] por contorno, 1000 por em. */
type Set = Record<string, number[][]>;
const CAP = 689;
export type Glyph = { outer: THREE.Vector2[][]; inner: THREE.Vector2[][]; w: number; door: THREE.Vector2 };

const inside = (p: THREE.Vector2, poly: THREE.Vector2[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    if (poly[i].y > p.y !== poly[j].y > p.y && p.x < ((poly[j].x - poly[i].x) * (p.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x) c = !c;
  return c;
};

/** Letra de alto `h`, centrada en x=0 y con la base en y=0. `door` es el punto más ancho, por donde pasa la cámara. */
export function glyph(ch: string, condensed: boolean, h: number, stretch = 1): Glyph {
  const raw = (glyphs as Record<string, Set>)[condensed ? 'tall' : 'wide'][ch];
  const ky = h / CAP, kx = ky / stretch;
  const xs = raw.flatMap((c) => c.filter((_, i) => i % 2 === 0));
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const loops = raw.map((c) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < c.length; i += 2) pts.push(new THREE.Vector2((c[i] - mid) * kx, c[i + 1] * ky));
    return pts;
  });
  const isInner = (l: THREE.Vector2[]) => loops.some((o) => o !== l && inside(l[0], o));
  const outer = loops.filter((l) => !isInner(l)), inner = loops.filter(isInner);
  const w = (Math.max(...xs) - Math.min(...xs)) * kx;
  let door = new THREE.Vector2(0, h / 2), best = -1e9;
  const p = new THREE.Vector2();
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
    p.set((i / 40 - 0.5) * w, (j / 40) * h);
    if (!outer.some((o) => inside(p, o)) || inner.some((o) => inside(p, o))) continue;
    const near = Math.sqrt(Math.min(...loops.flat().map((q) => q.distanceToSquared(p))));
    const score = near - 0.06 * Math.hypot(p.x, p.y - h / 2);
    if (score > best) { best = score; door = p.clone(); }
  }
  return { outer, inner, w, door };
}

export const move = (pts: THREE.Vector2[], x: number, y: number) => pts.map((p) => new THREE.Vector2(p.x + x, p.y + y));

/** Pared con letras caladas. El frente mira hacia +z y queda en z=0. Los centros de O, A y Q quedan flotando. */
export function wall(w: number, h: number, holes: THREE.Vector2[][], islands: THREE.Vector2[][], thick: number, front: THREE.Material, side: THREE.Material) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, -h / 2), new THREE.Vector2(w / 2, -h / 2), new THREE.Vector2(w / 2, h / 2), new THREE.Vector2(-w / 2, h / 2)]);
  s.holes.push(...holes.map((o) => new THREE.Path(o)));
  // Normales suavizadas: las curvas de las letras se ven redondas y las esquinas siguen filosas.
  const geo = toCreasedNormals(new THREE.ExtrudeGeometry([s, ...islands.map((i) => new THREE.Shape(i))], { depth: thick, bevelEnabled: false }), 0.6);
  geo.translate(0, 0, -thick);
  const mesh = new THREE.Mesh(geo, [front, side]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const extrude = (s: THREE.Shape, depth = 0.34, bevel = 0.09) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 18 });
  g.center();
  return g;
};
const star = (n: number, f: (i: number) => [number, number]) => new THREE.Shape(Array.from({ length: n }, (_, i) => new THREE.Vector2(...f(i))));

/** Objetos que flotan en cada sala, uno por proyecto. Miden cerca de 1 unidad. */
export const PROPS: Record<string, () => THREE.BufferGeometry> = {
  teeth() {
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0.2);
    s.bezierCurveTo(-0.45, 0.62, -0.16, 0.6, 0, 0.46);
    s.bezierCurveTo(0.16, 0.6, 0.45, 0.62, 0.42, 0.2);
    s.bezierCurveTo(0.4, -0.1, 0.32, -0.6, 0.2, -0.6);
    s.bezierCurveTo(0.08, -0.6, 0.12, -0.16, 0, -0.16);
    s.bezierCurveTo(-0.12, -0.16, -0.08, -0.6, -0.2, -0.6);
    s.bezierCurveTo(-0.32, -0.6, -0.4, -0.1, -0.42, 0.2);
    return extrude(s, 0.3, 0.12);
  },
  plant() { // engranaje
    const teeth = 9;
    const s = star(teeth * 4, (i) => { const a = ((i + 0.5) / (teeth * 4)) * Math.PI * 2, r = i % 4 < 2 ? 0.58 : 0.42; return [Math.cos(a) * r, Math.sin(a) * r]; });
    s.holes.push(new THREE.Path().absarc(0, 0, 0.17, 0, Math.PI * 2, true));
    // Centrado en su eje, no en su caja: si no, gira descentrado y no encastra.
    return new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 18 }).translate(0, 0, -0.12);
  },
  terrain() { // marcador de mapa
    const s = new THREE.Shape();
    s.moveTo(0, -0.62);
    s.bezierCurveTo(-0.1, -0.35, -0.42, -0.1, -0.42, 0.2);
    s.absarc(0, 0.2, 0.42, Math.PI, 0, true);
    s.bezierCurveTo(0.42, -0.1, 0.1, -0.35, 0, -0.62);
    s.holes.push(new THREE.Path().absarc(0, 0.2, 0.16, 0, Math.PI * 2, true));
    return extrude(s, 0.26, 0.06);
  },
  stadium() { // camiseta
    const p = [[-0.3, -0.55], [0.3, -0.55], [0.3, 0.12], [0.46, 0], [0.64, 0.26], [0.32, 0.52], [0.14, 0.52], [0, 0.4], [-0.14, 0.52], [-0.32, 0.52], [-0.64, 0.26], [-0.46, 0], [-0.3, 0.12]];
    return extrude(star(p.length, (i) => p[i] as [number, number]), 0.14, 0.07);
  },
  campus() { // cruz
    const a = 0.17, b = 0.5, p = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
    return extrude(star(p.length, (i) => p[i] as [number, number]), 0.24, 0.07);
  },
  contact() { // globo de mensaje
    const s = new THREE.Shape();
    s.moveTo(-0.2, -0.3);
    s.lineTo(-0.42, -0.62);
    s.lineTo(-0.46, -0.22);
    s.absarc(-0.3, 0.1, 0.34, Math.PI * 1.25, Math.PI * 0.5, true);
    s.lineTo(0.3, 0.44);
    s.absarc(0.3, 0.07, 0.37, Math.PI * 0.5, -Math.PI * 0.5, true);
    return extrude(s, 0.22, 0.07);
  },
};
