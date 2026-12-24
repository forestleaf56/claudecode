export function createEvents() {
  const map = new Map();
  return {
    on(k, f) { (map.get(k) ?? map.set(k, new Set()).get(k)).add(f); return () => map.get(k).delete(f); },
    emit(k, v) { map.get(k)?.forEach(f => f(v)); },
  };
}
