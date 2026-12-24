// Plain working stand-ins used only when actors/* is absent, so the game can always be played and tested.
export function standInPlayer(ctx) {
  const { THREE, ground, scene } = ctx, s = ground.layout.spawn, group = new THREE.Group();
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 18, 1), new THREE.MeshStandardMaterial({ color: 0x9a6426, roughness: 0.9 })); cloak.position.y = 0.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 })); head.position.y = 1.58; group.add(cloak, head); group.traverse(o => { o.castShadow = true; }); if (!ctx.headless) scene.add(group);
  let camY = s.yaw, pitch = 0.16; const eye = new THREE.Vector3();
  const p = ctx.player = { position: new THREE.Vector3(s.x, ground.heightAt(s.x, s.z), s.z), yaw: s.yaw, health: 100, stamina: 100, state: 'idle', group, standIn: true, blocking: false, lockTarget: null, teleport(x, z, yaw) { p.position.set(x, ground.heightAt(x, z), z); if (yaw != null) p.yaw = camY = yaw; } };
  ctx.systems.standInPlayer = { update(dt) {
    dt *= ctx.timeScale; const i = ctx.input; if (i) { camY -= i.look.x; pitch = Math.min(0.9, Math.max(-0.3, pitch + i.look.y)); }
    if (p.lockTarget) { const l = p.lockTarget.position; camY = Math.atan2(l.x - p.position.x, l.z - p.position.z); p.yaw = camY; }
    if (i && !p.dead && !ctx.combat?.act) { const m = i.move, l = Math.hypot(m.x, m.y); if (l > 0.05) { const a = camY - Math.atan2(m.x, m.y), v = (i.held('sprint') ? 7.5 : 4.4) * l * dt; p.position.x += Math.sin(a) * v; p.position.z += Math.cos(a) * v; if (!p.lockTarget) p.yaw = a; p.state = 'run'; } else p.state = 'idle'; }
    p.position.y = Math.max(ground.heightAt(p.position.x, p.position.z), -0.8); group.position.copy(p.position); group.rotation.y = p.yaw;
    if (ctx.view) return; const c = Math.cos(pitch) * 4.6; eye.set(p.position.x - Math.sin(camY) * c - Math.cos(camY) * 0.5, p.position.y + 1.6 + Math.sin(pitch) * 4.6, p.position.z - Math.cos(camY) * c + Math.sin(camY) * 0.5);
    eye.y = Math.max(eye.y, ground.heightAt(eye.x, eye.z) + 0.4); ctx.camera.position.copy(eye); ctx.camera.lookAt(p.position.x - Math.cos(camY) * 0.5, p.position.y + 1.5, p.position.z + Math.sin(camY) * 0.5);
  } };
}
const STATS = { husk: { hp: 62, speed: 2.4, dmg: 13, reach: 1.9, wind: 0.75, rest: 1.5, r: 0.45, h: 1.75, c: 0x3f4634 }, hound: { hp: 44, speed: 6.2, dmg: 10, reach: 2, wind: 0.45, rest: 1.7, r: 0.5, h: 0.95, c: 0x6d7176 }, stag: { hp: 520, speed: 3.6, dmg: 26, reach: 3.6, wind: 1.05, rest: 1.6, r: 1.4, h: 3.4, c: 0x2c2a22 } };
export function standInCreatures(ctx) {
  const { THREE, scene, ground, events } = ctx, list = ctx.creatures = [];
  ctx.spawnCreature = (kind, x, z) => {
    const k = STATS[kind] ?? STATS.husk, m = new THREE.Mesh(kind === 'hound' ? new THREE.CapsuleGeometry(0.3, 0.8, 6, 12).rotateX(Math.PI / 2) : new THREE.CapsuleGeometry(k.r * 0.7, k.h - k.r * 1.4, 6, 14), new THREE.MeshStandardMaterial({ color: k.c, roughness: 0.95 }));
    m.castShadow = true; scene.add(m); let t = 0, stun = 0, gone = 0;
    const c = { kind, position: new THREE.Vector3(x, ground.heightAt(x, z), z), health: k.hp, maxHealth: k.hp, state: 'idle', radius: k.r, yaw: 0, slow: 1, group: m,
      hit(n, d, o) { if (c.health <= 0) return; c.health -= n; if (c.state === 'idle') c.state = 'chase'; if (o?.stagger) { stun = kind === 'stag' ? 0.35 : 0.9; c.state = 'stagger'; t = 0; } events.emit('creature:voice', { kind, type: c.health <= 0 ? 'die' : 'hurt', position: c.position }); if (c.health <= 0) { c.health = 0; c.state = 'dead'; } },
      remove() { scene.remove(m); m.geometry.dispose(); m.material.dispose(); const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); },
      tick(dt) {
        dt *= c.slow ?? 1; const p = ctx.player, dx = p.position.x - c.position.x, dz = p.position.z - c.position.z, d = Math.hypot(dx, dz) || 1; c.position.y = Math.max(ground.heightAt(c.position.x, c.position.z), 0);
        if (c.state === 'dead') { gone += dt; m.rotation.z = Math.min(1.5, gone * 4); m.position.set(c.position.x, c.position.y + k.r * 0.5 - Math.max(0, gone - 12) * 0.2, c.position.z); if (gone > 18) c.remove(); return; }
        m.position.set(c.position.x, c.position.y + k.h / 2, c.position.z); m.rotation.set(c.state === 'windup' ? -0.35 : 0, Math.atan2(dx, dz), 0); c.yaw = m.rotation.y;
        if (p.dead || c.passive) { c.state = 'idle'; return; }
        t += dt; if (c.state === 'idle') { if (d < (kind === 'stag' ? 30 : 20)) { c.state = 'chase'; events.emit('creature:voice', { kind, type: 'alert', position: c.position }); } return; }
        if (c.state === 'stagger') { if ((stun -= dt) <= 0) { c.state = 'chase'; t = 0; } return; }
        if (c.state === 'chase') { if (d > k.reach * 0.85) { c.position.x += dx / d * k.speed * dt; c.position.z += dz / d * k.speed * dt; } else { c.state = 'windup'; t = 0; events.emit('creature:attack', { creature: c }); } }
        else if (c.state === 'windup') { if (t > k.wind) { if (d < k.reach + 0.5) ctx.combat?.damagePlayer(k.dmg, c.position, c); if (c.state === 'windup') { c.state = 'recover'; t = 0; } } }
        else if (c.state === 'recover' && t > k.rest) { c.state = 'chase'; t = 0; }
        for (const o of list) if (o !== c && o.health > 0) { const ax = c.position.x - o.position.x, az = c.position.z - o.position.z, l = Math.hypot(ax, az), min = k.r + o.radius + 0.3; if (l < min && l > 0) { c.position.x += ax / l * (min - l) * 0.5; c.position.z += az / l * (min - l) * 0.5; } }
      } };
    list.push(c); return c;
  };
  ctx.systems.standInCreatures = { update(dt) { dt *= ctx.timeScale; for (let i = list.length - 1; i >= 0; i--) list[i].tick(dt); } };
}
