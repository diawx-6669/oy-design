/* Gallery: twelve people, twelve ou. A horizontal run that tilts with scroll speed. */
import { gsap, ScrollTrigger, reduced, scrollVelocity } from '../lib/motion.js';
import { generateOyu, PRESETS, MEANINGS } from '../oyu.js';
import { renderFlat } from '../lib/oyu-dom.js';
import { lang, onLang } from '../i18n.js';

export const galleryState = { progress: 0, track: null, cards: [] };

export function initGallery() {
  const section = document.getElementById('gallery');
  const pin = section.querySelector('.gallery__pin');
  const track = document.getElementById('galleryTrack');
  const items = PRESETS.map((p, i) => ({ p, o: generateOyu(p, { id: `g${i}` }) }));
  track.innerHTML = items.map(({ p, o }, i) => {
    const darkBg = ['#1F2A44', '#141414', '#B4532A'].includes(o.palette.bg);
    return `<li class="gcard" style="--c:${o.palette.bg};--fg-on:${darkBg ? '#F1E9DC' : '#141414'}">
      <a class="gcard__link" href="create.html?preset=${i}" data-transition aria-label="${p.name}">
        <div class="gcard__oyu">${renderFlat(o, { filter: darkBg ? 'felt-cut-dark' : 'felt-cut' })}<span class="gcard__num tag">№ ${String(i + 1).padStart(2, '0')}</span></div>
      </a>
      <p class="gcard__cap"><b>${p.name}</b><i data-core="${p.core}"></i></p>
    </li>`;
  }).join('');
  const caps = () => track.querySelectorAll('[data-core]').forEach((el) => { el.textContent = MEANINGS[el.dataset.core][lang()][1]; });
  caps();
  onLang(caps);
  galleryState.track = track;
  galleryState.cards = [...track.children];
  if (reduced) return {};

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, { x: () => -dist(), ease: 'none' });
    const st = ScrollTrigger.create({
      trigger: section, start: 'top top', end: () => `+=${dist()}`,
      pin, scrub: 0.7, anticipatePin: 1, animation: tween, invalidateOnRefresh: true,
      onUpdate: (self) => { galleryState.progress = self.progress; },
    });
    /* lean with the speed of the scroll, settle when it stops */
    const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3.out' });
    const tick = () => skew(gsap.utils.clamp(-7, 7, -scrollVelocity() * 0.22));
    gsap.ticker.add(tick);
    return () => { st.kill(); tween.kill(); gsap.ticker.remove(tick); gsap.set(track, { clearProps: 'all' }); };
  });
  mm.add('(max-width: 900px)', () => {
    ScrollTrigger.batch(galleryState.cards, {
      start: 'left 95%', horizontal: false,
      onEnter: (b) => gsap.from(b, { clipPath: 'inset(100% 0 0 0)', duration: 0.9, stagger: 0.08, ease: 'expo.out' }),
      once: true,
    });
  });
  return {};
}
