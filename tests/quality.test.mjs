// Which graphics a device starts with, and what comes next when it cannot keep up.
import test from 'node:test'; import assert from 'node:assert/strict';
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const { guess, gentler, learn, setTier, detectTier, quality, TIERS } = await import('../src/core/quality.js');
const phone = (gpu, mem = 8, cores = 8) => guess({ mobile: true, mem, cores, gpu }), pc = (gpu, mem = 8, cores = 8) => guess({ mobile: false, mem, cores, gpu });
test('simple phones start on smooth, whatever their core count says', () => {
  for (const g of ['ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)', 'Mali-G57', 'Mali-G52 MC2', 'Mali-G68 MC4', 'Mali-T830', 'Adreno (TM) 610', 'ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)', 'PowerVR Rogue GE8320']) assert.equal(phone(g), 'smooth', g);
  assert.equal(phone('', 3), 'smooth'); assert.equal(phone('', 4), 'low');
});
test('strong phones keep the richer picture', () => { for (const g of ['Mali-G78 MP14', 'Mali-G715', 'Mali-G610 MC6', 'Adreno (TM) 740', 'Adreno (TM) 660', 'Apple GPU', 'Xclipse 940']) assert.equal(phone(g), 'medium', g); });
test('computers: old or built-in graphics start low, no graphics chip at all starts smooth', () => {
  assert.equal(pc('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)'), 'low'); assert.equal(pc('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)'), 'high'); assert.equal(pc('Google SwiftShader'), 'smooth'); assert.equal(pc('', 2, 2), 'smooth'); assert.equal(pc('ANGLE (NVIDIA, NVIDIA GeForce GT 710)'), 'low'); assert.equal(pc('Apple M2'), 'high');
});
test('stepping down ends at smooth and is remembered until Auto is picked again', () => {
  for (let t = 'high', n = 0; t; t = gentler(t)) { assert.ok(TIERS[t]); assert.ok(++n < 5); } assert.equal(gentler('smooth'), null);
  Object.defineProperty(globalThis, 'matchMedia', { value: undefined, configurable: true }); globalThis.document = undefined; learn('smooth'); assert.equal(detectTier(), 'smooth'); learn(null); assert.notEqual(detectTier(), undefined);
});
test('smooth counts as low for everything that only knows the name', () => { setTier('smooth'); assert.equal(quality.name, 'low'); assert.equal(quality.smooth, true); setTier('low'); assert.equal(quality.smooth, false); assert.equal(quality.tier, 'low'); setTier('nonsense'); assert.equal(quality.tier, 'low'); });
