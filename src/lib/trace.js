/*
 * Raster -> contour. Draws paths on a canvas, optionally blurs (soft erosion
 * or dilation), then walks the iso-line with marching squares and returns the
 * longest loop. Used once, at bake time, to turn a union of motif ribbons
 * into one clean silhouette plus a true inset for the seam.
 */
export function traceSilhouette(paths, { size = 1000, res = 600, blur = 0, threshold = 0.5, simplify = 1.2 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = res;
  const g = c.getContext('2d');
  const k = res / size;
  g.setTransform(k, 0, 0, k, res / 2, res / 2);
  if (blur) g.filter = `blur(${blur * k}px)`;
  g.fillStyle = '#000';
  for (const p of paths) g.fill(new Path2D(p.d), 'nonzero');
  const data = g.getImageData(0, 0, res, res).data;
  const v = new Float32Array(res * res);
  for (let i = 0; i < res * res; i++) v[i] = data[i * 4 + 3] / 255;

  /* marching squares -> segments keyed by edge id */
  const segs = new Map();
  const edgePoint = (x0, y0, x1, y1, a, b) => {
    const t = (threshold - a) / (b - a || 1e-6);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  const key = (x, y, e) => `${x},${y},${e}`;
  const links = new Map();
  const pts = new Map();
  const addSeg = (ka, pa, kb, pb) => {
    pts.set(ka, pa); pts.set(kb, pb);
    if (!links.has(ka)) links.set(ka, []);
    if (!links.has(kb)) links.set(kb, []);
    links.get(ka).push(kb); links.get(kb).push(ka);
  };
  for (let y = 0; y < res - 1; y++) {
    for (let x = 0; x < res - 1; x++) {
      const a = v[y * res + x], b = v[y * res + x + 1], cc = v[(y + 1) * res + x + 1], d = v[(y + 1) * res + x];
      const idx = (a > threshold ? 8 : 0) | (b > threshold ? 4 : 0) | (cc > threshold ? 2 : 0) | (d > threshold ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      /* edges: T top, R right, B bottom, L left; shared edges get one id */
      const T = [key(x, y, 'h'), () => edgePoint(x, y, x + 1, y, a, b)];
      const R = [key(x + 1, y, 'v'), () => edgePoint(x + 1, y, x + 1, y + 1, b, cc)];
      const B = [key(x, y + 1, 'h'), () => edgePoint(x, y + 1, x + 1, y + 1, d, cc)];
      const L = [key(x, y, 'v'), () => edgePoint(x, y, x, y + 1, a, d)];
      const pairs = {
        1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T, R]], 5: [[L, T], [B, R]], 6: [[T, B]], 7: [[L, T]],
        8: [[L, T]], 9: [[T, B]], 10: [[T, R], [L, B]], 11: [[T, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
      }[idx];
      for (const [p, q] of pairs) addSeg(p[0], p[1](), q[0], q[1]());
    }
  }
  /* chain into loops */
  const seen = new Set();
  const loops = [];
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let prev = null, cur = start;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      loop.push(pts.get(cur));
      const nx = links.get(cur).find((n) => n !== prev && !seen.has(n));
      prev = cur; cur = nx;
    }
    if (loop.length > 8) loops.push(loop);
  }
  loops.sort((p, q) => q.length - p.length);
  const toWorld = ([x, y]) => [x / k - size / 2, y / k - size / 2];
  return loops.map((l) => rdp(l.map(toWorld), simplify));
}

function rdp(points, eps) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    const [x1, y1] = points[s], [x2, y2] = points[e];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    let max = 0, idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps && idx > 0) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return points.filter((_, i) => keep[i]);
}
