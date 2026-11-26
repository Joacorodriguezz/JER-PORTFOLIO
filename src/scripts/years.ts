import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isMobile, reduced } from './motion';
import { splitChars } from './split';

/**
 * AÃ±os gigantes: el scroll vertical (secciÃ³n pineada) mueve una tira horizontal.
 * El aÃ±o mÃ¡s cercano al centro se rellena y muestra sus hitos.
 */
export function initYears() {
  const section = document.querySelector<HTMLElement>('[data-years]');
  if (!section) return;
  const title = section.querySelector<HTMLElement>('[data-split]')!;
  const chars = splitChars(title);
  const track = section.querySelector<HTMLElement>('[data-track]')!;
  const viewport = section.querySelector<HTMLElement>('[data-viewport]')!;
  const bar = section.querySelector<HTMLElement>('[data-bar]')!;
  const label = section.querySelector<HTMLElement>('[data-label]')!;
  const panels = [...track.querySelectorAll<HTMLElement>('.year')];

  const revealTitle = (start: string) => {
    gsap.set(chars, { yPercent: 115 });
    ScrollTrigger.create({
      trigger: section,
      start,
      once: true,
      onEnter: () => gsap.to(chars, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.03 }),
    });
  };

  // En celular o con movimiento reducido es una lista vertical sin pin.
  if (reduced || isMobile()) {
    panels.forEach((p) => p.classList.add('active'));
    if (!reduced) revealTitle('top 90%');
    return;
  }

  revealTitle('top 85%');

  let travel = 0;
  const measure = () => {
    travel = Math.max(0, track.scrollWidth - viewport.clientWidth);
  };
  measure();

  const render = (p: number) => {
    const x = -travel * p;
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    // AÃ±o activo: el panel cuyo centro (del aÃ±o + hitos) estÃ¡ mÃ¡s cerca del centro de la pantalla.
    const mid = window.innerWidth / 2;
    let best = 0;
    let bestD = Infinity;
    panels.forEach((el, i) => {
      const c = el.offsetLeft + x + el.offsetWidth * 0.5;
      const d = Math.abs(c - mid);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    panels.forEach((el, i) => el.classList.toggle('active', i === best));
    const y = panels[best].dataset.year!;
    if (y !== 'end' && label.textContent !== y) label.textContent = y;
  };

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: () => `+=${travel * 1.1}`,
    pin: true,
    scrub: true,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      measure();
      render(self.progress);
    },
    onUpdate: (self) => render(self.progress),
  });
  render(0);
}

