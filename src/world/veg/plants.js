// Ferns, nettles, flowers, tussocks and reeds in a ring around the camera, generated per cell on demand.
import * as THREE from 'three';
import { InstanceSet } from './scatter.js';
import { vegMaterial } from './shader.js';
import { hash, ss } from './biome.js';
import { hollowAt, trackAt } from './meadow.js';
const sphere = new THREE.Sphere(), CS = 8;
export async function createPlants(ctx, parts, tex, B, Q, clears) {
  const [map, nrm] = await Promise.all([tex('plants_d', 1), tex('plants_n')]), group = new THREE.Group(), R = Q.plantR, D0 = Q.plantL, V4 = (...a) => new THREE.Vector4(...a), o = { map, nrm, trans: [.75, .8, .32], cover: .3, normalScale: .6 };
  const m0 = vegMaterial('plant', { ...o, amp: [.05, .10, .006], fade: V4(-2, -1, D0 - 3, D0) }), m1 = vegMaterial('plant', { ...o, amp: [.05, .10, .006], shrink: true, fade: Q.low ? V4(-2, -1, R - .5, R) : V4(D0 - 3, D0, R - .5, R) }), reedR = R * 2.2, m2 = vegMaterial('plant', { ...o, amp: [.05, .10, .006], shrink: true, fade: Q.low ? V4(-2, -1, reedR - .5, reedR) : V4(D0 - 3, D0, reedR - .5, reedR) });
  const T = ['fernA', 'fernB', 'nettle', 'dandelion', 'celandine', 'shrubA', 'shrubB', 'spike', 'shrubC', 'seed', 'tussock', 'dock', 'bluet', 'daisy', 'reed', 'twigs', 'litter'].filter(t => !Q.low || !['celandine', 'dock', 'shrubB', 'bluet', 'spike', 'fernB'].includes(t)).filter(t => t !== 'shrubA'), sets = {};
  for (const t of T) { sets[t] = [Q.low ? null : new InstanceSet(parts[`${t}_0`][0].geo, m0, 700), new InstanceSet(parts[`${t}_1`][0].geo, t === 'reed' ? m2 : m1, t === 'reed' ? 2600 : 1600)]; for (const s of sets[t]) if (s) group.add(s.mesh); if (sets[t][0] && Q.plantShadow) { const sh = sets[t][0].mesh; sh.castShadow = true; sh.customDepthMaterial = m0.userData.depth; const g = sets[t][0].g, me = sets[t][0]; sh.onBeforeShadow = (r, q, c, sc) => { g.instanceCount = sc.right < 12 ? me.n : 0; }; sh.onAfterShadow = () => { g.instanceCount = me.n; }; } }
  const fall = { celandine: 'dandelion', dock: 'dandelion', shrubB: 'shrubC', bluet: 'daisy', spike: 'seed', fernB: 'fernA' };
  const cache = new Map(), pick = (r, w) => { let s = 0; for (let i = 1; i < w.length; i += 2) s += w[i]; r *= s; for (let i = 0; i < w.length; i += 2) if ((r -= w[i + 1]) <= 0) return w[i]; return w[0]; };
  function cell(ci, cj) {
    const k = ci * 4096 + cj; let c = cache.get(k); if (c) return c; c = []; const N = 92; let y0 = 1e9, y1 = -1e9;
    for (let n = 0; n < N; n++) {
      const x = (ci + hash(ci * 131 + n, cj, 81)) * CS, z = (cj + hash(ci, cj * 131 + n, 82)) * CS, h = B.heightAt(x, z), r = hash(ci * 97 + n, cj, 83), g = hash(ci, cj * 89 + n, 84), road = B.roadAt(x, z), wat = B.waterAt(x, z), v = B.villageAt(x, z); if (road > .12 || h > 215) continue; const wet = B.wetAt(x, z), sl = B.slopeAt(x, z); if (sl > 1 || clears.at(x, z) > .3 || (!Q.low && trackAt(x, z) > .2)) continue;
      let t = null, s = .75 + .55 * hash(n, ci, cj);
      const wetland = Q.low ? 0 : hollowAt(x, z), shore = Math.max(wetland > .3 ? .16 + .5 * ss(.45, .75, wetland) * (1 - ss(.86, .98, wetland)) : 0, ss(1.5, .75, h) * ss(-.85, .15, h), wat > .12 && wat < .8 ? ss(1.1, .2, h - (h - .4)) * .0 + (wat > .2 ? .55 : .3) : 0);
      if (shore > .02 && r < shore * 1.5 * ss(-.4, .1, B.noise(x / 13, z / 13))) { t = 'reed'; s = .75 + .55 * g; }
      else if (h < .55 || wat > .3) continue;
      else {
        const f = B.forest(x, z, h), p1 = B.noise(x / 9 + 11, z / 9), p2 = B.noise(x / 14 - 40, z / 14), p3 = B.noise(x / 21 + 90, z / 21), verge = ss(.02, .0, road) * ss(5, 1.6, 6 * (1 - Math.max(B.roadAt(x + 2.5, z), B.roadAt(x - 2.5, z), B.roadAt(x, z + 2.5), B.roadAt(x, z - 2.5)))), vk = 1 - ss(.45, .9, v) * .55, hi = ss(95, 150, h);
        const tl = B.tallAt(x, z) * (1 - f) * (1 - hi) * vk; const d = (.27 + .34 * tl + .62 * f + .34 * verge + .12 * ss(.05, .4, v) + .2 * ss(.2, .6, p1)) * vk * (1 - .6 * hi); if (r > d) continue;
        if (f > .3) t = pick(g, ['fernA', 2.4 * ss(-.6, .2, p1) * f, 'fernB', 1.2 * ss(-.45, .3, p1) * f, 'nettle', .25 * ss(0, .5, p2), 'shrubB', .10, 'shrubC', .06, 'tussock', .4, 'seed', .3 * (1 - f), 'celandine', .3 * ss(0, .5, p3), 'twigs', 1.7 * f, 'litter', 4.2 * f]);
        else if (hi > .5) t = pick(g, ['tussock', 1.4, 'shrubC', .5, 'seed', .5, 'bluet', .2]);
        else t = pick(g, ['seed', 1.0 + ss(0, .5, p3) + 3.2 * tl, 'tussock', .55 + wet + 1.3 * tl, 'daisy', 3.4 * ss(.08, .45, p1), 'dandelion', .5 * ss(-.1, .4, -p1), 'bluet', 1.1 * ss(.12, .5, p2), 'nettle', .5 * ss(.15, .5, -p2) + 1.0 * verge * ss(0, .3, p3), 'dock', .3 + .5 * verge, 'shrubC', .04 + .10 * verge, 'spike', .7 * ss(.2, .55, p3) + .5 * tl, 'celandine', .4 * wet, 'shrubB', .16, 'fernA', .10]); if (f <= .3) s *= .86 + .62 * tl;
      }
      if ((t === 'shrubA' || t === 'shrubB' || t === 'shrubC') && B.open(x, z)) t = 'seed';
      if (t === 'spike' && !Q.low) s *= .62; /* its leaves are broad, and coarse beside the grass */ if (!sets[t]) t = fall[t]; if (!t) continue; const a = hash(n, cj, ci + 5) * 6.2832; c.push({ t, x, y: h - .03 - sl * .08, z, s, cos: Math.cos(a), sin: Math.sin(a), tint: hash(n, ci, cj + 9), seed: hash(ci, n, cj + 3) }); y0 = Math.min(y0, h); y1 = Math.max(y1, h);
    }
    c.y = (y0 + y1) / 2 + .5; c.rad = CS * .72 + (y1 - y0) / 2 + 1; if (cache.size > 1600) cache.clear(); cache.set(k, c); return c;
  }
  return { group, recleared() { cache.clear(); }, refresh(eye, fr) {
    for (const t of T) for (const s of sets[t]) if (s) s.n = 0; const n = Math.ceil(reedR / CS), ei = Math.floor(eye.x / CS), ej = Math.floor(eye.z / CS);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const X = (ei + i + .5) * CS, Z = (ej + j + .5) * CS, D = Math.hypot(X - eye.x, Z - eye.z) - CS * .71; if (D > reedR || Math.abs(X) > 1016 || Math.abs(Z) > 1016) continue; const far = D > R; if (far && B.heightAt(X, Z) > 5 && B.waterAt(X, Z) < .05 && (Q.low || !hollowAt(X, Z))) continue;
      sphere.center.set(X, B.heightAt(X, Z) + .5, Z); sphere.radius = CS * .72 + 4; if (D > 3 && !fr.intersectsSphere(sphere)) continue;
      for (const p of cell(ei + i, ej + j)) { const q = Math.hypot(p.x - eye.x, p.z - eye.z), s = sets[p.t], lim = (p.t === 'reed' ? reedR : R) * (.6 + .4 * p.seed); if (q > lim) continue; if (s[0] && q < D0 + 1) s[0].push(p); if (!s[0] || q > D0 - 4) s[1].push(p); } }
    for (const t of T) for (const s of sets[t]) if (s) s.flush();
  } };
}
