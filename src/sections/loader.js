/* Preloader: a thread stitches the rosette, the counter runs, then the rosette
   is cut out and becomes the сырмақ hole the hero shows through. */
import { gsap, reduced, lenis } from '../lib/motion.js';
import { createSeam } from '../lib/keste.js';
import { ROSETTE_D, ROSETTE_INSET } from '../lib/shapes.js';

export function runLoader({ onReveal, onDone }) {
  const loader = document.getElementById('loader');
  if (!loader) { onReveal && onReveal(); onDone && onDone(); return; }
  if (reduced) { loader.remove(); onReveal && onReveal(); onDone && onDone(); return; }
  document.documentElement.classList.add('is-loading');
  lenis && lenis.stop();
  const host = document.getElementById('loaderStitch');
  const num = document.getElementById('loaderNum');
  const S = host.getBoundingClientRect().width;
  const seam = createSeam(host, { color: '#C99A3B', width: 1.25, stitch: 3.4, gap: 2.6, needleScale: 0.42, shadowOffset: 0.4 });
  seam.setPath(ROSETTE_INSET, S, S, '-110 -110 220 220');
  seam.svg.style.width = '100%'; seam.svg.style.height = '100%';

  const ready = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true }))),
  ]);
  let isReady = false;
  ready.then(() => { isReady = true; });
  setTimeout(() => { isReady = true; }, 1100); /* never hold longer than this */

  const state = { p: 0 };
  const tl = gsap.timeline();
  tl.to(state, {
    p: 0.92, duration: 1.0, ease: 'power1.inOut',
    onUpdate: () => { seam.setProgress(state.p); num.textContent = Math.round(state.p * 100); },
  });
  tl.add(() => {
    const finish = () => gsap.to(state, {
      p: 1, duration: 0.18, ease: 'power2.out',
      onUpdate: () => { seam.setProgress(state.p); num.textContent = Math.round(state.p * 100); },
      onComplete: cut,
    });
    if (isReady) finish();
    else { const iv = setInterval(() => { if (isReady) { clearInterval(iv); finish(); } }, 50); }
  });

  function cut() {
    const r = host.getBoundingClientRect();
    const w = window.innerWidth, h = window.innerHeight;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const k = r.width / 220;
    const cover = (Math.hypot(w, h) / 2 / 38) * 1.12;
    const overlay = document.createElement('div');
    overlay.className = 'loader-mask';
    overlay.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="ldm" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><g class="hole"><path d="${ROSETTE_D}" fill="#000" fill-opacity="0"/></g></mask></defs><rect width="${w}" height="${h}" fill="#141414" mask="url(#ldm)"/><g class="hole"><g class="st"></g></g></svg>`;
    document.body.append(overlay);
    /* carry the finished stitch into the overlay so the swap is invisible */
    const st = overlay.querySelector('.st');
    st.innerHTML = seam.svg.querySelector('g[mask]').innerHTML;
    st.querySelectorAll('path').forEach((p) => { p.setAttribute('vector-effect', 'non-scaling-stroke'); p.style.strokeWidth = '2'; if (p.getAttribute('stroke-dasharray')) p.setAttribute('stroke-dasharray', '8 6'); });
    const holes = overlay.querySelectorAll('.hole');
    const holePath = overlay.querySelector('mask path');
    const s = { k: 1, r: 0, o: 0 };
    const apply = () => holes.forEach((g) => g.setAttribute('transform', `translate(${cx} ${cy}) rotate(${s.r}) scale(${k * s.k})`));
    apply();
    loader.style.visibility = 'hidden';
    document.documentElement.classList.remove('is-loading');
    gsap.timeline({ onComplete: () => { overlay.remove(); loader.remove(); onDone && onDone(); } })
      .to(s, { o: 1, duration: 0.26, ease: 'power2.out', onUpdate: () => holePath.setAttribute('fill-opacity', s.o) })
      .add(() => { lenis && lenis.start(); onReveal && onReveal(); }, '-=0.1')
      .to(s, { k: cover / k, r: 30, duration: 0.78, ease: 'expo.in', onUpdate: apply })
      .to(st, { opacity: 0, duration: 0.3 }, '-=0.45');
  }
}
