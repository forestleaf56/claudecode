// The phone test in Settings: measures real frame times on the player's own device while parts of the picture are switched off in turn.
// Every such row is followed by a normal one, so that a phone growing warm slows both alike. Nothing is sent anywhere: the result is shown on screen.
const NAMED = { sky: 'sky', rain: 'sky', terrain: 'ground', stones: 'ground', water: 'water', vegetation: 'plants', npcs: 'people', crowd: 'people', wildlife: 'people', creatures: 'people', isaura: 'hero' };
const SETTLE = 250, SPAN = 1050, LOW = .5625; // 27 turns of 1.3 seconds
export async function runBench(ctx, onStep = () => {}) {
  const { post, renderer: R, scene } = ctx, render = ctx.render, shadows = R.shadowMap.render, draws = R.render, hud = document.querySelector('#ui .hud') ?? document.querySelector('#ui > div'), wait = ms => new Promise(r => setTimeout(r, ms)), c = R.domElement;
  let hide = null, noDraw = false, noPost = false, draw = 0, game = 0, began = 0, frames = 0, turn = 0; const kind = o => o.isLight ? 'light' : NAMED[o.name] ?? 'buildings', wasDynamic = post.dynamic; post.dynamic = false;
  // The game's own work runs from the first system's update to the start of drawing.
  const first = Object.values(ctx.systems).find(s => s?.update), own = Object.hasOwn(first, 'update'), update = first.update; first.update = function (...a) { began = performance.now(); return update.apply(this, a); };
  ctx.render = dt => {
    const t = performance.now(); if (began) { game += t - began; began = 0; } frames++; if (noDraw) return;
    const off = hide ? scene.children.filter(o => o.visible && kind(o) === hide) : []; for (const o of off) o.visible = false;
    try { render(dt); } finally { for (const o of off) o.visible = true; } if (noPost) { R.setRenderTarget(null); R.clear(); } /* an untouched screen would not be waited for */ draw += performance.now() - t;
  };
  R.render = function (s, cam) { if (!noPost || s === scene) draws.call(R, s, cam); };
  const measure = async label => {
    onStep(label, turn++, 1 + 2 * tests.length); await wait(SETTLE); const times = []; draw = game = frames = 0;
    await new Promise(done => { let last = 0; const t0 = performance.now(); const f = now => { if (last) times.push(now - last); last = now; if (performance.now() - t0 < SPAN) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    times.sort((a, b) => a - b); const cut = times.slice(0, Math.max(1, Math.ceil(times.length * .9))), n = Math.max(1, frames); return { label, ms: cut.reduce((a, b) => a + b, 0) / cut.length, draw: draw / n, game: game / n, calls: noDraw ? 0 : R.info.render.calls };
  };
  const scale = s => post.setScale(s), part = k => [`No ${k}`, () => { hide = k; }, () => { hide = null; }];
  const tests = [['Full sharpness', () => scale(1), () => scale(LOW)], ['Tiny picture', () => scale(.2), () => scale(LOW)], ['No final pass', () => { noPost = true; }, () => { noPost = false; }], ['No shadows', () => { R.shadowMap.render = () => {}; }, () => { R.shadowMap.render = shadows; }],
    ...['plants', 'buildings', 'people', 'ground', 'water', 'sky'].map(part), ['No drawing', () => { noDraw = true; }, () => { noDraw = false; }]];
  if (hud) tests.splice(-1, 0, ['No display', () => { hud.style.visibility = 'hidden'; }, () => { hud.style.visibility = ''; }]);
  const rows = [], plain = [];
  try {
    scale(LOW); plain.push(await measure('Normal'));
    for (const [label, set, undo] of tests) { set(); let r; try { r = await measure(label); } finally { undo(); } plain.push(await measure('Normal')); r.normal = (plain.at(-1).ms + plain.at(-2).ms) / 2; rows.push(r); }
  } finally { ctx.render = render; R.render = draws; R.shadowMap.render = shadows; if (own) first.update = update; else delete first.update; if (hud) hud.style.visibility = ''; scale(post.dyn.scale); post.dynamic = wasDynamic; }
  const gl = R.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), mid = k => plain.map(r => r[k]).sort((a, b) => a - b)[plain.length >> 1], f = x => x.toFixed(1);
  return { rows, plain, text: [`Thornwake phone test, ${ctx.tier}, ${c.width} by ${c.height}, ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown chip'}`,
    `Normal (${Math.round(c.width * LOW)} by ${Math.round(c.height * LOW)}): ${f(mid('ms'))} ms, first ${f(plain[0].ms)}, last ${f(plain.at(-1).ms)}`, `Script: game ${f(mid('game'))}, drawing ${f(mid('draw'))}, ${mid('calls')} calls`, 'Below: ms (normal beside it), drawing script, calls',
    ...rows.map(r => `${r.label}: ${f(r.ms)} (${f(r.normal)}), ${f(r.draw)}, ${r.calls}`)].join('\n') };
}
