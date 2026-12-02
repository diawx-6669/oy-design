/*
 * The one 3D moment: the ou cast as a medallion.
 * Built from the generator's own primitives (ribbons + blobs), so the metal
 * carries exactly the lines of the 2D ornament. Warm gold, enamel with a
 * clear coat, a room environment for reflections. One canvas, DPR <= 2.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const U = 0.002; /* ornament units (1000 box) -> scene units (radius 1) */

function ribbonGeometry(pts, w, closed, h) {
  const n = pts.length;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const next = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0], ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const half = w[i] / 2;
    L.push([pts[i][0] - ty * half, pts[i][1] + tx * half]);
    R.push([pts[i][0] + ty * half, pts[i][1] - tx * half]);
  }
  const pos = [], idx = [];
  const v = (x, y, z) => { pos.push(x * U, -y * U, z); return pos.length / 3 - 1; };
  const segs = closed ? n : n - 1;
  /* top face (slightly inset towards the middle for a soft bevel) */
  const top = [];
  for (let i = 0; i < n; i++) {
    const cx = (L[i][0] + R[i][0]) / 2, cy = (L[i][1] + R[i][1]) / 2;
    const k = 0.86;
    top.push([v(cx + (L[i][0] - cx) * k, cy + (L[i][1] - cy) * k, h), v(cx + (R[i][0] - cx) * k, cy + (R[i][1] - cy) * k, h)]);
  }
  const mid = [], bot = [];
  for (let i = 0; i < n; i++) {
    mid.push([v(L[i][0], L[i][1], h * 0.72), v(R[i][0], R[i][1], h * 0.72)]);
    bot.push([v(L[i][0], L[i][1], 0), v(R[i][0], R[i][1], 0)]);
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    idx.push(top[i][0], top[i][1], top[j][1], top[i][0], top[j][1], top[j][0]);
    /* bevel strips */
    idx.push(mid[i][0], top[i][0], top[j][0], mid[i][0], top[j][0], mid[j][0]);
    idx.push(top[i][1], mid[i][1], mid[j][1], top[i][1], mid[j][1], top[j][1]);
    /* walls */
    idx.push(bot[i][0], mid[i][0], mid[j][0], bot[i][0], mid[j][0], bot[j][0]);
    idx.push(mid[i][1], bot[i][1], bot[j][1], mid[i][1], bot[j][1], mid[j][1]);
  }
  if (!closed) {
    for (const [i, flip] of [[0, true], [n - 1, false]]) {
      const a = [top[i][0], top[i][1]], m = [mid[i][0], mid[i][1]], b = [bot[i][0], bot[i][1]];
      const quads = [[m[0], a[0], a[1], m[1]], [b[0], m[0], m[1], b[1]]];
      for (const [p, q, r, s] of quads) {
        if (flip) idx.push(p, r, q, p, s, r); else idx.push(p, q, r, p, r, s);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function blobGeometry(outer, holes, h) {
  const shape = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x * U, -y * U)));
  holes.forEach((hp) => shape.holes.push(new THREE.Path(hp.map(([x, y]) => new THREE.Vector2(x * U, -y * U)))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h * 0.7, bevelEnabled: true, bevelThickness: h * 0.3, bevelSize: 0.004, bevelSegments: 2, curveSegments: 6 });
  return g;
}

function defGeometries(def, h) {
  const out = [];
  let lastBlob = null;
  for (const p of def.prims) {
    if (p.type === 'ribbon') out.push(ribbonGeometry(p.pts, p.w, p.closed, h));
    else if (p.hole && lastBlob) lastBlob.holes.push(p.pts);
    else { lastBlob = { outer: p.pts, holes: [] }; out.push(lastBlob); }
  }
  return out.map((g) => (g.isBufferGeometry ? g : blobGeometry(g.outer, g.holes, h)));
}

export function createMedallion(host, oyu, { lowPower = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0, 5.2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const key = new THREE.DirectionalLight(0xffe2b8, 2.2);
  key.position.set(-2.5, 3, 4);
  const rim = new THREE.DirectionalLight(0xb4532a, 2.4);
  rim.position.set(3, -1.5, -2);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.15));

  const gold = new THREE.MeshStandardMaterial({ color: 0xd6a448, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0x9c6f26, metalness: 1, roughness: 0.42, side: THREE.DoubleSide });
  const enamel = (hex) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex), roughness: 0.22, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 0.12, specularIntensity: 0.4, side: THREE.DoubleSide });

  const medal = new THREE.Group();
  const T = 0.11;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, T, 160, 1), [goldDark, enamel(oyu.palette.bg), goldDark]);
  disc.rotation.x = Math.PI / 2;
  medal.add(disc);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 28, 200), gold);
  medal.add(rimRing);

  const ornament = new THREE.Group();
  ornament.position.z = T / 2;
  const plan = {
    frame: { h: 0.05, mat: gold },
    main: { h: 0.075, mat: gold },
    secondary: { h: 0.045, mat: enamel(oyu.palette.second) },
    center: { h: 0.06, mat: enamel(oyu.palette.center) },
  };
  for (const def of oyu.defs) {
    const { h, mat } = plan[def.role];
    const geos = defGeometries(def, h);
    for (const r of def.rotations) {
      for (const g of geos) {
        const m = new THREE.Mesh(g, mat);
        m.rotation.z = (-r * Math.PI) / 180;
        ornament.add(m);
      }
    }
  }
  medal.add(ornament);
  /* the back carries the same ornament, quieter */
  const back = ornament.clone();
  back.traverse((o) => { if (o.isMesh) o.material = goldDark; });
  back.rotation.y = Math.PI;
  back.position.z = -T / 2;
  back.scale.set(1, 1, 0.5);
  medal.add(back);
  scene.add(medal);

  const state = { spin: 0, rise: 1, tiltX: 0, tiltY: 0, targetX: 0, targetY: 0 };
  let w = 0, h = 0;
  function resize() {
    const r = host.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = w / h < 1 ? 2.45 / (w / h) : 2.45;
    camera.position.z = fit / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
  }
  resize();

  let running = false, raf = 0, t0 = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    state.tiltX += (state.targetX - state.tiltX) * 0.06;
    state.tiltY += (state.targetY - state.tiltY) * 0.06;
    medal.rotation.y = state.spin + Math.sin(t * 0.5) * 0.06 + state.tiltY;
    medal.rotation.x = -0.12 + state.tiltX + Math.sin(t * 0.37) * 0.03;
    ornament.scale.z = Math.max(0.001, state.rise);
    renderer.render(scene, camera);
  }
  return {
    state,
    resize,
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce() { renderer.render(scene, camera); },
    dispose() { this.stop(); renderer.dispose(); pmrem.dispose(); renderer.domElement.remove(); },
  };
}
