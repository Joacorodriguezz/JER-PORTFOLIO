import gsap from 'gsap';
import { initSmooth, scrollToY } from '../smooth';
import { mountPortrait } from '../portrait';
import { clamp, lerp, reduced } from '../motion';
import { createInk } from './ink';
import { brushWipe, splat } from './shapes';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
/** Progreso suave de `s` entre a y b. */
const seg = (s: number, a: number, b: number) => {
  const t = clamp((s - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Guion, en alturas de pantalla.
const T = {
  full: [0.05, 0.55],
  drip: [0.4, 0.75],
  fall: [0.75, 0.95],
  red: [0.95, 1.6],
  paper: [1.08, 1.8],
  draw: [1.2, 2.1],
  wipes: [[2.4, 2.95], [3.5, 4.05], [4.7, 5.25]],
  flood: [4.85, 5.6],
} as const;

initSmooth();
const face = $('[data-face]');
const portrait = mountPortrait(face, { tilt: false });
if (reduced) $('[data-cover]').remove();
else start();

function start() {
  const track = $('[data-track]');
  const hero = $('[data-hero]');
  const cover = $<HTMLCanvasElement>('[data-cover]');
  const status = $('[data-status]');
  const drop = $<SVGPathElement>('[data-drop] path');
  const red = $('[data-red]');
  const project = $('[data-project]');
  const flood = $('[data-flood]');
  const frame = $('[data-frame]');
  const inks = $$('[data-ink]');
  const layers = $$('[data-layer]');
  const steps = $$('[data-step]');
  const links = $('[data-links]');
  const note = $('[data-note]');
  const boil = $<SVGGElement>('[data-boil]');
  const strokes = [...boil.children] as SVGGeometryElement[];
  strokes.forEach((p) => {
    p.setAttribute('pathLength', '1');
    p.style.strokeDasharray = '1.01';
  });

  const chars = splitTitle($('[data-title]'));
  const ink = createInk(cover, face.querySelector('svg')!);
  if (!ink) cover.remove();

  // ---- Pincel ----
  const brush = (cx: number, cy: number) => {
    const r = cover.getBoundingClientRect();
    ink?.stamp((cx - r.left) / r.width, (cy - r.top) / r.height, 0.085);
  };
  let lx = 0, ly = 0;
  hero.addEventListener('pointermove', (e) => {
    const d = Math.hypot(e.clientX - lx, e.clientY - ly);
    if (d < 14) return;
    // Interpola para que un gesto rápido no deje puntos sueltos.
    const n = d > 400 ? 1 : Math.ceil(d / 34);
    for (let i = 1; i <= n; i++) brush(lerp(lx, e.clientX, n === 1 ? 1 : i / n), lerp(ly, e.clientY, n === 1 ? 1 : i / n));
    lx = e.clientX;
    ly = e.clientY;
  });
  hero.addEventListener('pointerdown', (e) => brush(e.clientX, e.clientY));

  // ---- Entrada: una pincelada sola termina la mitad izquierda ----
  const intro = { p: 0 };
  let painted = 0;
  const PASSES = 9;
  gsap.to(intro, {
    p: 1,
    duration: 2.1,
    delay: 0.5,
    ease: 'power1.inOut',
    onUpdate() {
      const total = PASSES * 9;
      for (; painted < intro.p * total; painted++) {
        const row = Math.floor(painted / 9);
        const k = (painted % 9) / 8;
        const v = 0.04 + (row / (PASSES - 1)) * 0.92;
        ink?.stamp(lerp(0.02, 0.44, row % 2 ? 1 - k : k), v + k * 0.04, 0.1);
      }
    },
  });

  // ---- Medidas ----
  let W = 0, H = 0, fw = 0, fh = 0, chin = { x: 0, y: 0 }, fc = { x: 0, y: 0 };
  function measure() {
    W = hero.clientWidth;
    H = hero.clientHeight;
    fw = frame.clientWidth;
    fh = frame.clientHeight;
    chin = { x: face.offsetLeft + (1072 / 2048) * face.offsetWidth, y: face.offsetTop + (1296 / 2048) * face.offsetHeight };
    fc = { x: frame.offsetLeft + fw / 2, y: frame.offsetTop + fh / 2 };
    lastS = -1;
  }
  let lastS = -1;
  new ResizeObserver(measure).observe(hero);
  measure();

  const clip = (e: HTMLElement | SVGElement, d: string | null) => {
    e.style.clipPath = d === null ? 'none' : `path("${d}")`;
  };
  /** Mancha que crece hasta tapar toda la pantalla. */
  const grow = (e: HTMLElement, p: number, x: number, y: number, seed: number) => {
    e.style.visibility = p > 0 ? 'visible' : 'hidden';
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.25;
    clip(e, p >= 1 ? null : splat(x, y, R * p * p, seed));
  };

  function render(s: number) {
    const hit = { x: chin.x, y: Math.min(H * 0.86, chin.y + H * 0.24) };
    // Gota: se forma en la barbilla y cae
    const k = seg(s, ...T.drip);
    const v = clamp((s - T.fall[0]) / (T.fall[1] - T.fall[0]));
    const r = Math.min(W, H) * 0.026 * k;
    const y = lerp(chin.y + r * 1.6, hit.y, v * v);
    const tail = r * (2.2 + v * 2);
    drop.setAttribute('d', k > 0 && s < T.fall[1] + 0.03
      ? `M${chin.x} ${y - tail}C${chin.x + r * 0.2} ${y - r * 1.3} ${chin.x + r} ${y - r * 0.8} ${chin.x + r} ${y}A${r} ${r} 0 0 1 ${chin.x - r} ${y}C${chin.x - r} ${y - r * 0.8} ${chin.x - r * 0.2} ${y - r * 1.3} ${chin.x} ${y - tail}Z`
      : '');
    // Manchas
    grow(red, clamp((s - T.red[0]) / (T.red[1] - T.red[0])), hit.x, hit.y, 3);
    const pp = clamp((s - T.paper[0]) / (T.paper[1] - T.paper[0]));
    grow(project, pp, hit.x, hit.y, 8);
    hero.style.visibility = pp >= 1 ? 'hidden' : 'visible';
    red.style.display = pp >= 1 ? 'none' : 'block';
    // Boceto que se traza solo
    const dp = clamp((s - T.draw[0]) / (T.draw[1] - T.draw[0]));
    strokes.forEach((e, i) => {
      const a = (i / strokes.length) * 0.75;
      e.style.strokeDashoffset = String(1.01 * (1 - clamp((dp - a) / 0.25)));
      e.style.opacity = dp > a ? '1' : '0';
    });
    // Pinceladas entre etapas: primero la tinta, atrás la etapa nueva
    T.wipes.forEach(([a, b], i) => {
      const p = clamp((s - a) / (b - a));
      const lead = clamp(p * 1.25);
      const follow = clamp((p - 0.2) / 0.8);
      inks[i].style.visibility = p > 0 && p < 1 ? 'visible' : 'hidden';
      layers[i].style.visibility = follow > 0 ? 'visible' : 'hidden';
      if (p > 0 && p < 1) {
        clip(inks[i], brushWipe(fw, fh, lead, i + 2));
        clip(layers[i], brushWipe(fw, fh, follow, i + 6));
      } else clip(layers[i], null);
    });
    const step = T.wipes.filter(([a, b]) => s > (a + b) / 2).length;
    steps.forEach((e, i) => {
      e.classList.toggle('is-on', i === step);
      e.classList.toggle('is-done', i < step);
    });
    links.classList.toggle('is-on', step === 3);
    note.classList.toggle('is-on', step < 2);
    const fl = clamp((s - T.flood[0]) / (T.flood[1] - T.flood[0]));
    grow(flood, fl, fc.x, fc.y, 5);
    project.classList.toggle('is-color', fl > 0.45);
    document.documentElement.classList.toggle('pt-light', pp > 0.6 && fl < 0.6 && window.scrollY < track.offsetHeight - 40);
  }

  // ---- Bucle ----
  let pct = 0;
  let shown = -1;
  let nextCheck = 0;
  const done = { v: 0 };
  let finished = false;
  gsap.ticker.add((time) => {
    const s = window.scrollY / H;
    if (Math.abs(s - lastS) > 0.0004) {
      lastS = s;
      render(s);
    }
    if (s < T.paper[1]) {
      const scrolled = seg(s, ...T.full);
      const full = Math.max(scrolled, done.v);
      ink?.render(time, full);
      if (time > nextCheck) {
        nextCheck = time + 0.15;
        pct = ink ? clamp(ink.coverage() / 0.9) : 1;
        // Terminado a mano: la tinta cierra lo que falta y el retrato sonríe.
        if (pct >= 0.97 && !finished) {
          finished = true;
          gsap.to(done, { v: 1, duration: 0.9 });
          portrait.smile();
        }
      }
      const p = Math.round(Math.max(pct, full) * 100);
      if (p !== shown) {
        shown = p;
        chars.forEach((c, i) => c.classList.toggle('is-ink', i < (p / 100) * chars.length));
        const verb = matchMedia('(pointer: coarse)').matches ? 'Pasá el dedo' : 'Pasá el cursor';
        status.textContent = p >= 100 ? 'Terminado' : `Voy por el ${p} %. ${verb} para terminarme`;
      }
    } else {
      // Línea "viva" del boceto, a pocos cuadros por segundo
      if (s < T.wipes[0][1]) boil.setAttribute('filter', `url(#boil-${(Math.floor(time * 5) % 3) + 1})`);
    }
    if (s >= 1 && s < T.paper[1]) boil.setAttribute('filter', 'url(#boil-1)');
  });

  $('[data-goto]').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    scrollToY(H * 2.15);
  }, true);
}

function splitTitle(el: HTMLElement) {
  const text = el.textContent!.trim();
  const out: HTMLElement[] = [];
  const box = document.createElement('span');
  box.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach((w) => {
    const word = document.createElement('span');
    word.className = 'pt-word';
    for (const c of w) {
      const s = document.createElement('span');
      s.textContent = c;
      word.append(s);
      out.push(s);
    }
    box.append(word, ' ');
  });
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  el.replaceChildren(sr, box);
  return out;
}
