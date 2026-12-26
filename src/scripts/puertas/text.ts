/** Parte un título en letras para que cada una se abra como una puerta. Los lectores de pantalla lo leen entero. */
export function hinge(el: HTMLElement) {
  const text = el.textContent!.trim();
  let i = 0;
  const read = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const show = Object.assign(document.createElement('span'), { ariaHidden: 'true' });
  text.split(/\s+/).forEach((word, n) => {
    if (n) show.append(' ');
    const w = Object.assign(document.createElement('span'), { className: 'pt-word' });
    for (const ch of word) {
      const c = Object.assign(document.createElement('span'), { className: 'pt-ch', textContent: ch });
      c.style.setProperty('--c', String(i++));
      w.append(c);
    }
    show.append(w);
  });
  el.replaceChildren(read, show);
}

/** Lo que viene después del 3D aparece al llegar con el scroll, una sola vez. */
export function reveal(els: Iterable<Element>) {
  const io = new IntersectionObserver((seen) => seen.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    e.target.classList.add('is-seen');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  for (const el of els) { el.classList.add('fx'); io.observe(el); }
}
