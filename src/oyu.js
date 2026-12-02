/*
 * ОЮ generator.
 * generateOyu(answers) -> { svg, paths, defs, palette, motifs, seed, ... }
 *
 * Deterministic: same answers -> same ornament.
 * Radial composition in a 1000x1000 box centred on 0,0:
 *   center (r < 95)   one heart element
 *   main   (105-330)  N main motifs, N = 4 / 6 / 8
 *   outer  (335-405)  2N secondary motifs
 *   frame  (415-485)  бітпес / ирек / шеңбер border
 *
 * Every shape is described twice:
 *   d      - SVG path (smoothed, nonzero fill, holes wound backwards)
 *   prims  - ribbons (centerline + widths) and blobs (closed polygons),
 *            the same geometry, used by three.js to build the medallion.
 * Instances of one motif share a def and differ only by rotation.
 */

const TAU = Math.PI * 2;

/* ---------- seeded randomness ---------- */
export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* ---------- palette (felt colours) ---------- */
export const FELT = {
  terracotta: '#B4532A',
  indigo: '#1F2A44',
  cream: '#F1E9DC',
  gold: '#C99A3B',
  dark: '#141414',
  madder: '#8E3A1E',
  sky: '#5D6F96',
  sand: '#E2C9A4',
};

const SEASONS = {
  spring: { bg: FELT.cream, main: FELT.terracotta, second: FELT.indigo, center: FELT.gold, frame: FELT.indigo, thread: FELT.terracotta },
  summer: { bg: FELT.terracotta, main: FELT.cream, second: FELT.gold, center: FELT.indigo, frame: FELT.cream, thread: FELT.cream },
  autumn: { bg: FELT.gold, main: FELT.indigo, second: FELT.madder, center: FELT.cream, frame: FELT.indigo, thread: FELT.indigo },
  winter: { bg: FELT.indigo, main: FELT.cream, second: FELT.gold, center: FELT.terracotta, frame: FELT.gold, thread: FELT.gold },
  night: { bg: FELT.dark, main: FELT.gold, second: FELT.terracotta, center: FELT.cream, frame: FELT.gold, thread: FELT.gold },
};

/* ---------- geometry helpers ---------- */
function signedArea(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
function orient(pts, positive) {
  const a = signedArea(pts);
  return (a > 0) === positive ? pts : pts.slice().reverse();
}

function ribbonContours(pts, widths, closed) {
  const n = pts.length;
  const L = [], R = [], N = [], T = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const next = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0], ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const nx = -ty, ny = tx, h = widths[i] / 2, p = pts[i];
    L.push([p[0] + nx * h, p[1] + ny * h]);
    R.push([p[0] - nx * h, p[1] - ny * h]);
    N.push([nx, ny]); T.push([tx, ty]);
  }
  if (closed) {
    const a = Math.abs(signedArea(L)), b = Math.abs(signedArea(R));
    const outer = a > b ? L : R, inner = a > b ? R : L;
    return [orient(outer, true), orient(inner, false)];
  }
  const cap = (i, dir) => {
    const out = [], h = widths[i] / 2, p = pts[i], [nx, ny] = N[i], [tx, ty] = T[i];
    if (h < 1.2) return out;
    for (let k = 1; k < 6; k++) {
      const a = (k / 6) * Math.PI;
      const c = Math.cos(a), s = Math.sin(a);
      if (dir > 0) out.push([p[0] + h * (nx * c + tx * s), p[1] + h * (ny * c + ty * s)]);
      else out.push([p[0] + h * (-nx * c - tx * s), p[1] + h * (-ny * c - ty * s)]);
    }
    return out;
  };
  const contour = [...L, ...cap(n - 1, 1), ...R.slice().reverse(), ...cap(0, -1)];
  return [orient(contour, true)];
}

function f(n) { return Math.round(n); }
function smoothClosedPath(pts) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

/* primitives -------------------------------------------------------------- */
const ribbon = (pts, w, closed = false) => ({ type: 'ribbon', pts, w, closed });
const blob = (pts, hole = false) => ({ type: 'blob', pts, hole });

function primContours(p) {
  if (p.type === 'ribbon') return ribbonContours(p.pts, p.w, p.closed);
  return [orient(p.pts, !p.hole)];
}
function primsToD(prims) {
  return prims.flatMap(primContours).map(smoothClosedPath).join('');
}

function transformPrims(prims, { sx = 1, sy = sx, tx = 0, ty = 0, rot = 0, mirror = false }) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const tp = ([x, y]) => {
    const X = (mirror ? -x : x) * sx + tx, Y = y * sy + ty;
    return [X * c - Y * s, X * s + Y * c];
  };
  const sw = (sx + sy) / 2;
  return prims.map((p) => ({ ...p, pts: p.pts.map(tp), w: p.w ? p.w.map((v) => v * sw) : undefined }));
}

function ellipse(cx, cy, rx, ry, n = 28, rot = 0) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
const circle = (cx, cy, r, n = 24) => ellipse(cx, cy, r, r, n);

function sample(n, fn) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(fn(i / (n - 1)));
  return out;
}
function widthsFor(n, fn) { return sample(n, fn); }

/* spiral arm: start point lies on the spiral, curls clockwise (screen) */
function spiralPts(start, center, turns, shrink, n) {
  const vx = start[0] - center[0], vy = start[1] - center[1];
  const r0 = Math.hypot(vx, vy), a0 = Math.atan2(vy, vx);
  const k = -Math.log(shrink);
  return sample(n, (u) => {
    const a = a0 + u * turns * TAU, r = r0 * Math.exp(-k * u);
    return [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r];
  });
}

/* ---------- motifs (unit space: base at 0,0, pointing up = -y, height ~1) ---------- */
const MOTIFS = {
  /* қошқар мүйіз: ram horn: abundance */
  horn(v) {
    const stem = v.stem, spread = v.spread, turns = v.turns;
    const stemPts = sample(8, (u) => [0, -u * stem]);
    const center = [spread, -stem - 0.13];
    const spiral = spiralPts([0, -stem], center, turns, 0.2, 34);
    const pts = [...stemPts.slice(0, -1), ...spiral];
    const n = pts.length;
    const w = widthsFor(n, (u) => lerp(0.2, 0.036, smooth(Math.min(1, u * 1.05))));
    const right = ribbon(pts, w);
    const left = ribbon(pts.map(([x, y]) => [-x, y]), w);
    const tongueH = 0.2 + v.tongue * 0.08;
    const tongue = ribbon(sample(10, (u) => [0, -stem + 0.01 - u * tongueH]), widthsFor(10, (u) => 0.03 + Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.12));
    return [right, left, tongue];
  },

  /* түйе табан: camel foot: the long road */
  foot(v) {
    const cy = -0.52, rx = 0.27, ry = 0.43, lobes = 0.17 + v.tongue * 0.05;
    const shape = (scale) => sample(48, (u) => {
      const a = u * TAU, r = 1 + lobes * Math.cos(4 * a);
      return [Math.cos(a) * rx * r * scale, cy + Math.sin(a) * ry * r * scale];
    }).slice(0, -1);
    const neck = ribbon(sample(6, (u) => [0, -u * 0.12]), widthsFor(6, (u) => lerp(0.15, 0.08, u)));
    return [blob(shape(1)), blob(shape(0.52), true), blob(ellipse(0, cy, 0.07, 0.1, 18)), neck];
  },

  /* ағаш: tree: unity */
  tree(v) {
    const H = 0.98;
    const trunk = ribbon(sample(12, (u) => [Math.sin(u * Math.PI * 2) * 0.012, -u * H]), widthsFor(12, (u) => lerp(0.17, 0.06, u)));
    const prims = [trunk];
    const levels = v.branches;
    for (let i = 0; i < levels; i++) {
      const h = 0.26 + (i / Math.max(1, levels - 1)) * 0.44;
      const reach = lerp(0.36, 0.2, i / Math.max(1, levels - 1));
      const s0 = [0, -h], ctrl = [reach * 0.5, -h - 0.02], tip = [reach, -h - 0.16];
      const arm = sample(9, (u) => {
        const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
        return [a * s0[0] + b * ctrl[0] + c * tip[0], a * s0[1] + b * ctrl[1] + c * tip[1]];
      });
      /* tip curls outward and down, like a small horn */
      const curl = spiralPts(tip, [tip[0] + 0.02, tip[1] + 0.065], 0.9, 0.3, 14);
      const pts = [...arm.slice(0, -1), ...curl];
      const w = widthsFor(pts.length, (u) => lerp(0.095, 0.028, smooth(u)));
      prims.push(ribbon(pts, w), ribbon(pts.map(([x, y]) => [-x, y]), w));
    }
    prims.push(blob(sample(20, (u) => {
      const a = u * TAU;
      return [Math.cos(a) * 0.05, -H - 0.06 + Math.sin(a) * 0.09 - Math.max(0, -Math.sin(a)) * 0.04];
    }).slice(0, -1)));
    return prims;
  },

  /* тұмарша: amulet triangle: protection */
  amulet(v) {
    const apex = [0, -0.98], bl = [-0.32, -0.36], br = [0.32, -0.36];
    const tri = (s, cy) => {
      const pts = [];
      const corners = [apex, br, bl].map(([x, y]) => [x * s, cy + (y - cy) * s]);
      for (let i = 0; i < 3; i++) {
        const a = corners[i], b = corners[(i + 1) % 3];
        for (let k = 0; k < 10; k++) pts.push([lerp(a[0], b[0], k / 10), lerp(a[1], b[1], k / 10)]);
      }
      return pts;
    };
    const cy = -0.57;
    const ring = ribbon(tri(1, cy), new Array(30).fill(0.12), true);
    const inner = blob(tri(0.32, cy).filter((_, i) => i % 2 === 0));
    const cord = ribbon(sample(8, (u) => [0, -0.36 + u * 0.24]), widthsFor(8, () => 0.06));
    const bead = blob(circle(0, -0.08, 0.06 + v.tongue * 0.015, 18));
    const tassels = [-1, 1].map((s) => ribbon(sample(8, (u) => [s * (0.06 + u * 0.1), -0.36 + u * 0.12 - u * u * 0.02]), widthsFor(8, (u) => lerp(0.05, 0.02, u))));
    return [ring, inner, cord, bead, ...tassels];
  },

  /* ирек: zigzag: the path of life */
  wave(v) {
    const amp = 0.2, turns = 1.75;
    const pts = sample(40, (u) => {
      const tri = (2 / Math.PI) * Math.asin(Math.sin(u * turns * TAU));
      return [tri * amp * (1 - u * 0.35), -0.04 - u * 0.9];
    });
    return [
      ribbon(pts, widthsFor(40, (u) => lerp(0.16, 0.08, u))),
      blob(circle(0, -1.04, 0.09, 16)),
    ];
  },

  /* шеңбер: circle: a bright path */
  circle(v) {
    const cy = -0.5;
    return [
      ribbon(circle(0, cy, 0.34, 40), new Array(40).fill(0.15), true),
      blob(circle(0, cy, 0.14, 24)),
      ribbon(sample(6, (u) => [0, -0.02 - u * 0.15]), widthsFor(6, (u) => lerp(0.12, 0.08, u))),
      blob(circle(0, -0.99, 0.07, 14)),
    ];
  },

  /* бітпес: endless: two linked loops */
  endless(v) {
    const a = ellipse(0, -0.36, 0.2, 0.27, 36), b = ellipse(0, -0.72, 0.2, 0.27, 36);
    return [ribbon(a, new Array(36).fill(0.12), true), ribbon(b, new Array(36).fill(0.12), true), blob(circle(0, -0.54, 0.06, 14))];
  },
};

/* ---------- centres ---------- */
const CENTERS = {
  sun(N, v) {
    const petals = N * 2;
    const outer = sample(petals * 8 + 1, (u) => {
      const a = u * TAU, r = 62 + 26 * Math.pow(Math.abs(Math.cos((a * petals) / 2)), 0.7 + v.sharp);
      return [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r];
    }).slice(0, -1);
    return [blob(outer), blob(circle(0, 0, 36, 30), true), blob(circle(0, 0, 18, 22))];
  },
  star(N, v) {
    const pts = [];
    const k = N * 2;
    for (let i = 0; i < k * 2; i++) {
      const r = i % 2 === 0 ? 92 : 50 - v.sharp * 8;
      const a = (i / (k * 2)) * TAU - Math.PI / 2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return [blob(pts), blob(circle(0, 0, 28, 26), true), blob(circle(0, 0, 12, 18))];
  },
  shanyrak(N, v) {
    const prims = [ribbon(circle(0, 0, 76, 48), new Array(48).fill(14), true)];
    for (const off of [-20, 20]) {
      prims.push(ribbon(sample(10, (u) => [off, -72 + u * 144]), new Array(10).fill(9)));
      prims.push(ribbon(sample(10, (u) => [-72 + u * 144, off]), new Array(10).fill(9)));
    }
    return prims;
  },
  bud(N, v) {
    const prims = [];
    for (let i = 0; i < N; i++) {
      const rot = (i / N) * TAU;
      prims.push(...transformPrims(MOTIFS.horn({ stem: 0.32, spread: 0.24, turns: 1.1, tongue: 0 }).slice(0, 2), { sx: 70, sy: 72, ty: -18, rot }));
    }
    prims.push(blob(circle(0, 0, 24, 22)));
    return prims;
  },
};

/* ---------- frames ---------- */
const FRAMES = {
  endless(N, v) {
    const k = N * 3, n = k * 8;
    const mk = (sign) => ribbon(sample(n + 1, (u) => {
      const a = u * TAU, r = 452 + sign * 15 * Math.sin(k * a + v.phase);
      return [Math.cos(a) * r, Math.sin(a) * r];
    }).slice(0, -1), new Array(n).fill(13), true);
    return [mk(1), mk(-1), ribbon(circle(0, 0, 418, 90), new Array(90).fill(5), true)];
  },
  wave(N, v) {
    const k = N * 4, n = k * 5;
    const z = ribbon(sample(n + 1, (u) => {
      const a = u * TAU, tri = (2 / Math.PI) * Math.asin(Math.sin(k * a + v.phase));
      const r = 450 + tri * 18;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }).slice(0, -1), new Array(n).fill(14), true);
    return [z, ribbon(circle(0, 0, 420, 90), new Array(90).fill(6), true), ribbon(circle(0, 0, 482, 90), new Array(90).fill(6), true)];
  },
  circle(N, v) {
    const prims = [
      ribbon(circle(0, 0, 470, 90), new Array(90).fill(16), true),
      ribbon(circle(0, 0, 426, 90), new Array(90).fill(6), true),
    ];
    const dots = N * 5;
    for (let i = 0; i < dots; i++) {
      const a = (i / dots) * TAU;
      prims.push(blob(circle(Math.cos(a) * 448, Math.sin(a) * 448, i % 5 === 0 ? 11 : 6.5, 12)));
    }
    return prims;
  },
};

/* ---------- meanings ---------- */
export const MEANINGS = {
  horn: { kz: ['Қошқар мүйіз', 'молшылық'], ru: ['Қошқар мүйіз', 'изобилие'], en: ['Qoshqar müiz', 'abundance'] },
  foot: { kz: ['Түйе табан', 'алыс жол'], ru: ['Түйе табан', 'дальний путь'], en: ['Tüie taban', 'the long road'] },
  wave: { kz: ['Ирек', 'өмір жолы'], ru: ['Ирек', 'путь жизни'], en: ['Irek', 'the path of life'] },
  tree: { kz: ['Ағаш', 'бірлік'], ru: ['Ағаш', 'единство'], en: ['Ağaş', 'unity'] },
  circle: { kz: ['Шеңбер', 'жарық өмір жолы'], ru: ['Шеңбер', 'светлый жизненный путь'], en: ['Şeñber', 'a bright life path'] },
  endless: { kz: ['Бітпес', 'уақыттың толассыздығы'], ru: ['Бітпес', 'бесконечность времени'], en: ['Bitpes', 'time that never ends'] },
  amulet: { kz: ['Тұмарша', 'тұмар, қорған'], ru: ['Тұмарша', 'оберег'], en: ['Tūmarşa', 'a protective charm'] },
  sun: { kz: ['Күн', 'жылу'], ru: ['Күн', 'тепло'], en: ['Kün', 'warmth'] },
  star: { kz: ['Жұлдыз', 'арман'], ru: ['Жұлдыз', 'мечта'], en: ['Juldyz', 'a dream'] },
  shanyrak: { kz: ['Шаңырақ', 'үй, ата-баба'], ru: ['Шаңырақ', 'дом и род'], en: ['Şañyraq', 'home and lineage'] },
  bud: { kz: ['Бүршік', 'жаңа бастама'], ru: ['Бүршік', 'новое начало'], en: ['Bürşik', 'a new beginning'] },
};

export const DEFAULT_ANSWERS = {
  name: 'Оюшы', core: 'horn', circle: 6, season: 'spring', value: 'wave', heart: 'sun', rhythm: 'endless',
};

/* ---------- the generator ---------- */
let uidCounter = 0;

export function generateOyu(input = {}, opts = {}) {
  const a = { ...DEFAULT_ANSWERS, ...input };
  const N = [4, 6, 8].includes(+a.circle) ? +a.circle : 6;
  const seed = hashString(JSON.stringify([a.name, a.core, N, a.season, a.value, a.heart, a.rhythm]));
  const rand = mulberry32(seed);
  const v = {
    stem: lerp(0.36, 0.5, rand()),
    spread: lerp(0.27, 0.34, rand()),
    turns: lerp(1.05, 1.45, rand()),
    tongue: rand(),
    branches: rand() > 0.5 ? 3 : 2,
    sharp: rand() * 0.6,
    phase: rand() * TAU,
    swap: rand() > 0.72,
    outerFlip: rand() > 0.5,
  };
  const base = SEASONS[a.season] || SEASONS.spring;
  const palette = { ...base };
  if (v.swap) [palette.main, palette.second] = [palette.second, palette.main];

  const uid = opts.id || `oy${(uidCounter++).toString(36)}${(seed % 1296).toString(36)}`;

  /* main ring */
  const mainLen = N === 4 ? 252 : N === 6 ? 246 : 232;
  const spacing = (Math.PI * 255) / N;
  const mainSx = Math.min(1, spacing / (0.52 * mainLen)) * mainLen;
  const mainPrims = transformPrims(MOTIFS[a.core](v), { sx: mainSx, sy: mainLen, ty: -104 });

  /* outer ring: 2N. With N = 4 the gaps are wide, so half of them move inward and grow. */
  const secLen = N === 8 ? 70 : 84;
  const secProto = MOTIFS[a.value](v);
  const secA = transformPrims(secProto, { sx: secLen * 0.82, sy: secLen, ty: -332 });
  const secB = N === 4
    ? transformPrims(secProto, { sx: 112, sy: 128, ty: -188 })
    : transformPrims(secProto, { sx: secLen * 0.62, sy: secLen * 0.76, ty: -340 });

  const centerPrims = CENTERS[a.heart] ? CENTERS[a.heart](N, v) : CENTERS.sun(N, v);
  const framePrims = (FRAMES[a.rhythm] || FRAMES.endless)(N, v);

  const rotations = (count, offset = 0) => Array.from({ length: count }, (_, i) => (360 / count) * i + offset);

  const defs = [
    { id: `${uid}-frame`, role: 'frame', motif: 'endless', fill: palette.frame, prims: framePrims, rotations: [0] },
    { id: `${uid}-secA`, role: 'secondary', motif: a.value, fill: palette.second, prims: secA, rotations: rotations(N, N !== 4 && v.outerFlip ? 180 / N : 0) },
    { id: `${uid}-secB`, role: 'secondary', motif: a.value, fill: palette.second, prims: secB, rotations: rotations(N, N !== 4 && v.outerFlip ? 0 : 180 / N) },
    { id: `${uid}-main`, role: 'main', motif: a.core, fill: palette.main, prims: mainPrims, rotations: rotations(N) },
    { id: `${uid}-center`, role: 'center', motif: a.heart, fill: palette.center, prims: centerPrims, rotations: [0] },
  ];
  defs[0].motif = a.rhythm;
  for (const d of defs) d.d = primsToD(d.prims);

  /* flat list of drawable paths (one per instance) */
  const paths = [];
  for (const d of defs) {
    d.rotations.forEach((r, i) => paths.push({ id: d.id, role: d.role, motif: d.motif, fill: d.fill, d: d.d, rotate: r, index: i }));
  }

  const motifs = [...new Set([a.core, a.value, a.heart, a.rhythm])];
  const svg = toSVG({ defs, palette, uid, background: opts.background !== false, felt: opts.felt !== false });

  return { svg, paths, defs, palette, motifs, seed, N, answers: a, uid, viewBox: '-500 -500 1000 1000' };
}

export function feltFilterDefs(id = 'felt-cut', shadow = 'rgba(20,20,20,0.32)') {
  return `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="0.35" result="soft"/>
  <feDropShadow in="soft" dx="0" dy="3" stdDeviation="2.4" flood-color="${shadow}"/>
</filter>`;
}

export function toSVG({ defs, palette, uid, background = true, felt = true }) {
  const filterId = `${uid}-felt`;
  const symbols = defs.map((d) => `<path id="${d.id}" d="${d.d}"/>`).join('');
  const body = defs.map((d) => `<g class="oy-layer oy-${d.role}" fill="${d.fill}">${d.rotations.map((r) => `<use href="#${d.id}"${r ? ` transform="rotate(${f(r)})"` : ''}/>`).join('')}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" role="img">` +
    `<defs>${symbols}${felt ? feltFilterDefs(filterId) : ''}</defs>` +
    (background ? `<rect x="-500" y="-500" width="1000" height="1000" fill="${palette.bg}"/>` : '') +
    `<g${felt ? ` filter="url(#${filterId})"` : ''}>${body}</g></svg>`;
}

/* ---------- presets ---------- */
export const PRESETS = [
  { name: 'Аружан', core: 'horn', circle: 6, season: 'spring', value: 'wave', heart: 'sun', rhythm: 'endless' },
  { name: 'Нұрсұлтан', core: 'tree', circle: 8, season: 'winter', value: 'circle', heart: 'shanyrak', rhythm: 'circle' },
  { name: 'Әйгерім', core: 'amulet', circle: 4, season: 'summer', value: 'endless', heart: 'star', rhythm: 'wave' },
  { name: 'Ерасыл', core: 'foot', circle: 6, season: 'autumn', value: 'horn', heart: 'bud', rhythm: 'endless' },
  { name: 'Мөлдір', core: 'horn', circle: 8, season: 'night', value: 'circle', heart: 'star', rhythm: 'wave' },
  { name: 'Темірлан', core: 'amulet', circle: 6, season: 'winter', value: 'wave', heart: 'sun', rhythm: 'circle' },
  { name: 'Дана', core: 'tree', circle: 4, season: 'spring', value: 'endless', heart: 'bud', rhythm: 'endless' },
  { name: 'Айбек', core: 'foot', circle: 8, season: 'summer', value: 'wave', heart: 'shanyrak', rhythm: 'wave' },
  { name: 'Жансая', core: 'horn', circle: 4, season: 'autumn', value: 'endless', heart: 'shanyrak', rhythm: 'circle' },
  { name: 'Ұлан', core: 'amulet', circle: 8, season: 'night', value: 'horn', heart: 'bud', rhythm: 'endless' },
  { name: 'Іңкәр', core: 'foot', circle: 4, season: 'spring', value: 'circle', heart: 'star', rhythm: 'wave' },
  { name: 'Бекзат', core: 'tree', circle: 6, season: 'summer', value: 'horn', heart: 'sun', rhythm: 'circle' },
];

/* answer options, shared by the app and the stories export */
export const OPTIONS = {
  core: ['horn', 'foot', 'tree', 'amulet'],
  circle: [4, 6, 8],
  season: ['spring', 'summer', 'autumn', 'winter', 'night'],
  value: ['wave', 'circle', 'endless', 'horn'],
  heart: ['sun', 'star', 'shanyrak', 'bud'],
  rhythm: ['endless', 'wave', 'circle'],
};

export { MOTIFS, SEASONS };

/* one motif as a path, for silhouettes outside the radial composition */
export function motifD(name, v, t) {
  return primsToD(transformPrims(MOTIFS[name]({ stem: 0.42, spread: 0.32, turns: 1.2, tongue: 0.5, branches: 3, ...v }), t));
}

/* a single element sized for a 100x100 icon box centred on 0,0 */
export function iconD(name) {
  if (MOTIFS[name]) return primsToD(transformPrims(MOTIFS[name]({ stem: 0.42, spread: 0.32, turns: 1.2, tongue: 0.5, branches: 3 }), { sx: 84, sy: 84, ty: 44 }));
  if (CENTERS[name]) return primsToD(transformPrims(CENTERS[name](6, { sharp: 0.3 }), { sx: 0.5, sy: 0.5 }));
  return '';
}
