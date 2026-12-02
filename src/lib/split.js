/* Headings rise letter by letter from under a mask. Re-split on language change. */
import SplitType from 'split-type';
import { gsap, ScrollTrigger, reduced } from './motion.js';

const registry = new Map();

function wrapLines(split) {
  (split.lines || []).forEach((line) => {
    const mask = document.createElement('span');
    mask.className = 'line-mask';
    line.parentNode.insertBefore(mask, line);
    mask.appendChild(line);
  });
}

export function splitHeading(el) {
  const prev = registry.get(el);
  if (prev) { prev.split.revert(); }
  const split = new SplitType(el, { types: 'lines,words,chars', tagName: 'span' });
  wrapLines(split);
  el.classList.add('split-ready');
  const entry = { split, done: prev ? prev.done : false };
  registry.set(el, entry);
  if (reduced || entry.done) gsap.set(split.chars, { yPercent: 0 });
  else gsap.set(split.chars, { yPercent: 118 });
  return entry;
}

export function revealHeading(el, { delay = 0, stagger = 0.028, duration = 1.1 } = {}) {
  const entry = registry.get(el) || splitHeading(el);
  entry.done = true;
  if (reduced) return gsap.timeline();
  return gsap.timeline({ delay }).to(entry.split.chars, { yPercent: 0, duration, stagger, ease: 'expo.out' });
}

/* reveal when scrolled into view */
export function revealOnScroll(el, opts = {}) {
  splitHeading(el);
  if (reduced) return;
  ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: () => revealHeading(el, opts) });
}

/* language switch: restore original markup, let i18n rewrite it, split again */
export function revertAll() {
  registry.forEach((entry) => entry.split.revert());
}
export function resplitAll() {
  const entries = [...registry.entries()];
  registry.clear();
  entries.forEach(([el, entry]) => {
    const e = splitHeading(el);
    e.done = entry.done;
    if (entry.done || reduced) gsap.set(e.split.chars, { yPercent: 0 });
  });
}
