/** Tema de la barra de menÃº segÃºn la secciÃ³n que tiene debajo. */
export function initNav() {
  const nav = document.querySelector<HTMLElement>('.nav');
  if (!nav) return;
  const reduce = document.documentElement.classList.contains('reduce');
  const sections: { el: HTMLElement; theme: 'dark' | 'light' | 'scene' }[] = [
    ...(reduce ? [['.hero', 'dark'], ['[data-projects]', 'light']] : [['[data-scene]', 'scene']]),
    ['[data-years]', 'light'],
    ['[data-stack]', 'dark'],
    ['[data-contact]', 'light'],
  ].flatMap(([sel, theme]) => {
    const el = document.querySelector<HTMLElement>(sel);
    return el ? [{ el, theme: theme as 'dark' | 'light' | 'scene' }] : [];
  });

  const update = () => {
    // Se mira quÃ© secciÃ³n estÃ¡ justo bajo el borde inferior de la barra.
    const y = nav.offsetHeight - 4;
    for (const s of sections) {
      const r = s.el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        const theme = s.theme === 'scene' ? (s.el.dataset.theme === 'light' ? 'light' : 'dark') : s.theme;
        nav.dataset.theme = theme;
        return;
      }
    }
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('scrollend', update);
  // Con Lenis el scroll es animado: refrescar tambiÃ©n por frame mientras dura.
  let raf = 0;
  window.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(update);
  });
  window.addEventListener('resize', update);
  update();
}

