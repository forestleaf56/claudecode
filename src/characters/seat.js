// The seated pose as matrices, so that cloth can be shaped where it will really lie: a point given in the seated picture is carried back through its skin weights.
import * as THREE from 'three';
import { Rig, B } from './rig.js';
import { Poser, CLIPS } from './anims.js';
import { P } from './rig.js';
export class Seat {
  constructor(d) {
    const rig = new Rig(d, {}), K = new Poser(d); CLIPS.sit(K, 0); const p = K.p; if (d.stoop) { p[P.spine] += d.stoop * 0.33; p[P.chest] += d.stoop * 0.45; } if (d.belly > 0.05) p[P.spine] -= 0.05; rig.solve(p); rig.place(B.sway); rig.set(B.sway, rig.legQ);
    this.hipY = d.hipY + K.sitY; this.rig = rig; const one = new THREE.Vector3(1, 1, 1), t = new THREE.Matrix4(); this.M = rig.bind.map((b, i) => new THREE.Matrix4().compose(rig.pos[i], rig.q[i], one).multiply(t.makeTranslation(-b.x, -b.y, -b.z)).elements.slice()); rig.skeleton.dispose();
  }
  blend(w) { const m = new Float64Array(16); let s = 0; for (let i = 0; i < w.length; i += 2) s += w[i + 1]; for (let i = 0; i < w.length; i += 2) { const M = this.M[w[i]], k = w[i + 1] / s; for (let j = 0; j < 16; j++) m[j] += M[j] * k; } return m; }
  /** bind-pose point -> where it is on the chair */
  at(p, w) { const m = this.blend(w); return [0, 1, 2].map((j) => m[j] * p[0] + m[4 + j] * p[1] + m[8 + j] * p[2] + m[12 + j]); }
  /** wanted point on the chair -> bind-pose point */
  back(q, w) { const m = new THREE.Matrix4().fromArray(this.blend(w)); if (Math.abs(m.determinant()) < 0.02) return null; const v = new THREE.Vector3(...q).applyMatrix4(m.invert()); return [v.x, v.y, v.z]; }
}
