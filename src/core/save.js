// Save slots in localStorage with a rolling backup. Autosave cadence (30 s) is driven by main.js.
const KEY = 'thistle-crumb-save', BAK = KEY + '-bak';
const mem = {}; // fallback when storage is blocked (private mode, sandboxed iframes)
const get = (k) => { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } };
export const save = {
  write(data) { const s = JSON.stringify({ at: Date.now(), data }); const old = get(KEY); if (old) set(BAK, old); return set(KEY, s); },
  read() { for (const k of [KEY, BAK]) { try { const o = JSON.parse(get(k)); if (o?.data) return o; } catch { /* corrupt: try backup */ } } return null; },
  clear() { [KEY, BAK].forEach((k) => { delete mem[k]; try { localStorage.removeItem(k); } catch { /* blocked */ } }); },
  export() { return btoa(unescape(encodeURIComponent(JSON.stringify(save.read())))); },
  import(s) { try { const o = JSON.parse(decodeURIComponent(escape(atob(s.trim())))); if (!o?.data) return false; return set(KEY, JSON.stringify(o)) || true; } catch { return false; } },
};
