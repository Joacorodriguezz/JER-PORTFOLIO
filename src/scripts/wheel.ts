import { clamp, isMobile, lerp } from './motion';

/**
 * Las tarjetas de proyectos sobre el borde de una rueda (el vinilo). El centro de la rueda queda
 * fuera de pantalla, debajo. `layout(pos)` coloca cada tarjeta segÃºn la posiciÃ³n fraccionaria `pos`.
 */
export function initWheel(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const n = cards.length;
  const pad = (v: number) => String(v).padStart(2, '0');

  let g = { mobile: false, R: 1700, step: 24, fit: 1, cx: 0, cy: 0 };
  /** Mide el alto disponible y recalcula la geometrÃ­a. Hay que llamarlo al cambiar el tamaÃ±o. */
  function measure(W: number, H: number) {
    const mobile = isMobile();
    const R = mobile ? 700 : 1700;
    const step = mobile ? 18 : 24; // grados entre tarjetas
    // Espacio Ãºtil entre el tÃ­tulo y los controles: la tarjeta se achica si la ventana es baja.
    const top = mobile ? 110 : 176;
    const bottom = 58;
    const avail = H - top - bottom;
    cards.forEach((c) => (c.style.transform = 'none'));
    const cardH = cards[0].offsetHeight || 620;
    const fit = clamp(avail / cardH, 0.55, 1);
    g = { mobile, R, step, fit, cx: W / 2, cy: top + avail / 2 + R };
    return g;
  }

  /** pos: 0..n-1 (fraccionario). appear: 0..1, para la entrada de las tarjetas. */
  function layout(pos: number, appear = 1) {
    cards.forEach((card, i) => {
      const rel = pos - i; // > 0: la tarjeta ya pasÃ³ hacia la derecha
      const abs = Math.abs(rel);
      const deg = rel * g.step;
      const s = lerp(1, 0.8, clamp(abs)) * g.fit * lerp(0.86, 1, appear);
      card.style.transform = `translate3d(0,${g.cy}px,0) rotate(${deg}deg) translate3d(0,${-g.R}px,0) scale(${s}) translate(-50%,-50%)`;
      card.style.opacity = String(clamp(1.9 - abs * 0.55) * appear);
      card.style.zIndex = String(100 - Math.round(abs * 10));
      card.style.visibility = abs > 3 || appear < 0.01 ? 'hidden' : 'visible';
      const on = abs < 0.4 && appear > 0.8;
      card.classList.toggle('is-active', on);
      card.querySelectorAll('a').forEach((a) => (a.tabIndex = on ? 0 : -1));
    });
    const active = Math.round(pos);
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === active)));
    count.textContent = `${pad(active + 1)} / ${pad(n)}`;
  }

  return { n, cards, dots, measure, layout };
}

