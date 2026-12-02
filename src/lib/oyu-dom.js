/* Putting generated ornaments into the page, and the "stitch, then fill" draw. */
import { feltFilterDefs } from '../oyu.js';
import { gsap } from './motion.js';

const NS = 'http://www.w3.org/2000/svg';
let defsHost = null;

/* one hidden <svg> holds every def and the shared felt filter */
export function sharedDefs() {
  if (defsHost) return defsHost;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = `<defs>${feltFilterDefs('felt-cut')}${feltFilterDefs('felt-cut-dark', 'rgba(0,0,0,0.55)')}</defs>`;
  document.body.prepend(svg);
  defsHost = svg.querySelector('defs');
  return defsHost;
}

const lengths = new Map();
export function registerDefs(oyu) {
  const defs = sharedDefs();
  for (const d of oyu.defs) {
    if (document.getElementById(d.id)) continue;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('id', d.id);
    p.setAttribute('d', d.d);
    defs.append(p);
    lengths.set(d.id, p.getTotalLength());
  }
}
export const pathLength = (id) => lengths.get(id) || 1000;

function useEls(def) {
  return def.rotations.map((r) => `<use href="#${def.id}"${r ? ` transform="rotate(${Math.round(r * 100) / 100})"` : ''}/>`).join('');
}

/* one <svg> per ring so each can breathe and follow the cursor at its own depth */
export function renderStack(host, oyu, { filter = 'felt-cut' } = {}) {
  registerDefs(oyu);
  const stack = document.createElement('div');
  stack.className = 'oy-stack';
  const roles = ['frame', 'secondary', 'main', 'center'];
  const layers = {};
  for (const role of roles) {
    const defs = oyu.defs.filter((d) => d.role === role);
    if (!defs.length) continue;
    const div = document.createElement('div');
    div.dataset.role = role;
    div.innerHTML = `<svg viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false"><g filter="url(#${filter})">${defs.map((d) => `<g fill="${d.fill}" data-def="${d.id}">${useEls(d)}</g>`).join('')}</g></svg>`;
    stack.append(div);
    layers[role] = div;
  }
  host.append(stack);
  return { stack, layers };
}

/* flat single svg (gallery cards, small previews) */
export function renderFlat(oyu, { filter = 'felt-cut', background = false, className = '' } = {}) {
  registerDefs(oyu);
  const bg = background ? `<rect x="-500" y="-500" width="1000" height="1000" fill="${oyu.palette.bg}"/>` : '';
  return `<svg class="${className}" viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false">${bg}<g filter="url(#${filter})">${oyu.defs.map((d) => `<g fill="${d.fill}" data-role="${d.role}" data-def="${d.id}">${useEls(d)}</g>`).join('')}</g></svg>`;
}

/* prepare every <use> under root to be stitched in (outline first) */
export function primeDraw(root) {
  const uses = [...root.querySelectorAll('use')];
  uses.forEach((u) => {
    const id = u.getAttribute('href').slice(1);
    const L = pathLength(id);
    const color = u.parentNode.getAttribute('fill');
    u.style.stroke = color;
    u.style.strokeWidth = '3';
    u.style.strokeDasharray = `${L} ${L}`;
    u.style.strokeDashoffset = L;
    u.style.fillOpacity = 0;
    u.dataset.len = L;
  });
  return uses;
}

/* the line is stitched, then the felt is laid in */
export function drawIn(uses, { duration = 1.4, stagger = 0.05, fillDelay = 0.55, ease = 'power2.inOut' } = {}) {
  const tl = gsap.timeline();
  tl.to(uses, { strokeDashoffset: 0, duration, stagger, ease }, 0);
  tl.to(uses, { fillOpacity: 1, duration: 0.7, stagger, ease: 'power1.out' }, fillDelay * duration);
  tl.to(uses, { strokeOpacity: 0, duration: 0.5, stagger, ease: 'power1.out' }, fillDelay * duration + 0.5);
  return tl;
}

export function finishDraw(uses) {
  uses.forEach((u) => { u.style.strokeDashoffset = 0; u.style.fillOpacity = 1; u.style.strokeOpacity = 0; });
}

/* just the groups, to embed inside another svg (sneaker patch, stories) */
export function renderInner(oyu, { filter = 'felt-cut' } = {}) {
  registerDefs(oyu);
  return `<g filter="url(#${filter})">${oyu.defs.map((d) => `<g fill="${d.fill}" data-role="${d.role}">${useEls(d)}</g>`).join('')}</g>`;
}
