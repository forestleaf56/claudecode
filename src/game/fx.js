// Combat effects: one pooled GPU particle draw, shock rings, the Stillness dome, the axe trail and dynamic lights.
const VERT = `
attribute vec4 aPos; attribute vec4 aVel; attribute vec4 aLook; attribute vec4 aCol;
uniform float uTime; uniform vec2 uWind; varying vec2 vUv; varying vec4 vCol; varying float vK; varying float vType; varying float vSeed;
void main(){
  float age=uTime-aPos.w, life=aVel.w, k=age/life; vUv=uv*2.-1.; vCol=aCol; vK=k; vType=aLook.y; vSeed=aLook.z;
  if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float type=aLook.y, d=max(aLook.w,.01), e=(1.-exp(-d*age))/d; vec3 p=aPos.xyz+aVel.xyz*e, v=aVel.xyz*exp(-d*age);
  float grav=type<.5?-9.:type<1.5?2.6:type<2.5?.35:.1; p.y+=.5*grav*age*age; v.y+=grav*age;
  if(type>.5){ p.xz+=uWind*age*(type<2.5?.8:.15); float s=vSeed*40.; p+=vec3(sin(age*3.+s),0.,cos(age*2.6+s))*.12*min(age,1.5); }
  float size=aLook.x*(type<.5?1.-k*.6:type<1.5?mix(.55,1.,sin(min(k*2.,1.)*1.57))*(1.-k*k*.7):type<2.5?mix(.5,2.6,sqrt(k)):smoothstep(0.,.2,k)*(1.-smoothstep(.6,1.,k)));
  vec4 mv=viewMatrix*vec4(p,1.); vec2 q=position.xy;
  if(type<.5){ vec3 vv=(viewMatrix*vec4(v,0.)).xyz; vec2 a=normalize(vv.xy+1e-4); float st=1.+length(vv.xy)*.55; q=a*q.y*st+vec2(-a.y,a.x)*q.x; }
  else { float r=vSeed*6.283+age*(vSeed-.5)*1.6, c=cos(r), n=sin(r); q=mat2(c,n,-n,c)*q; }
  mv.xy+=q*size; gl_Position=projectionMatrix*mv;
}`;
const FRAG = `
varying vec2 vUv; varying vec4 vCol; varying float vK; varying float vType; varying float vSeed;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  float r=length(vUv); if(r>1.) discard; float a; vec3 c=vCol.rgb; float solid=0.;
  if(vType<.5){ a=pow(1.-r,1.6)*(1.-vK); }
  else if(vType<1.5){ float t=n(vUv*2.2+vSeed*50.+vec2(0.,-vK*3.))*.65+n(vUv*5.+vSeed*90.)*.35; a=smoothstep(.12+vK*.5,.75,t*(1.15-r))*(1.-vK)*1.4; c=mix(c*vec3(1.5,1.25,.9),c*vec3(.8,.25,.08),smoothstep(0.,.75,vK+r*.35)); solid=vK*.35; }
  else if(vType<2.5){ float t=n(vUv*1.7+vSeed*50.)*.6+n(vUv*4.1+vSeed*70.)*.4; a=smoothstep(.18,.8,t*(1.25-r))*smoothstep(0.,.08,vK)*pow(1.-vK,1.5); solid=1.; }
  else { a=pow(1.-r,2.4); }
  a*=vCol.a; if(a<.003) discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*solid);
}`;
const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export function makeFx(ctx) {
  const { THREE, scene } = ctx, low = ctx.quality === 'low', MAX = low ? 1200 : 4000, R = Math.random;
  const below = o => { o.userData.below = true; scene.add(o); }; // seen under the ground as well: see delve.js
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
  const attr = ['aPos', 'aVel', 'aLook', 'aCol'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
  for (let i = 0; i < MAX; i++) attr[0].array[i * 4 + 3] = -99;
  const uTime = { value: 0 }, uWind = { value: ctx.wind.dir };
  const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const mat = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, ...blend });
  const mesh = new THREE.Mesh(g, mat(VERT, FRAG, { uTime, uWind })); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.visible = false; below(mesh);
  let head = 0, lastEmit = -9, from = -1, count = 0;
  const put = (x, y, z, vx, vy, vz, life, size, type, drag, r, gr, b, a, delay = 0) => {
    const o = head * 4, P = attr[0].array, V = attr[1].array, K = attr[2].array, C = attr[3].array; if (from < 0) from = head; count++;
    P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = uTime.value + delay; V[o] = vx; V[o + 1] = vy; V[o + 2] = vz; V[o + 3] = life;
    K[o] = size; K[o + 1] = type; K[o + 2] = R(); K[o + 3] = drag; C[o] = r; C[o + 1] = gr; C[o + 2] = b; C[o + 3] = a;
    head = (head + 1) % MAX; lastEmit = Math.max(lastEmit, uTime.value + delay + life);
  };
  const N = n => Math.ceil(n * (low ? 0.4 : 1));
  // Shock ring: an annulus draped over the terrain as it grows. Two pooled.
  const ringG = new THREE.RingGeometry(0.72, 1, 72, 5); ringG.rotateX(-Math.PI / 2);
  const rings = [0, 1].map(() => {
    const geo = ringG.clone(), m = new THREE.Mesh(geo, mat('varying float vR; attribute float r; void main(){ vR=r; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      `varying float vR; uniform float uK; uniform vec3 uC; void main(){ float a=vR*vR*vR*(1.-smoothstep(.93,1.,vR))*(1.-uK)*(1.-uK); gl_FragColor=vec4(uC,1.);\n${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a*.7,a*.1); }`, { uK: { value: 1 }, uC: { value: new THREE.Color() } }));
    const p = geo.attributes.position, r = new Float32Array(p.count); for (let i = 0; i < p.count; i++) r[i] = (Math.hypot(p.getX(i), p.getZ(i)) - 0.72) / 0.28;
    geo.setAttribute('r', new THREE.BufferAttribute(r, 1)); m.visible = false; m.frustumCulled = false; m.renderOrder = 19; below(m); return { m, base: p.array.slice(), t: 9, dur: 1, radius: 1, pos: new THREE.Vector3() };
  });
  // Stillness: a dome read mostly at its rim, with slow bands drifting up it.
  const uA = { value: 0 }, dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), mat('varying vec3 vN,vV,vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }',
    `varying vec3 vN,vV,vP; uniform float uTime,uA; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6); float w=.5+.5*sin(vP.y*26.-uTime*1.4+sin(atan(vP.z,vP.x)*5.+uTime*.4)*1.5);
    float g=1.-smoothstep(0.,.12,abs(vP.y-.03)); float a=(f*.42+f*w*.22+g*.16)*uA; gl_FragColor=vec4(.42,.72,.8,1.);\n${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a,a*.25); }`, { uTime, uA }));
  dome.visible = false; dome.renderOrder = 18; below(dome); let domeT = 0, domeR = 1;
  // Axe trail: a ribbon between blade tip and heel when the character exposes them, otherwise a swept arc.
  const TR = 18, tp = new Float32Array(TR * 6), ta = new Float32Array(TR * 2), tg = new THREE.BufferGeometry(), ti = [];
  for (let i = 0; i < TR - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('edge', new THREE.BufferAttribute(ta, 1)); tg.setIndex(ti);
  const uT = { value: 0 }, trail = new THREE.Mesh(tg, mat('attribute float edge; varying float vE,vI; void main(){ vE=mod(edge,2.); vI=floor(edge/2.)/18.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `varying float vE,vI; uniform float uT; void main(){ float a=pow(1.-vI,2.)*pow(vE,1.6)*.3*uT; gl_FragColor=vec4(.72,.78,.82,1.);\n${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a,a*.35); }`, { uT }));
  for (let i = 0; i < TR; i++) { ta[i * 2] = i * 2 + 1; ta[i * 2 + 1] = i * 2; } trail.frustumCulled = false; trail.visible = false; trail.renderOrder = 21; below(trail);
  let trailT = 0, trailNew = false; const tip = new THREE.Vector3(), heel = new THREE.Vector3();
  const au = { uK: { value: 0 } }, arc = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.75, 40, 1, 0, 2.5), mat('varying float vA,vR; void main(){ vA=atan(position.y,position.x)/2.5; vR=length(position.xy)-.75; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `varying float vA,vR; uniform float uK; void main(){ float d=uK*1.5-vA; float a=smoothstep(0.,.04,d)*(1.-smoothstep(0.,.55,d))*pow(clamp(vR,0.,1.),1.8)*(1.-smoothstep(.94,1.,vR))*.34*(1.-smoothstep(.7,1.,uK)); gl_FragColor=vec4(.8,.86,.9,1.);\n${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a,a*.3); }`, au));
  arc.visible = false; arc.renderOrder = 21; arc.rotation.order = 'YXZ'; below(arc); let arcT = 1, arcDur = 1;
  const lights = Array.from({ length: ctx.lite ? 0 : low ? 1 : 2 }, () => { const l = new THREE.PointLight(0xffffff, 0, 24, 1.8); below(l); return { l, t: 1, dur: 1, peak: 0 }; });
  let ln = 0; const flash = (pos, color, peak, dur, y = 1.2) => { if (!lights.length) return; const L = lights[ln++ % lights.length]; L.l.color.set(color); L.l.position.set(pos.x, pos.y + y, pos.z); L.peak = peak; L.dur = dur; L.t = 0; };
  const fx = {
    put, flash,
    ring(pos, radius, dur, color) { const r = rings[0].t / rings[0].dur > rings[1].t / rings[1].dur ? rings[0] : rings[1]; r.pos.copy(pos); r.radius = radius; r.dur = dur; r.t = 0; r.m.material.uniforms.uC.value.set(color); r.m.visible = true; },
    swing(pos, yaw, kind, reach, dur = 0.24) {
      if (ctx.player?.axeTip) { trailT = dur; trailNew = true; return; }
      arc.position.set(pos.x, pos.y + (kind === 'heavy' ? 1.35 : 1.15), pos.z); arc.rotation.set(kind === 'heavy' ? -0.25 : -1.35, yaw + Math.PI, 0.3); arc.scale.set(kind === 'light2' ? -reach : reach, reach, reach); arcT = 0; arcDur = dur; arc.visible = true;
    },
    blood(pos, dir, kind) { // husks shed black water; living things bleed
      const wet = kind === 'husk', r = wet ? 0.05 : 0.16, gr = wet ? 0.07 : 0.012, b = wet ? 0.06 : 0.01, h = kind === 'stag' ? 1.8 : kind === 'hound' ? 0.6 : 1.1;
      for (let i = 0; i < N(18); i++) put(pos.x, pos.y + h + R() * 0.4, pos.z, dir.x * (2 + R() * 4) + (R() - 0.5) * 3, 1.5 + R() * 3, dir.z * (2 + R() * 4) + (R() - 0.5) * 3, 0.45 + R() * 0.4, 0.035 + R() * 0.05, 2, 1.2, r, gr, b, 0.95);
      for (let i = 0; i < N(4); i++) put(pos.x, pos.y + h, pos.z, dir.x * 1.4 + (R() - 0.5), 0.4, dir.z * 1.4 + (R() - 0.5), 0.5, 0.16, 2, 3, r, gr, b, 0.5);
    },
    sparks(pos, n = 22) { for (let i = 0; i < N(n); i++) put(pos.x, pos.y, pos.z, (R() - 0.5) * 9, 1 + R() * 5, (R() - 0.5) * 9, 0.25 + R() * 0.4, 0.014 + R() * 0.012, 0, 1.5, 9, 4.6, 1.5, 1); flash(pos, 0xffb46a, 14, 0.14, 0); },
    dust(pos, n = 14, r = 0.8) { for (let i = 0; i < N(n); i++) { const a = R() * 6.28; put(pos.x + Math.cos(a) * r * 0.4, pos.y + 0.1, pos.z + Math.sin(a) * r * 0.4, Math.cos(a) * r * 2, 0.4 + R() * 0.8, Math.sin(a) * r * 2, 0.9 + R() * 0.8, 0.22 + R() * 0.2, 2, 2.2, 0.3, 0.26, 0.19, 0.3); } },
    toll(pos, radius) {
      fx.ring(pos, radius, 0.7, 0xffdca0); fx.ring(pos, radius * 0.72, 0.95, 0x9db4b8); flash(pos, 0xffd9a0, 60, 0.45);
      for (let i = 0; i < N(90); i++) { const a = R() * 6.28, s = radius * (1.6 + R() * 1.4), x = Math.cos(a), z = Math.sin(a); put(pos.x + x * 0.7, pos.y + 0.12, pos.z + z * 0.7, x * s, 0.5 + R() * 1.6, z * s, 0.8 + R() * 0.9, 0.2 + R() * 0.35, 2, 2.6, 0.34, 0.3, 0.23, 0.32); }
      for (let i = 0; i < N(50); i++) { const a = R() * 6.28, s = radius * 1.9; put(pos.x, pos.y + 1, pos.z, Math.cos(a) * s, R() * 2.4, Math.sin(a) * s, 0.5 + R() * 0.4, 0.012 + R() * 0.01, 0, 2.2, 5, 3.8, 2.2, 0.9); }
    },
    ember(pos, dir, range) {
      const base = Math.atan2(dir.z, dir.x); flash({ x: pos.x + dir.x * 3, y: pos.y, z: pos.z + dir.z * 3 }, 0xff7a2a, 90, 1.1);
      for (let i = 0; i < N(190); i++) { const a = base + (R() - 0.5) * 1.15, s = range * (0.9 + R() * 1.6); put(pos.x + Math.cos(a) * 0.6, pos.y + 0.75 + R() * 0.4, pos.z + Math.sin(a) * 0.6, Math.cos(a) * s, (R() - 0.35) * 1.6, Math.sin(a) * s, 0.5 + R() * 0.6, 0.3 + R() * 0.42, 1, 2.3, 3.4, 1.35, 0.4, 0.55, R() * 0.28); }
      for (let i = 0; i < N(90); i++) { const a = base + (R() - 0.5) * 1.3, s = range * (1 + R() * 2); put(pos.x, pos.y + 1, pos.z, Math.cos(a) * s, R() * 3.4, Math.sin(a) * s, 0.6 + R() * 1.1, 0.01 + R() * 0.012, 0, 2, 10, 3.4, 0.7, 1, R() * 0.2); }
      for (let i = 0; i < N(26); i++) { const a = base + (R() - 0.5), s = range * R() * 1.5; put(pos.x, pos.y + 1, pos.z, Math.cos(a) * s, 0.8, Math.sin(a) * s, 1.6 + R(), 0.5, 2, 2, 0.05, 0.045, 0.04, 0.3, 0.3); }
    },
    burn(pos) { put(pos.x + (R() - 0.5) * 0.5, pos.y + 0.3 + R() * 1.1, pos.z + (R() - 0.5) * 0.5, 0, 0.6 + R(), 0, 0.5 + R() * 0.3, 0.2 + R() * 0.16, 1, 1, 3.2, 1.25, 0.35, 0.6); },
    still(pos, radius) { dome.position.copy(pos); domeT = 0; domeR = radius; dome.visible = true; flash(pos, 0x8fd6e6, 40, 1.4, 2);
      for (let i = 0; i < N(110); i++) { const a = R() * 6.28, d = Math.sqrt(R()) * radius * 0.95; put(pos.x + Math.cos(a) * d, pos.y + 0.2 + R() * radius * 0.6, pos.z + Math.sin(a) * d, 0, 0.03, 0, 3 + R() * 4, 0.02 + R() * 0.03, 3, 1, 1.6, 2.6, 2.9, 0.8, R() * 0.6); } },
    stillMove(pos) { dome.position.copy(pos); },
    stillFade(k) { uA.value = k; if (k <= 0) dome.visible = false; },
    pickup(pos) { for (let i = 0; i < N(12); i++) put(pos.x + (R() - 0.5) * 0.4, pos.y + 0.2 + R() * 0.4, pos.z + (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0.6, (R() - 0.5) * 0.4, 0.9, 0.025, 3, 1, 1.6, 1.4, 0.8, 0.9); },
    update(dt) {
      uTime.value += dt; mesh.visible = uTime.value < lastEmit;
      if (from >= 0) { const whole = from + count > MAX; for (const a of attr) { a.clearUpdateRanges(); if (!whole) a.addUpdateRange(from * 4, count * 4); a.needsUpdate = true; } from = -1; count = 0; }
      for (const r of rings) if (r.m.visible) {
        r.t += dt; const k = Math.min(1, r.t / r.dur), s = r.radius * (1 - (1 - k) ** 2.4), p = r.m.geometry.attributes.position, b = r.base; r.m.material.uniforms.uK.value = k; r.m.position.set(r.pos.x, 0, r.pos.z);
        for (let i = 0; i < p.count; i++) { const x = b[i * 3] * s, z = b[i * 3 + 2] * s; p.setXYZ(i, x, Math.max(ctx.ground.heightAt(r.pos.x + x, r.pos.z + z), 0.4) + 0.14, z); } p.needsUpdate = true; if (k >= 1) r.m.visible = false;
      }
      if (dome.visible) { domeT += dt; dome.scale.setScalar(domeR * (1 - Math.exp(-domeT * 5))); }
      if (arc.visible) { arcT += dt; au.uK.value = arcT / arcDur; if (arcT >= arcDur) arc.visible = false; }
      if (trailT > 0) {
        trailT -= dt; trail.visible = trailT > 0; uT.value = Math.min(1, trailT * 12); ctx.player.axeTip(tip); ctx.player.axeHeel(heel);
        if (trailNew) { for (let i = 0; i < TR; i++) { tip.toArray(tp, i * 6); heel.toArray(tp, i * 6 + 3); } trailNew = false; } else { tp.copyWithin(6, 0, (TR - 1) * 6); tip.toArray(tp, 0); heel.toArray(tp, 3); }
        tg.attributes.position.needsUpdate = true;
      }
      for (const L of lights) if (L.t < L.dur) { L.t += dt; const k = Math.max(0, 1 - L.t / L.dur); L.l.intensity = L.peak * k * k * (0.85 + R() * 0.15); } else L.l.intensity = 0;
    },
  };
  return fx;
}
