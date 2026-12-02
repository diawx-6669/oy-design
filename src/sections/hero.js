/* Hero: the big ou stitches itself in, then breathes and leans toward the cursor. */
import { gsap, reduced, finePointer, scrollVelocity } from '../lib/motion.js';
import { generateOyu, PRESETS, MEANINGS } from '../oyu.js';
import { renderStack, primeDraw, drawIn, finishDraw } from '../lib/oyu-dom.js';
import { splitHeading, revealHeading } from '../lib/split.js';
import { lang, onLang } from '../i18n.js';

export function initHero() {
  const host = document.getElementById('heroOyu');
  const oyu = generateOyu(PRESETS[0], { id: 'hero' });
  const { layers } = renderStack(host, oyu);
  const order = ['frame', 'secondary', 'main', 'center'];
  const uses = order.map((r) => (layers[r] ? primeDraw(layers[r]) : []));
  const title = document.querySelector('.hero__title');
  splitHeading(title);
  const copy = ['.hero__line', '.hero__sub', '.hero__cta'].map((s) => document.querySelector(s));
  if (!reduced) gsap.set(copy, { autoAlpha: 0, y: 26 });
  buildMarquee();

  function intro() {
    if (reduced) { uses.flat().forEach((u) => finishDraw([u])); return; }
    const tl = gsap.timeline();
    tl.add(revealHeading(title, { stagger: 0.09, duration: 1.3 }), 0);
    tl.to(copy, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0.35);
    /* frame first, then the rings inward, the heart last */
    tl.add(drawIn(uses[0], { duration: 1.6, stagger: 0 }), 0.1);
    tl.add(drawIn(uses[1], { duration: 0.9, stagger: 0.03 }), 0.45);
    tl.add(drawIn(uses[2], { duration: 1.3, stagger: 0.07 }), 0.6);
    tl.add(drawIn(uses[3], { duration: 0.9, stagger: 0 }), 1.1);
    tl.from('.marquee', { yPercent: 100, duration: 1.1, ease: 'expo.out' }, 0.9);
    tl.add(breathe, 1.6);
    return tl;
  }

  function breathe() {
    /* each ring turns at its own pace, the whole thing swells by 1.5% */
    const spin = { frame: 240, secondary: -300, main: 0, center: -150 };
    for (const r of order) {
      const el = layers[r];
      if (!el) continue;
      if (spin[r]) gsap.to(el, { rotation: spin[r] > 0 ? 360 : -360, duration: Math.abs(spin[r]), ease: 'none', repeat: -1 });
      else gsap.to(el, { rotation: 4, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(el, { scale: 1.015, duration: 5.5 + order.indexOf(r) * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
    if (!finePointer) return;
    const depth = { frame: 34, secondary: 24, main: 14, center: 6 };
    const movers = order.filter((r) => layers[r]).map((r) => ({
      x: gsap.quickTo(layers[r], 'x', { duration: 1.4, ease: 'power3.out' }),
      y: gsap.quickTo(layers[r], 'y', { duration: 1.4, ease: 'power3.out' }),
      d: depth[r],
    }));
    window.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      if (r.bottom < 0) return;
      const nx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const ny = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      movers.forEach((m) => { m.x(nx * m.d * 2.2); m.y(ny * m.d * 2.2); });
    }, { passive: true });
  }

  return { intro, oyu };
}

/* names of the elements; speed follows the scroll */
function buildMarquee() {
  const track = document.getElementById('marquee');
  const keys = ['horn', 'foot', 'wave', 'tree', 'circle', 'endless', 'amulet', 'shanyrak'];
  const mark = '<svg viewBox="-110 -110 220 220" aria-hidden="true"><use href="#rosette"/></svg>';
  const group = () => `<div class="marquee__group">${keys.map((k) => {
    const [name, meaning] = MEANINGS[k][lang()];
    return `<span class="marquee__item">${name} <i>${meaning}</i>${mark}</span>`;
  }).join('')}</div>`;
  const render = () => { track.innerHTML = group() + group() + group(); };
  render();
  onLang(render);
  if (reduced) return;
  let x = 0, dir = 1;
  gsap.ticker.add((time, dt) => {
    const g = track.firstElementChild;
    if (!g) return;
    const w = g.offsetWidth;
    const v = scrollVelocity();
    if (Math.abs(v) > 0.4) dir = v > 0 ? 1 : -1;
    const speed = 55 + Math.min(Math.abs(v) * 42, 1400);
    x -= dir * speed * (dt / 1000);
    if (x <= -w) x += w;
    if (x > 0) x -= w;
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
}
