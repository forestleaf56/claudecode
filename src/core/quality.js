// Quality tiers. 'auto' picks by device then Engine adapts at runtime.
// 'smooth' is for simple phones and old computers. It counts as 'low' wherever only quality.name is asked, and sets quality.smooth for its own short cuts.
export const TIERS = {
  smooth: { dpr: 1.0,  shadow: 1024, msaa: 0, dof: false, bloom: false, shafts: false, outlines: true, foliage: 0.2, texSize: 512 },
  low:    { dpr: 1.0,  shadow: 1024, msaa: 0, dof: false, bloom: true,  shafts: false, outlines: true, foliage: 0.45, texSize: 512 },
  medium: { dpr: 1.5,  shadow: 2048, msaa: 2, dof: true,  bloom: true,  shafts: true,  outlines: true, foliage: 0.75, texSize: 1024 },
  high:   { dpr: 2.0,  shadow: 4096, msaa: 4, dof: true,  bloom: true,  shafts: true,  outlines: true, foliage: 1.0,  texSize: 1024 },
};
export const quality = { name: 'high', tier: 'high', smooth: false, ...TIERS.high };
const ORDER = ['smooth', 'low', 'medium', 'high'], KEY = 'thistle-crumb-tier';
export function detectTier() {
  const found = guess({ mobile: matchMedia?.('(pointer: coarse)').matches, mem: navigator.deviceMemory || 8, cores: navigator.hardwareConcurrency || 8, gpu: gpuName() }), was = learned();
  return was && ORDER.indexOf(was) < ORDER.indexOf(found) ? was : found;
}
/** Core count says little: a phone with eight cores can have a very small graphics chip, so its name decides first. */
export function guess({ mobile, mem, cores, gpu = '' }) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'smooth';
  if (mobile) return /Mali-(4|T|G3|G5)\d|Mali-G6[18]\b.*MC[1-4]\b|Adreno[^\d]*([345]\d\d|6[01]\d)\b|PowerVR|IMG |Xclipse 5[0-3]\d/i.test(gpu) || mem <= 3 || cores <= 4 ? 'smooth' : mem <= 4 ? 'low' : 'medium';
  if (mem <= 2 || cores <= 2) return 'smooth';
  return /Intel.*(HD|UHD|GMA)|Radeon.*(R[2-5]|Vega [2-6])\b|GeForce (GT |[2-7]\d\dM?\b|MX1)/i.test(gpu) || mem <= 4 || cores <= 4 ? 'low' : 'high';
}
let gpu = null;
function gpuName() {
  if (gpu !== null) return gpu; gpu = '';
  try { const gl = document.createElement('canvas').getContext('webgl2'), x = gl?.getExtension('WEBGL_debug_renderer_info'); gpu = String((gl && gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) || ''); gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* no name, the other signs decide */ }
  return gpu;
}
/** What 'auto' found out by playing: a tier this device could not keep up with is not tried again until Auto is picked anew. */
const learned = () => { try { const t = localStorage.getItem(KEY); return ORDER.includes(t) ? t : null; } catch { return null; } };
export function learn(tier) { try { if (tier) localStorage.setItem(KEY, tier); else localStorage.removeItem(KEY); } catch { /* blocked: asks again next time */ } }
/** The tier to try when this one stutters even at its smallest picture; null when there is none. */
export const gentler = (tier = quality.tier) => ({ high: 'low', medium: 'smooth', low: 'smooth' })[tier] || null;
let cap = 0;
/** Start-up guard level: 1 keeps 'auto' on low, 2 also turns every screen effect off whatever was chosen. */
export function capTier(level) { cap = level; }
export function setTier(name) { if (cap > 1) name = 'low'; else if (name === 'auto') name = cap ? 'low' : detectTier(); if (!TIERS[name]) name = 'low'; Object.assign(quality, { name: name === 'smooth' ? 'low' : name, tier: name, smooth: name === 'smooth', plain: cap > 1 }, TIERS[name]); if (quality.plain) Object.assign(quality, { bloom: false, shadow: 512, foliage: 0.3 }); return quality; }
