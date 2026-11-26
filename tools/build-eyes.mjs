// Mide los ojos del retrato renderizándolo y escribe src/data/eyes.ts.
// Uso: node tools/build-eyes.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const svg = fs.readFileSync('src/assets/retrato.svg', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const result = await page.evaluate(async (svgText) => {
  const img = new Image();
  img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svgText);
  await img.decode();
  const N = 2048;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const data = ctx.getImageData(0, 0, N, N).data;
  const black = (x, y) => data[(y * N + x) * 4] < 128;

  function measure(gx, gy) {
    // 1. componente negra (párpado + pupila) por inundación desde el centro estimado
    const x0 = gx - 110, x1 = gx + 110, y0 = gy - 80, y1 = gy + 90;
    const comp = new Set();
    const stack = [[gx, gy]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const k = y * N + x;
      if (comp.has(k) || !black(x, y)) continue;
      comp.add(k);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    // 2. columnas de la pupila: las que tienen negro bien por debajo del centro, cerca del centro
    const px = [];
    for (let x = gx - 45; x <= gx + 45; x++) {
      let n = 0;
      for (let y = gy + 14; y <= gy + 60; y++) if (comp.has(y * N + x)) n++;
      if (n > 3) px.push(x);
    }
    const p0 = Math.min(...px), p1 = Math.max(...px);
    // 3. borde inferior del párpado en las columnas fuera de la pupila
    const pts = [];
    for (let x = gx - 64; x <= gx + 64; x++) {
      if (x >= p0 - 4 && x <= p1 + 4) continue;
      let lo = -1;
      for (let y = y0; y <= y1; y++) if (comp.has(y * N + x)) lo = y;
      // el párpado está arriba del centro: ignorar columnas sin negro sobre gy
      if (lo >= 0 && lo < gy + 4) pts.push([x, lo]);
    }
    // ajuste cuadrático por mínimos cuadrados
    const n = pts.length;
    let S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    for (const [x, y] of pts) {
      const u = x - gx;
      for (let i = 0; i < 5; i++) S[i] += u ** i;
      for (let i = 0; i < 3; i++) T[i] += y * u ** i;
    }
    const A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(A);
    const sol = [0, 1, 2].map((c) => det(A.map((row, r) => row.map((v, cc) => (cc === c ? T[r] : v)))) / D);
    const edge = (x) => sol[0] + sol[1] * (x - gx) + sol[2] * (x - gx) ** 2;
    let maxRes = 0;
    for (const [x, y] of pts) maxRes = Math.max(maxRes, Math.abs(edge(x) - y));
    // 4. columnas reales de la pupila (ya con el borde del párpado ajustado) y sus píxeles
    let q0 = 1e9, q1 = -1;
    for (let x = gx - 50; x <= gx + 50; x++) {
      let hit = false;
      for (let y = Math.ceil(edge(x) + 8); y <= y1; y++) if (comp.has(y * N + x)) { hit = true; break; }
      if (hit) { q0 = Math.min(q0, x); q1 = Math.max(q1, x); }
    }
    const M = new Set(); // cubre la pupila original sin tocar el párpado
    const P = new Set(); // pupila propia: sube un poco más para quedar pegada al párpado
    for (let x = q0; x <= q1; x++)
      for (let y = y0; y <= y1; y++) {
        if (!comp.has(y * N + x)) continue;
        if (y > edge(x) + 3) M.add(y * N + x);
        if (y > edge(x) - 2) P.add(y * N + x);
      }
    let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1;
    for (const k of M) { const x = k % N, y = (k / N) | 0; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
    const cx = Math.round((bx0 + bx1) / 2), cy = Math.round((by0 + by1) / 2);
    const toPath = (set) => {
      const rows = [];
      let ax0 = 1e9, ax1 = -1, ay0 = 1e9, ay1 = -1;
      for (const k of set) { const x = k % N, y = (k / N) | 0; ax0 = Math.min(ax0, x); ax1 = Math.max(ax1, x); ay0 = Math.min(ay0, y); ay1 = Math.max(ay1, y); }
      for (let y = ay0; y <= ay1; y++) {
        let x = ax0 - 1;
        while (x <= ax1 + 1) {
          if (set.has(y * N + x)) { let st = x; while (set.has(y * N + x + 1)) x++; rows.push([y, st, x + 1]); }
          x++;
        }
      }
      const rects = [];
      for (const [y, a, b] of rows) {
        const last = rects.find((r) => r.a === a && r.b === b && r.y + r.h === y);
        if (last) last.h++; else rects.push({ y, a, b, h: 1 });
      }
      return rects.map((r) => `M${r.a - cx} ${r.y - cy}h${r.b - r.a}v${r.h}h${-(r.b - r.a)}z`).join('');
    };
    const shape = toPath(P);
    const cover = toPath(M);
    // 6. recorte de movimiento: debajo del borde del párpado
    const pts2 = [];
    for (let u = -66; u <= 66; u += 6) pts2.push(`${u} ${(edge(cx + u) - cy - 1).toFixed(1)}`);
    const clip = `M${pts2.join('L')}L66 80L-66 80Z`;
    return { cx, cy, w: bx1 - bx0 + 1, h: by1 - by0 + 1, p0: q0, p1: q1, edgeAtCenter: edge(cx), maxRes, nPts: n, shape, cover, clip, count: M.size };
  }
  return { a: measure(861, 857), b: measure(1150, 852) };
}, svg);
await browser.close();

for (const k of ['a', 'b']) {
  const r = result[k];
  console.log(k, { cx: r.cx, cy: r.cy, w: r.w, h: r.h, pupilCols: [r.p0, r.p1], lidEdgeAtCenter: Math.round(r.edgeAtCenter), fitResidualMax: +r.maxRes.toFixed(1), samples: r.nPts, px: r.count });
}
const out = `// Generado por tools/build-eyes.mjs a partir del render de src/assets/retrato.svg. No editar a mano.
export interface EyeShape {
  id: 'a' | 'b';
  cx: number;
  cy: number;
  /** Silueta exacta de la pupila original (con su brillo), relativa al centro. */
  shape: string;
  /** Misma silueta sin la franja pegada al párpado: sirve para taparla en blanco. */
  cover: string;
  /** Zona bajo el párpado donde la pupila puede moverse, relativa al centro. */
  clip: string;
}
export const eyeShapes: EyeShape[] = ${JSON.stringify(['a', 'b'].map((k) => ({ id: k, cx: result[k].cx, cy: result[k].cy, shape: result[k].shape, cover: result[k].cover, clip: result[k].clip })), null, 2)};
`;
fs.writeFileSync('src/data/eyes.ts', out);
console.log('escrito src/data/eyes.ts', out.length, 'bytes');
