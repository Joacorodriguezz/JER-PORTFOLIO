import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from './motion';
import { splitChars } from './split';

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789/<>_{}';

/** Las letras se desordenan y se acomodan de izquierda a derecha. */
function scramble(el: HTMLElement, final: string) {
  const token = String(performance.now());
  el.dataset.scr = token;
  const total = 380;
  const start = performance.now();
  const tick = (now: number) => {
    if (el.dataset.scr !== token) return;
    const t = Math.min(1, (now - start) / total);
    const settled = Math.floor(t * final.length);
    el.textContent = [...final]
      .map((c, i) => (i < settled || c === ' ' || c === '/' || c === '.' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join('');
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = final;
  };
  requestAnimationFrame(tick);
}

export function initStack() {
  const section = document.querySelector<HTMLElement>('[data-stack]');
  if (!section) return;
  const usage: Record<string, string[]> = JSON.parse(section.dataset.usage!);
  const projects: { name: string; stack: string[] }[] = JSON.parse(section.dataset.projects!);
  const noneText = section.dataset.none!;
  const groups = section.querySelector<HTMLElement>('[data-groups]')!;
  const panel = section.querySelector<HTMLElement>('[data-panel]')!;
  const techs = [...section.querySelectorAll<HTMLButtonElement>('[data-tech]')];
  const defaultPanel = panel.innerHTML;
  const title = section.querySelector<HTMLElement>('[data-split]')!;
  const titleChars = splitChars(title);

  function activate(id: string | null) {
    techs.forEach((b) => b.classList.remove('active', 'related'));
    groups.classList.toggle('has-active', !!id);
    if (!id) {
      panel.innerHTML = defaultPanel;
      return;
    }
    const used = usage[id] ?? [];
    const sharing = new Set(projects.filter((p) => p.stack.includes(id)).flatMap((p) => p.stack));
    techs.forEach((b) => {
      if (b.dataset.tech === id) b.classList.add('active');
      else if (sharing.has(b.dataset.tech!)) b.classList.add('related');
    });
    const lbl = panel.querySelector('.lbl')!.outerHTML;
    panel.innerHTML =
      lbl + (used.length ? `<ul>${used.map((u) => `<li>${u}</li>`).join('')}</ul>` : `<span class="none">${noneText}</span>`);
  }

  techs.forEach((b) => {
    const on = () => {
      activate(b.dataset.tech!);
      if (!reduced) scramble(b, b.dataset.label!);
    };
    b.addEventListener('pointerenter', on);
    b.addEventListener('focus', on);
    b.addEventListener('click', on);
  });
  groups.addEventListener('pointerleave', () => activate(null));
  groups.addEventListener('focusout', (e) => {
    if (!groups.contains(e.relatedTarget as Node)) activate(null);
  });

  if (reduced) return;

  gsap.set(titleChars, { yPercent: 115 });
  ScrollTrigger.create({
    trigger: title,
    start: 'top 97%',
    once: true,
    onEnter: () => gsap.to(titleChars, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.03 }),
  });

  // Entrada escalonada de las tecnologÃ­as.
  gsap.set(techs, { opacity: 0, y: 24 });
  ScrollTrigger.create({
    trigger: groups,
    start: 'top 97%',
    once: true,
    onEnter: () =>
      gsap.to(techs, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.03,
        clearProps: 'opacity,transform',
      }),
  });

  // Marquee: va con el scroll y cambia de velocidad segÃºn quÃ© tan rÃ¡pido se scrollea.
  section.querySelectorAll<HTMLElement>('[data-marquee]').forEach((row) => {
    const dir = Number(row.dataset.marquee);
    const tracks = row.querySelectorAll<HTMLElement>('.marquee-track');
    const base = 0.6 * dir;
    let x = 0;
    let boost = 0;
    let width = tracks[0].offsetWidth;
    window.addEventListener('resize', () => (width = tracks[0].offsetWidth));
    ScrollTrigger.create({
      trigger: row,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => (boost = gsap.utils.clamp(-18, 18, self.getVelocity() / 140) * dir * -1),
    });
    gsap.ticker.add(() => {
      boost *= 0.92;
      x += base + boost;
      if (x <= -width) x += width;
      if (x > 0) x -= width;
      tracks.forEach((t) => (t.style.transform = `translate3d(${x}px,0,0)`));
    });
  });
}

