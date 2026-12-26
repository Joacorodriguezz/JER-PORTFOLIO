import * as THREE from 'three';
import gsap from 'gsap';
import { initSmooth, lenis, scrollToY } from '../smooth';
import { clamp, lerp, reduced } from '../motion';
import { createBall } from '../bloques/ball';
import { createFilms, reloadOnReshape } from '../proto/films';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { act, lineup, pose as now3d, type Actor } from './acts';
import { glyph, move, PROPS, wall } from './shapes';
import { hinge as split, reveal } from './text';

const smooth = (t: number) => t * t * (3 - 2 * t);
const seg = (s: number, a: number, b: number) => smooth(clamp((s - a) / (b - a)));

// Guion de cada sala, en pantallas de scroll.
const LEN = 2;
const START = 0.1;
const OPEN = [0, 0.55]; // la pantalla gira como una puerta
const GO = [0.08, 1.4]; // la cámara cruza la letra
// Ritmo: bajar PACE hace más lentos los cruces; DWELL es lo mínimo que se queda en cada sala.
const PACE = 0.52; // pantallas por segundo, como máximo
const DWELL = 1; // segundos
const FLY = [1.6, 1.8]; // clic en una letra: entrar y acomodarse, en segundos
const HERO = { bg: '#eceff6', ink: '#1b1147' };
const NAME = [...'JOAQUÍN'];
const THICK = 1.5;
const FOV = 40;
const INTRO = 0.35; // segundos hasta que el nombre empieza a calarse
const V = 2 * Math.tan((20 * Math.PI) / 180); // alto visible a distancia 1

initSmooth();
if (!reduced) start().catch((e) => {
  console.error(e);
  document.documentElement.classList.add('reduce'); // sin WebGL queda la versión quieta
});

async function start() {
  const track = document.querySelector<HTMLElement>('[data-track]')!;
  const stage = track.firstElementChild as HTMLElement;
  const canvas = stage.querySelector('canvas')!;
  const tip = stage.querySelector<HTMLElement>('[data-tip]')!;
  const panels = [...document.querySelectorAll<HTMLElement>('[data-panel]')];
  const rooms = panels.slice(1); // seis proyectos y el contacto
  track.style.height = `${(START + rooms.length * LEN + 0.75) * 100}svh`;
  await document.fonts.ready;
  document.querySelectorAll<HTMLElement>('.bq-work > h2, .bq-info > h2, .bq-contact > h2, [data-case] h1').forEach(split);
  reveal(document.querySelectorAll('.bq-info > h2, .bq-jobs > li, .bq-prize, .bq-tech > div, .bq-contact > h2, .bq-contact > h2 ~ *'));

  const W = stage.clientWidth, H = stage.clientHeight, A = W / H;
  const tall = A < 1.05;
  const small = W < 821 || H < 500;
  reloadOnReshape(stage);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.5));
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, A, 0.08, 90);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d9cfe6', 2.1));
  const sun = new THREE.DirectionalLight('#fff4e4', 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  // Reflejos suaves, solo para los objetos: las paredes siguen mates.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const shine = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const colors = rooms.map((r) => r.dataset.bg!);
  const paint = (c: string, k = 1) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(k), roughness: 0.85 });

  // ---- Medidas: la pantalla del proyecto va al lado del texto, o arriba en celular ----
  const bottomOf = (p: HTMLElement) => p.offsetHeight + parseFloat(getComputedStyle(p).bottom);
  const SW = tall ? 4 : 8, SH = 5;
  const top = H < 500 ? 50 : tall ? 74 : 88;
  const space = tall ? H - Math.max(...rooms.slice(0, 6).map(bottomOf)) - 30 - top : H - top - 30;
  const textRight = rooms[0].offsetLeft + rooms[0].offsetWidth;
  const share = tall ? 0.86 : (W - textRight - W * 0.085) / W;
  const D = Math.max(SW / (share * V * A), SH / ((space / H) * V));
  const vw = D * V * A;
  const camX = tall ? 0 : -(vw / 2 - SW / 2 - vw * 0.035);
  const camY = -(0.5 - (top + space / 2) / H) * V * D; // centrada entre el menú y el borde de abajo
  const GAP = 2.4; // de la pantalla a la pared con la letra
  const far = D + GAP;
  const RW = 2 * (Math.abs(camX) + (far * V * A) / 2 + 0.6);
  const floor = camY - (far * V) / 2 + (tall ? 0.5 : 0.35);
  const RH = 2 * Math.max(Math.abs(floor), (far * V) / 2 + Math.abs(camY) + 0.5);

  // ---- Pared de entrada: el nombre calado, con un color por letra ----
  const HN = 4; // alto de letra
  const stretch = tall ? 1.35 : 1.3;
  const rows = tall ? [NAME.slice(0, 3), NAME.slice(3)] : [NAME];
  const kern = 0.16;
  const letters: { x: number; y: number; w: number; g: ReturnType<typeof glyph>; panel?: THREE.Mesh; push: number; vel: number }[] = [];
  let nameW = 0;
  const lines = rows.map((row) => {
    const gs = row.map((ch) => glyph(ch, true, HN, stretch));
    const w = gs.reduce((s, g) => s + g.w, 0) + kern * (row.length - 1);
    nameW = Math.max(nameW, w);
    return { gs, w };
  });
  const rowH = HN * 1.5;
  lines.forEach(({ gs, w }, r) => {
    let x = -w / 2;
    const y = (rows.length - 1) * rowH * 0.5 - r * rowH - HN / 2;
    gs.forEach((g) => { letters.push({ x: x + g.w / 2, y, w: g.w, g, push: 1, vel: 0 }); x += g.w + kern; });
  });
  const nameH = rowH * rows.length;
  const Dh = Math.max(nameW / (0.93 * V * A), nameH / ((tall ? 0.6 : 0.66) * V));
  const heroY = -(tall ? 0.07 : 0.05) * V * Dh;
  const white = paint(HERO.bg);
  const heroWall = wall(Math.max(60, RW * 2), 60,
    letters.flatMap((l) => l.g.outer.map((o) => move(o, l.x, l.y))), letters.flatMap((l) => l.g.inner.map((o) => move(o, l.x, l.y))), THICK, white, paint(HERO.bg, 0.9));
  scene.add(heroWall);
  letters.forEach((l, i) => {
    // Detrás de cada letra hay un panel del color de su sala. El de la J falta: por ahí se entra.
    // Los de las puntas se estiran para que no se vea el borde en perspectiva.
    const row = lines.findIndex((r) => r.gs.includes(l.g));
    const gs = lines[row].gs;
    const left = l.g === gs[0] ? 1.2 : 0, right = l.g === gs[gs.length - 1] ? 1.2 : 0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(l.w + kern + left + right, HN * 1.5, 0.2), paint(colors[i]));
    m.position.set(l.x + (right - left) / 2, l.y + HN * 0.55, 0);
    m.receiveShadow = true;
    m.userData.i = i;
    scene.add(m);
    l.panel = m;
  });

  // ---- Salas ----
  const loader = new THREE.TextureLoader();
  const shots = await Promise.all(rooms.slice(0, 6).map((r) => loader.loadAsync(tall ? r.dataset.imgTall! : r.dataset.img!)));
  shots.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const films = createFilms(rooms.map((r) => (tall ? r.dataset.videoTall : r.dataset.video)));
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3();

  type Spot = { p: THREE.Vector3; o: THREE.Vector3; v: THREE.Vector3; a: THREE.Vector3; w: THREE.Vector3; r: number; k: number; do: Actor };
  type Stop = { x: number; y: number; z: number };
  const stops: Stop[] = [{ x: 0, y: heroY, z: Dh }];
  const doors: { x: number; y: number; front: number }[] = [{ x: letters[0].x + letters[0].g.door.x, y: letters[0].y + letters[0].g.door.y, front: 0 }];
  let back = -THICK;
  const list = rooms.map((room, i) => {
    const color = colors[i];
    const last = i === rooms.length - 1;
    const width = i ? RW : Math.max(RW, nameW + 5); // la primera tiene que tapar todo el nombre
    const stopZ = back - 3.4;
    const slabZ = stopZ - D;
    const front = slabZ - GAP;
    stops.push({ x: camX, y: camY, z: stopZ });
    const group = new THREE.Group();
    scene.add(group);

    // Caja de la sala, vista desde adentro
    const deep = back - front;
    const skin = Object.assign(paint(color), { side: THREE.BackSide });
    const open = new THREE.MeshBasicMaterial({ visible: false }); // sin fondo: ahí va la pared con la letra
    const box = new THREE.Mesh(new THREE.BoxGeometry(width, RH, deep), [skin, skin, skin, skin, open, last ? skin : open]);
    box.position.set(0, floor + RH / 2, back - deep / 2);
    box.receiveShadow = true;
    group.add(box);

    let hinge: THREE.Group | null = null, screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
    if (!last) {
      // Pared con la letra siguiente
      const accent = NAME[i + 1] === 'Í';
      const HL = (tall ? 6.6 : 8.2) * (accent ? (H < 500 ? 0.64 : 0.8) : 1);
      const g = glyph(NAME[i + 1], tall, HL);
      const y = -HL * (accent ? 0.64 : 0.5);
      const w = wall(width, RH, g.outer.map((o) => move(o, 0, y - floor - RH / 2)).map((o) => o.map((p) => p.setY(clamp(p.y, -RH / 2 + 0.02, RH / 2 - 0.02)))),
        g.inner.map((o) => move(o, 0, y - floor - RH / 2)), THICK, paint(color), paint(colors[i + 1], 0.94));
      w.position.set(0, floor + RH / 2, front);
      group.add(w);
      doors.push({ x: g.door.x, y: y + g.door.y, front });

      // La pantalla es la puerta: bisagra a la izquierda
      hinge = new THREE.Group();
      hinge.position.set(-SW / 2, 0, slabZ);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.16, SH + 0.16, 0.3), paint(room.dataset.fg!));
      slab.position.set(SW / 2, 0, -0.16);
      slab.castShadow = true;
      screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: shots[i], toneMapped: false }));
      screen.position.set(SW / 2, 0, 0.004);
      hinge.add(slab, screen);
      group.add(hinge);
    }

    // Objetos flotantes, fuera del texto y de la pantalla
    const kind = last ? 'contact' : room.dataset.relief!;
    const ball = kind === 'calendar' ? createBall() : null;
    const geo = ball ? ball.geometry : PROPS[kind]();
    const mat = ball ? (ball.material as THREE.Material) : new THREE.MeshStandardMaterial({ color: room.dataset.prop, roughness: 0.3 });
    Object.assign(mat, { envMap: shine, envMapIntensity: 0.14 });
    const spots: Spot[] = [];
    const rnd = random(i * 97 + 11);
    const block = room.getBoundingClientRect();
    const text = [block.left - 20, block.top - 20, block.right + 20, block.bottom + 20];
    const spot = (p: THREE.Vector3, k: number, more: Actor) => spots.push({ p, o: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(), w: new THREE.Vector3(), r: more.r, k, do: more });
    // En primer plano, abajo, una fila con la coreografía de la sala. Solo si no tapa el texto.
    const rowAt = D * 0.72, u = rowAt * V;
    const free = (H - block.bottom) / H;
    if (!tall && !last && free > 0.14) for (const a of lineup(kind, u, u * A, rnd)) {
      const p = new THREE.Vector3(camX + a.x, camY + a.y, stopZ - rowAt + a.z);
      if (kind === 'calendar') { // pican en el piso de verdad y suben hasta donde no molestan
        p.y = floor + 0.62 * a.k;
        const under = a.nx * W > block.right;
        a.hop = Math.max(0.3, camY - (0.5 - (under ? 0.09 : Math.min(0.2, free - 0.05)) * (0.75 + 0.25 * rnd())) * u - 0.62 * a.k - p.y);
      }
      spot(p, a.k, a);
    }
    const count = spots.length ? spots.length + 7 : small ? 12 : 18;
    for (let tries = 0; tries < 900 && spots.length < count; tries++) {
      const z = lerp(front + 0.9, stopZ - 2.6, rnd());
      const dist = stopZ - z;
      const nxp = rnd() * 1.1 - 0.05, nyp = rnd() * 1.1 - 0.05;
      const k = tall ? lerp(0.5, 0.9, rnd()) : lerp(0.75, 1.35, rnd());
      const px = nxp * W, py = nyp * H, rad = ((k * 0.7) / (dist * V)) * H;
      const hits = (b: number[]) => px > b[0] - rad && px < b[2] + rad && py > b[1] - rad && py < b[3] + rad;
      const cx = ((0 - camX) / (D * V * A) + 0.5) * W, cy = (0.5 + camY / (D * V)) * H;
      const sw = (SW / (D * V)) * H, sh = (SH / (D * V)) * H;
      const behind = z < slabZ - 1.2 && k < 0.95; // detrás de la pantalla pueden asomar, sin atravesarla cuando se inclina
      if (py < (H < 500 ? 40 : 58) + rad || rad > H * 0.13 || hits(text) || (!last && !behind && hits([cx - sw / 2, cy - sh / 2, cx + sw / 2, cy + sh / 2]))) continue;
      const p = new THREE.Vector3(camX + (nxp - 0.5) * dist * V * A, camY + (0.5 - nyp) * dist * V, z);
      if (p.y < floor + k * 0.6 || spots.some((s) => s.p.distanceTo(p) < (s.k + k) * 0.75)) continue;
      spot(p, k, { nx: nxp, r: rnd() * 6.28, k, row: false, j: spots.length, base: rnd() * 6.28, way: spots.length % 2 ? 1 : -1, hop: 0 });
    }
    const props = new THREE.InstancedMesh(geo, mat, spots.length);
    props.castShadow = props.receiveShadow = true;
    props.frustumCulled = false;
    group.add(props);
    const zone = { start: back + THICK, end: front - THICK };
    back = front - THICK;
    return { group, hinge, screen, props, spots, zone, ball: !!ball, turn: 0, spin: 0, slabZ, kind, u, came: 0, gears: 0 };
  });

  // ---- Cursor ----
  const mouse = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let inside = false;
  const point = (e: PointerEvent) => {
    mouse.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    inside = true;
  };
  addEventListener('pointermove', point, { passive: true });
  addEventListener('pointerdown', point, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => (inside = false));
  for (const ev of ['pointerup', 'pointercancel'] as const)
    addEventListener(ev, (e) => { if (e.pointerType !== 'mouse') inside = false; }, { passive: true });
  const touch = matchMedia('(hover: none)').matches;
  const stopY = (i: number) => H * (START + (i - 1) * LEN + GO[1] + 0.14);
  // Las letras del nombre son el menú: cada una lleva a su sala.
  const letterAt = () => {
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(letters.map((l) => l.panel!))[0];
    return hit ? (hit.object.userData.i as number) : -1;
  };
  let hover = -1;
  canvas.addEventListener('click', (e) => {
    if (fly || dive) return;
    point(e as PointerEvent);
    if (scrollY > H * 0.3) {
      if (storyAt()) openStory(room - 1);
      return;
    }
    const i = letterAt();
    if (i === 0) scrollToY(stopY(1), false, 1);
    else if (i > 0) { flyTo(i); }
  });

  /** Lugar de la cámara para cada punto del scroll: se alinea con la letra, la cruza y se acomoda en la sala. */
  const pose = (s: number) => {
    const n = clamp(Math.floor(s / LEN), 0, rooms.length - 1);
    const local = s - n * LEN;
    const a = stops[n], b = stops[n + 1], door = doors[n];
    const k = seg(local, GO[0], GO[1]);
    const z = lerp(a.z, b.z, k);
    const into = seg(a.z - z, 0, (a.z - door.front) * 0.85);
    const exit = door.front - THICK * 0.6;
    const out = seg(exit - z, 0, exit - b.z);
    return { n, local, k, z, x: lerp(lerp(a.x, door.x, into), b.x, out), y: lerp(lerp(a.y, door.y, into), b.y, out) };
  };

  // Sombras: la luz acompaña a la cámara en saltos de un píxel de sombra, así los bordes no vibran.
  const up = new THREE.Vector3(0, 1, 0), sunDir = new THREE.Vector3(), sunRight = new THREE.Vector3(), sunUp = new THREE.Vector3();
  const light = { x: -7.5, y: 11 };
  /** En la entrada la luz sigue al cursor y las sombras se mueven adentro de las letras. */
  const turnSun = (k: number) => {
    sunDir.set(lerp(-7.5, light.x, k), lerp(11, light.y, k), 16).normalize();
    sunRight.crossVectors(up, sunDir).normalize();
    sunUp.crossVectors(sunDir, sunRight);
  };
  turnSun(0);
  const texel = 30 / sun.shadow.mapSize.x;
  const aim = new THREE.Vector3();
  const placeSun = (x: number, y: number, z: number) => {
    aim.set(x + 1.5, y - 3, z - 13);
    const u = aim.dot(sunRight), v = aim.dot(sunUp);
    aim.addScaledVector(sunRight, Math.round(u / texel) * texel - u).addScaledVector(sunUp, Math.round(v / texel) * texel - v);
    sun.target.position.copy(aim);
    sun.position.copy(aim).addScaledVector(sunDir, 20.8);
  };

  const bg = new THREE.Color(HERO.bg);
  // Calentamiento: cada sala se dibuja una vez antes de mostrar nada, para que después no haya tirones.
  const dummy = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), new THREE.MeshBasicMaterial({ map: films.any(), toneMapped: false }));
  dummy.visible = false;
  scene.add(dummy);
  scene.background = bg;
  shots.forEach((t) => renderer.initTexture(t));
  await renderer.compileAsync(scene, camera);
  for (const stop of stops) {
    camera.position.set(stop.x, stop.y, stop.z);
    placeSun(stop.x, stop.y, stop.z);
    renderer.render(scene, camera);
  }

  // Si el equipo no llega, baja la resolución de a poco en vez de trabarse.
  let ratio = renderer.getPixelRatio(), slow = 0;
  const adapt = (dt: number) => {
    if (dt >= 0.1) return; // la ventana estuvo tapada o en pausa: no es falta de potencia
    slow = clamp(slow + (dt > 0.021 ? 1 : -0.6), 0, 60);
    if (slow < 40 || ratio <= 0.8) return;
    slow = 0;
    ratio = Math.max(0.8, ratio * 0.82);
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
  };

  const wash = stage.querySelector<HTMLElement>('[data-wash]')!;
  const paints = [HERO.bg, ...colors].map((c) => new THREE.Color(c));
  const end = track.offsetHeight;
  const eye = { x: 0, y: 0 };
  const swipe = new THREE.Vector3(), from = new THREE.Vector3(), touchAt = new THREE.Vector3(), away = new THREE.Vector3();
  let fly: { i: number; t: number; landed: boolean; map: boolean } | null = null;
  let at = scrollY / H - START; // scroll suavizado: la cámara tiene inercia
  let vel = 0;
  let free = false; // enlaces del menú, Inicio/Fin y barra de scroll: van directo, sin frenar en cada sala
  let room = 0, since = -9; // sala actual y cuándo se llegó
  const last = rooms.length;
  const stopAt = (i: number) => (i <= 0 ? -START : (i - 1) * LEN + GO[1] + 0.14);
  const inRoom = (v: number) => {
    for (let i = 0; i <= last; i++) if (v >= (i ? (i - 1) * LEN + GO[1] - 0.004 : -9) && v <= (i < last ? i * LEN + GO[0] : 1e9)) return i;
    return -1;
  };
  room = Math.max(0, inRoom(at));
  const jump = () => (free = true);
  document.querySelectorAll('a[href^="#"]:not([data-go])').forEach((el) => el.addEventListener('click', jump));
  addEventListener('keydown', (e) => { if (e.key === 'End' || e.key === 'Home') jump(); });
  addEventListener('pointerdown', (e) => { if (e.clientX >= document.documentElement.clientWidth) jump(); });
  let prev = gsap.ticker.time, born = -1, theme = -2, ink = '';
  let lastY = scrollY, still = 0, dir = 1, held = false;
  let wasIn = false, mapAt = -1;
  let lastZ = 0, speed = 0, tipHalf = 0, tipFor = -1;
  addEventListener('touchstart', () => (held = true), { passive: true });
  for (const ev of ['touchend', 'touchcancel'] as const) addEventListener(ev, () => (held = false), { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') held = true; });
  addEventListener('pointerup', () => (held = false));

  // ---- Mapa de letras ----
  const mapKeys = [...stage.querySelectorAll<HTMLButtonElement>('[data-map] button')];
  const flyTo = (i: number, map = false) => {
    if (fly || dive) return;
    free = false;
    fly = { i, t: 0, landed: false, map };
    lenis?.stop();
  };
  mapKeys.forEach((b, i) => b.addEventListener('click', () => { if (i + 1 !== room) flyTo(i, true); }));

  // ---- Historia: la cámara entra en la pantalla y se abre la página del proyecto ----
  let dive: { i: number; t: number; dir: 1 | -1; open: boolean } | null = null;
  const main = document.querySelector<HTMLElement>('main')!;
  const storyOf = (i: number) => document.querySelector<HTMLElement>(`[data-case="${rooms[i]?.querySelector<HTMLElement>('[data-story]')?.dataset.story}"]`);
  const storyAt = () => {
    if (!room || theme !== room || !storyOf(room - 1)) return false;
    ray.setFromCamera(mouse, camera);
    return ray.intersectObject(list[room - 1].screen!).length > 0;
  };
  const openStory = (i: number, push = true) => {
    if (fly || dive) return;
    dive = { i, t: 0, dir: 1, open: false };
    lenis?.stop();
    if (push) history.pushState({ story: i }, '', rooms[i].querySelector<HTMLAnchorElement>('[data-story]')!.href);
  };
  const showStory = (i: number, on: boolean) => {
    const el = storyOf(i)!;
    el.hidden = !on;
    main.inert = on;
    el.querySelectorAll('video').forEach((v) => {
      if (!on) return v.pause();
      if (!v.src) v.src = v.dataset.src!;
      v.play().catch(() => {});
    });
    if (on) { el.scrollTop = 0; el.focus({ preventScroll: true }); }
    else rooms[i].querySelector<HTMLElement>('[data-story]')?.focus({ preventScroll: true });
  };
  const closeStory = () => {
    if (!dive) return;
    if (dive.open) showStory(dive.i, false);
    dive.open = false;
    dive.dir = -1;
  };
  document.querySelectorAll<HTMLAnchorElement>('[data-story]').forEach((el) => el.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // abrir en otra pestaña sigue andando
    e.preventDefault();
    openStory(room - 1);
  }));
  document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => history.back()));
  addEventListener('popstate', (e) => {
    if (e.state?.story !== undefined) openStory(e.state.story, false);
    else closeStory();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (dive?.open) history.back(); }
    // Con la escena tomada, las teclas no mueven la página de atrás.
    else if ((fly || (dive && !dive.open)) && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  });

  gsap.ticker.add((time) => {
    if (dive?.open) { prev = time; return; } // la historia tapa todo: no hay nada que dibujar
    const y = scrollY;
    const raw = Math.min(0.1, time - prev);
    prev = time;
    if (y > end - 4) { // más abajo no hay 3D: no gasta batería
      films.play(-1);
      at = y / H - START;
      vel = 0;
      room = last;
      still = Math.abs(y - lastY) > 0.5 ? 0 : still + raw;
      lastY = y;
      if (still > 0.3) free = false; // terminó el salto del menú: al volver a subir, otra vez sala por sala
      return;
    }
    const dt = Math.min(0.04, raw);
    if (born < 0) born = time;
    const age = time - born;
    if (age > 1.5) adapt(raw);

    // ---- Scroll con inercia ----
    let goal = y / H - START;
    if (Math.abs(y - lastY) > Math.max(0.5, raw * 90)) { dir = Math.sign(y - lastY); still = 0; } else still += dt;
    lastY = y;
    const here0 = inRoom(at);
    if (here0 >= 0 && here0 !== room) { room = here0; since = time; }
    if (!free && !fly) {
      // Un gesto avanza una sola sala, y al llegar hay un momento para mirar antes de seguir.
      const wait = time - since < DWELL;
      const lo = wait ? (room ? stopAt(room) - 0.13 : -START) : stopAt(room - 1);
      const hi = wait ? stopAt(room) + 0.3 : room < last ? stopAt(room + 1) : 1e9;
      const inside = clamp(goal, lo, hi);
      if (inside !== goal) {
        goal = inside;
        lastY = (goal + START) * H;
        lenis?.scrollTo(lastY, { immediate: true, force: true });
      }
    }
    // La cámara sigue al scroll con inercia y con un tope de velocidad.
    if (free) {
      at += (goal - at) * (1 - Math.exp(-dt * 13));
      vel = 0;
      if (still > 0.3 && Math.abs(goal - at) < 0.01) { free = false; since = -9; } // quien saltó a propósito no espera la pausa de la sala
    } else {
      const lag = 0.38, w = 2 / lag, e = 1 / (1 + w * dt + 0.48 * (w * dt) ** 2 + 0.235 * (w * dt) ** 3);
      const gap = clamp(at - goal, -PACE * lag, PACE * lag);
      const aimAt = at - gap;
      const tmp = (vel + w * gap) * dt;
      vel = (vel - w * tmp) * e;
      at = aimAt + (gap + tmp) * e;
    }
    if (Math.abs(goal - at) < 0.0004) { at = goal; vel = 0; }
    const p = pose(at);
    const { n, local, k } = p;
    // Nadie queda a mitad de una letra: si el scroll se detiene ahí, termina de cruzar.
    if (!free && !fly && !held && still > 0.14 && inRoom(goal) < 0) {
      still = 0;
      const g = Math.floor(goal / LEN);
      scrollToY((stopAt(dir > 0 ? g + 1 : g) + START) * H, false, 0.8);
    }

    // ---- Cámara ----
    let { x, y: cy, z } = p;
    const ahead = pose(at + 0.02);
    const dz = Math.min(-1e-4, ahead.z - z);
    const arc = Math.sin(Math.PI * k);
    let yaw = clamp((p.x - ahead.x) / -dz, -0.8, 0.8) * 0.5 * arc;
    let roll = -yaw * 0.35 + arc * (n % 2 ? -0.05 : 0.05);
    let veil = 0;
    // Entrada: la cámara llega de costado, muestra la profundidad de las letras y se acomoda de frente.
    const home0 = n === 0 && !fly ? 1 - seg(local, 0, 0.5) : 0;
    const land = 1 - (1 - clamp((age - 0.1) / 2.6)) ** 4;
    const orbit = home0 * ((1 - land) * (tall ? 0.45 : 0.52) + eye.x * (tall ? 0.05 : 0.065));
    if (orbit) {
      const r = z * (1 - (1 - land) * 0.22 * home0);
      x += Math.sin(orbit) * r;
      z = Math.cos(orbit) * r;
      yaw += orbit;
      roll += (1 - land) * home0 * -0.07;
    }
    light.x += ((inside ? mouse.x * 13 : -7.5 + Math.sin(time * 0.5) * 4) - light.x) * dt * 3.5;
    light.y += ((inside ? 9.5 + mouse.y * 6 : 11 + Math.cos(time * 0.4) * 2) - light.y) * dt * 3.5;
    turnSun(z > -THICK ? home0 : 0);
    if (fly) {
      // Clic en una letra: la cámara se mete en esa letra y sale en su sala.
      fly.t += dt;
      const l = letters[fly.i], t = clamp(fly.t / (fly.map ? 0.55 : FLY[0]));
      if (!fly.landed) {
        if (fly.map) { // desde el mapa: un envión corto y cambia de sala
          z -= t * t * 2;
          veil = seg(t, 0.25, 1);
        } else {
        const g = t * t * (1.6 * t - 0.6); // toma impulso hacia atrás y se lanza
        const side = smooth(clamp(t * 1.25));
        x = lerp(stops[0].x, l.x + l.g.door.x, side);
        cy = lerp(stops[0].y, l.y + l.g.door.y, side);
        z = lerp(Dh, -THICK - 0.15, g);
        roll = Math.sin(Math.PI * t) * 0.12 * (l.x > 0 ? -1 : 1);
        yaw = 0;
        veil = seg(t, 0.86, 1);
        }
        if (t >= 1) {
          fly.landed = true;
          fly.t = 0;
          lenis?.scrollTo(stopY(fly.i + 1), { immediate: true, force: true });
          at = stopY(fly.i + 1) / H - START;
          const r = list[fly.i];
          r.turn = -1.1; // la pantalla llega girando
          r.spin = 0;
          r.came = 0;
          veil = 1;
          lastZ = NaN;
        }
      } else {
        const g = 1 - (1 - clamp(fly.t / FLY[1])) ** 4;
        z = stops[fly.i + 1].z + (1 - g) * 2.9;
        roll = (1 - g) * -0.1;
        veil = 1 - seg(fly.t, 0, 0.8);
        if (fly.t >= FLY[1]) { fly = null; vel = 0; room = inRoom(at); since = time; lenis?.start(); lastY = scrollY; still = 0; }
      }
    }
    if (dive) {
      dive.t = clamp(dive.t + (dive.dir * dt) / 1.15);
      const e = smooth(dive.t);
      x = lerp(x, 0, smooth(clamp(dive.t * 1.4)));
      cy = lerp(cy, 0, smooth(clamp(dive.t * 1.4)));
      z = lerp(z, list[dive.i].slabZ + Math.min(SW / (V * A), SH / V) * 0.8, e * e);
      veil = seg(dive.t, 0.68, 1);
    }
    const flying = !!fly;
    const vz = Number.isFinite(lastZ) ? (z - lastZ) / Math.max(dt, 0.001) : 0;
    lastZ = z;
    speed += (clamp(vz, -60, 60) - speed) * (1 - Math.exp(-dt * 8));
    eye.x += ((inside ? mouse.x : 0) - eye.x) * dt * 3;
    eye.y += ((inside ? mouse.y : 0) - eye.y) * dt * 3;
    const calm = 1 - arc;
    // Quieta respira apenas; en marcha se abre el ángulo y se siente la velocidad.
    camera.position.set(x + (eye.x * 0.26 + Math.sin(time * 0.45) * 0.05) * calm, cy + (eye.y * 0.2 + Math.sin(time * 0.6) * 0.05) * calm, z);
    camera.rotation.set(eye.y * -0.02 * calm, yaw + eye.x * 0.035 * calm, roll);
    const fov = FOV + 13 * smooth(clamp(Math.abs(speed) / 34));
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    placeSun(x, cy, z);
    const now = fly && !fly.landed && !fly.map ? 0 : pose(at).n;
    bg.copy(paints[z > -THICK ? 0 : (z < doors[now].front ? now : Math.max(0, now - 1)) + 1]);

    // ---- Nombre ----
    // Al cargar, las letras se hunden de a una. Después, la señalada se llena; sin mouse se turnan.
    const ready = age > INTRO + 1.5;
    const home = ready && !flying && n === 0 && local < 0.12;
    hover = !home ? -1 : inside && !touch ? letterAt() : Math.floor(time / 1.7) % 7;
    const front = z > -4;
    heroWall.visible = z > -THICK;
    letters.forEach((l, i) => {
      if (front) {
        const want = age < INTRO + i * 0.11 ? 1 : i === hover ? 1 : 0;
        l.vel += ((want - l.push) * 150 - l.vel * 15) * dt;
        l.push += l.vel * dt;
        if (l.push > 1) { l.push = 1; l.vel *= -0.25; } // hace tope al ras de la pared
        l.panel!.position.z = -THICK - 0.5 + l.push * (THICK + 0.36);
      }
      l.panel!.visible = front && (i !== 0 || k < 0.02);
    });
    const hand = !touch && inside && (hover >= 0 || (!dive && !fly && storyAt())) ? 'pointer' : '';
    if (canvas.style.cursor !== hand) canvas.style.cursor = hand;
    if (hover !== tipFor) {
      tipFor = hover;
      tip.classList.toggle('is-on', hover >= 0);
      if (hover >= 0) {
        tip.textContent = rooms[hover].dataset.label!;
        tip.style.setProperty('--bg', colors[hover]);
        tip.style.setProperty('--fg', rooms[hover].dataset.fg!);
        tipHalf = tip.offsetWidth / 2 + 12;
      }
    }
    if (hover >= 0) {
      const l = letters[hover];
      v3.set(l.x, l.y - 0.18, 0).project(camera);
      tip.style.transform = `translate(${clamp((v3.x * 0.5 + 0.5) * W, tipHalf, W - tipHalf).toFixed(1)}px, ${((0.5 - v3.y * 0.5) * H).toFixed(1)}px) translate(-50%, 0)`;
    }

    // ---- Salas: solo se dibuja la actual y la que se ve por la letra ----
    const c = fly?.landed ? pose(at) : p;
    const on = flying && !fly!.landed ? -1 : c.local > GO[1] - 0.3 ? c.n : c.local < 0.3 ? c.n - 1 : -1;
    films.play(on);
    films.warm(on + 1);
    ray.setFromCamera(mouse, camera);
    // Velocidad del cursor sobre el plano de los objetos, para barrerlos.
    if (inside) {
      ray.ray.at(D * 0.8, touchAt);
      swipe.copy(touchAt).sub(from).divideScalar(Math.max(dt, 0.004));
      if (swipe.length() > 60 || Math.abs(speed) > 4) swipe.set(0, 0, 0);
      from.copy(touchAt);
    } else swipe.set(0, 0, 0);
    list.forEach((r, i) => {
      r.group.visible = z > r.zone.end && z < r.zone.start + 45 && i <= c.n + 1;
      if (!r.group.visible) return;
      if (r.hinge) {
        // Puerta con peso: llega entornada, se acomoda de frente y se abre con envión.
        const want = i === c.n ? -0.75 * (1 - seg(c.local, 0.72, GO[1] - 0.05)) : i === c.n - 1 ? -1.8 * seg(c.local, OPEN[0], OPEN[1]) : i < c.n ? -1.8 : -0.75;
        r.spin += ((want - r.turn) * 30 - r.spin * 7.6) * dt;
        r.turn += r.spin * dt;
        const rest = 1 - clamp(Math.abs(r.turn) / 0.8);
        r.hinge.rotation.y = r.turn + rest * eye.x * 0.06;
        r.hinge.rotation.x = rest * eye.y * -0.07;
        const f = films.ready(i);
        const mat = r.screen!.material;
        const map = f ? f.map : shots[i];
        if (mat.map !== map) { mat.map = map; mat.needsUpdate = true; }
        if (f) { // el video entra a lo ancho, sin cortarse
          const q = f.el.videoWidth / f.el.videoHeight / (SW / SH);
          map.repeat.set(1, q);
          map.offset.set(0, (1 - q) / 2);
        }
      }
      // Objetos: el cursor los barre, la cámara los arrastra al pasar y chocan entre sí.
      // La fila sube cuando se llega a la sala, de izquierda a derecha.
      r.came = clamp(r.came + (((i === c.n && c.local > 0.95) || (i === c.n - 1 && c.local < 0.4)) ? dt : -dt * 1.5) / 1.5);
      r.gears += dt * (0.4 + Math.min(4, Math.abs(speed) * 0.35));
      const drag = Math.exp(-dt * 1.7), dragSpin = Math.exp(-dt * 0.9);
      r.spots.forEach((sp, j) => {
        v3.copy(sp.p).add(sp.o);
        if (inside) {
          const near = ray.ray.distanceToPoint(v3), reach = 0.6 + sp.k;
          if (near < reach) {
            ray.ray.closestPointToPoint(v3, one);
            const f = (reach - near) * dt;
            away.copy(v3).sub(one).normalize().multiplyScalar(26 * f).addScaledVector(swipe, 5 * f);
            sp.v.add(away);
            sp.w.x -= away.y * 1.6; sp.w.y += away.x * 1.6; sp.w.z -= away.x * 0.5;
          }
        }
        const gap = v3.distanceTo(camera.position);
        if (gap < 5 && Math.abs(speed) > 3) {
          away.copy(v3).sub(camera.position).setZ(0).normalize();
          const f = (1 - gap / 5) * Math.abs(speed) * dt;
          sp.v.addScaledVector(away, f * 1.5);
          sp.v.z += Math.sign(speed) * f * 0.8;
          sp.w.x += away.y * f; sp.w.y -= away.x * f;
        }
        for (let m = j + 1; m < r.spots.length; m++) {
          const other = r.spots[m];
          one.copy(other.p).add(other.o).sub(v3);
          const min = (sp.k + other.k) * 0.52, d = one.length();
          if (d >= min || d < 1e-4) continue;
          one.multiplyScalar(((min - d) / d) * 14 * dt);
          sp.v.sub(one);
          other.v.add(one);
          sp.w.z += one.x; other.w.z -= one.x;
        }
        sp.v.addScaledVector(sp.o, -dt * 7).multiplyScalar(drag).clampLength(0, 14);
        sp.o.addScaledVector(sp.v, dt);
        sp.w.multiplyScalar(dragSpin).clampLength(0, 9);
        sp.a.addScaledVector(sp.w, dt);
        // Vuelven de a poco a mirar de frente, por el camino corto.
        if (!r.ball) { sp.w.x -= Math.sin(sp.a.x) * dt * 2.2; sp.w.y -= Math.sin(sp.a.y) * dt * 2.2; sp.w.z -= Math.sin(sp.a.z) * dt * 2.2; }
        act(r.kind, sp.do, time, r.gears);
        const loose = 1 - now3d.still; // las filas no flotan: hacen su número
        quat.setFromEuler(eul.set(
          sp.a.x + now3d.rx + Math.sin(time * 0.5 + sp.r) * 0.3 * loose,
          sp.a.y + now3d.ry + (r.ball && loose ? time * 0.25 + sp.r : Math.sin(time * 0.6 + sp.r * 2) * 0.5 * loose),
          sp.a.z + now3d.rz + Math.sin(time * 0.35 + sp.r * 3) * 0.3 * loose));
        v3.copy(sp.p).add(sp.o);
        v3.y += Math.sin(time * 0.8 + sp.r) * 0.16 * loose + now3d.y;
        if (sp.do.row) v3.y -= (1 - clamp(r.came * 1.8 - sp.do.nx * 0.8)) ** 3 * r.u * 0.3;
        r.props.setMatrixAt(j, m4.compose(v3, quat, one.set(now3d.sx, now3d.sy, now3d.sx).multiplyScalar(sp.k)));
      });
      r.props.instanceMatrix.needsUpdate = true;
    });

    // ---- Textos y menú: solo tocan la página cuando algo cambia ----
    const active = dive && dive.t > 0.12 ? -1 : fly ? (fly.landed && fly.t > 0.7 ? fly.i + 1 : -1) : age < INTRO + 0.7 && n === 0 && local < 0.12 ? -1 : local > GO[1] - 0.2 ? n + 1 : local < 0.13 ? n : -1;
    if (active !== theme) {
      theme = active;
      panels.forEach((el, i) => el.classList.toggle('is-on', i === active));
    }
    const here = z > 1 ? -1 : z < doors[c.n].front - THICK / 2 ? c.n : c.n - 1;
    const color = here < 0 ? HERO.ink : rooms[here].dataset.fg!;
    if (color !== ink) document.body.style.setProperty('--nav', (ink = color));
    const shade = veil.toFixed(3);
    if (wash.style.opacity !== shade) wash.style.opacity = shade;
    if (veil) wash.style.background = fly ? colors[fly.i] : '#f3eadb';
    const inner = fly ? fly.landed || fly.map : room > 0;
    if (inner !== wasIn) { wasIn = inner; stage.classList.toggle('is-in', inner); }
    const key = fly ? fly.i + 1 : room;
    if (key !== mapAt) { mapAt = key; mapKeys.forEach((b, i) => (i + 1 === key ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
    renderer.render(scene, camera);
    if (dive) {
      if (dive.dir > 0 && dive.t >= 1) { dive.open = true; films.play(-1); showStory(dive.i, true); }
      else if (dive.dir < 0 && dive.t <= 0) { dive = null; vel = 0; still = 0; lastY = scrollY; lenis?.start(); }
    }
  });
  document.documentElement.classList.add('bq-ready');

  document.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!fly) scrollToY(stopY(1), false, 2);
  }, true));
}

/** Azar repetible, para que cada sala quede siempre igual. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
