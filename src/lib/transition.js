/* Page to page: the сырмақ rosette grows over the page, the next page opens through it. */
import { gsap, reduced } from './motion.js';
import { syrmaqOverlay } from './syrmaq.js';

export function initTransitions() {
  document.querySelectorAll('a[data-transition]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      const href = a.getAttribute('href');
      try { sessionStorage.setItem('oyu.enter', '1'); } catch (err) { /* ignore */ }
      syrmaqOverlay({ color: '#B4532A', thread: '#F1E9DC', mode: 'cover', duration: 1.0, gsap, onDone: () => { window.location.href = href; } });
    });
  });
}

/* call on the destination page */
export function enterTransition(color = '#B4532A') {
  let flag = null;
  try { flag = sessionStorage.getItem('oyu.enter'); sessionStorage.removeItem('oyu.enter'); } catch (err) { /* ignore */ }
  if (!flag || reduced) return false;
  syrmaqOverlay({ color, thread: '#F1E9DC', mode: 'reveal', duration: 1.15, gsap });
  return true;
}
