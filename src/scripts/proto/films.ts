import * as THREE from 'three';

/** Videos de los proyectos: corre uno solo a la vez y arranca desde el principio. */
export function createFilms(srcs: (string | undefined)[]) {
  const films = srcs.map((src) => {
    if (!src) return null;
    const el = document.createElement('video');
    Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'none', src });
    const map = new THREE.VideoTexture(el);
    map.colorSpace = THREE.SRGBColorSpace;
    return { el, map };
  });
  let playing = -1;
  return {
    /** Cualquier textura de video, para preparar la placa antes de mostrarla. */
    any: () => films.find((f) => f)?.map ?? null,
    /** Empieza a bajar el video de la sala que viene. */
    warm(i: number) {
      const f = films[i];
      if (f && f.el.preload !== 'auto') f.el.preload = 'auto';
    },
    play(i: number) {
      if (i === playing) return;
      films[playing]?.el.pause();
      playing = i;
      const f = films[i];
      if (!f) return;
      f.el.currentTime = 0;
      f.el.play().catch(() => {}); // si el teléfono no deja reproducir, queda la imagen
    },
    /** El video listo para mostrar, o null si todavía va la imagen. */
    ready(i: number) {
      const f = films[i];
      return i === playing && f && f.el.readyState > 2 && f.el.currentTime > 0 ? f : null;
    },
  };
}

/** Recarga si la ventana cambia de proporción: la escena se mide una sola vez, al armarse. */
export function reloadOnReshape(el: HTMLElement) {
  const ratio = el.clientWidth / el.clientHeight;
  let timer = 0;
  new ResizeObserver(() => {
    clearTimeout(timer);
    if (Math.abs(el.clientWidth / el.clientHeight / ratio - 1) > 0.02) timer = window.setTimeout(() => location.reload(), 300);
  }).observe(el);
}
