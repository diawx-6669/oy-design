/* Magnetic buttons: the button leans toward the pointer, its label leans further. */
import { gsap, finePointer, reduced } from './motion.js';

export function initMagnetic(root = document) {
  if (!finePointer || reduced) return;
  root.querySelectorAll('[data-magnetic]').forEach((btn) => {
    const label = btn.querySelector('.btn__label');
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
    const lx = label && gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3.out' });
    const ly = label && gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3.out' });
    const strength = btn.classList.contains('btn--small') ? 0.25 : 0.38;
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      xTo(dx * strength); yTo(dy * strength);
      if (lx) { lx(dx * 0.12); ly(dy * 0.12); }
    });
    btn.addEventListener('pointerleave', () => {
      xTo(0); yTo(0);
      if (lx) { lx(0); ly(0); }
    });
  });
}
