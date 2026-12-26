import * as THREE from 'three';
import gsap from 'gsap';
import { initSmooth, scrollToY } from '../smooth';
import { clamp, lerp, reduced } from '../motion';
import { createBall } from './ball';
import { board, createField, dayHeight, days, drawName, drawYears, pitch, RELIEFS } from './field';

const smooth = (t: number) => t * t * (3 - 2 * t);
const seg = (s: number, a: number, b: number) => smooth(clamp((s - a) / (b - a)));

// Guion de cada proyecto, en pantallas de scroll desde su inicio.
const LEN = 2.15;
const START = 0.12;
const FLIP = 0.95; // los bloques vuelan y cambian de escena
const FLAT = [1.0, 1.55]; // el relieve se aplana hasta ser pantalla
const HERO = { bg: '#f7a80d', ink: '#3b0f3f' };

initSmooth();
if (!reduced) start().catch((e) => {
  console.error(e);
  document.documentElement.classList.add('reduce'); // sin WebGL queda la versión quieta
});

async function start() {
  const track = document.querySelector<HTMLElement>('[data-track]')!;
  const stage = track.firstElementChild as HTMLElement;
  const canvas = stage.querySelector('canvas')!;
  const panels = [...document.querySelectorAll<HTMLElement>('[data-panel]')];
  const works = panels.slice(1);
  track.style.height = `${(START + works.length * LEN + 0.9) * 100}svh`;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const small = window.innerWidth < 821;
  // Tablero vertical en celular, apaisado en computadora. Se decide al cargar.
  const isTall = () => stage.clientWidth / stage.clientHeight < 1.05;
  const tall = isTall();
  const { w: WIDTH, d: DEPTH } = board(tall);

  await document.fonts.load(`900 ${tall ? 'extra-condensed ' : ''}100px "Archivo Variable"`, 'Joaquín');
  const nx = tall ? 72 : small ? 104 : 136;
  const nz = tall ? 90 : small ? 65 : 85;
  const name = drawName(nx, nz, tall, HERO.bg, HERO.ink);
  const nameTex = new THREE.CanvasTexture(name.canvas);
  nameTex.colorSpace = THREE.SRGBColorSpace;
  const loader = new THREE.TextureLoader();
  await document.fonts.load('900 100px "Archivo Variable"', '2026');
  // Los años no terminan en una pantalla: la escalera queda en relieve.
  const isYears = (i: number) => works[i]?.dataset.relief === 'years';
  const shots: THREE.Texture[] = await Promise.all(works.map((w, i) => isYears(i) ? new THREE.CanvasTexture(drawYears(tall, HERO.ink)) : loader.loadAsync((tall && w.dataset.imgTall) || w.dataset.img!)));
  shots.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });

  // ---- Escena ----
  const scene = new THREE.Scene();
  const colors = [HERO.bg, ...works.map((w) => w.dataset.bg!)].map((c) => new THREE.Color(c));
  const bg = colors[0].clone();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 22, 60);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 120);

  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8d8', 1.55));
  const sun = new THREE.DirectionalLight('#fff4e2', 2.5);
  sun.position.set(-9, 11, -6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 34 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  const groundMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const field = createField(nx, nz, tall, name.heights, works.map((w) => RELIEFS[w.dataset.relief!]), [nameTex, ...shots]);
  scene.add(field.mesh);

  // Pantalla nítida que aparece justo encima cuando los bloques terminan de encastrar.
  const screenMat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, DEPTH), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = field.slab + 0.012;
  scene.add(screen);

  // Video del proyecto: corre sobre la pantalla ya armada y arranca en el mismo cuadro que la imagen.
  const film = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }));
  film.rotation.x = -Math.PI / 2;
  film.position.y = field.slab + 0.02;
  film.visible = false;
  scene.add(film);
  const films = works.map((w) => {
    const src = tall ? w.dataset.videoTall : w.dataset.video;
    if (!src) return null;
    const el = document.createElement('video');
    Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'none', src });
    const map = new THREE.VideoTexture(el);
    map.colorSpace = THREE.SRGBColorSpace;
    return { el, map };
  });
  let playing = -1;
  const play = (i: number) => {
    if (i === playing) return;
    films[playing]?.el.pause();
    playing = i;
    const f = films[i];
    if (!f) return;
    f.el.currentTime = 0;
    f.el.play().catch(() => {}); // si el teléfono no deja reproducir, queda la imagen
  };

  const ball = createBall();
  scene.add(ball);

  // ---- Cursor ----
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
  const mouse = new THREE.Vector2();
  const hit = new THREE.Vector3();
  let inside = false;
  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / stage.clientWidth) * 2 - 1, 1 - (e.clientY / stage.clientHeight) * 2);
    inside = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => (inside = false));
  // En pantallas táctiles los bloques se levantan bajo el dedo y bajan al soltar.
  for (const ev of ['pointerup', 'pointercancel'] as const)
    window.addEventListener(ev, (e) => { if (e.pointerType !== 'mouse') inside = false; }, { passive: true });
  const touch = matchMedia('(hover: none)').matches;
  const ghost = new THREE.Vector3();

  // ---- Tamaño ----
  let W = 1, H = 1;
  const resize = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (isTall() !== tall) return location.reload(); // giró el teléfono: el tablero se arma de nuevo
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.5));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  /** Cámara orbital: ángulo, elevación, distancia y punto al que mira. */
  const V = 2 * Math.tan((35 * Math.PI) / 360);
  const shot = (i: number) => {
    const fit = (share: number) => WIDTH / (share * V * camera.aspect);
    if (i === 0) return { az: 0, el: tall ? 1.05 : 0.82, d: fit(tall ? 0.98 : 0.8), x: 0, z: tall ? 0.7 : 0.9 };
    const d = Math.max(fit(tall ? 0.9 : 0.57), DEPTH / ((tall ? (H < 700 ? 0.44 : 0.52) : 0.74) * V));
    if (isYears(i - 1)) {
      const far = Math.max(fit(tall ? 0.7 : 0.47), DEPTH / ((tall ? 0.6 : 0.62) * V));
      return { az: tall ? -0.3 : -0.38, el: tall ? 0.85 : 0.72, d: far, x: tall ? 0 : -far * V * camera.aspect * 0.19, z: tall ? far * V * 0.16 : -0.6 };
    }
    const view = d * V;
    return { az: 0, el: 1.36, d, x: tall ? 0 : -(view * camera.aspect * 0.5 - WIDTH / 2 - view * camera.aspect * 0.035), z: tall ? view * 0.42 - DEPTH / 2 : 0 };
  };
  const eye = { x: 0, y: 0 };
  const light = new THREE.Color();

  let prev = 0;
  let theme = -1;
  gsap.ticker.add((time) => {
    if (track.getBoundingClientRect().bottom < 0) { // más abajo no hay 3D: no gasta batería
      play(-1);
      prev = time;
      return;
    }
    const dt = Math.min(0.05, time - prev);
    prev = time;
    const s = window.scrollY / H - START;
    const n = clamp(Math.floor(s / LEN), 0, works.length - 1);
    const local = s - n * LEN;
    const t = clamp(local / FLIP);
    const relief = isYears(n) ? 1 : 1 - seg(local, FLAT[0], FLAT[1]);

    // Cámara: entre plano y plano baja, gira y pasa cerca de los bloques.
    const a = shot(n);
    const b = shot(n + 1);
    const k = seg(local, 0.05, FLAT[1]);
    const arc = Math.sin(Math.PI * k);
    const side = n % 2 ? -1 : 1;
    eye.x += ((inside ? mouse.x : 0) - eye.x) * dt * 3;
    eye.y += ((inside ? mouse.y : 0) - eye.y) * dt * 3;
    const az = lerp(a.az, b.az, k) + side * arc * 0.85 + eye.x * 0.05;
    const el = lerp(a.el, b.el, k) - arc * 0.5 + eye.y * 0.03;
    const d = lerp(a.d, b.d, k) * (1 - arc * 0.3);
    const tx = lerp(a.x, b.x, k);
    const tz = lerp(a.z, b.z, k);
    camera.position.set(tx + Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, tz + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(tx, 0, tz);
    (scene.fog as THREE.Fog).near = d * 1.15;
    (scene.fog as THREE.Fog).far = d * 3;

    bg.copy(colors[n]).lerp(colors[n + 1], seg(t, 0.15, 0.85));
    groundMat.color.copy(bg);

    let pointer: THREE.Vector3 | null = null;
    if (inside) {
      camera.updateMatrixWorld();
      ray.setFromCamera(mouse, camera);
      pointer = ray.ray.intersectPlane(plane, hit);
    }
    // Sin mouse, un cursor imaginario recorre el nombre para mostrar que está vivo.
    if (touch && !pointer && local < 0) pointer = ghost.set(Math.sin(time * 0.7) * WIDTH * 0.42, 0, Math.sin(time * 1.1 + 1) * DEPTH * 0.2);
    field.update({ from: n, to: n + 1, t, relief, time, pointer }, dt);
    const sharp = isYears(n) ? 0 : seg(local, FLAT[1] - 0.06, FLAT[1] + 0.1);
    screen.visible = sharp > 0;
    screenMat.opacity = sharp;
    if (screenMat.map !== shots[n]) {
      screenMat.map = shots[n];
      screenMat.needsUpdate = true;
    }
    // La pantalla del proyecto anterior se desarma: arranca nítida.
    if (n > 0 && t < 0.02) {
      screen.visible = true;
      screenMat.opacity = 1 - t / 0.02;
      screenMat.map = shots[n - 1];
    }
    const on = local > FLAT[1] - 0.05 ? n : t < 0.02 ? n - 1 : -1;
    play(on);
    const f = films[on];
    film.visible = !!f && f.el.readyState > 2 && f.el.currentTime > 0 && screen.visible;
    if (f && film.visible) {
      const mat = film.material as THREE.MeshBasicMaterial;
      if (mat.map !== f.map) {
        mat.map = f.map;
        mat.needsUpdate = true;
      }
      mat.opacity = screenMat.opacity;
      film.scale.set(WIDTH, (WIDTH * f.el.videoHeight) / f.el.videoWidth, 1);
    }
    const hops = HOPS[works[n].dataset.relief!];
    moveBall(ball, hops ? local : -1, hops?.(tall) ?? [], relief);

    // Textos
    const active = local > FLAT[0] + 0.25 ? n + 1 : local < 0.22 ? n : -1;
    if (active !== theme) {
      theme = active;
      panels.forEach((p, i) => p.classList.toggle('is-on', i === active));
    }
    light.copy(bg);
    const lum = 0.2126 * light.r + 0.7152 * light.g + 0.0722 * light.b;
    document.body.style.setProperty('--nav', lum > 0.3 ? '#1b0a20' : '#fff');

    renderer.render(scene, camera);
  });
  document.documentElement.classList.add('bq-ready');

  document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    scrollToY(H * (START + FLAT[1] + 0.25));
  }, true));
}

/** Recorrido de la pelota: puntos [x, z, altura] donde pica. */
type Hop = [number, number, number];
const HOPS: Record<string, ((tall: boolean) => Hop[]) | undefined> = {
  calendar: (tall) => {
    const { cols, rows } = days(tall);
    const { w, d } = board(tall);
    const path = tall ? [[-1.5, 1], [0, 1], [1, 3], [2, 1], [3, 4], [4, 2], [7, 1]] : [[-1.5, 1], [0, 1], [1, 2], [2, 0], [3, 2], [4, 1], [5, 3], [6, 1], [9.5, 0]];
    return path.map(([c, r]) => [((c + 0.5) / cols - 0.5) * w, ((r + 0.5) / rows - 0.5) * d, c < 0 || c >= cols ? 2 : dayHeight(c, r)]);
  },
  stadium: (tall) => {
    const { a } = pitch(tall);
    const path: Hop[] = [[-a - 4, 0.5, 2.5], [-a * 0.7, -1.2, 0], [-a * 0.15, 1.1, 0], [a * 0.45, -0.9, 0], [a - 0.4, 0.2, 0], [a + 4, 0.2, 3]];
    return tall ? path.map(([x, z, y]) => [z, -x, y]) : path;
  },
};
function moveBall(ball: THREE.Mesh, local: number, hops: Hop[], relief: number) {
  ball.visible = local > 0.35 && local < 1.4;
  if (!ball.visible) return;
  const p = clamp((local - 0.35) / 1.05) * (hops.length - 1);
  const i = Math.min(hops.length - 2, Math.floor(p));
  const f = p - i;
  const [ax, az, ay] = hops[i];
  const [bx, bz, by] = hops[i + 1];
  ball.position.set(lerp(ax, bx, f), 0.3 + lerp(ay, by, f) * relief + Math.sin(Math.PI * f) * 2.6 + 0.62, lerp(az, bz, f));
  ball.rotation.set(p * 1.3, 0, -p * 2.4);
}
