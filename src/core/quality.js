// Quality tiers. 'auto' picks by device then Engine adapts at runtime.
export const TIERS = {
  low:    { dpr: 1.0,  shadow: 1024, msaa: 0, dof: false, bloom: true,  shafts: false, outlines: true, foliage: 0.45, texSize: 512 },
  medium: { dpr: 1.5,  shadow: 2048, msaa: 2, dof: true,  bloom: true,  shafts: true,  outlines: true, foliage: 0.75, texSize: 1024 },
  high:   { dpr: 2.0,  shadow: 4096, msaa: 4, dof: true,  bloom: true,  shafts: true,  outlines: true, foliage: 1.0,  texSize: 1024 },
};
export const quality = { name: 'high', ...TIERS.high };
export function detectTier() {
  const mobile = matchMedia?.('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if (mobile) return mem <= 3 || cores <= 4 ? 'low' : 'medium';
  return mem <= 4 || cores <= 2 ? 'medium' : 'high';
}
let cap = 0;
/** Start-up guard level: 1 keeps 'auto' on low, 2 also turns every screen effect off whatever was chosen. */
export function capTier(level) { cap = level; }
export function setTier(name) { if (cap > 1) name = 'low'; else if (name === 'auto') name = cap ? 'low' : detectTier(); Object.assign(quality, { name, plain: cap > 1 }, TIERS[name]); if (quality.plain) Object.assign(quality, { bloom: false, shadow: 512, foliage: 0.3 }); return quality; }
