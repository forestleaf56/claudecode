// Hand tools that belong to an animation (broom, knife, cup, book...). Built once, shared by everyone.
import * as THREE from 'three';
import { SkinBuilder, hor, norm } from './geo.js';
import { toon } from '../render/toon.js';
import { addOutline } from '../render/outline.js';
import { B } from './rig.js';
const cache = {}, Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), v2 = new THREE.Vector3(), e = new THREE.Euler();
const mat = () => toon({ mode: 'cel', vertexColors: true, side: 2, rim: 0.25, spec: 0.35, gloss: 40 });
const rod = (b, pts, r, col, o = {}) => b.lock(pts, r, r, { n: o.n || 4, seg: o.seg || 6, e: 2, under: 1, cy: -9, out: () => [0.13, 0.02, 1], prof: () => 1, col, w: [0, 1], ...o });
const lathe = (b, prof, col, o = {}) => b.loft(prof.map(([y, r, c]) => hor(y, r, r, -r, { col: c, hard: 1 })), { seg: 14, sub: 1, col, w: [0, 1], capA: 'flat', bulge: 0, ...o });
const BUILD = {
  broom(b) { rod(b, [[0, 0.24, 0], [0.006, 0.72, 0.004], [0, 1.2, 0]], 0.014, '#c08a50', { n: 5 }); b.loft([hor(0.31, 0.03, 0.022, -0.022), hor(0.25, 0.062, 0.03, -0.03, { col: '#c9472f', hard: 1 }), hor(0.225, 0.075, 0.032, -0.032, { col: '#e6bd6a', hard: 1 }), hor(0.1, 0.13, 0.036, -0.036), hor(0.01, 0.15, 0.03, -0.03)], { seg: 14, sub: 1, col: '#c08a50', w: [0, 1], capA: 'flat', capB: 'flat', mod: (a, t) => 1 + 0.05 * Math.sin(a * 9) * t }); },
  knife(b) { rod(b, [[0, 0, -0.05], [0, 0, 0.0], [0, -0.002, 0.055]], 0.014, '#7a4a34'); b.grid([[-0.012, 0.03, 0.06], [-0.05, 0.03, 0.1], [-0.052, 0.03, 0.2], [-0.03, 0.024, 0.255], [0.02, 0.022, 0.262]].map(([y0, y1, z]) => [[0.0035, y1, z], [0.0008, y0, z], [-0.0008, y0, z], [-0.0035, y1, z]]), { col: '#dfe6ea', w: [0, 1] }); },
  cup(b) { lathe(b, [[-0.045, 0.03], [-0.042, 0.033], [-0.01, 0.045], [0.036, 0.05, '#fdf6e6'], [0.036, 0.043, '#fdf6e6'], [0.02, 0.041, '#6b3f26'], [0.019, 0.001]], '#c9503f', { capB: null }); rod(b, [[-0.042, 0.018, 0], [-0.078, 0.014, 0], [-0.075, -0.022, 0], [-0.038, -0.022, 0]], 0.0075, '#c9503f', { out: () => [0, 0, 1], n: 6, seg: 5 }); },
  fork(b) { rod(b, [[0, -0.05, 0], [0, 0.02, 0.003], [0, 0.085, 0]], 0.0065, '#dfe3e6', { seg: 5 }); b.loft([hor(0.08, 0.008, 0.004, -0.004), hor(0.1, 0.02, 0.006, -0.004), hor(0.145, 0.018, 0.004, -0.004)], { seg: 6, sub: 1, col: '#dfe3e6', w: [0, 1] }); b.loft([hor(0.128, 0.016, 0.014, -0.014), hor(0.146, 0.024, 0.02, -0.02), hor(0.166, 0.016, 0.014, -0.014)], { seg: 7, sub: 1, col: '#e0a03a', w: [0, 1] }); },
  book(b) { for (const m of [1, -1]) { const s = (w, y0, y1, t, c) => b.grid([[0.0, 0.0], [w * 0.35, 0.016], [w, 0.006]].map(([x, z]) => [[x * m, y1, z + t], [x * m, y0, z + t], [x * m, y0, z - 0.004], [x * m, y1, z - 0.004]]), { col: c, w: [0, 1] }); s(0.122, -0.088, 0.088, 0.0, '#8a4a5e'); s(0.114, -0.08, 0.08, 0.013, '#fbf1dc'); for (let i = 0; i < 6; i++) rod(b, [[0.02 * m, 0.055 - i * 0.021, 0.029], [0.045 * m, 0.055 - i * 0.021, 0.0305], [(0.1 - (i === 5 ? 0.03 : 0)) * m, 0.055 - i * 0.021, 0.022]], 0.0022, '#8d8894', { seg: 3, n: 2 }); } },
  cloth(b) { b.loft([hor(0.022, 0.06, 0.05, -0.05), hor(0.012, 0.09, 0.07, -0.075), hor(0.001, 0.1, 0.082, -0.08)], { seg: 12, sub: 1, col: '#7ec0b8', w: [0, 1], capA: 'flat', capB: 'flat', mod: (a) => 1 + 0.13 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5) }); },
  can(b) { lathe(b, [[-0.02, 0.055], [-0.03, 0.066], [-0.05, 0.075], [-0.17, 0.082, '#3f8f86'], [-0.185, 0.084]], '#4aa195', { capB: 'flat' }); b.lock([[0, -0.15, 0.07], [0, -0.1, 0.16], [0, 0.0, 0.25]], 0.02, 0.02, { n: 4, seg: 7, e: 2, under: 1, out: () => [1, 0, 0], prof: (t) => 1 - t * 0.42, col: '#4aa195', w: [0, 1] }); lathe(b, [[0.0, 0.0]].concat([[0.012, 0.04]]).map(([y, r]) => [y, r || 0.022]), '#e2b04c', { capB: 'flat', xf: (p) => [p[0], p[1] * 0.7 + p[2] * -0.5 + 0.0, p[1] * 0.7 + p[2] * 0.7 + 0.25] }); rod(b, [[0, -0.05, -0.07], [0, 0.0, -0.075], [0, 0.012, 0], [0, -0.005, 0.06]], 0.009, '#e2b04c', { out: () => [1, 0, 0], n: 7 }); },
  pitcher(b) { lathe(b, [[-0.05, 0.042], [-0.045, 0.047], [0.0, 0.046], [0.03, 0.036], [0.062, 0.042, '#f4f7f8'], [0.062, 0.036, '#fdf6e6'], [0.045, 0.034, '#fdf6e6'], [0.044, 0.001]], '#c3ced4', { capB: null }); rod(b, [[-0.034, 0.045, 0], [-0.085, 0.04, 0], [-0.08, -0.02, 0], [-0.045, -0.03, 0]], 0.008, '#9fb0b8', { out: () => [0, 0, 1], n: 6 }); },
  dough(b) { b.loft([hor(0.085, 0.06, 0.055, -0.055), hor(0.06, 0.105, 0.09, -0.09), hor(0.02, 0.12, 0.1, -0.1), hor(0.0, 0.1, 0.085, -0.085)], { seg: 14, sub: 1, col: '#f6dfb2', w: [0, 1], capA: 'round', capB: 'flat', mod: (a) => 1 + 0.05 * Math.sin(a * 2 + 1) }); },
};
function make(name) { let g = cache[name]; if (!g) { const b = new SkinBuilder(); BUILD[name](b); g = b.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.deleteAttribute('uv'); g.userData.shared = true; cache[name] = g; } const m = new THREE.Mesh(g, mat()); m.castShadow = true; addOutline(m, { width: 0.8, color: 0x2a1a24 }); return m; }
export const TOOL = { sweep: 'broom', chop: 'knife', sitDrink: 'cup', sitEat: 'fork', sitRead: 'book', wipe: 'cloth', water: 'can', brew: 'pitcher', knead: 'dough' };

export class Tools {
  constructor(root) { this.root = root; this.m = {}; this.cur = null; this.k = 0; }
  show(name) { if (name === this.cur) return; if (this.cur) this.m[this.cur].visible = false; this.cur = name; this.k = 0; if (name) { this.m[name] ||= this.root.add(make(name)).children.at(-1); this.m[name].visible = true; } }
  /** after rig.solve */
  update(rig, K, dt) {
    if (!this.cur) return; this.k = Math.min(1, this.k + dt * 5); const o = this.m[this.cur], [l, r] = rig.handW, s = this.k * (2 - this.k); o.scale.setScalar(Math.max(0.01, s));
    const near = (hand, dx, dy, dz) => { v2.set(dx, dy, dz).applyQuaternion(rig.q[hand]); return o.position.copy(hand === B.handR ? r : l).add(v2); }, g = 0.03 * rig.d.hand / 0.15;
    switch (this.cur) {
      case 'broom': v.copy(r).sub(l).normalize(); o.quaternion.setFromUnitVectors(Y, v); near(B.handL, g, 0, 0); { const t = o.position.y / Math.max(0.3, v.y); o.position.addScaledVector(v, -t + 0.01 + (K.lift || 0) * 0.05); } { const t = v2.copy(r).sub(o.position).length() + 0.085, k = Math.min(1, 0.55 + rig.d.H * 0.28); o.scale.set(s * k, s * Math.min(1.25, Math.max(0.55, t / 1.2)), s * k); } break; // the handle ends just above the upper hand, below the chin
      case 'knife': near(B.handR, g, 0, 0); v.set(0.42, 0, 1).normalize(); o.quaternion.setFromEuler(e.set(0, 0.42, 0)); break;
      case 'cup': { const h = rig.d.hand, big = Math.min(1.22, Math.max(0.9, h / 0.166)); K.cup = big; near(B.handR, h * 0.15 + 0.05 * big, 0, 0.0); } { v.set(0, -1, 0).applyQuaternion(rig.q[B.handR]); v.y = 0; o.position.addScaledVector(v.normalize(), 0.018); } o.scale.setScalar(s * 1.28 * K.cup); o.quaternion.setFromEuler(e.set(-(K.tip || 0) * 0.75, 0, 0)); break;
      case 'pitcher': near(B.handR, g * 1.3, 0, 0.0); o.quaternion.setFromEuler(e.set(0, 0, -(K.tip || 0) * 0.95)); break;
      case 'fork': near(B.handR, g, 0, 0.01); v2.set(0, rig.d.chinY - rig.d.neckY + 0.06, 0.12).applyQuaternion(rig.q[B.head]).add(rig.pos[B.head]); { const up = Math.min(1, Math.max(0, (o.position.y - K.table - 0.07) / 0.22)); v.copy(v2).sub(o.position).normalize(); v2.set(0.5, -0.55, 0.62); v.lerp(v2, 1 - up).normalize(); } o.quaternion.setFromUnitVectors(Y, v); break;
      case 'book': o.position.copy(l).add(r).multiplyScalar(0.5); o.position.y += 0.045; o.position.z += 0.02; o.quaternion.setFromEuler(e.set(0.75, Math.PI, 0, 'YXZ')); break;
      case 'cloth': o.position.copy(r); o.position.y = (K.counter ?? 0.95) + 0.004; o.quaternion.setFromAxisAngle(Y, (K.time || 0) * 0.6); break;
      case 'can': near(B.handR, g * 0.6, 0, 0); o.quaternion.setFromEuler(e.set(0.18 + (K.tip || 0) * 0.5, 0.15, 0, 'YXZ')); break;
      case 'dough': o.position.set(0, K.counter ?? 0.95, 0.35); { const p = K.push || 0; o.scale.set(s * (1 + p * 0.2), s * (1 - p * 0.36), s * (1 + p * 0.22)); } o.quaternion.identity(); break;
      default:
    }
  }
}
void Z; void norm;
