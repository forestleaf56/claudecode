/* ==========================================================================
   RENDER: renderer, scene, sky, lights, adaptive quality, camera rig, FX
   ========================================================================== */
PF.R = (() => {
  const canvas = document.getElementById('view');
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1b1733, 40, 140);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);

  /* ---------- sky dome ---------- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uTop: { value: new THREE.Color(0.04, 0.04, 0.10) }, uMid: { value: new THREE.Color(0.16, 0.10, 0.26) }, uHor: { value: new THREE.Color(0.55, 0.30, 0.45) }, uAur: { value: 0.22 }, uStars: { value: 0.9 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uTime, uAur, uStars; uniform vec3 uTop, uMid, uHor;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        float y = vP.y;
        vec3 top = uTop, mid = uMid, hor = uHor;
        vec3 c = mix(hor, mid, smoothstep(-0.05,0.25,y));
        c = mix(c, top, smoothstep(0.25,0.9,y));
        // prismatic aurora band
        float band = exp(-pow((y-0.32-0.05*sin(vP.x*3.0+uTime*0.1))*9.0,2.0));
        vec3 pr = 0.5+0.5*cos(6.2831*(vec3(0.0,0.33,0.67)+atan(vP.z,vP.x)*0.3+uTime*0.02));
        c += pr*band*uAur;
        // stars
        vec3 g = floor(vP*180.0);
        float s = step(0.9965, h(g)) * smoothstep(0.1,0.5,y);
        c += s*uStars;
        gl_FragColor = vec4(pow(c, vec3(2.2)),1.0); // linear for the HDR pipeline
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat);
  scene.add(sky);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xc8d4ff, 0x30243e, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe6cc, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const SUN_OFF = new THREE.Vector3(-22, 40, 16);
  const rim = new THREE.DirectionalLight(0x8a7cff, 0.9);
  rim.position.set(20, 12, -30);
  scene.add(rim);

  /* ---------- quality tiers ----------
     low:    0.75x resolution, no shadows, no MSAA, no bloom, half the particles
     medium: 1x, 1024 shadows, MSAA, bloom
     high:   device resolution (max 2x), 2048 shadows, MSAA, bloom
     auto:   starts at medium-ish, lowers resolution first, then drops to the
             low feature set if frames stay slow, and climbs back when fast */
  const Q = {
    low: { pr: 0.75, shadow: 0, msaa: 0, bloom: false, fx: 0.5 },
    medium: { pr: 1, shadow: 1024, msaa: 4, bloom: true, fx: 1 },
    high: { pr: Math.min(devicePixelRatio, 2), shadow: 2048, msaa: 4, bloom: true, fx: 1 },
  };
  let pixelRatio = 1, autoPR = isMobile ? 1.25 : Math.min(devicePixelRatio, 2), autoLow = false;
  let slowTime = 0, fastTime = 0;
  const tier = { shadow: 2048, msaa: 4, bloom: true, fx: 1, name: 'auto' };
  function applyQuality() {
    const q = PF.Save.data.settings.quality;
    const base = q === 'auto' ? (autoLow ? Q.low : { pr: autoPR, shadow: isMobile ? 1024 : 2048, msaa: 4, bloom: true, fx: 1 }) : Q[q];
    pixelRatio = q === 'auto' ? autoPR : base.pr;
    renderer.setPixelRatio(Math.min(pixelRatio, devicePixelRatio || 1));
    Object.assign(tier, { shadow: base.shadow, msaa: base.msaa, bloom: base.bloom, fx: base.fx, name: q === 'auto' ? (autoLow ? 'auto-low' : 'auto') : q });
    const castNow = base.shadow > 0;
    if (sun.castShadow !== castNow) sun.castShadow = castNow;
    if (castNow && sun.shadow.mapSize.x !== base.shadow) {
      sun.shadow.mapSize.set(base.shadow, base.shadow);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    if (PF.post) PF.post.setFeatures(tier);
    resize();
  }
  function autoQuality(dt) {
    if (PF.Save.data.settings.quality !== 'auto') return;
    if (dt > 1 / 45) { slowTime += dt; fastTime = 0; } else { fastTime += dt; slowTime = Math.max(0, slowTime - dt * 0.5); }
    if (slowTime > 2 && autoPR > 0.6) { autoPR = Math.max(0.6, autoPR - 0.2); slowTime = 0; applyQuality(); }
    else if (slowTime > 3 && !autoLow) { autoLow = true; slowTime = 0; applyQuality(); }
    else if (fastTime > 10 && autoLow) { autoLow = false; fastTime = 0; applyQuality(); }
    else if (fastTime > 8 && autoPR < Math.min(devicePixelRatio, isMobile ? 1.5 : 2)) { autoPR += 0.1; fastTime = 0; applyQuality(); }
  }
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 72 : 60;
    camera.updateProjectionMatrix();
    if (PF.post) PF.post.setSize();
  }
  addEventListener('resize', resize);

  /* ---------- shared materials ---------- */
  const mats = {
    // HDR glow (> 1.0 linear) so it reaches the bloom threshold
    glow: (c, k = 4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false }),
    std: (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.05 }, o)),
  };

  /* ---------- environment light: each world's sky + sun, prefiltered (PMREM) ----------
     gives every PBR surface sky-coloured ambient and soft reflections */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uTop, uHor, uGround, uSun, uSunDir;
      void main(){
        float y = vP.y;
        vec3 c = y > 0. ? mix(uHor, uTop, smoothstep(0., 0.6, y)) : mix(uHor, uGround, smoothstep(0., -0.25, y));
        float s = max(dot(vP, uSunDir), 0.);
        c += uSun*pow(s, 300.)*40.;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), envMat));
  let envRT = null;
  function buildEnv(t) {
    const u = envMat.uniforms;
    // kept dim: it adds sky-tinted fill and reflections without washing out the lights
    u.uTop.value.set(t.sky[1]).multiplyScalar(0.32); u.uHor.value.set(t.sky[2]).lerp(new THREE.Color(t.fog[0]), 0.3).multiplyScalar(0.32);
    u.uGround.value.set(t.hemi[1]).multiplyScalar(0.3);
    u.uSun.value.set(t.sun[0]).multiplyScalar(t.sun[1] * 0.5);
    u.uSunDir.value.copy(SUN_OFF).normalize();
    const old = envRT;
    envRT = pmrem.fromScene(envScene, 0.035);
    scene.environment = envRT.texture;
    if (old) old.dispose();
  }

  // per-level look: colours are display-space hex values
  function setTheme(t) {
    const u = skyMat.uniforms;
    u.uTop.value.set(t.sky[0]).convertLinearToSRGB(); u.uMid.value.set(t.sky[1]).convertLinearToSRGB(); u.uHor.value.set(t.sky[2]).convertLinearToSRGB();
    u.uAur.value = t.aurora ?? 0.22; u.uStars.value = t.stars ?? 0.9;
    scene.fog.color.set(t.fog[0]); scene.fog.near = t.fog[1]; scene.fog.far = t.fog[2];
    hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2] * 0.8; // the env map supplies a little sky fill on top
    buildEnv(t);
    sun.color.set(t.sun[0]); sun.intensity = t.sun[1];
    rim.color.set(t.rim ? t.rim[0] : 0x8a7cff); rim.intensity = t.rim ? t.rim[1] : 0.9;
  }
  return {
    renderer, scene, camera, sun, hemi, sky, skyMat, mats, isMobile, setTheme, tier,
    init() { applyQuality(); },
    applyQuality, resize,
    followShadow(p) {
      sun.target.position.set(Math.round(p.x), 0, Math.round(p.z));
      sun.position.copy(sun.target.position).add(SUN_OFF);
    },
    render(dt, t) {
      skyMat.uniforms.uTime.value = t;
      sky.position.copy(camera.position);
      autoQuality(dt);
      if (PF.post) PF.post.render(t); else renderer.render(scene, camera);
    },
    get pixelRatio() { return renderer.getPixelRatio(); },
  };
})();

/* ==========================================================================
   CAMERA RIG: orbit, spring-arm collision, lock-on framing, trauma shake
   ========================================================================== */
PF.cam = (() => {
  const cam = PF.R.camera;
  const st = {
    yaw: Math.PI, pitch: 0.32, dist: 6.2, curDist: 6.2,
    focus: new THREE.Vector3(0, 1.4, 0), trauma: 0, t: 0, fovKick: 0,
  };
  const tmp = new THREE.Vector3(), dir = new THREE.Vector3(), look = new THREE.Vector3();

  function update(dt, target, lockTarget) {
    const s = PF.Save.data.settings;
    const L = PF.input.takeLook();
    const pl = PF.input.padLook();
    const inv = s.invertY ? -1 : 1;
    let manual = false;
    if (L.x || L.y) { st.yaw -= L.x * 0.0026 * s.sens; st.pitch += L.y * 0.0022 * s.sens * inv; manual = true; }
    if (pl.x || pl.y) { st.yaw -= pl.x * 3.2 * s.sens * dt; st.pitch += pl.y * 2.2 * s.sens * inv * dt; manual = true; }

    // focus follows target with slight lag (more lag vertically for jump readability)
    st.focus.x = damp(st.focus.x, target.x, 14, dt);
    st.focus.z = damp(st.focus.z, target.z, 14, dt);
    st.focus.y = damp(st.focus.y, target.y + 1.45, 7, dt);

    look.copy(st.focus);
    if (lockTarget) {
      const dx = target.x - lockTarget.x, dz = target.z - lockTarget.z;
      const want = Math.atan2(dx, dz);
      st.yaw = dampAngle(st.yaw, want, manual ? 3 : 7, dt);
      st.pitch = damp(st.pitch, 0.38, 3, dt);
      look.lerp(tmp.set(lockTarget.x, lockTarget.y + 1, lockTarget.z), 0.3);
    }
    st.pitch = clamp(st.pitch, -0.55, 1.15);

    // spring arm with collision against world boxes
    dir.set(Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), Math.cos(st.yaw) * Math.cos(st.pitch));
    const want = st.dist + (lockTarget ? 1.2 : 0);
    const hit = PF.world ? PF.world.raycast(look, dir, want + 0.4) : Infinity;
    const allowed = Math.max(1.2, Math.min(want, hit - 0.4));
    st.curDist = allowed < st.curDist ? allowed : damp(st.curDist, allowed, 4, dt);
    cam.position.copy(look).addScaledVector(dir, st.curDist);
    if (cam.position.y < 0.3) cam.position.y = 0.3;

    // shake (trauma^2, smooth noise)
    st.t += dt;
    st.trauma = Math.max(0, st.trauma - dt * 1.6);
    const sh = st.trauma * st.trauma * s.shake;
    cam.lookAt(look);
    if (sh > 0) {
      const n = (a) => Math.sin(st.t * 37 + a) * 0.6 + Math.sin(st.t * 61 + a * 2.3) * 0.4;
      cam.rotateZ(n(1) * 0.05 * sh);
      cam.rotateX(n(4) * 0.04 * sh);
      cam.rotateY(n(7) * 0.04 * sh);
    }
    st.fovKick = damp(st.fovKick, 0, 6, dt);
    const baseFov = innerWidth / innerHeight < 0.8 ? 72 : 60;
    if (Math.abs(cam.fov - (baseFov + st.fovKick)) > 0.01) { cam.fov = baseFov + st.fovKick; cam.updateProjectionMatrix(); }
  }
  return {
    st, update,
    shake(a) { if (!PF.Save.data.settings.reduceMotion) st.trauma = Math.min(1, st.trauma + a); },
    kick(f) { if (!PF.Save.data.settings.reduceMotion) st.fovKick += f; },
    // camera-relative basis on XZ plane
    forward: () => ({ x: -Math.sin(st.yaw), z: -Math.cos(st.yaw) }),
    right: () => ({ x: Math.cos(st.yaw), z: -Math.sin(st.yaw) }),
    snapBehind(angle) { st.yaw = angle + Math.PI; },
  };
})();
