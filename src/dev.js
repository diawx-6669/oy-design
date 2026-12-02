import './styles/base.css';
import { generateOyu, PRESETS, MEANINGS } from './oyu.js';

const grid = document.getElementById('grid');
const t0 = performance.now();
for (const p of PRESETS) {
  const o = generateOyu(p);
  const fig = document.createElement('figure');
  fig.className = 'dev-card';
  fig.innerHTML = `${o.svg}<figcaption><b>${p.name}</b><span>${o.motifs.map((m) => MEANINGS[m].kz[0]).join(', ')}</span><span>N=${o.N} · ${p.season} · ${(o.svg.length / 1024).toFixed(1)} KB</span></figcaption>`;
  grid.appendChild(fig);
}
console.log('generated in', (performance.now() - t0).toFixed(1), 'ms');
