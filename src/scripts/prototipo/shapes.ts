/** Formas de tinta como strings para `clip-path: path()`. Son deterministas: mismo progreso, misma forma. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const f = (n: number) => n.toFixed(1);

/** Mancha con salpicaduras. `r` es el radio medio; el mínimo queda cerca de 0.8 r. */
export function splat(cx: number, cy: number, r: number, seed = 1) {
  const N = 52;
  const pts = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const spike = i % 2 && hash(i + seed) > 0.45 ? 0.15 + hash(i * 3 + seed) * 0.5 : 0;
    const k = 0.86 + hash(i * 7 + seed) * 0.12 + spike;
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const s = mid(pts[N - 1], pts[0]);
  let d = `M${f(s[0])} ${f(s[1])}`;
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % N]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`;
  });
  d += 'Z';
  for (let i = 0; i < 16; i++) {
    const a = hash(i * 5 + seed) * Math.PI * 2;
    const dist = r * (1.25 + hash(i * 11 + seed) * 0.55);
    const q = Math.max(0.5, r * (0.015 + hash(i * 13 + seed) * 0.05));
    const x = cx + Math.cos(a) * dist;
    const y = cy + Math.sin(a) * dist;
    d += `M${f(x - q)} ${f(y)}A${f(q)} ${f(q)} 0 1 1 ${f(x + q)} ${f(y)}A${f(q)} ${f(q)} 0 1 1 ${f(x - q)} ${f(y)}Z`;
  }
  return d;
}

/** Barrido de izquierda a derecha con borde de pincelada. p: 0..1 */
export function brushWipe(w: number, h: number, p: number, seed = 1) {
  const amp = w * 0.13;
  const x = p * (w + amp * 2) - amp;
  const N = 15;
  let d = `M-5 -5L${f(x)} -5`;
  let py = -5;
  for (let i = 0; i <= N; i++) {
    const y = (i / N) * h + (i === N ? 5 : 0);
    const nx = x + (hash(i + seed * 17) - 0.5) * 2 * amp;
    const cy = (py + y) / 2;
    d += `S${f(nx)} ${f(cy)} ${f(x + (hash(i * 3 + seed) - 0.5) * amp)} ${f(y)}`;
    py = y;
  }
  return d + `L-5 ${f(h + 5)}Z`;
}
