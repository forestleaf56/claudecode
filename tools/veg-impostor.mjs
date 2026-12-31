// Renders every tree into .cache/veg/imp_{albedo,normal}.raw (4096^2 RGBA) from 6 azimuths and 2 elevations, and into impl_{albedo,normal}.raw from
// 3 azimuths and 1 elevation in frames twice as wide and high: phones show one frame at a time and gain more from detail than from views.
// veg-finish.py turns them into webp.
// Each species owns a block of 6 by 2 frames, three blocks to a row. Tall species get frames 512 high, bushes and saplings 256.
import { createServer } from 'vite'; import { renderSlot } from './slot.mjs'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs';
const { chromium } = createRequire(path.join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false } }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}`;
await renderSlot(); const browser = await chromium.launch(), page = await browser.newPage(); page.on('console', m => console.log(m.text())); page.on('pageerror', e => console.log('PAGEERR', e.message));
await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })); await page.goto(url + '/blank');
const N = 4096, T = [0, 1, 2, 3].map(() => Buffer.alloc(N * N * 4)), meta = {};
await page.exposeFunction('put', (pass, x, y, w, h, b64) => { const b = Buffer.from(b64, 'base64'), D = T[pass]; for (let j = 0; j < h; j++) b.copy(D, ((y + j) * N + x) * 4, j * w * 4, (j + 1) * w * 4); });
await page.exposeFunction('meta', m => Object.assign(meta, m));
await page.addScriptTag({ type: 'module', content: `
const { loadParts } = await import('/src/world/veg/assets.js'); const { TREES, TALL, FRAME } = await import('/src/world/veg/catalog.js');
const { THREE } = await import('/src/world/veg/assets.js');
window.go = async () => {
  const S = 4096 / 2048, W = FRAME.w * S, SS = 3, r = new THREE.WebGLRenderer({ alpha: true, antialias: false }); r.setClearColor(0, 0);
  const parts = await loadParts('trees'), L = new THREE.TextureLoader(), tex = async (n, s) => { const t = await L.loadAsync('/assets/veg/' + n + '.webp'); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const mats = {}, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), bark = await tex('bark_d');
  for (const m of ['fir', 'leaf', 'birch', 'bark', 'fbark']) mats[m] = [0, 1].map(pass => null), mats[m].tex = await tex((m === 'fbark' ? 'bark' : m) + '_d');
  const mk = (m, pass) => mats[m][pass] ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: mats[m].tex }, b: { value: bark } }, vertexShader: 'attribute vec4 aC; varying vec2 u; varying vec4 c; varying vec3 n, p; void main(){ u=uv; c=aC; n=normal; p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D t,b; varying vec2 u; varying vec4 c; varying vec3 n,p; void main(){ vec4 x=texture2D(t,u); ' + (m === 'fir' || m === 'leaf' ? 'if(x.a<.42) discard; float fol=1.; x.rgb*=mix(.70,1.26,c.a)*mix(vec3(.62,.70,.76),vec3(1.10,1.06,.94),smoothstep(.08,.75,c.r));' : 'float fol=0.; x.a=1.; ' + (m === 'fbark' ? 'vec3 an=abs(n); vec4 q=an.x>an.z?texture2D(b,vec2(p.z*.9,p.y*.5)):texture2D(b,vec2(p.x*.9,p.y*.5)); x=mix(x,q,smoothstep(.3,.7,c.a));' : '')) + ({ birch: 'x.rgb*=mix(vec3(1.),vec3(.60,.53,.48),smoothstep(.3,.7,c.a));', leaf: 'x.rgb*=vec3(.73,.75,.69);', fir: 'x.rgb*=vec3(.963,1.,.963);', fbark: 'x.rgb*=vec3(1.02,1.04,1.03);' }[m] ?? '') + (pass ? 'gl_FragColor=vec4(normalize(n)*.5+.5,1.);' : 'gl_FragColor=vec4(x.rgb,1.);') + ' if(' + pass + '==1) gl_FragColor.a = .4+.6*c.r; }' });
  const info = {}, rt0 = {}, target = (w, h) => rt0[w + 'x' + h] ??= new THREE.WebGLRenderTarget(w, h); let tall = 0, small = 0;
  for (const name of TREES) {
    const big = TALL.includes(name), k = big ? tall++ : small++, H0 = (big ? 256 : 128) * S, bx = (k % 3) * 6 * W, by = big ? Math.floor(k / 3) * 2 * H0 : 1536 * S + Math.floor(k / 3) * 2 * H0;
    const P = parts[name + '_1'].length ? parts[name + '_0'] : [], sc = new THREE.Scene(), box = new THREE.Box3(); let R = 0, R3 = 0; const ms = P.map(q => { const m = new THREE.Mesh(q.geo, mk(q.mat, 0)); m.userData.k = q.mat; m.frustumCulled = false; sc.add(m); box.union(q.geo.boundingBox); const a = q.geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); R = Math.max(R, Math.hypot(x, z)); for (let v = 0; v < 3; v++) R3 = Math.max(R3, Math.abs(x * Math.cos(v * 2.0943951) - z * Math.sin(v * 2.0943951))); } return m; });
    const y1 = box.max.y, y0 = -.15, cy = (y1 + y0) / 2, tilt = (d, r) => { const e = d * Math.PI / 180; return Math.max((y1 - y0) / 2, (y1 - y0) / 2 * Math.cos(e) + r * Math.sin(e) * .8) * 1.015; }, h = tilt(FRAME.el[1], R), w = R * 1.015, hl = tilt(FRAME.el[0], R), wl = R3 * 1.015;
    info[name] = { x: bx / S, y: by / S, fh: H0 / S, w, h, cy, r: R, wl, hl };
    for (const [set, n, els, fw, fh, hw, hh] of [[0, 6, FRAME.el, W, H0, w, h], [2, 3, FRAME.el.slice(0, 1), W * 2, H0 * 2, wl, hl]]) {
      const rt = target(fw * SS, fh * SS), px = new Uint8Array(fw * fh * SS * SS * 4), out = new Uint8Array(fw * fh * 4); cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
      for (const [row, e] of els.entries()) for (let a = 0; a < n; a++) {
        const el = e * Math.PI / 180, az = a / n * 2 * Math.PI; cam.position.set(Math.sin(az) * Math.cos(el) * 100, cy + Math.sin(el) * 100, Math.cos(az) * Math.cos(el) * 100); cam.lookAt(0, cy, 0);
        for (const pass of [0, 1]) {
          for (const m of ms) m.material = mk(m.userData.k, pass); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, fw * SS, fh * SS, px);
          for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { let s0 = 0, s1 = 0, s2 = 0, s3 = 0, n = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const p = (((fh - 1 - y) * SS + j) * fw * SS + x * SS + i) * 4; if (px[p + 3]) { s0 += px[p]; s1 += px[p + 1]; s2 += px[p + 2]; s3 += px[p + 3]; n++; } } const o = (y * fw + x) * 4, d = Math.max(1, n); out[o] = s0 / d; out[o + 1] = s1 / d; out[o + 2] = s2 / d; out[o + 3] = pass ? s3 / d : n / (SS * SS) * 255; }
          let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode.apply(null, out.subarray(i, i + 8192)); await put(set + pass, bx + a * fw, by + row * fh, fw, fh, btoa(s));
        }
      }
    }
    console.log(name, JSON.stringify(info[name]));
  }
  await meta(info); window.done = 1;
}; window.go();` }).catch(e => console.log(e.message));
await page.waitForFunction('window.done', null, { timeout: 1200000 });
['imp_albedo', 'imp_normal', 'impl_albedo', 'impl_normal'].forEach((n, i) => fs.writeFileSync(`.cache/veg/${n}.raw`, T[i])); for (const d of ['src/world/veg', 'src/world/smooth/veg']) fs.writeFileSync(d + '/impostors.json', JSON.stringify(meta, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v)); await browser.close(); await server.close(); process.exit(0);
