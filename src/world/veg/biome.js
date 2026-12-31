// Where things grow. Pure functions of position and the heightfield, shared by placement, and usable by other modules through ctx.vegetation.
import { views } from '../../core/views.js';
import * as story from '../../game/story.js';
import layout from '../layout.json';
export const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; }
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7.3, y * 2.1 + 1.7) * .28 + noise(x * 4.3 + 3.1, y * 4.3 + 9.2) * .17;
const lines = Object.entries(views).map(([k, v]) => { const dx = v.look[0] - v.pos[0], dz = v.look[2] - v.pos[2], L = Math.hypot(dx, dz); return { k, x: v.pos[0], z: v.pos[2], h: v.pos[1], dx: dx / L, dz: dz / L, L, look: v.look, open: { forest: [2.2, .035, 26], hero: [3, .5, 26], square: [5, .5, 80], village: [5, .34, 95], vista: [11, .36, 300], river: [6, .40, 170], belfry: [6, .42, 90], crag: [9, .55, 500] }[k] ?? [5, .3, 80] }; });
// Quest spots and the core of every site stay open: an uneven treeline around each, 1 inside and 0 in the woods. reach widens it for tall crowns.
const clearings = [...(Array.isArray(story.clearings) ? story.clearings : []), ...(layout.sites ?? []).map(s => [s.x, s.z, s.radius * .5])];
function openAt(x, z, reach = 0) { for (const [cx, cz, r] of clearings) { const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz, m = r * 1.45 + reach + 3; if (d2 > m * m) continue; const d = Math.sqrt(d2), k = Math.max(d, 1e-3), e = r + reach + r * (.22 + .24 * noise(dx / k * 1.7 + cx, dz / k * 1.7 + cz)) + 1.5 * noise(x / 3.1, z / 3.1); if (d < Math.max(r + reach, e)) return true; } return false; }
export function createBiome(ground) {
  const { heightAt, slopeAt, roadAt, waterAt, villageAt, wetAt } = ground;
  const treeline = (x, z) => 168 + 34 * noise(x / 90, z / 90) + 18 * noise(x / 31, z / 31);
  // Moisture 0..1 on an 8 m grid: hollows and gullies hold water, spurs and brows shed it.
  const MN = 257, moist = new Float32Array(MN * MN); for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const x = i * 8 - 1024, z = j * 8 - 1024, h = heightAt(x, z); let a = 0; for (let k = 0; k < 8; k++) a += heightAt(x + 44 * Math.cos(k * .785), z + 44 * Math.sin(k * .785)); moist[j * MN + i] = Math.min(1, Math.max(0, .5 + (a / 8 - h) / 13)); }
  const moistAt = (x, z) => { const u = Math.min(MN - 1.001, Math.max(0, (x + 1024) / 8)), v = Math.min(MN - 1.001, Math.max(0, (z + 1024) / 8)), i = u | 0, j = v | 0, p = j * MN + i, a = u - i, b = v - j; return (moist[p] * (1 - a) + moist[p + 1] * a) * (1 - b) + (moist[p + MN] * (1 - a) + moist[p + MN + 1] * a) * b; };
  // Slopes that face away from the sun stay cool and dark: 1 there, 0 on southern faces.
  const shadeAt = (x, z) => ss(-.35, .45, (heightAt(x, z + 6) - heightAt(x, z - 6)) / 12);
  // Where a line of sight keeps every tall tree out there is no wood, so the ground there is turf and not forest floor. 8 m grid, filled on first use.
  let glades = null; const gladeAt = (x, z) => {
    if (!glades) { glades = new Float32Array(MN * MN); const w = new Float32Array(MN * MN); for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const X = i * 8 - 1024, Z = j * 8 - 1024, h = heightAt(X, Z); w[j * MN + i] = h > .5 && !sight(X, Z, h, 11) ? 1 : 0; } for (let j = 1; j < MN - 1; j++) for (let i = 1; i < MN - 1; i++) { const p = j * MN + i; glades[p] = w[p] * .4 + (w[p - 1] + w[p + 1] + w[p - MN] + w[p + MN]) * .15; } }
    const u = Math.min(MN - 1.001, Math.max(0, (x + 1024) / 8)), v = Math.min(MN - 1.001, Math.max(0, (z + 1024) / 8)), i = u | 0, j = v | 0, p = j * MN + i, a = u - i, b = v - j; return (glades[p] * (1 - a) + glades[p + 1] * a) * (1 - b) + (glades[p + MN] * (1 - a) + glades[p + MN + 1] * a) * b; };
  // Forest cover 0..1, the density trees are planted at (the terrain paints its forest floor from it): clumps with clearings, thinner in the fen, none above the treeline.
  function forest(x, z, h = heightAt(x, z)) {
    const north = ss(140, -260, z), m = moistAt(x, z), n = fbm(x / 170 + 5, z / 170) + (m - .5) * .55 + (shadeAt(x, z) - .5) * .22, gap = fbm(x / 46 + 31, z / 46 - 12); let f = ss(-.10, .20, n + north * .30 - .10 + gap * .30);
    const hill = ss(6, 26, h); f = Math.max(f * (.55 + .45 * north), hill * ss(-.32, .1, n + gap * .55 + .12)); const gx = x - 214, gz = z + 262; f = Math.max(f, ss(118, 84, Math.hypot(gx, gz * .85)) * (.88 + .2 * gap)); f *= 1 - ss(treeline(x, z) - 34, treeline(x, z) + 14, h); f *= ss(.55, 1.15, h) * (1 - ss(.9, 1.35, slopeAt(x, z)));
    // Trees stand in groups of a dozen or so with gaps between, closing up where it is damp.
    if (f > 0) f *= .10 + .90 * ss(-.26, .16, noise(x / 21 + 8, z / 21 - 21) * .62 + noise(x / 47 - 3, z / 47 + 61) * .5 + (f - .62) * .55 + (m - .5) * .5);
    if (f > 0) f *= 1 - .85 * ss(.35, .9, gladeAt(x, z)); return f * (1 - ss(.05, .5, villageAt(x, z))) * (1 - ss(.02, .4, waterAt(x, z)));
  }
  // How high the meadow stands: 0 cropped turf, 1 a stand of tall grass. Stands are a few strides to a stone's throw across.
  const tallAt = (x, z) => ss(-.10, .20, noise(x / 19 + 41, z / 19 - 7) * .62 + noise(x / 8.3 - 5, z / 8.3 + 23) * .45);
  // Tall things keep out of the lines of sight that the named views need.
  function sight(x, z, y, top) {
    for (const l of lines) { const px = x - l.x, pz = z - l.z, a = px * l.dx + pz * l.dz; if (px * px + pz * pz < 16) return false; if (a < 0 || a > l.open[2]) continue; const s = Math.abs(px * l.dz - pz * l.dx); if (s > l.open[0] + a * l.open[1]) continue; if (l.k === 'forest' || (l.k === 'vista' && a < 34 && top > 1.4)) return false;
      l.eye ??= heightAt(l.x, l.z) + l.h; l.pitch ??= (heightAt(l.look[0], l.look[2]) + l.look[1] - l.eye) / l.L; l.pitch = Math.max(l.pitch, l.k === 'crag' ? -.10 : -.02); if (y + top > l.eye + a * (l.pitch - (l.k === 'vista' ? .03 : .015)) - 1) return false; }
    return true;
  }
  return { forest, tallAt, moistAt, shadeAt, sight, open: openAt, treeline, heightAt, slopeAt, roadAt, waterAt, villageAt, wetAt, noise, fbm };
}
// Trees and rocks for the whole Reach, deterministic. Returns arrays of { t (type), x, y, z, s, a (yaw), tint, seed }.
export function placeAll(ground, B) {
  const trees = [], rocks = [], H = 1016, { heightAt, slopeAt, roadAt, waterAt, villageAt, wetAt } = ground;
  const CELL = 4.1, n = Math.floor(2 * H / CELL), occupied = new Map(), key = (x, z) => Math.floor(x / 3) * 4096 + Math.floor(z / 3);
  const put = (list, t, x, z, s, i, j, sink = 0, tilt = 0) => { list.push({ t, x, y: heightAt(x, z) - sink, z, s, a: hash(i, j, 5) * 6.2832, tint: hash(i, j, 6), seed: hash(i, j, 7), tilt }); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -H + (i + hash(i, j, 1)) * CELL, z = -H + (j + hash(i, j, 2)) * CELL, h = heightAt(x, z); if (h < .75) { // drowned firs and reeds' neighbours
      if (h > -.9 && hash(i, j, 3) < .012 && waterAt(x, z) < .3 && villageAt(x, z) < .1 && B.sight(x, z, h, 12) && !B.open(x, z, 1)) put(trees, 'snag', x, z, .5 + .5 * hash(i, j, 4), i, j, .3); continue; }
    if (roadAt(x, z) > .04 || waterAt(x, z) > .1) continue; const v = villageAt(x, z); if (v > .55) continue;
    const f = B.forest(x, z, h), r = hash(i, j, 3), wet = wetAt(x, z), sl = slopeAt(x, z); let near = 0; for (let k = 0; k < 4; k++) near = Math.max(near, roadAt(x + [2.6, -2.6, 0, 0][k], z + [0, 0, 2.6, -2.6][k]));
    if (near > .1) continue;
    const north = ss(120, -240, z), birchy = ss(.08, -.08, B.noise(x / 62 + 3, z / 62) + (north - .5) * .45 + (B.shadeAt(x, z) - .5) * .5 + ss(20, 80, h) * .4 - (1 - f) * .3 - wet * .25), q = hash(i, j, 8), g = hash(i, j, 9);
    // Kinds and ages keep company: a grove is mostly one birch, damp ground belongs to the alder, and a young stand stops at an old one.
    const kin = .5 + .62 * B.noise(x / 18 + 90, z / 18 - 33) + (g - .5) * .5, damp = B.moistAt(x, z) + .30 * B.noise(x / 23 - 14, z / 23 + 71) + (g - .5) * .16;
    const edgeW = 1 - ss(.40, .85, f); let t = null, s = 1, top = 17, young = false;
    // Young growth comes up in thickets a few strides across, tallest in the middle, with open turf between them.
    const grp = ss(.02, .40, B.noise(x / 13 - 31, z / 13 + 7) * .68 + B.noise(x / 5.3 + 3, z / 5.3) * .36), thick = .42 * ss(.30, .85, grp), rise = .40 + .60 * hash(i, j, 10) ** 1.4;
    // Conifers sort themselves: old pines on dry knolls, spruce with boughs down to the ground at edges and in the open, bare-legged spruce inside.
    const dry = ss(-.10, .22, B.noise(x / 58 + 17, z / 58 - 23) * .8 + (1 - B.moistAt(x, z)) * .35 - .12), dying = ss(.30, .55, B.noise(x / 24 - 60, z / 24 + 44)), openly = ss(.95, .55, f);
    // Edges break into groves with bays between them; the interior closes up. Heights drift from stand to stand, with the odd veteran above the rest.
    const edge = 1 - ss(.40, .85, f), stand = 1 + edge * (1.35 * ss(-.28, .26, B.noise(x / 36 + 70, z / 36) * .66 + B.noise(x / 14, z / 14 + 5) * .44) - 1);
    const size = Math.min(1.6, Math.max(.36, (.55 + .80 * hash(i, j, 10) ** 1.15) * (.86 + .22 * f)) * (1 + .46 * B.noise(x / 37 - 9, z / 37 + 14) + .26 * B.noise(x / 13 + 2, z / 13)) * (1 - .16 * edge) * (hash(i, j, 13) < .05 ? 1.28 : 1));
    if (r < f * .80 * stand) {
      if (q < .14 + birchy * .68) { t = damp > .60 ? 'alder' : kin < .36 ? 'birchB' : kin < .66 ? 'birchA' : 'birchD'; s = size; top = 14; }
      else { t = g > .975 ? 'sapB' : g > .945 ? 'sapA' : g > .945 - .06 - .16 * dying ? 'firD' : g < .08 + .54 * dry ? 'firC' : hash(i, j, 14) < .24 + .38 * openly ? 'firA' : 'firB'; s = t[0] === 's' ? .7 + .8 * hash(i, j, 10) : size; top = t === 'sapA' ? 8 : 18; if (h > B.treeline(x, z) - 45) { t = g < .5 ? 'sapA' : 'sapB'; s = .5 + .5 * hash(i, j, 10); top = 6; } }
      if (hash(i, j, 11) < .04 + .12 * dying + .03 * edgeW) { t = 'snag'; s = Math.min(1.3, .75 * s + .35); }
    } else if (r < f * .80 * stand + ss(.03, .4, f) * (1 - .55 * f) * .46 * thick) { // understorey and forest edge
      t = q < birchy * .75 ? (g < .5 ? 'birchS' : g < .78 ? 'sallowA' : 'sallowB') : g < .55 ? 'sapB' : 'sapA'; s = rise; young = true; top = 5;
    } else if (h < 24 && v < .3 && r > .987 - .30 * wet * ss(.7, 1.3, h) * ss(-.12, .4, B.noise(x / 27 + 50, z / 27))) { t = g < .6 ? 'sallowA' : 'sallowB'; s = .8 + .55 * hash(i, j, 10); top = 2.8; }
    else if (h < 140 && v < .2 && r < .42 && r < .36 * thick * ss(.08, .5, Math.max(B.forest(x + 8, z), B.forest(x - 8, z), B.forest(x, z + 8), B.forest(x, z - 8)))) { // scrub in front of the treeline
      t = g < .3 ? 'sallowB' : g < .5 ? 'sallowA' : g < .74 ? 'birchS' : 'sapB'; s = rise; young = true; top = 4; }
    else if (r > .9955 && v < .2 && h < 130) { t = g < .30 ? 'birchB' : g < .75 ? 'alder' : g < .85 ? 'birchA' : 'firB'; s = .8 + .4 * hash(i, j, 10); top = 14; } // lone trees
    if (!t || (v > .12 && (t[0] === 'f' || hash(i, j, 12) > .35)) || v > .42) continue; if (!B.sight(x, z, h, top * s) || B.open(x, z, top > 6 ? 1.6 : .6)) continue;
    const k = key(x, z); if (occupied.has(k)) continue; occupied.set(k, 1); put(trees, t, x, z, s, i, j, .06 + sl * .22);
    if (young) { const c = 4 + Math.floor(8 * hash(i, j, 15) ** 1.3), wide = 1.2 + .32 * c; // a thicket: one tall one with 4 to 11 smaller round it, all sizes, lower towards the rim
      for (let k = 0; k < c; k++) { const a = hash(i, j, 40 + k) * 6.283, q = .15 + .85 * Math.sqrt(hash(i, j, 60 + k)), X = x + Math.cos(a) * q * wide, Z = z + Math.sin(a) * q * wide, S = s * (1.05 - .62 * q) * (.35 + .75 * hash(i, j, 80 + k)), h2 = heightAt(X, Z); if (roadAt(X, Z) < .02 && waterAt(X, Z) < .05 && B.sight(X, Z, h2, top * S) && !B.open(X, Z, .6)) put(trees, hash(i, j, 100 + k) < .72 ? t : t === 'sapB' ? 'sapA' : t === 'sapA' ? 'sapB' : t === 'birchS' ? 'sallowB' : 'birchS', X, Z, Math.max(.12, S), i * 3 + k + 1, j * 5 + 2 + k * 7, .05); } }
  }
  // Rocks: strewn on slopes, crags and stream banks; clustered by noise.
  const RC = 7.3, rn = Math.floor(2 * H / RC);
  for (let j = 0; j < rn; j++) for (let i = 0; i < rn; i++) {
    const x = -H + (i + hash(i, j, 21)) * RC, z = -H + (j + hash(i, j, 22)) * RC, h = heightAt(x, z); if (h < -.6 || roadAt(x, z) > .02 || villageAt(x, z) > .25) continue;
    const sl = slopeAt(x, z), c = B.fbm(x / 38 + 77, z / 38), hi = ss(70, 190, h), d = .012 + .10 * ss(.35, .85, sl) + .11 * hi + .16 * ss(.12, .45, c) * (.25 + ss(4, 40, h)) + .05 * waterAt(x, z), r = hash(i, j, 23); if (r > d) continue;
    const g = hash(i, j, 24), m = Math.pow(hash(i, j, 25), 2.6); let t, s;
    if (sl > .75 && h > 40 && g < .34) { t = g < .17 ? 'faceA' : 'faceB'; s = 1.1 + 2.6 * m + hi * .9; } else if (g < .52) { t = 'stone' + Math.floor(hash(i, j, 26) * 6); s = .35 + 1.5 * m; } else if (g < .9) { t = 'slab' + Math.floor(hash(i, j, 26) * 7); s = .5 + 1.9 * m; } else { t = 'boulder'; s = .7 + 1.5 * m; }
    if (!B.sight(x, z, h, s * 1.2) || (B.open(x, z, 1) && s > .5)) continue; put(rocks, t, x, z, s, i, j, s * (.16 + sl * .35), sl > .5 ? .5 : .25);
    if (s > .9) for (let k = 0; k < 3; k++) { const a = hash(i, j, 30 + k) * 6.28, q = s * (1.1 + hash(i, j, 40 + k)); const X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (roadAt(X, Z) < .02) put(rocks, 'slab' + Math.floor(hash(i, j, 50 + k) * 7), X, Z, s * (.22 + .2 * hash(i, j, 60 + k)), i * 3 + k, j, s * .08, .4); }
  }
  // Field stones, a handful at a time, in open grass.
  const MC = 10.5, mn = Math.floor(2 * H / MC);
  for (let j = 0; j < mn; j++) for (let i = 0; i < mn; i++) {
    const x = -H + (i + hash(i, j, 91)) * MC, z = -H + (j + hash(i, j, 92)) * MC, h = heightAt(x, z); if (hash(i, j, 93) > .05 + .26 * ss(-.05, .45, B.noise(x / 33 + 12, z / 33)) || h < .9 || h > 190 || roadAt(x, z) > .02 || waterAt(x, z) > .02 || villageAt(x, z) > .12 || slopeAt(x, z) > .6 || B.forest(x, z, h) > .75) continue;
    const big = hash(i, j, 94), r = .7 + 1.9 * big * big;
    const m = Math.floor(2 + 6 * hash(i, j, 98) * (.5 + big)); for (let k = 0; k < m; k++) { const a = hash(i * 31 + k, j, 99) * 6.283, q = r * Math.sqrt(hash(i * 31 + k, j, 100)) * 1.05, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, s = (k ? .10 + .20 * hash(i * 31 + k, j, 101) ** 2 : .16 + .42 * hash(i, j, 102) ** 2); if (roadAt(X, Z) > .02) continue; put(rocks, (hash(i * 31 + k, j, 103) < .6 ? 'stone' + Math.floor(hash(i * 31 + k, j, 104) * 6) : 'slab' + Math.floor(hash(i * 31 + k, j, 104) * 7)), X, Z, s, i * 31 + k, j, s * .22, .6); }
  }
  // Fallen timber and stumps under trees.
  const LC = 11, ln = Math.floor(2 * H / LC);
  for (let j = 0; j < ln; j++) for (let i = 0; i < ln; i++) {
    const x = -H + (i + hash(i, j, 71)) * LC, z = -H + (j + hash(i, j, 72)) * LC, h = heightAt(x, z); if (h < .8 || roadAt(x, z) > .01 || villageAt(x, z) > .05 || slopeAt(x, z) > .5) continue; const f = B.forest(x, z, h); if (hash(i, j, 73) > f * .62) continue;
    const g = hash(i, j, 74), t = g < .3 ? 'logA' : g < .55 ? 'logB' : g < .8 ? 'stumpA' : 'stumpB'; if (!B.sight(x, z, h, .5) || B.open(x, z, 1.5)) continue; put(rocks, t, x, z, t[0] === 'l' ? 1 + .7 * hash(i, j, 75) : .55 + .35 * hash(i, j, 75), i, j, .06, 1);
  }
  // Fallen branches, a few under every group of trees.
  const BC = 5.7, bn = Math.floor(2 * H / BC);
  for (let j = 0; j < bn; j++) for (let i = 0; i < bn; i++) {
    const r = hash(i, j, 111); if (r > .8) continue; const x = -H + (i + hash(i, j, 112)) * BC, z = -H + (j + hash(i, j, 113)) * BC, h = heightAt(x, z); if (h < .9 || r > .8 * B.forest(x, z, h) || roadAt(x, z) > .01 || waterAt(x, z) > .02 || villageAt(x, z) > .05 || slopeAt(x, z) > .7 || B.open(x, z, .5)) continue;
    put(rocks, 'logA', x, z, .18 + .30 * hash(i, j, 115) ** 1.6, i, j, .02, 1);
  }
  return { trees, rocks };
}
