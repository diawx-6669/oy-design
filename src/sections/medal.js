/* Section 4: the medallion turns as you scroll. three.js loads only when the section is near. */
import { gsap, ScrollTrigger, reduced, finePointer } from '../lib/motion.js';
import { generateOyu, PRESETS } from '../oyu.js';
import { renderFlat } from '../lib/oyu-dom.js';

function savedAnswers() {
  try { const a = JSON.parse(localStorage.getItem('oyu.answers') || 'null'); return a && a.core ? a : null; } catch (e) { return null; }
}
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

export function initMedal() {
  const section = document.getElementById('medal');
  const stage = section.querySelector('.medal__stage');
  const host = document.getElementById('medalCanvas');
  const oyu = generateOyu(savedAnswers() || { ...PRESETS[1], season: 'winter' }, { id: 'medal' });
  const mobile = window.matchMedia('(max-width: 900px)').matches;

  const fallback = () => {
    host.innerHTML = `<div class="medal__fallback">${renderFlat(oyu, { filter: 'felt-cut-dark', background: false })}</div>`;
  };
  if (reduced || !webglOK()) { fallback(); return {}; }

  let medal = null;
  const progress = { p: 0 };
  /* scroll drives the turn; the ornament rises out of the disc first */
  const apply = () => {
    if (!medal) return;
    medal.state.spin = mobile ? (progress.p - 0.5) * 2.2 : -0.5 + progress.p * Math.PI * 1.6;
    medal.state.rise = gsap.utils.clamp(0.02, 1, progress.p * (mobile ? 3 : 4.5));
  };
  if (!mobile) {
    ScrollTrigger.create({
      trigger: section, start: 'top top', end: () => `+=${window.innerHeight * 1.4}`,
      pin: stage, scrub: 0.6, anticipatePin: 1,
      onUpdate: (self) => { progress.p = self.progress; apply(); },
    });
  } else {
    ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', scrub: 0.6, onUpdate: (self) => { progress.p = self.progress; apply(); } });
  }

  let loading = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const { createMedallion } = await import('../medallion.js');
      medal = createMedallion(host, oyu, { lowPower: mobile });
      apply();
      ScrollTrigger.create({
        trigger: section, start: 'top bottom', end: 'bottom top',
        onToggle: (self) => (self.isActive ? medal.start() : medal.stop()),
      });
      if (ScrollTrigger.isInViewport(section)) medal.start();
      window.addEventListener('resize', () => medal.resize());
      if (finePointer) {
        section.addEventListener('pointermove', (e) => {
          medal.state.targetY = (e.clientX / window.innerWidth - 0.5) * 0.5;
          medal.state.targetX = (e.clientY / window.innerHeight - 0.5) * 0.35;
        });
      }
    } catch (err) {
      fallback();
    }
  };
  /* start fetching early so the moment is ready when it arrives */
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '150% 0px' });
  io.observe(section);
  return {};
}
