/* ==========================================================================
   POST: HDR scene target (+depth) -> bloom -> lens uber-shader -> screen
   Lens indices: 0 PRISM, 1 SILHOUETTE, 2 PIXEL, 3 VECTOR
   The uber-shader holds every lens, so switching never compiles anything:
   a transition just changes uniforms (radial wipe A -> B with prism fringe).
   ========================================================================== */
PF.post = (() => {
  const { renderer, scene, camera } = PF.R;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the lens shader
  const size = new THREE.Vector2();
  const isGL2 = renderer.capabilities.isWebGL2;

  let msaa = 4, bloomOn = true;
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  function makeSceneRT(w, h) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: isGL2 ? msaa : 0,
      depthTexture: new THREE.DepthTexture(w, h),
    });
    rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
    rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    return rt;
  }
  const half = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  let sceneRT = makeSceneRT(1, 1);
  const bloomA = half(), bloomB = half();

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  /* ---------- bloom: bright-pass downsample + separable gaussian ---------- */
  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } },
    vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tSrc, vUv + uTexel*vec2(-1.,-1.)).rgb + texture2D(tSrc, vUv + uTexel*vec2(1.,-1.)).rgb
               + texture2D(tSrc, vUv + uTexel*vec2(-1.,1.)).rgb + texture2D(tSrc, vUv + uTexel*vec2(1.,1.)).rgb;
        c *= 0.25;
        float l = dot(c, vec3(0.299,0.587,0.114));
        c *= smoothstep(1.0, 2.2, l);
        gl_FragColor = vec4(min(c, vec3(12.0)), 1.0);
      }`,
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
        c += (texture2D(tSrc, vUv + uDir*1.3846153846).rgb + texture2D(tSrc, vUv - uDir*1.3846153846).rgb) * 0.3162162162;
        c += (texture2D(tSrc, vUv + uDir*3.2307692308).rgb + texture2D(tSrc, vUv - uDir*3.2307692308).rgb) * 0.0702702703;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

  /* ---------- lens uber-shader ---------- */
  const U = {
    tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uAspect: { value: 1 },
    uLensA: { value: 0 }, uLensB: { value: 0 }, uMix: { value: 0 }, uOrigin: { value: new THREE.Vector2(0.5, 0.5) },
    uNear: { value: camera.near }, uFar: { value: camera.far }, uExposure: { value: 1.05 },
    uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
    uPixelW: { value: 320 }, uFlash: { value: 0 }, uFloorY: { value: 0 },
    uPal: { value: [] }, uSil: { value: [] },
  };
  const hexes = (a) => a.map((h) => new THREE.Color().setHex(h).convertLinearToSRGB());
  // palettes are display-space; setHex converts to linear, so convert back
  const PALETTES = {
    prism: [0x0d0b1a, 0x2b2140, 0x4a3a6b, 0x7d6bb0, 0xb8b0e8, 0xf2f0ff, 0x5ff0c8, 0x2a9d8f, 0x1e5a6b, 0xffb84d, 0xe0743a, 0x8c3a2e, 0xff5f8f, 0xa83a6b, 0x5fa8ff, 0x2c5ab8],
    coast: [0x0b0f24, 0x17306b, 0x2463b0, 0x3fa0e0, 0x8fe3f0, 0xf6f4e8, 0xf2d79a, 0xd9ac62, 0x9c6b3a, 0x1f5a3a, 0x3c9a4e, 0x9be06a, 0xe84a4a, 0xff8fa8, 0xff9a3c, 0x5a3a2a],
  };
  const SILS = {
    dusk: [0xfde0b3, 0xef806b, 0xd1756f, 0x61394f, 0x170f1f],
    dawn: [0xe9f1ff, 0xa9b8e6, 0x9aa6d6, 0x404a7a, 0x10142a],
  };
  U.uPal.value = hexes(PALETTES.prism);
  U.uSil.value = hexes(SILS.dusk);
  const lensMat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: /* glsl */ `
      uniform sampler2D tScene, tDepth, tBloom;
      uniform vec2 uRes, uOrigin; uniform float uTime, uAspect, uLensA, uLensB, uMix, uNear, uFar, uExposure, uPixelW, uFlash;
      uniform mat4 uProjInv, uCamWorld;
      uniform vec3 uSil[5]; uniform float uFloorY;
      varying vec2 vUv;

      vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
      vec3 aces(vec3 c){
        const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
        const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
        c *= uExposure/0.6; c = I*c; c = RRTAndODTFit(c); c = O*c; return clamp(c,0.,1.);
      }
      vec3 toSRGB(vec3 c){ return mix(pow(c, vec3(0.41666))*1.055-0.055, c*12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
      vec3 display(vec3 lin){ return toSRGB(aces(lin)); }
      float luma(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
      vec3 sceneLin(vec2 uv){ return texture2D(tScene, uv).rgb; }
      vec3 bloom(vec2 uv){ return texture2D(tBloom, uv).rgb; }
      float rawDepth(vec2 uv){ return texture2D(tDepth, uv).x; }
      float linDepth(float z){ float n = z*2.-1.; return (2.*uNear*uFar)/(uFar+uNear-n*(uFar-uNear)); }
      float depthAt(vec2 uv){ return linDepth(rawDepth(uv)); }
      vec3 worldPos(vec2 uv, float z){ vec4 v = uProjInv*vec4(uv*2.-1., z*2.-1., 1.); v /= v.w; return (uCamWorld*v).xyz; }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      // inverse-depth laplacian: ~0 on planes, large on silhouettes/creases
      float depthEdge(vec2 uv, vec2 px, float d){
        float ic = 1./d;
        float l = 1./depthAt(uv-vec2(px.x,0.)), r = 1./depthAt(uv+vec2(px.x,0.));
        float u = 1./depthAt(uv+vec2(0.,px.y)), b = 1./depthAt(uv-vec2(0.,px.y));
        return (abs(l+r-2.*ic)+abs(u+b-2.*ic))/ic;
      }

      /* ---- 0: PRISM (native, with bloom + light chromatic aberration) ---- */
      vec3 lensPrism(vec2 uv){
        vec2 d = uv-0.5; float k = dot(d,d)*0.012;
        vec3 lin = vec3(sceneLin(uv+d*k).r, sceneLin(uv).g, sceneLin(uv-d*k).b);
        lin += bloom(uv)*0.9;
        return display(lin);
      }

      /* ---- 1: SILHOUETTE (flat layered shapes, banded sky, glowing accents) ---- */
      vec3 lensSilhouette(vec2 uv){
        float z = rawDepth(uv); float d = linDepth(z);
        vec3 lin = sceneLin(uv);
        vec3 skyTop = uSil[0], skyBot = uSil[1], far = uSil[2];
        vec3 wp = worldPos(uv, z);
        float up = abs(normalize(cross(dFdx(wp), dFdy(wp))).y);
        vec3 col;
        if (d > 220.) {
          float t = clamp((uv.y-0.25)/0.75, 0., 1.);
          t = floor(t*7.)/7.;
          col = mix(skyBot, skyTop, t);
          vec2 sp = (uv-vec2(0.72,0.7))*vec2(uAspect,1.);
          col = mix(col, vec3(1.,0.96,0.86), 1.-smoothstep(0.085,0.09,length(sp)));
        } else {
          float fogT = clamp((d-5.)/75., 0., 1.);
          float band = floor(fogT*5.+0.5)/5.;
          if (up > 0.75) col = mix(uSil[3], far, band*0.95);
          else col = mix(uSil[4], far*0.93, band*0.9);
          float e = depthEdge(uv, 1.5/uRes, d);
          col = mix(col, far*1.18, clamp(e*12.,0.,1.)*0.45*(1.-band));
        }
        float acc = smoothstep(1.0, 2.0, luma(lin));
        col = mix(col, min(display(lin)*1.15, vec3(1.)), acc);
        col += bloom(uv)*0.25;
        return col;
      }

      /* ---- 2: PIXEL (low-res grid, outlines, ordered dither, 16-colour palette) ---- */
      uniform vec3 uPal[16];
      float bayer2(vec2 a){ a = floor(a); return fract(a.x/2. + a.y*a.y*0.75); }
      float bayer4(vec2 a){ return bayer2(0.5*a)*0.25 + bayer2(a); }
      vec3 nearestPal(vec3 c){
        vec3 best = uPal[0]; float bd = 1e9;
        for (int i = 0; i < 16; i++){ vec3 q = c-uPal[i]; q *= vec3(0.9,1.2,0.7); float dd = dot(q,q); if (dd < bd){ bd = dd; best = uPal[i]; } }
        return best;
      }
      vec3 lensPixel(vec2 uv){
        vec2 grid = vec2(uPixelW, floor(uPixelW/uAspect));
        vec2 cell = floor(uv*grid); vec2 puv = (cell+0.5)/grid; vec2 px = 1./grid;
        vec3 lin = sceneLin(puv) + bloom(puv)*0.6;
        vec3 c = display(lin);
        float dc = depthAt(puv);
        float dn = min(min(depthAt(puv+vec2(px.x,0.)), depthAt(puv-vec2(px.x,0.))), min(depthAt(puv+vec2(0.,px.y)), depthAt(puv-vec2(0.,px.y))));
        float outline = step(0.07, (dc-dn)/dc) * step(dn, 200.);
        c = pow(c, vec3(0.9)) * 1.05;
        c += (bayer4(cell)-0.5)*0.08;
        c = nearestPal(c);
        if (outline > 0.5) c = uPal[0];
        return c;
      }

      /* ---- 3: VECTOR (neon wireframe edges on black, floor grid, glow, scanlines) ---- */
      vec3 lensVector(vec2 uv){
        float z = rawDepth(uv); float d = linDepth(z);
        vec3 lin = sceneLin(uv);
        vec3 base = display(lin);
        vec2 px = 1./uRes;
        float e1 = smoothstep(0.015, 0.06, depthEdge(uv, px*1.2, d));
        float e2 = smoothstep(0.015, 0.06, depthEdge(uv, px*3.0, d));
        float ll = luma(display(sceneLin(uv-vec2(px.x,0.)))), lr = luma(display(sceneLin(uv+vec2(px.x,0.))));
        float lu = luma(display(sceneLin(uv+vec2(0.,px.y)))), lb = luma(display(sceneLin(uv-vec2(0.,px.y))));
        float el = smoothstep(0.10, 0.28, abs(ll-lr)+abs(lu-lb));
        float edge = max(e1, el*0.8);
        vec3 hue = base / max(max(base.r, base.g), max(base.b, 0.05));
        vec3 neon = mix(vec3(0.30,1.0,0.92), hue, 0.55);
        neon = mix(neon, vec3(0.65,0.32,1.0), clamp(d/90., 0., 1.)*0.65);
        vec3 col = vec3(0.012,0.008,0.035);
        vec3 wp = worldPos(uv, z);
        float up = abs(normalize(cross(dFdx(wp), dFdy(wp))).y);
        if (d < 220.) {
          if (up > 0.9) {
            vec2 g = abs(fract(wp.xz/2.)-0.5);
            float w = 0.012 + d*0.0016;
            float gl = 1.-smoothstep(0., w, min(g.x, g.y));
            col += vec3(0.30,0.14,0.62)*gl*(1.-clamp(d/70.,0.,1.));
          }
        } else {
          col += base*0.18*vec3(0.5,0.4,1.0);
        }
        col += neon*edge*1.25 + neon*e2*0.22;
        col += base*0.05;
        float acc = smoothstep(1.0, 2.0, luma(lin));
        col = mix(col, base*1.2, acc*0.8);
        col += bloom(uv)*1.1;
        col *= 0.9 + 0.1*sin(uv.y*uRes.y*1.6);
        return col;
      }

      /* ---- 4: PAPER (posterised cut-outs, cream cut edges, drop shadows, fibre grain) ---- */
      vec3 lensPaper(vec2 uv){
        float z = rawDepth(uv); float d = linDepth(z);
        vec3 c = display(sceneLin(uv) + bloom(uv)*0.4);
        float l = luma(c); c = mix(vec3(l), c, 1.35);
        c = floor(clamp(c,0.,1.)*5.0+0.5)/5.0;
        c = mix(c, c*vec3(1.05,0.98,0.88), 0.6);
        vec2 px = 1./uRes;
        float g = vnoise(uv*uRes*0.35)*0.5 + vnoise(uv*uRes*0.08)*0.5;
        if (d > 220.) {
          float t = floor(clamp(uv.y,0.,1.)*6.)/6.;
          return mix(vec3(0.98,0.86,0.70), vec3(0.62,0.80,0.92), t) * (0.94 + 0.08*g);
        }
        float ds = depthAt(uv + vec2(-6., 6.)*px);
        c *= 1.0 - 0.34*step(0.5, d-ds)*step(ds, 200.);
        float edge = smoothstep(0.02, 0.08, depthEdge(uv, px*2.2, d));
        c = mix(c, vec3(0.98,0.95,0.86), edge*0.9);
        c *= 0.92 + 0.12*g;
        float acc = smoothstep(1.0, 2.0, luma(sceneLin(uv)));
        return mix(c, display(sceneLin(uv)), acc*0.6);
      }

      /* ---- 5: TOON (1930s rubber-hose: boiling ink lines, sepia tones, film grain) ---- */
      vec3 lensToon(vec2 uv){
        float ft = floor(uTime*12.)/12.;
        vec2 u = uv + vec2(vnoise(uv*7.+ft*3.)-0.5, vnoise(uv*7.+ft*3.+17.)-0.5)*0.003;
        float z = rawDepth(u); float d = linDepth(z);
        vec3 c = display(sceneLin(u) + bloom(u)*0.3);
        float l = luma(c);
        float tone = l < 0.2 ? 0.12 : l < 0.45 ? 0.46 : l < 0.75 ? 0.78 : 0.97;
        vec3 col = vec3(tone)*vec3(1.0,0.93,0.78);
        vec2 px = 1./uRes;
        if (d > 220.) col = vec3(0.93,0.86,0.70)*(0.88 + 0.12*uv.y);
        else {
          float e = smoothstep(0.015, 0.05, depthEdge(u, px*1.8, d));
          float ll = luma(display(sceneLin(u-vec2(px.x*1.5,0.)))), lr = luma(display(sceneLin(u+vec2(px.x*1.5,0.))));
          float lu = luma(display(sceneLin(u+vec2(0.,px.y*1.5)))), lb = luma(display(sceneLin(u-vec2(0.,px.y*1.5))));
          float el = smoothstep(0.15, 0.35, abs(ll-lr)+abs(lu-lb));
          col *= 1.0 - max(e, el)*0.92;
        }
        col *= 0.94 + 0.06*sin(ft*41.);
        col += (hash(uv*uRes*0.5 + ft*91.) - 0.5)*0.09;
        float sx = hash(vec2(ft, 3.1));
        col *= 1.0 - 0.6*step(abs(uv.x - sx), 0.0012)*step(0.6, hash(vec2(ft, 7.)));
        vec2 v = uv - 0.5; col *= 1.0 - dot(v,v)*1.2;
        return col;
      }

      /* ---- 6: BLUEPRINT (cyanotype paper, white construction lines, grid) ---- */
      vec3 lensBlueprint(vec2 uv){
        float z = rawDepth(uv); float d = linDepth(z);
        vec3 wp = worldPos(uv, z);
        float up = abs(normalize(cross(dFdx(wp), dFdy(wp))).y);
        vec3 lin = sceneLin(uv);
        vec2 px = 1./uRes;
        vec3 paper = vec3(0.10, 0.30, 0.58);
        vec2 g = fract(uv*uRes/24.);
        vec3 col = paper + vec3(0.05,0.09,0.14)*min(1., step(g.x, 1./24.) + step(g.y, 1./24.));
        if (d < 220.) {
          col = mix(col, paper*1.3, up > 0.75 ? 0.5 : 0.22);
          if (up > 0.9) { vec2 gg = abs(fract(wp.xz)-0.5); float w = 0.02 + d*0.001; col += vec3(0.25,0.45,0.7)*(1.-smoothstep(0., w, min(gg.x, gg.y)))*0.5*(1.-clamp(d/70.,0.,1.)); }
          float e = smoothstep(0.015, 0.06, depthEdge(uv, px*1.3, d));
          float ll = luma(display(sceneLin(uv-vec2(px.x,0.)))), lr = luma(display(sceneLin(uv+vec2(px.x,0.))));
          float lu = luma(display(sceneLin(uv+vec2(0.,px.y)))), lb = luma(display(sceneLin(uv-vec2(0.,px.y))));
          float el = smoothstep(0.12, 0.3, abs(ll-lr)+abs(lu-lb));
          col = mix(col, vec3(0.92,0.97,1.0), max(e, el*0.7));
        }
        col = mix(col, vec3(1.0,0.95,0.7), smoothstep(1.0, 2.0, luma(lin))*0.7);
        return col + bloom(uv)*0.4;
      }

      /* ---- 7: CLAY (stop-motion jitter, saturated warm plasticine, fingerprints) ---- */
      vec3 lensClay(vec2 uv){
        float ft = floor(uTime*12.)/12.;
        vec2 u = uv + (vec2(hash(vec2(ft,1.)), hash(vec2(ft,2.)))-0.5)*0.0015;
        float z = rawDepth(u); float d = linDepth(z);
        if (d > 220.) return mix(vec3(0.97,0.80,0.62), vec3(0.62,0.78,0.97), clamp(uv.y,0.,1.));
        vec3 wp = worldPos(u, z);
        vec3 c = display(sceneLin(u) + bloom(u)*0.3);
        float l = luma(c); c = mix(vec3(l), c, 1.9)*vec3(1.14,1.0,0.82);
        c = mix(c, floor(clamp(c,0.,1.)*6.0+0.5)/6.0, 0.55);
        float n1 = vnoise(wp.xz*3.0 + wp.y*2.0), n2 = vnoise(wp.xy*3.0 + 9.0), n3 = vnoise(wp.yz*3.0 + 4.0);
        float f = sin((length(fract(wp.xz*0.8 + wp.y*0.3)-0.5) + n1*0.3)*60.)*0.5 + 0.5;
        c *= 0.82 + 0.42*(n1+n2+n3)/3.0 - 0.1*f;
        c *= 1.0 - smoothstep(0.015, 0.07, depthEdge(u, 2.5/uRes, d))*0.65;
        return clamp(c, 0., 1.);
      }

      /* ---- 8: ASCII (scene re-rendered as phosphor glyphs) ---- */
      float asciiChar(vec2 p, int n){
        p = floor(p*vec2(-4.,4.) + 2.5);
        if (clamp(p.x,0.,4.) == p.x && clamp(p.y,0.,4.) == p.y) { int a = int(round(p.x) + 5.*round(p.y)); if (((n >> a) & 1) == 1) return 1.; }
        return 0.;
      }
      vec3 lensAscii(vec2 uv){
        vec2 cell = vec2(8., 12.)*max(1., uRes.y/900.);
        vec2 pix = uv*uRes;
        vec2 cuv = (floor(pix/cell)*cell + cell*0.5)/uRes;
        float d = depthAt(cuv);
        vec3 c = display(sceneLin(cuv) + bloom(cuv)*0.5);
        float g = luma(c);
        if (d > 220.) g *= 0.35;
        int n = 4096;
        if (g > 0.2) n = 65600; if (g > 0.3) n = 332772; if (g > 0.4) n = 15255086; if (g > 0.5) n = 23385164;
        if (g > 0.6) n = 15252014; if (g > 0.7) n = 13199452; if (g > 0.8) n = 11512810;
        vec2 p = mod(pix/cell, 1.0)*2.0 - 1.0;
        float ch = asciiChar(p, n);
        vec3 hue = c / max(max(c.r, c.g), max(c.b, 0.05));
        vec3 col = mix(vec3(0.35,1.0,0.45), hue, 0.35)*ch*(0.35 + g*1.1) + vec3(0.0,0.04,0.01);
        return col*(0.9 + 0.1*sin(uv.y*uRes.y*1.5));
      }

      vec3 lens(float id, vec2 uv){
        if (id < 0.5) return lensPrism(uv);
        if (id < 1.5) return lensSilhouette(uv);
        if (id < 2.5) return lensPixel(uv);
        if (id < 3.5) return lensVector(uv);
        if (id < 4.5) return lensPaper(uv);
        if (id < 5.5) return lensToon(uv);
        if (id < 6.5) return lensBlueprint(uv);
        if (id < 7.5) return lensClay(uv);
        return lensAscii(uv);
      }

      void main(){
        vec3 col;
        if (uMix <= 0.0) col = lens(uLensA, vUv);
        else if (uMix >= 1.0) col = lens(uLensB, vUv);
        else {
          float dist = length((vUv-uOrigin)*vec2(uAspect,1.));
          float n = (vnoise(vUv*9.+uTime*2.)-0.5)*0.08;
          float R = uMix*(length(vec2(uAspect,1.))+0.2);
          float s = dist+n-R;
          col = lens(s < 0. ? uLensB : uLensA, vUv);
          float f = 1.-smoothstep(0., 0.045, abs(s));
          vec3 rainbow = 0.5+0.5*cos(6.2831*(dist*2.5-uTime*1.5+vec3(0.,0.33,0.67)));
          col = mix(col, rainbow*1.3, f*0.85);
        }
        col += uFlash;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });

  function pass(mat, target) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quad, quadCam);
  }

  let w = 1, h = 1;
  function setSize() {
    renderer.getDrawingBufferSize(size);
    w = Math.max(1, size.x); h = Math.max(1, size.y);
    sceneRT.dispose();
    sceneRT = makeSceneRT(w, h);
    const bw = Math.max(1, Math.round(w / 4)), bh = Math.max(1, Math.round(h / 4));
    bloomA.setSize(bw, bh); bloomB.setSize(bw, bh);
    U.uRes.value.set(w, h);
    U.uAspect.value = w / h;
    // pixel grid: ~320 cells across on desktop, fewer on small screens
    U.uPixelW.value = Math.round(clamp(innerWidth / 3.2, 200, 400));
  }

  return {
    U, setSize,
    setFeatures(t) { const m = t.msaa || 0; bloomOn = !!t.bloom; if (m !== msaa) { msaa = m; setSize(); } },
    setLook(pal = 'prism', sil = 'dusk', floorY = 0) { U.uPal.value = hexes(PALETTES[pal] || PALETTES.prism); U.uSil.value = hexes(SILS[sil] || SILS.dusk); U.uFloorY.value = floorY; },
    get sceneRT() { return sceneRT; },
    render(t) {
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);
      // bloom (skipped on the low tier)
      if (bloomOn) {
      brightMat.uniforms.tSrc.value = sceneRT.texture;
      brightMat.uniforms.uTexel.value.set(1 / w, 1 / h);
      pass(brightMat, bloomA);
      blurMat.uniforms.tSrc.value = bloomA.texture; blurMat.uniforms.uDir.value.set(1.6 / bloomA.width, 0);
      pass(blurMat, bloomB);
      blurMat.uniforms.tSrc.value = bloomB.texture; blurMat.uniforms.uDir.value.set(0, 1.6 / bloomA.height);
      pass(blurMat, bloomA);
      }
      // lens composite
      U.tScene.value = sceneRT.texture;
      U.tDepth.value = sceneRT.depthTexture;
      U.tBloom.value = bloomOn ? bloomA.texture : black;
      U.uTime.value = t;
      U.uNear.value = camera.near; U.uFar.value = camera.far;
      U.uProjInv.value.copy(camera.projectionMatrixInverse);
      U.uCamWorld.value.copy(camera.matrixWorld);
      pass(lensMat, null);
    },
  };
})();
