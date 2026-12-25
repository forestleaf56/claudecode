// Tiny synchronous event bus. Event names are listed in ARCHITECTURE.md.
const map = new Map();
export const bus = {
  on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); return () => map.get(type).delete(fn); },
  once(type, fn) { const off = bus.on(type, (p) => { off(); fn(p); }); return off; },
  emit(type, payload = {}) {
    const run = (set) => set && [...set].forEach((fn) => { try { fn(payload, type); } catch (e) { console.error(`[bus:${type}]`, e); } });
    run(map.get(type)); run(map.get('*'));
  },
};
