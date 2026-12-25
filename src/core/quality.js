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
export function setTier(name) { if (name === 'auto') name = detectTier(); Object.assign(quality, { name }, TIERS[name]); return quality; }
