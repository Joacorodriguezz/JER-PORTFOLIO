import gsap from 'gsap';
import { reduced } from './motion';
import { splitChars } from './split';
import { mountPortrait } from './portrait';

export function initHero() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  const wrap = hero.querySelector<HTMLElement>('[data-hero-portrait]')!;
  const svg = wrap.querySelector<SVGSVGElement>('svg')!;
  const title = hero.querySelector<HTMLElement>('[data-split]')!;
  const meta = hero.querySelector<HTMLElement>('[data-hero-meta]')!;
  const chars = splitChars(title);
  const wipe = svg.querySelector<SVGRectElement>('.wipe')!;
  const strokes = [...svg.querySelectorAll<SVGPathElement>('.strokes path')];

  const portrait = mountPortrait(wrap, { scrollLook: true });
  // Solo en desarrollo: gancho para las pruebas con capturas.
  if (import.meta.env.DEV) (window as any).__jr = { ...((window as any).__jr ?? {}), hero: portrait };

  if (reduced) {
    gsap.set(svg, { visibility: 'visible' });
    wipe.setAttribute('height', '2048');
    svg.querySelector('.strokes')?.remove();
    return;
  }

  // Estado inicial
  gsap.set(svg, { visibility: 'visible' });
  wipe.setAttribute('height', '0');
  strokes.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = `${len}`;
  });
  gsap.set(chars, { yPercent: 115, rotate: 7 });
  gsap.set(meta.children, { opacity: 0, y: 14 });

  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, delay: 0.25 });
  // 1. Se dibujan los contornos, uno por uno.
  tl.to(strokes, { strokeDashoffset: 0, duration: 1.5, stagger: { each: 0.014, from: 'random' } }, 0);
  // 2. Un barrido de arriba hacia abajo rellena el retrato.
  tl.to(wipe, { attr: { height: 2048 }, duration: 1.7 }, 0.9);
  // 3. Los trazos se apagan cuando el relleno ya los cubre.
  tl.to(strokes, { opacity: 0, duration: 0.7, ease: 'none' }, 2.1);
  // Frase principal
  tl.to(chars, { yPercent: 0, rotate: 0, duration: 0.9, ease: 'power4.out', stagger: 0.022 }, 1.2);
  tl.to(meta.children, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 2.3);


}

