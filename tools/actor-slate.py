"""Authors the split-slate layer: n_slate.webp = normal.xy, ao; s_slate.webp = roughness, luminance, 0 (see actor-textures.py).
The first three quarters of the rows (v 0-.75, the arrays are not flipped) are a riven face, terraced where sheets have flaked off; the last quarter (v .75-1) is a broken edge with its layers showing."""
import numpy as np, os
from PIL import Image
O = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/public/assets/actors/tex/'; N = 1024; rng = np.random.default_rng(91)
def blur(a, ry, rx=None):
    rx = ry if rx is None else rx; fy, fx = np.fft.fftfreq(a.shape[0]), np.fft.rfftfreq(a.shape[1]); return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * ((ry * fy[:, None]) ** 2 + (rx * fx[None]) ** 2)), a.shape)
def noise(ry, rx=None): a = blur(rng.normal(size=(N, N)), ry, rx); return (a - a.mean()) / a.std()
fine, mid, big = noise(1.6), noise(7), noise(46)
h = np.zeros((N, N)); step = np.zeros((N, N)) # sheets lost one after another, each with its own ragged outline
for i, lv in enumerate((-1.1, -.55, 0, .5, 1.0, 1.5)):
    e = big + .30 * noise(15) + .13 * noise(4) - lv; h += 1 / (1 + np.exp(-e * 34)) * rng.uniform(1.6, 3.2); step += np.exp(-(e / .05) ** 2)
face = h + .55 * noise(11) + .30 * mid + .20 * fine; ripple = np.sin(big * 9 + noise(30) * 2.5) * .28; face = face + ripple
edge = np.zeros((N, N)); rows = np.arange(N)[:, None] + noise(5, 60) * 3.0 + noise(3, 18) * 1.1 # laminae: lines of uneven thickness, broken along their length
prof = np.repeat(rng.normal(size=N // 5 + 2), 5)[:N]; prof = np.convolve(np.r_[prof[-2:], prof, prof[:2]], [.2, .6, .2], 'same')[2:-2]
chip = np.tanh(noise(9, 13) * 2.2); edge = prof[np.clip(rows + chip * 5, 0, N - 1).astype(int) % N] * 1.3 * (.6 + .4 * np.tanh(noise(5, 16) * 1.6)) + 1.5 * chip + .7 * noise(2.5, 4)  # split across as well as along, or it reads as wood
w = np.zeros((N, 1)); w[768:] = 1; H = face * (1 - w) + edge * w
gy, gx = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2, (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; k = 1.15; z = 1 / np.sqrt(1 + (gx * k) ** 2 + (gy * k) ** 2); nx, ny = -gx * k * z, gy * k * z
cav = H - blur(H, 9); ao = np.clip(.93 + cav * .10, .35, 1)
lum = 1 + .10 * noise(24) + .08 * mid + .07 * fine + .10 * (h - h.mean()) / h.std() + .28 * np.clip(step, 0, 1) * (1 - w) + w * np.clip(edge * .10, -.3, .3) # fresh breaks are paler
rust = np.clip(noise(34) * .8 + noise(9) * .35 - 1.0, 0, 1); lum = np.clip(lum * (1 - .35 * rust), .25, 2); lum = lum / lum.mean() * .5
rough = np.clip(.60 + .09 * noise(18) + .05 * fine + .20 * np.clip(step, 0, 1) + .16 * w + .15 * rust, .3, 1)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
def save(a, n, q): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(O + n + '.webp', 'WEBP', quality=q, method=6)
save(np.stack([nx * .5 + .5, ny * .5 + .5, ao], -1), 'n_slate', 80); save(np.stack([rough, srgb(np.clip(lum, 0, 1)), rough * 0], -1), 's_slate', 74)
