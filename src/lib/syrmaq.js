/*
 * Сырмақ-переход.
 * Two felts cut with one pattern and swapped: the new colour grows through
 * a ram-horn rosette from the centre, carrying the old colour inside it as
 * the negative, turned 45°. A stitched seam follows each edge.
 */
import { ROSETTE_D, ROSETTE_CORE, ROSETTE_INSET, ROSETTE_OUTSET } from './shapes.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

export function createSyrmaq(host, { from, to, thread = to, threadIn = from, felt = true } = {}) {
  const svg = el('svg', { class: 'syrmaq-svg', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  const root = el('g');
  const outer = el('g');
  const outerFill = el('path', { d: ROSETTE_D, fill: to });
  const outerSeam = el('path', { d: ROSETTE_INSET, class: 'syrmaq-seam', stroke: threadIn });
  const inner = el('g');
  const innerFill = el('path', { d: ROSETTE_D, fill: from });
  const innerSeam = el('path', { d: ROSETTE_INSET, class: 'syrmaq-seam', stroke: thread });
  /* appliqué shadow: an offset copy, far cheaper than a filter */
  const outerShadow = el('path', { d: ROSETTE_D, fill: 'rgba(20,20,20,.22)' });
  const innerShadow = el('path', { d: ROSETTE_D, fill: 'rgba(20,20,20,.22)' });
  outer.append(outerFill, outerSeam);
  inner.append(innerFill, innerSeam);
  root.append(outerShadow, outer, innerShadow, inner);
  svg.append(root);
  host.append(svg);

  let w = 0, h = 0, cover = 1;
  const measure = () => {
    const r = host.getBoundingClientRect();
    w = r.width || window.innerWidth; h = r.height || window.innerHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    /* scale at which the solid core covers the corners */
    cover = (Math.hypot(w, h) / 2 / ROSETTE_CORE) * 1.08;
  };
  measure();

  let last = -1;
  function setProgress(p) {
    p = clamp(p);
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    const mid = (Math.min(w, h) * 0.36) / 100; /* the motif reads clearly at ~72% of the short side */
    let s;
    if (p < 0.42) s = mid * smooth(p / 0.42);
    else s = mid * Math.pow(cover / mid, Math.pow((p - 0.42) / 0.58, 1.35));
    const rot = (1 - smooth(clamp(p / 0.6))) * -22;
    const tOuter = `rotate(${rot}) scale(${Math.max(s, 0.0001)})`;
    outer.setAttribute('transform', `translate(${w / 2} ${h / 2}) ${tOuter}`);
    outerShadow.setAttribute('transform', `translate(${w / 2} ${h / 2 + 5}) ${tOuter}`);
    /* the negative: same pattern, turned, fades into the new felt */
    const k = p < 0.5 ? 0.5 : 0.5 * (1 - smooth(clamp((p - 0.5) / 0.38)));
    const tInner = `rotate(${45 + rot * 0.5}) scale(${Math.max(s * k, 0.0001)})`;
    inner.setAttribute('transform', `translate(${w / 2} ${h / 2}) ${tInner}`);
    innerShadow.setAttribute('transform', `translate(${w / 2} ${h / 2 + 4}) ${tInner}`);
    const hide = k * s < 0.002 ? 'none' : '';
    inner.style.display = hide; innerShadow.style.display = hide;
    svg.style.visibility = p <= 0.0005 ? 'hidden' : 'visible';
  }

  return { svg, setProgress, measure, destroy: () => svg.remove() };
}

/*
 * Full-screen timed version (preloader exit, page-to-page).
 * mode 'cover': the rosette grows until the screen is the new colour.
 * mode 'reveal': a hole in the colour grows until the page shows through.
 */
export function syrmaqOverlay({ color, thread = '#F1E9DC', mode = 'cover', duration = 1.1, onDone, gsap }) {
  const wrap = document.createElement('div');
  wrap.className = 'syrmaq-overlay';
  const w = window.innerWidth, h = window.innerHeight;
  const cover = (Math.hypot(w, h) / 2 / ROSETTE_CORE) * 1.1;
  const id = `sm${Math.random().toString(36).slice(2, 7)}`;
  wrap.innerHTML = mode === 'cover'
    ? `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><g class="g"><path d="${ROSETTE_D}" fill="${color}"/><path class="syrmaq-seam" d="${ROSETTE_INSET}" stroke="${thread}"/></g></svg>`
    : `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><g class="g"><path d="${ROSETTE_D}" fill="#000"/></g></mask></defs><rect width="${w}" height="${h}" fill="${color}" mask="url(#${id})"/><g class="g"><path class="syrmaq-seam" d="${ROSETTE_OUTSET}" stroke="${thread}"/></g></svg>`;
  document.body.append(wrap);
  const groups = wrap.querySelectorAll('.g');
  const state = { s: 0.0001, r: -30 };
  const apply = () => groups.forEach((g) => g.setAttribute('transform', `translate(${w / 2} ${h / 2}) rotate(${state.r}) scale(${state.s})`));
  apply();
  const tl = gsap.timeline({ onUpdate: apply, onComplete: () => { onDone && onDone(); if (mode === 'reveal') wrap.remove(); } });
  const mid = (Math.min(w, h) * 0.3) / 100;
  tl.to(state, { s: mid, r: -8, duration: duration * 0.42, ease: 'power3.out' })
    .to(state, { s: cover, r: 0, duration: duration * 0.58, ease: 'power3.in' });
  return { el: wrap, tl };
}

/* Scroll-driven zones: <div class="syrmaq-zone" data-from="#..." data-to="#..."> */
export function mountZones(ScrollTrigger, root = document) {
  const zones = [...root.querySelectorAll('.syrmaq-zone')];
  return zones.map((zone) => {
    let stage = zone.querySelector('.syrmaq-zone__stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.className = 'syrmaq-zone__stage';
      zone.prepend(stage);
    }
    const s = createSyrmaq(stage, {
      from: zone.dataset.from,
      to: zone.dataset.to,
      thread: zone.dataset.thread || zone.dataset.from,
      threadIn: zone.dataset.threadIn || zone.dataset.to,
    });
    /* below the overlap the old felt continues until the cut covers it */
    zone.style.background = `linear-gradient(transparent 50%, ${zone.dataset.from} 50%)`;
    const label = zone.querySelector('.syrmaq-zone__label');
    if (label) stage.append(label);
    s.setProgress(0);
    const st = ScrollTrigger.create({
      trigger: zone,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        s.setProgress(self.progress);
        if (label) {
          const p = self.progress;
          const o = p < 0.18 ? 0 : p < 0.32 ? (p - 0.18) / 0.14 : p < 0.62 ? 1 : Math.max(0, 1 - (p - 0.62) / 0.14);
          label.style.opacity = o;
          label.style.transform = `translateY(${(1 - o) * 14}px)`;
        }
      },
      onRefresh: () => s.measure(),
    });
    return { zone, s, st };
  });
}
