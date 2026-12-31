"""Dilates the impostor atlases, sharpens them a little and writes them as webp with their own mipmaps."""
import os, json, importlib.util
import numpy as np
s = importlib.util.spec_from_file_location('A', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veg-atlas.py')); A = importlib.util.module_from_spec(s); s.loader.exec_module(A); L = A.L
info = json.load(open(f'{L.ROOT}/src/world/veg/impostors.json')); BLUR = lambda x: (np.roll(x, 1, 0) + np.roll(x, -1, 0) + np.roll(x, 1, 1) + np.roll(x, -1, 1) + 2 * x) / 6
def finish(src, tags, passes, edge):
    a, n = (np.fromfile(f'{L.TMP}/{src}_{k}.raw', 'u1').reshape(4096, 4096, 4).astype(np.float32) / 255 for k in ('albedo', 'normal')); hard = a[..., 3]; rgb = A.dilate(a[..., :3], hard)
    # A softer edge gives the shader's leaf mask room to cut single sprigs into the outline; each species keeps its coverage.
    soft = hard
    for _ in range(passes): soft = BLUR(soft)
    soft = (1 - edge) * hard + edge * soft
    for i in info.values():
        b = np.s_[2 * i['y']:2 * i['y'] + 4 * i['fh'], 2 * i['x']:2 * i['x'] + 1356]; f = (hard[b] > .4).mean(); q = np.linspace(.6, 1.8, 121); soft[b] = np.clip(soft[b] * q[np.argmin([abs((soft[b] * g > .4).mean() - f) for g in q])], 0, 1)
    # Trunks and limbs are too thin for a soft edge: they would vanish and leave the leaves hanging in the air.
    wood = (rgb[..., 1] < rgb[..., 0] * 1.02) * 1.; cov = np.maximum(soft, np.clip(hard * wood * 1.25, 0, 1)); m = (hard > 0) * 1.
    A.save('imp_d', rgb, cov, 80, 60, tags); A.mipchain('imp_d', rgb, cov, [(i['x'], i['y'], 678, 2 * i['fh']) for i in info.values()], .4, tags=tags)
    ao = np.maximum(A.dilate(n[..., 3:].repeat(3, 2), m)[..., 0], .5 * wood * m) # a trunk inside the crown is dim, not black
    A.save('imp_n', A.dilate(n[..., :3], m), ao, 60, 70, tags)
finish('imp', ('',), 9, .55); finish('impl', ('_lo',), 4, .4)
