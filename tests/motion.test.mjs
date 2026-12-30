// Character motion without a browser: feet, clip changes and loops must never jump from one frame to the next.
import test from 'node:test'; import assert from 'node:assert/strict';
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : /ImageData$/.test(k) ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)), width: w, height: h }) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => ctx, style: {} }), createElementNS: () => ({ style: {} }) };
const { createCharacter } = await import('../src/characters/character.js'), { B } = await import('../src/characters/rig.js'), { CLIPS } = await import('../src/characters/anims.js'), { buildIndex } = await import('../src/characters/looks.js');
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
// ---- what is laid over something else must stay visible: on the full figure and on the lighter one that is drawn from a distance
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const tri = (V, a, c, d) => { const o = V(a), u = sub(V(c), o), v = sub(V(d), o), n = X(u, v); return { o, u, v, n, m: [0, 1, 2].map((k) => o[k] + (u[k] + v[k]) / 3), r: Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...sub(u, v))) }; };
/** how far above P, along dir, the highest front face lies (0 = none within `reach`) */
const above = (T, P, dir, reach) => { let up = 0; for (const { o, u, v, n, m, r } of T) { if (Math.abs(m[0] - P[0]) > r + reach || Math.abs(m[1] - P[1]) > r + reach || Math.abs(m[2] - P[2]) > r + reach || D(n, dir) <= 0) continue; const h = X(dir, v), det = D(u, h); if (Math.abs(det) < 1e-12) continue; const s = sub(P, o), x = D(s, h) / det; if (x < 0 || x > 1) continue; const k = X(s, u), y = D(dir, k) / det, t = D(v, k) / det; if (y >= 0 && x + y <= 1 && t > 0 && t < reach) up = Math.max(up, t); } return up; };
/** distance from P along dir to the first face of either side; a point that is already inside counts as 0 */
const below = (T, P, dir) => { let lo = Infinity; for (const { o, u, v, m, r } of T) { const e = sub(m, P), l = D(e, dir); if (D(e, e) - l * l > r * r) continue; const h = X(dir, v), det = D(u, h); if (Math.abs(det) < 1e-12) continue; const w = sub(P, o), x = D(w, h) / det; if (x < 0 || x > 1) continue; const k = X(w, u), y = D(dir, k) / det, t = D(v, k) / det; if (y >= 0 && x + y <= 1 && t > -0.02) lo = Math.min(lo, Math.max(0, t)); } return lo; };
const looks = async () => {
  const { sculpt } = await import('../src/characters/character.js'), { Cloth } = await import('../src/characters/cloth.js'), { normalizeLook, LOOK_OPTIONS: O } = await import('../src/characters/looks.js'), out = [];
  const add = (body, i, extra, acc) => { const at = (l) => l[i % l.length], l = normalizeLook({ body, seed: 1 + (i % 4), outfit: { style: at(O.outfit.style) }, hair: { style: at(O.hair.style) }, face: extra, accessories: [] }), r = sculpt({ ...l, accessories: acc(at) }, false, new Cloth(8, 1)); out.push({ ...r, name: `${body} ${l.seed} ${l.outfit.style} ${l.hair.style}`, acc: acc(at) }); };
  const hats = ['strawHat', 'beret', 'bakerHat', 'beanie', 'postCap', 'sailorCap', 'topHat', 'headscarf', 'flowerCrown', 'hairBow', 'hairFlower'], neck = ['scarf', 'bowtie', 'necktie', 'necklace', 'earrings'];
  for (const body of ['adult', 'teen', 'stout', 'elder', 'child']) { for (let i = 0; i < Math.max(O.outfit.style.length, O.hair.style.length); i++) add(body, i, { glasses: i % 2 ? 'round' : 'square' }, () => ['backpack', 'satchel', 'headband']); for (let i = 0; i < hats.length; i++) add(body, i, { glasses: 'halfmoon', beard: i % 2 ? 'none' : 'short' }, (at) => [hats[i], at(neck), 'basket', 'pencil']); }
  return out;
};
let made; const all = () => (made ||= looks());
test('straps and headbands lie on the clothes and the hair: every top and every hairstyle on every build', async () => {
  // a band has five points per row, the middle one on top. From points on its face, look outwards: cloth above within 6 cm means that the band is sunk
  const bad = []; let bands = 0;
  for (const { b, d, name } of await all()) for (const s of b.bands) {
    const V = (i) => b.pos.slice(i * 3, i * 3 + 3), q = (r, k) => V(s.from + r * 5 + k), R = (s.to - s.from) / 5, T = s.S.map(([a, c, e]) => tri(V, a, c, e)), N = []; let sg = 0, deep = 0, n = 0, under = 0; bands++;
    for (let i = 1; i < R - 2; i++) { N[i] = unit(X(sub(q(i, 2), q(i, 1)), sub(q(i + 1, 1), q(i, 1)))); sg += D(N[i], sub(q(i, 2), q(i, 0))); }
    for (let i = 1; i < R - 2; i++) for (const j of [1, 2]) { const P = [q(i, j), q(i, j + 1), q(i + 1, j), q(i + 1, j + 1)].reduce((w, p) => w.map((v, k) => v + p[k] / 4), [0, 0, 0]), up = above(T, P, N[i].map((v) => v * Math.sign(sg)), 0.06); n++; if (up > 0.001) under++; deep = Math.max(deep, up); }
    if (under / n > 0.05 || deep > 0.012) bad.push(`${name} ${s.kind}: ${((under / n) * 100).toFixed(0)}% under, ${(deep * 1000).toFixed(0)} mm`);
    if (s.kind !== 'headband') continue;
    // a hoop, not horns: smooth between its ends (the last row on each side is tucked under the hair on purpose) and close to the head or hair below it
    let bend = 0, gap = 0; const c = [0, d.chinY + d.hd * 0.55]; for (let i = 1; i < R - 1; i++) { const p = q(i, 2), to = unit([-p[0], c[1] - p[1], 0]); if (i > 1 && i < R - 2) bend = Math.max(bend, (Math.acos(Math.min(1, D(unit(sub(p, q(i - 1, 2))), unit(sub(q(i + 1, 2), p))))) * 180) / Math.PI); gap = Math.max(gap, below(T, p, to)); }
    if (bend > 22 || gap > 0.045) bad.push(`${name} headband: bends ${bend.toFixed(0)} degrees, stands off ${(gap * 1000).toFixed(0)} mm`);
  }
  assert.ok(bands > 300, `${bands} bands`); assert.deepEqual(bad, []);
});
test('the lighter figures keep every belt, apron, pocket, trim, glasses and strap: same shape, same colour, nothing sinks', async () => {
  const { addLevels, addSmall, addCrowd, addLow, exposed } = await import('../src/characters/lod.js'), bad = []; let light = 0, full = 0, low = 0, lows = 0, crowd = 0, guests = 0, full18 = 0, look = 0;
  for (const { b, name, acc } of await all()) {
    const geo = b.build(); addLevels(geo, b.loose); const L = geo.userData.lod, P = b.pos, V = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], easy = new Uint8Array(b.n); for (const [x, y] of b.loose) easy.fill(1, x, y); full += L.all / 3; light += L.mid / 3;
    // every outfit and accessory once on the coarse level of the low quality tier too, in turn on all builds
    const coarse = look % 34 % 5 === Math.floor(look / 34); look++; const guest = coarse && lows % 4 === 0; if (guest) { addSmall(geo, b.loose); crowd += (L.small.mid + L.small.midInk + L.small.far) / 3; guests++; } if (coarse && lows % 4 === 2) { addCrowd(geo, b.loose); full18 += (L.crowd.mid + L.crowd.midInk + L.crowd.far) / 3; } if (coarse) { addLow(geo, b.loose); low += (L.low.mid + L.low.midInk + L.low.far) / 3; lows++; }
    const I = geo.index.array, area = (t) => { const o = V(t[0]); return Math.hypot(...X(sub(V(t[1]), o), sub(V(t[2]), o))) / 2; };
    const list = (from, n) => { const thin = new Map(), solid = new Map(); for (let i = from; i < from + n; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; (easy[t[0]] && easy[t[1]] && easy[t[2]] ? solid : thin).set((t[0] * 32768 + t[1]) * 32768 + t[2], t); } return { thin, solid }; }, A = list(0, L.all);
    /** share of the thin layers that lies open on the full figure but below something on this one */
    const covered = (Z) => { const fresh = [...Z.solid].filter(([k]) => !A.solid.has(k)).map(([, t]) => tri(V, ...t)); let hid = 0, sum = 0, F; for (const t of Z.thin.values()) { const T = tri(V, ...t), ar = Math.hypot(...T.n), n = unit(T.n); if (ar < 1e-9) continue; sum += ar; if (above(fresh, T.m, n, 0.03) > 0.001) { F ||= [...A.solid.values()].map((s) => tri(V, ...s)); if (above(F, T.m, n, 0.03) <= 0.0005) hid += ar; } } return hid / sum; };
    const Z = list(L.midAt, L.mid), lost = [...A.thin].filter(([k, t]) => !Z.thin.has(k) && area(t) > 1e-9).length, c = covered(Z); // same corners = same area and colour
    if (lost) bad.push(`${name} ${acc}: ${lost} thin triangles lost`); if (c > 0.01) bad.push(`${name} ${acc}: ${(c * 100).toFixed(1)}% of the thin layers disappears`);
    if (!coarse) continue;
    const paint = (M) => { const q = new Map(); for (const t of M.values()) { const v = t[0] * 3, k = [0, 1, 2].map((j) => Math.round(b.col[v + j] * 60)).join(); q.set(k, (q.get(k) || 0) + area(t)); } return q; }, all = paint(A.thin); let front = all; if (L.crowd) { const shown = new Set(); const a = geo.attributes, see = exposed({ pos: a.position.array, alt: geo.userData.sit?.attributes.position.array, si: a.skinIndex.array, sw: a.skinWeight.array }, I.subarray(0, L.all)); see.forEach((q, t) => { if (q) shown.add((I[t * 3] * 32768 + I[t * 3 + 1]) * 32768 + I[t * 3 + 2]); }); front = paint(new Map([...A.thin].filter(([k]) => shown.has(k)))); } // what no side ever shows is left out in a full house
    for (const [at, most, hide] of [['small', 0.08, 0.02], ['crowd', 0.12, 0.03], ['low', 0.12, 0.03]]) { if (!L[at]) continue; const was = at === 'crowd' ? front : all; const Q = list(L[at].midAt, L[at].mid), is = paint(Q.thin), h = covered(Q); for (const [k, v] of was) if (v > 0.002 && Math.abs((is.get(k) || 0) / v - 1) > most) bad.push(`${name} ${acc} on ${at}: colour ${k} keeps ${(((is.get(k) || 0) / v) * 100).toFixed(0)}% of its area`); if (h > hide) bad.push(`${name} ${acc} on ${at}: ${(h * 100).toFixed(1)}% of the thin layers disappears`); }
  }
  assert.deepEqual(bad, []); assert.ok(light < full * 0.97); assert.ok(lows === 34 && low / lows < 7400, `${Math.round(low / lows)} triangles on low`); assert.ok(guests === 9 && crowd / guests < 10600, `${Math.round(crowd / guests)} triangles in a crowd`); assert.ok(full18 / 8 < 7500, `${Math.round(full18 / 8)} triangles in a full house`);
});
test('people change to a lighter list with the distance, without flicker, and never the one who matters', async () => {
  const { addSmall, addCrowd, coarser, level } = await import('../src/characters/lod.js'), c = createCharacter({ body: 'adult', seed: 3 }), m = c.root.children.find((o) => o.name === 'character-mesh'), g = m.geometry, L = g.userData.lod; addSmall(g);
  const cam = (d) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.8, d, 1] }, projectionMatrix: { elements: [0, 0, 0, 0, 0, 3.7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }), at = (d) => { const l = level(m, cam(d), g); return l === null ? 'full' : l === L ? 'light' : l === L.small ? 'small' : l === L.crowd ? 'crowd' : '?'; };
  assert.deepEqual([4, 9, 16].map(at), ['full', 'light', 'small']); let d = 16; while (at(d) === 'small') d -= 0.05; const back = d; while (at(d) !== 'small') d += 0.05;
  assert.ok(d / back > 1.08, `changes at ${back.toFixed(2)} and ${d.toFixed(2)} m`); const seen = new Set(); for (let i = 0; i < 40; i++) seen.add(at((d + back) / 2 + (i % 2 ? 0.2 : -0.2))); assert.equal(seen.size, 1);
  addCrowd(g); const others = Array.from({ length: 30 }, () => ({ userData: {} })), bare = { userData: {} }, frame = (n) => { coarser(m, g); for (const o of others.slice(0, n - 1)) coarser(o, bare); return at(16); };
  const run = (n, k = 45) => { let x; for (let i = 0; i < k; i++) x = frame(n); return x; }; assert.deepEqual([13, 16, 20, 16, 13].map((n) => run(n)), ['small', 'small', 'crowd', 'crowd', 'small']); run(13); frame(25); let most = 0, was = others.filter((o) => o.userData.many).length; for (let i = 0; i < 30; i++) { frame(25); const now = others.filter((o) => o.userData.many).length; most = Math.max(most, now - was); was = now; } assert.ok(was >= 23 && most === 1, `${was} changed, at most ${most} per frame`);
  c.root.userData.star = true; assert.equal(at(16), 'light'); c.dispose();
});
/** how deep (m) hands and forearms lie under the clothes of the trunk, measured on the drawn, posed mesh: a point counts when cloth covers it outwards, forwards, sideways and upwards */
function buried(c, limit) {
  const g = c.root.children.find((o) => o.isSkinnedMesh && o.name === 'character-mesh').geometry, A = g.attributes, { rig } = c, X = rig.pos, si = A.skinIndex.array, sw = A.skinWeight.array, src = A.position.array, u = (trunk.get(A.skinIndex) || trunk.set(A.skinIndex, only(g)).get(A.skinIndex)), V = new Float32Array(src.length);
  const M = rig.bones.map((b, i) => { const { x, y, z, w } = rig.q[i]; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; });
  for (const v of u.verts) for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k]; if (!w) continue; const b = si[v * 4 + k], m = M[b], q = rig.bind[b], o = X[b], x = src[v * 3] - q.x, y = src[v * 3 + 1] - q.y, z = src[v * 3 + 2] - q.z; V[v * 3] += w * (m[0] * x + m[1] * y + m[2] * z + o.x); V[v * 3 + 1] += w * (m[3] * x + m[4] * y + m[5] * z + o.y); V[v * 3 + 2] += w * (m[6] * x + m[7] * y + m[8] * z + o.z); }
  const cover = (p, d) => { let far = 0; for (let i = 0; i < u.tris.length; i += 3) { const a = u.tris[i], b = u.tris[i + 1], e = u.tris[i + 2], ax = V[b] - V[a], ay = V[b + 1] - V[a + 1], az = V[b + 2] - V[a + 2], bx = V[e] - V[a], by = V[e + 1] - V[a + 1], bz = V[e + 2] - V[a + 2], hx = d[1] * bz - d[2] * by, hy = d[2] * bx - d[0] * bz, hz = d[0] * by - d[1] * bx, D = ax * hx + ay * hy + az * hz; if (Math.abs(D) < 1e-12) continue; const tx = p[0] - V[a], ty = p[1] - V[a + 1], tz = p[2] - V[a + 2], s = (tx * hx + ty * hy + tz * hz) / D; if (s < 0 || s > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, r = (d[0] * qx + d[1] * qy + d[2] * qz) / D; if (r < 0 || r + s > 1) continue; const t = (bx * qx + by * qy + bz * qz) / D; if (t > far) far = t; } return far; };
  const bad = []; for (const k of [0, 7]) for (const [part, a, b, f] of [['forearm', 7, 8, 0.35], ['forearm', 7, 8, 0.6], ['forearm', 7, 8, 0.85], ['hand', 8, 9, 0.5], ['fingers', 9, 10, 0.5]]) {
    const P = X[a + k], Q = X[b + k], p = [P.x + (Q.x - P.x) * f, P.y + (Q.y - P.y) * f, P.z + (Q.z - P.z) * f], t = Math.max(0, Math.min(1, (p[1] - X[0].y) / (X[3].y - X[0].y))), x = p[0] - X[0].x - (X[3].x - X[0].x) * t, z = p[2] - X[0].z - (X[3].z - X[0].z) * t, l = Math.hypot(x, z) || 1;
    let m = Infinity; for (const d of [[0, 0, 1], [k ? -1 : 1, 0, 0], [0, 1, 0], [x / l, 0, z / l]]) if ((m = Math.min(m, cover(p, d))) <= limit) break; if (m > limit) bad.push(`${part} ${k ? 'right' : 'left'} ${m.toFixed(3)}`);
  } return bad;
}
const trunk = new Map(), only = (g) => { // the clothes of the trunk without sleeves, hair and hats
  const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, n = si.length / 4, ok = new Uint8Array(n), ix = g.index.array, all = g.userData.lod?.all ?? ix.length, tris = []; for (let v = 0; v < n; v++) { let a = 0, h = 0; for (let k = 0; k < 4; k++) { const b = si[v * 4 + k], w = sw[v * 4 + k]; if ((b > 4 && b < 19) || b > 38) a += w; else if (b === 4 || b > 27) h += w; } ok[v] = a < 0.3 && h < 0.3 ? 1 : 0; }
  for (let i = 0; i < all; i += 3) if (ok[ix[i]] && ok[ix[i + 1]] && ok[ix[i + 2]]) tris.push(ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3); return { tris, verts: [...new Set(tris)].map((v) => v / 3) };
};
test('hands and forearms stay outside the clothes in every pose, on every build, in the bulkiest outfits', () => {
  const W = ['dress', 'pinafore', 'cardigan', 'longcoat', 'tunic', 'robe'], bad = [], poses = [...[0, 1, 2, 3, 4, 5, 6, 7].map((v) => ['idle', v]), ...Object.keys(CLIPS).filter((n) => n !== 'idle').map((n) => [n])]; let i = 0;
  for (const [body, n, per] of [['stout', 5, 3], ['adult', 6, 1], ['elder', 5, 1], ['teen', 1, 2], ['child', 1, 2]]) for (let b = 0; b < n; b++) { let seed = 1; while (n > 1 && buildIndex(seed, n) !== b) seed++;
    for (let o = 0; o < per; o++) { const style = W[(i++ * 5 + o) % 6], c = createCharacter({ body, seed, outfit: { style }, accessories: [] });
      for (const [name, variant] of poses) { c.setAnim(name, { loop: true, variant }); for (let k = 0; k < 24; k++) { c.update(1 / 30); if (k === 14 || k === 23) for (const x of buried(c, name === 'pickup' ? 0.06 : 0.03)) bad.push(`${body} ${seed} ${style} ${name}${variant ?? ''}: ${x}`); } } c.dispose(); trunk.clear(); } } // picking something up squats deep for a moment, there a little more is allowed
  assert.deepEqual([...new Set(bad)], []);
});
