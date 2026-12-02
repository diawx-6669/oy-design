/*
 * "Қалай жұмыс істейді": four steps in one pinned stage.
 * Between steps the background changes through the сырмақ cut.
 * On phones (and with reduced motion) it becomes a vertical flow.
 */
import { gsap, ScrollTrigger, reduced } from '../lib/motion.js';
import { generateOyu, PRESETS, MEANINGS } from '../oyu.js';
import { renderFlat, renderInner, primeDraw, drawIn, finishDraw } from '../lib/oyu-dom.js';
import { createSyrmaq } from '../lib/syrmaq.js';
import { createSeam } from '../lib/keste.js';
import { shoeSVG, SHOE } from '../lib/shoe.js';
import { splitHeading, revealHeading } from '../lib/split.js';
import { lang, onLang } from '../i18n.js';

const COLORS = [
  { bg: '#B4532A', fg: '#F1E9DC' },
  { bg: '#F1E9DC', fg: '#141414' },
  { bg: '#C99A3B', fg: '#141414' },
  { bg: '#1F2A44', fg: '#F1E9DC' },
];

export function initHow() {
  const section = document.getElementById('how');
  const stage = document.getElementById('howStage');
  const steps = [...section.querySelectorAll('.step')];
  const vis = [...section.querySelectorAll('.vis')];
  const titles = steps.map((s) => s.querySelector('.step__title'));
  titles.forEach(splitHeading);

  /* ---------- visuals ---------- */
  const cards = [...section.querySelectorAll('.qcard')];

  const exOyu = generateOyu(PRESETS[0], { id: 'explode' });
  const explode = document.getElementById('explode');
  explode.innerHTML = renderFlat(exOyu);
  const roles = { main: exOyu.answers.core, secondary: exOyu.answers.value, center: exOyu.answers.heart, frame: exOyu.answers.rhythm };
  const labelPos = { main: [-30, 6], secondary: [-34, 84], center: [104, 40], frame: [96, 94] };
  const labels = Object.entries(roles).map(([role, key]) => {
    const l = document.createElement('div');
    l.className = 'explode__label';
    l.dataset.key = key;
    l.style.left = labelPos[role][0] + '%';
    l.style.top = labelPos[role][1] + '%';
    explode.append(l);
    return l;
  });
  const fillLabels = () => labels.forEach((l) => {
    const [n, m] = MEANINGS[l.dataset.key][lang()];
    l.innerHTML = `<b>${n}</b><i>${m}</i>`;
  });
  fillLabels();
  onLang(fillLabels);
  const exUses = [...explode.querySelectorAll('use')].map((u) => ({
    el: u,
    rot: parseFloat((u.getAttribute('transform') || 'rotate(0)').match(/-?[\d.]+/)[0]),
    role: u.parentNode.dataset.role,
  }));
  const fly = { main: 95, secondary: 150, center: 0, frame: 0 };
  const ex = { t: 0 };
  const applyExplode = () => exUses.forEach((u) => {
    const d = fly[u.role] * ex.t;
    const s = u.role === 'frame' ? 1 + 0.14 * ex.t : u.role === 'center' ? 1 - 0.25 * ex.t : 1;
    const spin = u.role === 'main' ? ex.t * 18 : u.role === 'secondary' ? -ex.t * 30 : 0;
    u.el.setAttribute('transform', `rotate(${u.rot + spin * 0.3}) translate(0 ${-d}) scale(${s})`);
  });

  /* pair: two halves of two people's ou */
  const A = generateOyu(PRESETS[0], { id: 'pairA' });
  const B = generateOyu(PRESETS[3], { id: 'pairB' });
  const pair = document.getElementById('pair');
  const half = (o, side) => `<svg class="pair__half pair__half--${side}" viewBox="-500 -500 1000 1000"><defs><clipPath id="half-${side}"><rect x="${side === 'l' ? -520 : 0}" y="-520" width="520" height="1040"/></clipPath></defs><g clip-path="url(#half-${side})"><circle r="492" fill="${o.palette.bg}"/>${renderInner(o)}</g></svg>`;
  pair.innerHTML = half(A, 'l') + half(B, 'r');
  pair.querySelectorAll('svg').forEach((s) => { s.style.position = 'absolute'; s.style.inset = '0'; });
  const halfL = pair.querySelector('.pair__half--l'), halfR = pair.querySelector('.pair__half--r');
  const pairSeam = createSeam(pair, { color: '#141414', width: 7, stitch: 26, gap: 14, needleScale: 3.2, shadowOffset: 2.4 });
  const zz = [];
  for (let y = -492, i = 0; y <= 492; y += 34, i++) zz.push([i % 2 ? 26 : -26, y]);
  pairSeam.setPoints(zz, 1000, 1000, '-500 -500 1000 1000');
  pairSeam.svg.style.width = '100%'; pairSeam.svg.style.height = '100%';

  /* wear: a sneaker gets its patch */
  const wear = document.getElementById('wear');
  const patchOyu = generateOyu(PRESETS[0], { id: 'patch' });
  wear.innerHTML = shoeSVG({ patchSvg: renderInner(patchOyu), id: 'howshoe' });
  wear.querySelector('.shoe-patch-bg').setAttribute('fill', patchOyu.palette.bg);
  const shoeLines = [...wear.querySelectorAll('.shoe-line')];
  shoeLines.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L + 20}`; p.style.strokeDashoffset = L + 10; p.dataset.len = L; });
  const shoeStitch = wear.querySelector('.shoe-stitch');
  const patch = wear.querySelector('.shoe-patch');
  const ring = createSeam(wear, { color: '#C99A3B', width: 2.2, stitch: 7, gap: 5, needleScale: 0.5, shadowOffset: 0.8 });
  const { cx, cy, r } = SHOE.patch;
  const ringPts = [];
  for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + (i / 64) * Math.PI * 2; ringPts.push([cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9)]); }
  ring.setPoints(ringPts, 600, 330);
  ring.svg.style.width = '100%'; ring.svg.style.height = '100%';

  /* ---------- per-step animations (reused by the pinned and the mobile flow) ---------- */
  const anim = {
    cards: () => gsap.timeline()
      .fromTo(cards, { rotation: (i) => (i - 1.5) * 2, xPercent: 0, yPercent: 0 },
        { rotation: (i) => (i - 1.5) * 15, xPercent: (i) => (i - 1.5) * (window.innerWidth <= 900 ? 30 : 46), yPercent: (i) => Math.abs(i - 1.5) * 9, duration: 1, stagger: 0.04, ease: 'power3.inOut' }),
    explode: () => gsap.timeline()
      .to(ex, { t: 1, duration: 0.8, ease: 'power3.out', onUpdate: applyExplode })
      .to(labels, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06 }, 0.35)
      .to({}, { duration: 0.4 })
      .to(labels, { autoAlpha: 0, duration: 0.3, stagger: 0.03 })
      .to(ex, { t: 0, duration: 0.8, ease: 'power3.inOut', onUpdate: applyExplode }, '<0.1'),
    pair: () => gsap.timeline()
      .fromTo(halfL, { xPercent: -34, rotation: -8 }, { xPercent: 0, rotation: 0, duration: 0.8, ease: 'power3.inOut' }, 0)
      .fromTo(halfR, { xPercent: 34, rotation: 8 }, { xPercent: 0, rotation: 0, duration: 0.8, ease: 'power3.inOut' }, 0)
      .fromTo({ p: 0 }, { p: 0 }, { p: 1, duration: 1, ease: 'none', onUpdate() { pairSeam.setProgress(this.targets()[0].p); } }, 0.75)
      .to(pair, { rotation: 6, duration: 0.6, ease: 'sine.inOut' }, 1.6),
    wear: () => gsap.timeline()
      .to(shoeLines, { strokeDashoffset: 0, duration: 0.9, stagger: 0.05, ease: 'power2.inOut' }, 0)
      .fromTo(shoeStitch, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.7)
      .fromTo(patch, { scale: 2.6, rotation: -120, opacity: 0, y: -120 }, { scale: 1, rotation: 0, opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, 0.75)
      .fromTo({ p: 0 }, { p: 0 }, { p: 1, duration: 0.8, ease: 'none', onUpdate() { ring.setProgress(this.targets()[0].p); } }, 1.25),
  };
  gsap.set(labels, { autoAlpha: 0, y: 10 });

  const finals = () => {
    gsap.set(cards, { rotation: (i) => (i - 1.5) * 15, xPercent: (i) => (i - 1.5) * 46, yPercent: (i) => Math.abs(i - 1.5) * 9 });
    pairSeam.setProgress(1); ring.setProgress(1);
    shoeLines.forEach((p) => { p.style.strokeDashoffset = 0; });
  };

  if (reduced) { finals(); steps.forEach((s, i) => s.append(vis[i])); return {}; }

  const mm = gsap.matchMedia();

  /* ---------- desktop: pinned, scrubbed ---------- */
  mm.add('(min-width: 901px)', () => {
    const bg = document.getElementById('howBg');
    const cuts = [1, 2, 3].map((i) => {
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute;inset:0';
      bg.append(host);
      const s = createSyrmaq(host, { from: COLORS[i - 1].bg, to: COLORS[i].bg, thread: COLORS[i].fg === '#141414' ? '#B4532A' : '#C99A3B', threadIn: COLORS[i - 1].bg });
      s.setProgress(0);
      return s;
    });
    gsap.set(steps.slice(1), { autoAlpha: 0 });
    gsap.set(vis.slice(1), { autoAlpha: 0 });
    gsap.set(stage, { color: COLORS[0].fg });

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.add(anim.cards(), 0.1);
    /* the cuts read the timeline's clock directly: no proxy state to go stale on refresh */
    const cutStarts = [];
    const ease = gsap.parseEase('power1.inOut');
    const syncCuts = () => {
      const t = tl.time();
      cutStarts.forEach((at, k) => cuts[k].setProgress(ease(gsap.utils.clamp(0, 1, (t - at) / 0.6))));
    };
    tl.eventCallback('onUpdate', syncCuts);
    const swap = (i, at) => {
      cutStarts[i - 1] = at;
      tl.to(steps[i - 1], { autoAlpha: 0, y: -30, duration: 0.18 }, at);
      tl.to(vis[i - 1], { autoAlpha: 0, scale: 0.92, duration: 0.2 }, at);
      tl.to(stage, { color: COLORS[i].fg, duration: 0.05 }, at + 0.28);
      tl.set(steps[i], { autoAlpha: 1, y: 0 }, at + 0.34);
      tl.fromTo(steps[i].querySelectorAll('.step__num, .step__p'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.05 }, at + 0.4);
      const chars = titles[i].querySelectorAll('.char');
      tl.fromTo(chars, { yPercent: 118 }, { yPercent: 0, duration: 0.3, stagger: 0.03, ease: 'expo.out' }, at + 0.36);
      tl.fromTo(vis[i], { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power2.out' }, at + 0.45);
    };
    swap(1, 1.25);
    tl.add(anim.explode(), 2.0);
    swap(2, 4.1);
    tl.add(anim.pair(), 4.7);
    swap(3, 7.0);
    tl.add(anim.wear(), 7.6);
    tl.to({}, { duration: 0.5 });

    /* first title rises when the stage arrives */
    ScrollTrigger.create({ trigger: section, start: 'top 60%', once: true, onEnter: () => revealHeading(titles[0], { stagger: 0.06 }) });

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * 5.2}`,
      pin: stage,
      scrub: 0.8,
      anticipatePin: 1,
      animation: tl,
      onRefresh: () => cuts.forEach((c) => c.measure()),
    });
    return () => { st.kill(); tl.kill(); bg.innerHTML = ''; };
  });

  /* ---------- phones: vertical flow, each step plays once ---------- */
  mm.add('(max-width: 900px)', () => {
    steps.forEach((s, i) => s.append(vis[i]));
    gsap.set([...steps, ...vis], { clearProps: 'transform,opacity,visibility' });
    /* labels sit above and below the ou on a narrow screen */
    const mPos = { main: [0, -12], center: [58, -12], secondary: [0, 102], frame: [58, 102] };
    labels.forEach((l, k) => { const role = Object.keys(roles)[k]; l.style.left = mPos[role][0] + '%'; l.style.top = mPos[role][1] + '%'; });
    const players = [anim.cards, anim.explode, anim.pair, anim.wear];
    const triggers = steps.map((s, i) => ScrollTrigger.create({
      trigger: s, start: 'top 65%', once: true,
      onEnter: () => { revealHeading(titles[i], { stagger: 0.05 }); players[i](); },
    }));
    return () => triggers.forEach((t) => t.kill());
  });
  return {};
}
