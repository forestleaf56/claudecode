// Time-of-day / season / weather light rig. Owner: render agent.
import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { lerp, clamp } from '../core/rng.js';
const C = (h) => new THREE.Color(h);
// hour, sun colour, sun intensity, sky fill, ground bounce, fill intensity, fog/sky colour, lamp level 0..1
const KEYS = [
  [6, C('#ffb27a'), 2.2, C('#a9b7e8'), C('#c98f6a'), 1.3, C('#f4c9a8'), 0.5], [9, C('#ffe3b0'), 3.4, C('#b9d4f2'), C('#d9ac74'), 1.5, C('#a8d3ee'), 0.1],
  [13, C('#fff0cf'), 3.8, C('#bcdcf5'), C('#e0b780'), 1.6, C('#8fc8ee'), 0], [17, C('#ffbe74'), 3.4, C('#b8b6e4'), C('#d98f5c'), 1.4, C('#f2c08c'), 0.35],
  [19, C('#ff8a5c'), 1.7, C('#8a86cf'), C('#a7637a'), 1.2, C('#c98aa0'), 0.8], [21, C('#7f9be8'), 0.9, C('#5663b5'), C('#5d4a7c'), 1.0, C('#2f3a72'), 1],
];
export class Lighting {
  constructor(scene) {
    this.scene = scene; this.env = { hour: 10, weather: 'sunny', season: 'spring' }; this.lamp = 0; this.sunColor = new THREE.Color();
    this.sun = new THREE.DirectionalLight(0xffffff, 3); const s = this.sun.shadow; s.mapSize.setScalar(quality.shadow); Object.assign(s.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); s.bias = -0.0006; s.normalBias = 0.03; s.radius = 3;
    this.sun.castShadow = true; this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.4); scene.fog = new THREE.Fog(0xa8d3ee, 32, 95); scene.add(this.sun, this.sun.target, this.hemi);
  }
  /** env = {hour: 0..24, weather:'sunny'|'cloudy'|'rain'|'snow'|'fog'|'storm', season} */
  set(env) { Object.assign(this.env, env); }
  update(dt, center) {
    const h = clamp(this.env.hour, 6, 21); let i = KEYS.findIndex((k) => k[0] >= h); i = Math.max(1, i); const a = KEYS[i - 1], b = KEYS[i], t = (h - a[0]) / (b[0] - a[0]);
    const dull = { sunny: 1, cloudy: 0.6, rain: 0.42, snow: 0.6, fog: 0.5, storm: 0.3 }[this.env.weather] ?? 1;
    this.sun.color.lerpColors(a[1], b[1], t); this.sun.intensity = lerp(a[2], b[2], t) * dull; this.hemi.color.lerpColors(a[3], b[3], t); this.hemi.groundColor.lerpColors(a[4], b[4], t); this.hemi.intensity = lerp(a[5], b[5], t) * (1.15 - 0.15 * dull);
    this.scene.fog.color.lerpColors(a[6], b[6], t); this.scene.background.copy(this.scene.fog.color); this.lamp = clamp(lerp(a[7], b[7], t) + (1 - dull) * 0.5);
    const az = lerp(-0.95, -0.35, (h - 6) / 15), el = 0.55 + 0.42 * Math.sin(((h - 6) / 15) * Math.PI);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); // from the screen-left/front: windows in the west wall throw light into the hall
    const q = 32 / this.sun.shadow.mapSize.x, cx = Math.round(center.x / q) * q, cz = Math.round(center.z / q) * q; // snap to texel, avoids crawl
    this.sun.target.position.set(cx, 0, cz); this.sun.position.set(cx, 0, cz).addScaledVector(dir, 35);
  }
}
