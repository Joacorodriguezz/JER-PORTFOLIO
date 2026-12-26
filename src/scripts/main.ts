import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initSmooth } from './smooth';
import { initHero } from './hero';
import { initScene } from './scene';
import { initYears } from './years';
import { initStack } from './stack';
import { initContact } from './contact';
import { initNav } from './nav';
import { fitTitles } from './fit';

// Orden importa: los pines (proyectos) se crean antes que los triggers que dependen del layout posterior.
initSmooth();
initHero();
initScene();
initYears();
initStack();
initContact();
initNav();
fitTitles();

// Fuentes e imágenes cambian alturas: recalcular una vez que todo cargó.
window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());

