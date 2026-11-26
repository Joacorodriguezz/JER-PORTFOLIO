// Capturas de los ojos del hero en Chrome. Uso: node tools/eye-test.mjs <w> <h> <prefijo>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [, , W, H, name] = process.argv;
const w = +W, h = +H, mobile = w < 500;
const out = 'screenshots/';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:4321/', { waitUntil: 'networkidle' });
await p.waitForTimeout(4800);

// zona de los ojos en pantalla (viewBox 740..1280 x 690..960)
const zone = async () => p.evaluate(() => {
  const s = document.querySelector('.hero svg[data-portrait]').getBoundingClientRect();
  const k = s.width / 2048;
  return { x: s.left + 740 * k, y: s.top + 690 * k, width: 540 * k, height: 280 * k };
});
const shot = async (n, extra = {}) => p.screenshot({ path: `${out}${name}-${n}.png`, clip: { ...(await zone()), ...extra } });
const face = async () => p.evaluate(() => { const s = document.querySelector('.hero svg[data-portrait]').getBoundingClientRect(); return { x: Math.max(0, s.left), y: Math.max(0, s.top), width: Math.min(s.width, innerWidth - Math.max(0, s.left)), height: Math.min(s.height, innerHeight) }; });

if (!mobile) {
  await p.mouse.move(w / 2, h / 2); await p.waitForTimeout(900);
  const pts = { TL: [5, 5], TR: [w - 5, 5], BL: [5, h - 5], BR: [w - 5, h - 5], C: [w * 0.76, h * 0.45] };
  for (const [k, [x, y]] of Object.entries(pts)) { await p.mouse.move(x, y, { steps: 8 }); await p.waitForTimeout(1100); await shot('look-' + k); }
  await p.screenshot({ path: `${out}${name}-face-BR.png`, clip: await face() });
  // parpadeo a mitad
  await p.mouse.move(w * 0.76, h * 0.45); await p.waitForTimeout(800);
  await p.evaluate(() => (window.__jr.hero.blink(), 0));
  await p.waitForTimeout(55); await shot('blink-mid');
  await p.waitForTimeout(400);
  // guiño
  await p.evaluate(() => window.__jr.hero.wink());
  await p.waitForTimeout(300); await shot('wink'); await p.screenshot({ path: `${out}${name}-wink-face.png`, clip: await face() });
  await p.waitForTimeout(1000);
  // sonrisa
  await p.evaluate(() => window.__jr.hero.smile());
  await p.waitForTimeout(700); await p.screenshot({ path: `${out}${name}-smile-face.png`, clip: await face() });
  await p.waitForTimeout(2200);
  // mouse fuera de la ventana -> al frente
  await p.evaluate(() => document.documentElement.dispatchEvent(new MouseEvent('mouseleave')));
  await p.waitForTimeout(1200); await shot('front');
  // scroll hacia abajo
  await p.mouse.move(w * 0.3, h * 0.2);
  await p.evaluate(() => scrollTo(0, innerHeight * 0.5));
  await p.waitForTimeout(1200); await p.screenshot({ path: `${out}${name}-scroll-down.png` });
  // mouse quieto 4 s -> pasea
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
  await p.mouse.move(100, 100); await p.waitForTimeout(5500);
  await shot('idle-a'); await p.waitForTimeout(2600); await shot('idle-b');
} else {
  await p.touchscreen.tap(30, 700); await p.waitForTimeout(1200); await shot('touch-BL');
  await p.touchscreen.tap(w - 20, 40); await p.waitForTimeout(1200); await shot('touch-TR');
  await p.waitForTimeout(6000); await shot('wander-a'); await p.waitForTimeout(2500); await shot('wander-b');
  const f = await p.evaluate(() => { const s = document.querySelector('.hero svg[data-portrait]').getBoundingClientRect(); return { x: s.left + s.width / 2, y: s.top + s.height * 0.42 }; });
  await p.touchscreen.tap(f.x, f.y); await p.waitForTimeout(300); await shot('tap-wink');
}
console.log('errores:', errs);
await b.close();
