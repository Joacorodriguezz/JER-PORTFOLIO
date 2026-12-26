import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from './motion';

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;

export function scrollToY(y: number, immediate = false, duration = 1.2) {
  if (lenis) lenis.scrollTo(y, { immediate, duration });
  else window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' });
}

export function initSmooth() {
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis!.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Links internos: usar el scroll suave (y el pin de proyectos) en vez del salto nativo.
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href')!;
      const target = id === '#inicio' ? document.body : document.querySelector<HTMLElement>(id);
      if (!target) return;
      e.preventDefault();
      const anchor = (window as any).__anchors?.[id.slice(1)] as number | undefined;
      const st = ScrollTrigger.getAll().find((s) => s.trigger === target && s.pin);
      const y = id === '#inicio' ? 0 : anchor ?? (st ? st.start : target.getBoundingClientRect().top + window.scrollY);
      scrollToY(y);
    });
  });
}

