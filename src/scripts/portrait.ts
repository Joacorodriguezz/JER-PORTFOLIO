import gsap from 'gsap';
import { clamp, lerp, rand, reduced } from './motion';

// Recorrido de la pupila en unidades del viewBox (2048). Arriba casi no hay: la tapa el párpado.
const RX = 24;
const RY_DOWN = 7;
const RY_UP = 4;

type Pt = { x: number; y: number };
type Eye = {
  id: 'a' | 'b';
  root: SVGGElement;
  move: SVGGElement;
  rect: SVGRectElement;
  lash: SVGPathElement;
  pos: Pt;
  blink: number; // 0 abierto .. 1 cerrado
};

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Retrato vivo: ojos que siguen al cursor (con inercia), parpadeo, cejas, inclinación de
 * cabeza, guiño (click) y sonrisa (doble click). Sirve para el hero y el retrato chico.
 */
export function mountPortrait(wrap: HTMLElement, opts: { tilt?: boolean; scrollLook?: boolean } = {}) {
  const svg = wrap.querySelector<SVGSVGElement>('svg[data-portrait]')!;
  const eyes: Eye[] = [...svg.querySelectorAll<SVGGElement>('.eye')].map((root) => ({
    id: root.dataset.eye as 'a' | 'b',
    root,
    move: root.querySelector<SVGGElement>('.pupil-move')!,
    rect: blinkRect(svg, root),
    lash: root.querySelector<SVGPathElement>('.lash')!,
    pos: { x: 0, y: 0 },
    blink: 0,
  }));
  const brows = [...svg.querySelectorAll<SVGPathElement>('.brow')];
  const mouth = svg.querySelector<SVGPathElement>('.mouth')!;
  const api = { wink: () => {}, smile: () => {}, blink: () => {} };

  if (reduced) return api; // retrato quieto

  // ---- Boca: puntos del path para poder deformarla en la sonrisa ----
  const mouthPts = [...mouth.getAttribute('d')!.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]]);
  const mx = mouthPts.map((p) => p[0]);
  const mcx = (Math.min(...mx) + Math.max(...mx)) / 2;
  const mhw = (Math.max(...mx) - Math.min(...mx)) / 2;
  const mouthD0 = mouth.getAttribute('d')!;
  let mouthDrawn = 0;
  function drawMouth(s: number) {
    if (Math.abs(s - mouthDrawn) < 0.002) return;
    mouthDrawn = s;
    if (s <= 0.002) return mouth.setAttribute('d', mouthD0);
    mouth.setAttribute(
      'd',
      'M' + mouthPts.map(([x, y]) => `${x},${(y - s * (24 * ((x - mcx) / mhw) ** 2 - 6)).toFixed(1)}`).join(' L') + ' Z',
    );
  }

  // ---- Estado ----
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 }).observe(wrap);

  const now = () => performance.now();
  let gaze: Pt | null = null; // punto de pantalla al que se mira; null = al frente
  let lastActivity = now();
  let wanderAt = 0;
  let pointerIn = true;
  let scrollLook = 0;
  let smileTarget = 0;
  let smile = 0;
  let winkUntil = 0;
  let winkStart = 0;
  let winkBrow = 0;
  const head = { rx: 0, ry: 0, rz: 0, x: 0, y: 0 };
  const headT = { rx: 0, ry: 0, rz: 0, x: 0, y: 0 };
  let nearness = 0;

  function setGaze(x: number, y: number) {
    gaze = { x, y };
    lastActivity = now();
    pointerIn = true;
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      setGaze(e.clientX, e.clientY);
      if (opts.tilt !== false) {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        Object.assign(headT, { ry: nx * 6, rx: -ny * 4, rz: nx * 1.6, x: nx * 10, y: ny * 6 });
      }
    },
    { passive: true },
  );
  window.addEventListener('pointerdown', (e) => setGaze(e.clientX, e.clientY), { passive: true });
  // Si el mouse sale de la ventana, mira al frente.
  document.documentElement.addEventListener('mouseleave', () => {
    gaze = null;
    pointerIn = false;
    lastActivity = now();
    Object.assign(headT, { rx: 0, ry: 0, rz: 0, x: 0, y: 0 });
  });

  if (opts.scrollLook) {
    const onScroll = () => {
      const h = wrap.closest('section')?.clientHeight ?? window.innerHeight;
      scrollLook = clamp(window.scrollY / (h * 0.55));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Giroscopio: solo si el navegador lo da sin pedir permiso.
  const DOE = (window as any).DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission !== 'function') {
    let last: number | null = null;
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (last !== null && Math.abs(e.gamma - last) < 2.5) return;
      last = e.gamma;
      setGaze(window.innerWidth / 2 + (e.gamma / 30) * (window.innerWidth / 2), window.innerHeight / 2 + ((e.beta - 50) / 30) * (window.innerHeight / 2));
    });
  }

  // ---- Parpadeo ----
  let nextBlink = now() + rand(3000, 6000);
  const blinks: { t0: number; dur: number }[] = [];
  function blink() {
    blinks.push({ t0: now(), dur: 150 });
  }
  function scheduleBlink() {
    nextBlink = now() + rand(3000, 6000);
    if (Math.random() < 0.22) blinks.push({ t0: now() + 230, dur: 150 });
  }

  // ---- Interacciones ----
  function wink() {
    if (now() < winkUntil) return;
    winkStart = now();
    winkUntil = winkStart + 90 + 520 + 160;
  }
  function doSmile() {
    smileTarget = 1;
    gaze = null; // mira al espectador
    lastActivity = now() + 1500;
    window.setTimeout(() => (smileTarget = 0), 1600);
  }
  wrap.addEventListener('click', (e) => {
    if (e.detail >= 2) doSmile();
    else wink();
  });

  // ---- Bucle ----
  let prev = now();
  const rects = eyes.map(() => ({ x: 0, y: 0 }));

  function frame() {
    if (!visible) return;
    const t = now();
    const dt = Math.min(0.05, (t - prev) / 1000);
    prev = t;
    const k = 1 - Math.exp(-dt * 11); // inercia de las pupilas

    // Mouse quieto 4 s -> la mirada pasea sola.
    if (t - lastActivity > 4000 && pointerIn) {
      if (t > wanderAt) {
        gaze = { x: rand(0.1, 0.9) * window.innerWidth, y: rand(0.1, 0.85) * window.innerHeight };
        wanderAt = t + rand(1300, 3000);
      }
    }

    // Cara: centro en pantalla (para cejas y para qué tan cerca está el cursor).
    const fr = svg.getBoundingClientRect();
    const fx = fr.left + fr.width * 0.5;
    const fy = fr.top + fr.height * 0.42;
    if (gaze && pointerIn) {
      const dist = Math.hypot(gaze.x - fx, gaze.y - fy);
      nearness = lerp(nearness, clamp(1 - dist / (Math.min(window.innerWidth, window.innerHeight) * 0.6)), k * 0.6);
    } else nearness = lerp(nearness, 0, k * 0.6);

    // Parpadeo y guiño
    if (t > nextBlink) {
      blink();
      scheduleBlink();
    }
    let blinkAmt = 0;
    for (let i = blinks.length - 1; i >= 0; i--) {
      const b = blinks[i];
      const u = (t - b.t0) / b.dur;
      if (u < 0) continue;
      if (u >= 1) {
        blinks.splice(i, 1);
        continue;
      }
      blinkAmt = Math.max(blinkAmt, u < 0.45 ? ease(u / 0.45) : ease(1 - (u - 0.45) / 0.55));
    }
    let winkAmt = 0;
    if (t < winkUntil) {
      const u = t - winkStart;
      winkAmt = u < 90 ? ease(u / 90) : u < 610 ? 1 : ease(1 - (u - 610) / 160);
    }
    winkBrow = lerp(winkBrow, winkAmt, k * 1.4);

    // Ojos
    eyes.forEach((eye, i) => {
      const r = eye.root.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      let tx = 0;
      let ty = 0;
      if (gaze) {
        const dx = gaze.x - ex;
        const dy = gaze.y - ey;
        const dist = Math.hypot(dx, dy) || 1;
        const m = clamp(dist / (Math.min(window.innerWidth, window.innerHeight) * 0.4));
        tx = (dx / dist) * m * RX;
        ty = (dy / dist) * m * (dy > 0 ? RY_DOWN : RY_UP);
      }
      tx = lerp(tx, 0, scrollLook);
      ty = lerp(ty, RY_DOWN, scrollLook);
      eye.pos.x += (tx - eye.pos.x) * k;
      eye.pos.y += (ty - eye.pos.y) * k;
      eye.move.setAttribute('transform', `translate(${eye.pos.x.toFixed(2)} ${eye.pos.y.toFixed(2)})`);

      const closed = Math.max(blinkAmt, eye.id === 'b' ? winkAmt : 0);
      // El párpado baja desde arriba: la pupila se recorta de arriba hacia abajo.
      const lid = lerp(-120, 64, closed);
      eye.rect.setAttribute('y', lid.toFixed(1));
      eye.lash.setAttribute('transform', `translate(0 ${clamp(lid, -40, 24).toFixed(1)})`);
      eye.lash.setAttribute('opacity', String(clamp((closed - 0.25) / 0.5)));
      rects[i].x = ex;
      rects[i].y = ey;
    });

    // Cejas: suben un poco cuando el cursor se acerca; la derecha sube más en el guiño.
    brows.forEach((b) => {
      const isB = b.dataset.brow === 'b';
      const y = -nearness * 9 - (isB ? winkBrow * 16 : winkBrow * 3) - smile * 5;
      b.setAttribute('transform', `translate(0 ${y.toFixed(2)})`);
    });

    // Boca (sonrisa)
    smile += (smileTarget - smile) * (1 - Math.exp(-dt * 9));
    drawMouth(smile);

    // Cabeza
    if (opts.tilt !== false) {
      const kh = 1 - Math.exp(-dt * 5);
      for (const key of ['rx', 'ry', 'rz', 'x', 'y'] as const) head[key] += (headT[key] - head[key]) * kh;
      const wz = winkBrow * -2.2;
      svg.style.transform = `perspective(1000px) translate(${head.x.toFixed(1)}px,${head.y.toFixed(1)}px) rotateX(${head.rx.toFixed(2)}deg) rotateY(${head.ry.toFixed(2)}deg) rotate(${(head.rz + wz).toFixed(2)}deg)`;
    }
  }
  gsap.ticker.add(frame);

  api.wink = wink;
  api.smile = doSmile;
  api.blink = blink;
  return api;
}

/** Rect del clipPath de parpadeo de este ojo (el id lleva el uid de la instancia). */
function blinkRect(svg: SVGSVGElement, root: Element): SVGRectElement {
  const g = root.querySelector('.pupil-move')!.parentElement!;
  const id = g.getAttribute('clip-path')!.match(/#([^)]+)\)/)![1];
  return svg.querySelector<SVGRectElement>(`#${id} .blink-rect`)!;
}
