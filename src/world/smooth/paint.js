// The wide grass of the lightest tier, painted instead of planted: swathes mown and left standing, dry swells, trodden earth and flowers. It is
// worked out once at load and read by the ground and by the grass on it from maps they look up anyway, so it costs a phone nothing.
import { ss, noise } from './veg/biome.js';
import { trackAt } from '../veg/meadow.js';
// Hay meadows, cut in curving swathes: x, z, radius along and across, turn, width of a pair of swathes.
const HAY = [[128, -118, 78, 62, .5, 27], [40, 330, 60, 34, -.6, 24], [-150, 330, 90, 60, .3, 28], [330, 190, 80, 55, 1.1, 26], [-60, -60, 80, 60, -.3, 27]];
// [mown 0..1, worn earth 0..1] at a place
export function meadowPaint(B, x, z) {
  let mown = 0; for (const [cx, cz, a, b, t, w] of HAY) { const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > a * a * 1.7) continue; const c = Math.cos(t), s = Math.sin(t), u = dx * c + dz * s, v = dz * c - dx * s, d = Math.hypot(u / a, v / b) + .16 * noise(x / 19, z / 19); mown = Math.max(mown, ss(1.05, .72, d) * ss(-.25, .35, Math.sin((v + u * u * .0022 + 5 * noise(x / 43, z / 43)) / w * 6.283))); }
  const worn = ss(.34, .62, noise(x / 17 + 40, z / 11 - 9) * .7 + noise(x / 6.1, z / 6.1) * .35) * .55; const f = B.forest(x, z), litter = f * ss(-.15, .4, noise(x / 9.5 - 30, z / 9.5) * .7 + noise(x / 4.3, z / 4.3) * .4) * .85; // needles and dead leaves under trees
  return [mown, Math.min(1, Math.max(worn, litter, .95 * trackAt(x, z)))];
}
export const dryness = (B, x, z, f, mown) => Math.min(1, Math.max(0, .30 + .42 * noise(x / 57 + 9, z / 57) + .2 * noise(x / 23, z / 23) + .45 * ss(100, 190, B.heightAt(x, z)) - .35 * B.wetAt(x, z) - .2 * f + .60 * mown));
export function paintMap(B, HALF) {
  const N = 512, out = new Uint8Array(N * N * 4);
  for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p += 4) { const x = i * 4 + 2 - HALF, z = j * 4 + 2 - HALF, [mown, bare] = meadowPaint(B, x, z); out[p + 1] = 255 * dryness(B, x, z, B.forest(x, z), mown); out[p + 2] = 255 * bare; out[p + 3] = 255 * ss(.12, .5, noise(x / 27 + 70, z / 15 + 5) * .75 + noise(x / 7.3, z / 7.3) * .3) * (1 - mown); }
  return out;
}
