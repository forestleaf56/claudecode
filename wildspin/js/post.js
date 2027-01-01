// Lightweight post-processing: HDR scene target (MSAA), progressive bloom,
// ACES tone mapping, colour grade, vignette, hit feedback (chromatic
// aberration, damage vignette, white flash) and subtle film grain.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const THRESH = `uniform sampler2D tex; uniform float threshold, knee; uniform vec2 texel; varying vec2 vUv;
void main(){
  // 4-tap box prefilter while downsampling, then a soft-knee threshold
  vec3 c = texture2D(tex, vUv + texel * vec2(-0.5,-0.5)).rgb + texture2D(tex, vUv + texel * vec2(0.5,-0.5)).rgb
         + texture2D(tex, vUv + texel * vec2(-0.5, 0.5)).rgb + texture2D(tex, vUv + texel * vec2(0.5, 0.5)).rgb;
  c *= 0.25;
  c = min(c, vec3(24.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float w = max(soft, br - threshold) / max(br, 1e-4);
  gl_FragColor = vec4(c * w, 1.0);
}`;

const DOWN = `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tex, vUv).rgb * 4.0;
  c += texture2D(tex, vUv + texel * vec2(-1.0,-1.0)).rgb;
  c += texture2D(tex, vUv + texel * vec2( 1.0,-1.0)).rgb;
  c += texture2D(tex, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(tex, vUv + texel * vec2( 1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}`;

const UP = `uniform sampler2D tex, base; uniform vec2 texel; uniform float radius; varying vec2 vUv;
void main(){
  vec2 o = texel * radius;
  vec3 c = texture2D(tex, vUv + vec2(-o.x, 0.0)).rgb * 2.0 + texture2D(tex, vUv + vec2(o.x, 0.0)).rgb * 2.0
         + texture2D(tex, vUv + vec2(0.0, -o.y)).rgb * 2.0 + texture2D(tex, vUv + vec2(0.0, o.y)).rgb * 2.0
         + texture2D(tex, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tex, vUv + vec2(o.x, -o.y)).rgb
         + texture2D(tex, vUv + vec2(-o.x, o.y)).rgb + texture2D(tex, vUv + vec2(o.x, o.y)).rgb;
  gl_FragColor = vec4(texture2D(base, vUv).rgb + c / 12.0, 1.0);
}`;

const COMPOSITE = `uniform sampler2D tex, bloom; uniform float bloomStr, vig, sat, contrast, aberr, hurt, flash, time, grain, fade;
uniform vec3 tint, flashCol; uniform vec2 aspect; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 d = vUv - 0.5;
  vec3 c;
  if (aberr > 0.001) {
    vec2 off = d * aberr * 0.02;
    c = vec3(texture2D(tex, vUv + off).r, texture2D(tex, vUv).g, texture2D(tex, vUv - off).b);
  } else c = texture2D(tex, vUv).rgb;
  c += texture2D(bloom, vUv).rgb * bloomStr;
  c *= tint;
  c += flashCol * flash;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 g = gl_FragColor.rgb;
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g = mix(vec3(l), g, sat);
  g = (g - 0.5) * contrast + 0.5;
  vec2 dv = d * aspect;
  float r2 = dot(dv, dv);
  g *= 1.0 - vig * smoothstep(0.12, 1.0, r2 * 1.7);
  g = mix(g, vec3(0.78, 0.05, 0.08), hurt * smoothstep(0.2, 0.95, r2 * 1.6) * 0.6);
  g += (hash(vUv * 1000.0 + fract(time) * 37.0) - 0.5) * grain;
  g *= 1.0 - fade;
  gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
}`;

function mat(frag, uniforms, toneMapped = false) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped });
}

export class Post {
  constructor(renderer, { msaa = 4 } = {}) {
    this.r = renderer;
    this.enabled = true;
    this.msaa = renderer.capabilities.isWebGL2 ? msaa : 0;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: true, samples: this.msaa });
    this.levels = 5;
    this.down = []; this.up = [];
    for (let i = 0; i < this.levels; i++) { this.down.push(new THREE.WebGLRenderTarget(4, 4, rtOpts)); this.up.push(new THREE.WebGLRenderTarget(4, 4, rtOpts)); }
    this.mThresh = mat(THRESH, { tex: { value: null }, threshold: { value: 1.05 }, knee: { value: 0.5 }, texel: { value: new THREE.Vector2() } });
    this.mDown = mat(DOWN, { tex: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mUp = mat(UP, { tex: { value: null }, base: { value: null }, texel: { value: new THREE.Vector2() }, radius: { value: 1 } });
    this.mComp = mat(COMPOSITE, {
      tex: { value: this.main.texture }, bloom: { value: null }, bloomStr: { value: 0.55 }, vig: { value: 0.32 }, sat: { value: 1.08 }, contrast: { value: 1.04 },
      aberr: { value: 0 }, hurt: { value: 0 }, flash: { value: 0 }, flashCol: { value: new THREE.Color(1, 1, 1) }, time: { value: 0 }, grain: { value: 0.018 },
      tint: { value: new THREE.Color(1, 1, 1) }, aspect: { value: new THREE.Vector2(1, 1) }, fade: { value: 0 },
    }, true);
    // feedback state (decays automatically)
    this.fx = { aberr: 0, hurt: 0, flash: 0 };
    this.time = 0;
    this.size = new THREE.Vector2();
  }

  setSize() {
    const s = this.r.getDrawingBufferSize(this.size);
    const w = Math.max(1, s.x), h = Math.max(1, s.y);
    this.main.setSize(w, h);
    let lw = Math.max(1, w >> 1), lh = Math.max(1, h >> 1);
    for (let i = 0; i < this.levels; i++) {
      this.down[i].setSize(lw, lh); this.up[i].setSize(lw, lh);
      lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1);
    }
    const a = w / h;
    this.mComp.uniforms.aspect.value.set(Math.sqrt(a), 1 / Math.sqrt(a));
  }

  pass(material, target) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    this.r.render(this.scene, this.cam);
  }

  /** Per-scene look: bloom strength, tint, etc. */
  grade({ bloom = 0.55, threshold = 1.05, tint = '#ffffff', sat = 1.08, contrast = 1.04, vig = 0.32 } = {}) {
    const u = this.mComp.uniforms;
    u.bloomStr.value = bloom; u.sat.value = sat; u.contrast.value = contrast; u.vig.value = vig;
    u.tint.value.set(tint);
    this.mThresh.uniforms.threshold.value = threshold;
  }

  hit(kind, amt = 1) {
    if (this.reduceFlash) return;
    if (kind === 'hurt') { this.fx.hurt = Math.max(this.fx.hurt, amt); this.fx.aberr = Math.max(this.fx.aberr, 0.8 * amt); }
    else if (kind === 'boom') { this.fx.aberr = Math.max(this.fx.aberr, 1.2 * amt); this.fx.flash = Math.max(this.fx.flash, 0.35 * amt); this.mComp.uniforms.flashCol.value.set('#ffd8a0'); }
    else if (kind === 'flash') { this.fx.flash = Math.max(this.fx.flash, 0.5 * amt); this.mComp.uniforms.flashCol.value.set('#ffffff'); }
    else if (kind === 'aberr') this.fx.aberr = Math.max(this.fx.aberr, amt);
  }

  update(dt) {
    this.time += dt;
    const f = this.fx;
    f.aberr = Math.max(0, f.aberr - dt * 3);
    f.hurt = Math.max(0, f.hurt - dt * 1.6);
    f.flash = Math.max(0, f.flash - dt * 2.5);
  }

  render(scene, camera) {
    if (!this.enabled) { this.r.setRenderTarget(null); this.r.render(scene, camera); return; }
    const r = this.r;
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    // bloom: threshold+downsample, progressive downsample, additive upsample
    const d = this.down, u = this.up;
    this.mThresh.uniforms.tex.value = this.main.texture;
    this.mThresh.uniforms.texel.value.set(1 / this.main.width, 1 / this.main.height);
    this.pass(this.mThresh, d[0]);
    for (let i = 1; i < this.levels; i++) {
      this.mDown.uniforms.tex.value = d[i - 1].texture;
      this.mDown.uniforms.texel.value.set(1 / d[i - 1].width, 1 / d[i - 1].height);
      this.pass(this.mDown, d[i]);
    }
    let src = d[this.levels - 1];
    for (let i = this.levels - 2; i >= 0; i--) {
      this.mUp.uniforms.tex.value = src.texture;
      this.mUp.uniforms.base.value = d[i].texture;
      this.mUp.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      this.pass(this.mUp, u[i]);
      src = u[i];
    }
    const c = this.mComp.uniforms;
    c.bloom.value = src.texture;
    c.aberr.value = this.fx.aberr; c.hurt.value = this.fx.hurt; c.flash.value = this.fx.flash; c.time.value = this.time;
    this.pass(this.mComp, null);
  }
}
