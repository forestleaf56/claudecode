// Device facts and page behaviour shared by every module: ctx.platform.
export const AUTOSAVE_SECONDS = 30;
const PREF = 'thornwake.fullscreen';
export function createPlatform({ still = false } = {}) {
  const touch = !still && matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
  const root = document.documentElement, enter = root.requestFullscreen ?? root.webkitRequestFullscreen;
  const active = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
  const read = () => { try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; } };
  let wanted = read();
  const p = {
    touch,
    defaultQuality: touch ? 'low' : 'high',
    maxPixelRatio: touch ? 1.25 : 1.5,
    // False on iPhone Safari, which has no page fullscreen; Add to Home Screen uses the manifest instead.
    canFullscreen: !!enter,
    get fullscreen() { return active(); },
    get wantsFullscreen() { return wanted; },
    async setFullscreen(on) {
      wanted = on; try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch { /* private mode */ }
      if (!on) { if (active()) await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); return; }
      if (!enter || active()) return;
      try { await enter.call(root, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* refused by the browser: play windowed */ }
    },
    startAutosave(events) {
      setInterval(() => { if (!document.hidden) events.emit('autosave', { reason: 'timer' }); }, AUTOSAVE_SECONDS * 1000);
      // Phones kill background tabs without warning, so save the moment the page is hidden.
      document.addEventListener('visibilitychange', () => { if (document.hidden) events.emit('autosave', { reason: 'hidden' }); });
      addEventListener('pagehide', () => events.emit('autosave', { reason: 'hidden' }));
    },
  };
  // Browsers only allow fullscreen from a user gesture, so default-on means the first click, tap or key.
  if (!still) {
    const first = e => {
      if (e.key === 'Escape') return;
      removeEventListener('pointerup', first, true); removeEventListener('keydown', first, true);
      if (wanted) p.setFullscreen(true);
    };
    addEventListener('pointerup', first, true); addEventListener('keydown', first, true);
  }
  return p;
}
