// The phone test in Settings: measures real frame times on the player's own device while parts of the picture are switched off in turn.
// Nothing is sent anywhere: the result is shown on screen, to read or copy.
const NAMED = { sky: 'sky', rain: 'sky', terrain: 'ground', stones: 'ground', water: 'water', vegetation: 'plants', npcs: 'people', wildlife: 'people', creatures: 'people', isaura: 'hero' };
export async function runBench(ctx, onStep = () => {}) {
  const { post, renderer: R, scene } = ctx, render = ctx.render, shadows = R.shadowMap.render, hud = document.querySelector('#ui .hud') ?? document.querySelector('#ui > div'), wait = ms => new Promise(r => setTimeout(r, ms)), rows = [];
  let hide = null, noDraw = false, draw = 0; const kind = o => o.isLight ? 'light' : NAMED[o.name] ?? 'buildings', wasDynamic = post.dynamic; post.dynamic = false;
  ctx.render = dt => {
    const t = performance.now(); if (noDraw) return;
    const off = hide ? scene.children.filter(o => o.visible && kind(o) === hide) : []; for (const o of off) o.visible = false;
    try { render(dt); } finally { for (const o of off) o.visible = true; } draw += performance.now() - t;
  };
  const measure = async (label, set, undo) => {
    set?.(); onStep(label, rows.length); await wait(500); const d0 = draw, times = [];
    await new Promise(done => { let last = 0; const t0 = performance.now(); const f = now => { if (last) times.push(now - last); last = now; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    undo?.(); times.sort((a, b) => a - b); const cut = times.slice(0, Math.max(1, Math.ceil(times.length * .9))), ms = cut.reduce((a, b) => a + b, 0) / cut.length;
    rows.push({ label, ms, draw: (draw - d0) / Math.max(1, times.length) });
  };
  const scale = s => post.setScale(s), without = k => [() => { hide = k; }, () => { hide = null; }];
  try {
    await measure('Full sharpness', () => scale(1)); await measure('Lowest sharpness', () => scale(.5625)); await measure('Tiny picture', () => scale(.2), () => scale(.5625));
    await measure('No shadows', () => { R.shadowMap.render = () => {}; }, () => { R.shadowMap.render = shadows; });
    for (const k of ['plants', 'buildings', 'people', 'ground', 'water', 'sky']) await measure('No ' + k, ...without(k));
    if (hud) await measure('No display', () => { hud.style.visibility = 'hidden'; }, () => { hud.style.visibility = ''; });
    await measure('No drawing', () => { noDraw = true; }, () => { noDraw = false; });
  } finally { ctx.render = render; R.shadowMap.render = shadows; if (hud) hud.style.visibility = ''; scale(post.dyn.scale); post.dynamic = wasDynamic; }
  const gl = R.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), c = R.domElement;
  return { rows, text: [`Thornwake phone test, ${ctx.tier}, ${c.width} by ${c.height}, ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown chip'}`, ...rows.map(r => `${r.label}: ${r.ms.toFixed(1)} ms, script ${r.draw.toFixed(1)}`)].join('\n') };
}
