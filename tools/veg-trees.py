"""Turns the CC0 fir scans into game LODs and grows the birches and sallow bushes. Writes .cache/veg/trees.glb."""
import bpy, sys, os, glob, math, importlib.util
import numpy as np
s = importlib.util.spec_from_file_location('L', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veg-lib.py')); L = importlib.util.module_from_spec(s); s.loader.exec_module(L); M = L.M
out = {}; rng = np.random.default_rng(3)

def cards_from(m, max_single=2):
    """Refits every alpha card island as one quad, or a two-segment bent strip when it curves. Returns (N,k,3) lists."""
    lab = L.islands(m.f, len(m.p)); o = np.argsort(lab, kind='stable'); fl = lab[m.f[:, 0]]; res = []
    st = np.flatnonzero(np.r_[True, np.diff(lab[o]) != 0]); en = np.r_[st[1:], len(o)]
    for a, b in zip(st, en):
        i = o[a:b]; P, U = m.p[i], m.uv[i]
        if len(i) < 3: continue
        c = U.mean(0); w, v = np.linalg.eigh(np.cov((U - c).T)); e = (U - c) @ v; lo, hi = e.min(0) - .002, e.max(0) + .002 # axis 1 is the long one
        flat = np.c_[np.ones(len(i)), e]; k, resid, rk, _ = np.linalg.lstsq(flat, P, rcond=None); err = np.abs(flat @ k - P).max()
        size = np.linalg.norm(P.max(0) - P.min(0)); seg = 2 if err > .05 * size and len(i) > 6 and rk == 3 else 1
        if seg == 2: flat = np.c_[flat, e[:, 1] ** 2]; k = np.linalg.lstsq(flat, P, rcond=None)[0]
        G = np.array([[x, y] for y in np.linspace(lo[1], hi[1], seg + 1) for x in (lo[0], hi[0])]); F = np.c_[np.ones(len(G)), G]
        if seg == 2: F = np.c_[F, G[:, 1] ** 2]
        Q = F @ k
        if np.abs(Q - P.mean(0)).max() > size * 1.6: continue
        res.append((Q, G @ v.T + c, size, P.mean(0)))
    return res

def cards_mesh(cards, axisfn, keep=None, boost=1.0, blend=.55, flat=False):
    P, N, U, C, F = [], [], [], [], []; n = 0
    for ci, (Q, uv, size, ctr) in enumerate(cards):
        if keep is not None and not keep[ci]: continue
        if flat and len(Q) > 4: Q, uv = Q[[0, 1, -2, -1]], uv[[0, 1, -2, -1]] # a plain quad is enough further out, and buys twice the cards
        q = ctr + (Q - ctr) * boost; seg = len(q) // 2 - 1; nn = L.norm(np.cross(q[1] - q[0], q[2] - q[0])); cn = L.norm(axisfn(q))
        if nn @ cn.mean(0) < 0: nn = -nn
        P.append(q); U.append(uv); N.append(L.norm(nn * (1 - blend) + cn * blend)); C.append(np.full((len(q), 4), rng.random()))
        for k in range(seg): a = n + k * 2; F += [[a, a + 1, a + 3], [a, a + 3, a + 2]]
        n += len(q)
    return M(*map(np.concatenate, (P, N, U, C)), F)

def shade(m, vis, ref, wood=False, fac=None):
    r = np.hypot(m.p[:, 0], m.p[:, 1]); m.c[:, 0] = vis(m.p); m.c[:, 1] = np.clip((r - (.25 if wood else 0)) / ref, 0, 1) ** 1.3
    m.c[:, 2] = (np.arctan2(m.p[:, 1], m.p[:, 0]) / (2 * np.pi) + m.p[:, 2] * .11) % 1
    if fac is not None: m.c[:, 3] = fac
    return m

def stray(m, wide, H):
    """Faces no limb could own: wider than the thickest limb, or longer than half the tree. Collapsing merges separate twigs into such shards."""
    q = m.p[m.f]; e = np.linalg.norm(q - np.roll(q, 1, 1), axis=2).max(1); w = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) / np.maximum(e, 1e-9); return (w > wide) | (e > H * .5)
def tidy(m, wide, H): b = stray(m, wide, H); print('  stray faces dropped', int(b.sum()), 'of', len(b)); m = m.faces(~b); assert not stray(m, wide, H).any(); return m
def lods(name, cards, wood, trunk, axisfn, mats, ref, budgets, trunkfac):
    """wood: list of branch meshes; trunk: M. budgets: per LOD (card count, trunk tris, branch tris, minimum branch size)."""
    ctr = np.array([c[3] for c in cards]) if cards else np.zeros((1, 3)); size = np.array([c[2] for c in cards]) if cards else np.zeros(1)
    vis = lambda p: L.sky_visibility(p, ctr, size ** 2 * .22); H = trunk.p[:, 2].max()
    order = rng.permutation(len(cards)); area = size ** 2
    for li, (nc, tt, bt, bs) in enumerate(budgets):
        prims = []
        if nc and cards:
            # Prefer large cards, but keep the canopy's shape by random order; enlarge the survivors to hold leaf area.
            score = np.argsort(np.argsort(order)) / len(cards) - .35 * (np.argsort(np.argsort(size)) / len(cards)); keep = np.zeros(len(cards), bool); keep[np.argsort(score)[:nc]] = True
            b = min(2.6 if mats[0] == 'fbark' else (1.0, 1.12, 1.4)[li], max(1, (area.sum() / area[keep].sum()) ** .5 * (.97 if li else 1))); prims.append((mats[1], shade(cards_mesh(cards, axisfn, keep, b, *((.55, False) if mats[0] == 'fbark' else (.74, li > 0))), vis, ref)))
        t = L.decimate(trunk, tt); t = shade(t, vis, 1e9, True, t.c[:, 3]); big = [w for w in wood if np.linalg.norm(np.ptp(w.p, axis=0)) > bs]
        if big and bt: w = tidy(L.decimate(M.join(big), bt), .16 if mats[0] == 'fbark' else .11, H); t = M.join([t, shade(w, vis, ref, True, 1.0)])
        prims.insert(0, (mats[0], t)); out[f'{name}_{li}'] = prims
    print(name, 'cards', len(cards), 'H %.1f' % H, [sum(len(m.f) for _, m in out[f'{name}_{i}']) for i in range(len(budgets))], flush=True)

def split(m):
    lab = L.weld_islands(m); fl = lab[m.f[:, 0]]; return [m.faces(fl == k) for k in np.unique(fl)]

def regrid(m, sides=16):
    """Resamples a scanned trunk onto a clean cylinder grid: same lean, taper and root flare, but bark coordinates that survive LODs."""
    T = m.p[m.f]; A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); g = np.random.default_rng(3); k = g.choice(len(A), 60000, p=A / A.sum()); u = np.sort(g.random((60000, 2)), 1); w = np.c_[u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]]; q = (T[k] * w[:, :, None]).sum(1)
    H = q[:, 2].max(); zs = np.r_[0, .1, .22, .4, .65, 1.0, 1.5, np.linspace(2.2, H, max(5, int(H / 1.1)))] if H > 4 else np.linspace(0, H, 12); th = np.linspace(0, 2 * np.pi, sides, endpoint=False); C, R = [], []
    for z in zs:
        h = .05 + .02 * z
        while (np.abs(q[:, 2] - z) < h).sum() < 60: h *= 1.4
        s = q[np.abs(q[:, 2] - z) < h][:, :2]; c = np.median(s, 0)
        for _ in range(4): d = s - c; r = np.hypot(*d.T); a = np.arctan2(d[:, 1], d[:, 0]); med = np.median(r); ok = r < med * 1.7; c = c + np.array([(np.cos(a) * r)[ok].mean(), (np.sin(a) * r)[ok].mean()]) * .7
        d = s - c; r = np.hypot(*d.T); a = np.arctan2(d[:, 1], d[:, 0]); med = np.median(r); rr = []
        for t in th: o = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .45; rr.append(np.clip(np.median(r[o]), .6 * med, 1.6 * med) if o.sum() > 3 else med)
        rr = np.array(rr); C.append(c); R.append((rr * 2 + np.roll(rr, 1) + np.roll(rr, -1)) / 4)
    C, R = np.array(C), np.array(R); cap = np.median(R[min(4, len(R) - 1)]) * 1.9; R = np.minimum(R, cap); R[-1] *= .3; C = np.r_[C[:1], C]; R = np.r_[R[:1] * 1.08, R]; zs = np.r_[-.35, zs]; n = sides + 1; rep = max(1, round(np.median(R[len(R) // 3]) * 6.283 * .9)); P, N, U, f = [], [], [], []
    for i, z in enumerate(zs):
        for j in range(n): t = th[j % sides]; P.append([C[i][0] + math.cos(t) * R[i][j % sides], C[i][1] + math.sin(t) * R[i][j % sides], z]); N.append([math.cos(t), math.sin(t), .05]); U.append([j / sides * rep, z * .5])
    for i in range(len(zs) - 1):
        for j in range(sides): a = i * n + j; f += [[a, a + 1, a + n + 1], [a, a + n + 1, a + n]]
    c = np.ones((len(P), 4)); c[:, 3] = 0; return M(np.array(P), L.norm(np.array(N)), np.array(U), c, f)

def fir(src, variant, name, budgets, trunkmat, ref=3.0, snag=None, cut=None):
    o = bpy.data.objects[f'{src}_{variant}_LOD2']; m, mi = L.from_mesh(o.data); mn = [x.name if x else '' for x in o.data.materials]; pick = lambda *k: m.faces(np.isin(mi, [i for i, x in enumerate(mn) if any(q in x for q in k)]))
    m.c = np.c_[m.c[:, :3], m.c[:, 0]]
    cards = cards_from(pick('twig')); wood = split(pick('dead')) if 'dead' in ' '.join(mn) else []; tr = pick('trunk')
    br = split(pick('_bark') if len(tr.f) else m.faces(np.isin(mi, [i for i, x in enumerate(mn) if x.endswith('_branches')])))
    if not len(tr.f): br.sort(key=lambda b: -np.ptp(b.p[:, 2])); tr = br.pop(0); tr.c[:, 3] = 1
    else: # drop the scanned soil plinth, keep the root flare
        z = tr.p[tr.f, 2].max(1); r = np.hypot(tr.p[tr.f, 0], tr.p[tr.f, 1]).max(1); tr = tr.faces(((z > .16) & (r < .75)) | (r < .34))
    tr = regrid(tr, 16 if ref > 2.5 else 8); trunkmat = 'fbark'
    if cut: # an old tree that lost its top and most of one side
        zt = cut * tr.p[:, 2].max(); r_ = np.random.default_rng(41); tr = tr.faces(tr.p[tr.f, 2].max(1) < zt); cards = [c for c in cards if c[3][2] < zt and (c[3][0] > -.4 or r_.random() < .3 or c[3][2] < zt * .45 and r_.random() < .6)]; wood = [w for w in wood if w.p[:, 2].max() < zt + .2]; br = [b for b in br if b.p[:, 2].max() < zt + .2]
    ax = lambda q: np.c_[q[:, :2] / np.maximum(.3, np.hypot(q[:, 0], q[:, 1]))[:, None] * .85, np.full(len(q), .55)]
    lods(name, cards, wood + br, tr, ax, (trunkmat, 'fir'), ref, budgets, None)
    if snag: lods(snag, [], wood + br, tr, ax, (trunkmat, 'fir'), ref, [(0, 900, 3000, .3), (0, 500, 900, .7), (0, 90, 160, 1.4)], None)

def load(a): bpy.ops.wm.open_mainfile(filepath=glob.glob(f'{L.PH}/{a}/*.blend')[0], load_ui=False)

def bend(a, d, ln, n, grav, wob):
    """A shoot that starts along d and is pulled by gravity (negative lifts it)."""
    p = [np.array(a, float)]; d = L.norm(np.array(d, float))
    for i in range(n): d = L.norm(d + np.array([rng.normal() * wob, rng.normal() * wob, -grav * (i + 1) / n])); p.append(p[-1] + d * ln / n)
    return np.array(p)
def at(p, t): q = t * (len(p) - 1); i = min(int(q), len(p) - 2); return p[i] + (p[i + 1] - p[i]) * (q - i), L.norm(p[i + 1] - p[i])
CELL = [(0, .5), (.5, .5), (0, 0), (.5, 0)] # atlas cells in Blender uv
def spraycard(a, d, face, ln, cell, bendy):
    d = L.norm(d); sd = L.norm(np.cross(d, face)); fn = np.cross(sd, d); cu, cv = CELL[cell]; Q, U = [], []
    for i in range(3):
        t = i / 2
        for sgn in (-.5, .5): Q.append(a + d * ln * t * 1.02 + sd * sgn * ln * .94 + fn * (-bendy * ln * t * t - .06 * ln * abs(sgn))); U.append((cu + .5 * (.5 + sgn * .94), cv + .5 * (.995 - .985 * t)))
    Q = np.array(Q); return (Q, np.array(U), ln, Q.mean(0))

def birch(name, H, lean, crown, nb, budgets, stems=1, r0=.17):
    global rng; rng = np.random.default_rng(abs(hash(name)) % 1000 if False else sum(map(ord, name)))
    cards, wood, trunks = [], [], []; cs = np.interp(crown, [1.1, 2.4], [.62, 1])
    for sidx in range(stems):
        h = H * (1 - .16 * sidx); yaw = rng.random() * 6.28; dd = np.array([math.cos(yaw), math.sin(yaw), 0]) * (lean + .13 * (stems > 1)); base = dd * (.9 if stems > 1 else 0); base[2] = -.35
        tr = bend(base, dd + [0, 0, 1], h, 15, -.10, .035); tr[0][2] = -.35; tt = np.linspace(0, 1, 16); rad = r0 * (1 - .12 * sidx) * ((1 - tt) ** .85 * .97 + .03) * h / 14; rad[0] *= 1.7; rad[1] *= 1.02
        # A finer start gives the root flare a curve.
        fl = at(tr, .018)[0]; tr = np.insert(tr, 1, fl, 0); rad = np.insert(rad, 1, rad[0] * .72)
        trunks.append(L.tube(tr, rad, 12, 1, .42, rng.random())); n = int(nb * (1 - .25 * sidx))
        for i in range(n):
            t = .24 + .74 * ((i + rng.random() * .8) / n) ** .92; a, ax = at(tr, t)
            if rng.random() < .2: continue
            yw = i * 2.4 + rng.normal() * .3; u = (t - .24) / .76
            ln = crown * (np.interp(u, [0, .15, .4, .7, .9, 1], [.62, .9, 1.0, .78, .46, .22])) * rng.uniform(.55, 1.28); el = .78 + u * .55 + rng.normal() * .14
            b = bend(a, [math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)], ln * 1.15, 7, .40, .08); rb = r0 * .27 * (1 - .6 * u) * (ln / crown) + .006
            wood.append(L.tube(b, np.linspace(rb, .004, 8), 5, .25, .5)); m = max(4, int(ln * 6.4))
            for j in range(m):
                q = .22 + .78 * (j + rng.random() * .5) / m; p, bx = at(b, min(q, .99)); sd = L.norm(np.cross(bx, [0, 0, 1])) * (1 if j % 2 else -1); sl = rng.uniform(.45, .95) * (1.15 - .4 * q) * min(1.2, ln / 1.7)
                c = bend(p, bx * .55 + sd * rng.uniform(.5, 1.1) + [0, 0, rng.uniform(-.1, .5)], sl * 1.15, 4, .85, .14)
                if sl > .5: wood.append(L.tube(c, np.linspace(.0085, .003, 5), 3, .1, .5))
                for g in range(5 if sl > .5 else 3):
                    pp, cx = at(c, [.98, .55, .2, .8, .38, .68, .9][g]); dr = L.norm(cx * .7 + [0, 0, -.85] + rng.normal(size=3) * .22 + sd * .2); fc = L.norm(np.r_[rng.normal(size=2), .25]); hang = rng.random() < .10 + .42 * q * q; cards.append(spraycard(pp, L.norm(cx * .30 + [0, 0, -1] + rng.normal(size=3) * .14), L.norm(np.r_[rng.normal(size=2), 0]), rng.uniform(.42, .86) * cs, rng.integers(2), rng.uniform(-.05, .08)) if hang else spraycard(pp, L.norm(cx * .9 + sd * .3 + [0, 0, -.25] + rng.normal(size=3) * .3), fc, rng.uniform(.34, .58) * cs, 2, rng.uniform(-.05, .2)))
            p, bx = at(b, .97); cards.append(spraycard(p, bx * .2 + [0, 0, -1], L.norm(np.r_[rng.normal(size=2), 0]), rng.uniform(.6, .95) * cs, rng.integers(2), .06))
    tr = M.join(trunks); tr.c[:, 3] = 0; ctr = np.array([0, 0, H * .58]); ax = lambda q: (q - ctr) / np.array([crown, crown, H * .42]) + [0, 0, .25]
    lods(name, cards, wood, tr, ax, ('birch', 'leaf'), crown, budgets, None)

def sallow(name, H, n, budgets):
    global rng; rng = np.random.default_rng(sum(map(ord, name))); cards, wood = [], []
    for i in range(n):
        yw = i * 2.4 + rng.normal() * .4; el = rng.uniform(.75, 1.4); d = np.array([math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)]); s_ = bend(np.array([math.cos(yw), math.sin(yw), 0]) * rng.uniform(.05, .35) + [0, 0, -.2], d, H * rng.uniform(.7, 1.1), 7, .10, .10)
        wood.append(L.tube(s_, np.linspace(.034, .006, 8), 5, .3, .5))
        for j in range(11):
            q = .22 + .78 * (j + rng.random() * .6) / 11; p, ax = at(s_, min(.99, q)); a2 = rng.random() * 6.28; o = np.array([math.cos(a2), math.sin(a2), rng.uniform(-.1, .5)])
            for g in range(2): cards.append(spraycard(p, ax * rng.uniform(.4, .9) + o * [1, -.7][g], L.norm(np.r_[rng.normal(size=2), .9]), rng.uniform(.5, .8), 3, rng.uniform(.0, .22)))
    tr = max(wood, key=lambda w: w.p[:, 2].max()); wood = [w for w in wood if w is not tr]; c = np.array([0, 0, H * .3]); lods(name, cards, wood, tr, lambda q: (q - c) + [0, 0, .5], ('bark', 'leaf'), H * .55, budgets, None)

B0, B1, B2 = lambda c, t, b: (c, t, b, 0), lambda c, t, b: (c, t, b, .9), lambda c: (c, 60, 90, 1.5)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    birch('birchA', 15.5, .05, 2.9, 40, [B0(2300, 300, 9000), B1(2100, 110, 1200), B2(980)])
    birch('birchB', 12.5, .10, 2.4, 34, [B0(1800, 300, 9000), B1(1500, 110, 1100), B2(800)])
    birch('birchC', 13.5, .06, 2.3, 28, [B0(2300, 560, 9000), B1(2100, 240, 1300), B2(980)], stems=2, r0=.15)
    birch('birchS', 5.2, .06, 1.15, 17, [B0(620, 200, 3000), B1(340, 90, 400), B2(240)], r0=.10)
    sallow('sallowA', 2.6, 13, [B0(286, 90, 1000), B1(260, 40, 300), B2(130)]); sallow('sallowB', 1.7, 9, [B0(198, 90, 700), B1(180, 40, 200), B2(100)])
    load('fir_tree_01')
    fir('fir_tree_01', 'a', 'firA', [(4400, 900, 2700, .5), B1(2000, 320, 500), B2(330)], 'trunk_a')
    fir('fir_tree_01', 'b', 'firB', [(3700, 900, 2300, .5), B1(1500, 320, 450), B2(270)], 'trunk_b')
    fir('fir_tree_01', 'c', 'firC', [(1500, 900, 2800, .4), B1(620, 420, 900), B2(190)], 'trunk_c', snag='snag')
    fir('fir_tree_01', 'b', 'firD', [(3000, 900, 1900, .5), B1(1100, 320, 450), B2(200)], 'trunk_b', cut=.72)
    load('fir_sapling_medium')
    birch('birchD', 14.5, .04, 1.45, 30, [B0(1300, 260, 6000), B1(818, 110, 800), B2(560)], r0=.11)
    fir('fir_sapling_medium', 'a', 'sapA', [B0(1300, 260, 2200), B1(520, 90, 420), B2(170)], 'trunk_c', 2.2)
    fir('fir_sapling_medium', 'c', 'sapB', [B0(860, 200, 1300), B1(360, 70, 260), B2(130)], 'trunk_c', 1.8)
    L.write_glb(f'{L.TMP}/trees.glb', out)
