import * as THREE from 'three';
import { clamp } from '../motion';

/** Tela de partículas (Verlet). Cuelga de la fila de arriba, donde cada broche se suelta por separado. */
export class Cloth {
  readonly geo = new THREE.BufferGeometry();
  readonly count: number;
  private p: Float32Array;
  private q: Float32Array; // posición anterior
  private n: Float32Array;
  private dx: number;
  private dy: number;
  private dd: number;
  held: boolean[];
  asleep = true;
  drop = 0; // cuánto le falta bajar cuando vuelve a escena
  grab: { i: number; x: number; y: number } | null = null;

  constructor(readonly w: number, readonly h: number, readonly nx: number, readonly ny: number) {
    this.count = nx * ny;
    this.p = new Float32Array(this.count * 3);
    this.q = new Float32Array(this.count * 3);
    this.n = new Float32Array(this.count * 3);
    this.dx = w / (nx - 1);
    this.dy = h / (ny - 1);
    this.dd = Math.hypot(this.dx, this.dy);
    this.held = Array(nx).fill(true);
    const uv = new Float32Array(this.count * 2);
    const idx: number[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      uv.set([i / (nx - 1), 1 - j / (ny - 1)], k * 2);
      if (i < nx - 1 && j < ny - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
    }
    this.geo.setIndex(idx);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.n, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.reset(0, 0);
  }

  /** Estira la tela plana, `dy` por encima de su lugar; después baja entera, como un telón. */
  reset(dy: number, z: number) {
    this.drop = dy;
    for (let k = 0; k < this.count; k++) {
      const i = k % this.nx, j = (k / this.nx) | 0;
      this.p[k * 3] = (i / (this.nx - 1) - 0.5) * this.w;
      this.p[k * 3 + 1] = this.h / 2 - j * this.dy + dy;
      this.p[k * 3 + 2] = z + Math.sin(i * 0.5) * 0.03;
    }
    this.q.set(this.p);
    this.asleep = false;
  }

  step(dt: number, time: number, z: number, wind: number, hand: { x: number; y: number; vx: number; vy: number; r: number } | null) {
    const { p, q, nx, ny, held } = this;
    const lower = this.drop * (Math.exp(-dt * 5) - 1);
    this.drop += lower;
    if (lower) for (let a = 1; a < p.length; a += 3) { p[a] += lower; q[a] += lower; }
    const loose = held.every((h) => !h);
    const g = loose ? -70 : -15;
    const dt2 = dt * dt;
    let top = -1e9;
    for (let k = 0, a = 0; k < this.count; k++, a += 3) {
      const x = p[a], y = p[a + 1], zz = p[a + 2];
      let fx = 0;
      let fz = (Math.sin(x * 0.55 + time * 1.5 + y * 0.35) + Math.sin(x * 1.25 - time * 2.1 + y * 0.8) * 0.6) * wind + (z - zz) * 3;
      let fy = g;
      if (loose) fz = 9 + Math.sin(x * 0.9 + time * 3) * 8; // cae hacia adelante, ondeando
      if (hand) {
        const d = Math.hypot(x - hand.x, y - hand.y) / hand.r;
        if (d < 1) {
          const f = (1 - d * d) ** 2;
          fz -= f * 46;
          fx += f * hand.vx * 7;
          fy += f * hand.vy * 7;
        }
      }
      p[a] = x + (x - q[a]) * 0.985 + fx * dt2;
      p[a + 1] = y + (y - q[a + 1]) * 0.985 + fy * dt2;
      p[a + 2] = zz + (zz - q[a + 2]) * 0.975 + fz * dt2;
      q[a] = x; q[a + 1] = y; q[a + 2] = zz;
      if (p[a + 1] > top) top = p[a + 1];
    }
    if (loose && top < -this.h * 0.47) this.asleep = true;

    for (let it = 0; it < 5; it++) {
      this.pins(dt, z);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (i < nx - 1) this.link(k, k + 1, this.dx);
        if (j < ny - 1) {
          this.link(k, k + nx, this.dy);
          if (i < nx - 1) this.link(k, k + nx + 1, this.dd);
          if (i > 0) this.link(k, k + nx - 1, this.dd);
        }
      }
    }
    // Cada columna no puede estirarse más que su largo: evita que la tela parezca elástica.
    for (let i = 0; i < nx; i++) if (held[i]) for (let j = 1; j < ny; j++) {
      const a = (j * nx + i) * 3, b = i * 3, max = j * this.dy * 1.015;
      const x = p[a] - p[b], y = p[a + 1] - p[b + 1], zz = p[a + 2] - p[b + 2];
      const d = Math.hypot(x, y, zz);
      if (d > max) { const m = max / d; p[a] = p[b] + x * m; p[a + 1] = p[b + 1] + y * m; p[a + 2] = p[b + 2] + zz * m; }
    }
  }

  private pins(dt: number, z: number) {
    const { p, q, nx } = this;
    const e = 1 - Math.exp(-dt * 1.6); // por iteración: sube rápido pero sin pegar un salto
    for (let i = 0; i < nx; i++) if (this.held[i]) {
      const a = i * 3;
      // Broches un poco más juntos que la tela: hace pliegues.
      const x = (i / (nx - 1) - 0.5) * this.w * 0.985;
      p[a] += (x - p[a]) * e; p[a + 1] += (this.h / 2 + this.drop - p[a + 1]) * e; p[a + 2] += (z - p[a + 2]) * e;
      q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
    }
    if (this.grab) {
      const a = this.grab.i * 3;
      p[a] += (this.grab.x - p[a]) * 0.35; p[a + 1] += (this.grab.y - p[a + 1]) * 0.35; p[a + 2] += (z + 1.6 - p[a + 2]) * 0.35;
    }
  }

  private link(i: number, j: number, rest: number) {
    const p = this.p, a = i * 3, b = j * 3;
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
    const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
    const topA = i < this.nx && this.held[i], topB = j < this.nx && this.held[j];
    if (topA && topB) return;
    const m = ((d - rest) / d) * (topA || topB ? 1 : 0.5);
    if (!topA) { p[a] += x * m; p[a + 1] += y * m; p[a + 2] += z * m; }
    if (!topB) { p[b] -= x * m; p[b + 1] -= y * m; p[b + 2] -= z * m; }
  }

  nearest(x: number, y: number) {
    let best = 0, d = 1e9;
    for (let k = 0; k < this.count; k++) {
      const e = (this.p[k * 3] - x) ** 2 + (this.p[k * 3 + 1] - y) ** 2;
      if (e < d) { d = e; best = k; }
    }
    return best;
  }

  /** Normales por diferencias entre vecinos y subida a la placa. */
  commit() {
    const { p, n, nx, ny } = this;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const l = (j * nx + clamp(i - 1, 0, nx - 1)) * 3, r = (j * nx + clamp(i + 1, 0, nx - 1)) * 3;
      const u = (clamp(j - 1, 0, ny - 1) * nx + i) * 3, d = (clamp(j + 1, 0, ny - 1) * nx + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2];
      const bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      const m = 1 / (Math.hypot(x, y, z) || 1), k = (j * nx + i) * 3;
      n[k] = x * m; n[k + 1] = y * m; n[k + 2] = z * m;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}
