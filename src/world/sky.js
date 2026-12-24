export async function createSky(ctx) {
  const { THREE, scene } = ctx, sun = ctx.sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
  scene.background = new THREE.Color(0x9db7c9); scene.fog = new THREE.FogExp2(0x9db7c9, 0.0011);
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xb8d0e6, 0x4a4632, 1.1));
  return { update() { const a = (ctx.time.hour - 6) / 12 * Math.PI; sun.position.copy(ctx.camera.position).add(new THREE.Vector3(Math.cos(a), Math.max(0.12, Math.sin(a)), 0.45).multiplyScalar(300)); sun.target.position.copy(ctx.camera.position); } };
}
