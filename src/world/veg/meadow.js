// What makes a meadow worth crossing: drifts of rank pale grass, damp hollows, worn tracks, and a boulder with its shrubs here and there.
// Paint and planting only. Heights, water, roads and quest places stay as they are.
import { hash, ss, noise } from './biome.js';
// Trodden lines, too faint to be roads: [half width, points as x, z].
const TRACKS = [[1.7, [176, -72, 163, -82, 147, -86, 133, -92, 121, -104, 116, -120, 119, -138, 113, -158, 98, -176, 84, -198]], [1.1, [133, -92, 119, -88, 106, -92, 92, -90]]];
// Hollows that stay wet after rain: x, z, radius along and across, turn.
const HOLLOWS = [[147, -106, 19, 11, .5], [101, -124, 9, 6, -.6]];
// Low thickets out in the open grass: x, z, how many shrubs, how wide.
const THICKETS = [[158, -92, 7, 5], [112, -112, 9, 7], [139, -136, 6, 5], [166, -134, 8, 6], [93, -160, 9, 8], [146, -178, 8, 7], [124, -66, 5, 3.5]];
// The lightest tier has as many, drawn together where the eye needs an edge: both lower corners of the wide view and the middle distance.
const SMOOTH_THICKETS = [[134, -61, 13, 6], [159.5, -66.5, 10, 4.5], [121, -99, 10, 8], [153, -120, 9, 8], [104, -140, 10, 9]];
// Hand-placed groups in the wide meadow north of the village: x, z, size of the largest stone, shrubs.
const GROUPS = [[134.5, -79, 2.9, 6], [151, -150, 1.7, 4], [84, -140, 2.1, 5], [122, -190, 1.9, 3], [172, -104, 1.1, 3]];
// Drifts of rank grass laid across the same meadow: x, z, radius along and across, turn.
const DRIFTS = [[147, -64, 17, 5, .35], [122, -146, 30, 9, -.25], [166, -152, 17, 7, .4], [118, -84, 14, 4.5, -.3],
  [131, -62, 13, 4.5, -.2], [155, -81, 17, 5, -.15], [126, -99, 19, 5.5, -.25], [153, -55, 10, 3.2, -.1], [140, -118, 22, 5, -.1]];
// Groves out in the wide meadow: x, z, trees, how wide, height of the tallest. Big spruce with boughs to the ground stand in the middle,
// younger ones, saplings and willow outside, so that each closes with a soft edge.
const GROVES = [[103, -112, 9, 11, 1.25], [76, -150, 13, 15, 1.3], [118, -176, 6, 8, 1.05], [160, -128, 5, 7, 1.0], [92, -226, 14, 17, 1.2], [140, -222, 8, 11, 1.1], [168, -188, 11, 13, 1.2], [58, -204, 10, 13, 1.25], [122, -262, 13, 18, 1.15]];
// Young growth creeping out into the grass nearer the village: x, z, plants, how wide, height of the tallest in units of a grown tree.
const COPSES = [[133.2, -60.5, 24, 6.2, .50], [160.6, -64.5, 20, 5, .44], [123.4, -80.5, 13, 5.5, .50], [129.5, -113, 12, 6, .46], [165, -101, 11, 5.5, .50], [147.5, -129, 11, 6, .42], [112, -97, 9, 5, .40]];
const segs = TRACKS.flatMap(([w, p]) => Array.from({ length: p.length / 2 - 1 }, (_, i) => [w, p[i * 2], p[i * 2 + 1], p[i * 2 + 2], p[i * 2 + 3]]));
const patches = (list, x, z) => { let m = 0; for (const [cx, cz, a, b, t] of list) { const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > a * a * 2) continue; const c = Math.cos(t), s = Math.sin(t), d = Math.hypot((dx * c + dz * s) / a, (dz * c - dx * s) / b); m = Math.max(m, ss(1.12, .55, d + .22 * noise(x / 4.3, z / 4.3))); } return m; };
export const hollowAt = (x, z) => patches(HOLLOWS, x, z);
export function trackAt(x, z) { if (x < 70 || x > 185 || z < -205 || z > -60) return 0; let m = 0; const X = x + 1.6 * noise(x / 9, z / 9), Z = z + 1.6 * noise(x / 9 + 31, z / 9); for (const [w, ax, az, bx, bz] of segs) { const ux = bx - ax, uz = bz - az, t = Math.min(1, Math.max(0, ((X - ax) * ux + (Z - az) * uz) / (ux * ux + uz * uz))), d = Math.hypot(X - ax - ux * t, Z - az - uz * t); m = Math.max(m, ss(w * 1.9, w * .5, d)); } return m; }
// How wet and how rank the turf is, 0..1 each. Damp follows the hollows of the land, pale grass stands on the drier swells in long drifts.
export function turfAt(B, x, z) {
  const m = B.moistAt(x, z), h = hollowAt(x, z), damp = Math.max(h,  .62 * Math.max(ss(.53, .62, m + .05 * noise(x / 15 + 3, z / 15)), ss(.08, .36, noise(x / 47 + 33, z / 29 - 8) * .66 + noise(x / 13, z / 13 - 40) * .32)) * (1 - ss(.12, .35, B.slopeAt(x, z)))), wx = x + 9 * noise(x / 31, z / 31 + 7), wz = z + 9 * noise(x / 31 + 19, z / 31);
  return [damp, Math.max(patches(DRIFTS, x, z), ss(-.08, .24, noise(wx / 58 - 11, wz / 27 + 4) * .62 + noise(wx / 17 + 5, wz / 11) * .34 + (.51 - m) * 2.6)) * (1 - damp)];
}
// Bytes for the ground and grass shaders on a 2 m grid: track, damp, rank.
export function turfMap(B, HALF) {
  const N = 512, half = new Float32Array(N * N * 2), W = N * 2, out = new Uint8Array(W * W * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [d, r] = turfAt(B, i * 4 + 2 - HALF, j * 4 + 2 - HALF); half[(j * N + i) * 2] = d; half[(j * N + i) * 2 + 1] = r; }
  for (let j = 0; j < W; j++) { const fy = Math.max(0, j / 2 - .25), y = Math.min(N - 2, fy | 0), v = fy - y; for (let i = 0; i < W; i++) { const fx = Math.max(0, i / 2 - .25), x = Math.min(N - 2, fx | 0), u = fx - x, p = (y * N + x) * 2, q = (j * W + i) * 4; for (let c = 0; c < 2; c++) out[q + 2 + c] = 255 * Math.min(1, (half[p + c] * (1 - u) + half[p + 2 + c] * u) * (1 - v) + (half[p + N * 2 + c] * (1 - u) + half[p + N * 2 + 2 + c] * u) * v); out[q + 1] = 255 * trackAt(i * 2 + 1 - HALF, j * 2 + 1 - HALF); } }
  return out;
}
// Boulders with smaller stones at their feet and low shrubs in their lee, added to what placeAll has put down.
export function dress(ground, B, trees, rocks, wide = true) {
  const { heightAt, slopeAt, roadAt, waterAt, villageAt } = ground, near = (f, x, z, r) => Math.max(f(x, z), f(x + r, z), f(x - r, z), f(x, z + r), f(x, z - r));
  const free = (x, z) => roadAt(x, z) < .02 && waterAt(x, z) < .02 && trackAt(x, z) < .05 && heightAt(x, z) > .9;
  const put = (list, t, x, z, s, sink, i, j, tilt) => list.push({ t, x, y: heightAt(x, z) - sink, z, s, a: hash(i, j, 5) * 6.2832, tint: hash(i, j, 6), seed: hash(i, j, 7), tilt });
  const group = (x, z, big, shrubs, i, j) => {
    const a0 = hash(i, j, 201) * 6.283; put(rocks, 'boulder', x, z, big, big * .20, i, j, .25);
    for (let k = 0; k < 7; k++) { const a = a0 + (hash(i + k, j, 202) - .5) * 3.6, q = big * (1.0 + 1.5 * hash(i, j + k, 203)), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, s = big * (k < 1 ? .52 : k < 3 ? .30 : .10 + .12 * hash(i, j + k, 204)); if (free(X, Z)) put(rocks, k < 1 ? 'boulder' : (k % 2 ? 'stone' : 'slab') + (k + i & 3), X, Z, s, s * .22, i * 7 + k, j, .4); }
    for (let k = 0; k < shrubs; k++) { const a = a0 + 3.1416 + (k / shrubs - .5) * 2.9 + .5 * (hash(i, j + k, 206) - .5), q = big * (.95 + .9 * hash(i + k, j, 207)) + .3, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (free(X, Z)) put(trees, hash(i, j + k, 208) < .55 ? 'sallowB' : 'sallowA', X, Z, (.55 + .55 * hash(i, j + k, 209)) * (k ? 1 : 1.35), .06, i * 11 + k, j, 0); }
  };
  GROUPS.forEach(([x, z, s, n], i) => group(x, z, s, n, 900 + i, 77));
  // Two young birches give the big stone its height.
  put(trees, 'birchS', 131.2, -81.4, .8, .1, 951, 3, 0); put(trees, 'birchS', 137.6, -82.2, 1.25, .1, 952, 3, 0);
  // The lone stone on the slope above the river ends in a straight line on bare turf: give it stones and willow at its foot.
  [[120.6, 321.6, .42], [123.9, 321.9, .34], [122.9, 321.2, .22]].forEach(([x, z, s], k) => put(rocks, 'boulder', x, z, s, s * .25, 961 + k, 4, .4));
  put(trees, 'sallowB', 119.9, 322.4, .75, .1, 965, 4, 0); put(trees, 'sallowA', 124.7, 322.6, .6, .1, 966, 4, 0); put(trees, 'sallowB', 122.2, 320.9, .38, .1, 967, 4, 0);
  (wide ? THICKETS : SMOOTH_THICKETS).forEach(([x, z, n, r], i) => { for (let k = 0; k < n; k++) { const a = hash(i, k, 231) * 6.283, q = r * Math.sqrt(hash(i, k, 232)), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (free(X, Z)) put(trees, !wide && k % 3 === 0 ? 'firA' : hash(i, k, 233) < .55 ? 'sallowB' : hash(i, k, 234) < .75 ? 'sallowA' : 'birchS', X, Z, (!wide && k % 3 === 0 ? .26 + .34 * hash(i, k, 236) : 1) * (.6 + .7 * hash(i, k, 235)) * (1.15 - .45 * q / r), .06, 960 + i, k, 0); } });
  if (!wide) return;
  GROVES.forEach(([x, z, n, r, top], i) => { for (let k = 0; k < n * 3; k++) {
    const old = k < n, a = hash(i, k, 251) * 6.283, q = (old ? .78 : .55 + .6 * hash(i, k, 252)) * Math.sqrt(old ? (k + .5) / n : 1), X = x + Math.cos(a + (old ? k * 2.4 : 0)) * q * r, Z = z + Math.sin(a + (old ? k * 2.4 : 0)) * q * r * .8, g = hash(i, k, 253); if (!free(X, Z) || slopeAt(X, Z) > .7 || B.open(X, Z, 2)) continue;
    if (old) put(trees, g < .10 ? 'firD' : g < .16 ? 'snag' : g < .30 && q > .5 ? 'birchA' : hash(i, k, 254) < .75 ? 'firA' : 'firB', X, Z, top * (1.02 - .62 * q * q) * (.80 + .35 * hash(i, k, 255)), .12, 980 + i, k, 0);
    else put(trees, g < .42 ? 'sapA' : g < .74 ? 'sapB' : g < .9 ? 'sallowB' : 'birchS', X, Z, .35 + .75 * hash(i, k, 256) ** 1.4, .06, 990 + i, k, 0);
  } });
  COPSES.forEach(([x, z, n, r, top], i) => { for (let k = 0; k < n; k++) {
    const a = k * 2.4 + 3 * hash(i, 1, 261), q = Math.sqrt((k + .3) / n), X = x + Math.cos(a) * q * r * 1.25, Z = z + Math.sin(a) * q * r * .7, g = hash(i, k, 262), s = top * (1.06 - .72 * q) * (.72 + .5 * hash(i, k, 263)); if (!free(X, Z) || B.open(X, Z, 1)) continue;
    const t = k < 2 || g < .34 ? 'firA' : g < .52 ? 'sapB' : g < .82 ? 'sallowB' : 'sallowA'; put(trees, t, X, Z, t === 'firA' ? s : t === 'sapB' ? s * 2.2 : .5 + .6 * hash(i, k, 264), .08, 1010 + i, k, 0);
  } });
  const C = 58, n = Math.floor(2000 / C);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -1000 + (i + .15 + .7 * hash(i, j, 211)) * C, z = -1000 + (j + .15 + .7 * hash(i, j, 212)) * C, h = heightAt(x, z), s = .8 + 1.3 * hash(i, j, 213) ** 1.6;
    if (hash(i, j, 214) > .5 || h < 1.2 || h > 130 || slopeAt(x, z) > .4 || near(roadAt, x, z, 6) > .02 || near(waterAt, x, z, 6) > .02 || villageAt(x, z) > .02 || B.forest(x, z, h) > .2 || B.open(x, z, 9) || !B.sight(x, z, h, s * 1.3)) continue;
    if (GROUPS.some(g => Math.hypot(g[0] - x, g[1] - z) < 30) || Math.hypot(x - 149, z + 107) < 20) continue; group(x, z, s, 2 + Math.floor(4 * hash(i, j, 215)), i, j);
  }
}
