import * as THREE from 'three';
import { clamp, lerp, damp, rng, roundedBox } from './util.js';
import { THEMES, nightTheme, makeTerrainMats, worldUV, crateMaterial, crateGeo, appleGeo, buildHero, buildEnemy, buildBoss, propSet, backdropGeo, makeSky, cloudGeo, charMat, outline } from './art.js';
import { canvasTex } from './util.js';
import { buildLevel, ABILITY_INFO, startEndless, endlessChunk, trialTargets } from './levels.js';
import { sfx, playMusic } from './audio.js';
import { input, rumble } from './input.js';

const GRAV = 40, MAXFALL = 24, RUN = 8.6, JUMP = 15.2, DJUMP = 13.2, HW = 0.36, PH = 1.5;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();

const enemyProto = {};
function makeEnemyMesh(type) {
  if (!enemyProto[type]) {
    const g = buildEnemy(type);
    for (const [k, o] of Object.entries(g.userData.anim)) o.name = k;
    enemyProto[type] = g;
  }
  const c = enemyProto[type].clone(true);
  const anim = {};
  for (const k of Object.keys(enemyProto[type].userData.anim)) anim[k] = c.getObjectByName(k);
  c.userData.anim = anim;
  return c;
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */
class Particles {
  constructor(scene) {
    this.pools = {};
    const mk = (name, geo, mat, n) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color());
      m.frustumCulled = false; m.count = 0;
      scene.add(m);
      this.pools[name] = { mesh: m, list: [], max: n };
    };
    mk('puff', new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 260);
    mk('debris', new THREE.BoxGeometry(0.28, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), 260);
    mk('spark', new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) }), 260); // >1 so sparks bloom
  }
  emit(pool, x, y, z, o = {}) {
    const p = this.pools[pool];
    if (p.list.length >= p.max) p.list.shift();
    p.list.push({
      x, y, z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, life: o.life ?? 0.6, max: o.life ?? 0.6, size: o.size ?? 1,
      grav: o.grav ?? 0, color: new THREE.Color(o.color ?? '#ffffff'), rx: Math.random() * 6, ry: Math.random() * 6, spin: o.spin ?? 6, grow: o.grow ?? false, drag: o.drag ?? 0,
    });
  }
  burst(pool, x, y, z, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (o.speed ?? 4) * (0.4 + Math.random() * 0.8);
      this.emit(pool, x, y, z, { ...o, vx: Math.cos(a) * s, vy: Math.abs(Math.sin(a)) * s * (o.up ?? 1) + (o.lift ?? 0), vz: (Math.random() - 0.5) * s, life: (o.life ?? 0.6) * (0.7 + Math.random() * 0.6), size: (o.size ?? 1) * (0.6 + Math.random() * 0.8), color: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color });
    }
  }
  update(dt) {
    for (const p of Object.values(this.pools)) {
      let n = 0;
      p.list = p.list.filter((q) => (q.life -= dt) > 0);
      for (const q of p.list) {
        q.vy -= q.grav * dt;
        if (q.drag) { q.vx *= 1 - q.drag * dt; q.vy *= 1 - q.drag * dt; q.vz *= 1 - q.drag * dt; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        q.rx += q.spin * dt; q.ry += q.spin * 0.7 * dt;
        const t = q.life / q.max;
        const s = q.size * (q.grow ? (1 - t) * 1.4 + 0.3 : Math.min(1, t * 2.5));
        tmpQ.setFromEuler(tmpE.set(q.rx, q.ry, 0));
        tmpM.compose(tmpV.set(q.x, q.y, q.z), tmpQ, tmpS.set(s, s, s));
        p.mesh.setMatrixAt(n, tmpM);
        p.mesh.setColorAt(n, q.color);
        n++;
      }
      p.mesh.count = n;
      p.mesh.instanceMatrix.needsUpdate = true;
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */
const STEP_SURFACE = { jungle: 'grass', desert: 'sand', ice: 'snow', lava: 'stone' };

export class Game {
  constructor(renderer, events, quality) {
    this.renderer = renderer;
    this.ev = events;
    this.quality = quality;
    this.scene = null;
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 900);
  }

  /**
   * persistent: { lives, apples, abilities[] } ; resume: in-level snapshot or null
   * opts.mode: 'normal' | 'remix' | 'trial' | 'endless' ; opts.theme/opts.seed for endless ; opts.look cosmetics
   */
  load(levelIdx, persistent, resume, opts = {}) {
    this.dispose();
    this.mode = opts.mode || 'normal';
    this.opts = opts;
    if (this.mode === 'endless') {
      const { gen, lv } = startEndless(opts.theme, opts.seed, persistent.abilities);
      this.gen = gen; this.lv = lv; this.levelIdx = -1;
      this.run = { lives: 3, dist: 0, apples: 0, enemies: 0, over: false };
    } else {
      this.levelIdx = levelIdx;
      this.lv = buildLevel(levelIdx, this.mode === 'remix');
      this.run = null;
    }
    const L = (this.meta = this.lv.meta);
    this.theme = this.mode === 'remix' ? nightTheme(THEMES[L.theme], L.theme) : THEMES[L.theme];
    this.persistent = persistent;
    this.time = 0; this.levelTime = resume?.levelTime ?? 0;
    this.shake = 0; this.hitStop = 0;
    this.finished = false; this.paused = false;
    this.levelApples = resume?.levelApples ?? 0;
    this.deaths = resume?.deaths ?? 0;
    this.gemsGot = new Set(resume?.gems ?? []);
    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.Fog(this.theme.fog, this.theme.fogNear, this.theme.fogFar);
    scene.background = new THREE.Color(this.theme.skyMid);
    this.mats = makeTerrainMats(this.theme);
    this.particles = new Particles(scene);
    this.solids = []; this.apples = []; this.crates = []; this.enemies = []; this.springs = []; this.spikes = [];
    this.hazards = []; this.movers = []; this.fallers = []; this.pickups = []; this.chunks = []; this.appleMeshes = [];
    this.totalCrates = 0; this.brokenCrates = 0; this.chunkN = 0;
    this.buildLights();
    this.buildPit();
    this.initShared();
    if (this.mode === 'trial') this.makeClockCrates();
    this.addChunk(this.lv, resume, true);
    if (this.lv.goal) this.buildGoal(this.lv.goal.x, this.lv.goal.y);
    this.buildPlayer(resume);
    if (this.lv.boss) this.buildBoss();
    if (this.theme.night) this.buildNight();
    this.trial = this.mode === 'trial' ? { t: 0, freeze: 0, targets: trialTargets(levelIdx) } : null;
    this.camX = this.player.x; this.camY = this.player.y + 2;
    this.camLook = 0; this.camBase = undefined;
    playMusic(this.lv.boss ? 'boss' : this.theme.music);
    this.hud();
  }

  buildNight() {
    const n = 140, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 12 - 1; pos[i * 3 + 2] = -Math.random() * 12 + 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: this.theme.firefly || '#d8ff6a', size: 0.18, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts.frustumCulled = false; this.scene.add(pts);
    const lamp = new THREE.PointLight(this.theme.lamp || '#ffc070', 22, 13, 1.6); this.scene.add(lamp);
    this.nightFx = { pts, base: pos.slice(), lamp };
  }
  updateNight() {
    const { pts, base, lamp } = this.nightFx, a = pts.geometry.attributes.position, t = this.time;
    for (let i = 0; i < a.count; i++) {
      let x = base[i * 3] + Math.sin(t * 0.7 + i) * 0.8;
      x = ((x - this.camX + 30) % 60 + 60) % 60 - 30 + this.camX; // wrap around the camera
      a.setXYZ(i, x, base[i * 3 + 1] + this.camY - 2 + Math.sin(t * 1.3 + i * 2) * 0.5, base[i * 3 + 2]);
    }
    a.needsUpdate = true;
    pts.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
    lamp.position.set(this.player.x + this.player.face * 0.5, this.player.y + 2.2, 2.5);
  }

  stat(k, n = 1) { if (this.ev.stat) this.ev.stat(k, n); }

  makeClockCrates() {
    // Time Trial: a share of plain crates become clock crates that freeze the timer
    let k = 0;
    for (const c of this.lv.crates) if (c.t === 'basic' || c.t === 'q') { if (k++ % 3 === 0) { c.t = 'clock' + (1 + (k % 3)); } }
  }

  addChunk(ch, resume = null, first = false) {
    const root = new THREE.Group();
    this.scene.add(root);
    this.root = root;
    const tag = { n: this.chunkN++, x1: ch.x1 ?? ch.end ?? 0, root };
    this.chunks.push(tag);
    for (const s of ch.solids) s.ch = tag;
    this.solids.push(...ch.solids);
    this.buildTerrain(ch);
    this.buildDecor(ch, first);
    this.buildEntities(ch, resume, tag);
    this.updateApples(0, true);
  }

  removeChunk(tag) {
    this.scene.remove(tag.root);
    tag.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && o.geometry.userData.disposable) o.geometry.dispose();
    });
    const keep = (o) => o.ch !== tag;
    for (const k of ['solids', 'apples', 'crates', 'enemies', 'springs', 'spikes', 'hazards', 'movers', 'fallers', 'pickups']) this[k] = this[k].filter(keep);
    this.chunks = this.chunks.filter((c) => c !== tag);
  }

  updateEndless() {
    const p = this.player, R = this.run;
    R.dist = Math.max(R.dist, p.x);
    if (p.x > this.gen.x - 90) this.addChunk(endlessChunk(this.gen, R.dist));
    for (const c of this.chunks) if (c.n > 0 && c.x1 < p.x - 120 && c.x1 < this.checkpoint.x - 5) { this.removeChunk(c); break; }
  }

  dispose() {
    if (!this.scene) return;
    this.scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    this.scene = null;
  }

  /* ---------------- world building ---------------- */
  buildLights() {
    const t = this.theme, s = this.scene;
    s.add(new THREE.HemisphereLight(t.hemiSky, t.hemiGround, t.hemiI));
    const sun = (this.sun = new THREE.DirectionalLight(t.sun, t.sunI));
    sun.position.set(8, 18, 12);
    sun.castShadow = this.quality.shadows;
    const ms = this.quality.shadowSize;
    sun.shadow.mapSize.set(ms, ms);
    const c = sun.shadow.camera; c.left = -22; c.right = 22; c.top = 16; c.bottom = -14; c.near = 1; c.far = 60;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    s.add(sun); s.add(sun.target);
    const fill = new THREE.DirectionalLight(t.skyMid, 0.5); fill.position.set(-10, 4, 10); s.add(fill);
    this.sky = makeSky(t); s.add(this.sky);
    if (t.pit === 'lava') { const l = new THREE.PointLight('#ff6a2a', 30, 30, 1.5); this.lavaLight = l; s.add(l); }
  }

  buildTerrain(ch) {
    const { mats } = this;
    for (const s of ch.solids) {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      let mesh;
      if (s.kind === 'ground') {
        mesh = new THREE.Group();
        const body = new THREE.Mesh(worldUV(roundedBox(s.w, s.h, 5, 0.35, 2), 0.22), mats.body);
        body.receiveShadow = true;
        mesh.add(body);
        const capH = 0.5;
        const cap = new THREE.Mesh(worldUV(roundedBox(s.w + 0.3, capH, 5.4, 0.2, 2), 0.3), mats.top);
        cap.position.y = s.h / 2 - capH / 2 + 0.06; cap.receiveShadow = true; cap.castShadow = true;
        mesh.add(cap);
      } else if (s.kind === 'stone') {
        mesh = new THREE.Group();
        const b = new THREE.Mesh(worldUV(roundedBox(s.w, s.h, 3.2, 0.25, 2), 0.3), mats.body); b.receiveShadow = true; b.castShadow = true; mesh.add(b);
        const cap = new THREE.Mesh(worldUV(roundedBox(s.w + 0.2, 0.4, 3.4, 0.15, 2), 0.3), mats.top); cap.position.y = s.h / 2 - 0.15; cap.receiveShadow = true; mesh.add(cap);
      } else if (s.kind === 'plank') {
        mesh = new THREE.Mesh(roundedBox(s.w, s.h, 2.2, 0.06, 1), mats.wood); mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.rotation.z = (Math.random() - 0.5) * 0.04;
      } else if (s.kind === 'metalPlat') {
        mesh = new THREE.Mesh(roundedBox(s.w, s.h, 2.4, 0.1, 1), mats.metal); mesh.castShadow = true; mesh.receiveShadow = true;
      } else if (s.kind === 'iceSheet') {
        s.slippery = true;
        mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.06, 5.2), mats.ice); cy === 0;
      } else continue;
      mesh.position.set(cx, cy, 0);
      this.root.add(mesh);
    }
    if (this.theme.slippery) for (const s of ch.solids) if (s.kind === 'ground' || s.kind === 'stone') s.slippery = 0.5;
  }

  buildPit() {
    const t = this.theme;
    const len = 720;
    const tex = canvasTex(256, (g, s) => {
      g.fillStyle = t.pitColor; g.fillRect(0, 0, s, s);
      g.strokeStyle = t.pit === 'lava' ? 'rgba(255,230,120,.7)' : t.pit === 'sand' ? 'rgba(120,70,20,.3)' : 'rgba(255,255,255,.55)';
      g.lineWidth = t.pit === 'lava' ? 6 : 3;
      for (let i = 0; i < 26; i++) { const x = Math.random() * s, y = Math.random() * s, r = 10 + Math.random() * 30; g.beginPath(); g.ellipse(x, y, r, r * 0.4, Math.random(), 0, Math.PI * 1.3); g.stroke(); }
    });
    tex.repeat.set(len / 12, 25);
    const lava = t.pit === 'lava';
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: t.pit === 'sand' ? 0.95 : 0.15, metalness: 0.05, emissive: lava ? '#ff3a00' : '#000000', emissiveMap: lava ? tex : null, emissiveIntensity: lava ? 1.3 : 0, transparent: !lava && t.pit !== 'sand', opacity: 0.92 });
    const geo = new THREE.PlaneGeometry(len, 300, Math.min(400, Math.floor(len / 3)), 30);
    geo.rotateX(-Math.PI / 2);
    this.pitTime = { value: 0 };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.pitTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wpos = modelMatrix * vec4(transformed, 1.0);
        transformed.y += sin(wpos.x * 0.6 + uTime * 1.7) * 0.12 + cos(wpos.z * 0.5 + uTime * 1.3) * 0.12;`);
    };
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, this.lv.pitY, -100);
    m.receiveShadow = true;
    this.pitMesh = m; this.pitTex = tex;
    this.scene.add(m);
    // deep colour under the surface so gaps read as dangerous
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(len, 300), new THREE.MeshBasicMaterial({ color: t.pitDeep }));
    deep.rotation.x = -Math.PI / 2; deep.position.set(0, this.lv.pitY - 2.5, -100);
    this.scene.add(deep); this.pitDeep = deep;
  }

  buildDecor(ch, first) {
    const props = propSet(this.meta.theme);
    const r = rng((this.levelIdx >= 0 ? this.levelIdx * 31 + 7 : this.opts.seed || 1) + this.chunkN * 977);
    const bx0 = (ch.x0 ?? -14) - (first ? 80 : 0), bx1 = (ch.x1 ?? this.lv.end) + (this.mode === 'endless' ? 0 : 80);
    const buckets = new Map();
    const put = (geo, x, y, z, s, ry = r() * 6) => {
      if (!buckets.has(geo)) buckets.set(geo, []);
      tmpQ.setFromEuler(tmpE.set(0, ry, 0));
      buckets.get(geo).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), tmpQ.clone(), new THREE.Vector3(s, s * (0.85 + r() * 0.3), s)));
    };
    const mats = this.mats;
    for (const d of ch.decor) {
      if (d.bridge) {
        const rope = new THREE.MeshStandardMaterial({ color: '#d8b070', roughness: 0.9 });
        for (const z of [-1.05, 1.05]) {
          for (const px of [d.x0, d.x1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.6, 7), mats.wood); post.position.set(px, d.y + 0.4, z); post.castShadow = true; this.root.add(post); }
          const len = d.x1 - d.x0;
          const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(d.x0, d.y + 1.1, z), new THREE.Vector3((d.x0 + d.x1) / 2, d.y + 0.5, z), new THREE.Vector3(d.x1, d.y + 1.1, z));
          const tg = new THREE.TubeGeometry(curve, Math.ceil(len), 0.05, 5); tg.userData.disposable = true; const tube = new THREE.Mesh(tg, rope); this.root.add(tube);
        }
        if (d.floating) {
          // vine/chain hanging above floating bridges
          for (const px of [d.x0 + 0.3, d.x1 - 0.3]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 12, 5), rope); v.position.set(px, d.y + 6, -0.8); this.root.add(v); }
        }
        continue;
      }
      const w = d.x1 - d.x0;
      // background terrain shelf behind the play lane
      const shelfH = 1.2 + r() * 2.4;
      const shelf = new THREE.Mesh(worldUV(roundedBox(w + 2, 14 + shelfH, 10, 0.6, 2), 0.2), mats.body);
      shelf.position.set(d.x0 + w / 2, d.y - 7 + shelfH / 2 - 0.4, -7.4); shelf.receiveShadow = true; this.root.add(shelf);
      const shelfCap = new THREE.Mesh(worldUV(roundedBox(w + 2.3, 0.5, 10.3, 0.22, 2), 0.25), mats.top);
      shelfCap.position.set(d.x0 + w / 2, d.y + shelfH - 0.4 + 0.1, -7.4); shelfCap.receiveShadow = true; this.root.add(shelfCap);
      const sy = d.y + shelfH - 0.15;
      for (let x = d.x0 + r() * 3; x < d.x1; x += 2.8 + r() * 4) put(r.pick(props.tall), x, sy, -5 - r() * 6, 0.8 + r() * 0.5);
      for (let x = d.x0 + r() * 2; x < d.x1; x += 2 + r() * 3) put(r.pick(props.mid), x, sy, -2.9 - r() * 1.5, 0.7 + r() * 0.5);
      for (let x = d.x0 + 0.5; x < d.x1 - 0.5; x += 2.5 + r() * 4) put(r.pick(props.small), x, d.y + 0.05, -1.9 - r() * 0.4, 0.45 + r() * 0.3);
      if (!d.arena) for (let x = d.x0 + 0.5; x < d.x1 - 0.5; x += 4 + r() * 6) put(r.pick(props.small), x, d.y + 0.05, 2.25, 0.4 + r() * 0.25);
      else for (let x = d.x0; x < d.x1; x += 6) put(r.pick(props.tall), x, sy, -6 - r() * 5, 1 + r() * 0.4);
    }
    // distant backdrop
    const bgGeos = Array.from({ length: 4 }, () => backdropGeo(this.meta.theme, r));
    for (let x = bx0; x < bx1; x += 14 + r() * 18) put(r.pick(bgGeos), x, this.lv.pitY - 1, -45 - r() * 55, 0.9 + r() * 0.9);
    const cGeos = Array.from({ length: 3 }, () => cloudGeo(r));
    this.clouds = [];
    for (let x = bx0; x < bx1; x += 18 + r() * 26) put(r.pick(cGeos), x, 18 + r() * 14, -70 - r() * 60, 1 + r() * 1.5, 0);
    const glow = this.meta.theme === 'lava';
    for (const [geo, list] of buckets) {
      const isCloud = cGeos.includes(geo);
      const mat = isCloud ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: glow ? '#3a1010' : '#8aa0b8', emissiveIntensity: 0.35 }) : glow && props.mid.includes(geo) ? mats.vcGlow : mats.vc;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = !isCloud && !bgGeos.includes(geo);
      im.receiveShadow = !isCloud;
      im.computeBoundingSphere();
      this.root.add(im);
    }
  }

  buildEntities(lv, resume, tag) {
    const sc = this.root;
    const dead = new Set(resume?.crates ?? []), eaten = new Set(resume?.apples ?? []), killed = new Set(resume?.enemies ?? []);
    const add = (arr, list) => { for (const o of list) { o.ch = tag; arr.push(o); } };
    // apples (instanced)
    const am = new THREE.InstancedMesh(appleGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#5a1008', emissiveIntensity: 0.25 }), lv.apples.length || 1);
    am.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    am.castShadow = true; am.frustumCulled = false;
    sc.add(am); this.appleMeshes.push(am);
    const ab = this.apples.length;
    add(this.apples, lv.apples.map((a, i) => ({ ...a, i, gi: ab + i, m: am, alive: !eaten.has(ab + i), ph: (ab + i) * 0.7 })));
    for (let i = lv.apples.length; i < am.count; i++) am.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    // crates
    const cb = this.crates.length;
    const newCrates = lv.crates.map((c, li) => {
      const i = cb + li;
      const mesh = new THREE.Mesh(crateGeo(), crateMaterial(c.t));
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.position.set(c.x, c.y + 0.5, 0);
      const alive = !dead.has(i) || c.t === 'iron';
      mesh.visible = alive; sc.add(mesh);
      return { ...c, i, mesh, alive, vy: 0, fuse: -1, bounces: 0 };
    });
    add(this.crates, newCrates);
    this.totalCrates += newCrates.filter((c) => c.t !== 'iron').length;
    this.brokenCrates += newCrates.filter((c) => !c.alive && c.t !== 'iron').length;
    // enemies
    const eb = this.enemies.length;
    add(this.enemies, lv.enemies.map((e, li) => {
      const i = eb + li;
      const mesh = makeEnemyMesh(e.t);
      mesh.position.set(e.x, e.y, 0);
      sc.add(mesh);
      const alive = !killed.has(i);
      mesh.visible = alive;
      return { ...e, i, mesh, alive, dir: -1, t0: Math.random() * 10, baseY: e.y, vy: 0, cool: 1 + Math.random() * 2, hop: 0, deathT: 0 };
    }));
    // springs (bouncy mushrooms / drums)
    add(this.springs, lv.springs.map((s) => {
      const g = new THREE.Group();
      const cap = this.meta.theme === 'lava' || this.meta.theme === 'ice' ? '#3ad8ff' : '#ff4a8a';
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.6, 10), charMat('#fff0d8')));
      g.children[0].position.y = 0.3;
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), charMat(cap));
      top.position.y = 0.5; top.scale.y = 0.7; g.add(top);
      for (let i = 0; i < 5; i++) { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), charMat('#ffffff')); const a = (i / 5) * Math.PI * 2; dot.position.set(Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5); g.add(dot); }
      outline(g, 0.03);
      g.position.set(s.x, s.y, 0);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      sc.add(g);
      return { ...s, mesh: g, top, squash: 0 };
    }));
    // spikes
    add(this.spikes, lv.spikes.map((s) => {
      const g = new THREE.Group();
      const m = charMat(this.meta.theme === 'lava' ? '#5a5a6a' : this.meta.theme === 'ice' ? '#bfeaff' : '#e8e0d0', { metal: 0.4, rough: 0.3 });
      const cone = new THREE.ConeGeometry(0.22, 0.75, 6);
      for (let x = 0.25; x < s.w; x += 0.5) for (const z of [-1.4, -0.7, 0, 0.7, 1.4]) { const c = new THREE.Mesh(cone, m); c.position.set(x + (z % 1.4 ? 0.12 : 0), 0.37, z); c.castShadow = true; g.add(c); }
      const base = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.1, 3.4), charMat('#5a4a3a')); base.position.set(s.w / 2, 0.05, 0); g.add(base);
      g.position.set(s.x, s.y, 0); sc.add(g);
      return { ...s, mesh: g };
    }));
    // timed hazards
    add(this.hazards, lv.hazards.map((h) => {
      const g = new THREE.Group(); g.position.set(h.x + h.w / 2, h.y, 0);
      let anim;
      if (h.t === 'jet') {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 0.3, 12), charMat('#2a2a34', { metal: 0.6 })); vent.position.y = 0.15; g.add(vent);
        const fire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 4, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
        fire.position.y = 2.2; g.add(fire);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4b0', transparent: true, opacity: 0.9, depthWrite: false }));
        core.position.y = 2; g.add(core);
        anim = { fire, core };
      } else if (h.t === 'stake') {
        const m = charMat('#e8d8b0'); const pad = new THREE.Mesh(new THREE.BoxGeometry(h.w, 0.12, 2.4), charMat('#6a5038')); pad.position.y = 0.06; g.add(pad);
        const spikes = new THREE.Group(); g.add(spikes);
        for (let x = -h.w / 2 + 0.2; x < h.w / 2; x += 0.4) for (const z of [-0.8, 0, 0.8]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 6), m); c.position.set(x, 0.55, z); c.castShadow = true; spikes.add(c); }
        anim = { spikes };
      } else {
        const ice = charMat('#cff2ff', { rough: 0.1, rim: 0.9, rimColor: '#ffffff' });
        const holder = new THREE.Mesh(roundedBox(2, 0.6, 2, 0.2), charMat('#e8f4ff')); holder.position.y = h.top - h.y; g.add(holder);
        const ic = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 8), ice); ic.rotation.x = Math.PI; ic.castShadow = true; g.add(ic);
        const mark = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: '#203050', transparent: true, opacity: 0.3, depthWrite: false })); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.06; g.add(mark);
        anim = { ic, mark };
      }
      sc.add(g);
      return { ...h, mesh: g, anim, active: false };
    }));
    // movers & fallers
    add(this.movers, lv.movers.map((m) => {
      const mesh = new THREE.Group();
      const body = new THREE.Mesh(roundedBox(m.w, m.h, 2.4, 0.12, 2), m.kind === 'metal' ? this.mats.metal : this.mats.wood); body.castShadow = true; body.receiveShadow = true; mesh.add(body);
      body.position.y = -m.h / 2;
      if (m.kind === 'metal') { const glowM = new THREE.Mesh(new THREE.BoxGeometry(m.w * 0.8, 0.1, 2.5), new THREE.MeshBasicMaterial({ color: '#3ad8ff' })); glowM.position.y = -m.h / 2; mesh.add(glowM); }
      else { const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 5), this.mats.vc); leaf.visible = false; mesh.add(leaf); }
      sc.add(mesh);
      return { ...m, mesh, cx: m.x, cy: m.y, dx: 0, dy: 0, oneway: true };
    }));
    add(this.fallers, lv.fallers.map((f) => {
      const mesh = new THREE.Mesh(worldUV(roundedBox(f.w, 0.7, 2.4, 0.15, 2), 0.4), this.mats.body); mesh.castShadow = true; mesh.receiveShadow = true;
      const cap = new THREE.Mesh(worldUV(roundedBox(f.w + 0.1, 0.25, 2.5, 0.1, 1), 0.4), this.mats.top); cap.position.y = 0.3; mesh.add(cap);
      mesh.position.set(f.x + f.w / 2, f.y - 0.35, 0);
      sc.add(mesh);
      return { ...f, mesh, cy: f.y, timer: -1, vy: 0, falling: false, respawn: 0, oneway: true, cx: f.x + f.w / 2 };
    }));
    // pickups
    add(this.pickups, lv.pickups.map((p) => {
      if (p.t === 'gem' && this.gemsGot.has('hidden')) return null;
      if (p.t !== 'gem' && this.persistent.abilities.includes(p.t)) return null;
      const g = new THREE.Group();
      if (p.t === 'gem') {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), charMat('#ff4ad8', { rough: 0.1, metal: 0.3, emissive: '#e01ab8', ei: 2.2, rim: 1 }));
        gem.scale.y = 1.4; g.add(gem);
      } else {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.7, 12), charMat('#e8d8b0')); ped.position.y = -0.85; g.add(ped);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffe86a', emissive: '#ffb01a', emissiveIntensity: 2, transparent: true, opacity: 0.5 }));
        g.add(orb);
        g.add(this.abilityIcon(p.t));
      }
      g.position.set(p.x, p.y, 0);
      sc.add(g);
      return { ...p, mesh: g, alive: true };
    }).filter(Boolean));
  }

  initShared() {
    this.boomMesh = this.makeBoomerangMesh(); this.boomMesh.visible = false; this.scene.add(this.boomMesh);
    this.boom = null;
    this.projectiles = [];
    this.explosions = [];
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 2; this.scene.add(this.blob);
  }

  abilityIcon(t) {
    const g = new THREE.Group();
    if (t === 'djump') { for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), charMat('#ffffff')); w.scale.set(1.2, 0.3, 0.6); w.position.set(s * 0.25, 0.05, 0.1); w.rotation.z = s * 0.5; g.add(w); } const b = new THREE.Mesh(roundedBox(0.35, 0.3, 0.5, 0.1), charMat('#2a7af0')); g.add(b); }
    if (t === 'boomerang') { const b = this.makeBoomerangMesh(); b.scale.setScalar(1.1); g.add(b); }
    if (t === 'slam') { const f = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 8), charMat('#ff6a2a')); f.rotation.x = Math.PI; g.add(f); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 6, 16), charMat('#ffd23a')); r2.rotation.x = Math.PI / 2; r2.position.y = -0.35; g.add(r2); }
    if (t === 'glide') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 12, 1, true), charMat('#bff8ff')); c.rotation.x = Math.PI; g.add(c); }
    return g;
  }

  makeBoomerangMesh() {
    const g = new THREE.Group();
    const wood = charMat('#e89a3a'), stripe = charMat('#3ad8c8');
    const arm = new THREE.TorusGeometry(0.32, 0.075, 6, 14, Math.PI * 0.85);
    const a = new THREE.Mesh(arm, wood); a.scale.set(1, 1, 0.5); g.add(a);
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 6, Math.PI * 0.18), stripe); s.rotation.z = Math.PI * 0.33; s.scale.set(1.01, 1.01, 0.55); g.add(s);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    outline(g, 0.02);
    return g;
  }

  buildGoal(x, y) {
    const g = new THREE.Group(); g.position.set(x, y, 0);
    const stone = charMat('#e8dcc0'), gold = charMat('#ffd23a', { metal: 0.6, rough: 0.3 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.6, 16), stone); base.position.y = 0.3; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 8, 32), gold); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; g.add(ring);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: '#7af8ff', emissive: '#2ac8ff', emissiveIntensity: 2.4, roughness: 0.1, metalness: 0.3 }));
    crystal.scale.y = 1.5; crystal.position.y = 2.6; crystal.castShadow = true; g.add(crystal);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#bff8ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 7; g.add(beam);
    const light = new THREE.PointLight('#7af8ff', 15, 10); light.position.y = 2.6; g.add(light);
    this.scene.add(g);
    this.goal = { x, y, mesh: g, crystal, beam };
  }

  buildPlayer(resume) {
    const hero = buildHero(this.opts.look);
    this.hero = hero;
    hero.root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) o.castShadow = true; });
    this.scene.add(hero.root);
    const cp = resume?.checkpoint ?? { x: this.lv.start.x, y: this.lv.start.y };
    this.checkpoint = { ...cp };
    this.player = {
      x: cp.x, y: cp.y + 0.05, vx: 0, vy: 0, face: 1, grounded: false, ground: null, coyote: 0, jbuf: 0, jumps: 0,
      spinT: 0, spinCD: 0, airSpun: false, slam: false, glide: false, inv: 0, dead: false, deadT: 0, deathKind: '',
      shield: 0, speedT: 0, magnetT: 0, starT: 0, runPh: 0, squash: 0, landT: 0, turn: Math.PI / 2, rotY: 0, spinRot: 0, prevY: 0, onIce: 0, sink: 0,
    };
  }

  buildBoss() {
    const kind = this.lv.boss;
    const mesh = buildBoss(kind);
    mesh.traverse((o) => { if (o.isMesh && !o.userData.noOutline) o.castShadow = true; });
    this.scene.add(mesh);
    const hp = { crab: 3, scarab: 4, walrus: 4, mech: 6 }[kind] + (this.lv.remix ? 2 : 0);
    const names = { crab: 'KING PINCHER', scarab: 'SCARABUS', walrus: 'BRRRUTUS', mech: 'DR. VEXLEY' };
    this.boss = { kind, mesh, parts: mesh.userData.parts, x: 28, y: kind === 'scarab' ? 6 : kind === 'mech' ? 5 : 0, vx: 0, vy: 0, hp, max: hp, state: 'intro', t: 0, vuln: false, iframes: 0, face: -1, count: 0, name: (this.lv.remix ? 'NIGHTMARE ' : '') + names[kind], defeated: false, flash: 0 };
    this.boss.w = this.boss.parts.hitbox.w; this.boss.h = this.boss.parts.hitbox.h;
    mesh.position.set(this.boss.x, this.boss.y, 0);
    this.ev.boss && this.ev.boss({ name: this.boss.name, hp, max: hp });
  }

  /* ---------------- helpers ---------------- */
  hud() {
    const p = this.player;
    this.ev.hud({
      apples: this.persistent.apples, lives: this.persistent.lives, crates: this.brokenCrates, total: this.totalCrates,
      shield: p.shield, speed: p.speedT, magnet: p.magnetT, star: p.starT, gems: this.gemsGot.size,
      mode: this.mode, runLives: this.run ? this.run.lives : 0, dist: this.run ? Math.floor(this.run.dist) : 0,
      trial: this.trial ? this.trial.t : 0, freeze: this.trial ? this.trial.freeze : 0,
    });
  }

  addApples(n, x, y) {
    this.persistent.apples += n; this.levelApples += n; this.stat('apples', n);
    if (this.run) this.run.apples += n;
    while (this.persistent.apples >= 100) { this.persistent.apples -= 100; this.gainLife(x, y); }
    this.hud();
  }
  gainLife(x, y) {
    this.persistent.lives = Math.min(99, this.persistent.lives + 1);
    sfx.life(); this.ev.toast('+1 LIFE');
    if (x !== undefined) this.particles.burst('spark', x, y + 1, 0, 16, { color: ['#ff4a6a', '#ffd23a'], speed: 6, life: 0.8 });
    this.hud();
  }

  solidsAt() {
    // all collision boxes as {x,y,w,h,oneway,ref}
    return this._solidCache;
  }

  collectSolids() {
    const list = [];
    const px = this.player.x;
    for (const s of this.solids) if (s.x < px + 14 && s.x + s.w > px - 14) list.push(s);
    for (const c of this.crates) if (c.alive && Math.abs(c.x - px) < 14) { c.cx = c.x - 0.5; list.push({ x: c.x - 0.5, y: c.y, w: 1, h: 1, crate: c }); }
    for (const m of this.movers) list.push({ x: m.cx - m.w / 2, y: m.cy - m.h, w: m.w, h: m.h, oneway: true, mover: m });
    for (const f of this.fallers) if (f.respawn <= 0) list.push({ x: f.x, y: f.cy - 0.7, w: f.w, h: 0.7, oneway: true, faller: f });
    this._solidCache = list;
    return list;
  }

  groundBelow(x, y) {
    let best = -Infinity;
    for (const s of this._solidCache) {
      if (x > s.x - 0.1 && x < s.x + s.w + 0.1) { const top = s.y + s.h; if (top <= y + 0.1 && top > best) best = top; }
    }
    return best;
  }

  /* ---------------- update ---------------- */
  update(dt) {
    if (!this.scene || this.paused) return;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.1; }
    this.time += dt;
    if (!this.finished) this.levelTime += dt;
    if (this.trial && !this.finished) {
      if (this.trial.freeze > 0) this.trial.freeze = Math.max(0, this.trial.freeze - dt); else this.trial.t += dt;
      this.ev.timer && this.ev.timer(this.trial.t, this.trial.freeze);
    }
    if (this.run && !this.run.over) { this.updateEndless(); this.ev.timer && this.ev.timer(0, 0, Math.floor(this.run.dist)); }
    this.pitTime.value = this.time;
    this.pitTex.offset.x = this.time * 0.02; this.pitTex.offset.y = this.time * (this.theme.pit === 'lava' ? 0.01 : 0.03);

    this.updateMovers(dt);
    this.collectSolids();
    const pl = this.player;
    if (pl.dead) this.updateDeath(dt);
    else {
      // ride moving / falling platforms
      if (pl.grounded && pl.ground && pl.ground.mover) { pl.x += pl.ground.mover.dx; pl.y = pl.ground.mover.cy; }
      else if (pl.grounded && pl.ground && pl.ground.faller && pl.ground.faller.falling) pl.y = pl.ground.faller.cy;
      const steps = Math.ceil(dt / (1 / 120));
      const sdt = dt / steps;
      for (let i = 0; i < steps; i++) this.updatePlayer(sdt, i === 0);
    }
    this.collectSolids();
    this.updateCrates(dt);
    this.updateEnemies(dt);
    this.updateHazards(dt);
    this.updateBoomerang(dt);
    this.updateProjectiles(dt);
    if (this.boss) this.updateBoss(dt);
    this.updatePickups(dt);
    this.updateApples(dt);
    this.updateHero(dt);
    this.particles.update(dt);
    this.updateCamera(dt);
  }

  updateMovers(dt) {
    for (const m of this.movers) {
      const t = this.time * (Math.PI * 2) / m.period + m.phase;
      const nx = m.x + Math.sin(t) * m.ax, ny = m.y + Math.sin(t) * m.ay;
      m.dx = nx - m.cx; m.dy = ny - m.cy; m.cx = nx; m.cy = ny;
      m.mesh.position.set(nx, ny, 0);
    }
    for (const f of this.fallers) {
      if (f.respawn > 0) {
        f.respawn -= dt;
        if (f.respawn <= 0) { f.cy = f.y; f.falling = false; f.timer = -1; f.vy = 0; f.mesh.visible = true; f.mesh.scale.setScalar(0.01); }
        continue;
      }
      f.mesh.scale.lerp(tmpV.set(1, 1, 1), 1 - Math.exp(-10 * dt));
      if (f.timer >= 0 && !f.falling) { f.timer += dt; if (f.timer > 0.45) { f.falling = true; sfx.thud(); } }
      let shakeX = 0;
      if (f.timer >= 0 && !f.falling) shakeX = Math.sin(this.time * 70) * 0.06;
      if (f.falling) { f.vy -= GRAV * 0.8 * dt; f.cy += f.vy * dt; if (f.cy < this.lv.pitY - 6) { f.respawn = 3; f.mesh.visible = false; } }
      f.dy = f.falling ? f.vy * dt : 0;
      f.mesh.position.set(f.x + f.w / 2 + shakeX, f.cy - 0.35, 0);
    }
  }

  updatePlayer(dt, first) {
    const p = this.player, ab = this.persistent.abilities;
    if (p.dead) return;
    if (this.finished) { p.vx = damp(p.vx, 0, 8, dt); p.vy -= GRAV * dt; this.movePlayer(dt); return; }
    const ax = input.axis;
    p.inv = Math.max(0, p.inv - dt); p.spinCD = Math.max(0, p.spinCD - dt);
    p.speedT = Math.max(0, p.speedT - dt); p.magnetT = Math.max(0, p.magnetT - dt);
    if (p.starT > 0) { p.starT = Math.max(0, p.starT - dt); if (p.starT === 0) { p.shield = Math.min(p.shield, 2); this.hud(); } }
    p.coyote -= dt; p.jbuf -= dt;
    if (first) {
      if (input.pressed.jump) p.jbuf = 0.13;
      if (input.pressed.spin) this.trySpin();
      if (input.pressed.throw) this.tryThrow();
      if (input.pressed.slam || (input.pressed.down && !p.grounded && input.held.spin)) this.trySlam();
    }

    // horizontal
    const slippery = p.grounded && p.ground && p.ground.slippery;
    const maxV = RUN * (p.speedT > 0 ? 1.45 : 1) * (p.slam ? 0 : 1);
    const target = ax * maxV;
    let acc = p.grounded ? (slippery === true ? 12 : slippery ? 32 : 70) : 42;
    if (Math.abs(target) < 0.01 && p.grounded) acc = slippery === true ? 3.5 : slippery ? 16 : 60;
    p.vx = p.vx + clamp(target - p.vx, -acc * dt, acc * dt);
    if (ax > 0.15) p.face = 1; else if (ax < -0.15) p.face = -1;

    // jumping
    if (p.grounded) { p.coyote = 0.1; p.jumps = 0; p.airSpun = false; }
    if (p.jbuf > 0) {
      if (p.coyote > 0) {
        p.vy = JUMP; p.grounded = false; p.coyote = 0; p.jbuf = 0; p.jumps = 1; p.squash = -0.25; p.ground = null;
        sfx.jump(); this.dust(p.x, p.y, 5);
      } else if (ab.includes('djump') && p.jumps < 2 && !p.slam) {
        p.vy = DJUMP; p.jbuf = 0; p.jumps = 2; p.squash = -0.2;
        sfx.djump();
        this.particles.burst('puff', p.x, p.y + 0.2, 0, 8, { color: '#ffffff', speed: 3, life: 0.4, size: 0.5, up: -0.4 });
      }
    }
    if (!input.held.jump && p.vy > 4 && p.jumps > 0 && !p.springing) p.vy *= 0.86 ** (dt * 120) ;
    // gravity / glide / spin hover
    p.glide = false;
    if (!p.grounded) {
      let g = GRAV;
      if (p.slam) { p.vy = -28; }
      else {
        p.vy -= g * dt;
        if (ab.includes('glide') && input.held.spin && p.vy < 0 && !p.slam) { p.glide = true; p.vy = Math.max(p.vy, -2.6); p.vx = clamp(p.vx, -RUN * 1.05, RUN * 1.05); }
      }
      p.vy = Math.max(p.vy, -MAXFALL);
    }
    if (p.spinT > 0) p.spinT -= dt;
    this.movePlayer(dt);

    // kill plane
    if (p.y < this.lv.pitY - 0.6) this.killPlayer(this.theme.pit === 'lava' ? 'burn' : 'fall');
  }

  movePlayer(dt) {
    const p = this.player;
    const solids = this._solidCache;
    // X
    p.x += p.vx * dt;
    if (this.lv.arena) p.x = clamp(p.x, this.lv.arena.x0 + HW, this.lv.arena.x1 - HW);
    for (const s of solids) {
      if (s.oneway) continue;
      if (p.x + HW > s.x && p.x - HW < s.x + s.w && p.y < s.y + s.h - 0.02 && p.y + PH > s.y + 0.02) {
        if (p.x < s.x + s.w / 2) p.x = s.x - HW; else p.x = s.x + s.w + HW;
        if (s.crate && (p.spinT > 0 || s.crate.t === 'check')) this.hitCrate(s.crate, 'spin');
        p.vx = 0;
      }
    }
    // Y
    const prevY = p.y;
    p.y += p.vy * dt;
    const wasGrounded = p.grounded;
    p.grounded = false;
    let landed = null;
    for (const s of solids) {
      if (p.x + HW <= s.x || p.x - HW >= s.x + s.w) continue;
      const top = s.y + s.h;
      if (p.vy <= 0 && prevY >= top - 0.05 - (s.mover ? Math.abs(s.mover.dy) + 0.05 : 0) - (s.faller ? 0.1 : 0) && p.y < top) {
        if (!landed || top >= landed.y + landed.h) landed = s;
      } else if (!s.oneway && p.vy > 0 && prevY + PH <= s.y + 0.05 && p.y + PH > s.y) {
        p.y = s.y - PH; p.vy = 0;
        if (s.crate) this.hitCrate(s.crate, 'head');
        else sfx.land();
      }
    }
    if (landed) {
      const s = landed;
      if (s.crate && this.crateLand(s.crate)) return;
      p.y = s.y + s.h;
      if (!wasGrounded) this.onLand(p.vy);
      p.vy = 0; p.grounded = true; p.ground = s; p.springing = false;
      if (s.faller && s.faller.timer < 0) s.faller.timer = 0;
    } else if (wasGrounded && p.ground && (p.ground.mover || p.ground.faller) && p.vy <= 0) {
      // stick to moving platforms going down
      const g = p.ground, top = g.mover ? g.mover.cy : g.faller.cy;
      const xIn = p.x + HW > (g.mover ? g.mover.cx - g.mover.w / 2 : g.faller.x) && p.x - HW < (g.mover ? g.mover.cx + g.mover.w / 2 : g.faller.x + g.faller.w);
      if (xIn && p.y - top < 0.6 && p.y >= top - 0.6) { p.y = top; p.vy = 0; p.grounded = true; }
    }
    if (!p.grounded && !landed) p.ground = null;
  }

  onLand(vy) {
    const p = this.player;
    if (p.slam) {
      p.slam = false;
      sfx.slam(); this.shake = 0.45; rumble(0.8, 200);
      this.particles.burst('puff', p.x, p.y + 0.2, 0, 18, { color: '#e8dcc8', speed: 7, life: 0.6, size: 0.8, up: 0.3 });
      this.shockRing(p.x, p.y);
      for (const c of this.crates) if (c.alive && Math.abs(c.x - p.x) < 2.2 && Math.abs(c.y - p.y) < 1.6) this.hitCrate(c, 'slam');
      for (const e of this.enemies) if (e.alive && Math.abs(e.x - p.x) < 2.6 && Math.abs(e.y - p.y) < 2) { this.stat('slamKills'); this.killEnemy(e, p.x); }
      if (this.boss) this.bossContactCheck(true);
    } else if (vy < -8) { sfx.land(); this.dust(p.x, p.y, 6); }
    p.squash = clamp(-vy / 40, 0.1, 0.45);
  }

  shockRing(x, y) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.12, 6, 24), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0.9 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.15, 0); this.scene.add(ring);
    this.explosions.push({ mesh: ring, t: 0, max: 0.35, grow: 6, fade: true });
  }

  dust(x, y, n) { this.particles.burst('puff', x, y + 0.1, 0, n, { color: this.theme.pit === 'lava' ? '#6a5a60' : this.theme.pit === 'icewater' ? '#ffffff' : '#e8d8b8', speed: 2.5, life: 0.45, size: 0.45, up: 0.4 }); }

  trySpin() {
    const p = this.player;
    if (p.spinCD > 0 || p.dead) return;
    this.stat('spins');
    p.spinT = 0.42; p.spinCD = 0.58;
    sfx.spin();
    if (!p.grounded && !p.airSpun) { p.airSpun = true; if (p.vy < 2) p.vy = 2.5; }
  }
  tryThrow() {
    const p = this.player;
    if (!this.persistent.abilities.includes('boomerang') || this.boom || p.dead) return;
    this.boom = { x: p.x + p.face * 0.5, y: p.y + 0.95, vx: p.face * 19, t: 0, out: true, rot: 0, hit: new Set() };
    this.boomMesh.visible = true; sfx.boomerang();
    p.throwT = 0.25;
  }
  trySlam() {
    const p = this.player;
    if (!this.persistent.abilities.includes('slam') || p.grounded || p.slam || p.dead) return;
    p.slam = true; p.vx = 0; p.vy = 6; p.spinT = 0;
    sfx.spin();
  }

  crateLand(c) {
    // returns true if the landing was consumed (bounce)
    const p = this.player;
    if (p.slam) { this.hitCrate(c, 'slam'); return true; }
    const bounceV = input.held.jump ? 15.5 : 11.5;
    if (c.t === 'iron' || c.t === 'steel' || c.t === 'check' && false) return false;
    if (c.t === 'bounce') {
      p.y = c.y + 1; p.vy = 19; p.jumps = 1; p.springing = true; p.grounded = false; sfx.bounce(); p.squash = -0.3;
      c.mesh.scale.set(1.2, 0.7, 1.2); c.bounces++;
      this.addApples(1, c.x, c.y); sfx.apple();
      if (c.bounces >= 6) this.hitCrate(c, 'jump');
      return true;
    }
    if (c.t === 'boom') {
      p.y = c.y + 1; p.vy = bounceV; p.jumps = 1; p.grounded = false;
      if (c.fuse < 0) { c.fuse = 3; sfx.beep(); }
      return true;
    }
    if (c.t === 'volt') { this.explodeCrate(c); return true; }
    p.y = c.y + 1; p.vy = bounceV; p.jumps = 1; p.grounded = false; p.airSpun = false;
    this.hitCrate(c, 'jump');
    return true;
  }

  hitCrate(c, how) {
    if (!c.alive) return;
    if (c.t === 'iron') return;
    if (c.t === 'steel' && how !== 'slam' && how !== 'blast') return;
    if (c.t === 'boom' || c.t === 'volt') {
      if (how === 'head' && c.t === 'boom') { if (c.fuse < 0) { c.fuse = 3; sfx.beep(); } return; }
      this.explodeCrate(c); return;
    }
    c.alive = false; c.mesh.visible = false;
    this.brokenCrates++; this.stat('crates');
    sfx.crate(); rumble(0.25, 60);
    const wood = ['#c98a46', '#a86a30', '#e0a860'];
    this.particles.burst('debris', c.x, c.y + 0.5, 0, 10, { color: c.t === 'steel' ? ['#8a96a8', '#c0c8d4'] : wood, speed: 7, life: 0.9, size: 1.3, grav: 30, up: 1.2, lift: 3, spin: 12 });
    this.particles.burst('puff', c.x, c.y + 0.5, 0, 5, { color: '#f0e0c0', speed: 2, life: 0.4, size: 0.6 });
    const p = this.player;
    switch (c.t) {
      case 'basic': this.spawnAppleBurst(c, 1 + Math.floor(Math.random() * 3)); break;
      case 'q': if (Math.random() < 0.4) this.spawnPower(c); else this.spawnAppleBurst(c, 6); break;
      case 'power': this.spawnPower(c, true); break;
      case 'life': this.gainLife(c.x, c.y); break;
      case 'bounce': this.spawnAppleBurst(c, 3); break;
      case 'steel': this.spawnAppleBurst(c, 10); break;
      case 'clock1': case 'clock2': case 'clock3': {
        const sec = +c.t.slice(5);
        if (this.trial) this.trial.freeze += sec;
        sfx.checkpoint(); this.ev.toast('TIME FROZEN +' + sec + 's');
        this.particles.burst('spark', c.x, c.y + 1, 0, 14, { color: ['#ffd23a', '#ffffff'], speed: 5, life: 0.6 });
        break;
      }
      case 'check':
        this.stat('checkpoints');
        this.checkpoint = { x: c.x, y: c.y };
        sfx.checkpoint(); this.ev.toast('CHECKPOINT'); this.ev.checkpoint && this.ev.checkpoint();
        this.particles.burst('spark', c.x, c.y + 1, 0, 24, { color: ['#4ad8ff', '#ffffff', '#ffe14a'], speed: 7, life: 0.9, lift: 3 });
        break;
    }
    // crates above fall
    for (const o of this.crates) if (o.alive && Math.abs(o.x - c.x) < 0.5 && o.y > c.y) o.falling = true;
    if (p.ground && p.ground.crate === c) { p.grounded = false; p.ground = null; }
    this.hud();
  }

  spawnAppleBurst(c, n) {
    for (let i = 0; i < n; i++) setTimeout(() => { if (!this.scene) return; sfx.apple(); this.particles.emit('spark', c.x, c.y + 0.6, 0, { vx: (Math.random() - 0.5) * 4, vy: 6 + Math.random() * 3, grav: 20, color: '#ff3a2a', life: 0.5, size: 1.4 }); }, i * 60);
    this.addApples(n, c.x, c.y);
  }

  spawnPower(c, rare) {
    const r = Math.random();
    const p = this.player;
    let kind;
    if (rare) kind = r < 0.35 ? 'shield' : r < 0.55 ? 'speed' : r < 0.8 ? 'magnet' : 'star';
    else kind = r < 0.6 ? 'shield' : r < 0.8 ? 'magnet' : 'speed';
    this.stat('powerups'); if (kind === 'star' || p.shield >= 2 && kind === 'shield') this.stat('stars');
    if (kind === 'shield') {
      p.shield = Math.min(3, p.shield + 1);
      if (p.shield === 3) { p.starT = 12; this.ev.toast('SPIRIT STORM! INVINCIBLE'); }
      else this.ev.toast(p.shield === 1 ? 'SPIRIT SHIELD' : 'SHIELD x2');
      sfx.shield();
    } else if (kind === 'speed') { p.speedT = 12; sfx.power(); this.ev.toast('TURBO SNEAKERS'); }
    else if (kind === 'magnet') { p.magnetT = 15; sfx.power(); this.ev.toast('APPLE MAGNET'); }
    else { p.starT = 10; sfx.power(); this.ev.toast('SUPER STAR!'); }
    this.particles.burst('spark', c.x, c.y + 1, 0, 20, { color: ['#c07aff', '#ffffff', '#7af8ff'], speed: 6, life: 0.8 });
    this.hud();
  }

  explodeCrate(c) {
    if (!c.alive) return;
    c.alive = false; c.mesh.visible = false; this.brokenCrates++; this.stat('crates'); this.stat('booms');
    this.explode(c.x, c.y + 0.5, 2.4, c.t === 'volt' ? '#7aff5a' : '#ffb03a');
    for (const o of this.crates) if (o.alive && o.falling !== true && Math.abs(o.x - c.x) < 0.5 && o.y > c.y) o.falling = true;
    this.hud();
  }

  explode(x, y, rad, color = '#ffb03a', hurtsPlayer = true) {
    sfx.boom(); this.shake = 0.6; rumble(1, 300); this.hitStop = 0.05; this.fx('boom', 1);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    ball.position.set(x, y, 0); this.scene.add(ball);
    this.explosions.push({ mesh: ball, t: 0, max: 0.4, grow: rad * 1.2, fade: true });
    this.particles.burst('puff', x, y, 0, 22, { color: ['#3a3030', '#6a5a5a', '#ffb03a', '#ff6a1a'], speed: 8, life: 0.9, size: 1.2, drag: 3, grow: true });
    this.particles.burst('debris', x, y, 0, 10, { color: ['#c98a46', '#3a2a20'], speed: 9, life: 1, size: 1.2, grav: 30, lift: 4 });
    for (const c of this.crates) if (c.alive && Math.hypot(c.x - x, c.y + 0.5 - y) < rad) setTimeout(() => this.scene && this.hitCrate(c, 'blast'), 120);
    for (const e of this.enemies) if (e.alive && Math.hypot(e.x - x, e.y + 0.5 - y) < rad + 0.5) this.killEnemy(e, x);
    const p = this.player;
    if (hurtsPlayer && !p.dead && Math.hypot(p.x - x, p.y + 0.75 - y) < rad - 0.2) this.hurtPlayer('blast');
  }

  updateCrates(dt) {
    for (const c of this.crates) {
      if (!c.alive) continue;
      // falling crates (stack collapse)
      if (c.falling) {
        c.vy -= GRAV * dt; c.y += c.vy * dt;
        let floor = -Infinity;
        for (const s of this.solids) if (c.x > s.x && c.x < s.x + s.w && s.y + s.h <= c.y + 0.5 + Math.abs(c.vy * dt)) floor = Math.max(floor, s.y + s.h);
        for (const o of this.crates) if (o !== c && o.alive && Math.abs(o.x - c.x) < 0.5 && o.y < c.y && o.y + 1 > floor) floor = o.y + 1;
        if (c.y <= floor) { c.y = floor; c.vy = 0; c.falling = false; }
        if (c.y < this.lv.pitY - 3) { c.alive = false; c.mesh.visible = false; }
      }
      c.mesh.position.y = c.y + 0.5;
      c.mesh.scale.lerp(tmpV.set(1, 1, 1), 1 - Math.exp(-12 * dt));
      if (c.fuse >= 0) {
        const prevSec = Math.ceil(c.fuse);
        c.fuse -= dt;
        if (Math.ceil(c.fuse) !== prevSec && c.fuse > 0) sfx.beep();
        const flash = Math.sin(this.time * (14 + (3 - c.fuse) * 10)) > 0;
        c.mesh.material = flash ? crateMaterial('basic') : crateMaterial('boom');
        c.mesh.scale.setScalar(1 + (3 - c.fuse) * 0.04);
        if (c.fuse <= 0) { c.mesh.material = crateMaterial('boom'); this.explodeCrate(c); }
      }
      if (c.t === 'volt') c.mesh.position.y = c.y + 0.5 + Math.sin(this.time * 6 + c.x) * 0.04;
      // player spin
      const p = this.player;
      if (p.spinT > 0 && !p.dead && Math.abs(c.x - p.x) < 1.35 && c.y + 1 > p.y - 0.3 && c.y < p.y + PH) this.hitCrate(c, 'spin');
      // touching volt crate from side
      if (c.t === 'volt' && c.alive && !p.dead && Math.abs(c.x - p.x) < 0.5 + HW + 0.05 && c.y + 1 > p.y && c.y < p.y + PH) this.explodeCrate(c);
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.deathT > 0) {
          e.deathT -= dt; e.vy -= 30 * dt;
          e.mesh.position.x += e.kvx * dt; e.mesh.position.y += e.vy * dt; e.mesh.position.z -= 14 * dt;
          e.mesh.rotation.x += 12 * dt; e.mesh.rotation.z += 9 * dt;
          if (e.deathT <= 0) e.mesh.visible = false;
        }
        continue;
      }
      if (Math.abs(e.x - p.x) > 40) continue;
      e.t0 += dt;
      const a = e.mesh.userData.anim;
      let h = 1, w = 0.9;
      if (e.fly) {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.x0) { e.x = e.x0; e.dir = 1; } if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
        e.y = e.baseY + Math.sin(e.t0 * 2.2) * 0.8;
        if (a['wing-1']) { const f = Math.sin(e.t0 * 18) * 0.7; a['wing-1'].rotation.z = f; a.wing1.rotation.z = -f; }
        h = 0.8; w = 0.8;
      } else if (e.t === 'spitter') {
        e.cool -= dt;
        const dx = p.x - e.x;
        e.dir = dx < 0 ? -1 : 1;
        if (a.head) a.head.rotation.z = Math.sin(e.t0 * 2) * 0.1;
        if (e.cool < 0.4 && a.head) a.head.scale.setScalar(1 + (0.4 - e.cool) * 0.6);
        if (e.cool <= 0 && Math.abs(dx) < 16) {
          e.cool = e.rate; if (a.head) a.head.scale.setScalar(1);
          this.spawnProjectile({ x: e.x + e.dir * 0.6, y: e.y + 1.05, vx: e.dir * 7, vy: 3, grav: 6, r: 0.25, kind: 'seed', life: 4 });
        }
        h = 1.5;
      } else if (e.t === 'frog') {
        e.hop -= dt;
        if (e.y > e.baseY || e.vy > 0) { e.vy -= GRAV * dt; e.y += e.vy * dt; e.x += e.dir * 4 * dt; if (e.y <= e.baseY) { e.y = e.baseY; e.vy = 0; } }
        else if (e.hop <= 0) { e.hop = 1.2; e.vy = 12; if (e.x < e.x0 + 1) e.dir = 1; else if (e.x > e.x1 - 1) e.dir = -1; else if (Math.random() < 0.3) e.dir *= -1; }
        e.x = clamp(e.x, e.x0, e.x1);
      } else {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.x0) { e.x = e.x0; e.dir = 1; } if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
        if (a['claw-1']) { a['claw-1'].rotation.z = Math.sin(e.t0 * 8) * 0.3; a.claw1.rotation.z = -Math.sin(e.t0 * 8) * 0.3; }
        if (a['wing-1']) { a['wing-1'].rotation.z = Math.sin(e.t0 * 10) * 0.4; a.wing1.rotation.z = -Math.sin(e.t0 * 10) * 0.4; }
        e.mesh.position.y = e.y + Math.abs(Math.sin(e.t0 * 9)) * 0.08;
        if (['hedgehog', 'cactus', 'urchin', 'magma'].includes(e.t)) e.spiky = true;
      }
      e.mesh.position.x = e.x;
      if (e.fly || e.t === 'frog' || e.t === 'spitter') e.mesh.position.y = e.y;
      e.mesh.rotation.y = damp(e.mesh.rotation.y, e.dir * 0.9, 8, dt);
      if (e.t === 'frog') e.mesh.scale.set(1, e.vy > 0 ? 1.25 : 1, 1);

      // interaction with player
      if (p.dead || this.finished) continue;
      const ey0 = e.fly ? e.y - 0.4 : e.y, ey1 = ey0 + h;
      const overlap = Math.abs(e.x - p.x) < w / 2 + HW && p.y < ey1 && p.y + PH > ey0;
      if (p.spinT > 0 && Math.abs(e.x - p.x) < 1.45 && p.y < ey1 + 0.3 && p.y + PH > ey0 - 0.3) { this.killEnemy(e, p.x); continue; }
      if (p.starT > 0 && overlap) { this.killEnemy(e, p.x); continue; }
      if (overlap) {
        if (p.slam) { this.stat('slamKills'); this.killEnemy(e, p.x); continue; }
        const stomp = p.vy < 0 && p.y > ey1 - 0.6;
        if (stomp && !e.spiky) {
          this.killEnemy(e, p.x, true);
          p.vy = input.held.jump ? 15 : 11; p.jumps = 1; p.airSpun = false; sfx.stomp();
        } else this.hurtPlayer('enemy');
      }
    }
  }

  killEnemy(e, fromX, stomp = false) {
    if (!e.alive) return;
    this.stat('enemies'); if (stomp) this.stat('stomps');
    e.alive = false; e.deathT = 1.2;
    e.kvx = (e.x >= fromX ? 1 : -1) * 8; e.vy = stomp ? 4 : 10;
    if (stomp) e.mesh.scale.set(1.4, 0.4, 1.4);
    sfx.enemy(); rumble(0.3, 80);
    this.particles.burst('spark', e.x, e.y + 0.6, 0, 10, { color: ['#ffffff', '#ffe14a'], speed: 6, life: 0.5 });
    this.particles.burst('puff', e.x, e.y + 0.4, 0, 6, { color: '#ffffff', speed: 3, life: 0.4, size: 0.6 });
    this.hitStop = 0.04;
  }

  updateHazards(dt) {
    const p = this.player;
    for (const s of this.spikes) {
      if (!p.dead && p.starT <= 0 && p.x + HW > s.x + 0.15 && p.x - HW < s.x + s.w - 0.15 && p.y < s.y + 0.6 && p.y + PH > s.y) this.hurtPlayer('spike');
    }
    for (const h of this.hazards) {
      const ph = ((this.time + h.phase) % h.period) / h.period;
      let active = false;
      if (h.t === 'jet') {
        active = ph < 0.38;
        const warm = ph > 0.85;
        const s = active ? 1 : 0.001;
        h.anim.fire.scale.set(1 + Math.sin(this.time * 40) * 0.1, s, 1 + Math.sin(this.time * 33) * 0.1);
        h.anim.core.scale.set(1, s, 1);
        h.anim.fire.position.y = 2.2 * s; h.anim.core.position.y = 2 * s;
        if (warm && Math.random() < 0.4) this.particles.emit('puff', h.x + h.w / 2, h.y + 0.3, 0, { vy: 2, color: '#5a4a4a', life: 0.5, size: 0.4 });
        if (active && Math.random() < 0.5) this.particles.emit('spark', h.x + h.w / 2 + (Math.random() - 0.5), h.y + 1 + Math.random() * 3, 0, { vy: 3, color: '#ffd23a', life: 0.4, size: 0.8 });
        if (active && !p.dead && Math.abs(p.x - (h.x + h.w / 2)) < 0.55 + HW && p.y < h.y + 4.2) this.hurtPlayer('burn');
      } else if (h.t === 'stake') {
        active = ph < 0.4;
        const target = active ? 0 : ph > 0.85 ? -0.75 : -1.1;
        h.anim.spikes.position.y = damp(h.anim.spikes.position.y, target, 18, dt);
        if (active && !p.dead && p.starT <= 0 && Math.abs(p.x - (h.x + h.w / 2)) < h.w / 2 + HW - 0.1 && p.y < h.y + 1) this.hurtPlayer('spike');
      } else if (h.t === 'icicle') {
        // drops from the ceiling block, then regrows
        const fallStart = 0.55, fallEnd = 0.75;
        const top = h.top - h.y - 1.1;
        let y;
        if (ph < fallStart) { y = top; h.anim.ic.scale.setScalar(Math.min(1, ph / 0.3 + 0.1)); h.anim.ic.position.x = ph > 0.4 ? Math.sin(this.time * 60) * 0.05 : 0; }
        else if (ph < fallEnd) { const t = (ph - fallStart) / (fallEnd - fallStart); y = top - t * t * top; }
        else { y = 0.4; if (!h.shattered) { h.shattered = true; this.particles.burst('spark', h.x + h.w / 2, h.y + 0.4, 0, 10, { color: '#e0f8ff', speed: 5, life: 0.5 }); sfx.thud(); } h.anim.ic.scale.setScalar(0.001); }
        if (ph < fallStart) h.shattered = false;
        h.anim.ic.position.y = y;
        h.anim.mark.material.opacity = ph > 0.3 && ph < fallEnd ? 0.25 + Math.sin(this.time * 20) * 0.15 : 0.1;
        active = ph >= fallStart && ph < fallEnd;
        if (active && !p.dead && Math.abs(p.x - (h.x + h.w / 2)) < 0.4 + HW && Math.abs(p.y + 0.75 - (h.y + y)) < 1.4) this.hurtPlayer('spike');
      }
    }
    // springs
    for (const s of this.springs) {
      s.squash = damp(s.squash, 0, 10, dt);
      s.top.scale.set(1 + s.squash * 0.4, 0.7 - s.squash * 0.5, 1 + s.squash * 0.4);
      if (!p.dead && p.vy <= 0 && Math.abs(p.x - s.x) < 0.95 && p.y < s.y + 1.0 && p.y > s.y + 0.2) {
        p.vy = 20.5; p.y = s.y + 1.0; p.grounded = false; p.jumps = 1; p.springing = true; p.airSpun = false; p.slam = false;
        s.squash = 1; sfx.bounce(); this.particles.burst('spark', s.x, s.y + 1, 0, 8, { color: '#ffffff', speed: 4, life: 0.4 });
      }
    }
    // explosions/rings
    for (const x of this.explosions) {
      x.t += dt;
      const k = x.t / x.max;
      x.mesh.scale.setScalar(0.3 + k * x.grow);
      if (x.fade) x.mesh.material.opacity = 0.9 * (1 - k);
      if (k >= 1) { this.scene.remove(x.mesh); x.dead = true; }
    }
    this.explosions = this.explosions.filter((x) => !x.dead);
  }

  updateBoomerang(dt) {
    const b = this.boom;
    if (!b) return;
    const p = this.player;
    b.t += dt; b.rot += dt * 28;
    if (b.out) {
      b.x += b.vx * dt; b.vx *= Math.pow(0.12, dt);
      if (b.t > 0.48 || this.boomBlocked(b)) b.out = false;
    } else {
      const tx = p.x, ty = p.y + 0.95;
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
      const sp = 22;
      b.x += (dx / d) * sp * dt; b.y += (dy / d) * sp * dt;
      if (d < 0.7 || b.t > 3.5) { this.boom = null; this.boomMesh.visible = false; sfx.catch(); return; }
    }
    this.boomMesh.position.set(b.x, b.y, 0.2);
    this.boomMesh.rotation.set(Math.PI / 2 - 0.3, 0, b.rot);
    if (Math.random() < 0.5) this.particles.emit('spark', b.x, b.y, 0.2, { color: '#fff4c0', life: 0.25, size: 0.5 });
    // hits
    for (const e of this.enemies) if (e.alive && Math.abs(e.x - b.x) < 0.8 && Math.abs((e.fly ? e.y : e.y + 0.5) - b.y) < 1.0) { this.stat('boomKills'); this.killEnemy(e, p.x); }
    for (const c of this.crates) if (c.alive && !b.hit.has(c) && Math.abs(c.x - b.x) < 0.75 && Math.abs(c.y + 0.5 - b.y) < 0.75) {
      b.hit.add(c);
      if (c.t === 'iron' || c.t === 'steel') { b.out = false; this.particles.burst('spark', b.x, b.y, 0, 5, { color: '#ffffff', speed: 3, life: 0.3 }); }
      else this.hitCrate(c, 'boom');
    }
    for (const a of this.apples) if (a.alive && Math.abs(a.x - b.x) < 0.8 && Math.abs(a.y - b.y) < 0.8) this.eatApple(a);
    for (const pr of this.projectiles) if (!pr.dead && pr.kind !== 'wave' && pr.kind !== 'laser' && Math.hypot(pr.x - b.x, pr.y - b.y) < pr.r + 0.5) this.killProjectile(pr);
    if (this.boss) {
      const B = this.boss;
      if (this.bossHitbox(b.x, b.y, 0.4) && !b.hitBoss) {
        b.hitBoss = true; b.out = false;
        if (B.vuln) this.damageBoss(); else this.particles.burst('spark', b.x, b.y, 0, 6, { color: '#ffffff', speed: 4, life: 0.3 });
      }
    }
  }
  boomBlocked(b) {
    for (const s of this._solidCache) if (!s.oneway && !s.crate && b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) return true;
    return false;
  }

  spawnProjectile(o) {
    const pr = { grav: 0, r: 0.3, life: 5, ...o };
    let mesh;
    if (pr.kind === 'seed') mesh = new THREE.Mesh(new THREE.SphereGeometry(pr.r, 10, 8), charMat('#7a3ad8', { emissive: '#4a1a8a', ei: 0.5 }));
    else if (pr.kind === 'rock' || pr.kind === 'coconut') mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(pr.r, 0), charMat(pr.kind === 'coconut' ? '#7a4a2a' : '#8a8a9a'));
    else if (pr.kind === 'bomb') { mesh = new THREE.Mesh(new THREE.SphereGeometry(pr.r, 12, 10), charMat('#2a2a3a', { metal: 0.5 })); const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); fuse.position.y = pr.r; mesh.add(fuse); }
    else if (pr.kind === 'sand' || pr.kind === 'snow') mesh = new THREE.Mesh(new THREE.SphereGeometry(pr.r, 10, 8), charMat(pr.kind === 'sand' ? '#ffb03a' : '#e8f8ff', { emissive: pr.kind === 'sand' ? '#a05a00' : '#4a8ab0', ei: 0.4 }));
    else if (pr.kind === 'missile') { mesh = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 4, 8), charMat('#e8e8f0', { metal: 0.4 })); body.rotation.z = Math.PI / 2; mesh.add(body); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 8), charMat('#ff3a2a')); tip.rotation.z = -Math.PI / 2; tip.position.x = 0.45; mesh.add(tip); }
    else if (pr.kind === 'wave') { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.5, pr.h || 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: pr.color || '#fff4c0', transparent: true, opacity: 0.85, side: THREE.DoubleSide })); mesh.scale.z = 3; }
    else if (pr.kind === 'icicle') { mesh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 8), charMat('#cff2ff', { rough: 0.1 })); mesh.rotation.x = Math.PI; }
    else if (pr.kind === 'laser') { mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: '#ff3a5a', transparent: true, opacity: 0.4 })); }
    else mesh = new THREE.Mesh(new THREE.SphereGeometry(pr.r, 8, 6), charMat('#ffffff'));
    mesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    mesh.position.set(pr.x, pr.y, 0);
    this.scene.add(mesh);
    pr.mesh = mesh;
    if (pr.kind === 'icicle' || pr.kind === 'bomb' || pr.kind === 'coconut') {
      const mk = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }));
      mk.rotation.x = -Math.PI / 2; mk.position.set(pr.x, 0.04, 0); mk.renderOrder = 2; this.scene.add(mk); pr.marker = mk;
    }
    this.projectiles.push(pr);
    return pr;
  }
  killProjectile(pr, explode = false, safe = false) {
    if (pr.dead) return;
    pr.dead = true; this.scene.remove(pr.mesh);
    if (pr.marker) this.scene.remove(pr.marker);
    if (explode) this.explode(pr.x, pr.y, pr.blast || 1.8, '#ffb03a', !safe);
    else this.particles.burst('puff', pr.x, pr.y, 0, 6, { color: '#ffffff', speed: 3, life: 0.3, size: 0.5 });
  }

  updateProjectiles(dt) {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.life -= dt;
      if (pr.kind === 'missile') {
        const dx = p.x - pr.x, dy = p.y + 0.8 - pr.y;
        const want = Math.atan2(dy, dx); let ang = Math.atan2(pr.vy, pr.vx);
        let da = want - ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        ang += clamp(da, -2.2 * dt, 2.2 * dt);
        const sp = 7.5; pr.vx = Math.cos(ang) * sp; pr.vy = Math.sin(ang) * sp;
        pr.mesh.rotation.z = ang;
        if (Math.random() < 0.6) this.particles.emit('puff', pr.x - pr.vx * 0.05, pr.y - pr.vy * 0.05, 0, { color: '#bbbbbb', life: 0.4, size: 0.35 });
      }
      if (pr.kind === 'laser') {
        pr.mesh.material.opacity = pr.warm > 0 ? 0.25 + Math.sin(this.time * 40) * 0.15 : 0.95;
        pr.mesh.scale.set(pr.len, pr.warm > 0 ? 0.25 : 1.4 + Math.sin(this.time * 50) * 0.2, pr.warm > 0 ? 0.25 : 1.4);
        pr.mesh.position.set(pr.x, pr.y, 0);
        pr.warm -= dt;
        if (pr.warm <= 0 && !pr.fired) { pr.fired = true; sfx.laser(); this.shake = 0.2; }
        if (pr.life <= 0) { this.killProjectile(pr); continue; }
        if (pr.warm <= 0 && !p.dead && Math.abs(p.x - pr.x) < pr.len / 2 && p.y < pr.y + 0.3 && p.y + PH > pr.y - 0.3) this.hurtPlayer('burn');
        continue;
      }
      pr.vy -= pr.grav * dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      pr.mesh.position.set(pr.x, pr.y, 0);
      if (pr.marker) { pr.marker.position.x = pr.x; pr.marker.scale.setScalar(clamp(1.4 - pr.y * 0.06, 0.4, 1.4)); }
      if (pr.kind !== 'missile' && pr.kind !== 'wave' && pr.kind !== 'icicle') { pr.mesh.rotation.z += dt * 6; }
      if (pr.kind === 'bomb' && Math.random() < 0.5) this.particles.emit('spark', pr.x, pr.y + pr.r, 0, { color: '#ffd23a', life: 0.2, size: 0.5, vy: 2 });
      // hits ground?
      const fl = this.lv.arena ? 0 : -Infinity;
      if (pr.kind === 'wave') {
        if (pr.x < (this.lv.arena?.x0 ?? -1e9) || pr.x > (this.lv.arena?.x1 ?? 1e9) || pr.life <= 0) { this.killProjectile(pr); continue; }
      } else if (pr.y - pr.r < fl || pr.life <= 0 || (this.lv.arena && (pr.x < 0 || pr.x > 36))) {
        if (pr.kind === 'bomb' || pr.kind === 'missile') this.killProjectile(pr, true);
        else if (pr.kind === 'icicle') { this.killProjectile(pr); sfx.thud(); this.particles.burst('spark', pr.x, 0.3, 0, 8, { color: '#e0f8ff', speed: 4, life: 0.5 }); }
        else this.killProjectile(pr);
        continue;
      }
      if (!this.lv.arena && pr.y < this.lv.pitY - 1) { this.killProjectile(pr); continue; }
      if (!this.lv.arena && this.boomBlocked(pr)) { this.killProjectile(pr); continue; }
      // spin reflects/destroys
      if (p.spinT > 0 && pr.kind !== 'wave' && pr.kind !== 'icicle' && Math.hypot(p.x - pr.x, p.y + 0.8 - pr.y) < 1.6) { this.killProjectile(pr, pr.kind === 'missile' || pr.kind === 'bomb', true); continue; }
      const hh = pr.kind === 'wave' ? (pr.h || 1) : pr.r * 2;
      if (!p.dead && Math.abs(p.x - pr.x) < HW + pr.r * (pr.kind === 'wave' ? 1.4 : 0.9) && p.y < pr.y + hh / 2 && p.y + PH > pr.y - hh / 2) {
        if (pr.kind === 'bomb' || pr.kind === 'missile') this.killProjectile(pr, true);
        else { this.hurtPlayer('enemy'); if (pr.kind !== 'wave') this.killProjectile(pr); }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);
  }

  updatePickups(dt) {
    const p = this.player;
    for (const k of this.pickups) {
      if (!k.alive) continue;
      k.mesh.rotation.y += dt * 2;
      k.mesh.position.y = k.y + Math.sin(this.time * 2.5) * 0.15;
      if (!p.dead && Math.abs(p.x - k.x) < 1 && Math.abs(p.y + 0.75 - k.y) < 1.4) {
        k.alive = false; k.mesh.removeFromParent();
        this.particles.burst('spark', k.x, k.y, 0, 30, { color: ['#ffe14a', '#ffffff', '#ff4ad8'], speed: 8, life: 1 });
        if (k.t === 'gem') { this.gemsGot.add('hidden'); sfx.gem(); this.ev.toast('HIDDEN GEM!'); this.hud(); }
        else {
          if (!this.persistent.abilities.includes(k.t)) this.persistent.abilities.push(k.t);
          sfx.power(); this.ev.ability(k.t, ABILITY_INFO[k.t]);
          this.ev.save && this.ev.save();
        }
      }
    }
    // goal
    if (this.goal) {
      const g = this.goal;
      g.crystal.rotation.y += dt * 1.5; g.crystal.position.y = 2.6 + Math.sin(this.time * 2) * 0.2;
      g.beam.material.opacity = 0.14 + Math.sin(this.time * 3) * 0.05;
      if (!this.finished && !p.dead && Math.abs(p.x - g.x) < 1.6 && p.y < g.y + 4) this.finishLevel();
    }
  }

  finishLevel() {
    this.finished = true;
    const p = this.player;
    sfx.win(); rumble(0.4, 300); this.fx('flash', 0.6);
    this.particles.burst('spark', this.goal.x, this.goal.y + 2.6, 0, 50, { color: ['#7af8ff', '#ffffff', '#ffe14a'], speed: 10, life: 1.4 });
    if (this.brokenCrates >= this.totalCrates && this.totalCrates > 0) this.gemsGot.add('crates');
    p.vx = 0;
    const stats = { apples: this.levelApples, crates: this.brokenCrates, total: this.totalCrates, gems: [...this.gemsGot], time: this.levelTime, boss: !!this.lv.boss, mode: this.mode, deaths: this.deaths, trialTime: this.trial ? this.trial.t : 0 };
    setTimeout(() => this.scene && this.ev.complete(stats), 2200);
  }

  eatApple(a) {
    a.alive = false;
    sfx.apple();
    this.particles.burst('spark', a.x, a.y, 0, 4, { color: ['#ff6a4a', '#ffe14a'], speed: 3, life: 0.3, size: 0.6 });
    this.addApples(1, a.x, a.y);
  }

  updateApples(dt, force = false) {
    const p = this.player;
    const camX = this.camX ?? 0;
    const changed = new Set();
    for (const a of this.apples) {
      const m = a.m;
      if (!a.alive) { if (!a.hidden) { a.hidden = true; m.setMatrixAt(a.i, tmpM.makeScale(0, 0, 0)); changed.add(m); } continue; }
      if (!force && Math.abs(a.x - camX) > 34) continue;
      if (p && !p.dead) {
        const dx = p.x - a.x, dy = p.y + 0.8 - a.y;
        const d2 = dx * dx + dy * dy;
        if (p.magnetT > 0 && d2 < 49) { const d = Math.sqrt(d2); a.x += (dx / d) * 16 * dt; a.y += (dy / d) * 16 * dt; }
        if (Math.abs(dx) < 0.7 && Math.abs(dy) < 1.0) { this.eatApple(a); continue; }
      }
      const s = 1 + Math.sin(this.time * 4 + a.ph) * 0.06;
      tmpQ.setFromEuler(tmpE.set(0, this.time * 2 + a.ph, 0.2));
      tmpM.compose(tmpV.set(a.x, a.y + Math.sin(this.time * 3 + a.ph) * 0.08, 0), tmpQ, tmpS.set(s, s, s));
      m.setMatrixAt(a.i, tmpM); changed.add(m);
    }
    for (const m of changed) m.instanceMatrix.needsUpdate = true;
  }

  hurtPlayer(kind) {
    const p = this.player;
    if (p.dead || p.inv > 0 || this.finished) return;
    if (p.starT > 0 && kind !== 'fall') return;
    if (p.shield > 0) {
      p.shield--; p.inv = 1.6; sfx.hurt(); rumble(0.6, 150); this.shake = 0.3; this.fx('hurt', 0.6);
      p.vy = 9; p.vx = -p.face * 6; p.grounded = false;
      this.particles.burst('spark', p.x, p.y + 0.9, 0, 18, { color: ['#7af0ff', '#ffffff'], speed: 6, life: 0.6 });
      this.ev.toast(p.shield ? 'SHIELD x' + p.shield : 'SHIELD LOST');
      this.hud();
      return;
    }
    this.killPlayer(kind);
  }

  killPlayer(kind) {
    const p = this.player;
    if (p.dead || this.finished) return;
    p.dead = true; p.deadT = 0; p.deathKind = kind; p.shield = 0; p.starT = 0; p.speedT = 0; p.magnetT = 0; p.slam = false;
    if (this.boom) { this.boom = null; this.boomMesh.visible = false; }
    if (kind === 'fall' || kind === 'burn') { sfx.splash(); this.particles.burst('puff', p.x, this.lv.pitY + 0.2, 0, 16, { color: kind === 'burn' ? ['#ff6a1a', '#3a2a2a'] : this.theme.pit === 'sand' ? '#e0b070' : '#ffffff', speed: 5, life: 0.7, size: 0.8, up: 1.5 }); }
    sfx.hurt(); rumble(1, 400); this.shake = 0.4; this.fx('hurt', 1);
    p.vy = kind === 'fall' ? 0 : 12; p.vx = 0;
    this.deaths++; this.stat('deaths');
    if (this.run) this.run.lives--;
    else if (this.mode !== 'trial') this.persistent.lives--;
    this.hud();
  }

  updateDeath(dt) {
    const p = this.player;
    p.deadT += dt;
    if (p.deathKind !== 'fall' && p.deathKind !== 'burn') { p.vy -= GRAV * 0.7 * dt; p.y += p.vy * dt; }
    else p.y -= dt * 2;
    if (p.deadT > 1.6) {
      if (this.run && this.run.lives <= 0) { this.run.over = true; this.ev.runOver({ dist: Math.floor(this.run.dist), apples: this.run.apples, theme: this.meta.theme, seed: this.opts.seed, daily: !!this.opts.daily }); p.deadT = -999; return; }
      if (!this.run && this.mode !== 'trial' && this.persistent.lives <= 0) { this.ev.gameOver(); p.deadT = -999; return; }
      this.respawn();
    }
  }

  respawn() {
    const p = this.player, cp = this.checkpoint;
    Object.assign(p, { x: cp.x, y: cp.y + 1.2, vx: 0, vy: 0, dead: false, inv: 1.5, grounded: false, ground: null, jumps: 0, slam: false, spinT: 0 });
    if (this.lv.boss) { p.x = 4; p.y = 0.1; }
    // rescue: if checkpoint crate is broken, place the player on ground there
    this.particles.burst('spark', p.x, p.y + 1, 0, 20, { color: ['#ffffff', '#ffe14a'], speed: 5, life: 0.6 });
    this.camX = p.x; this.camY = p.y + 2;
    this.hud();
  }

  /* ---------------- hero animation ---------------- */
  updateHero(dt) {
    const p = this.player, h = this.hero;
    const r = h.root;
    r.position.set(p.x, p.y, 0);
    // facing
    const targetTurn = p.face > 0 ? Math.PI / 2 - 0.35 : -Math.PI / 2 + 0.35;
    p.turn = damp(p.turn, targetTurn, 16, dt);
    const spinning = p.spinT > 0 || p.glide;
    if (spinning) p.spinRot += dt * (p.glide ? 22 : 34); else p.spinRot = 0;
    r.rotation.set(0, p.turn + p.spinRot, 0);
    h.vortex.visible = spinning;
    if (spinning) { h.vortex.rotation.y = -p.spinRot * 0.5; h.vortex.scale.set(1, p.glide ? 0.7 : 1, 1); h.vortex.rotation.x = Math.PI; }
    // squash & stretch
    p.squash = damp(p.squash, 0, 10, dt);
    const sy = 1 - p.squash + (p.grounded ? 0 : clamp(Math.abs(p.vy) / 60, 0, 0.12));
    h.body.scale.set(1 / Math.sqrt(Math.max(0.5, sy)), sy, 1 / Math.sqrt(Math.max(0.5, sy)));
    const speed = Math.abs(p.vx);
    const L = h.legs, A = h.arms;
    if (p.dead) {
      r.rotation.z += dt * 10; r.rotation.y += dt * 6;
      h.body.scale.setScalar(p.deathKind === 'fall' ? Math.max(0.01, 1 - p.deadT) : 1);
    } else if (p.slam) {
      h.hips.rotation.x = damp(h.hips.rotation.x, 0.4, 20, dt);
      L[0].rotation.x = L[1].rotation.x = -1.2; A[0].rotation.x = A[1].rotation.x = -2.6;
    } else if (!p.grounded) {
      h.hips.rotation.x = damp(h.hips.rotation.x, p.jumps === 2 && p.vy > 0 ? -0.6 : 0, 10, dt);
      if (p.jumps === 2 && p.vy > 0) h.hips.rotation.x -= dt * 0; // tuck
      const up = p.vy > 0;
      L[0].rotation.x = damp(L[0].rotation.x, up ? -0.9 : 0.3, 12, dt); L[1].rotation.x = damp(L[1].rotation.x, up ? 0.4 : -0.5, 12, dt);
      const flail = up ? -2.5 : -1.8 + Math.sin(this.time * 20) * 0.4;
      A[0].rotation.x = damp(A[0].rotation.x, flail, 10, dt); A[1].rotation.x = damp(A[1].rotation.x, flail + (up ? 0 : 0.6), 10, dt);
    } else if (speed > 0.5) {
      const ph0 = Math.floor(p.runPh / Math.PI);
      p.runPh += dt * (6 + speed * 1.45);
      if (Math.floor(p.runPh / Math.PI) !== ph0) { const gk = p.ground && p.ground.kind; sfx.step(gk === 'metalPlat' ? 'metal' : gk === 'plank' ? 'wood' : gk === 'iceSheet' ? 'snow' : STEP_SURFACE[this.meta.theme] || 'grass'); }
      const s = Math.sin(p.runPh), k = clamp(speed / RUN, 0, 1.3);
      L[0].rotation.x = s * 1.0 * k; L[1].rotation.x = -s * 1.0 * k;
      A[0].rotation.x = -s * 1.1 * k; A[1].rotation.x = s * 1.1 * k;
      h.hips.rotation.x = damp(h.hips.rotation.x, 0.22 * k, 10, dt);
      h.body.position.y = Math.abs(Math.cos(p.runPh)) * 0.12 * k;
      if (Math.random() < dt * 8 * k) this.dust(p.x - p.face * 0.3, p.y, 1);
    } else {
      const br = Math.sin(this.time * 3);
      for (const l of L) l.rotation.x = damp(l.rotation.x, 0, 12, dt);
      A[0].rotation.x = damp(A[0].rotation.x, br * 0.08, 8, dt); A[1].rotation.x = damp(A[1].rotation.x, -br * 0.08, 8, dt);
      h.hips.rotation.x = damp(h.hips.rotation.x, 0, 10, dt);
      h.body.position.y = br * 0.015;
      h.head.rotation.y = Math.sin(this.time * 0.7) * 0.25;
    }
    if (p.throwT > 0) { p.throwT -= dt; A[1].rotation.x = -2.2 + (0.25 - p.throwT) * 8; }
    if (this.finished) { A[0].rotation.x = A[1].rotation.x = -2.8 + Math.sin(this.time * 12) * 0.3; h.body.position.y = Math.abs(Math.sin(this.time * 8)) * 0.4; r.rotation.y = damp(r.rotation.y, 0, 5, dt); }
    for (let i = 0; i < h.tail.length; i++) { h.tail[i].rotation.y = Math.sin(this.time * 4 - i * 0.6) * 0.18 * (1 + speed * 0.05); h.tail[i].rotation.x = -0.35 + (p.grounded ? 0 : clamp(p.vy * 0.015, -0.3, 0.3)); }
    if (h.prop) h.prop.rotation.y += dt * (p.grounded ? 6 : 30);
    // blink
    const blink = (this.time % 3.7) < 0.12 ? 0.1 : 1;
    for (const e of h.eyes) e.scale.y = blink;
    // invulnerability flicker
    h.body.visible = !(p.inv > 0 && !p.dead && Math.floor(this.time * 20) % 2 === 0);
    // shield visuals
    h.shield.visible = p.shield >= 2 || p.starT > 0;
    h.shield.material.color.set(p.starT > 0 ? '#ffe86a' : '#7af0ff');
    h.shield.material.emissive.set(p.starT > 0 ? '#ffb01a' : '#3ad8ff');
    h.shield.scale.setScalar(1 + Math.sin(this.time * 8) * 0.04);
    h.shield.rotation.y = this.time;
    for (let i = 0; i < h.wisps.length; i++) {
      const w = h.wisps[i];
      w.visible = !p.dead && (i < p.shield || p.starT > 0);
      const a = this.time * 4 + (i * Math.PI * 2) / 3;
      w.position.set(Math.cos(a) * 0.9, 0.9 + Math.sin(a * 2) * 0.25, Math.sin(a) * 0.9);
    }
    if (p.starT > 0 && Math.random() < 0.5) this.particles.emit('spark', p.x + (Math.random() - 0.5), p.y + Math.random() * 1.6, 0, { color: ['#ffe14a', '#ff6ad8', '#7af8ff'][Math.floor(Math.random() * 3)], life: 0.4, size: 0.6 });
    if (p.speedT > 0 && Math.abs(p.vx) > 4 && Math.random() < 0.6) this.particles.emit('puff', p.x - p.face * 0.4, p.y + 0.3 + Math.random(), 0, { color: '#bff8ff', life: 0.3, size: 0.35 });
    // blob shadow
    const gy = p.dead ? -Infinity : this.groundBelow(p.x, p.y);
    if (gy > -1e8) {
      this.blob.visible = true;
      const hgt = p.y - gy;
      this.blob.position.set(p.x, gy + 0.03, 0);
      this.blob.scale.setScalar(clamp(1 - hgt * 0.08, 0.35, 1));
      this.blob.material.opacity = clamp(0.4 - hgt * 0.03, 0.12, 0.4);
    } else this.blob.visible = false;
  }

  /* ---------------- camera ---------------- */
  updateCamera(dt) {
    const p = this.player, cam = this.camera;
    const aspect = cam.aspect;
    let dist = 15.5 * (aspect < 1.25 ? 1.25 / aspect : 1) * (aspect > 2.1 ? 0.95 : 1) * (innerHeight < 500 ? 0.86 : 1);
    let tx, ty;
    if (this.lv.arena) {
      // frame both the hero and the boss, never showing beyond the arena walls
      const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const B = this.boss;
      const bx = B && !B.defeated ? B.x : p.x;
      const span = Math.abs(p.x - bx) + 12;
      const full = 40 / (2 * tanH * aspect);
      dist = clamp(span / (2 * tanH * aspect), Math.max(15, 13 / (2 * tanH)), full);
      const halfW = tanH * dist * aspect;
      const mid = (p.x + bx) / 2;
      tx = halfW >= 19 ? 18 : clamp(mid, -1 + halfW, 37 - halfW);
      const by = B && !B.defeated && (B.kind === 'mech' || B.kind === 'scarab') ? B.y : 2;
      ty = Math.max(2.2, Math.min(p.y, by) * 0.3 + 2.4 + (by > 4 ? 1 : 0));
      this.camDist = damp(this.camDist || dist, dist, 3, dt); dist = this.camDist;
    } else {
      this.camLook = damp(this.camLook, p.face * 2.2 + p.vx * 0.12, 2.5, dt);
      tx = p.x + this.camLook;
      // vertical: follow the ground level, don't chase every jump
      if (this.camBase === undefined) this.camBase = p.y;
      if (!p.dead) {
        if (p.grounded || p.y < this.camBase) this.camBase = p.y;
        if (p.y > this.camBase + 3.2) this.camBase = p.y - 3.2;
        this.camBase = Math.max(this.camBase, this.lv.pitY + 1.2);
      }
      ty = this.camBase + 1.6;
      // look down when dropping fast so the landing spot is visible
      this.camFall = damp(this.camFall || 0, !p.grounded && !p.dead && p.vy < -10 && p.y < this.camBase + 0.5 ? clamp((p.vy + 10) * 0.12, -2.2, 0) : 0, 3, dt);
      ty += this.camFall;
    }
    this.camX = damp(this.camX, tx, 6, dt);
    this.camY = damp(this.camY, ty, p.grounded ? 4 : 2.2, dt);
    let sx = 0, sy = 0;
    if (this.shake > 0) { this.shake -= dt; const k = this.shake * 0.6 * (this.shakeScale ?? 1); sx = (Math.random() - 0.5) * k; sy = (Math.random() - 0.5) * k; }
    cam.position.set(this.camX + sx, this.camY + 2.6 + sy + dist * 0.06, dist);
    cam.lookAt(this.camX + sx, this.camY + 0.3 + sy, 0);
    this.sky.position.copy(cam.position);
    // move sun + shadow frustum with the action
    this.sun.position.set(this.camX + 9, this.camY + 18, 14);
    this.sun.target.position.set(this.camX + 2, this.camY - 2, 0);
    if (this.lavaLight) this.lavaLight.position.set(this.camX, this.lv.pitY + 2, 4);
    // the sea/lava plane follows the camera in whole texture tiles (seamless, works for endless runs)
    const px = Math.round(this.camX / 12) * 12; this.pitMesh.position.x = px; this.pitDeep.position.x = px;
    if (this.nightFx) this.updateNight();
  }

  /* ================================================================ */
  /* Bosses                                                           */
  /* ================================================================ */
  bossHitbox(x, y, pad = 0) {
    const B = this.boss;
    if (!B || B.defeated) return false;
    let w = B.w, h = B.h, by = B.y;
    if (B.kind === 'mech' || B.kind === 'scarab') { by = B.y - h / 2; }
    if (B.kind === 'walrus' && B.state === 'slide') h = 1.8;
    return Math.abs(x - B.x) < w / 2 + pad && y > by - pad && y < by + h + pad;
  }

  damageBoss() {
    const B = this.boss;
    if (!B.vuln || B.iframes > 0) return;
    B.hp--; B.iframes = 1.0; B.vuln = false; B.flash = 0.6;
    sfx.bossHit(); rumble(0.9, 250); this.shake = 0.5; this.hitStop = 0.12; this.fx('flash', 0.5);
    this.particles.burst('spark', B.x, B.y + (B.kind === 'mech' || B.kind === 'scarab' ? 0 : 2), 0, 30, { color: ['#ffffff', '#ffe14a', '#ff6a3a'], speed: 9, life: 0.8 });
    this.ev.boss({ name: B.name, hp: B.hp, max: B.max });
    if (B.hp <= 0) {
      B.defeated = true; B.state = 'dead'; B.t = 0;
      for (const pr of this.projectiles) this.killProjectile(pr);
      this.ev.toast(B.name + ' DEFEATED!');
    } else { B.state = 'recover'; B.t = 0; }
  }

  bossContactCheck(slamming = false) {
    const B = this.boss, p = this.player;
    if (!B || B.defeated || p.dead) return;
    const top = B.kind === 'mech' || B.kind === 'scarab' ? B.y + B.h / 2 : B.y + B.h;
    const inX = Math.abs(p.x - B.x) < B.w / 2 + HW;
    const inBox = this.bossHitbox(p.x, p.y + 0.75, 0.5);
    if (!inBox && !(slamming && inX && Math.abs(p.y - top) < 1)) return;
    const stomp = (p.vy < 0 || slamming) && p.y > top - 0.9;
    if (B.vuln && (stomp || p.spinT > 0 || slamming)) {
      this.damageBoss();
      p.vy = 16; p.grounded = false; p.slam = false; p.jumps = 1;
      p.vx = (p.x < B.x ? -1 : 1) * 7;
      return;
    }
    if (B.vuln || (B.iframes > 0 && B.state === 'recover')) { p.vx = (p.x < B.x ? -1 : 1) * 5; return; }
    if (stomp && !B.vuln) { p.vy = 12; p.vx = (p.x < B.x ? -1 : 1) * 8; this.hurtPlayer('enemy'); return; }
    this.hurtPlayer('enemy');
    if (!this.player.dead) { p.vx = (p.x < B.x ? -1 : 1) * 10; p.vy = 8; }
  }

  updateBoss(dt) {
    const B = this.boss, p = this.player, P = B.parts;
    B.t += dt; B.iframes = Math.max(0, B.iframes - dt);
    const phase = B.max - B.hp + (this.lv.remix ? 1 : 0); // grows as damaged; remixes start angrier
    const toward = p.x < B.x ? -1 : 1;
    if (B.state === 'dead') {
      B.mesh.rotation.z = Math.sin(B.t * 30) * 0.1 * Math.max(0, 1 - B.t / 2);
      if (Math.random() < 0.3 && B.t < 2) this.particles.burst('puff', B.x + (Math.random() - 0.5) * B.w, B.y + Math.random() * 2 + (B.kind === 'mech' ? -1 : 0.5), 0, 3, { color: ['#ffb03a', '#3a3030'], speed: 3, life: 0.6, size: 1, grow: true });
      if (B.t > 2 && !B.exploded) {
        B.exploded = true; this.explode(B.x, B.y + 1, 0.1, '#ffffff', false);
        this.hitStop = 0.4; this.fx('flash', 1.2); // a beat of slow motion on the final blow
        this.particles.burst('spark', B.x, B.y + 2, 0, 60, { color: ['#ffe14a', '#ffffff', '#7af8ff'], speed: 12, life: 1.5 });
        B.mesh.visible = false;
        this.buildGoal(18, 0);
        this.ev.boss(null);
      }
      return;
    }
    if (B.flash > 0) { B.flash -= dt; B.mesh.visible = Math.floor(B.flash * 20) % 2 === 0; } else B.mesh.visible = true;

    if (B.kind === 'crab') this.bossCrab(dt, B, P, p, phase, toward);
    else if (B.kind === 'scarab') this.bossScarab(dt, B, P, p, phase, toward);
    else if (B.kind === 'walrus') this.bossWalrus(dt, B, P, p, phase, toward);
    else this.bossMech(dt, B, P, p, phase, toward);

    B.mesh.position.set(B.x, B.y, 0);
    B.mesh.rotation.y = damp(B.mesh.rotation.y, B.face * 0.5, 4, dt);
    if (!p.dead && !this.finished) this.bossContactCheck(p.slam);
    // dizzy stars when vulnerable
    if (B.vuln && Math.random() < 0.3) this.particles.emit('spark', B.x + Math.cos(this.time * 6) * 1.2, (B.kind === 'mech' || B.kind === 'scarab' ? B.y + B.h / 2 : B.y + B.h) + 0.4, Math.sin(this.time * 6), { color: '#ffe14a', life: 0.4, size: 0.8 });
  }

  bossCrab(dt, B, P, p, phase, toward) {
    const speedK = 1 + phase * 0.25;
    const snap = Math.sin(this.time * 10) * 0.3;
    P['pin-1'].rotation.z = snap; P.pin1.rotation.z = -snap;
    P.body.position.y = 1.6 + Math.abs(Math.sin(B.t * 8)) * (B.state === 'walk' || B.state === 'charge' ? 0.12 : 0.02);
    switch (B.state) {
      case 'intro': if (B.t > 1.8) { B.state = 'walk'; B.t = 0; } P['arm-1'].rotation.z = Math.sin(B.t * 6) * 0.4; P.arm1.rotation.z = -Math.sin(B.t * 6) * 0.4; break;
      case 'walk':
        B.face = toward; B.x += toward * 2.4 * speedK * dt;
        if (B.t > 2.0 - phase * 0.3) { B.t = 0; B.state = phase >= 1 && B.count % 2 === 1 ? 'slam' : phase >= 2 && B.count % 3 === 2 ? 'throw' : 'windup'; B.count++; }
        break;
      case 'windup':
        B.face = toward; B.mesh.position.x += Math.sin(this.time * 60) * 0.05;
        P['arm-1'].rotation.z = 0.6; P.arm1.rotation.z = -0.6;
        if (B.t > 0.8) { B.state = 'charge'; B.t = 0; B.vx = toward * 13 * speedK; sfx.boomerang(); }
        break;
      case 'charge':
        B.x += B.vx * dt;
        if (Math.random() < 0.4) this.dust(B.x - Math.sign(B.vx) * 2, 0, 1);
        if (B.x < 3 || B.x > 33) {
          B.x = clamp(B.x, 3, 33); B.state = 'stunned'; B.t = 0; B.vuln = true;
          sfx.thud(); this.shake = 0.6; rumble(0.8, 300); this.dust(B.x + Math.sign(B.vx) * 2, 1, 12);
          // shells falls from the sky after the impact
          this.spawnProjectile({ x: 6 + Math.random() * 24, y: 14, vx: 0, vy: -2, grav: 20, r: 0.35, kind: 'coconut' });
        }
        break;
      case 'stunned':
        B.mesh.rotation.z = Math.sin(B.t * 5) * 0.08;
        if (B.t > 2.6 - phase * 0.3) { B.vuln = false; B.state = 'walk'; B.t = 0; B.mesh.rotation.z = 0; }
        break;
      case 'slam':
        P['arm-1'].rotation.z = B.t < 0.6 ? -0.9 : 0.5; P.arm1.rotation.z = B.t < 0.6 ? 0.9 : -0.5;
        if (B.t > 0.6 && !B.slammed) {
          B.slammed = true; sfx.slam(); this.shake = 0.4;
          for (const d of [-1, 1]) this.spawnProjectile({ x: B.x + d * 2.4, y: 0.5, vx: d * 9, vy: 0, kind: 'wave', r: 0.4, h: 1.0, life: 4, color: '#ffe0a0' });
        }
        if (B.t > 1.3) { B.slammed = false; B.state = 'walk'; B.t = 0; }
        break;
      case 'throw':
        if (B.t > 0.3 && B.count2 !== Math.floor(B.t / 0.45) && B.t < 1.7) {
          B.count2 = Math.floor(B.t / 0.45);
          const dx = p.x - B.x;
          this.spawnProjectile({ x: B.x, y: 3.5, vx: dx / 1.1 + (Math.random() - 0.5) * 2, vy: 11, grav: 20, r: 0.4, kind: 'coconut', life: 4 });
        }
        if (B.t > 2) { B.state = 'windup'; B.t = 0; }
        break;
      case 'recover':
        B.vuln = false; B.mesh.rotation.z = 0;
        if (B.t > 1.0) { B.state = 'walk'; B.t = 0; B.x = clamp(B.x + (B.x < 18 ? 3 : -3), 3, 33); }
        break;
    }
  }

  bossScarab(dt, B, P, p, phase, toward) {
    const flap = Math.sin(this.time * 30) * 0.5;
    if (P['wing-1']) { P['wing-1'].rotation.z = B.state === 'stuck' ? 0.6 : flap; P.wing1.rotation.z = B.state === 'stuck' ? -0.6 : -flap; }
    switch (B.state) {
      case 'intro': B.y = 6 + Math.sin(B.t * 2) * 0.4; if (B.t > 1.8) { B.state = 'fly'; B.t = 0; B.count = 0; } break;
      case 'fly':
        B.x = 18 + Math.sin(B.t * (0.7 + phase * 0.12)) * 13; B.y = 6.5 + Math.sin(B.t * 2.3) * 0.6;
        B.face = Math.cos(B.t * 0.7) > 0 ? 1 : -1;
        B.bombT = (B.bombT ?? 1) - dt;
        if (B.bombT <= 0) {
          B.bombT = 1.3 - phase * 0.15; B.count++;
          this.spawnProjectile({ x: B.x, y: B.y - 1, vx: 0, vy: -1, grav: 14, r: 0.4, kind: 'bomb', blast: 1.6 });
          if (phase >= 2) for (const d of [-1, 0, 1]) { const dx = p.x - B.x, dy = p.y + 0.8 - B.y, l = Math.hypot(dx, dy); const a = Math.atan2(dy, dx) + d * 0.3; this.spawnProjectile({ x: B.x, y: B.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, r: 0.28, kind: 'sand', life: 4 }); void l; }
        }
        if (B.count >= 4) { B.state = 'aim'; B.t = 0; B.count = 0; }
        break;
      case 'aim':
        B.x = damp(B.x, clamp(p.x, 3, 33), 4, dt); B.y = damp(B.y, 8, 4, dt);
        B.mesh.rotation.z = Math.sin(this.time * 40) * 0.05;
        if (B.t > 1.0 - phase * 0.1) { B.state = 'dive'; B.t = 0; sfx.boomerang(); }
        break;
      case 'dive':
        B.y -= 24 * dt; B.mesh.rotation.z = 0;
        if (B.y <= 1.2) { B.y = 1.2; B.state = 'stuck'; B.t = 0; B.vuln = true; sfx.thud(); this.shake = 0.6; this.dust(B.x, 0, 16); for (const d of [-1, 1]) this.spawnProjectile({ x: B.x + d * 2, y: 0.4, vx: d * 7, vy: 0, kind: 'wave', r: 0.35, h: 0.8, life: 3, color: '#ffd08a' }); }
        break;
      case 'stuck':
        B.mesh.rotation.z = Math.sin(B.t * 6) * 0.1;
        if (B.t > 2.8 - phase * 0.3) { B.vuln = false; B.state = 'rise'; B.t = 0; }
        break;
      case 'rise': case 'recover':
        B.vuln = false; B.y = damp(B.y, 6.5, 3, dt); B.mesh.rotation.z = 0;
        if (B.t > 1.2) { B.state = 'fly'; B.t = Math.asin(clamp((B.x - 18) / 13, -1, 1)) / (0.7 + phase * 0.12); B.count = 0; }
        break;
    }
  }

  bossWalrus(dt, B, P, p, phase, toward) {
    const arms = (a) => { P['arm-1'].rotation.z = a; P.arm1.rotation.z = -a; };
    switch (B.state) {
      case 'intro': arms(Math.sin(B.t * 8) * 0.8 + 1.5); if (B.t > 2) { B.state = 'idle'; B.t = 0; B.count = 0; } break;
      case 'idle':
        B.face = toward; arms(0.3 + Math.sin(B.t * 4) * 0.1);
        P.head.rotation.z = Math.sin(B.t * 3) * 0.1;
        if (B.t > 0.9 - phase * 0.12) {
          B.t = 0;
          if (B.count >= 3) { B.state = 'dizzy'; B.vuln = true; B.count = 0; }
          else if (phase >= 2 && B.count === 1) { B.state = 'slideWind'; B.count++; }
          else { B.state = 'jump'; B.vy = 17; B.vx = clamp((p.x - B.x) / 1.6, -12, 12); B.count++; sfx.jump(); }
        }
        break;
      case 'jump':
        B.vy -= 22 * dt; B.x = clamp(B.x + B.vx * dt, 3, 33); B.y += B.vy * dt; arms(2.6);
        if (B.y <= 0) {
          B.y = 0; B.state = 'idle'; B.t = 0; arms(0.4);
          sfx.slam(); this.shake = 0.7; rumble(0.8, 300); this.dust(B.x, 0, 16);
          for (const d of [-1, 1]) this.spawnProjectile({ x: B.x + d * 1.8, y: 0.45, vx: d * (8 + phase), vy: 0, kind: 'wave', r: 0.4, h: 0.9, life: 4, color: '#dff4ff' });
          const n = 2 + phase;
          for (let i = 0; i < n; i++) {
            const ix = 3 + Math.random() * 30;
            const warn = this.spawnProjectile({ x: ix, y: 15 + i * 2, vx: 0, vy: 0, grav: 18, r: 0.35, kind: 'icicle', life: 6 });
            warn.mesh.position.y = 15;
          }
        }
        break;
      case 'slideWind':
        arms(-0.5); B.face = toward; B.mesh.rotation.x = damp(B.mesh.rotation.x, 1.1, 6, dt);
        if (B.t > 0.8) { B.state = 'slide'; B.t = 0; B.vx = toward * 15; }
        break;
      case 'slide':
        B.x += B.vx * dt; B.mesh.rotation.x = 1.3; B.y = 0;
        if (Math.random() < 0.6) this.particles.emit('puff', B.x - Math.sign(B.vx) * 1.5, 0.3, 0, { color: '#ffffff', life: 0.5, size: 0.6, vy: 1 });
        if (B.x < 3 || B.x > 33) { B.x = clamp(B.x, 3, 33); B.state = 'getup'; B.t = 0; sfx.thud(); this.shake = 0.4; }
        break;
      case 'getup':
        B.mesh.rotation.x = damp(B.mesh.rotation.x, 0, 6, dt);
        if (B.t > 0.8) { B.mesh.rotation.x = 0; B.state = 'idle'; B.t = 0; }
        break;
      case 'dizzy':
        arms(0.9 + Math.sin(B.t * 8) * 0.3); P.head.rotation.z = Math.sin(B.t * 6) * 0.3;
        if (B.t > 3.0 - phase * 0.3) { B.vuln = false; B.state = 'idle'; B.t = 0; }
        break;
      case 'recover':
        B.vuln = false; arms(2.0); B.mesh.rotation.x = 0;
        if (B.t > 1.0) { B.state = 'jump'; B.vy = 15; B.vx = (B.x < 18 ? 1 : -1) * 6; B.t = 0; }
        break;
    }
  }

  bossMech(dt, B, P, p, phase, toward) {
    const hover = Math.sin(this.time * 2.5) * 0.3;
    P.flame1.scale.y = P['flame-1'].scale.y = 0.8 + Math.random() * 0.5;
    P.pilot.rotation.y = Math.sin(this.time * 2) * 0.4;
    const hatchOpen = B.state === 'overheat';
    P.hatch.rotation.x = damp(P.hatch.rotation.x, hatchOpen ? -1.6 : 0, 6, dt);
    P.core.material.emissiveIntensity = hatchOpen ? 3 + Math.sin(this.time * 20) : 1.2;
    switch (B.state) {
      case 'intro': B.y = damp(B.y, 5.5, 2, dt); if (B.t > 2) { B.state = 'move'; B.t = 0; B.count = 0; } break;
      case 'move': {
        const tx = 18 + Math.sin(this.time * 0.6) * 11;
        B.x = damp(B.x, tx, 1.5, dt); B.y = damp(B.y, 5.5 + hover, 3, dt); B.face = toward;
        if (B.t > 1.6 - phase * 0.1) {
          B.t = 0;
          const pat = B.count % 3;
          B.state = pat === 0 ? 'missiles' : pat === 1 ? 'laser' : (phase >= 3 ? 'drones' : 'missiles');
          B.count++;
          if (B.count >= 4 + (phase >= 3 ? 1 : 0)) { B.state = 'descend'; B.count = 0; }
        }
        break;
      }
      case 'missiles': {
        const n = 2 + Math.min(2, Math.floor(phase / 2));
        if (B.t > 0.3 && (B.fired ?? 0) < n && B.t > 0.3 + (B.fired ?? 0) * 0.45) {
          B.fired = (B.fired ?? 0) + 1;
          const s = B.fired % 2 ? -1 : 1;
          this.spawnProjectile({ x: B.x + s * 2.2, y: B.y, vx: s * 4, vy: 6, r: 0.35, kind: 'missile', life: 5.5, blast: 1.6 });
          sfx.boomerang();
        }
        if (B.t > 0.6 + n * 0.45) { B.fired = 0; B.state = 'move'; B.t = 0; }
        break;
      }
      case 'laser': {
        if (!B.laser) {
          const high = phase >= 2 && Math.random() < 0.5;
          B.laserY = high ? 2.3 : 0.55;
          B.laser = this.spawnProjectile({ x: 18, y: B.laserY, kind: 'laser', life: 1.85, r: 0.3 });
          B.laser.len = 36; B.laser.warm = 1.2; B.laser.mesh.position.set(18, B.laserY, 0);
        }
        B.y = damp(B.y, 6 + hover, 3, dt);
        if (B.t > 2.3) { B.laser = null; B.state = 'move'; B.t = 0; }
        break;
      }
      case 'drones': {
        if (!B.dronesSpawned) {
          B.dronesSpawned = true;
          for (const s of [-1, 1]) {
            const mesh = makeEnemyMesh('drone'); this.scene.add(mesh);
            const e = { t: 'drone', minion: true, x: B.x + s * 3, y: 3.5, x0: 2, x1: 34, fly: true, speed: 3, dir: s, i: this.enemies.length, mesh, alive: true, t0: 0, baseY: 3.2, vy: 0, cool: 0, deathT: 0 };
            this.enemies.push(e);
          }
        }
        if (B.t > 1.2) { B.dronesSpawned = false; B.state = 'move'; B.t = 0; }
        break;
      }
      case 'descend':
        B.y = damp(B.y, 1.9, 3, dt); B.x = damp(B.x, clamp(B.x, 8, 28), 2, dt);
        if (Math.random() < 0.5) this.particles.emit('puff', B.x + (Math.random() - 0.5) * 2, B.y + 1, 0, { color: '#8a8a8a', life: 0.8, size: 0.8, vy: 2, grow: true });
        if (B.t > 1.0) { B.state = 'overheat'; B.t = 0; B.vuln = true; sfx.thud(); }
        break;
      case 'overheat':
        B.mesh.rotation.z = Math.sin(B.t * 8) * 0.05;
        if (Math.random() < 0.4) this.particles.emit('puff', B.x, B.y + 1.5, 0, { color: '#cccccc', life: 0.8, size: 0.7, vy: 3, grow: true });
        if (B.t > 3.4 - phase * 0.25) { B.vuln = false; B.state = 'move'; B.t = 0; }
        break;
      case 'recover':
        B.vuln = false; B.mesh.rotation.z = 0; B.y = damp(B.y, 5.5, 3, dt);
        if (B.t > 1.2) { B.state = 'move'; B.t = 0; B.count = 0; }
        break;
    }
  }

  /* ---------------- save snapshot ---------------- */
  fx(kind, amt) { if (this.ev.fx) this.ev.fx(kind, amt); }

  snapshot() {
    if (!this.scene) return null;
    return {
      level: this.levelIdx, checkpoint: this.lv.boss ? { x: 4, y: 0 } : this.checkpoint, levelApples: this.levelApples, levelTime: this.levelTime,
      crates: this.lv.boss ? [] : this.crates.filter((c) => !c.alive).map((c) => c.i),
      apples: this.lv.boss ? [] : this.apples.filter((a) => !a.alive).map((a) => a.gi),
      enemies: this.lv.boss ? [] : this.enemies.filter((e) => !e.alive && !e.minion).map((e) => e.i),
      mode: this.mode, deaths: this.deaths,
      gems: [...this.gemsGot].filter((g) => g === 'hidden'),
    };
  }

  render() {
    if (this.scene) this.renderer.render(this.scene, this.camera);
  }
}
