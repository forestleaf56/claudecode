// Circles other systems keep free of growth. Calls only record; apply() folds everything recorded since the last frame into a
// 1 m mask for the grass shader and a spatial grid for trees, rocks and plants.
import * as THREE from 'three';
const S = 2048, H = S / 2, SOFT = 1.3, C = 8;
export function createClears() {
  const data = new Uint8Array(S * S), tex = new THREE.DataTexture(data, S, S, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const grid = new Map(), fresh = [];
  return {
    tex, get dirty() { return fresh.length > 0; },
    add(x, z, r) { if (Number.isFinite(x + z + r) && r > 0) fresh.push(x, z, r); },
    // How strongly a point is cleared, 0..1, one metre of soft edge included.
    at(x, z) { const i = Math.round(x + H - .5), j = Math.round(z + H - .5); return i < 0 || j < 0 || i >= S || j >= S ? 0 : data[j * S + i] / 255; },
    hits(x, z, pad) { const l = grid.get(Math.floor(x / C) * 4096 + Math.floor(z / C)); if (l) for (let i = 0; i < l.length; i += 3) if (Math.hypot(x - l[i], z - l[i + 1]) < l[i + 2] + pad) return true; return false; },
    apply() {
      for (let k = 0; k < fresh.length; k += 3) { const x = fresh[k], z = fresh[k + 1], r = fresh[k + 2], R = r + SOFT, i0 = Math.max(0, Math.floor(x + H - R)), i1 = Math.min(S - 1, Math.ceil(x + H + R)), j0 = Math.max(0, Math.floor(z + H - R)), j1 = Math.min(S - 1, Math.ceil(z + H + R));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = 255 * Math.min(1, Math.max(0, 1 - (Math.hypot(i + .5 - H - x, j + .5 - H - z) - r) / SOFT)), p = j * S + i; if (v > data[p]) data[p] = v; }
        const g = r + 4; for (let j = Math.floor((z - g) / C); j <= Math.floor((z + g) / C); j++) for (let i = Math.floor((x - g) / C); i <= Math.floor((x + g) / C); i++) { const q = i * 4096 + j; let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(x, z, r); } }
      fresh.length = 0; tex.needsUpdate = true;
    },
  };
}
