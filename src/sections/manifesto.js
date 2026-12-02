/* Manifesto: the words come out of the felt one by one as you read. */
import { gsap, ScrollTrigger, reduced } from '../lib/motion.js';
import { onLang, onBeforeLang } from '../i18n.js';

const KEY = /^(ою|оюың|ою\.|ornament\.|oyu|oyu\.|тілек:|пожелание:|wish:|сөйлейді\.|говорит\.|speaks)$/i;

export function initManifesto() {
  const p = document.querySelector('.manifesto__text');
  let st = null;
  const build = () => {
    const words = p.textContent.trim().split(/\s+/);
    p.innerHTML = words.map((w) => `<span class="w${KEY.test(w) ? ' is-key' : ''}">${w}</span>`).join(' ');
    const spans = [...p.querySelectorAll('.w')];
    if (reduced) return;
    st && st.kill();
    const tl = gsap.timeline();
    spans.forEach((s, i) => tl.to(s, { opacity: 1, duration: 1, ease: 'none' }, i * 0.6));
    st = ScrollTrigger.create({ trigger: p, start: 'top 78%', end: 'bottom 42%', scrub: 0.5, animation: tl });
  };
  build();
  onLang(() => { build(); ScrollTrigger.refresh(); });
}
