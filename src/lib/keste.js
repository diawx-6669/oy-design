/*
 * Кесте-стежок: a running stitch that is sewn in as you scroll.
 * Three strokes share one dash pattern (shadow, thread, highlight) so each
 * stitch has a little volume; a solid mask stroke reveals them, and a needle
 * rides the tip, rotated along the seam.
 */
import { smoothPath } from './shapes.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
let seamId = 0;

/* our own paths are always "M x y C ... C ... [Z]": sample them without the DOM */
function parseCubic(d) {
  if (!/^M[-\d.\s]+(C[-\d.\s]+)+Z?$/.test(d.trim())) return null;
  const segs = d.trim().replace(/Z$/, '').split('C');
  let cur = segs[0].slice(1).trim().split(/\s+/).map(Number);
  const poly = [cur];
  for (let i = 1; i < segs.length; i++) {
    const v = segs[i].trim().split(/\s+/).map(Number);
    if (v.length !== 6) return null;
    const [x1, y1, x2, y2, x, y] = v;
    for (let k = 1; k <= 6; k++) {
      const t = k / 6, u = 1 - t;
      poly.push([u * u * u * cur[0] + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * cur[1] + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y]);
    }
    cur = [x, y];
  }
  return poly;
}

export const NEEDLE = 'M-30 -1.3 C-12 -2.1 8 -1.4 14 0 C8 1.4 -12 2.1 -30 1.3 Z M-26 -0.6 L-20 -0.6 L-20 0.6 L-26 0.6 Z';

export function createSeam(host, { color = '#B4532A', width = 2.4, stitch = 9, gap = 7, needle = true, needleScale = 1, shadowOffset = 1, className = '' } = {}) {
  const id = `seam${seamId++}`;
  const svg = el('svg', { class: `keste ${className}`, 'aria-hidden': 'true' });
  const defs = el('defs');
  const mask = el('mask', { id: `${id}-m`, maskUnits: 'userSpaceOnUse' });
  const maskPath = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': width * 6, 'stroke-linecap': 'round' });
  mask.append(maskPath);
  defs.append(mask);
  const g = el('g', { mask: `url(#${id}-m)`, fill: 'none', 'stroke-linecap': 'round' });
  const dash = `${stitch} ${gap}`;
  const shadow = el('path', { stroke: 'rgba(20,20,20,.38)', 'stroke-width': width, 'stroke-dasharray': dash, transform: `translate(${0.9 * shadowOffset} ${1.3 * shadowOffset})` });
  const thread = el('path', { stroke: color, 'stroke-width': width, 'stroke-dasharray': dash });
  const hi = el('path', { stroke: 'rgba(255,255,255,.5)', 'stroke-width': Math.max(0.6, width * 0.32), 'stroke-dasharray': `${stitch * 0.55} ${gap + stitch * 0.45}`, 'stroke-dashoffset': -stitch * 0.2, transform: `translate(${-0.35 * shadowOffset} ${-0.55 * shadowOffset})` });
  g.append(shadow, thread, hi);
  svg.append(defs, g);
  let needleEl = null;
  if (needle) {
    needleEl = el('g', { class: 'keste-needle' });
    needleEl.append(
      el('path', { d: NEEDLE, fill: '#d9d4cc', stroke: 'rgba(20,20,20,.55)', 'stroke-width': 0.6, 'fill-rule': 'evenodd' }),
      el('path', { d: 'M-23 0 C-40 4 -52 -3 -64 2', fill: 'none', stroke: color, 'stroke-width': width * 0.8, 'stroke-linecap': 'round' }),
    );
    svg.append(needleEl);
  }
  host.append(svg);

  let L = 0, lut = [], cummax = [], d = '';
  function frame(w, h, viewBox) {
    svg.setAttribute('viewBox', viewBox || `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    const [vx, vy, vw, vh] = (viewBox || `0 0 ${w} ${h}`).split(/[\s,]+/).map(Number);
    mask.setAttribute('x', vx - vw * 0.1); mask.setAttribute('y', vy - vh * 0.1);
    mask.setAttribute('width', vw * 1.2); mask.setAttribute('height', vh * 1.2);
  }
  function commit(poly) {
    /* poly: dense polyline along the seam -> uniform lookup table by arc length */
    const cum = [0];
    for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
    L = cum[cum.length - 1] || 1;
    maskPath.setAttribute('stroke-dasharray', `${L * 1.02} ${L * 1.02}`);
    lut = []; cummax = [];
    const n = Math.min(1200, Math.max(60, Math.round(L / 5)));
    let j = 1;
    for (let i = 0; i <= n; i++) {
      const target = (i / n) * L;
      while (j < cum.length - 1 && cum[j] < target) j++;
      const t = (target - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
      const x = poly[j - 1][0] + (poly[j][0] - poly[j - 1][0]) * t, y = poly[j - 1][1] + (poly[j][1] - poly[j - 1][1]) * t;
      lut.push([x, y]);
      cummax.push(Math.max(y, i ? cummax[i - 1] : -Infinity));
    }
    last = -1;
    setProgress(cur);
  }
  /* any path: measured through the DOM, sparingly */
  function setPath(pathD, w, h, viewBox) {
    d = pathD;
    frame(w, h, viewBox);
    for (const p of [maskPath, shadow, thread, hi]) p.setAttribute('d', d);
    const parsed = parseCubic(d);
    if (parsed) { commit(parsed); return; }
    const total = thread.getTotalLength();
    const n = Math.min(260, Math.max(40, Math.round(total / 8)));
    const poly = [];
    for (let i = 0; i <= n; i++) { const q = thread.getPointAtLength((i / n) * total); poly.push([q.x, q.y]); }
    commit(poly);
  }
  /* waypoints: smoothed and sampled in JS, no DOM measuring */
  function setPoints(points, w, h, viewBox) {
    d = smoothPath(points, false, 10);
    frame(w, h, viewBox);
    for (const p of [maskPath, shadow, thread, hi]) p.setAttribute('d', d);
    const n = points.length, P = (i) => points[Math.max(0, Math.min(n - 1, i))];
    const poly = [points[0]];
    for (let i = 0; i < n - 1; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      const seg = Math.max(4, Math.min(24, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 10)));
      for (let k = 1; k <= seg; k++) {
        const t = k / seg, u = 1 - t;
        poly.push([
          u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
          u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1],
        ]);
      }
    }
    commit(poly);
  }

  let cur = 0, last = -1;
  function setProgress(p) {
    cur = Math.min(1, Math.max(0, p));
    if (!L || Math.abs(cur - last) < 0.0004) return;
    last = cur;
    maskPath.setAttribute('stroke-dashoffset', L * 1.02 * (1 - cur));
    if (needleEl) {
      const n = lut.length - 1;
      const i = Math.min(n - 1, Math.floor(cur * n));
      const a = lut[i], b = lut[i + 1];
      const t = cur * n - i;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      needleEl.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})${needleScale !== 1 ? ` scale(${needleScale})` : ''}`);
      needleEl.style.opacity = cur <= 0.001 || cur >= 0.999 ? 0 : 1;
    }
  }
  /* progress at which the seam first reaches a given y (keeps the needle on the reading line) */
  function progressForY(y) {
    const n = cummax.length;
    if (!n) return 0;
    if (y <= cummax[0]) return 0;
    if (y >= cummax[n - 1]) return 1;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cummax[m] < y) lo = m; else hi = m; }
    const t = (y - cummax[lo]) / ((cummax[hi] - cummax[lo]) || 1);
    return (lo + t) / (n - 1);
  }
  return { svg, setPath, setPoints, setProgress, progressForY, needle: needleEl, get length() { return L; } };
}
