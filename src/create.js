import './styles/base.css';
import './styles/signature.css';
import './styles/landing.css';
import './styles/create.css';

import { gsap, reduced } from './lib/motion.js';
import { applyLang, bindLangSwitch, onLang, lang } from './i18n.js';
import { ROSETTE_D, feltTexture, grainTexture, smoothPath } from './lib/shapes.js';
import { generateOyu, MEANINGS, PRESETS, iconD, DEFAULT_ANSWERS } from './oyu.js';
import { renderStack, renderInner, primeDraw, drawIn, finishDraw } from './lib/oyu-dom.js';
import { createSyrmaq, syrmaqOverlay } from './lib/syrmaq.js';
import { createSeam } from './lib/keste.js';
import { shoeSVG, SHOE } from './lib/shoe.js';
import { initCursor } from './lib/cursor.js';
import { initMagnetic } from './lib/magnetic.js';
import { enterTransition } from './lib/transition.js';
import { QUESTIONS, UI, PANEL } from './create-i18n.js';
import { downloadStory } from './story.js';

document.documentElement.classList.add('js');
document.getElementById('rosette').setAttribute('d', ROSETTE_D);
document.documentElement.style.setProperty('--felt-tex', feltTexture());
document.documentElement.style.setProperty('--grain-tex', grainTexture());
applyLang();
bindLangSwitch();
initCursor();

const ui = (k) => UI[lang()][k];
const $ = (id) => document.getElementById(id);
const body = $('body');
const panel = $('panel');
const panelBg = $('panelBg');
const ROLES_FOR = { core: ['main'], circle: ['main', 'secondary', 'frame'], season: ['main', 'secondary', 'center', 'frame'], value: ['secondary'], heart: ['center'], rhythm: ['frame'], name: ['main', 'secondary', 'center', 'frame'] };
const VISIBLE = { main: 'core', secondary: 'value', center: 'heart', frame: 'rhythm' };

let answers = {};
let step = 0;
let busy = false;

/* ---------------------------------------------------------------- answers in the URL */
const encode = (a) => btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replace(/=+$/, '');
function decode(s) {
  try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return null; }
}
function fromUrl() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('a')) { const a = decode(h.get('a')); if (a && a.core) return a; }
  const q = new URLSearchParams(location.search);
  const p = q.get('preset');
  if (p !== null && PRESETS[+p]) return { ...PRESETS[+p] };
  return null;
}

/* ---------------------------------------------------------------- progress seam */
const progress = $('progress');
const seam = createSeam(progress, { color: 'currentColor', width: 2.2, stitch: 8, gap: 6, needleScale: 0.6 });
const prog = { p: 0 };
function layoutProgress() {
  const w = progress.offsetWidth, h = 40;
  const pts = [];
  for (let i = 0; i <= 28; i++) pts.push([8 + (i / 28) * (w - 16), 20 + Math.sin(i * 0.9) * 3.5]);
  seam.setPath(smoothPath(pts, false, 10), w, h);
  seam.setProgress(prog.p);
}
function setProgress(n) {
  progress.setAttribute('aria-valuenow', n);
  gsap.to(prog, { p: n / QUESTIONS.length, duration: reduced ? 0 : 0.9, ease: 'power2.inOut', onUpdate: () => seam.setProgress(prog.p) });
}

/* ---------------------------------------------------------------- live preview */
const previewHost = $('previewOyu');
const felt = $('previewFelt');
let pvCount = 0;
function currentOyu() {
  return generateOyu({ ...DEFAULT_ANSWERS, name: '', ...answers }, { id: `pv${pvCount++}` });
}
function renderPreview(changedKey) {
  const anyVisible = Object.values(VISIBLE).some((k) => answers[k] !== undefined);
  $('previewEmpty').textContent = anyVisible ? '' : ui('empty');
  $('previewEmpty').hidden = anyVisible;
  const oyu = currentOyu();
  felt.style.setProperty('--pv-bg', oyu.palette.bg);
  felt.classList.toggle('on-dark', ['#1F2A44', '#141414', '#B4532A', '#8E3A1E'].includes(oyu.palette.bg));
  $('previewName').textContent = answers.name || '';
  $('previewName').style.color = oyu.palette.main;
  const old = previewHost.querySelector('.oy-stack');
  const { stack, layers } = renderStack(previewHost, oyu, { filter: felt.classList.contains('on-dark') ? 'felt-cut-dark' : 'felt-cut' });
  const changed = new Set(changedKey ? ROLES_FOR[changedKey] : []);
  const tl = gsap.timeline();
  let order = 0;
  for (const role of ['frame', 'secondary', 'main', 'center']) {
    const el = layers[role];
    if (!el) continue;
    const visible = answers[VISIBLE[role]] !== undefined;
    el.hidden = !visible;
    if (!visible) continue;
    const uses = primeDraw(el);
    /* the new element is stitched, then the felt goes in; old ones stay as they were */
    const fresh = changedKey === VISIBLE[role] || (changedKey && changed.has(role) && ['circle', 'name'].includes(changedKey));
    if (fresh && !reduced) tl.add(drawIn(uses, { duration: role === 'frame' ? 1.4 : 1.1, stagger: 0.04 }), order++ * 0.25);
    else finishDraw(uses);
  }
  if (old) { gsap.to(old, { autoAlpha: 0, duration: 0.25, onComplete: () => old.remove() }); }
  gsap.fromTo(stack, { rotation: -6 }, { rotation: 0, duration: 1.4, ease: 'expo.out' });
  if (!reduced && answers.core) gsap.to(stack, { rotation: 360, duration: 280, ease: 'none', repeat: -1, delay: 1.4 });
  return oyu;
}

/* ---------------------------------------------------------------- questions */
const cuts = [];
function panelColor(i) { return i >= QUESTIONS.length ? { bg: '#F1E9DC', fg: '#141414' } : PANEL[i]; }

function optionIcon(o, fg) {
  if (o.swatch) return `<span class="opt__swatch">${o.swatch.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
  if (o.count) {
    const dots = Array.from({ length: o.count }, (_, k) => {
      const a = (k / o.count) * Math.PI * 2 - Math.PI / 2;
      return `<circle cx="${(Math.cos(a) * 32).toFixed(1)}" cy="${(Math.sin(a) * 32).toFixed(1)}" r="9"/>`;
    }).join('');
    return `<svg class="opt__icon" viewBox="-50 -50 100 100" aria-hidden="true">${dots}<circle r="12" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="4 3"/></svg>`;
  }
  return `<svg class="opt__icon" viewBox="-52 -52 104 104" aria-hidden="true"><path d="${iconD(o.motif)}"/></svg>`;
}

function questionHTML(i) {
  const Q = QUESTIONS[i];
  const L = lang();
  const num = `<span class="tag q__num">${ui('step')} ${String(i + 1).padStart(2, '0')} / 07</span>`;
  const back = i > 0 ? `<button type="button" class="q__back stitch-link" data-back>${ui('back')}</button>` : '';
  if (Q.type === 'text') {
    return `<div class="q">${num}<h1 class="q__title display" id="qTitle">${Q.q[L]}</h1>
      <form class="q__form" id="nameForm" novalidate>
        <label class="q__label" for="nameInput">${ui('label')}</label>
        <input class="q__input" id="nameInput" name="name" autocomplete="given-name" maxlength="28" value="${(answers.name || '').replace(/"/g, '&quot;')}" aria-describedby="nameHint nameErr" />
        <p class="q__hint" id="nameHint">${Q.hint[L]}</p>
        <p class="q__err" id="nameErr" role="alert"></p>
        <div class="q__actions"><button class="btn btn--light" type="submit" data-magnetic><svg class="btn__mark" viewBox="-110 -110 220 220" aria-hidden="true"><use href="#rosette" fill="currentColor"/></svg><span class="btn__label">${ui('show')}</span></button>${back}</div>
      </form></div>`;
  }
  const opts = Q.options.map((o, k) => {
    const sub = o.motif && MEANINGS[o.motif] ? MEANINGS[o.motif][L][0] : o.count ? `${o.count}` : '';
    const checked = answers[Q.key] === o.v;
    return `<button type="button" role="radio" aria-checked="${checked}" class="opt" data-v="${o.v}" tabindex="${checked || (!answers[Q.key] && k === 0) ? 0 : -1}">
      ${optionIcon(o)}<span class="opt__t">${o.t[L]}</span><span class="opt__sub">${sub}</span></button>`;
  }).join('');
  return `<div class="q">${num}<h1 class="q__title display" id="qTitle">${Q.q[L]}</h1>
    <div class="opts opts--${Q.options.length}" role="radiogroup" aria-labelledby="qTitle">${opts}</div>
    <div class="q__actions">${back}</div></div>`;
}

function bindQuestion(i) {
  const Q = QUESTIONS[i];
  body.querySelector('[data-back]')?.addEventListener('click', () => go(i - 1));
  if (Q.type === 'text') {
    const form = $('nameForm');
    const input = $('nameInput');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) { $('nameErr').textContent = ui('err'); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      answers.name = v;
      renderPreview('name');
      finish();
    });
    initMagnetic(body);
    return;
  }
  const opts = [...body.querySelectorAll('.opt')];
  opts.forEach((b, k) => {
    b.addEventListener('click', () => choose(i, Q.options[k].v, b));
    b.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const n = opts[(k + dir + opts.length) % opts.length];
      opts.forEach((o) => o.setAttribute('tabindex', '-1'));
      n.setAttribute('tabindex', '0');
      n.focus();
    });
  });
}

function choose(i, v, btn) {
  if (busy) return;
  const Q = QUESTIONS[i];
  answers[Q.key] = v;
  body.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-checked', String(o === btn)));
  renderPreview(Q.key);
  if (!reduced) gsap.fromTo(btn, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
  setTimeout(() => go(i + 1), reduced ? 0 : 650);
}

function paintPanel(c) {
  panel.style.background = c.bg;
  panel.style.setProperty('--panel-bg', c.bg);
  panel.style.color = c.fg;
}

function enterContent() {
  const parts = body.querySelectorAll('.q__num, .q__title, .opt, .q__form > *, .q__actions');
  if (reduced) return;
  gsap.fromTo(parts, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.045, ease: 'expo.out' });
}

function go(i, { instant = false } = {}) {
  if (busy || i < 0) return;
  const from = panelColor(step), to = panelColor(i);
  const show = () => {
    step = i;
    body.innerHTML = i >= QUESTIONS.length ? resultHTML() : questionHTML(i);
    if (i >= QUESTIONS.length) bindResult(); else bindQuestion(i);
    setProgress(Math.min(i, QUESTIONS.length));
    enterContent();
    const focusEl = body.querySelector('.opt[tabindex="0"], #nameInput, .result__title');
    focusEl && focusEl.focus({ preventScroll: true });
  };
  if (instant || reduced || from.bg === to.bg) { paintPanel(to); show(); return; }
  /* сырмақ between questions: the next felt grows through the cut */
  busy = true;
  gsap.to(body.children, { autoAlpha: 0, y: -16, duration: 0.25, stagger: 0.02 });
  const host = document.createElement('div');
  host.className = 'panel__cut';
  panelBg.append(host);
  const cut = createSyrmaq(host, { from: from.bg, to: to.bg, thread: from.fg, threadIn: to.fg });
  const st = { p: 0 };
  gsap.to(st, {
    p: 1, duration: 1.05, ease: 'power2.inOut',
    onUpdate: () => cut.setProgress(st.p),
    onComplete: () => { paintPanel(to); host.remove(); busy = false; },
  });
  gsap.delayedCall(0.55, () => { panel.style.color = to.fg; show(); });
}

/* ---------------------------------------------------------------- result */
function resultHTML() {
  const L = lang();
  const roles = ui('roles');
  const rows = [
    ['main', answers.core], ['secondary', answers.value], ['center', answers.heart], ['frame', answers.rhythm],
  ].map(([role, key]) => {
    const [n, m] = MEANINGS[key][L];
    return `<li class="dec"><svg class="dec__icon" viewBox="-52 -52 104 104" aria-hidden="true"><path d="${iconD(key) || iconD('circle')}"/></svg><span class="dec__role tag">${roles[role]}</span><b>${n}</b><i class="accent">${m}</i></li>`;
  }).join('');
  return `<div class="result">
    <h1 class="result__title display" tabindex="-1">${ui('result').replace('{name}', escapeHtml(answers.name || ''))}</h1>
    <h2 class="result__sub tag">${ui('decode')}</h2>
    <ul class="decs">${rows}</ul>
    <div class="result__actions">
      <button class="btn btn--light" type="button" data-act="story" data-magnetic><svg class="btn__mark" viewBox="-110 -110 220 220" aria-hidden="true"><use href="#rosette" fill="currentColor"/></svg><span class="btn__label">${ui('story')}</span></button>
      <button class="btn btn--ghost" type="button" data-act="invite"><span class="btn__label">${ui('invite')}</span></button>
      <button class="btn btn--ghost" type="button" data-act="shoe"><span class="btn__label">${ui('shoe')}</span></button>
    </div>
    <button class="q__back stitch-link" type="button" data-act="restart">${ui('restart')}</button>
  </div>`;
}
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function finish() {
  try { localStorage.setItem('oyu.answers', JSON.stringify(answers)); } catch (e) { /* ignore */ }
  history.replaceState(null, '', `#a=${encode(answers)}`);
  go(QUESTIONS.length);
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  gsap.fromTo(t, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'expo.out' });
  gsap.to(t, { autoAlpha: 0, y: 10, duration: 0.3, delay: 2.4 });
}

function bindResult() {
  initMagnetic(body);
  body.querySelector('[data-act="restart"]').addEventListener('click', () => {
    answers = {};
    history.replaceState(null, '', location.pathname);
    renderPreview();
    go(0);
  });
  body.querySelector('[data-act="story"]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.setAttribute('aria-busy', 'true');
    toast(ui('saving'));
    try { await downloadStory(generateOyu(answers, { id: 'story' }), answers, UI[lang()], lang()); } finally { btn.removeAttribute('aria-busy'); }
  });
  body.querySelector('[data-act="invite"]').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#a=${encode(answers)}`;
    const text = ui('inviteText');
    if (navigator.share) {
      try { await navigator.share({ title: 'ОЮ', text, url }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast(ui('copied')); } catch (err) { prompt(text, url); }
  });
  body.querySelector('[data-act="shoe"]').addEventListener('click', openShoe);
}

/* ---------------------------------------------------------------- sneaker */
function openShoe() {
  const dlg = $('shoeDialog');
  const oyu = generateOyu(answers, { id: `shoe${pvCount++}` });
  $('shoeTitle').textContent = ui('shoeTitle');
  $('shoeNote').textContent = ui('shoeNote');
  $('shoeClose').querySelector('.btn__label').textContent = ui('close');
  const art = $('shoeArt');
  art.innerHTML = shoeSVG({ patchSvg: renderInner(oyu), id: 'dlgshoe' });
  art.querySelector('.shoe-patch-bg').setAttribute('fill', oyu.palette.bg);
  const ring = createSeam(art, { color: '#C99A3B', width: 2.2, stitch: 7, gap: 5, needleScale: 0.5, shadowOffset: 0.8 });
  const { cx, cy, r } = SHOE.patch;
  const pts = [];
  for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + (i / 64) * Math.PI * 2; pts.push([cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9)]); }
  ring.setPoints(pts, 600, 330);
  ring.svg.style.width = '100%'; ring.svg.style.height = '100%';
  dlg.showModal();
  const lines = [...art.querySelectorAll('.shoe-line')];
  if (reduced) { ring.setProgress(1); return; }
  lines.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L + 20}`; p.style.strokeDashoffset = L + 10; });
  const st = { p: 0 };
  gsap.timeline()
    .to(lines, { strokeDashoffset: 0, duration: 1, stagger: 0.05, ease: 'power2.inOut' })
    .fromTo(art.querySelector('.shoe-patch'), { scale: 2.6, rotation: -120, opacity: 0, y: -120 }, { scale: 1, rotation: 0, opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.7)
    .to(st, { p: 1, duration: 0.9, ease: 'none', onUpdate: () => ring.setProgress(st.p) }, 1.3);
}
$('shoeClose').addEventListener('click', () => $('shoeDialog').close());
$('shoeDialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

/* ---------------------------------------------------------------- language */
onLang(() => {
  document.title = ui('title');
  const keep = document.activeElement && document.activeElement.id;
  body.innerHTML = step >= QUESTIONS.length ? resultHTML() : questionHTML(step);
  if (step >= QUESTIONS.length) bindResult(); else bindQuestion(step);
  if (!Object.values(VISIBLE).some((k) => answers[k] !== undefined)) $('previewEmpty').textContent = ui('empty');
  keep && $(keep) && $(keep).focus();
});

/* ---------------------------------------------------------------- home link with the cut */
document.querySelector('[data-transition-home]').addEventListener('click', (e) => {
  if (reduced) return;
  e.preventDefault();
  const href = e.currentTarget.getAttribute('href');
  try { sessionStorage.setItem('oyu.enter', '1'); } catch (err) { /* ignore */ }
  syrmaqOverlay({ color: '#F1E9DC', thread: '#B4532A', mode: 'cover', duration: 0.9, gsap, onDone: () => { location.href = href; } });
});

/* ---------------------------------------------------------------- start */
document.title = ui('title');
const preset = fromUrl();
layoutProgress();
window.addEventListener('resize', layoutProgress);
if (preset) {
  answers = { ...preset };
  renderPreview('name');
  paintPanel(panelColor(QUESTIONS.length));
  go(QUESTIONS.length, { instant: true });
} else {
  renderPreview();
  paintPanel(panelColor(0));
  go(0, { instant: true });
}
enterTransition('#B4532A');
