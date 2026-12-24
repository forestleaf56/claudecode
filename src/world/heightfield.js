import layout from './layout.json';
export const GRID = 1025, SIZE = 2048, HALF = SIZE / 2, CELL = SIZE / (GRID - 1), WATER_LEVEL = 0.4;
export { layout };
export async function loadHeightfield() {
  const get = async f => { const r = await fetch(`./assets/terrain/${f}`); if (!r.ok) throw new Error(`terrain ${f}: ${r.status}`); return r.arrayBuffer(); };
  const [a, b] = await Promise.all([get('height.u16'), get('mask.rgba')]);
  const height = Float32Array.from(new Uint16Array(a), v => v / 160 - 8), mask = new Uint8Array(b);
  const sample = (arr, stride, ch, x, z) => {
    const fx = Math.min(GRID - 1.001, Math.max(0, (x + HALF) / CELL)), fz = Math.min(GRID - 1.001, Math.max(0, (z + HALF) / CELL));
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = (j * GRID + i) * stride + ch, w = GRID * stride;
    // Same diagonal split as the terrain mesh, so feet sit exactly on the rendered triangle.
    return u + v <= 1 ? arr[p] + (arr[p + stride] - arr[p]) * u + (arr[p + w] - arr[p]) * v
      : arr[p + w + stride] + (arr[p + w] - arr[p + w + stride]) * (1 - u) + (arr[p + stride] - arr[p + w + stride]) * (1 - v);
  };
  const heightAt = (x, z) => sample(height, 1, 0, x, z);
  return {
    height, mask, layout, heightAt,
    normalAt(x, z, out) { return out.set(heightAt(x - 1, z) - heightAt(x + 1, z), 2, heightAt(x, z - 1) - heightAt(x, z + 1)).normalize(); },
    slopeAt(x, z) { return Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2; },
    roadAt: (x, z) => sample(mask, 4, 0, x, z) / 255, waterAt: (x, z) => sample(mask, 4, 1, x, z) / 255,
    villageAt: (x, z) => sample(mask, 4, 2, x, z) / 255, wetAt: (x, z) => sample(mask, 4, 3, x, z) / 255,
  };
}
