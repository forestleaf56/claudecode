import * as THREE from 'three';
import { roundedBox, mergeColored, M4, canvasTex, speckle, rng } from './util.js';

/* ------------------------------------------------------------------ */
/* Themes                                                              */
/* ------------------------------------------------------------------ */
export const THEMES = {
  jungle: {
    name: 'Jungle Shores', skyTop: '#1e7ee8', skyMid: '#73c3ff', skyBot: '#dff5ff', fog: '#a9dcf2', fogNear: 40, fogFar: 140,
    sun: '#fff1d0', sunI: 2.6, hemiSky: '#bfe6ff', hemiGround: '#6a8a3a', hemiI: 1.1,
    top: '#5ccc3a', top2: '#86e04a', body: '#a56a3c', body2: '#7c4a2a', pit: 'water', pitColor: '#18b8c8', pitDeep: '#0a5f86',
    bridge: '#b07a45', music: 'jungle', walker: 'crab', spiky: 'hedgehog', flyer: 'parrot',
  },
  desert: {
    name: 'Sunstone Ruins', skyTop: '#2a78d8', skyMid: '#8cc8f0', skyBot: '#ffe3b0', fog: '#f4d6a8', fogNear: 40, fogFar: 150,
    sun: '#ffe2b0', sunI: 2.9, hemiSky: '#ffe6c0', hemiGround: '#a8743a', hemiI: 1.05,
    top: '#f2c66a', top2: '#ffd98a', body: '#cf8f52', body2: '#a86a3a', pit: 'sand', pitColor: '#d9a35a', pitDeep: '#8a5a2a',
    bridge: '#9a6a3a', music: 'desert', walker: 'scorpion', spiky: 'cactus', flyer: 'vulture',
  },
  ice: {
    name: 'Frostpeak Glacier', skyTop: '#3a6fd8', skyMid: '#9cc8ff', skyBot: '#eef6ff', fog: '#d4e6fa', fogNear: 30, fogFar: 120,
    sun: '#f4f8ff', sunI: 2.2, hemiSky: '#e0f0ff', hemiGround: '#7aa0c8', hemiI: 1.3,
    top: '#f4fbff', top2: '#ffffff', body: '#7fc6f2', body2: '#4f9ad6', pit: 'icewater', pitColor: '#2d7fc0', pitDeep: '#123c70',
    bridge: '#8a6a52', music: 'ice', walker: 'penguin', spiky: 'urchin', flyer: 'owl', slippery: true,
  },
  lava: {
    name: 'Magma Foundry', skyTop: '#1c0a24', skyMid: '#6a1f3a', skyBot: '#ff8a3a', fog: '#7a2a2a', fogNear: 25, fogFar: 110,
    sun: '#ffb070', sunI: 2.0, hemiSky: '#ff9a6a', hemiGround: '#3a1a2a', hemiI: 0.9,
    top: '#5d4a58', top2: '#7a6070', body: '#3a2c38', body2: '#2a1e28', pit: 'lava', pitColor: '#ff5a10', pitDeep: '#a01a00',
    bridge: '#6a6a78', music: 'lava', walker: 'robot', spiky: 'magma', flyer: 'drone',
  },
};

/** Night Remix palette for a world (Toxic Night for the foundry). */
export function nightTheme(t, key) {
  const n = {
    ...t, night: true, name: t.name + ' · Night',
    skyTop: '#03061a', skyMid: '#1a2458', skyBot: '#5a4a8a', fog: '#26305a', fogNear: 26, fogFar: 115,
    sun: '#a8c4ff', sunI: 1.7, hemiSky: '#6a84d0', hemiGround: '#2a2440', hemiI: 0.95, firefly: '#d8ff6a', lamp: '#ffc070',
  };
  if (key === 'desert') Object.assign(n, { skyBot: '#8a4a7a', fog: '#3a2a50', firefly: '#ffd08a' });
  if (key === 'ice') Object.assign(n, { skyMid: '#1a3a6a', skyBot: '#3aa89a', fog: '#2a4060', firefly: '#bff8ff', lamp: '#bfe0ff' });
  if (key === 'lava') Object.assign(n, { name: 'Toxic Foundry · Night', skyTop: '#040a08', skyMid: '#12301e', skyBot: '#3a8a2a', fog: '#16301e', pitColor: '#7aff3a', pitDeep: '#0a5010', firefly: '#aaff5a', lamp: '#d0ff9a', hemiSky: '#6ad08a' });
  return n;
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const RIM = `
  #include <dithering_fragment>
  float rimF = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  gl_FragColor.rgb += rimColor * pow(rimF, 2.6) * rimStrength;
`;
export function charMat(color, { rough = 0.55, metal = 0, rim = 0.55, rimColor = '#fff6e0', emissive = null, ei = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; }
  const rc = new THREE.Color(rimColor);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: rc };
    sh.uniforms.rimStrength = { value: rim };
    sh.fragmentShader = 'uniform vec3 rimColor; uniform float rimStrength;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', RIM);
  };
  m.customProgramCacheKey = () => 'rim';
  return m;
}

/* Custom shaders were authored to output display colours directly. When the
   HDR post pipeline is active they're linearised so they look the same. */
export const LINEAR_OUT = { value: 0 };
const outlineMats = new Map();
function outlineMat(color = '#2a1408', thick = 0.03) {
  const key = color + thick;
  if (outlineMats.has(key)) return outlineMats.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, t: { value: thick }, linOut: LINEAR_OUT },
    vertexShader: `uniform float t; void main(){ vec3 p = position + normal * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `uniform vec3 c; uniform float linOut; void main(){ gl_FragColor = vec4(linOut > 0.5 ? pow(c, vec3(2.2)) : c, 1.0); }`,
    side: THREE.BackSide,
  });
  outlineMats.set(key, m);
  return m;
}
export function outline(root, thick = 0.035, color) {
  const list = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) list.push(o); });
  for (const o of list) {
    const s = o.scale;
    const avg = (s.x + s.y + s.z) / 3;
    const h = new THREE.Mesh(o.geometry, outlineMat(color, thick / Math.max(0.2, avg)));
    h.userData.noOutline = true;
    h.castShadow = false;
    o.add(h);
  }
  return root;
}

/* ------------------------------------------------------------------ */
/* Textures                                                            */
/* ------------------------------------------------------------------ */
const texCache = {};
function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }

export function terrainTex(theme, kind) {
  const key = theme.name + kind;
  if (texCache[key]) return texCache[key];
  const r = rng(kind.length * 99 + theme.name.length);
  let t;
  if (kind === 'top') {
    t = canvasTex(256, (g, s) => {
      g.fillStyle = theme.top; g.fillRect(0, 0, s, s);
      speckle(g, s, [theme.top2, shade(theme.top, 0.88), shade(theme.top, 1.08)], 260, 3, 12, r);
      if (theme.pit === 'water') speckle(g, s, ['#ffe36a', '#ff7ab0', '#ffffff'], 14, 2, 3, r);
      if (theme.pit === 'lava') speckle(g, s, ['#ff7a2a', '#ffb03a'], 30, 1, 3, r);
    });
  } else if (kind === 'body') {
    t = canvasTex(256, (g, s) => {
      g.fillStyle = theme.body; g.fillRect(0, 0, s, s);
      // horizontal strata
      for (let y = 0; y < s; y += 32) {
        g.fillStyle = shade(theme.body, 0.9 + r() * 0.15);
        g.fillRect(0, y + r() * 8, s, 10 + r() * 10);
      }
      speckle(g, s, [theme.body2, shade(theme.body, 1.15), shade(theme.body, 0.8)], 120, 4, 16, r);
      if (theme.pit === 'lava') { g.strokeStyle = '#ff6a1a'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 50; y += r() * 30; g.lineTo(x, y); } g.stroke(); } }
      if (theme.pit === 'icewater') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); const x = r() * s, y = r() * s; g.moveTo(x, y); g.lineTo(x + 30 * r(), y + 40 * r()); g.stroke(); } }
    });
  } else if (kind === 'wood') {
    t = canvasTex(128, (g, s) => {
      g.fillStyle = theme.bridge; g.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 32) { g.fillStyle = shade(theme.bridge, 0.85 + r() * 0.3); g.fillRect(x + 2, 0, 28, s); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, s); }
      g.strokeStyle = 'rgba(60,30,10,.35)'; for (let i = 0; i < 20; i++) { g.beginPath(); const x = r() * s; g.moveTo(x, 0); g.bezierCurveTo(x + 4, s / 3, x - 4, s / 2, x, s); g.stroke(); }
    });
  }
  texCache[key] = t;
  return t;
}

/** Re-project UVs in object space so textures keep a consistent world scale on any box size. */
export function worldUV(geo, scale = 0.25) {
  const g = geo.clone();
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = p.getX(i); v = p.getZ(i); } else if (nx >= nz) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.userData.disposable = true;
  return g;
}

export function makeTerrainMats(theme) {
  const top = terrainTex(theme, 'top'), body = terrainTex(theme, 'body'), wood = terrainTex(theme, 'wood');
  const lava = theme.pit === 'lava';
  return {
    top: new THREE.MeshStandardMaterial({ map: top, roughness: theme.slippery ? 0.25 : 0.85, color: '#ffffff' }),
    body: new THREE.MeshStandardMaterial({ map: body, roughness: 0.9, emissive: lava ? '#ff4a10' : '#000000', emissiveMap: lava ? body : null, emissiveIntensity: lava ? 0.25 : 0 }),
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: '#8a96a8', roughness: 0.35, metalness: 0.6 }),
    ice: new THREE.MeshStandardMaterial({ color: '#bfe8ff', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.88 }),
    stone: new THREE.MeshStandardMaterial({ color: shade(theme.body, 1.1), roughness: 0.8 }),
    vc: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    vcGlow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff5a1a', emissiveIntensity: 0.6 }),
  };
}

/* ------------------------------------------------------------------ */
/* Crates                                                              */
/* ------------------------------------------------------------------ */
function crateCanvas(kind) {
  return canvasTex(256, (g, s) => {
    const clock = kind.startsWith('clock');
    const base = clock ? '#f2c21a' : { basic: '#c98a46', q: '#d9a04e', bounce: '#c98a46', boom: '#d8382a', volt: '#3ce04a', check: '#c98a46', life: '#e0a24e', iron: '#8d98a8', steel: '#8a5a30', power: '#a35ad8' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    if (kind !== 'iron' && kind !== 'volt' && kind !== 'boom') {
      for (let y = 0; y < s; y += 42) { g.fillStyle = shade(base, 0.88 + ((y / 42) % 2) * 0.12); g.fillRect(0, y, s, 40); g.fillStyle = 'rgba(70,35,10,.45)'; g.fillRect(0, y + 40, s, 2); }
      g.strokeStyle = 'rgba(90,45,15,.3)'; g.lineWidth = 2;
      for (let i = 0; i < 18; i++) { const y = Math.random() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + 6, s * 0.6, y - 6, s, y); g.stroke(); }
    }
    // frame
    const frame = kind === 'steel' ? '#4a525e' : kind === 'iron' ? '#6a7484' : kind === 'boom' ? '#7a1a10' : kind === 'volt' ? '#1a7a2a' : '#7a4a1e';
    g.fillStyle = frame;
    g.fillRect(0, 0, s, 22); g.fillRect(0, s - 22, s, 22); g.fillRect(0, 0, 22, s); g.fillRect(s - 22, 0, 22, s);
    if (kind === 'basic' || kind === 'q' || kind === 'life' || kind === 'check' || kind === 'bounce' || kind === 'power') {
      g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillRect(-s * 0.7, -10, s * 1.4, 20); g.restore();
    }
    if (kind === 'steel' || kind === 'iron') {
      g.fillStyle = '#c8d0dc';
      for (const [x, y] of [[11, 11], [s - 11, 11], [11, s - 11], [s - 11, s - 11], [s / 2, 11], [s / 2, s - 11], [11, s / 2], [s - 11, s / 2]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      if (kind === 'iron') { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(30, 30, s - 60, 18); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = (txt, color, size = 120, stroke = '#3a1a08') => {
      g.font = `900 ${size}px "Lilita One", "Arial Black", sans-serif`;
      g.lineWidth = 14; g.strokeStyle = stroke; g.strokeText(txt, s / 2, s / 2 + 6);
      g.fillStyle = color; g.fillText(txt, s / 2, s / 2 + 6);
    };
    const panel = (c) => { g.fillStyle = c; g.beginPath(); g.roundRect(48, 48, s - 96, s - 96, 22); g.fill(); };
    if (kind === 'q') { panel('rgba(255,240,180,.25)'); label('?', '#ffe14a'); }
    if (clock) {
      g.fillStyle = '#fff6d0'; g.strokeStyle = '#3a1a08'; g.lineWidth = 10;
      g.beginPath(); g.arc(s / 2, s / 2, 74, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 9; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2, s / 2 - 50); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + 36, s / 2 + 10); g.stroke();
      label(kind.slice(5), '#e8302a', 70, '#3a1a08');
    }
    // drawn symbols (no font glyphs/emoji): star and heart paths
    const shape = (pts, fill, stroke) => { g.beginPath(); pts(); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = stroke; g.stroke(); g.fillStyle = fill; g.fill(); };
    const star = () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 34 : 78; g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + 6 + Math.sin(a) * r); } };
    const heart = () => { const cx = s / 2, cy = s / 2; g.moveTo(cx, cy + 66); g.bezierCurveTo(cx - 90, cy + 6, cx - 70, cy - 74, cx, cy - 34); g.bezierCurveTo(cx + 70, cy - 74, cx + 90, cy + 6, cx, cy + 66); };
    if (kind === 'power') { panel('rgba(255,255,255,.2)'); shape(star, '#fff36a', '#40106a'); }
    if (kind === 'check') { panel('rgba(255,255,255,.25)'); label('C', '#4ad8ff', 130, '#0a3a5a'); }
    if (kind === 'life') { panel('rgba(255,255,255,.25)'); shape(heart, '#ff4a6a', '#5a0a1a'); }
    if (kind === 'bounce') {
      g.fillStyle = '#ffe14a'; g.strokeStyle = '#3a1a08'; g.lineWidth = 10;
      g.beginPath(); g.moveTo(s / 2, 48); g.lineTo(s - 60, 140); g.lineTo(s / 2 + 34, 140); g.lineTo(s / 2 + 34, s - 50); g.lineTo(s / 2 - 34, s - 50); g.lineTo(s / 2 - 34, 140); g.lineTo(60, 140); g.closePath(); g.stroke(); g.fill();
    }
    if (kind === 'boom') {
      g.fillStyle = '#ffd23a'; g.fillRect(22, 90, s - 44, 76);
      label('BOOM', '#d8382a', 64, '#3a0a04');
      g.fillStyle = '#2a0a04';
      for (let x = 22; x < s - 22; x += 28) { g.fillRect(x, 22, 14, 14); g.fillRect(x + 14, s - 36, 14, 14); }
    }
    if (kind === 'volt') {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(40, 40, s - 80, s - 80);
      g.fillStyle = '#d8ff5a'; g.strokeStyle = '#0a3a10'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(150, 40); g.lineTo(80, 140); g.lineTo(128, 140); g.lineTo(100, 220); g.lineTo(180, 110); g.lineTo(132, 110); g.lineTo(160, 40); g.closePath(); g.stroke(); g.fill();
    }
  });
}
const crateMatCache = {};
export function crateMaterial(kind) {
  if (!crateMatCache[kind]) {
    const map = crateCanvas(kind);
    const glow = kind === 'volt' || kind === 'boom' || kind === 'power';
    crateMatCache[kind] = new THREE.MeshStandardMaterial({ map, roughness: kind === 'iron' || kind === 'steel' ? 0.35 : 0.7, metalness: kind === 'iron' ? 0.5 : 0, emissive: glow ? (kind === 'volt' ? '#2aff4a' : kind === 'power' ? '#a040ff' : '#ff2a10') : '#000', emissiveMap: glow ? map : null, emissiveIntensity: glow ? 0.35 : 0 });
  }
  return crateMatCache[kind];
}
export const crateGeo = () => roundedBox(0.98, 0.98, 0.98, 0.07, 2);

/* ------------------------------------------------------------------ */
/* Apple (merged geometry, used with InstancedMesh)                    */
/* ------------------------------------------------------------------ */
let appleGeoC = null;
export function appleGeo() {
  if (appleGeoC) return appleGeoC;
  const body = new THREE.SphereGeometry(0.26, 16, 12);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    // classic apple dimple at the top and slight taper at the bottom
    p.setY(i, y * 0.92 - Math.max(0, 0.08 - r * 0.35) * (y > 0 ? 1 : -0.4));
    const k = y < 0 ? 1 + y * 0.35 : 1;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  body.computeVertexNormals();
  appleGeoC = mergeColored([
    { geo: body, color: '#e8202a' },
    { geo: new THREE.SphereGeometry(0.08, 8, 6), matrix: M4(-0.09, 0.1, 0.2, 0, 0, 0, 1, 0.7, 0.4), color: '#ffb0a0' },
    { geo: new THREE.CylinderGeometry(0.02, 0.025, 0.14, 5), matrix: M4(0.01, 0.27, 0, 0, 0, 0.2), color: '#5a3a1a' },
    { geo: new THREE.SphereGeometry(0.09, 6, 4), matrix: M4(0.09, 0.3, 0, 0, 0, -0.6, 1, 0.35, 0.55), color: '#4ac83a' },
  ]);
  return appleGeoC;
}

/* ------------------------------------------------------------------ */
/* Hero: Pip the red panda                                             */
/* ------------------------------------------------------------------ */
/** look: { fur: [main, dark, light], scarf, shoe, trail, hat } — all optional */
export function buildHero(look = {}) {
  const F = look.fur || ['#d8561e', '#5a2a14', '#fff4e6'];
  const fur = charMat(F[0], { rim: 0.7 }), furDark = charMat(F[1]), white = charMat(F[2]), black = charMat('#1a0e0a', { rough: 0.3 });
  const shoe = charMat(look.shoe || '#2a7af0'), sole = charMat('#ffffff'), goggle = charMat('#3ad8c8', { rough: 0.15, metal: 0.2, emissive: '#1a6a64', ei: 0.4 }), strap = charMat('#3a2a2a');
  const scarf = charMat(look.scarf || '#ffd23a');
  const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
  const mesh = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; };

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); // squash pivot at feet
  const hips = new THREE.Group(); hips.position.y = 0.55; body.add(hips);
  const torso = mesh(S(0.34), fur, 0, 0.22, 0, 0.95, 1.1, 0.85); hips.add(torso);
  hips.add(mesh(S(0.25), furDark, 0, 0.18, 0.12, 0.85, 1, 0.6));
  const scarfM = mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), scarf, 0, 0.52, 0, 1, 1, 1); scarfM.rotation.x = Math.PI / 2; hips.add(scarfM);
  const tailEnd = mesh(S(0.1), scarf, -0.05, 0.48, -0.25); hips.add(tailEnd); tailEnd.scale.set(1.2, 0.7, 1.6);

  const head = new THREE.Group(); head.position.set(0, 0.86, 0.02); hips.add(head);
  head.add(mesh(S(0.42, 20, 16), fur, 0, 0.12, 0, 1.08, 0.95, 0.95));
  head.add(mesh(S(0.22), white, 0, 0.0, 0.28, 1.25, 0.85, 0.9)); // muzzle
  head.add(mesh(S(0.075), black, 0, 0.07, 0.48, 1.3, 0.9, 1)); // nose
  head.add(mesh(S(0.13), white, -0.24, 0.26, 0.28, 1, 0.8, 0.6)); // brow patches
  head.add(mesh(S(0.13), white, 0.24, 0.26, 0.28, 1, 0.8, 0.6));
  head.add(mesh(S(0.15), white, -0.3, -0.02, 0.22, 1.2, 0.8, 0.7)); // cheeks
  head.add(mesh(S(0.15), white, 0.3, -0.02, 0.22, 1.2, 0.8, 0.7));
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.14, 0.15, 0.34); head.add(e);
    e.add(mesh(S(0.11), white, 0, 0, 0, 0.85, 1.15, 0.6));
    const pupil = mesh(S(0.06), black, sx * -0.005, -0.005, 0.06, 0.8, 1.1, 0.6); e.add(pupil);
    pupil.add(mesh(S(0.02), white, 0.02, 0.03, 0.05));
    eyes.push(e);
    const brow = mesh(new THREE.CapsuleGeometry(0.025, 0.12, 4, 6), furDark, sx * 0.15, 0.32, 0.36); brow.rotation.z = Math.PI / 2 + sx * 0.25; head.add(brow);
    const ear = mesh(new THREE.ConeGeometry(0.16, 0.3, 10), fur, sx * 0.3, 0.48, -0.05); ear.rotation.z = -sx * 0.45; head.add(ear);
    const earIn = mesh(new THREE.ConeGeometry(0.1, 0.2, 8), white, sx * 0.29, 0.46, 0.0); earIn.rotation.z = -sx * 0.45; head.add(earIn);
  }
  // goggles on forehead
  const gog = new THREE.Group(); gog.position.set(0, 0.42, 0.2); gog.rotation.x = -0.35; head.add(gog);
  gog.add(mesh(new THREE.TorusGeometry(0.41, 0.035, 6, 24), strap, 0, -0.03, -0.2, 1, 1, 1));
  gog.children[0].rotation.x = Math.PI / 2 - 0.1;
  for (const sx of [-1, 1]) { gog.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14), strap, sx * 0.12, 0, 0.12)); const lens = mesh(S(0.085), goggle, sx * 0.12, 0, 0.16, 1, 1, 0.5); gog.add(lens); gog.children[gog.children.length - 2].rotation.x = Math.PI / 2; }
  // mouth (smile)
  const mouth = mesh(new THREE.TorusGeometry(0.07, 0.016, 5, 10, Math.PI), black, 0, -0.08, 0.47); mouth.rotation.z = Math.PI; head.add(mouth);

  // arms
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.33, 0.42, 0); hips.add(sh);
    const up = mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 8), furDark, 0, -0.17, 0); sh.add(up);
    const paw = mesh(S(0.1), furDark, 0, -0.36, 0.02); sh.add(paw);
    sh.rotation.z = sx * 0.25;
    arms.push(sh);
  }
  // legs
  const legs = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.15, 0.02, 0); hips.add(hp);
    hp.add(mesh(new THREE.CapsuleGeometry(0.09, 0.22, 4, 8), furDark, 0, -0.2, 0));
    const foot = new THREE.Group(); foot.position.set(0, -0.44, 0.06); hp.add(foot);
    foot.add(mesh(roundedBox(0.2, 0.16, 0.34, 0.07), shoe, 0, 0.04, 0.02));
    foot.add(mesh(roundedBox(0.22, 0.06, 0.36, 0.03), sole, 0, -0.04, 0.02));
    legs.push(hp);
  }
  // ringed tail
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.25); hips.add(tail);
  const segs = [];
  let parent = tail;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group(); seg.position.set(0, i === 0 ? 0 : 0.12, i === 0 ? 0 : -0.06); seg.rotation.x = -0.35; parent.add(seg);
    seg.add(mesh(S(0.13 + (i < 3 ? i * 0.015 : (5 - i) * 0.02)), i % 2 ? furDark : fur, 0, 0, 0, 1, 1.1, 1));
    segs.push(seg); parent = seg;
  }
  outline(root, 0.022, '#2a1006');

  // spin vortex (shown while spinning)
  let prop = null;
  if (look.hat && look.hat !== 'none') {
    const hat = buildHat(look.hat);
    hat.position.set(0, 0.5, -0.02);
    head.add(hat); outline(hat, 0.02, '#2a1006');
    prop = hat.getObjectByName('prop') || null;
  }
  const vortex = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 20, 1, true), new THREE.MeshBasicMaterial({ color: look.trail || '#fff4c0', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  vortex.position.y = 0.85; vortex.rotation.x = Math.PI; vortex.visible = false; vortex.userData.noOutline = true; root.add(vortex);

  // shield bubble
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), new THREE.MeshStandardMaterial({ color: '#7af0ff', emissive: '#3ad8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }));
  shield.position.y = 0.85; shield.visible = false; root.add(shield);
  // orbiting shield wisps
  const wisps = [];
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(S(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#bffaff' })); w.visible = false; root.add(w); wisps.push(w); }

  return { root, body, hips, head, arms, legs, tail: segs, eyes, vortex, shield, wisps, torso, prop };
}

export const HAT_KINDS = ['none', 'party', 'crown', 'pirate', 'propeller', 'tophat', 'viking', 'flowers', 'chef', 'headphones', 'halo', 'wizard'];
export function buildHat(kind) {
  const g = new THREE.Group();
  const m = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  const gold = charMat('#ffd23a', { metal: 0.7, rough: 0.25 });
  if (kind === 'party') {
    m(new THREE.ConeGeometry(0.26, 0.6, 16), charMat('#ff5aa0'), 0, 0.3, 0);
    for (let i = 0; i < 3; i++) m(new THREE.TorusGeometry(0.2 - i * 0.06, 0.03, 6, 16), charMat('#5ad8ff'), 0, 0.1 + i * 0.16, 0).rotation.x = Math.PI / 2;
    m(new THREE.SphereGeometry(0.08, 8, 6), charMat('#ffe14a'), 0, 0.62, 0);
  } else if (kind === 'crown') {
    m(new THREE.CylinderGeometry(0.28, 0.3, 0.2, 12, 1, true), gold, 0, 0.08, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m(new THREE.ConeGeometry(0.06, 0.18, 5), gold, Math.cos(a) * 0.28, 0.25, Math.sin(a) * 0.28); }
    m(new THREE.SphereGeometry(0.06, 8, 6), charMat('#ff3a5a', { emissive: '#a00020', ei: 0.6 }), 0, 0.1, 0.3);
  } else if (kind === 'pirate') {
    m(new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), charMat('#222230'), 0, 0, 0, 1.15, 0.7, 0.9);
    m(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 20), charMat('#222230'), 0, 0.02, 0, 1, 1, 0.6);
    m(new THREE.SphereGeometry(0.06, 8, 6), charMat('#ffffff'), 0, 0.16, 0.31);
  } else if (kind === 'propeller') {
    m(new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), charMat('#3a8af0'), 0, -0.02, 0, 1, 0.7, 1);
    m(new THREE.BoxGeometry(0.5, 0.04, 0.2), charMat('#ffd23a'), 0, 0, 0.3, 0.6, 1, 1);
    m(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), charMat('#888888'), 0, 0.3, 0);
    const prop = new THREE.Group(); prop.name = 'prop'; prop.position.y = 0.4; g.add(prop);
    for (const c of ['#ff3a3a', '#3ad85a']) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.09), charMat(c)); b.position.x = c === '#ff3a3a' ? 0.21 : -0.21; prop.add(b); }
  } else if (kind === 'tophat') {
    m(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 16), charMat('#1a1a24'), 0, 0.22, 0);
    m(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 20), charMat('#1a1a24'), 0, 0.02, 0);
    m(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 16), charMat('#c81a3a'), 0, 0.08, 0);
  } else if (kind === 'viking') {
    m(new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), charMat('#9aa4b4', { metal: 0.7, rough: 0.3 }), 0, -0.02, 0, 1, 0.8, 1);
    for (const sx of [-1, 1]) { const h = m(new THREE.ConeGeometry(0.08, 0.36, 8), charMat('#fff0d0'), sx * 0.36, 0.12, 0); h.rotation.z = -sx * 0.9; }
    m(new THREE.TorusGeometry(0.33, 0.04, 6, 20), gold, 0, 0.0, 0).rotation.x = Math.PI / 2;
  } else if (kind === 'flowers') {
    m(new THREE.TorusGeometry(0.3, 0.04, 6, 20), charMat('#3aa83a'), 0, 0.02, 0).rotation.x = Math.PI / 2;
    const cols = ['#ff5aa0', '#ffe14a', '#ffffff', '#b05aff', '#ff7a3a'];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m(new THREE.SphereGeometry(0.075, 8, 6), charMat(cols[i % 5]), Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3); }
  } else if (kind === 'chef') {
    m(new THREE.CylinderGeometry(0.24, 0.24, 0.25, 16), charMat('#ffffff'), 0, 0.12, 0);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; m(new THREE.SphereGeometry(0.17, 10, 8), charMat('#ffffff'), Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14); }
  } else if (kind === 'headphones') {
    m(new THREE.TorusGeometry(0.42, 0.04, 6, 20, Math.PI), charMat('#2a2a3a'), 0, -0.12, 0);
    for (const sx of [-1, 1]) m(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14), charMat('#ff3a8a'), sx * 0.44, -0.18, 0).rotation.z = Math.PI / 2;
  } else if (kind === 'halo') {
    const h = m(new THREE.TorusGeometry(0.28, 0.04, 8, 24), charMat('#fff4a0', { emissive: '#ffd23a', ei: 1.4 }), 0, 0.28, 0); h.rotation.x = Math.PI / 2; h.userData.noOutline = true;
  } else if (kind === 'wizard') {
    const c = m(new THREE.ConeGeometry(0.3, 0.75, 16), charMat('#4a2ad8'), 0, 0.33, 0); c.rotation.z = 0.18;
    m(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 20), charMat('#4a2ad8'), 0, 0.02, 0);
    for (let i = 0; i < 4; i++) m(new THREE.OctahedronGeometry(0.045, 0), charMat('#ffe14a', { emissive: '#ffb01a', ei: 0.8 }), Math.cos(i * 1.6) * 0.17, 0.15 + i * 0.12, 0.2 - i * 0.04);
  }
  return g;
}

/* ------------------------------------------------------------------ */
/* Enemies                                                             */
/* ------------------------------------------------------------------ */
const S = (r, w = 14, h = 10, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
function rot(o, ax, v) { o.rotation[ax] = v; return o; }
function M(g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; }
function eyesOn(group, x, y, z, r = 0.1, sp = 0.12, angry = true) {
  const w = charMat('#ffffff'), b = charMat('#111111', { rough: 0.2 });
  for (const s of [-1, 1]) {
    group.add(M(S(r), w, x + s * sp, y, z, 1, 1.1, 0.7));
    group.add(M(S(r * 0.5), b, x + s * sp, y - r * 0.1, z + r * 0.6));
    if (angry) { const br = M(new THREE.BoxGeometry(r * 2, r * 0.35, r * 0.4), b, x + s * sp, y + r * 1.05, z + r * 0.4); br.rotation.z = s * -0.4; group.add(br); }
  }
}

export function buildEnemy(type) {
  const g = new THREE.Group();
  const anim = {};
  if (type === 'crab' || type === 'scorpion') {
    const col = type === 'crab' ? '#f2502a' : '#d8a050', dark = type === 'crab' ? '#b82a14' : '#8a5a2a';
    const m = charMat(col), md = charMat(dark);
    g.add(M(S(0.5), m, 0, 0.45, 0, 1.2, 0.65, 0.9));
    eyesOn(g, 0, 0.82, 0.2, 0.1, 0.15);
    for (const s of [-1, 1]) {
      g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.3), md, s * 0.15, 0.7, 0.2));
      const claw = new THREE.Group(); claw.position.set(s * 0.7, 0.55, 0.25); g.add(claw);
      claw.add(M(S(0.22), m, 0, 0, 0, 1, 0.8, 0.8));
      claw.add(M(new THREE.ConeGeometry(0.1, 0.3, 6), md, s * 0.08, 0.2, 0));
      anim['claw' + s] = claw;
      for (let i = 0; i < 3; i++) { const leg = M(new THREE.CapsuleGeometry(0.04, 0.35, 3, 5), md, s * (0.35 + i * 0.12), 0.2, -0.15 + i * 0.15); leg.rotation.z = s * 0.7; g.add(leg); }
    }
    if (type === 'scorpion') {
      const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.4); g.add(tail);
      for (let i = 0; i < 4; i++) tail.add(M(S(0.13 - i * 0.015), m, 0, i * 0.2, -i * 0.08 + (i > 2 ? 0.15 : 0)));
      tail.add(rot(M(new THREE.ConeGeometry(0.08, 0.25, 6), md, 0, 0.75, 0.2), 'x', 1.8));
    }
  } else if (type === 'penguin' || type === 'robot') {
    const isR = type === 'robot';
    const m = charMat(isR ? '#8a96aa' : '#22304a', { metal: isR ? 0.6 : 0, rough: isR ? 0.35 : 0.6 }), w = charMat(isR ? '#ffb02a' : '#ffffff', isR ? { emissive: '#ff7a1a', ei: 0.6 } : {}), o = charMat('#ff9a2a');
    g.add(M(S(0.45), m, 0, 0.6, 0, 1, 1.25, 0.95));
    g.add(M(S(0.33), w, 0, 0.5, 0.2, 0.9, 1.1, 0.7));
    eyesOn(g, 0, 0.95, 0.33, 0.09, 0.13);
    if (!isR) g.add(rot(M(new THREE.ConeGeometry(0.08, 0.22, 6), o, 0, 0.82, 0.45), 'x', Math.PI / 2));
    else { g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 0.4), m, 0, 1.3, 0)); g.add(M(S(0.07), w, 0, 1.52, 0)); }
    for (const s of [-1, 1]) { const f = M(S(0.14), o, s * 0.2, 0.08, 0.1, 1, 0.4, 1.5); g.add(f); const wing = M(S(0.2), m, s * 0.45, 0.62, 0, 0.35, 1, 0.7); g.add(wing); anim['wing' + s] = wing; }
  } else if (type === 'hedgehog' || type === 'cactus' || type === 'urchin' || type === 'magma') {
    const cfg = { hedgehog: ['#8a5ad8', '#f2e0c0', '#4a2a8a'], cactus: ['#4aa83a', '#ffd0e0', '#2a6a1a'], urchin: ['#3a8ad8', '#e0f4ff', '#cfefff'], magma: ['#4a3a40', '#ff9a3a', '#ff5a10'] }[type];
    const m = charMat(cfg[0]), face = charMat(cfg[1]), sp = charMat(cfg[2], type === 'magma' ? { emissive: '#ff4a00', ei: 1.2 } : { rough: 0.3 });
    g.add(M(S(0.5, 16, 12), m, 0, 0.5, 0));
    g.add(M(S(0.3), face, 0, 0.45, 0.3, 1, 0.9, 0.7));
    eyesOn(g, 0, 0.6, 0.48, 0.08, 0.12);
    const cone = new THREE.ConeGeometry(0.09, 0.4, 6);
    for (let i = 0; i < 22; i++) {
      const th = (i / 22) * Math.PI * 2 * 3.1, ph = 0.25 + (i / 22) * 2.2;
      const dir = new THREE.Vector3(Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph));
      if (dir.z > 0.55 && dir.y < 0.6) continue;
      const s = M(cone, sp, dir.x * 0.5, 0.5 + dir.y * 0.5, dir.z * 0.5);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(s);
    }
    for (const s of [-1, 1]) g.add(M(S(0.12), face, s * 0.22, 0.06, 0.15, 1, 0.5, 1.4));
  } else if (type === 'parrot' || type === 'vulture' || type === 'owl' || type === 'drone') {
    const cfg = { parrot: ['#2ad860', '#ffd23a', '#e83a3a'], vulture: ['#6a4a3a', '#f0c8b0', '#3a2a20'], owl: ['#cfd8e8', '#ffffff', '#6a8ab0'], drone: ['#4a5060', '#ff3a3a', '#9aa4b4'] }[type];
    const m = charMat(cfg[0], type === 'drone' ? { metal: 0.6, rough: 0.3 } : {}), b = charMat(cfg[1], type === 'drone' ? { emissive: '#ff2a2a', ei: 1 } : {}), w = charMat(cfg[2]);
    g.add(M(S(0.4), m, 0, 0, 0, 1, 0.95, 0.9));
    eyesOn(g, 0, 0.12, 0.3, 0.1, 0.13);
    if (type !== 'drone') g.add(rot(M(new THREE.ConeGeometry(0.1, 0.3, 6), b, 0, -0.05, 0.45), 'x', Math.PI / 2 + 0.4));
    else g.add(M(S(0.12), b, 0, -0.25, 0.25));
    for (const s of [-1, 1]) {
      const wing = new THREE.Group(); wing.position.set(s * 0.32, 0.05, 0); g.add(wing);
      if (type === 'drone') { wing.position.y = 0.4; wing.add(M(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 16), w, s * 0.2, 0, 0)); }
      else wing.add(M(S(0.4, 10, 8), w, s * 0.35, 0, -0.05, 1, 0.18, 0.55));
      anim['wing' + s] = wing;
    }
  } else if (type === 'spitter') {
    const stem = charMat('#3aa83a'), head = charMat('#e8304a'), dots = charMat('#ffffff'), inner = charMat('#3a0a10');
    g.add(M(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), stem, 0, 0.45, 0));
    for (const s of [-1, 1]) { const leaf = M(S(0.35, 10, 6), stem, s * 0.35, 0.15, 0, 1, 0.2, 0.5); leaf.rotation.z = s * 0.4; g.add(leaf); }
    const hd = new THREE.Group(); hd.position.y = 1.05; g.add(hd);
    hd.add(M(S(0.42, 16, 12), head, 0, 0, 0, 1, 0.9, 1));
    hd.add(M(S(0.25), inner, 0, -0.05, 0.28, 1, 0.8, 0.6));
    for (let i = 0; i < 6; i++) hd.add(M(S(0.06), dots, Math.cos(i) * 0.3, Math.sin(i * 2) * 0.25 + 0.1, -0.2 + (i % 3) * 0.08));
    eyesOn(hd, 0, 0.32, 0.25, 0.08, 0.15);
    anim.head = hd;
  } else if (type === 'frog') {
    const m = charMat('#7ad83a'), b = charMat('#ffe8a0');
    g.add(M(S(0.45), m, 0, 0.4, 0, 1.1, 0.8, 1));
    g.add(M(S(0.3), b, 0, 0.3, 0.2, 1, 0.7, 0.8));
    eyesOn(g, 0, 0.82, 0.12, 0.13, 0.2, false);
    for (const s of [-1, 1]) g.add(M(S(0.18), m, s * 0.4, 0.15, -0.1, 0.9, 0.6, 1.6));
  }
  outline(g, 0.03, '#1a0a06');
  g.userData.anim = anim;
  return g;
}

/* ------------------------------------------------------------------ */
/* Bosses                                                              */
/* ------------------------------------------------------------------ */
export function buildBoss(kind) {
  const g = new THREE.Group();
  const parts = {};
  if (kind === 'crab') {
    const shell = charMat('#e83a1a', { rim: 0.7 }), dark = charMat('#9a1a0a'), gold = charMat('#ffd23a', { metal: 0.7, rough: 0.25, emissive: '#7a5a00', ei: 0.3 }), belly = charMat('#ffcf9a');
    const body = new THREE.Group(); body.position.y = 1.6; g.add(body); parts.body = body;
    body.add(M(S(1.6, 24, 16), shell, 0, 0, 0, 1.3, 0.7, 1));
    body.add(M(S(1.2, 20, 12), belly, 0, -0.35, 0.5, 1.2, 0.5, 0.8));
    for (let i = 0; i < 5; i++) body.add(M(new THREE.ConeGeometry(0.2, 0.5, 6), dark, -1.2 + i * 0.6, 1.05 - Math.abs(i - 2) * 0.12, -0.3));
    const crown = new THREE.Group(); crown.position.set(0, 1.0, 0.6); body.add(crown);
    crown.add(M(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 10, 1, true), gold));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; crown.add(M(new THREE.ConeGeometry(0.12, 0.35, 5), gold, Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5)); }
    crown.add(M(S(0.1), charMat('#3ad8ff', { emissive: '#1a8aff', ei: 0.8 }), 0, 0.1, 0.55));
    for (const s of [-1, 1]) {
      body.add(M(new THREE.CylinderGeometry(0.08, 0.1, 0.8), dark, s * 0.5, 1.0, 0.9));
      const eye = new THREE.Group(); eye.position.set(s * 0.5, 1.5, 0.9); body.add(eye);
      eyesOn(eye, 0, 0, 0, 0.26, 0, true);
      const arm = new THREE.Group(); arm.position.set(s * 2.0, 0.0, 0.6); body.add(arm); parts['arm' + s] = arm;
      arm.add(rot(M(new THREE.CapsuleGeometry(0.25, 0.8, 4, 8), shell, s * 0.4, 0.1, 0), 'z', s * 1.0));
      const claw = new THREE.Group(); claw.position.set(s * 1.1, 0.7, 0.2); arm.add(claw); parts['claw' + s] = claw;
      claw.add(M(S(0.75, 16, 12), shell, 0, 0, 0, 1, 0.75, 0.7));
      const pin = M(S(0.45, 12, 8), shell, s * 0.25, 0.75, 0, 0.6, 1.1, 0.5); claw.add(pin); parts['pin' + s] = pin;
      for (let i = 0; i < 4; i++) { const leg = M(new THREE.CapsuleGeometry(0.14, 1.3, 4, 6), dark, s * (1.4 + i * 0.35), -0.9, -0.6 + i * 0.35); leg.rotation.z = s * 0.6; body.add(leg); }
    }
    parts.hitbox = { w: 4.2, h: 2.8 };
  } else if (kind === 'scarab') {
    const shell = charMat('#1a8a7a', { metal: 0.6, rough: 0.2, rim: 0.9, rimColor: '#9affea' }), gold = charMat('#ffc23a', { metal: 0.8, rough: 0.25 }), dark = charMat('#1a2a30'), gem = charMat('#ff3a8a', { emissive: '#ff1a6a', ei: 1 });
    const body = new THREE.Group(); body.position.y = 0; g.add(body); parts.body = body;
    body.add(M(S(1.5, 24, 16), shell, 0, 0, 0, 1.2, 0.8, 1));
    body.add(rot(M(new THREE.BoxGeometry(0.06, 1.25, 2.6), gold, 0, 0.1, 0), 'x', 0));
    body.add(M(S(0.8), dark, 0, -0.1, 1.2, 1.1, 0.8, 0.8));
    body.add(rot(M(new THREE.ConeGeometry(0.25, 1.4, 8), gold, 0, 0.6, 1.6), 'x', 0.9));
    body.add(M(S(0.3), gem, 0, 0.6, 0.9));
    eyesOn(body, 0, 0.05, 1.8, 0.18, 0.32);
    for (const s of [-1, 1]) {
      const wing = new THREE.Group(); wing.position.set(s * 0.6, 0.7, -0.2); body.add(wing); parts['wing' + s] = wing;
      wing.add(M(S(1.2, 12, 8), charMat('#bff8ff', { rough: 0.1, emissive: '#3ac8ff', ei: 0.3 }), s * 1.1, 0, -0.3, 1.2, 0.08, 0.6));
      for (let i = 0; i < 3; i++) { const leg = M(new THREE.CapsuleGeometry(0.1, 1.0, 4, 6), dark, s * 1.3, -0.8, -0.6 + i * 0.6); leg.rotation.z = s * 0.9; body.add(leg); }
    }
    parts.hitbox = { w: 3.6, h: 2.4 };
  } else if (kind === 'walrus') {
    const fur = charMat('#e8eef8', { rim: 0.8, rimColor: '#bfe0ff' }), skin = charMat('#6a8ab8'), tusk = charMat('#fff8e0', { rough: 0.3 }), nose = charMat('#2a3a5a');
    const body = new THREE.Group(); g.add(body); parts.body = body;
    body.add(M(S(1.7, 24, 16), fur, 0, 1.8, 0, 1.1, 1.05, 0.95));
    body.add(M(S(1.1, 20, 14), skin, 0, 1.5, 0.9, 1, 1.1, 0.6));
    const head = new THREE.Group(); head.position.set(0, 3.5, 0.4); body.add(head); parts.head = head;
    head.add(M(S(1.0, 20, 14), fur, 0, 0, 0, 1.1, 0.95, 1));
    head.add(M(S(0.55), skin, 0, -0.3, 0.75, 1.3, 0.8, 0.8));
    head.add(M(S(0.2), nose, 0, -0.1, 1.15));
    for (const s of [-1, 1]) { const t = M(new THREE.ConeGeometry(0.13, 1.0, 8), tusk, s * 0.32, -0.9, 0.95); t.rotation.x = Math.PI; t.rotation.z = s * 0.1; head.add(t); }
    eyesOn(head, 0, 0.35, 0.8, 0.17, 0.32);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 1.7, 2.6, 0.2); body.add(arm); parts['arm' + s] = arm;
      arm.add(M(new THREE.CapsuleGeometry(0.45, 1.3, 4, 8), fur, 0, -0.8, 0));
      arm.add(M(S(0.55), skin, 0, -1.7, 0.1));
      body.add(M(new THREE.CapsuleGeometry(0.5, 0.6, 4, 8), fur, s * 0.8, 0.45, 0));
      body.add(M(S(0.5), skin, s * 0.8, 0.05, 0.25, 1, 0.5, 1.3));
    }
    parts.hitbox = { w: 3.4, h: 4.4 };
  } else if (kind === 'mech') {
    const steel = charMat('#8a94a8', { metal: 0.7, rough: 0.3, rim: 0.6, rimColor: '#ffd0a0' }), dark = charMat('#2a2e3a', { metal: 0.6, rough: 0.4 }), warn = charMat('#ffc21a'), glass = new THREE.MeshStandardMaterial({ color: '#9ae8ff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 });
    const core = charMat('#ff3a2a', { emissive: '#ff2a10', ei: 2.2 });
    const skin = charMat('#9adf6a'), coat = charMat('#ffffff'), hair = charMat('#e8e8f0');
    const body = new THREE.Group(); body.position.y = 0; g.add(body); parts.body = body;
    body.add(M(S(1.6, 24, 16), steel, 0, 0, 0, 1.3, 0.9, 1.1));
    body.add(rot(M(new THREE.TorusGeometry(1.75, 0.15, 8, 32), warn, 0, -0.1, 0, 1.1, 1, 0.9), 'x', Math.PI / 2));
    const coreM = M(S(0.45), core, 0, -0.6, 1.4); body.add(coreM); parts.core = coreM;
    const hatch = new THREE.Group(); hatch.position.set(0, -0.6, 1.45); body.add(hatch); parts.hatch = hatch;
    hatch.add(rot(M(S(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, 0, 0, 0, 1, 1, 0.5), 'x', Math.PI / 2));
    // pilot
    const pilot = new THREE.Group(); pilot.position.set(0, 1.25, 0.1); body.add(pilot); parts.pilot = pilot;
    pilot.add(M(S(0.45), skin, 0, 0.3, 0, 1, 1.1, 1));
    pilot.add(M(S(0.38), coat, 0, -0.25, 0, 1.2, 0.8, 1));
    for (const s of [-1, 1]) pilot.add(M(S(0.22), hair, s * 0.38, 0.45, -0.05, 0.9, 1.2, 1));
    pilot.add(M(new THREE.BoxGeometry(0.5, 0.1, 0.1), dark, 0, 0.42, 0.42));
    eyesOn(pilot, 0, 0.42, 0.42, 0.09, 0.13);
    const dome = M(S(0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 1.05, 0.1); dome.userData.noOutline = true; dome.castShadow = false; body.add(dome);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 2.0, 0, 0.3); body.add(arm); parts['arm' + s] = arm;
      arm.add(rot(M(new THREE.CylinderGeometry(0.4, 0.5, 1.4, 12), dark, 0, 0, 0), 'z', Math.PI / 2));
      arm.add(rot(M(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 10), steel, s * 0.4, 0, 0.5), 'x', Math.PI / 2));
      arm.add(M(S(0.15), core, s * 0.4, 0, 0.95));
      const jet = M(new THREE.ConeGeometry(0.4, 0.8, 10), dark, s * -0.8, -1.3, 0); jet.rotation.x = Math.PI; body.add(jet);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 10), new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: 0.8 }));
      flame.position.set(s * -0.8, -2.1, 0); flame.rotation.x = Math.PI; flame.userData.noOutline = true; body.add(flame); parts['flame' + s] = flame;
    }
    parts.hitbox = { w: 4.0, h: 3.0 };
  }
  outline(g, 0.045, '#140806');
  g.userData.parts = parts;
  return g;
}

/* ------------------------------------------------------------------ */
/* Props (merged + instanced)                                          */
/* ------------------------------------------------------------------ */
function palm(r) {
  const parts = [];
  const h = 5 + r() * 2.5; let x = 0, y = 0; const lean = (r() - 0.5) * 0.6;
  for (let i = 0; i < 7; i++) {
    const t = i / 7; const nx = lean * t * t * h * 0.6;
    parts.push({ geo: new THREE.CylinderGeometry(0.2 - t * 0.06, 0.26 - t * 0.06, h / 7 + 0.05, 7), matrix: M4(nx, y + h / 14, 0, 0, 0, -lean * t), color: i % 2 ? '#9a6a3a' : '#7a502a' });
    y += h / 7; x = nx;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    parts.push({ geo: new THREE.SphereGeometry(1, 8, 4), matrix: M4(x + Math.cos(a) * 1.3, y - 0.25, Math.sin(a) * 1.3, 0, -a, -0.35, 1.6, 0.12, 0.45), color: i % 2 ? '#2fa83a' : '#46c24a' });
  }
  parts.push({ geo: new THREE.SphereGeometry(0.2, 6, 5), matrix: M4(x + 0.2, y - 0.3, 0.2), color: '#6a4a1a' });
  parts.push({ geo: new THREE.SphereGeometry(0.2, 6, 5), matrix: M4(x - 0.15, y - 0.35, 0.1), color: '#6a4a1a' });
  return parts;
}
function bush(r, c1 = '#3fb83a', c2 = '#2a9a32') {
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push({ geo: new THREE.IcosahedronGeometry(0.7 + r() * 0.4, 1), matrix: M4((i - 2) * 0.55, 0.35 + r() * 0.3, r() * 0.4, 0, 0, 0, 1, 0.8, 1), color: i % 2 ? c1 : c2 });
  if (r() < 0.6) for (let i = 0; i < 3; i++) parts.push({ geo: new THREE.SphereGeometry(0.12, 6, 4), matrix: M4((r() - 0.5) * 2, 0.6 + r() * 0.5, 0.65), color: r() < 0.5 ? '#ff5a8a' : '#ffe14a' });
  return parts;
}
function fern(r) {
  const parts = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; parts.push({ geo: new THREE.SphereGeometry(0.6, 6, 3), matrix: M4(Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5, 0, -a, 0.5, 1.2, 0.08, 0.3), color: i % 2 ? '#5ad84a' : '#3ab83a' }); }
  return parts;
}
function rock(r, c = '#8a8a9a', c2 = '#6a6a7a') {
  return [{ geo: new THREE.DodecahedronGeometry(0.8, 0), matrix: M4(0, 0.4, 0, r() * 3, r() * 3, 0, 1.2, 0.8, 1), color: c }, { geo: new THREE.DodecahedronGeometry(0.45, 0), matrix: M4(0.8, 0.2, 0.3, r(), r(), 0), color: c2 }];
}
function cactus(r) {
  const p = [{ geo: new THREE.CapsuleGeometry(0.35, 2.4, 4, 8), matrix: M4(0, 1.5, 0), color: '#4aa83a' }];
  for (const s of [-1, 1]) if (r() < 0.8) { const hh = 0.8 + r() * 0.6; p.push({ geo: new THREE.CapsuleGeometry(0.22, 0.5, 3, 6), matrix: M4(s * 0.55, hh, 0, 0, 0, Math.PI / 2), color: '#3a983a' }); p.push({ geo: new THREE.CapsuleGeometry(0.22, 0.7, 3, 6), matrix: M4(s * 0.8, hh + 0.45, 0), color: '#4aa83a' }); }
  p.push({ geo: new THREE.SphereGeometry(0.15, 6, 4), matrix: M4(0, 2.95, 0), color: '#ff5aa0' });
  return p;
}
function pillar(r, col) {
  const h = 2 + r() * 4; const p = [];
  p.push({ geo: new THREE.BoxGeometry(1.4, 0.4, 1.4), matrix: M4(0, 0.2, 0), color: col });
  p.push({ geo: new THREE.CylinderGeometry(0.5, 0.55, h, 10), matrix: M4(0, 0.4 + h / 2, 0), color: col });
  if (r() < 0.6) p.push({ geo: new THREE.BoxGeometry(1.4, 0.4, 1.4), matrix: M4(0, h + 0.6, 0, 0, 0, (r() - 0.5) * 0.2), color: col });
  return p;
}
function pine(r) {
  const p = [{ geo: new THREE.CylinderGeometry(0.2, 0.3, 1.2, 6), matrix: M4(0, 0.6, 0), color: '#6a4a3a' }];
  const h = 3 + r() * 2;
  for (let i = 0; i < 4; i++) { const t = i / 4; p.push({ geo: new THREE.ConeGeometry(1.6 - t * 1.0, h / 3, 8), matrix: M4(0, 1.2 + t * h * 0.7 + h / 6, 0), color: i % 2 ? '#2a7a5a' : '#357f62' }); p.push({ geo: new THREE.ConeGeometry(1.3 - t * 0.9, h / 6, 8), matrix: M4(0, 1.2 + t * h * 0.7 + h / 4, 0), color: '#f4fbff' }); }
  return p;
}
function crystal(r, c) {
  const p = [];
  for (let i = 0; i < 4; i++) p.push({ geo: new THREE.OctahedronGeometry(0.4 + r() * 0.4, 0), matrix: M4((i - 1.5) * 0.4, 0.6 + r() * 0.4, r() * 0.4, r() * 0.5, r(), (r() - 0.5) * 0.8, 0.6, 1.8, 0.6), color: c });
  return p;
}
function deadTree(r) {
  const p = [{ geo: new THREE.CylinderGeometry(0.15, 0.35, 3.5, 6), matrix: M4(0, 1.75, 0, 0, 0, (r() - 0.5) * 0.3), color: '#2a1e22' }];
  for (let i = 0; i < 3; i++) p.push({ geo: new THREE.CylinderGeometry(0.06, 0.12, 1.4, 5), matrix: M4((i - 1) * 0.5, 2.4 + i * 0.3, 0, 0, 0, (i - 1) * 0.9 + 0.3), color: '#2a1e22' });
  return p;
}
function pipe(r) {
  const p = [];
  const h = 4 + r() * 5;
  p.push({ geo: new THREE.CylinderGeometry(0.45, 0.45, h, 12), matrix: M4(0, h / 2, 0), color: '#5a5a6a' });
  for (let y = 1; y < h; y += 1.5) p.push({ geo: new THREE.TorusGeometry(0.5, 0.08, 6, 14), matrix: M4(0, y, 0, Math.PI / 2), color: '#ffb02a' });
  p.push({ geo: new THREE.TorusGeometry(0.9, 0.2, 8, 12), matrix: M4(0, h, 0.9, 0, 0, 0), color: '#7a7a8a' });
  return p;
}
function mushroom(r) {
  return [{ geo: new THREE.CylinderGeometry(0.15, 0.2, 0.6, 8), matrix: M4(0, 0.3, 0), color: '#fff0d0' }, { geo: new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), matrix: M4(0, 0.55, 0), color: r() < 0.5 ? '#ff4a5a' : '#ffa82a' }];
}
function snowman() {
  return [{ geo: new THREE.SphereGeometry(0.6, 10, 8), matrix: M4(0, 0.55, 0), color: '#ffffff' }, { geo: new THREE.SphereGeometry(0.42, 10, 8), matrix: M4(0, 1.35, 0), color: '#ffffff' }, { geo: new THREE.SphereGeometry(0.3, 10, 8), matrix: M4(0, 1.95, 0), color: '#ffffff' }, { geo: new THREE.ConeGeometry(0.06, 0.3, 5), matrix: M4(0, 1.95, 0.35, Math.PI / 2), color: '#ff8a2a' }, { geo: new THREE.CylinderGeometry(0.25, 0.25, 0.35, 10), matrix: M4(0, 2.3, 0), color: '#2a2a3a' }];
}

export function propSet(themeKey) {
  const r = rng(themeKey.length * 1337);
  const mk = (fn, n) => Array.from({ length: n }, () => mergeColored(fn(r)));
  if (themeKey === 'jungle') return { tall: mk(palm, 3), mid: [...mk((rr) => bush(rr), 3), ...mk(fern, 2)], small: [...mk(fern, 2), ...mk(mushroom, 2), ...mk((rr) => rock(rr, '#9a9aa8', '#7a7a88'), 2)] };
  if (themeKey === 'desert') return { tall: [...mk(cactus, 3), ...mk((rr) => pillar(rr, '#e0b07a'), 2)], mid: [...mk((rr) => rock(rr, '#d89a5a', '#b8783a'), 3), ...mk((rr) => bush(rr, '#9aa83a', '#7a8a2a'), 2)], small: mk((rr) => rock(rr, '#c8884a', '#a86a3a'), 3) };
  if (themeKey === 'ice') return { tall: mk(pine, 4), mid: [...mk((rr) => crystal(rr, '#8ae0ff'), 3), mergeColored(snowman())], small: [...mk((rr) => rock(rr, '#e8f4ff', '#b8d0e8'), 3), ...mk((rr) => crystal(rr, '#bff0ff'), 2)] };
  return { tall: [...mk(deadTree, 2), ...mk(pipe, 3)], mid: [...mk((rr) => crystal(rr, '#ff7a3a'), 3), ...mk((rr) => rock(rr, '#3a2e38', '#2a2028'), 2)], small: mk((rr) => rock(rr, '#4a3a48', '#3a2a38'), 3) };
}

/* Distant backdrop shapes */
export function backdropGeo(themeKey, r) {
  const parts = [];
  if (themeKey === 'jungle') {
    const h = 8 + r() * 14;
    parts.push({ geo: new THREE.ConeGeometry(6 + r() * 6, h, 9, 3), matrix: M4(0, h / 2, 0), color: r() < 0.5 ? '#3a9a5a' : '#4aa86a' });
    parts.push({ geo: new THREE.SphereGeometry(4, 8, 6), matrix: M4(3, 2, 2, 0, 0, 0, 1.4, 0.6, 1), color: '#5ab86a' });
  } else if (themeKey === 'desert') {
    const h = 6 + r() * 10;
    parts.push({ geo: new THREE.CylinderGeometry(4 + r() * 4, 6 + r() * 4, h, 7), matrix: M4(0, h / 2, 0), color: r() < 0.5 ? '#e0a060' : '#d08a50' });
    if (r() < 0.3) parts.push({ geo: new THREE.ConeGeometry(7, 9, 4), matrix: M4(8, 4.5, -4, 0, Math.PI / 4), color: '#e8c080' });
  } else if (themeKey === 'ice') {
    const h = 12 + r() * 16;
    parts.push({ geo: new THREE.ConeGeometry(7 + r() * 5, h, 7, 2), matrix: M4(0, h / 2, 0), color: '#8aa8d0' });
    parts.push({ geo: new THREE.ConeGeometry(4 + r() * 2, h * 0.35, 7), matrix: M4(0, h * 0.83, 0), color: '#ffffff' });
  } else {
    const h = 10 + r() * 14;
    parts.push({ geo: new THREE.ConeGeometry(8 + r() * 4, h, 8, 2), matrix: M4(0, h / 2, 0), color: '#3a2430' });
    parts.push({ geo: new THREE.CylinderGeometry(1.5, 2.2, 1, 8), matrix: M4(0, h, 0), color: '#ff6a1a' });
  }
  return mergeColored(parts);
}

/* Sky dome */
export function makeSky(theme) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(theme.skyTop) }, mid: { value: new THREE.Color(theme.skyMid) }, bot: { value: new THREE.Color(theme.skyBot) }, sunDir: { value: new THREE.Vector3(0.4, 0.5, -0.75).normalize() }, sunCol: { value: new THREE.Color(theme.sun) }, night: { value: theme.night ? 1 : 0 }, linOut: LINEAR_OUT },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 top, mid, bot, sunDir, sunCol; uniform float night, linOut; varying vec3 vP;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float h = vP.y; vec3 c = h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.15, h));
      float s = max(dot(normalize(vP), sunDir), 0.0); c += sunCol * (pow(s, 600.0) * 2.5 + pow(s, 12.0) * 0.25);
      if (night > 0.5) {
        vec3 q = floor(normalize(vP) * 220.0);
        float st = step(0.9965, hash(q)) * smoothstep(0.05, 0.3, h);
        c += vec3(st) * (0.7 + 0.3 * hash(q + 1.0));
        c += sunCol * pow(s, 2000.0) * 1.5; // moon disc
      }
      gl_FragColor = vec4(linOut > 0.5 ? pow(c, vec3(2.2)) * 1.15 : c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

export function cloudGeo(r) {
  const parts = [];
  const n = 4 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) parts.push({ geo: new THREE.IcosahedronGeometry(1.5 + r() * 1.5, 1), matrix: M4((i - n / 2) * 1.6, r() * 0.8, r() * 1.5, 0, 0, 0, 1, 0.75, 1), color: '#ffffff' });
  return mergeColored(parts);
}
