/*
 * Кесте-стежок through the page. Each felt section carries its own length of
 * thread (its colour chosen for contrast with that felt); the needle sits on
 * the reading line. It avoids the headings, sews along the gallery card
 * edges and, at the end, sews an ou around the main button.
 */
import { gsap, ScrollTrigger, reduced } from '../lib/motion.js';
import { createSeam } from '../lib/keste.js';
import { rosetteAround } from '../lib/shapes.js';
import { galleryState } from './gallery.js';

const rel = (el, host) => {
  const a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
  return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top, w: a.width, h: a.height };
};

/* gentle, hand-sewn wobble between waypoints */
function wobble(pts, amp = 10, step = 90) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.floor(len / step));
    const nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
    for (let k = 1; k < n; k++) {
      const t = k / n, s = Math.sin(t * Math.PI * n * 0.5) * amp;
      out.push([x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s]);
    }
    out.push(pts[i]);
  }
  return out;
}
/* a small decorative loop (a knot in the thread) */
function knot(cx, cy, r = 22) {
  const out = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI / 2 + (i / 18) * Math.PI * 2;
    out.push([cx + Math.cos(a) * r, cy - r + Math.sin(a) * r]);
  }
  return out;
}

const ROUTES = {
  hero(sec) {
    const W = sec.offsetWidth, H = sec.offsetHeight;
    const title = rel(sec.querySelector('.hero__title'), sec);
    const line = rel(sec.querySelector('.hero__line'), sec);
    const cta = rel(sec.querySelector('.hero__cta'), sec);
    const mq = rel(sec.querySelector('.marquee'), sec);
    const x = Math.min(W * 0.47, Math.max(title.r, line.r) + 40);
    return [[x - 30, 74], [x, title.t + title.h * 0.4], ...knot(x + 4, line.t + line.h * 0.6, 18), [x - 10, cta.t], [cta.r + 34, cta.t + cta.h / 2], [x - 40, mq.t - 18], [W * 0.3, mq.t - 10], [W * 0.18, H + 4]];
  },
  manifesto(sec) {
    const W = sec.offsetWidth, H = sec.offsetHeight;
    const p = rel(sec.querySelector('.manifesto__text'), sec);
    const x = Math.max(18, p.l - 46);
    return [[W * 0.18, -4], [x, p.t - 60], [x, p.t + p.h * 0.33], ...knot(x, p.t + p.h * 0.55, 16), [x, p.b + 40], [W * 0.5, p.b + 120], [W * 0.62, H + 4]];
  },
  final(sec) {
    const W = sec.offsetWidth;
    const title = rel(sec.querySelector('.final__title'), sec);
    const cta = rel(sec.querySelector('.final__cta'), sec);
    const para = rel(sec.querySelector('.final__p'), sec);
    const cx = cta.l + cta.w / 2, cy = cta.t + cta.h / 2;
    const rx = cta.w / 2 + 34, ry = cta.h / 2 + 30;
    const loop = rosetteAround(cx, cy, rx, ry, 10);
    const start = Math.floor(loop.length * 0.75); /* enter the loop at its top */
    const ring = [...loop.slice(start), ...loop.slice(0, start), loop[start]];
    return [[W * 0.88, -4], [Math.min(W - 60, title.r + 60), title.t + title.h * 0.5], [Math.min(W - 40, para.r + 70), para.t + para.h * 0.5], [cx + rx * 0.5, cy - ry - 60], ...ring];
  },
};

export function initSeams() {
  const seams = [];
  const add = (sec, key, color, after) => {
    const seam = createSeam(sec, { color, width: 2.4 });
    const entry = { sec, key, seam, after };
    seams.push(entry);
    return entry;
  };
  const hero = document.getElementById('hero');
  const man = document.getElementById('manifesto');
  const fin = document.getElementById('final');
  add(hero, 'hero', '#B4532A');
  add(man, 'manifesto', '#C99A3B');
  const finEntry = add(fin, 'final', '#F1E9DC', (p) => document.getElementById('finalCta').classList.toggle('is-sewn', p > 0.995));

  /* gallery: the thread runs along the top edge of every card */
  const gTrack = galleryState.track;
  const gSeam = gTrack ? createSeam(gTrack, { color: '#1F2A44', width: 2.2 }) : null;

  const layout = () => {
    const mobile = window.innerWidth <= 900;
    for (const s of seams) {
      if (mobile && s.key !== 'final') { s.seam.svg.style.display = 'none'; continue; }
      s.seam.svg.style.display = '';
      const pts = ROUTES[s.key](s.sec);
      s.seam.setPoints(wobble(pts, 7, 120), s.sec.offsetWidth, s.sec.offsetHeight);
    }
    if (gSeam) {
      if (mobile) { gSeam.svg.style.display = 'none'; }
      else {
        gSeam.svg.style.display = '';
        const pts = [];
        const trackBox = gTrack.getBoundingClientRect();
        const cards = galleryState.cards;
        cards.forEach((c, i) => {
          const o = c.querySelector('.gcard__oyu').getBoundingClientRect();
          const l = o.left - trackBox.left, t = o.top - trackBox.top, r = o.right - trackBox.left;
          if (i === 0) pts.push([l - 60, t - 40]);
          pts.push([l + 16, t + 16], [r - 16, t + 16]);
          const next = cards[i + 1];
          if (next) {
            const n = next.querySelector('.gcard__oyu').getBoundingClientRect();
            pts.push([(r + n.left) / 2 - trackBox.left, Math.min(t, n.top - trackBox.top) - 28]);
          }
        });
        gSeam.setPoints(pts, gTrack.scrollWidth, gTrack.offsetHeight);
      }
    }
    update();
  };

  const update = () => {
    if (reduced) { seams.forEach((s) => { s.seam.setProgress(1); s.after && s.after(1); }); gSeam && gSeam.setProgress(1); return; }
    const line = window.innerHeight * 0.64;
    for (const s of seams) {
      const top = s.sec.getBoundingClientRect().top;
      const p = s.seam.progressForY(line - top);
      s.seam.setProgress(p);
      s.after && s.after(p);
    }
    if (gSeam) gSeam.setProgress(galleryState.progress * 1.02);
  };

  ScrollTrigger.addEventListener('refresh', layout);
  gsap.ticker.add(update);
  layout();
  return { layout };
}
