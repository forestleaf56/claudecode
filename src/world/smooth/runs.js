// Several stretches of one index buffer in a single submission.
import * as THREE from 'three';
const GAP = 1200; // hidden triangles worth drawing along rather than starting another stretch, times three
// Pieces of one mesh: entries lie in index order. runs() writes the ranges to draw; short hidden stretches are drawn along with their neighbours.
export class Pieces {
  constructor(entries, gaps = GAP) { this.gaps = gaps; this.n = 0; this.indices = 0; this.resize(entries); }
  resize(entries) { this.entries = entries; if (!(this.starts?.length > entries.length)) { this.starts = new Int32Array(entries.length + 9); this.counts = new Int32Array(entries.length + 9); } }
  runs(seen) {
    let n = -1, end = -1, gap = 0, open = false; const { starts, counts } = this; this.indices = 0;
    for (const e of this.entries) {
      if (e.it && e.it.lod !== e.lod) { open = false; continue; }
      if (!seen(e)) { gap += e.count; if (gap > this.gaps) open = false; continue; }
      if (open && (this.gaps || e.start === end)) counts[n] = e.start + e.count - starts[n] / 4; else { n++; starts[n] = e.start * 4; counts[n] = e.count; open = true; }
      gap = 0; end = e.start + e.count;
    }
    this.n = n + 1; for (let i = 0; i <= n; i++) this.indices += counts[i]; return this.n;
  }
}
// The renderer draws the first range; the rest follow in one call while everything is still bound.
export function attach(mesh, P) {
  const g = mesh.geometry; mesh.userData.pieces = P;
  const rest = renderer => {
    if (P.n < 2) return; const gl = renderer.getContext(), ext = renderer.extensions.get('WEBGL_multi_draw');
    if (ext) ext.multiDrawElementsWEBGL(gl.TRIANGLES, P.counts, 1, gl.UNSIGNED_INT, P.starts, 1, P.n - 1); else for (let i = 1; i < P.n; i++) gl.drawElements(gl.TRIANGLES, P.counts[i], gl.UNSIGNED_INT, P.starts[i]);
    renderer.info.render.calls++; renderer.info.render.triangles += (P.indices - P.counts[0]) / 3;
  };
  mesh.userData.first = () => { if (P.n) g.setDrawRange(P.starts[0] / 4, P.counts[0]); }; return rest;
}
// What is in sight, with some room to spare, so that it is looked up again only after a turn or a few steps.
export class Sight {
  constructor() { this.key = new Float64Array(7).fill(1e9); this.f = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.seen = q => { const b = q.sphere, o = b.center, k = this.key, room = b.radius + 1 + .06 * Math.hypot(o.x - k[3], o.y - k[4], o.z - k[5]), P = this.f.planes; for (let i = 0; i < 4; i++) if (P[i].distanceToPoint(o) < -room) return false; return true; }; }
  moved(c, force) {
    const e = c.matrixWorld.elements, k = this.key, p = c.projectionMatrix.elements; if (!force && k[0] * e[8] + k[1] * e[9] + k[2] * e[10] > .9985 && Math.abs(e[12] - k[3]) + Math.abs(e[13] - k[4]) + Math.abs(e[14] - k[5]) < .8 && Math.abs(p[5] / k[6] - 1) < .02) return false;
    k[0] = e[8]; k[1] = e[9]; k[2] = e[10]; k[3] = e[12]; k[4] = e[13]; k[5] = e[14]; k[6] = p[5]; this.f.setFromProjectionMatrix(this.pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); return true;
  }
}
