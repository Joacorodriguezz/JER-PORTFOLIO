// Capturas en Chrome a distintas posiciones de scroll. Uso: node tools/shots.mjs <w> <h> <prefijo> <pos...>
// pos: número = px, "2.5v" = 2.5 veces el alto de pantalla.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [, , W, H, name, ...ys] = process.argv;
const w = +W, h = +H, mobile = w < 500;
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
await p.goto(process.env.URL || 'http://localhost:4321/', { waitUntil: 'networkidle' });
await p.waitForTimeout(4500);
for (const y of ys) {
  const target = y.endsWith('v') ? parseFloat(y) * h : parseFloat(y);
  const cur = await p.evaluate(() => scrollY);
  const steps = 14;
  for (let i = 1; i <= steps; i++) { await p.evaluate((v) => window.scrollTo(0, v), cur + ((target - cur) * i) / steps); await p.waitForTimeout(40); }
  await p.waitForTimeout(1600);
  const info = await p.evaluate(() => ({ sy: Math.round(scrollY), theme: document.querySelector('.nav').dataset.theme, h: document.documentElement.scrollHeight }));
  console.log(y, JSON.stringify(info));
  await p.screenshot({ path: `screenshots/${name}-${y}.png` });
}
console.log('errores:', errs);
await b.close();
