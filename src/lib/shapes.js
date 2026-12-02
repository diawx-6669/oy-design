/* Shared silhouettes and path helpers for the signature moves. */

const TAU = Math.PI * 2;

/* Catmull-Rom through points -> cubic path (open or closed) */
export function smoothPath(pts, closed = false, round = 1) {
  const r = (n) => Math.round(n * round) / round;
  const n = pts.length;
  if (n < 2) return '';
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/*
 * The cutting shape: four қошқар мүйіз arms and four тұмарша around a solid
 * core, traced from the generator's own motifs (tools/bake.html).
 * Units: core radius ~39, arms reach ~100.
 */
export { ROSETTE_OUTLINE as ROSETTE_D, ROSETTE_INSET, ROSETTE_OUTSET } from './rosette.baked.js';
export const ROSETTE_CORE = 38;

/* a small closed ou around a box (used to sew the final button in) */
export function rosetteAround(cx, cy, rx, ry, arms = 8) {
  const pts = [];
  const n = arms * 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const lobe = Math.pow(Math.abs(Math.cos((a * arms) / 2)), 3);
    const k = 1 + 0.16 * lobe;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

/* felt texture tile as a data URI (rendered once, tiled by the browser) */
export function feltTexture(seed = 7) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85 0.65" numOctaves="4" seed="${seed}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 -1.6 1.15"/></filter><rect width="100%" height="100%" filter="url(#f)"/><filter id="g"><feTurbulence type="turbulence" baseFrequency="0.02 0.9" numOctaves="2" seed="${seed + 3}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 -2.2 1.2"/></filter><rect width="100%" height="100%" filter="url(#g)" opacity="0.35"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function grainTexture() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.9 -0.25"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
