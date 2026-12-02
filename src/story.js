/* Stories image: 1080 x 1920 PNG, drawn on a canvas from the same SVG. */
import { MEANINGS } from './oyu.js';
import { feltTexture } from './lib/shapes.js';

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const svgUrl = (svg) => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));

export async function renderStory(oyu, answers, ui, lang) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const dark = ['#1F2A44', '#141414', '#B4532A', '#8E3A1E'].includes(oyu.palette.bg);
  const fg = dark ? '#F1E9DC' : '#141414';
  const accent = oyu.palette.main;
  await Promise.all([
    document.fonts.load('900 120px "Unbounded Variable"'),
    document.fonts.load('600 40px "Unbounded Variable"'),
    document.fonts.load('italic 500 60px "Cormorant"'),
    document.fonts.load('500 30px "Inter Variable"'),
  ]).catch(() => {});

  g.fillStyle = oyu.palette.bg;
  g.fillRect(0, 0, W, H);
  /* felt */
  try {
    const tex = await loadImg(feltTexture().slice(5, -2));
    g.globalAlpha = dark ? 0.2 : 0.5;
    g.globalCompositeOperation = dark ? 'screen' : 'multiply';
    for (let y = 0; y < H; y += 320) for (let x = 0; x < W; x += 320) g.drawImage(tex, x, y);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  } catch (e) { /* plain felt is fine */ }

  /* the ou */
  const url = svgUrl(oyu.svg.replace('<rect x="-500" y="-500" width="1000" height="1000"', '<rect x="-500" y="-500" width="0" height="0"'));
  const img = await loadImg(url);
  g.drawImage(img, 60, 300, 960, 960);
  URL.revokeObjectURL(url);

  /* stitched frame */
  g.strokeStyle = fg; g.globalAlpha = 0.45; g.lineWidth = 3; g.setLineDash([18, 12]);
  g.strokeRect(36, 36, W - 72, H - 72);
  g.setLineDash([]); g.globalAlpha = 1;

  g.fillStyle = fg;
  g.textBaseline = 'alphabetic';
  g.font = '600 34px "Inter Variable", sans-serif';
  g.fillText('ОЮ', 90, 150);
  g.textAlign = 'right';
  g.fillText('oyu.kz', W - 90, 150);
  g.textAlign = 'left';

  /* name, fitted to the width */
  let size = 150;
  const name = answers.name || '';
  do { g.font = `900 ${size}px "Unbounded Variable", sans-serif`; size -= 6; } while (g.measureText(name).width > W - 180 && size > 60);
  g.fillText(name, 90, 1390);
  g.font = '600 46px "Unbounded Variable", sans-serif';
  g.fillText(ui.storyLine, 90, 1462);
  g.fillStyle = accent === oyu.palette.bg ? fg : accent;
  g.font = 'italic 500 78px "Cormorant", serif';
  g.fillText(ui.storyAccent, 90, 1548);

  g.fillStyle = fg;
  g.font = '500 30px "Inter Variable", sans-serif';
  const keys = [answers.core, answers.value, answers.heart, answers.rhythm];
  keys.forEach((k, i) => {
    const [n, m] = MEANINGS[k][lang];
    g.globalAlpha = 0.9;
    g.fillText(`${n}: ${m}`, 90, 1650 + i * 48);
  });
  g.globalAlpha = 1;
  return c;
}

export async function downloadStory(oyu, answers, ui, lang) {
  const c = await renderStory(oyu, answers, ui, lang);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const file = new File([blob], `oyu-${(answers.name || 'story').toLowerCase()}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: 'ОЮ' }); return; } catch (e) { /* fall back to download */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
