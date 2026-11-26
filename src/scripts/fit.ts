/** Achica un título grande hasta que entre en su columna. Nunca parte palabras. */
export function fitTitles() {
  const titles = document.querySelectorAll<HTMLElement>('.section-title');
  const run = () => {
    titles.forEach((el) => {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      let guard = 40;
      while (el.scrollWidth > el.clientWidth + 1 && size > 18 && guard-- > 0) {
        size *= 0.94;
        el.style.fontSize = `${size}px`;
      }
    });
  };
  run();
  window.addEventListener('resize', run);
  document.fonts?.ready.then(run);
}
