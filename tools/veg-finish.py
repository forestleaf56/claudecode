"""Dilates the impostor atlases and writes them as webp."""
import os, importlib.util
import numpy as np
s = importlib.util.spec_from_file_location('A', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veg-atlas.py')); A = importlib.util.module_from_spec(s); s.loader.exec_module(A); L = A.L
g = lambda n: np.fromfile(f'{L.TMP}/imp_{n}.raw', 'u1').reshape(4096, 4096, 4).astype(np.float32) / 255
a, n = g('albedo'), g('normal'); cov = a[..., 3]
A.save('imp_d', A.dilate(a[..., :3], cov), cov, 84); m = (cov > 0) * 1.
ao = A.dilate(n[..., 3:].repeat(3, 2), m)[..., 0]; A.save('imp_n', A.dilate(n[..., :3], m), ao, 60, 70)
