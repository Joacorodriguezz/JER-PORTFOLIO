import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from './motion';
import { splitChars } from './split';
import { mountPortrait } from './portrait';

export function initContact() {
  const section = document.querySelector<HTMLElement>('[data-contact]');
  if (!section) return;
  const face = section.querySelector<HTMLElement>('[data-contact-face]')!;
  const title = section.querySelector<HTMLElement>('[data-split]')!;
  const chars = splitChars(title);
  const mail = section.querySelector<HTMLAnchorElement>('[data-mail]')!;
  const copy = section.querySelector<HTMLButtonElement>('[data-copy]')!;

  const portrait = mountPortrait(face, { tilt: false });
  if (import.meta.env.DEV) (window as any).__jr = { ...((window as any).__jr ?? {}), contact: portrait };

  const label = copy.textContent;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(mail.textContent!.trim());
      copy.textContent = copy.dataset.copied!;
      setTimeout(() => (copy.textContent = label), 1600);
    } catch {
      window.location.href = mail.href;
    }
  });

  if (reduced) return;

  gsap.set(chars, { yPercent: 115, rotate: 6 });
  gsap.set(face, { scale: 0.7, opacity: 0 });
  gsap.set([mail, ...section.querySelectorAll('.contact-lead, .contact-actions > *, .closing')], { opacity: 0, y: 18 });

  ScrollTrigger.create({
    trigger: section,
    start: 'top 65%',
    once: true,
    onEnter: () => {
      const tl = gsap.timeline();
      tl.to(chars, { yPercent: 0, rotate: 0, duration: 1, ease: 'power4.out', stagger: 0.04 }, 0);
      tl.to(face, { scale: 1, opacity: 1, duration: 1, ease: 'elastic.out(1, 0.7)' }, 0.2);
      tl.to(
        [section.querySelector('.contact-lead'), mail, ...section.querySelectorAll('.contact-actions > *'), section.querySelector('.closing')],
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 },
        0.5,
      );
      // El retrato saluda con un guiño cuando termina de aparecer.
      tl.call(() => portrait.wink(), [], 1.4);
    },
  });
}
