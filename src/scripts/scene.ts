import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, isMobile, lerp, rand, reduced } from './motion';
import { initWheel } from './wheel';
import { scrollToY } from './smooth';

const NS = 'http://www.w3.org/2000/svg';
const sm = (t: number) => t * t * (3 - 2 * t);
const out3 = (t: number) => 1 - Math.pow(1 - t, 3);
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
};

/**
 * GOTA -> VINILO -> CARRUSEL, todo en una sola escena pineada y atada al scroll.
 *  1. Una gota se forma en la barbilla del retrato y se estira.
 *  2. Se desprende y cae al centro de la pantalla.
 *  3. Al impactar salpica y salen ondas; el frente de la onda inunda la pantalla de blanco.
 *  4. Las ondas se contraen en los surcos de un disco de vinilo, que empieza a girar.
 *  5. El vinilo crece hasta que su borde es el arco donde giran las tarjetas de proyectos.
 * El estado de cada cuadro depende solo de `s` (unidades de alto de pantalla): es reversible.
 */
export function initScene() {
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  if (!scene) return;
  const hero = scene.querySelector<HTMLElement>('.hero')!;
  const heroWrap = hero.querySelector<HTMLElement>('[data-hero-portrait]')!;
  const heroCopy = hero.querySelector<HTMLElement>('.hero-copy')!;
  const projects = scene.querySelector<HTMLElement>('[data-projects]')!;
  const title = projects.querySelector<HTMLElement>('.projects-head')!;
  const ui = projects.querySelector<HTMLElement>('.projects-ui')!;
  const wheel = initWheel(projects);

  if (reduced) {
    staticVinyl(projects);
    return;
  }

  const bg = scene.querySelector<SVGSVGElement>('[data-bg]')!;
  const ringsSvg = scene.querySelector<SVGSVGElement>('[data-rings]')!;
  const fx = scene.querySelector<SVGSVGElement>('[data-fx]')!;

  const mobile = isMobile();
  const N = mobile ? 34 : 72; // surcos
  const L0 = 0.3; // radio de la etiqueta / radio del disco
  const T = { detach: 0.8, fall: 1.5, wave: 2.2, morph: 2.9, grow: 3.6 };
  const perCard = mobile ? 0.8 : 1;
  const total = T.grow + (wheel.n - 1) * perCard;

  // --- elementos SVG ---
  const waveC = el('circle', { fill: '#fff' });
  const discC = el('circle', { fill: '#0b0b0b' });
  const sheen = el('path', { fill: '#fff', opacity: 0 });
  bg.replaceChildren(waveC, discC, sheen);

  const rings: SVGCircleElement[] = [];
  ringsSvg.replaceChildren();
  for (let i = 0; i < N; i++) {
    const c = el('circle', { fill: 'none', stroke: '#fff', 'stroke-width': i % 4 === 0 ? 1.6 : 1, opacity: 0 });
    if (i % 6 === 1) c.setAttribute('stroke-dasharray', `${10 + (i % 5) * 4} ${7 + (i % 4) * 3}`);
    ringsSvg.append(c);
    rings.push(c);
  }

  const dropP = el('path', { fill: '#000', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const squash = el('ellipse', { fill: '#000', stroke: '#fff', 'stroke-width': 3, opacity: 0 });
  const splashes = Array.from({ length: mobile ? 4 : 9 }, () => ({
    c: el('circle', { fill: '#000', stroke: '#fff', 'stroke-width': 2, opacity: 0 }),
    a: rand(-2.5, -0.6),
    v: rand(0.7, 1.3),
    r: rand(3, 6.5),
  }));
  const label = el('g', { opacity: 0 });
  const labelDisc = el('circle', { fill: '#fff' });
  const labelText = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-weight': 900, fill: '#000', 'font-family': 'Archivo Variable, Arial Black, sans-serif' });
  labelText.textContent = 'JR';
  const labelHole = el('circle', { fill: '#000' });
  const labelRing = el('circle', { fill: 'none', stroke: '#000', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' });
  label.append(labelDisc, labelRing, labelText, labelHole);
  fx.replaceChildren(squash, ...splashes.map((s) => s.c), label, dropP);

  // --- geometrÃ­a ---
  let W = 0, H = 0, ix = 0, iy = 0, chinX = 0, chinY0 = 0, liftMax = 0, Rcover = 0, Rv0 = 0, dropR = 14;
  let cyWheel = 0, R = 1700;
  let startY = 0;

  function measure() {
    const sr = scene!.getBoundingClientRect();
    W = sr.width;
    H = sr.height;
    const g = wheel.measure(W, H);
    R = g.R;
    cyWheel = g.cy;
    const pr = heroWrap.getBoundingClientRect();
    // Barbilla del dibujo en el viewBox 2048: (1072, 1296)
    chinX = pr.left - sr.left + (1072 / 2048) * pr.width;
    chinY0 = pr.top - sr.top + (1296 / 2048) * pr.height;
    ix = chinX;
    Rv0 = Math.min(W, H) * (mobile ? 0.3 : 0.33);
    dropR = clamp(Math.min(W, H) * 0.03, 12, 24);
    // El hero sube un poco mientras la gota cuelga, asÃ­ la barbilla queda alta y hay recorrido para caer.
    liftMax = Math.max(0, chinY0 - H * 0.3);
    iy = clamp(Math.max(H * 0.55, H * 0.3 + (46 / 14) * dropR + 2 * dropR + 140), 0, H * 0.72);
    Rcover = Math.max(Math.hypot(ix, iy), Math.hypot(W - ix, iy)) * 1.05;
    const f = bg.querySelector('filter');
    void f;
    for (const s of [bg, ringsSvg, fx]) s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }

  const grooveR = (i: number, Rv: number) => Rv * (L0 + 0.02 + ((i + 0.5) / N) * (1 - L0 - 0.04));

  /** Gota colgando: raÃ­z fina pegada a la barbilla y bulbo que crece. */
  function hang(x: number, e: number, Ltot: number, b: number) {
    const Rr = 6;
    const n = Math.min(3.4, b * 0.55);
    const bb = Math.min(b, Ltot * 0.45);
    const tip = e + Ltot;
    const yb0 = Math.max(e + 2, tip - bb * 1.9);
    const h = yb0 - e;
    return (
      `M${x - Rr} ${e - 6}C${x - Rr} ${e + h * 0.35} ${x - n} ${yb0 - h * 0.45} ${x - n} ${yb0}` +
      `C${x - n} ${tip - bb * 1.45} ${x - bb} ${tip - bb * 1.55} ${x - bb} ${tip - bb}` +
      `A${bb} ${bb} 0 0 0 ${x + bb} ${tip - bb}` +
      `C${x + bb} ${tip - bb * 1.55} ${x + n} ${tip - bb * 1.45} ${x + n} ${yb0}` +
      `C${x + n} ${yb0 - h * 0.45} ${x + Rr} ${e + h * 0.35} ${x + Rr} ${e - 6}Z`
    );
  }
  /** LÃ¡grima: punta arriba, estirada en vertical con `sy`. */
  function tear(x: number, y: number, r: number, sy: number) {
    const t = 2.4 * r * sy;
    return (
      `M${x} ${y - t}C${x + 0.25 * r} ${y - 1.3 * r * sy} ${x + r} ${y - 0.9 * r * sy} ${x + r} ${y}` +
      `A${r} ${r} 0 0 1 ${x - r} ${y}C${x - r} ${y - 0.9 * r * sy} ${x - 0.25 * r} ${y - 1.3 * r * sy} ${x} ${y - t}Z`
    );
  }

  const set = (e: Element, a: Record<string, string | number>) => {
    for (const k in a) e.setAttribute(k, String(a[k]));
  };

  function render(s: number) {
    const sc = dropR / 14;
    const lift = liftMax * sm(clamp(s / T.detach));
    const chinY = chinY0 - lift;
    hero.style.transform = lift > 0.5 ? `translateY(${(-lift).toFixed(1)}px)` : "";
    // ---- 1 y 2: gota ----
    const hangL = 46 * sc;
    const uh = clamp(s / T.detach);
    if (s < T.detach) {
      const k = sm(uh);
      set(dropP, { d: hang(chinX, chinY, lerp(5, hangL, k), lerp(3, dropR, k)), opacity: uh < 0.02 ? uh * 50 : 1 });
    } else if (s < T.fall) {
      const v = (s - T.detach) / (T.fall - T.detach);
      const y0 = chinY + hangL - dropR;
      const y = lerp(y0, iy, v * v);
      set(dropP, { d: tear(chinX, y, dropR, 1 + 0.9 * clamp(v * 1.6)), opacity: 1 });
    } else set(dropP, { opacity: 0 });

    // ---- 3: impacto, salpicadura y onda ----
    const uw = clamp((s - T.fall) / (T.wave - T.fall));
    const waveR = s <= T.fall ? 0 : Rcover * out3(uw);
    set(waveC, { cx: ix, cy: iy, r: waveR.toFixed(1) });
    if (s > T.fall && uw < 0.5) {
      set(squash, { cx: ix, cy: iy, rx: (dropR * (1 + 2.6 * Math.sqrt(uw))).toFixed(1), ry: Math.max(0.5, dropR * 0.6 * (1 - uw * 2)).toFixed(1), opacity: 1 });
    } else squash.setAttribute('opacity', '0');
    splashes.forEach((p) => {
      if (s <= T.fall || uw >= 1) return p.c.setAttribute('opacity', '0');
      const tt = uw * 1.2;
      const sp = Math.min(W, H) * 0.2 * p.v;
      set(p.c, {
        cx: (ix + Math.cos(p.a) * sp * tt).toFixed(1),
        cy: (iy + Math.sin(p.a) * sp * tt + 0.5 * H * 0.9 * tt * tt).toFixed(1),
        r: (p.r * (dropR / 14) * (1 - uw * 0.5)).toFixed(1),
        opacity: (1 - uw).toFixed(2),
      });
    });

    // ---- 4 y 5: surcos, disco, crecimiento ----
    const um = clamp((s - T.wave) / (T.morph - T.wave));
    const ug = clamp((s - T.morph) / (T.grow - T.morph));
    const m = sm(um);
    const grow = sm(ug);
    const cx = lerp(ix, W / 2, grow);
    const cy = lerp(iy, cyWheel, grow);
    const Rv = lerp(Rv0, R, grow);
    const pos = clamp((s - T.grow) / perCard, 0, wheel.n - 1);
    const rot = (clamp(s, T.wave, T.grow) - T.wave) * 55 + pos * (isMobile() ? 18 : 24);

    set(discC, { cx, cy, r: (s < T.wave ? 0 : um < 1 ? Rv0 * out3(um) : Rv).toFixed(1) });
    sheen.setAttribute('opacity', String(m * 0.07));
    if (s >= T.wave) {
      const a0 = (-70 * Math.PI) / 180;
      const a1 = (-40 * Math.PI) / 180;
      const r2 = Rv;
      set(sheen, { d: `M${cx} ${cy}L${cx + Math.cos(a0) * r2} ${cy + Math.sin(a0) * r2}A${r2} ${r2} 0 0 1 ${cx + Math.cos(a1) * r2} ${cy + Math.sin(a1) * r2}Z` });
    }

    rings.forEach((c, i) => {
      let r: number;
      let op = 1;
      if (s <= T.fall) op = 0;
      else if (s < T.wave) {
        r = waveR * (1 - (0.85 * i) / N);
        op = clamp(r / 8) * (1 - (i / N) * 0.5);
        return set(c, { cx: ix, cy: iy, r: r.toFixed(1), opacity: op.toFixed(2), 'stroke-dashoffset': 0 });
      }
      if (op === 0) return c.setAttribute('opacity', '0');
      const rEnd = Rcover * (1 - (0.85 * i) / N);
      r = lerp(rEnd, grooveR(i, Rv0), m) * (1 - grow) + grooveR(i, Rv) * grow;
      if (um >= 1) r = grooveR(i, Rv);
      set(c, {
        cx,
        cy,
        r: r.toFixed(1),
        opacity: (1 - (1 - m) * (i / N) * 0.4).toFixed(2),
        'stroke-dashoffset': ((-rot * Math.PI) / 180 * r).toFixed(1),
      });
    });

    // etiqueta central
    const ls = clamp((m - 0.6) / 0.4);
    const Rl = Rv * L0 * ls;
    set(label, { opacity: ls > 0 ? 1 : 0, transform: `rotate(${rot.toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})` });
    set(labelDisc, { cx, cy, r: Rl.toFixed(1) });
    set(labelRing, { cx, cy, r: (Rl * 0.88).toFixed(1) });
    set(labelHole, { cx, cy, r: (Rl * 0.07).toFixed(1) });
    set(labelText, { x: cx, y: (cy - Rl * 0.42).toFixed(1), 'font-size': (Rl * 0.34).toFixed(1) });

    // ---- hero ----
    hero.style.visibility = s >= T.wave ? 'hidden' : 'visible';
    heroCopy.style.opacity = String(1 - clamp(s / T.detach) * 0.7);

    // ---- proyectos ----
    const appear = sm(clamp((s - (T.morph + 0.3)) / (T.grow - T.morph - 0.3)));
    title.style.opacity = String(appear);
    title.style.transform = `translateY(${((1 - appear) * 24).toFixed(1)}px)`;
    ui.style.opacity = String(appear);
    wheel.layout(pos, appear);

    scene!.dataset.theme = s > lerp(T.fall, T.wave, 0.65) ? 'light' : 'dark';
  }

  let st: ScrollTrigger;
  measure();
  st = ScrollTrigger.create({
    trigger: scene,
    start: 'top top',
    end: () => `+=${total * scene.clientHeight}`,
    pin: true,
    scrub: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => render(self.progress * total),
    onRefresh: (self) => {
      measure();
      startY = self.start;
      (window as any).__anchors = { ...((window as any).__anchors ?? {}), proyectos: startY + T.grow * H };
      render(self.progress * total);
    },
  });

  wheel.dots.forEach((d, i) => d.addEventListener('click', () => scrollToY(st.start + (T.grow + i * perCard) * H)));
  wheel.cards.forEach((c, i) =>
    c.addEventListener('click', () => {
      if (!c.classList.contains('is-active')) scrollToY(st.start + (T.grow + i * perCard) * H);
    }),
  );
  render(0);
}

/** Movimiento reducido: un vinilo quieto como adorno, las tarjetas quedan en fila. */
function staticVinyl(projects: HTMLElement) {
  const head = projects.querySelector('.projects-head')!;
  const svg = el('svg', { viewBox: '0 0 100 100', class: 'static-vinyl', 'aria-hidden': 'true' });
  svg.append(el('circle', { cx: 50, cy: 50, r: 48, fill: '#0b0b0b' }));
  for (let i = 0; i < 9; i++) svg.append(el('circle', { cx: 50, cy: 50, r: 20 + i * 3, fill: 'none', stroke: '#fff', 'stroke-width': 0.35, opacity: 0.8 }));
  svg.append(el('circle', { cx: 50, cy: 50, r: 15, fill: '#fff' }));
  const t = el('text', { x: 50, y: 50, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12, 'font-weight': 900, fill: '#000' });
  t.textContent = 'JR';
  svg.append(t);
  head.prepend(svg);
}

