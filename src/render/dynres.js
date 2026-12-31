// Dynamic resolution: picks the share of the canvas that the scene is drawn at. Pure logic, no drawing, so tools/dynres-test.mjs can run it.
// It lowers the scale only while that makes frames faster. If a cut did not help (the processor is the limit), it goes back to where it was
// and leaves the picture alone for a while, longer each time, so the image never sinks for nothing.
// step: the mildest cut (.88 goes down in larger strides); proof: how much of its share in pixels a cut must win back to be kept.
export function createDynamicScale({ target, min, max = 1, start = max, step = .95, proof = .25 }) {
  const snap = s => Math.round(Math.min(max, Math.max(min, s)) * 32) / 32;
  const d = { scale: snap(start), ms: 0 }; let last = 0, sum = 0, n = 0, wait = 0, hold = 0, holdFor = 30000, good = 0, raiseAfter = 5000, probe = null, raised = false;
  const set = (s, now) => { s = snap(s); if (s === d.scale) return false; d.scale = s; wait = now + 1200; good = 0; return true; };
  d.skip = () => { sum = n = 0; };
  // Call once a frame with the time in ms; true means the scale changed.
  d.frame = now => {
    const dt = now - last; last = now; if (dt <= 0 || dt > 250) { sum = n = 0; return false; }
    if (now < wait) { sum = n = 0; return false; }
    sum += dt; if (++n < 40) return false; const ms = d.ms = sum / n; sum = n = 0;
    if (probe) { // judge the last cut: it must win back at least `proof` of the pixels it gave up
      const { from, ms: before } = probe, gain = 1 - ms / before, cut = 1 - (d.scale / from) ** 2; probe = null;
      if (gain < cut * proof) { hold = now + holdFor; holdFor = Math.min(600000, holdFor * 2); return set(from, now); }
    }
    if (ms > target * 1.12) {
      good = 0; if (now < hold) return false; if (raised) { raised = false; raiseAfter = Math.min(120000, raiseAfter * 2); }
      const from = d.scale; if (!set(from * Math.max(.8, Math.min(step, Math.sqrt(target / ms))), now)) return false; probe = { from, ms }; return true;
    }
    if (ms < target * 1.04 && d.scale < max) { good ||= now; if (now - good > raiseAfter && set(d.scale + 1 / 16, now)) { raised = true; return true; } } else { good = 0; if (now > wait + 20000) raised = false; }
    return false;
  };
  return d;
}
