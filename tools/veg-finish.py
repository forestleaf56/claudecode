"""Dilates the impostor atlases, sharpens them a little and writes them as webp with their own mipmaps."""
import os, json, importlib.util
import numpy as np
s = importlib.util.spec_from_file_location('A', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veg-atlas.py')); A = importlib.util.module_from_spec(s); s.loader.exec_module(A); L = A.L
g = lambda n: np.fromfile(f'{L.TMP}/imp_{n}.raw', 'u1').reshape(4096, 4096, 4).astype(np.float32) / 255
a, n = g('albedo'), g('normal'); cov = a[..., 3]; info = json.load(open(f'{L.ROOT}/src/world/veg/impostors.json'))
rgb = A.dilate(a[..., :3], cov)
# A softer edge gives the shader's leaf mask room to cut single sprigs into the outline; each species keeps its coverage.
k = lambda x: (np.roll(x, 1, 0) + np.roll(x, -1, 0) + np.roll(x, 1, 1) + np.roll(x, -1, 1) + 2 * x) / 6
soft = cov
for _ in range(9): soft = k(soft)
soft = .45 * cov + .55 * soft
for i in info.values():
    b = np.s_[2 * i['y']:2 * i['y'] + 4 * i['fh'], 2 * i['x']:2 * i['x'] + 1356]; f = (cov[b] > .4).mean(); q = np.linspace(.6, 1.8, 121); soft[b] = np.clip(soft[b] * q[np.argmin([abs((soft[b] * g > .4).mean() - f) for g in q])], 0, 1)
# Trunks and limbs are too thin for a soft edge: they would vanish and leave the leaves hanging in the air.
wood = (rgb[..., 1] < rgb[..., 0] * 1.02) * 1.; soft = np.maximum(soft, np.clip(cov * wood * 1.25, 0, 1))
hard, cov = cov, soft
A.save('imp_d', rgb, cov, 80, 60); A.mipchain('imp_d', rgb, cov, [(i['x'], i['y'], 678, 2 * i['fh']) for i in info.values()], .4); m = (hard > 0) * 1.
ao = np.maximum(A.dilate(n[..., 3:].repeat(3, 2), m)[..., 0], .62 * wood * m); # a trunk inside the crown is dim, not black
A.save('imp_n', A.dilate(n[..., :3], m), ao, 60, 70)
