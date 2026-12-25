"""Decimates scanned plants, rocks and dead wood; packs all plant textures into one atlas. Writes .cache/veg/props.glb."""
import bpy, sys, os, glob, math, importlib.util
import numpy as np
from PIL import Image
def mod(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
L = mod('L', 'veg-lib.py'); A = mod('A', 'veg-atlas.py'); M = L.M; out = {}; rng = np.random.default_rng(9)
CELLS = ['fern_02', 'nettle_plant', 'dandelion_01', 'celandine_01', 'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'grass_medium_01', 'grass_medium_02', 'weed_plant_02', 'flower_heliophila', 'daisy', 'reed', 'dry_branches_medium_01', 'litter']
def to_cell(m, cell): i = CELLS.index(cell); c, r = i % 4, i // 4; m.uv = np.c_[(np.clip(m.uv[:, 0], .003, .997) + c) / 4, (np.clip(m.uv[:, 1], .003, .997) + 3 - r) / 4]; return m
def imp(a): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glob.glob(f'{L.PH}/{a}/*.gltf')[0]); return {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
def clusters(ob, cell=.03):
    """Splits a sheet of plants modelled as one mesh into separate plants by their footprints."""
    m, _ = L.from_mesh(ob.data); mw = np.array(ob.matrix_world)[:3, :3]; m.p = m.p @ mw.T; m.n = m.n @ np.linalg.inv(mw); lab = L.weld_islands(m); fl = lab[m.f[:, 0]]; low = {}
    xs = np.sort(m.p[:, 0]); gaps = np.flatnonzero(np.diff(xs) > .012); cuts = np.r_[-1e9, (xs[gaps] + xs[gaps + 1]) / 2, 1e9]; res = []
    cx = m.p[m.f].mean(1)[:, 0]
    for a, b in zip(cuts, cuts[1:]):
        q = m.faces((cx > a) & (cx < b))
        if len(q.f) < 60: continue
        base = q.p[q.p[:, 2] < q.p[:, 2].min() + .03]; q.p = q.p - [*base[:, :2].mean(0), q.p[:, 2].min()]; res.append(q)
    print('split', [len(q.f) for q in res]); return res
def thin(m, target):
    d = L.decimate(m, target)
    if len(d.f) < target * 1.25: return d
    lab = L.weld_islands(d); fl = lab[d.f[:, 0]]; ids, cnt = np.unique(fl, return_counts=True); d2 = None
    # Too many separate leaves to collapse further: drop some leaves and enlarge the rest about their centres.
    big = ids[np.argsort(-cnt)[:max(1, len(ids) // 25)]]; rest = rng.permutation(np.setdiff1d(ids, big)); room = target - cnt[np.isin(ids, big)].sum(); acc = np.cumsum(cnt[np.searchsorted(ids, rest)]); kept = rest[acc < max(room, target * .5)]
    vk = np.isin(lab, kept); g = min(1.8, (len(rest) / max(1, len(kept))) ** .4); ctr = np.zeros_like(d.p); 
    for k in range(3): s_ = np.bincount(lab, d.p[:, k], len(d.p)); n_ = np.maximum(1, np.bincount(lab, minlength=len(d.p))); ctr[:, k] = (s_ / n_)[lab]
    d.p = np.where(vk[:, None], ctr + (d.p - ctr) * g, d.p); return d.faces(np.isin(fl, np.r_[kept, big]))
def plantshade(m, up=.5):
    H = max(.05, m.p[:, 2].max()); h = np.clip(m.p[:, 2] / H, 0, 1); r = np.hypot(m.p[:, 0], m.p[:, 1]); m.n = L.norm(m.n * np.sign(m.n[:, 2:] + .15) * (1 - up) + np.array([0, 0, 1.]) * up)
    m.c = np.c_[.34 + .66 * np.clip(h * .8 + r / max(.1, r.max()) * .45, 0, 1), np.clip(h ** 1.4 + .4 * r, 0, 1), np.full(len(h), rng.random()), np.ones(len(h))]; return m
def plant(name, cell, obs, spec, scale=1.0, budgets=(600, 160), prune=0):
    """spec: list of (object, x, y, yaw, scale) composing one clump."""
    ms = []
    for ob, x, y, yaw, s in spec:
        m, _ = (obs[ob].copy(), 0) if isinstance(obs[ob], M) else L.from_mesh(obs[ob].data); mw = np.eye(3) if isinstance(obs[ob], M) else np.array(obs[ob].matrix_world)[:3, :3]; co = m.p @ mw.T; n = m.n @ np.linalg.inv(mw); c, q = math.cos(yaw), math.sin(yaw); R = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1]])
        m.p, m.n = co @ R.T * s * scale + [x, y, 0], n @ R.T; ms.append(m)
    m = to_cell(M.join(ms), cell)
    for i, b in enumerate(budgets): out[f'{name}_{i}'] = [('plants', plantshade(thin(m, b)))]
    print(name, [len(out[f'{name}_{i}'][0][1].f) for i in range(len(budgets))], np.ptp(m.p, axis=0).round(2), flush=True)

def strip(pts, w, face, u0, u1, v0, v1):
    pts = np.array(pts); t = L.norm(np.gradient(pts, axis=0)); sd = L.norm(np.cross(t, face)); w = np.broadcast_to(w, len(pts))[:, None]; n = len(pts)
    P = np.stack([pts - sd * w / 2, pts + sd * w / 2], 1).reshape(-1, 3); U = np.array([[u, v] for v in np.linspace(v0, v1, n) for u in (u0, u1)]); N = np.repeat(L.norm(np.cross(sd, t)), 2, 0)
    return M(P, N, U, np.ones((2 * n, 4)), [f for i in range(n - 1) for f in ([2 * i, 2 * i + 1, 2 * i + 3], [2 * i, 2 * i + 3, 2 * i + 2])])
def arc(yaw, H, out_, n=5, r=0.0): t = np.linspace(0, 1, n); return np.c_[np.cos(yaw) * (r + out_ * t ** 2), np.sin(yaw) * (r + out_ * t ** 2), H * (t - .12 * out_ / H * t ** 3)]

def atlas():
    S = 1024; D = np.zeros((4 * S, 4 * S, 3)) + [.25, .32, .12]; Al = np.zeros((4 * S, 4 * S)); N = np.zeros((4 * S, 4 * S, 3)) + [.5, .5, .8]
    for i, c in enumerate(CELLS):
        y, x = (i // 4) * S, (i % 4) * S; sl = np.s_[y:y + S, x:x + S]
        if c == 'daisy':
            g = f'{L.ACG}/FlowerSet001/FlowerSet001_2K-JPG_'; d, a, n = A.load(g + 'Color.jpg', size=S), A.load(g + 'Opacity.jpg', 'L', S), A.load(g + 'NormalGL.jpg', size=S)
            a[int(.88 * S):] = 0; from_ = A.load(f'{L.ACG}/Foliage001/Foliage001_2K-JPG_Color.jpg', size=S)[100:120, int(.50 * S):int(.66 * S)]; k = int(.90 * S); d[k:] = np.array([.30, .40, .14]) * (1 + .12 * rng.normal(size=(S - k, S, 1))); a[k:] = 1
        elif c == 'reed':
            g = f'{L.ACG}/Foliage001/Foliage001_2K-JPG_'; d, a, n = A.load(g + 'Color.jpg', size=S), A.load(g + 'Opacity.jpg', 'L', S), A.load(g + 'NormalGL.jpg', size=S)
            k = int(.95 * S); ns = rng.normal(size=(k, S - k, 1)); d[:k, k:] = np.array([.26, .155, .08]) * (1 + .22 * ns); a[:k, k:] = 1; d[k:, :] = np.array([.36, .42, .20]) * (1 + .08 * rng.normal(size=(S - k, S, 1))); a[k:] = 1
        elif c == 'litter': # fallen birch leaves, browned
            g = f'{L.ACG}/LeafSet024/' ; d, a, n = [A.load(glob.glob(g + '*_' + k + '.jpg')[0], *(['L'] if k == 'Opacity' else []), size=S) for k in ('Color', 'Opacity', 'NormalGL')]; lu = d.mean(2, keepdims=True); d = A.dilate(d, (a > .85) * 1.); lu = d.mean(2, keepdims=True); d = lu * np.array([1.05, .84, .60]) * .92
        elif c == 'dry_branches_medium_01':
            t = f'{L.PH}/{c}/textures/'; d = A.load(glob.glob(t + '*_diff_2k.jpg')[0], size=S); a = np.ones((S, S)); n = A.load(glob.glob(t + '*nor_gl_2k*')[0], size=S)
        else:
            t = f'{L.PH}/{c}/textures/'; d = A.load(glob.glob(t + '*_diff_2k.jpg')[0], size=S); a = A.load(t + 'X_Alpha.png', 'L', S); n = A.load(glob.glob(t + '*nor_gl_2k*')[0], size=S); d = A.dilate(d, (a > .85) * 1.)
            if c == 'grass_medium_01': w = np.clip((d[..., :1] / np.maximum(.02, d[..., 1:2]) - .98) * 5, 0, 1); lu = d.mean(2, keepdims=True); d = d * (1 - w) + w * np.array([.60, .50, .30]) * (.45 + 1.5 * lu)
            # These shrubs were scanned in red autumn leaf; the Reach is green.
            if c == 'shrub_01': d = d * np.array([.66, 1.12, .52])
            if c == 'shrub_04': d = d * np.array([.74, 1.08, .58])
            if c == 'shrub_02': d = d * np.array([.82, 1.04, .72])
        D[sl], Al[sl], N[sl] = d, a, n
    N[..., 2] = 1; A.save('plants_d', D, Al, 84); A.save('plants_n', N, q=80)

def rock(name, mat, m, budgets, moss=1.0):
    ctr = (m.p.max(0) + m.p.min(0)) / 2; m.p = m.p - [ctr[0], ctr[1], m.p[:, 2].min()]; H = m.p[:, 2].max()
    for i, b in enumerate(budgets):
        d = L.decimate(m, b); h = d.p[:, 2] / H; d.c = np.c_[np.clip(.45 + .75 * h + .12 * d.n[:, 2], 0, 1), np.zeros(len(h)), np.zeros(len(h)), np.full(len(h), moss)]; out[f'{name}_{i}'] = [(mat, d)]
    print(name, [len(out[f'{name}_{i}'][0][1].f) for i in range(len(budgets))], np.ptp(m.p, axis=0).round(2), flush=True)
def world(o): m, _ = L.from_mesh(o.data); mw = np.array(o.matrix_world)[:3, :3]; m.p = m.p @ mw.T; m.n = m.n @ np.linalg.inv(mw); return m
def rocktex(mat, a, dsize=2048, tint=None, sat=1.0, gain=1.0):
    t = f'{L.PH}/{a}/textures/'; d = A.load(glob.glob(t + '*_diff_2k.jpg')[0], size=dsize); l = d.mean(2, keepdims=True); d = (l + (d - l) * sat) * gain
    if tint is not None: d = d * tint
    n = A.load(glob.glob(t + '*nor_gl_2k*')[0], size=1024); g = glob.glob(t + '*_arm_2k*'); n[..., 2] = A.load(g[0], size=1024)[..., 1] if g else .85; A.save(mat + '_d', d, q=82); A.save(mat + '_n', n, q=80)

if __name__ == '__main__':
    if 'noatlas' not in sys.argv: atlas()
    o = imp('fern_02'); plant('fernA', 'fern_02', o, [('fern_02_b', 0, 0, 0, 1), ('fern_02_a', .12, .1, 2, .9)], 1.15, (800, 180)); plant('fernB', 'fern_02', o, [('fern_02_c', 0, 0, 0, 1)], 1.2, (700, 160))
    o = imp('nettle_plant'); k = sorted(o); print(k); plant('nettle', 'nettle_plant', o, [(k[i % len(k)], .22 * math.cos(i * 2.4) * (i / 5) ** .5, .22 * math.sin(i * 2.4) * (i / 5) ** .5, i * 1.9, rng.uniform(.9, 1.3)) for i in range(6)], 2.6, (600, 130))
    o = imp('dandelion_01'); plant('dandelion', 'dandelion_01', o, [('dandelion_01_a_LOD0', 0, 0, 0, 1), ('dandelion_01_b_LOD0', .2, .1, 1, 1), ('dandelion_01_c_LOD0', -.1, .18, 3, 1)], 1.4, (700, 130))
    o = imp('celandine_01'); plant('celandine', 'celandine_01', o, [(f'celandine_01_{q}_LOD0', .2 * math.cos(i * 2.2), .2 * math.sin(i * 2.2), i, 1.1) for i, q in enumerate('abcde')], 1.2, (600, 130))
    o = dict(enumerate(clusters(next(iter(imp('shrub_01').values()))))); k = sorted(o); plant('shrubA', 'shrub_01', o, [(k[i % len(k)], .3 * math.cos(i * 2.4) * (i / 6) ** .5, .3 * math.sin(i * 2.4) * (i / 6) ** .5, i * 2.1, 1.2) for i in range(6)], 2.2, (900, 220))
    o = imp('shrub_02'); k = sorted(o); plant('shrubB', 'shrub_02', o, [(k[0], 0, 0, 0, 1)], .75, (900, 220))
    o = imp('shrub_03'); k = sorted(o); plant('spike', 'shrub_03', o, [(k[i % len(k)], .22 * math.cos(i * 2.4) * (i / 5) ** .5, .22 * math.sin(i * 2.4) * (i / 5) ** .5, i * 2.1, 1.1) for i in range(5)], 2.0, (850, 200))
    o = dict(enumerate(clusters(next(iter(imp('shrub_04').values()))))); k = sorted(o); plant('shrubC', 'shrub_04', o, [(k[i % len(k)], .15 * math.cos(i * 2.1), .15 * math.sin(i * 2.1), i * 2.2, 1) for i in range(5)], 3.6, (1100, 260))
    o = imp('grass_medium_01'); plant('seed', 'grass_medium_01', o, [(f'grass_medium_01_tall_{"abc"[i % 3]}_LOD0', .16 * math.cos(i * 2.4) * (i / 4) ** .5, .16 * math.sin(i * 2.4) * (i / 4) ** .5, i * 1.7, rng.uniform(.85, 1.2)) for i in range(5)], 2.4, (600, 130))
    o = imp('grass_medium_02'); plant('tussock', 'grass_medium_02', o, [('grass_medium_02_e', 0, 0, 0, 1), ('grass_medium_02_d', .06, .04, 2, 1.2), ('grass_medium_02_e', -.05, .06, 2.6, .85)], 1.9, (800, 170))
    o = imp('weed_plant_02'); k = sorted(o); plant('dock', 'weed_plant_02', o, [(k[i % len(k)], .16 * math.cos(i * 2.4), .16 * math.sin(i * 2.4), i * 1.4, 1) for i in range(4)], 1.5, (600, 130))
    o = imp('flower_heliophila'); plant('bluet', 'flower_heliophila', o, [('flower_heliophila_medium', 0, 0, 0, 1)], 1.15, (900, 260))
    # Forest floor: fallen branches, and drifts of dead leaves lying almost flat.
    o = imp('dry_branches_medium_01'); k = sorted(o); print(k); plant('twigs', 'dry_branches_medium_01', o, [(k[i % len(k)], .28 * math.cos(i * 2.4) * (i / 3) ** .5, .28 * math.sin(i * 2.4) * (i / 3) ** .5, i * 1.9, 1) for i in range(min(4, max(2, len(k))))], 1.0, (900, 260))
    P, N_, U, F = [], [], [], []
    for i in range(34):
        r_ = .62 * rng.random() ** .6; th = rng.random() * 6.28; c0 = np.array([math.cos(th) * r_, math.sin(th) * r_, .045 + .03 * rng.random()]); yw = rng.random() * 6.28; sz = rng.uniform(.028, .048); e1 = np.array([math.cos(yw), math.sin(yw), rng.normal() * .3]); e2 = np.array([-math.sin(yw), math.cos(yw), rng.normal() * .3]); cu, cv = rng.integers(3) * .333 + .012, rng.integers(1, 3) * .333 + .01; b_ = len(P)
        for x_, y_ in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)): P.append(c0 + (e1 * x_ + e2 * y_) * sz); N_.append([0, 0, 1.]); U.append([cu + .31 * (x_ + .5), cv + .32 * (y_ + .5)])
        F += [[b_, b_ + 1, b_ + 2], [b_, b_ + 2, b_ + 3]]
    lit = to_cell(M(np.array(P), np.array(N_), np.array(U), np.ones((len(P), 4)), F), 'litter'); out['litter_0'] = [('plants', plantshade(lit))]; out['litter_1'] = [('plants', plantshade(lit.faces(np.arange(len(lit.f)) < 40)))]
    for k_ in ('twigs_0', 'twigs_1', 'litter_0', 'litter_1'): m_ = out[k_][0][1]; m_.c[:, 1] = 0; m_.c[:, 0] = .85
    # Ox-eye daisies: scanned flower heads on thin stems.
    heads = [(.055, .57), (.40, .55), (.70, .59), (.03, .17), (.38, .20), (.70, .20)]; hw = .30; ms = []
    for i in range(9):
        yw, rr = i * 2.4, .20 * (i / 9) ** .5; H = rng.uniform(.34, .58); b = np.array([math.cos(yw) * rr, math.sin(yw) * rr, 0]); p = arc(yw, H, .10, 4) + b; ms.append(strip(p, .006, [math.sin(yw), -math.cos(yw), .1], .1, .3, .02, .06)); tl = L.norm(np.array([math.cos(yw) * .5, math.sin(yw) * .5, 1.])); e = L.norm(np.cross(tl, [0, 1, 0])); g = np.cross(tl, e); hx, hy = heads[i % 6]; r_ = .042 * rng.uniform(.85, 1.2)
        P = [p[-1] + tl * .004] + [p[-1] + (e * math.cos(q) + g * math.sin(q)) * r_ + tl * .006 for q in np.arange(6) * math.pi / 3]; U = [(hx + hw / 2, hy + hw / 2)] + [(hx + hw / 2 + math.cos(q) * hw / 2, hy + hw / 2 + math.sin(q) * hw / 2) for q in np.arange(6) * math.pi / 3]; ms.append(M(P, [tl] * 7, U, np.ones((7, 4)), [[0, j + 1, (j + 1) % 6 + 1] for j in range(6)]))
    m = to_cell(M.join(ms), 'daisy'); out['daisy_0'] = [('plants', plantshade(m))]; out['daisy_1'] = [('plants', plantshade(m.faces(np.arange(len(m.f)) % 2 == 0) if 0 else m.copy()))]
    # Reeds and bulrushes from scanned blades. (u0, u1) spans of the straight blades in the sheet.
    BL = [(.150, .185), (.310, .345), (.545, .580), (.735, .775)]
    for li, (nb, sg) in enumerate([(26, 6), (11, 4)]):
        ms = []; rng = np.random.default_rng(4)
        for i in range(nb):
            yw = i * 2.4; H = rng.uniform(1.1, 2.0); u0, u1 = BL[i % 4]; w = rng.uniform(.022, .034) * (1 if li == 0 else 1.7); rr = .22 * (i / nb) ** .5
            ms.append(strip(arc(yw, H, rng.uniform(.15, .75), sg, rr), w * np.linspace(1, .55, sg), [math.cos(yw + rng.normal() * .6), math.sin(yw + rng.normal() * .6), .1], u0, u1, .10, .90))
        for i in range(5 if li == 0 else 3):
            yw = i * 2.2 + .7; H = rng.uniform(1.5, 2.05); p = arc(yw, H, .16, 5, .12); ms.append(strip(p, .008, [math.sin(yw), -math.cos(yw), 0], .1, .2, .01, .04)); q = p[-1]; t = L.tube([q - [0, 0, .06], q - [0, 0, .045], q + [0, 0, .10], q + [0, 0, .115]], [.003, .013, .013, .002], 6 if li == 0 else 4, .03, 2.0, .96); t.uv[:, 1] = .1 + (t.uv[:, 1] % 1) * .8; ms.append(t); ms.append(strip([q + [0, 0, .11], q + [0, 0, .2]], .004, [1, 0, 0], .1, .2, .01, .04))
        out[f'reed_{li}'] = [('plants', plantshade(to_cell(M.join(ms), 'reed'), .25))]
    print('reed', [len(out[f'reed_{i}'][0][1].f) for i in (0, 1)])
    for a in ('rock_moss_set_01', 'rock_moss_set_02'):
        for i, (n, ob) in enumerate(sorted(imp(a).items())): rock(f'{"stone" if a[-1] == "1" else "slab"}{i}', a, world(ob), (1500, 260))
    for a, n, b in (('boulder_01', 'boulder', (2600, 420)), ('rock_face_01', 'faceA', (4200, 800)), ('rock_face_02', 'faceB', (4200, 800))): rock(n, a, world(next(iter(imp(a).values()))), b)
    for a, n, b in (('dead_tree_trunk', 'logA', (1100, 220)), ('dead_tree_trunk_02', 'logB', (2000, 360)), ('tree_stump_01', 'stumpA', (2200, 380)), ('tree_stump_02', 'stumpB', (1800, 320))): rock(n, a, world(next(iter(imp(a).values()))), b, .6)
    if 'noatlas' not in sys.argv:
        rocktex('rock_moss_set_01', 'rock_moss_set_01'); rocktex('rock_moss_set_02', 'rock_moss_set_02'); rocktex('boulder_01', 'boulder_01', 1024, [.92, 1, 1.02], .45); rocktex('rock_face_01', 'rock_face_01', 2048, None, .7); rocktex('rock_face_02', 'rock_face_02', 2048, None, .8)
        for a in ('dead_tree_trunk', 'dead_tree_trunk_02', 'tree_stump_01', 'tree_stump_02'): rocktex(a, a, 1024)
    L.write_glb(f'{L.TMP}/props.glb', out)
