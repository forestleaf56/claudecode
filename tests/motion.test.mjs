// Character motion without a browser: feet, clip changes and loops must never jump from one frame to the next.
import test from 'node:test'; import assert from 'node:assert/strict';
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : /ImageData$/.test(k) ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)), width: w, height: h }) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => ctx, style: {} }), createElementNS: () => ({ style: {} }) };
const { createCharacter } = await import('../src/characters/character.js'), { B } = await import('../src/characters/rig.js'), { CLIPS } = await import('../src/characters/anims.js');
const DT = 1 / 60, look = (body, seed = 4) => ({ body, seed, outfit: { style: 'hoodie' }, accessories: [] }), run = (c, n, fn) => { for (let i = 0; i < n; i++) { c.update(DT); fn?.(i); } };
const meter = (c, bones) => { let prev = null; return () => { const now = bones.map((b) => c.rig.pos[b].clone()), d = prev ? Math.max(...now.map((p, i) => p.distanceTo(prev[i]))) : 0; prev = now; return d; }; };
const peak = (c, n, m) => { let p = 0; run(c, n, () => (p = Math.max(p, m()))); return p; }, TOES = [B.toeL, B.toeR], HANDS = [B.handL, B.handR, B.head, B.hips];

for (const body of ['adult', 'teen', 'stout', 'elder', 'child']) test(`${body}: a new walking speed never makes a foot jump`, () => {
  for (const at of [0, 7, 13, 21, 34]) for (const [a, b] of [[1, 1.4], [1.4, 0.6], [0.5, 2], [2, 0.5], [1, 1.06]]) {
    const c = createCharacter(look(body)), m = meter(c, TOES); c.setAnim('walk', { speed: a }); run(c, 40); m(); const pa = peak(c, 90, m); run(c, at, m);
    c.setAnim('walk', { speed: b }); const pc = peak(c, 40, m), pb = peak(c, 90, m); assert.ok(pc <= Math.max(pa, pb) * 1.06, `${a}->${b} at ${at}: ${pc.toFixed(4)} against ${pa.toFixed(4)} / ${pb.toFixed(4)}`); c.dispose();
  }
});
test('a foot on the ground stays where it was put, also while the speed changes', () => {
  for (const body of ['adult', 'stout', 'child']) {
    const c = createCharacter(look(body)); c.setAnim('walk', { speed: 1 }); let v = 1.6, worst = 0; const from = [null, null];
    for (let i = 0; i < 400; i++) {
      if (i % 50 === 25) { v = [1, 1.9, 1.3, 2.4][(i / 50) % 4 | 0]; c.setAnim('walk', { speed: v / 1.6 }); } c.root.position.z += v * DT; c.update(DT);
      if (i > 60) TOES.forEach((b, s) => { const p = c.rig.pos[b], z = p.z + c.root.position.z; if (p.y < c.rig.bind[b].y + 0.008) { from[s] ??= z; worst = Math.max(worst, Math.abs(z - from[s])); } else from[s] = null; });
    }
    assert.ok(worst < 0.06, `${body} slid ${worst.toFixed(3)} m`); c.dispose();
  }
});
// changing gait inside a step may swing a little faster than a settled run; a jump would be several times that
test('walk to run and back keeps the feet moving, not jumping', () => {
  const c = createCharacter(look('adult')), m = meter(c, TOES); c.setAnim('run', { speed: 1 }); run(c, 60, m); const pr = peak(c, 90, m);
  for (let i = 0; i < 8; i++) { c.setAnim(i % 2 ? 'run' : 'walk', { speed: 1 }); const p = peak(c, 23 + i * 5, m); assert.ok(p <= pr * 1.2, `${p} against ${pr}`); } c.dispose();
});
test('no clip pops when it starts, loops or hands over to another', () => {
  // a pop is one frame that moves much further than both of its neighbours: a quick arm swing is fast for several frames and is fine
  const names = Object.keys(CLIPS), bad = [];
  for (const body of ['adult', 'elder', 'stout']) {
    const c = createCharacter(look(body)), m = meter(c, [...HANDS, ...TOES]); let a = 0, b = 0, what = ''; const frame = (w) => { c.update(DT); const d = m(); if (b - Math.max(a, d) > 0.035) bad.push(`${body} ${what} ${b.toFixed(3)} next to ${a.toFixed(3)} / ${d.toFixed(3)}`); a = b; b = d; what = w; };
    for (const n of names) { c.setAnim(n, { loop: true }); for (let i = 0; i < 480; i++) frame(n); }
    let last = names.at(-1); for (let i = 0; i < 120; i++) { const n = names[(i * 11 + 3) % names.length]; c.setAnim(n, { loop: true }); for (let k = 0; k < 18 + (i % 9); k++) frame(`${last} -> ${n}`); last = n; } c.dispose();
  }
  assert.deepEqual(bad, []);
});
test('gestures arrive instead of snapping, also with long arms', () => {
  for (const [body, seed] of [['adult', 4], ['stout', 8], ['adult', 8], ['child', 1]]) for (const n of ['wave', 'cheer', 'point']) { // seed 8 = the tallest builds
    const c = createCharacter(look(body, seed)), m = meter(c, [B.handL, B.handR]), arm = c.rig.d.arm; c.setAnim('idle'); run(c, 40, m); c.setAnim(n, { loop: true }); const p = peak(c, 90, m); assert.ok(p < arm * 0.2, `${body} ${n}: ${p.toFixed(3)} m in one frame, arm ${arm.toFixed(2)}`); c.dispose();
  }
});
test('cloth settles into its seated shape without a jump', () => {
  const c = createCharacter({ ...look('stout', 3), outfit: { style: 'robe' } }), mesh = c.root.children.find((o) => o.isSkinnedMesh); c.setAnim('idle'); run(c, 20); const at = () => Float32Array.from(mesh.geometry.attributes.position.array), full = mesh.geometry.userData.sit.attributes.position.array, start = at(); let prev = start, worst = 0, total = 0;
  for (let i = 0; i < start.length; i++) total = Math.max(total, Math.abs(full[i] - start[i])); c.setAnim('sit'); for (let k = 0; k < 40; k++) { c.update(DT); const now = at(); for (let i = 0; i < now.length; i++) worst = Math.max(worst, Math.abs(now[i] - prev[i])); prev = now; }
  assert.deepEqual(prev, Float32Array.from(full)); assert.ok(worst < total * 0.1, `${worst} of ${total}`); c.dispose();
});
test('the same calls give the same pose', () => {
  const pose = () => { const c = createCharacter(look('adult')); c.setAnim('walk', { speed: 1 }); run(c, 77); const p = c.rig.pos[B.toeL].toArray(); c.dispose(); return p; }; assert.deepEqual(pose(), pose());
});
test('straps and headbands lie on the clothes and the hair: every top and every hairstyle on every build', async () => {
  const { sculpt } = await import('../src/characters/character.js'), { Cloth } = await import('../src/characters/cloth.js'), { normalizeLook, LOOK_OPTIONS: O } = await import('../src/characters/looks.js');
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], bad = []; let bands = 0;
  // a band has five points per row, the middle one on top. From points on its face, look outwards: cloth above within 6 cm means that the band is sunk
  const sunk = (geo, b) => {
    const V = (i) => geo.pos.slice(i * 3, i * 3 + 3), q = (r, k) => V(b.from + r * 5 + k), R = (b.to - b.from) / 5, T = b.S.map(([a, c, d]) => [V(a), sub(V(c), V(a)), sub(V(d), V(a))]), N = []; let sg = 0, deep = 0, n = 0, under = 0;
    for (let i = 1; i < R - 2; i++) { const f = X(sub(q(i, 2), q(i, 1)), sub(q(i + 1, 1), q(i, 1))), l = Math.hypot(...f); N[i] = f.map((v) => v / l); sg += D(N[i], sub(q(i, 2), q(i, 0))); }
    for (let i = 1; i < R - 2; i++) for (const j of [1, 2]) {
      const P = [q(i, j), q(i, j + 1), q(i + 1, j), q(i + 1, j + 1)].reduce((s, p) => s.map((v, k) => v + p[k] / 4), [0, 0, 0]), dir = N[i].map((v) => v * Math.sign(sg)); let up = 0;
      for (const [o, u, v] of T) { const h = X(dir, v), det = D(u, h); if (Math.abs(det) < 1e-12) continue; const s = sub(P, o), x = D(s, h) / det; if (x < 0 || x > 1) continue; const k = X(s, u), y = D(dir, k) / det, t = D(v, k) / det; if (y >= 0 && x + y <= 1 && t > 0 && t < 0.06 && D(X(u, v), dir) > 0) up = Math.max(up, t); }
      n++; if (up > 0.001) under++; deep = Math.max(deep, up);
    }
    return [under / n, deep];
  };
  for (const body of ['adult', 'teen', 'stout', 'elder', 'child']) for (let i = 0; i < Math.max(O.outfit.style.length, O.hair.style.length); i++) {
    const at = (l) => l[i % l.length], l = normalizeLook({ body, seed: 1 + (i % 4), outfit: { style: at(O.outfit.style) }, hair: { style: at(O.hair.style) }, accessories: [] }), { b } = sculpt({ ...l, accessories: ['backpack', 'satchel', 'headband'] }, false, new Cloth(8, 1));
    for (const s of b.bands) { bands++; const [share, deep] = sunk(b, s); if (share > 0.05 || deep > 0.012) bad.push(`${body} ${l.seed} ${l.outfit.style} ${l.hair.style} ${s.kind}: ${(share * 100).toFixed(0)}% under, ${(deep * 1000).toFixed(0)} mm`); }
  }
  assert.ok(bands > 300, `${bands} bands`); assert.deepEqual(bad, []);
});
