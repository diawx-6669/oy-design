/* Needle cursor: a dot (the needle's eye) dragging a thread with inertia. */
import { gsap, finePointer, reduced } from './motion.js';

export function initCursor() {
  if (!finePointer || reduced) return null;
  document.documentElement.classList.add('has-cursor');
  const wrap = document.createElement('div');
  wrap.className = 'cursor';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = '<svg><path class="cursor__thread"/><circle class="cursor__ring" r="22"/><circle class="cursor__dot" r="4"/></svg>';
  document.body.append(wrap);
  const thread = wrap.querySelector('.cursor__thread');
  const dot = wrap.querySelector('.cursor__dot');
  const ring = wrap.querySelector('.cursor__ring');
  const N = 16;
  const pts = Array.from({ length: N }, () => [-100, -100]);
  let mx = -100, my = -100, seen = false, frame = 0;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; pts.forEach((p) => { p[0] = mx; p[1] = my; }); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mx = -100; my = -100; });

  const hoverSel = 'a, button, [data-magnetic], input, label, [role="button"], .gcard';
  document.addEventListener('pointerover', (e) => {
    wrap.classList.toggle('is-hover', !!e.target.closest(hoverSel));
  });

  gsap.ticker.add(() => {
    /* the head follows quickly, each thread point follows the one before it */
    pts[0][0] += (mx - pts[0][0]) * 0.55;
    pts[0][1] += (my - pts[0][1]) * 0.55;
    for (let i = 1; i < N; i++) {
      const p = pts[i], q = pts[i - 1];
      p[0] += (q[0] - p[0]) * 0.32;
      p[1] += (q[1] - p[1]) * 0.32 + 0.35; /* a little gravity: thread hangs */
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < N - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2, yc = (pts[i][1] + pts[i + 1][1]) / 2;
      d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${xc.toFixed(1)} ${yc.toFixed(1)}`;
    }
    thread.setAttribute('d', d);
    dot.setAttribute('cx', pts[0][0]); dot.setAttribute('cy', pts[0][1]);
    ring.setAttribute('cx', pts[0][0]); ring.setAttribute('cy', pts[0][1]);
    /* colour follows the felt under the needle */
    if (++frame % 8 === 0 && seen) {
      const under = document.elementFromPoint(mx, my);
      const sec = under && under.closest('[data-theme]');
      wrap.classList.toggle('on-dark', !!sec && sec.dataset.theme === 'dark');
    }
  });
  return wrap;
}
