// Start-up guard. Some phone browsers freeze on heavy graphics work, so every start leaves a note before touching the GPU.
// A start that never finished is noticed by the next one, which steps down: 0 = as chosen, 1 = low, 2 = low without screen effects.
const KEY = 'thistle-crumb-gfx', MAX = 2;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* blocked: no memory between visits */ } };
let rec = null, live = false;
export const guard = {
  /** Level for this start. Chrome on Android starts at 1 until told otherwise. */
  begin(ua = navigator.userAgent) {
    const old = read(), chromium = /Android/.test(ua) && /Chrome\//.test(ua); let level = old?.level ?? (chromium ? 1 : 0), fails = old?.fails || 0;
    if (old && !old.ok) { fails++; level = Math.min(MAX, level + 1); }
    rec = { level, fails, ok: true, at: '', last: old && !old.ok ? old.at : '' }; return { level, last: rec.last, fails, trusted: old ? !!old.ok : !chromium }; // trusted: a saved quality choice may be used
  },
  get level() { return rec?.level || 0; },
  /** Note what is about to happen; survives a frozen page. */
  step(at) { live = true; rec.ok = false; rec.at = at; write(rec); },
  done() { live = false; rec.ok = true; rec.fails = 0; rec.at = ''; write(rec); },
  /** Leaving a page that still responds is not a freeze. */
  leave() { if (live) { rec.ok = true; write(rec); } },
  /** The graphics gave up while the page still runs: step down and start again. Returns false when there is nothing left to try. */
  retry(at) { rec.ok = false; rec.at = at; write(rec); live = false; if (rec.fails >= 3) return false; location.reload(); return true; },
};
