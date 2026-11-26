export const reduced = document.documentElement.classList.contains('reduce');
export const coarse = window.matchMedia('(pointer: coarse)').matches;
export const isMobile = () => window.innerWidth < 821;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

