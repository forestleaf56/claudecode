// Physically based sky on the CPU: Rayleigh, Mie and ozone, single scattering plus an isotropic multiple-scattering term.
// Transmittance and multiple scattering are tabulated once. The sky view is filled a few rows per frame, so nothing hitches,
// and the same numbers feed the sky dome, the fog, the sun colour and the ambient light. Units: kilometres.
const R = 6360, TOP = 6460, RAY = [5.802e-3, 13.558e-3, 33.1e-3], MIE_S = 6.5e-3, MIE_A = 7.5e-4, OZ = [0.65e-3, 1.881e-3, 0.085e-3], G = 0.78, ALB = 0.18;
const TW = 128, TH = 48, MW = 32, MH = 16;
export const SKY_W = 96, SKY_H = 72;
const trans = new Float32Array(TW * TH * 3), multi = new Float32Array(MW * MH * 3), tmp = [0, 0, 0], tm2 = [0, 0, 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rayTop = (r, mu, rad) => { const b = r * mu, d = b * b - r * r + rad * rad; return d < 0 ? -1 : -b + Math.sqrt(d); };
const rayGround = (r, mu) => { const b = r * mu, d = b * b - r * r + R * R; if (d < 0 || mu >= 0) return -1; return -b - Math.sqrt(d); };
const dens = (h, o) => { o[0] = Math.exp(-h / 8); o[1] = Math.exp(-h / 1.2); o[2] = Math.max(0, 1 - Math.abs(h - 25) / 15); };
const den = [0, 0, 0];
const muOf = x => Math.sign(x) * x * x, xOf = m => Math.sign(m) * Math.sqrt(Math.abs(m));
function buildTrans() {
  for (let j = 0, p = 0; j < TH; j++) for (let i = 0; i < TW; i++, p += 3) {
    const h = 100 * (j / (TH - 1)) ** 2, r = R + h + 0.001, mu = muOf(i / (TW - 1) * 2 - 1);
    if (rayGround(r, mu) > 0) { trans[p] = trans[p + 1] = trans[p + 2] = 0; continue; }
    const L = rayTop(r, mu, TOP), N = 48; let a = 0, b = 0, c = 0;
    for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, t0 = L * u0 * u0, t1 = L * u1 * u1, t = (t0 + t1) / 2, rr = Math.sqrt(r * r + t * t + 2 * r * mu * t); dens(Math.max(0, rr - R), den); const d = t1 - t0; a += den[0] * d; b += den[1] * d; c += den[2] * d; }
    for (let q = 0; q < 3; q++) trans[p + q] = Math.exp(-(RAY[q] * a + (MIE_S + MIE_A) * b + OZ[q] * c));
  }
}
const bil = (t, w, h, x, y, o) => { x = clamp(x, 0, 1) * (w - 1); y = clamp(y, 0, 1) * (h - 1); const i = Math.min(w - 2, x | 0), j = Math.min(h - 2, y | 0), u = x - i, v = y - j, p = (j * w + i) * 3, s = w * 3; for (let q = 0; q < 3; q++) o[q] = (t[p + q] * (1 - u) + t[p + 3 + q] * u) * (1 - v) + (t[p + s + q] * (1 - u) + t[p + s + 3 + q] * u) * v; return o; };
export const transmittance = (hKm, mu, o) => bil(trans, TW, TH, xOf(mu) * .5 + .5, Math.sqrt(clamp(hKm / 100, 0, 1)), o);
const multiAt = (h, mu, o) => bil(multi, MW, MH, mu * .5 + .5, Math.sqrt(clamp(h / 100, 0, 1)), o);
function buildMulti() {
  const L2 = [0, 0, 0], f = [0, 0, 0], T = [0, 0, 0];
  for (let j = 0, p = 0; j < MH; j++) for (let i = 0; i < MW; i++, p += 3) {
    const h = 100 * (j / (MH - 1)) ** 2, r = R + h + .01, ms = i / (MW - 1) * 2 - 1, ss = Math.sqrt(1 - ms * ms); L2.fill(0); f.fill(0);
    const A = 8, B = 6;
    for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) {
      const mu = (a + .5) / A * 2 - 1, sn = Math.sqrt(1 - mu * mu), ph = (b + .5) / B * Math.PI, cs = mu * ms + sn * ss * Math.cos(ph); T[0] = T[1] = T[2] = 1;
      const g = rayGround(r, mu), L = g > 0 ? g : rayTop(r, mu, TOP), N = 16;
      for (let k = 0; k < N; k++) {
        const t = L * (k + .5) / N, d = L / N, rr = Math.sqrt(r * r + t * t + 2 * r * mu * t), hh = Math.max(0, rr - R), mus = clamp((r * ms + t * cs) / rr, -1, 1); dens(hh, den); const D0 = den[0], D1 = den[1], D2 = den[2]; transmittance(hh, mus, tmp);
        for (let q = 0; q < 3; q++) { const sc = RAY[q] * D0 + MIE_S * D1, ex = sc + MIE_A * D1 + OZ[q] * D2, st = Math.exp(-ex * d), w = T[q] * (1 - st) / Math.max(ex, 1e-9) * sc; f[q] += w / (A * B); L2[q] += w * tmp[q] / (4 * Math.PI) / (A * B); T[q] *= st; }
      }
      if (g > 0) { const rr = R, mus = clamp((r * ms + g * cs) / rr, -1, 1); if (mus > 0) { transmittance(0, mus, tmp); for (let q = 0; q < 3; q++) L2[q] += T[q] * tmp[q] * mus * ALB / Math.PI / (A * B); } }
    }
    for (let q = 0; q < 3; q++) multi[p + q] = L2[q] / (1 - f[q]);
  }
}
buildTrans(); buildMulti();
// Radiance along a view ray at the ground for a light of unit irradiance. mu: view elevation sine, ms: light elevation sine, cs: cosine between.
export function scatter(mu, ms, cs, o, N = 20) {
  const r = R + .02, g = rayGround(r, mu), L = g > 0 ? g : rayTop(r, mu, TOP), pr = 3 / (16 * Math.PI) * (1 + cs * cs), g2 = G * G, pm = 3 / (8 * Math.PI) * (1 - g2) * (1 + cs * cs) / ((2 + g2) * Math.pow(1 + g2 - 2 * G * cs, 1.5));
  let T0 = 1, T1 = 1, T2 = 1; o[0] = o[1] = o[2] = 0;
  for (let k = 0; k < N; k++) {
    const u0 = k / N, u1 = (k + 1) / N, t0 = L * u0 * u0, t1 = L * u1 * u1, t = (t0 + t1) / 2, d = t1 - t0, rr = Math.sqrt(r * r + t * t + 2 * r * mu * t), h = Math.max(0, rr - R), mus = clamp((r * ms + t * cs) / rr, -1, 1);
    dens(h, den); const D0 = den[0], D1 = den[1], D2 = den[2]; transmittance(h, mus, tmp); multiAt(h, mus, tm2);
    for (let q = 0; q < 3; q++) { const R_ = RAY[q] * D0, M_ = MIE_S * D1, ex = R_ + M_ + MIE_A * D1 + OZ[q] * D2, st = Math.exp(-ex * d), T = q === 0 ? T0 : q === 1 ? T1 : T2; o[q] += T * ((R_ * pr + M_ * pm) * tmp[q] + (R_ + M_) * tm2[q]) * (1 - st) / Math.max(ex, 1e-9); if (q === 0) T0 *= st; else if (q === 1) T1 *= st; else T2 *= st; }
  }
  return o;
}
// Sky-view table. Columns: azimuth from the light, squared so the aureole is dense. Rows: elevation, squared about the horizon.
export const rowElev = v => { const s = v * 1.5 - .5; return s < 0 ? -((s / .5) ** 2) * Math.PI / 2 : s * s * Math.PI / 2; };
const o1 = [0, 0, 0];
export function skyRow(out, j, sunEl, E, step = 1) { // step 2 works out every other column and fills in between
  const el = rowElev(j / (SKY_H - 1)), mu = Math.sin(el), ce = Math.cos(el), ms = Math.sin(sunEl), cs0 = Math.cos(sunEl), last = SKY_W - 1;
  for (let i = 0; i < SKY_W; i = i === last ? SKY_W : Math.min(last, i + step)) { const u = i / last, az = u * u * Math.PI; scatter(Math.abs(mu) < 1e-4 ? 1e-4 : mu, ms, clamp(mu * ms + ce * cs0 * Math.cos(az), -1, 1), o1); const p = (j * SKY_W + i) * 4; out[p] = o1[0] * E; out[p + 1] = o1[1] * E; out[p + 2] = o1[2] * E; out[p + 3] = 1; }
  if (step === 2) for (let i = 1; i < last - 1; i += 2) { const p = (j * SKY_W + i) * 4; for (let c = 0; c < 3; c++) out[p + c] = (out[p + c - 4] + out[p + c + 4]) / 2; out[p + 3] = 1; }
}
