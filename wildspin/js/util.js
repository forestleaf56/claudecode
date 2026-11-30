import * as THREE from 'three';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const sign = (v) => (v < 0 ? -1 : 1);

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => Math.floor(lo + f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

/* Chunky rounded box: vertices of a segmented box are pushed onto a rounded hull. */
const rbCache = new Map();
export function roundedBox(w, h, d, r = 0.15, seg = 3) {
  const key = [w, h, d, r, seg].map((n) => n.toFixed(3)).join('|');
  if (rbCache.has(key)) return rbCache.get(key);
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const sx = Math.max(2, Math.ceil(seg * 2)), sy = sx, sz = sx;
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const p = g.attributes.position;
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // remap so segment rows concentrate near edges
    c.set(clamp(v.x, -ix, ix), clamp(v.y, -iy, iy), clamp(v.z, -iz, iz));
    const dlt = v.clone().sub(c);
    if (dlt.lengthSq() > 1e-8) { dlt.normalize().multiplyScalar(r); v.copy(c).add(dlt); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  rbCache.set(key, g);
  return g;
}

/* Merge several geometries into one with baked vertex colours (for instancing props). */
export function mergeColored(parts) {
  let total = 0;
  const prepared = parts.map(({ geo, matrix, color }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    total += g.attributes.position.count;
    return { g, color: new THREE.Color(color) };
  });
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const { g, color } of prepared) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < n; i++) {
      // tiny per-vertex tint variation for an organic, hand-painted feel
      const j = 0.92 + 0.08 * Math.sin(i * 12.9898 + o);
      col[(o + i) * 3] = color.r * j; col[(o + i) * 3 + 1] = color.g * j; col[(o + i) * 3 + 2] = color.b * j;
    }
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return m;
};

/* Canvas textures */
export function canvasTex(size, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function speckle(g, s, colors, n, rmin, rmax, r = Math.random) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    const x = r() * s, y = r() * s, rad = rmin + r() * (rmax - rmin);
    g.beginPath();
    g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2);
    g.fill();
    // wrap edges for tiling
    if (x < rad || x > s - rad || y < rad || y > s - rad) {
      for (const [ox, oy] of [[s, 0], [-s, 0], [0, s], [0, -s]]) {
        g.beginPath(); g.ellipse(x + ox, y + oy, rad, rad * 0.8, 0, 0, Math.PI * 2); g.fill();
      }
    }
  }
}

export function fmt(n) { return String(Math.floor(n)); }
