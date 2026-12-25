// Paints tiling textures off the main thread. Falls back to synchronous painting when unavailable.
import { renderMaterial } from './materials.js';
postMessage({ ready: true });
onmessage = ({ data: { id, name, opts, texSize } }) => {
  try { const t = performance.now(), b = renderMaterial(name, opts, texSize).transferToImageBitmap(); postMessage({ id, b, ms: performance.now() - t }, [b]); } catch (e) { postMessage({ id, err: String(e) }); }
};
