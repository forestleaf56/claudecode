// Shared settlement materials. Vertex data: r = AO, g = arris coordinate or sway weight, b = damp/moss, a = per-part random.
import * as THREE from 'three';
export const uniforms = { uTime: { value: 0 }, uWind: { value: new THREE.Vector3(.8, 0, .6) }, uGlow: { value: 0 }, uBounce: { value: new THREE.Color(0, 0, 0) } };
const HEAD_V = /* glsl */`
attribute vec4 aData; varying vec4 vData; varying vec3 vWP; varying vec3 vWN; uniform float uTime; uniform vec3 uWind;
`;
const SWAY = {
  bell: `{ vec3 o = twM[3].xyz; float ph = dot(o, vec3(1.7, .3, 2.3)), a = (.05 + .16 * uWind.y) * (.6 + .4 * sin(uTime * .37 + ph)); float s1 = a * sin(uTime * 2.1 + ph), s2 = a * .6 * sin(uTime * 2.6 + ph * 1.7);
    transformed.yz = mat2(cos(s1), sin(s1), -sin(s1), cos(s1)) * transformed.yz; transformed.xy = mat2(cos(s2), sin(s2), -sin(s2), cos(s2)) * transformed.xy; }`,
  heavy: `{ float s = .025 * sin(uTime * 1.1); transformed.yz = mat2(cos(s), sin(s), -sin(s), cos(s)) * transformed.yz; }`,
  cloth: `{ vec3 o = (twM * vec4(transformed, 1.)).xyz; float w = aData.g; float gust = .55 + .45 * sin(uTime * .9 + o.x * .23 + o.z * .31); vec3 d = vec3(uWind.x, 0., uWind.z) * uWind.y * gust * w * w * 2.6;
    d += vec3(uWind.z, .25, -uWind.x) * w * .14 * uWind.y * sin(uTime * 4.2 + o.x * 3.1 + o.y * 2.3 + o.z * 2.7); mat3 m = mat3(twM); transformed += (d * m) / max(1e-4, dot(m[0], m[0])); }`,
};
const HEAD_F = /* glsl */`
varying vec4 vData; varying vec3 vWP; varying vec3 vWN; uniform sampler2D uMoss; uniform vec3 uBounce; uniform float uGlow; uniform float uTime;
float bH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float bN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(bH(i), bH(i + vec3(1,0,0)), f.x), mix(bH(i + vec3(0,1,0)), bH(i + vec3(1,1,0)), f.x), f.y), mix(mix(bH(i + vec3(0,0,1)), bH(i + vec3(1,0,1)), f.x), mix(bH(i + vec3(0,1,1)), bH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
// The lightest tier reads the same smooth noise from a small texture: two layers of it sit in one texel, so one fetch does the work of eight hashes.
const NOISE_LITE = /* glsl */`uniform sampler2D uNoise;
float bN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 rg = texture2D(uNoise, (i.xy + vec2(37., 17.) * i.z + f.xy + .5) / 64.).rg; return mix(rg.x, rg.y, f.z); }
`;
const noiseTexture = () => { const n = 64, v = new Uint8Array(n * n), d = new Uint8Array(n * n * 4); let s = 9; for (let i = 0; i < v.length; i++) v[i] = (s = s * 16807 % 2147483647) >> 9 & 255; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = v[y * n + x]; d[i + 1] = v[(y + 17) % n * n + (x + 37) % n]; d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const COMMON = /* glsl */`
vec3 bCol = diffuseColor.rgb; float bL = dot(bCol, vec3(.3, .55, .15)), be = abs(vData.g * 2. - 1.), be2 = be * be, bE = be2 * be2 * be2 * be, bR = vData.a, bD = vData.b, bRough = 1., bMetal = 0., bAO = vData.r;
float bO = bH(floor(twO * .5 + .5)), bO2 = fract(bO * 17.3); float n1 = bN(vWP * 1.7), n2 = bN(vWP * 6.3), nn = n1 * .65 + n2 * .35;
`;
const MOSS = /* glsl */`
{ float up = clamp(normalize(vWN).y, -1., 1.); float m = smoothstep(.86, 1.12, bD * uMossK + up * .24 + nn * .62 + (1. - bAO) * .1 - bE * .12); vec3 mt = texture2D(uMoss, vWP.xz * .9 + vWP.y * .7).rgb; float ml = dot(mt, vec3(.33));
  vec3 mc = mix(vec3(.034, .042, .014), vec3(.105, .112, .04), n2) * (.55 + ml * 5.); bCol = mix(bCol, mc, m * .8); bRough = mix(bRough, 1.25, m); bMetal *= 1. - m; }
`;
// Each body edits bCol (linear albedo), bRough (multiplier) and bMetal.
const BODY = {
  tar: `float wear = smoothstep(.5, .95, nn * .75 + bE * .3 + (bR - .35) * .5 + bL * 1.2 + bD * .15); vec3 tarC = vec3(.078, .06, .044) * (.5 + bL * 7.); vec3 grey = bL * vec3(1.95, 1.62, 1.28) + vec3(.02, .015, .01); wear *= .5 + .5 * bN(vWP * .45) + .5 * bO; tarC *= .85 + .75 * bO2; float coat = fract(bO * 41.7); if (coat < .3) tarC *= vec3(1.75, .98, .72); else if (coat > .72) wear = min(1., wear + .32); else if (coat > .5) tarC *= .75;   // each house has its own brew: red ochre, black, or worn to silver
    bCol = mix(tarC, grey, wear * .8); bRough = mix(.95, 1.2, wear); if (bR > .925) { bCol = bL * vec3(2.5, 1.85, 1.25) + .02; bRough = 1.05; }
    else if (bR > .85) { float c = bO; vec3 dye = c < .4 ? vec3(.125, .036, .022) : c < .72 ? vec3(.05, .078, .085) : vec3(.165, .092, .03); bCol = mix(dye * (.35 + bL * 5.5), grey, smoothstep(.4, .8, nn * .85 + bE * .6 + bD * .2)); }
    bCol *= mix(1., .62, bD);
    float rn = bN(vec3(vWP.x * 5., vWP.y * .6, vWP.z * 5.)); bCol *= .8 + .4 * rn; bCol = mix(bCol, vec3(.15, .14, .12) * (.4 + bL * 3.), smoothstep(.62, .9, rn) * .3 * (1. - bD)); { float pg = bN(vWP * .55 + 13.), rs = bN(vec3(vWP.x * 3.1, vWP.y * .35, vWP.z * 3.1) + 2.); bCol *= mix(vec3(.62, .64, .68), vec3(1.4, 1.28, 1.12), pg); bCol *= 1. - .35 * smoothstep(.6, .8, rs); }`,
  wood: `bCol = bCol * mix(vec3(.56, .46, .36), vec3(1.2, 1.06, .9), bR) * mix(.45, 1.55, smoothstep(.045, .25, bL)) * (.75 + .5 * n1); bCol = mix(bCol, bL * mix(.6, 1.5, smoothstep(.05, .24, bL)) * vec3(1.32, 1.27, 1.17), smoothstep(.3, .75, nn) * .42); bCol = mix(bCol, bCol * 1.7, bE * .5); bCol *= mix(1., .55, bD * .8);`,
  pale: `bCol = bCol * vec3(1.62, 1.44, 1.18) * mix(.5, 1.42, smoothstep(.045, .26, bL)) * (.7 + .46 * nn) * (.86 + .28 * bR); bCol = mix(bCol, bL * mix(.7, 1.5, smoothstep(.05, .24, bL)) * vec3(1.55, 1.52, 1.42), smoothstep(.3, .75, nn) * .4); bCol = mix(bCol, vec3(.54, .5, .41), bE * .28 * n2); bCol *= mix(1., .5, bD * .85);`,
  stone: `bCol = bCol * mix(vec3(.72, .74, .76), vec3(1.12, 1.05, .95), bR) * (.8 + .35 * n1); bCol = mix(bCol, bCol * 1.6 + .02, bE * .45 * (.4 + n2)); float li = smoothstep(.66, .78, bN(vWP * 9.) * .6 + bN(vWP * 2.9 + 7.) * .5); bCol = mix(bCol, vec3(.36, .36, .28) * (.6 + bL * 1.6), li * .5); bCol *= mix(1., .55, clamp(bD * 1.1 - .1, 0., 1.)); bRough = mix(1., .8, bD);
    float big = bN(vWP * .22 + 5.), st = bN(vec3(vWP.x * 2.3, vWP.y * .16, vWP.z * 2.3)); bCol *= mix(vec3(.74, .76, .8), vec3(1.16, 1.08, .96), big);
    if (length(twO.xz - vec2(-300., 400.)) < 9.) { bCol *= mix(.6, 1.36, bR * .8 + .1); float q = vWP.y - .4 + (n1 - .5) * 1.6, w1 = bN(vec3(vWP.x * .9, vWP.y * .07, vWP.z * .9) + 3.), pt = bN(vWP * .33 + 9.); bCol *= mix(.42, 1.25, smoothstep(.25, .75, pt * .6 + big * .4)); bCol = mix(bCol, vec3(.03, .032, .03) * (.6 + bL * 3.), smoothstep(.5, .74, w1) * .75 * smoothstep(1., 6., q));
      bCol = mix(bCol, vec3(.055, .078, .024) * (.5 + bL * 5.), smoothstep(.38, .62, bN(vWP * .8) * .55 + nn * .45 + .3 - q * .045) * .85 * (1. - smoothstep(9., 15., q))); float tq = vWP.y - .4 + (n1 - .5) * .5 + (bN(vec3(vWP.x, 0., vWP.z) * .9) - .5) * .7, run = bN(vec3(vWP.x * 2.6, vWP.y * .12, vWP.z * 2.6) + 40.);
      bCol = mix(bCol, vec3(.014, .017, .011) * (.6 + bL * 4.), (1. - smoothstep(3.1, 3.7, tq)) * .88); bCol = mix(bCol, vec3(.04, .062, .014) * (.5 + bL * 6.), (1. - smoothstep(.6, 2.2, tq)) * smoothstep(.3, .6, n1 + .1) * .9);   // silt-black below the old flood, weed at the foot
      bCol = mix(bCol, vec3(.56, .53, .45) * (.55 + bL), smoothstep(3.3, 3.75, tq) * (1. - smoothstep(3.85, 4.3, tq)) * .5 * smoothstep(.25, .6, pt)); bCol = mix(bCol, vec3(.5, .47, .4) * (.5 + bL), smoothstep(5.35, 5.5, tq) * (1. - smoothstep(5.55, 5.8, tq)) * .25);   // lime left at each high water
      bCol = mix(bCol, vec3(.06, .095, .022) * (.5 + bL * 6.), smoothstep(.5, .62, run + (n2 - .5) * .25 + .16 - max(0., tq - 4.) * .028) * step(3.6, tq) * .9); }
    bCol *= mix(1., .52, smoothstep(.55, .85, st) * smoothstep(1.2, 5., vWP.y - twO.y + 1.)); bCol = mix(bCol, vec3(.42, .41, .37), smoothstep(.72, .9, bN(vec3(vWP.x * 3.7, vWP.y * .3, vWP.z * 3.7) + 21.)) * .28);`,
  lichen: `bCol = bCol * vec3(1., .96, .92) * (.75 + .4 * n1); bCol = mix(bCol, bCol * 1.5, bE * .3); bCol *= mix(1., .6, bD * .7);`,
  turf: `bCol = mix(vec3(bL), bCol, .7) * mix(vec3(1.0, 1.55, .98), vec3(1.4, 1.35, .95), bO) * (.55 + .8 * n1); float dry = bN(vWP * .8 + 3.) * .7 + bN(vWP * 3.1) * .3; bCol = mix(bCol, vec3(.112, .104, .056) * (.5 + bL * 5.), smoothstep(.62 - .3 * bO2, .8 - .2 * bO2, dry) * .55); bCol = mix(bCol, vec3(.05, .075, .02) * (.6 + bL * 6.), smoothstep(.6, .8, bN(vWP * 1.3 + 11.)) * .6); { float bare = clamp(1. - vData.g * 2., 0., 1.), lush = clamp(vData.g * 2. - 1., 0., 1.); bCol = mix(bCol, vec3(.095, .068, .04) * (.45 + bL * 4.), bare * (.7 + .3 * n1)); bCol = mix(bCol, bCol * vec3(.72, 1.12, .55) + vec3(.004, .012, .001), lush); } bRough = 1.2;`,
  soil: `bCol *= .8 + .4 * n1; bRough = 1.1;`,
  peat: `bCol = bCol * vec3(.62, .48, .38) * (.6 + .8 * bR) + bE * .02; bRough = 1.2;`,
  iron: `bCol = mix(bCol * .35, vec3(.09, .088, .085), .55 + .3 * n1); bCol = mix(bCol, vec3(.32), bE * .4); bMetal = .75; bRough = .8;`,
  bronze: `float pat = smoothstep(.38, .7, nn * .8 + bD * .45 + (1. - bAO) * .35 - bE * .45); bL = mix(bL, .1, .75); float bp = bN(vWP * vec3(2.6, 3.1, 2.6) + 4.); pat = clamp(pat * .6 + smoothstep(.35, .75, bp + bD * .3 - bE * .4) * .55, 0., 1.); vec3 br = vec3(.36, .225, .1) * (.55 + bL * 3.2) * (.7 + .5 * bp), vg = mix(vec3(.04, .092, .074), vec3(.15, .235, .19), smoothstep(.2, .8, n2 * .6 + bp * .4)) * (.35 + bL * 4.5);
    bCol = mix(br, vg, pat * .82); float st = smoothstep(.52, .8, bN(vec3(vWP.x * 7., vWP.y * .8, vWP.z * 7.))); bCol *= 1. - st * .55; bCol = mix(bCol, bCol * vec3(1.5, .92, .55), smoothstep(.55, .8, bN(vec3(vWP.x * 4.1, vWP.y * 1.1, vWP.z * 4.1) + 17.)) * .6); bCol *= .66; /*PIT*/ bMetal = mix(1., .15, pat); bRough = mix(.42 - bE * .12, .95, pat);`,
  linen: ``,
  carved: `bCol = bCol * vec3(1., .97, .94) * (.75 + .4 * n1); bCol = mix(bCol, bCol * 1.5, bE * .3); bCol *= mix(1., .6, bD * .7); { float c = tCarve(vLP, vLN); bCol *= mix(1., .34, c); bRough = mix(1., 1.2, c); }`,
  cloth: `vec3 dye = bR < .3 ? vec3(.36, .19, .05) : bR < .6 ? vec3(.085, .13, .17) : vec3(.27, .07, .045); bCol = dye * (.35 + bL * 1.1) * (.75 + .5 * n1); bCol *= mix(1., .7, smoothstep(.3, .5, vData.g)); bRough = 1.2;`,
  rope: `bCol = bCol * vec3(.85, .74, .56) * (.6 + .5 * n2) * (.75 + .35 * sin(vMapUv.y * 260. + vMapUv.x * 40.)); bRough = 1.2;`,
  eel: `bCol = mix(vec3(.022, .024, .018), vec3(.12, .1, .055), bL * 1.2 + bR * .3) * (.7 + .6 * n2); bCol = mix(bCol, vec3(.42, .36, .26), bD * .75); bCol = mix(bCol, vec3(.5, .24, .17), step(.95, bR)); bRough = mix(.2, .36, n2);`,
  net: `vec2 q = vec2(vMapUv.x + vMapUv.y, vMapUv.x - vMapUv.y) * 4.6; vec2 g = abs(fract(q) - .5); vec2 fw = fwidth(q); float ln = max(smoothstep(.5 - .05 - fw.x, .5 - .05, g.x), smoothstep(.5 - .05 - fw.y, .5 - .05, g.y)); ln = mix(ln, .19, clamp(max(fw.x, fw.y) * 3.2 - .42, 0., 1.)); diffuseColor.a = ln; bCol = vec3(.16, .125, .08) * (.7 + .5 * n1); bRough = 1.;`,
  glass: `bCol = vec3(.05, .04, .025); bRough = .35;`,
  dark: `bCol = vec3(.006); bRough = 1.;`,
  ground: ``,
  salt: `float gr = bN(vWP * 14.) * .6 + bN(vWP * 37.) * .4, dirt = smoothstep(.45, .85, nn * .7 + bD * .55 + (1. - bAO) * .4); bCol = mix(vec3(.62, .61, .575), vec3(.74, .71, .66), bO2) * (.72 + .3 * gr + bL * .5); bCol = mix(bCol, vec3(.3, .235, .165) * (.5 + bL * 2.4), dirt * .75); bCol = mix(bCol, vec3(.7, .5, .42), smoothstep(.62, .85, bN(vWP * 1.1 + 3.)) * .22); bRough = mix(.62, 1., dirt) + .25 * gr;`,
  brush: `float hx = vWP.x + vWP.z * .97, da = hx + vWP.y * .8 + n1 * .25, db = hx * .8 - vWP.y + n1 * .2, tw1 = max(bN(vec3(da * 24., db * 2.2, 3.)), bN(vec3(db * 27., da * 2., 9.))), tw2 = max(bN(vec3((hx * .4 + vWP.y) * 38., hx * 3., 1.)), bN(vec3(da * 46., db * 4., 5.))); bCol = mix(vec3(.018, .013, .009), vec3(.125, .088, .055), smoothstep(.35, 1., tw1 * .55 + tw2 * .45)) * (.5 + bL * 3.2) * (.6 + .8 * bR); float crust = smoothstep(.56, .9, bN(vWP * vec3(2.6, .32, 2.6)) * .5 + bN(vWP * vec3(.5, .3, .5) + 7.) * .3 + tw1 * .12 + tw2 * .22 + bN(vWP * 17.) * .12 - bD * .9 + .0); bCol = mix(bCol, vec3(.52, .5, .455) * (.35 + .8 * tw2), crust * .6); bRough = mix(1.2, .8, crust);`,
  sail: `vec3 dy = bR < .3 ? vec3(.47, .43, .34) : bR < .55 ? vec3(.34, .225, .1) : bR < .8 ? vec3(.2, .068, .045) : vec3(.13, .19, .2); float seam = smoothstep(.02, .0, abs(fract(vMapUv.x * .72) - .5) - .012); bCol = dy * (.45 + bL * .85) * (.7 + .45 * n1); if (bR < .3) bCol = mix(bCol, vec3(.22, .075, .05) * (.5 + bL), step(.8, fract(vMapUv.x * .36 + .1)) * step(bO, .6)); bCol *= 1. - seam * .35; { float gr = bN(vec3(vWP.x * 3.3, vWP.y * .5, vWP.z * 3.3)) * .6 + n1 * .4, rust = smoothstep(.62, .8, bN(vec3(vWP.x * 5., vWP.y * .7, vWP.z * 5.) + 8.)); bCol *= mix(vec3(.9, .86, .78), vec3(.36, .31, .24), smoothstep(.32, .72, gr) * .85); bCol = mix(bCol, vec3(.2, .1, .04) * (.5 + bL), rust * .3); bCol *= mix(1., .62, smoothstep(.45, .5, abs(vData.g - .5)) * .0); } bCol = mix(bCol, vec3(.62, .6, .55), smoothstep(.6, .9, nn + bD * .3) * .3); bRough = 1.2;`,
  bone: `bCol = mix(vec3(.42, .38, .29), vec3(.6, .56, .46), nn) * (.55 + bL * 1.6); bCol = mix(bCol, vec3(.11, .095, .06), smoothstep(.45, .85, nn * .6 + bD * .6)); bCol *= .7 + .3 * bN(vWP * vec3(3., 14., 3.)); bRough = .9;`,
  hay: `float hq = vWP.x + vWP.z * .9, h1 = bN(vec3((hq + vWP.y * .35) * 46., vWP.y * 3.5, 4.)), h2 = bN(vec3((hq - vWP.y * .5) * 60., vWP.y * 4. + 7., 2.)); bCol = mix(vec3(.05, .036, .016), vec3(.4, .3, .14), smoothstep(.2, .8, max(h1, h2) * .8 + bR * .2)) * (.7 + .6 * n2); bCol = mix(bCol, vec3(.12, .1, .06), smoothstep(.5, .8, nn) * .5); bRough = 1.2;/*RICK*/`,
  obsid: `float co = bN(vWP * 1.3), ch = bN(vWP * 5.); bCol = mix(vec3(.006, .007, .008), vec3(.028, .034, .034), co * ch) + bE * .05; bCol = mix(bCol, vec3(.17, .165, .15) * (.6 + bL), smoothstep(.62, .85, nn + bD * .3) * .55); bRough = mix(.1, .75, smoothstep(.45, .9, nn + bD * .35));`,
  clay: `bCol = bL * vec3(2.5, 1.75, 1.2) * (.6 + .5 * n1) + vec3(.02, .013, .008); bCol = mix(bCol, vec3(.02, .017, .015), smoothstep(.45, .85, nn * .8 + bD * .7) * .9); bRough = 1.1;`,
};
const FLOOD = /* glsl */`
if (vWP.y < 3.9) { float fy = vWP.y - .4 + (bN(vWP * vec3(.7, 0., .7)) - .5) * .35 + (n2 - .5) * .14; if (fy < 3.2) { float wet = 1. - smoothstep(.25, .75, fy), alg = (1. - smoothstep(.1, 1.15, fy)) * (.45 + .55 * n1), silt = smoothstep(.85, 1.05, fy) * (1. - smoothstep(1.12, 1.3, fy)) + .6 * smoothstep(1.9, 2., fy) * (1. - smoothstep(2.04, 2.12, fy));
  bCol = mix(bCol, vec3(.035, .045, .016) * (.5 + bL * 5.), alg * .85); bCol = mix(bCol, vec3(.4, .37, .3) * (.4 + bL * 2.), silt * .5 * smoothstep(.25, .6, n1)); bCol *= mix(1., .55, wet); bRough *= mix(1., .45, wet); } }
`;
const CARVE = /* glsl */`varying vec3 vLP; varying vec3 vLN;
float tSeg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
// Founder's marks: the half-section of a bell mould with its cast rings, over a ruled flood tally.
float tCarve(vec3 p, vec3 n) { if (n.z < .15) return 0.; vec2 q = p.xy - vec2(0., 2.35); float ax = abs(q.x), d = 1e3;
  d = min(d, tSeg(vec2(ax, q.y), vec2(0., .52), vec2(.16, .47))); d = min(d, tSeg(vec2(ax, q.y), vec2(.16, .47), vec2(.21, .2))); d = min(d, tSeg(vec2(ax, q.y), vec2(.21, .2), vec2(.27, -.16))); d = min(d, tSeg(vec2(ax, q.y), vec2(.27, -.16), vec2(.42, -.38))); d = min(d, tSeg(vec2(ax, q.y), vec2(.42, -.38), vec2(.34, -.42)));
  if (q.x > 0.) { d = min(d, tSeg(q, vec2(0., .38), vec2(.1, .34))); d = min(d, tSeg(q, vec2(.1, .34), vec2(.19, -.18))); d = min(d, tSeg(q, vec2(.19, -.18), vec2(.33, -.41))); }
  if (ax < .2) d = min(d, min(abs(q.y - .3), abs(q.y - .24))); if (ax < .27) d = min(d, min(abs(q.y + .1), abs(q.y + .16))); d = min(d, tSeg(q, vec2(0., -.56), vec2(0., .68)));
  vec2 k = q - vec2(0., -.8); if (abs(k.x) < .5) d = min(d, abs(k.y)); for (int r = 0; r < 2; r++) { float y = k.y + .1 + float(r) * .42, i = floor(k.x / .085 + .5), five = step(abs(mod(i + float(r) * 2., 5.) - 2.), .1); if (abs(i) < (r == 0 ? 5.5 : 3.5)) d = min(d, tSeg(vec2(k.x - i * .085, -y), vec2(0., 0.), vec2(.012, .14 + .14 * five)) + .006); }
  return smoothstep(.03, .011, d + (bN(p * 11.) - .5) * .018); }
`;
const TEX = { carved: 'lichen', tar: 'tar', wood: 'wood', pale: 'wood', stone: 'stone', lichen: 'lichen', turf: 'turf', soil: 'soil', peat: 'soil', iron: 'metal', bronze: 'metal', cloth: 'linen', salt: 'stone', brush: 'wood', sail: 'linen', obsid: 'stone', clay: 'soil', bone: 'stone', hay: 'hessian', rope: 'hessian', eel: 'metal' };
// Cut sods seen from any distance: broken joints in courses, each piece with its own growth. Left out on the lightest tier.
const SODS = /* glsl */`{ vec2 q = vMapUv * vec2(3., 4.); q += (vec2(bN(vWP * 1.7), bN(vWP * 1.7 + 9.)) - .5) * vec2(.35, .14); q.x += .5 * mod(floor(q.y), 2.); vec2 i = floor(q), p = fract(q); float h = bH(vec3(i, 3.)), far = 1. / (1. + 3. * dot(fwidth(q), vec2(1.))), brk = smoothstep(.42, .66, bN(vWP * .85 + 5.)), lap = smoothstep(.45, .98, p.y) * brk, lip = smoothstep(.3, .04, p.y) * brk; float j = smoothstep(.4, .5, abs(p.x - .5)) * (.2 + .8 * bN(vWP * 5.)) * far * brk; bCol *= mix(1., mix(.76, 1.26, h), .35 + .65 * far) * (1. + .35 * lip * far); bCol = mix(bCol, bCol * vec3(1.16, 1.06, .74), step(.72, h) * .5 * brk); bCol = mix(bCol, bCol * vec3(.7, 1.04, .56), step(h, .2) * .5); { float w = fwidth(vMapUv.x) * 26., cl = bN(vWP * 2.3 + 1.), t1 = bN(vec3(vMapUv.x * 21. + cl * 3., vMapUv.y * 15. + n1 * 2., 1.)), t2 = bN(vec3(vMapUv.x * 66., vMapUv.y * 31., 5.)); float tf = cl * .28 + mix(t1, .5, clamp(w * .7 - .1, 0., 1.)) * .46 + mix(t2, .5, clamp(w * 2.2 - .2, 0., 1.)) * .26; bCol *= mix(.28, 1.75, smoothstep(.27, .72, tf)); } bCol = mix(bCol, vec3(.03, .026, .015), max(j * .6, lap * mix(.3, .6, far))); }`;
// The lightest tier: the same worn wood in fewer steps.
const LITE = {
  wood: `float ct = clamp(bL * 4.6 - .18, 0., 1.); bCol = mix(bCol * mix(vec3(.56, .46, .36), vec3(1.2, 1.06, .9), bR), bL * vec3(1.32, 1.27, 1.17), nn * .42) * (.42 + 1.1 * ct) * (.75 + .5 * n1); bCol *= 1. - .45 * bD;`,
  pale: `float ct = clamp(bL * 4.6 - .18, 0., 1.); bCol = mix(bCol * vec3(1.62, 1.44, 1.18), bL * vec3(1.55, 1.52, 1.42), nn * .4) * (.5 + .92 * ct) * (.7 + .46 * nn) * (.86 + .28 * bR); bCol *= 1. - .5 * bD;`,
};
// Broad weathering along the grain, read from the same picture at a larger size, so that posts and beams keep their wear from across a yard.
const GRAIN = /* glsl */`{ float g = dot(texture2D(map, vMapUv * vec2(.43, .17) + vData.a * 7.).rgb, vec3(.33)); bCol *= mix(.5, 1.42, smoothstep(.05, .22, g)); }`;
const NS = { salt: .9, brush: 1.2, sail: .8, obsid: .7, clay: 1.3, bone: .8, hay: 1., carved: 1.6, tar: 1.1, wood: 1.2, pale: 1.1, stone: 1.5, lichen: 1.6, turf: 1.4, soil: 1.5, iron: .5, bronze: .8, cloth: .8, rope: .6, eel: .3, peat: 1.6 };
const MOSSK = { carved: .7, tar: .75, wood: .8, pale: .62, stone: .95, lichen: .8, turf: 0, bronze: .5, soil: .3, clay: .5, bone: .6, hay: .4 };
export async function createMaterials(ctx) {
  const low = ctx.quality === 'low', dir = `./assets/build/${low ? 'low' : 'tex'}/`, loader = new THREE.TextureLoader(), cache = {};
  const load = async (n, srgb) => { const t = await loader.loadAsync(dir + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const names = [...new Set(Object.values(TEX)), 'ground']; await Promise.all(names.map(async n => { const [c, nm, r] = await Promise.all([load(n + '_c', true), load(n + '_n'), low ? null : load(n + '_r')]); cache[n] = { c, n: nm, r }; }));
  if (ctx.lite) cache.turf.roof = await load('turf_l', true);   // the same turf with its courses painted in
  // So rough that on the lightest tier nobody misses their sheen.
  const dull = new Set(['tar', 'wood', 'pale', 'stone', 'turf', 'soil', 'peat', 'lichen', 'cloth', 'rope', 'hay', 'brush', 'clay', 'sail']), made = new Map(), noise = ctx.lite ? noiseTexture() : null, head = ctx.lite ? HEAD_F.replace(/float bN\(vec3 p\)\{.*\n/, NOISE_LITE) : HEAD_F;
  function patch(m, name, sway) {
    const key = name + '|' + (sway ?? ''), body = BODY[name], moss = MOSSK[name];
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms, { uMoss: { value: cache.turf.c } }, noise && { uNoise: { value: noise } });
      s.vertexShader = HEAD_V + 'flat varying vec3 twO;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 twM = modelMatrix;
        #ifdef USE_BATCHING
          twM = modelMatrix * getBatchingMatrix(getIndirectIndex(gl_DrawID));
        #elif defined(USE_INSTANCING)
          twM = modelMatrix * instanceMatrix;
        #endif
        vData = aData; ${sway ? SWAY[sway] : ''} vWP = (twM * vec4(transformed, 1.)).xyz; vWN = mat3(twM) * normal; twO = twM[3].xyz; ${name === 'carved' ? 'vLP = position; vLN = normal;' : ''}`);
      if (name === 'carved') s.vertexShader = 'varying vec3 vLP; varying vec3 vLN;\n' + s.vertexShader;
      if (!m.isMeshDepthMaterial) s.fragmentShader = head + (name === 'carved' ? CARVE : '') + 'flat varying vec3 twO;\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + COMMON + (ctx.lite ? (LITE[name] ?? body).replace('bR * .8 + .1', 'bR * .25 + .4').replace(/rs = bN\(.*?\) \+ 2\.\)/, 'rs = n1').replace('bN(vWP * .8 + 3.) * .7 + bN(vWP * 3.1) * .3', 'n1 * .5 + (1. - n2) * .3 + bL * 1.2').replace('bN(vWP * 1.3 + 11.)', '1. - n1') : low ? body.replace('/*RICK*/', 'bCol *= vec3(.72, .68, .60);\n#ifdef TW_UBO\nbCol *= 1. - .42 * twAmb.w;\n#endif\n') : body.replace('bRough = 1.2;/*RICK*/', 'bRough = 1.2; bCol *= vec3(.74, .70, .62) * mix(1.12, .62, smoothstep(.35, .75, bN(vWP * .9 + 4.)));\n#ifdef TW_UBO\nbCol *= 1. - .42 * twAmb.w;\n#endif\n').replace('/*PIT*/', '{ float w = length(fwidth(vWP)), a = bN(vWP * 22.), b = bN(vWP * 61. + 5.), run = bN(vec3(vWP.x * 19., vWP.y * 1.6, vWP.z * 19.) + 9.); bCol *= mix(1., mix(.45, 1.4, smoothstep(.25, .8, a * .6 + b * .4)), clamp(1.3 - w * 24., 0., 1.)); bCol = mix(bCol, vec3(.17, .25, .2) * (.6 + a * .5), smoothstep(.66, .84, run) * .55); }')) + (name === 'turf' && !ctx.lite ? SODS : '') + (/^(wood|pale)$/.test(name) && !low ? GRAIN : '') + (moss ? (ctx.lite ? MOSS.replace(/vec3 mt = .*?; float ml = .*?;/, 'float ml = .07;') : MOSS).replace('uMossK', moss.toFixed(2)) : '') + (/tar|wood|pale|stone|carved|obsid|clay/.test(name) ? FLOOD : '') + 'diffuseColor.rgb = bCol * mix(.8, 1., bAO);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * bRough, .05, 1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bMetal;')
        .replace('#include <emissivemap_fragment>', name === 'glass' ? `{ vec2 g = vMapUv; float c = bH(floor(vWP * .7)); float pane = .55 + .45 * bN(vec3(g * 3., c * 9.)); float v = ${ctx.lite ? 'max(.45, ' : '('}1. - .55 * length((g - vec2(.5, .35)) * vec2(1.1, 1.))); float fl = .92 + .08 * sin(uTime * (5. + c * 3.) + c * 40.); totalEmissiveRadiance += vec3(1., .43, .12) * pane * v * fl * uGlow * 5.5 * step(.18, c); }` : '#include <emissivemap_fragment>')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= ${low ? '1.7 * mix(.36, 1., bAO)' : '1.18 * mix(.28, 1., bAO)'}; ${/^(tar|wood|pale|stone)$/.test(name) ? '{ float bn = normalize(vWN).y; reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) * uBounce * (.5 - .5 * bn) * mix(.7, 1.25, bAO); }' : ''} reflectedLight.indirectSpecular *= bAO * bAO * ${name === 'tar' ? '.3' : name === 'stone' || name === 'wood' ? '.6' : '1.'}; reflectedLight.directDiffuse *= mix(.65, 1., smoothstep(0., .45, bAO));${name === 'dark' ? ' reflectedLight.directDiffuse = reflectedLight.directSpecular = reflectedLight.indirectDiffuse = reflectedLight.indirectSpecular = vec3(0.);' : ''}`);
      if (name === 'carved') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = .008, c0 = tCarve(vLP, vLN); vec3 dx = vec3(e, 0., 0.), dy = vec3(0., e, 0.); vec2 g = vec2(tCarve(vLP + dx, vLN) - c0, tCarve(vLP + dy, vLN) - c0) * .9; vec3 px = normalize(dFdx(vLP) + 1e-6), wx = normalize(dFdx(-vViewPosition)), tx = normalize(cross(vec3(0., 1., 0.), normal) + 1e-5); normal = normalize(normal + (viewMatrix * vec4(0., 1., 0., 0.)).xyz * g.y + normalize(cross((viewMatrix * vec4(0., 1., 0., 0.)).xyz, normal)) * g.x); }`);
      if (name === 'turf' && !ctx.lite) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));   // grass blades are lit the same from both sides
      if (name === 'net') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '');
    };
    m.customProgramCacheKey = () => 'tw-build-' + key + (m.isMeshDepthMaterial ? '-depth' : ''); return m;
  }
  function get(name, sway) {
    const key = name + '|' + (sway ?? ''); if (made.has(key)) return made.get(key);
    const t = cache[TEX[name]], map = t?.roof ?? t?.c ?? cache.metal.c, m = ctx.lite && dull.has(name) ? new THREE.MeshLambertMaterial({ map, normalMap: name === 'turf' ? null : t?.n ?? null }) : new THREE.MeshStandardMaterial({ map, normalMap: t?.n ?? null, roughnessMap: t?.r ?? null, roughness: t?.r ? 1 : .88, metalness: 1 });
    if (t) m.normalScale.setScalar(NS[name] ?? 1); if (name === 'cloth' || name === 'net' || name === 'sail') m.side = THREE.DoubleSide; if (name === 'turf' && !ctx.lite) { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; } if (name === 'net') { m.transparent = true; m.depthWrite = false; m.alphaTest = .03; } if (name === 'rope' || name === 'eel') m.normalMap = null;
    m.name = 'build-' + name; patch(m, name, sway); if (sway) { m.userData.depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }), 'dark', sway); m.userData.depth.name = name; }
    made.set(key, m); return m;
  }
  return { get, cache, dispose() { for (const m of made.values()) { m.dispose(); m.userData.depth?.dispose(); } for (const t of Object.values(cache)) { t.c.dispose(); t.roof?.dispose(); t.n.dispose(); t.r?.dispose(); } noise?.dispose(); } };
}
