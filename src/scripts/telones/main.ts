import * as THREE from 'three';
import gsap from 'gsap';
import { initSmooth, scrollToY } from '../smooth';
import { clamp, reduced } from '../motion';
import { createFilms, reloadOnReshape } from '../proto/films';
import { Cloth } from './cloth';

// Guion de cada telón, en pantallas de scroll.
const LEN = 1.7;
const START = 0.12;
const PEEL = [0.05, 0.85]; // los broches se sueltan de una punta a la otra
const HERO = { bg: '#ffb3cf', ink: '#b80f2a' };
const VIEW = 10; // alto visible, en unidades de la escena
const BLEED = 1.14; // la tela sobra por los bordes

initSmooth();
if (!reduced) start().catch((e) => {
  console.error(e);
  document.documentElement.classList.add('reduce'); // sin WebGL queda la versión quieta
});

type Rect = { x: number; y: number; w: number; h: number };

async function start() {
  const track = document.querySelector<HTMLElement>('[data-track]')!;
  const stage = track.firstElementChild as HTMLElement;
  const canvas = stage.querySelector('canvas')!;
  const panels = [...document.querySelectorAll<HTMLElement>('[data-panel]')];
  const works = panels.slice(1);
  track.style.height = `${(START + works.length * LEN + 1.15) * 100}svh`;
  await document.fonts.ready;

  const W = stage.clientWidth, H = stage.clientHeight;
  const aspect = W / H;
  const tall = aspect < 1.05;
  const small = W < 821 || H < 500;
  reloadOnReshape(stage);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.5));
  renderer.setSize(W, H, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(works[works.length - 1].dataset.bg!);
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.5, 80);
  const DIST = VIEW / 2 / Math.tan((15 * Math.PI) / 180);
  scene.add(new THREE.HemisphereLight('#ffffff', '#f4e6ee', 2.15));
  const sun = new THREE.DirectionalLight('#fffaf4', 2.05);
  sun.position.set(-9, 8, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  const span = Math.max(VIEW, VIEW * aspect) * 0.75;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 5;
  scene.add(sun);

  // ---- Telas ----
  const cw = VIEW * aspect * BLEED, ch = VIEW * BLEED;
  const cell = Math.sqrt((cw * ch) / (small ? 1500 : 2000));
  const nx = Math.round(cw / cell) + 1, ny = Math.round(ch / cell) + 1;
  const loader = new THREE.TextureLoader();
  const pick = (w: HTMLElement) => frame(w, W, H, tall);
  const rects = works.map(pick);
  const shots = await Promise.all(works.map((w, i) => loader.loadAsync(rects[i].h > rects[i].w ? w.dataset.imgTall! : w.dataset.img!)));
  shots.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const films = createFilms(works.map((w, i) => (rects[i].h > rects[i].w ? w.dataset.videoTall : w.dataset.video)));
  await document.fonts.load(`900 ${tall ? 'extra-condensed ' : ''}100px "Archivo Variable"`, 'JOAQUÍN');

  const cloths = panels.map((panel, i) => {
    const color = i ? panel.dataset.bg! : HERO.bg;
    const art = new THREE.CanvasTexture(i ? drawWork(W, H, color, panel.dataset.fg!, rects[i - 1]) : drawName(W, H, tall));
    art.colorSpace = THREE.SRGBColorSpace;
    art.anisotropy = 8;
    const uni = {
      shot: { value: (i ? shots[i - 1] : art) as THREE.Texture },
      area: { value: i ? toUv(rects[i - 1], W, H) : new THREE.Vector4(2, 2, 1, 1) },
      cover: { value: new THREE.Vector2(1, 1) },
      video: { value: 0 },
      back: { value: new THREE.Color(color).multiplyScalar(0.72) },
    };
    const mat = new THREE.MeshStandardMaterial({ map: art, roughness: 0.82, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D shot; uniform vec4 area; uniform vec2 cover; uniform float video; uniform vec3 back;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec2 q = (vMapUv - area.xy) / area.zw;
          vec4 print = texture2D(shot, (q - .5) * cover + .5);
          if (video > .5) print = sRGBTransferEOTF(print);
          vec2 e = smoothstep(vec2(0.), fwidth(q) * 1.4, .5 - abs(q - .5));
          diffuseColor.rgb = mix(diffuseColor.rgb, print.rgb, e.x * e.y);
          if (!gl_FrontFacing) diffuseColor.rgb = mix(back, diffuseColor.rgb, .12);`);
    };
    const cloth = new Cloth(cw, ch, nx, ny);
    cloth.asleep = i > 1;
    const mesh = new THREE.Mesh(cloth.geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { cloth, mesh, uni, z: i ? -1.7 : 0 };
  });
  /** La imagen cubre el recuadro; el video entra a lo ancho, sin cortarse. */
  const cover = (t: { w: number; h: number }, r: Rect, whole: boolean) => {
    const k = t.w / t.h / (r.w / r.h);
    return k > 1 && !whole ? [1 / k, 1] : [1, k];
  };

  // ---- Mano: mouse o dedo ----
  const hand = { x: 0, y: 0, vx: 0, vy: 0, r: tall ? 1.7 : 2.1 };
  let last = -10; // último movimiento
  let now = 0;
  const move = (cx: number, cy: number) => {
    const x = (cx / W - 0.5) * VIEW * aspect, y = (0.5 - cy / H) * VIEW;
    if (now - last < 0.15) {
      hand.vx = clamp(hand.vx + (x - hand.x) * 3, -9, 9);
      hand.vy = clamp(hand.vy + (y - hand.y) * 3, -9, 9);
    }
    hand.x = x; hand.y = y; last = now;
  };
  let front = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    move(e.clientX, e.clientY);
    const c = cloths[front].cloth;
    if (c.grab) Object.assign(c.grab, { x: hand.x, y: hand.y });
  }, { passive: true });
  addEventListener('touchmove', (e) => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener('touchstart', (e) => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    e.preventDefault();
    const c = cloths[front].cloth;
    move(e.clientX, e.clientY);
    c.grab = { i: c.nearest(hand.x, hand.y), x: hand.x, y: hand.y };
    canvas.style.cursor = 'grabbing';
  });
  const drop = () => { cloths.forEach((c) => (c.cloth.grab = null)); canvas.style.cursor = ''; };
  addEventListener('pointerup', drop);
  addEventListener('blur', drop);

  const STEP = 1 / 80;
  let prev = 0, bank = 0, theme = -1;
  gsap.ticker.add((time) => {
    now = time;
    if (track.getBoundingClientRect().bottom < 0) { // más abajo no hay telas: no gasta batería
      films.play(-1);
      prev = time;
      return;
    }
    const dt = Math.min(0.05, time - prev);
    prev = time;
    const s = scrollY / H - START;
    const at = clamp(s, 0, works.length * LEN);
    // Telón de adelante: el primero que todavía tiene algún broche puesto.
    front = Math.min(works.length, Math.floor((at + LEN - PEEL[1]) / LEN));

    cloths.forEach((c, i) => {
      const cl = c.cloth;
      const last = i === works.length;
      const p = s - i * LEN;
      let any = last;
      for (let k = 0; k < nx; k++) {
        const u = i % 2 ? 1 - k / (nx - 1) : k / (nx - 1);
        cl.held[k] = last || p < PEEL[0] + u * (PEEL[1] - PEEL[0]);
        any ||= cl.held[k];
      }
      if (i > front + 1) cl.asleep ||= cloths[front].cloth.drop < 0.3; // espera a que el de adelante la tape
      else if (any && cl.asleep) {
        const again = i < front || (i === front && p > 0) || (i === front && i < works.length && !cloths[i + 1].cloth.asleep && cloths[i + 1].z > -1);
        if (again) c.z = 2; // vuelve a bajar desde arriba, por delante de la otra
        cl.reset(again ? ch * 1.1 : 0, c.z);
      }
      if (i < front - 1) cl.asleep = true;
      if (!any && i < front) cl.grab = null;
      c.mesh.visible = !cl.asleep;
    });

    bank = Math.min(bank + dt, STEP * 4);
    const touching = now - last < (matchMedia('(hover: none)').matches ? 0.25 : 1.6) && !cloths[front].cloth.grab;
    while (bank >= STEP) {
      bank -= STEP;
      cloths.forEach((c, i) => {
        if (c.cloth.asleep) return;
        const goal = i <= front ? 0 : -1.7;
        c.z += (goal - c.z) * STEP * 2.2;
        c.cloth.step(STEP, time, c.z, i === front ? (i ? 2.1 : 4.2) : 1.4, touching && i === front ? hand : null);
      });
      hand.vx *= 0.93;
      hand.vy *= 0.93;
    }
    cloths.forEach((c) => c.mesh.visible && c.cloth.commit());

    films.play(front - 1);
    if (front) {
      const { uni } = cloths[front];
      const f = films.ready(front - 1);
      const map = f ? f.map : shots[front - 1];
      const img = f ? { w: f.el.videoWidth, h: f.el.videoHeight } : { w: (map.image as HTMLImageElement).width, h: (map.image as HTMLImageElement).height };
      uni.shot.value = map;
      uni.video.value = f ? 1 : 0;
      uni.cover.value.fromArray(cover(img, rects[front - 1], !!f));
    }

    camera.position.set(clamp(hand.x / VIEW, -1, 1) * 0.25, 0, DIST);
    camera.lookAt(0, 0, 0);

    const active = cloths[front].cloth.drop > 0.6 ? -1 : s < 0.16 ? 0 : front && cloths[front - 1].cloth.asleep && (s - front * LEN < 0.16 || front === works.length) ? front : -1;
    if (active !== theme) {
      theme = active;
      panels.forEach((p, i) => p.classList.toggle('is-on', i === active));
    }
    // El menú toma el color de la tela que cuelga justo detrás de cada parte.
    const ink = (u: number) => {
      const i = cloths.findIndex((c) => c.cloth.held[Math.round(u * (nx - 1))]);
      return i > 0 ? works[i - 1].dataset.fg! : HERO.ink;
    };
    document.body.style.setProperty('--logo', ink(tall ? 0.3 : 0.2));
    document.body.style.setProperty('--nav', ink(tall ? 0.78 : 0.86));
    renderer.render(scene, camera);
  });
  document.documentElement.classList.add('bq-ready');

  document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    scrollToY(H * (START + 1.3));
  }, true));
}

/** Lugar libre para la pantalla del proyecto, en píxeles: al lado del texto, o arriba en celular. */
function frame(panel: HTMLElement, W: number, H: number, tall: boolean): Rect {
  const pad = Math.max(16, W * 0.035);
  const x0 = tall ? pad : panel.offsetLeft + panel.offsetWidth + W * 0.05;
  const y0 = H < 500 ? 48 : 72;
  const y1 = tall ? H - panel.offsetHeight - parseFloat(getComputedStyle(panel).bottom) - 24 : H - pad;
  const aw = W - pad - x0, ah = y1 - y0;
  const fit = (r: number) => { const w = Math.min(aw, ah * r); return { w, h: w / r }; };
  const a = fit(1.6), b = fit(0.8);
  const best = !tall || a.w * a.h > b.w * b.h ? a : b;
  return { x: tall ? x0 + (aw - best.w) / 2 : W - pad - best.w, y: y0 + (ah - best.h) / 2, ...best };
}
const toUv = (r: Rect, W: number, H: number) => new THREE.Vector4(
  0.5 + (r.x / W - 0.5) / BLEED, 0.5 + (0.5 - (r.y + r.h) / H) / BLEED, r.w / W / BLEED, r.h / H / BLEED);

/** Lienzo de la tela entera, con las coordenadas de la pantalla. */
function sheet(W: number, H: number, color: string) {
  const k = 2048 / (Math.max(W, H) * BLEED);
  const c = document.createElement('canvas');
  c.width = Math.round(W * BLEED * k);
  c.height = Math.round(H * BLEED * k);
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, (c.width - W * k) / 2, (c.height - H * k) / 2);
  return { c, g };
}
function drawWork(W: number, H: number, bg: string, fg: string, r: Rect) {
  const { c, g } = sheet(W, H, bg);
  // Costura alrededor de la pantalla, como un parche cosido.
  g.strokeStyle = fg;
  g.lineWidth = 2;
  g.setLineDash([9, 7]);
  g.strokeRect(r.x - 9, r.y - 9, r.w + 18, r.h + 18);
  return c;
}
function drawName(W: number, H: number, tall: boolean) {
  const { c, g } = sheet(W, H, HERO.bg);
  g.fillStyle = HERO.ink;
  g.font = `900 ${tall ? 'extra-condensed ' : ''}200px "Archivo Variable"`;
  g.textBaseline = 'alphabetic';
  const pad = Math.max(16, W * 0.03);
  const top = H < 500 ? 56 : tall ? H * 0.14 : 100, bottom = H * (tall ? 0.72 : H < 500 ? 0.74 : 0.8);
  const gap = H * 0.045;
  const lines = ['JOAQUÍN', 'RODRÍGUEZ'];
  const sizes = lines.map((l) => { const m = g.measureText(l); return { m, sx: (W - pad * 2) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) }; });
  const cap = g.measureText('H').actualBoundingBoxAscent;
  const acc = g.measureText('Í').actualBoundingBoxAscent - cap;
  const room = (bottom - top - gap) / 2;
  let y = top;
  const used = sizes.map(({ sx }) => Math.min(room, (cap + acc) * sx * (tall ? 2.1 : 1.25)));
  y += (bottom - top - gap - used[0] - used[1]) / 2;
  lines.forEach((l, i) => {
    const { m, sx } = sizes[i];
    const sy = used[i] / (cap + acc);
    g.save();
    g.translate(pad, y + used[i]);
    g.scale(sx, sy);
    g.fillText(l, m.actualBoundingBoxLeft, 0);
    g.restore();
    y += used[i] + gap;
  });
  return c;
}
