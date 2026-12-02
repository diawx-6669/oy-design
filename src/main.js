import './styles/base.css';
import './styles/signature.css';
import './styles/landing.css';

import { startSmoothScroll, ScrollTrigger, reduced } from './lib/motion.js';
import { applyLang, bindLangSwitch, onLang, onBeforeLang, lang } from './i18n.js';
import { ROSETTE_D, feltTexture, grainTexture } from './lib/shapes.js';
import { mountZones } from './lib/syrmaq.js';
import { initCursor } from './lib/cursor.js';
import { initMagnetic } from './lib/magnetic.js';
import { revertAll, resplitAll, revealOnScroll } from './lib/split.js';
import { MEANINGS } from './oyu.js';
import { runLoader } from './sections/loader.js';
import { initHero } from './sections/hero.js';
import { initManifesto } from './sections/manifesto.js';
import { initHow } from './sections/how.js';
import { initMedal } from './sections/medal.js';
import { initGallery } from './sections/gallery.js';
import { initFinal } from './sections/final.js';
import { initSeams } from './sections/seams.js';
import { initTransitions } from './lib/transition.js';

document.documentElement.classList.add('js');
document.getElementById('rosette').setAttribute('d', ROSETTE_D);
document.documentElement.style.setProperty('--felt-tex', feltTexture());
document.documentElement.style.setProperty('--grain-tex', grainTexture());

applyLang();
bindLangSwitch();
const lenis = startSmoothScroll();
window.__lenis = lenis;
if (lenis) lenis.scrollTo(0, { immediate: true });
history.scrollRestoration = 'manual';

initCursor();
initMagnetic();
initTransitions();

const hero = initHero();
initManifesto();
initHow();
initMedal();
initGallery();
const final = initFinal();

/* сырмақ zones and their patch labels */
mountZones(ScrollTrigger);
const zoneLabels = () => document.querySelectorAll('[data-zone-meaning]').forEach((i) => {
  const [name, meaning] = MEANINGS[i.dataset.zoneMeaning][lang()];
  i.textContent = meaning;
  i.previousElementSibling.textContent = name;
});
zoneLabels();

/* headings that rise on scroll */
document.querySelectorAll('.medal__title, .gallery__title, .final__title').forEach((el) => revealOnScroll(el, { stagger: 0.035 }));

/* nav colour follows the felt under it; hides on the way down */
const nav = document.getElementById('nav');
document.querySelectorAll('section[data-theme], footer[data-theme]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 40px', end: 'bottom 40px',
    onToggle: (self) => { if (self.isActive) nav.classList.toggle('is-dark', sec.dataset.theme === 'dark'); },
  });
});
if (!reduced) {
  ScrollTrigger.create({
    start: 'top -200', end: 'max',
    onUpdate: (self) => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 600),
  });
}

onBeforeLang(() => revertAll());
onLang(() => { resplitAll(); zoneLabels(); requestAnimationFrame(() => ScrollTrigger.refresh()); });

const seams = initSeams();

runLoader({
  onReveal: () => hero.intro(),
  onDone: () => { ScrollTrigger.refresh(); },
});

window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
