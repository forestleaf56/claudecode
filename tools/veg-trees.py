"""Grows every tree and bush: spruces, an old pine, broken and dead trunks, birches and sallows. Writes .cache/veg/trees.glb."""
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

def lods(name, cards, wood, trunk, axisfn, mats, ref, budgets, trunkfac):
    """wood: list of branches (points, first and last radius); trunk: M. budgets: per LOD (card count, trunk tris, branch tris, minimum branch size)."""
    ctr = np.array([c[3] for c in cards]) if cards else np.zeros((1, 3)); size = np.array([c[2] for c in cards]) if cards else np.zeros(1)
    vis = lambda p: L.sky_visibility(p, ctr, size ** 2 * .30); H = trunk.p[:, 2].max()
    order = rng.permutation(len(cards)); area = size ** 2
    for li, (nc, tt, bt, bs) in enumerate(budgets):
        prims = []
        if nc and cards:
            # Prefer large cards, but keep the canopy's shape by random order; enlarge the survivors to hold leaf area.
            score = np.argsort(np.argsort(order)) / len(cards) - .35 * (np.argsort(np.argsort(size)) / len(cards)); keep = np.zeros(len(cards), bool); keep[np.argsort(score)[:nc]] = True
            b = min(2.6 if mats[0] == 'fbark' else (1.0, 1.12, 1.4)[li], max(1, (area.sum() / area[keep].sum()) ** .5 * (.97 if li else 1))); prims.append((mats[1], shade(cards_mesh(cards, axisfn, keep, b, *((.55, False) if mats[0] == 'fbark' else (.74, li > 0))), vis, ref)))
        t = L.decimate(trunk, tt); t = shade(t, vis, 1e9, True, t.c[:, 3]); big = []
        for p, r0, r1 in sorted(wood, key=lambda w: -np.linalg.norm(w[0][-1] - w[0][0])): # limbs keep clean tubes with fewer sides; collapsing them would leave thick shards in the crown
            l = np.linalg.norm(p[-1] - p[0]); q, sd = ((p, 4) if l > 1.1 else (p[[0, len(p) // 2, -1]], 3)) if li == 0 else (p[[0, len(p) // 2, -1]], 3) if li == 1 else (p[[0, -2]], 3); n = (len(q) - 1) * sd * 2
            if l < bs or n > bt: break
            bt -= n; big.append(L.tube(q, np.linspace(r0, r1, len(q)), sd, .25, .5))
        if big: t = M.join([t, shade(M.join(big), vis, ref, True, 1.0)])
        prims.insert(0, (mats[0], t)); out[f'{name}_{li}'] = prims
    print(name, 'cards', len(cards), 'H %.1f' % H, [sum(len(m.f) for _, m in out[f'{name}_{i}']) for i in range(len(budgets))], flush=True)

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

# ---- conifers, all grown here: spire spruce, forest spruce, old pine, storm-broken veteran, bare snag, two kinds of young tree
def boughcard(a, d, up, ln, wd, cell, droop, segs):
    """A flat branch: attached at a, running along d, its face towards up, sagging by droop."""
    d = L.norm(d); sd = L.norm(np.cross(d, up)); fn = np.cross(sd, d); fn = fn if fn[2] > 0 else -fn; cu, cv = CELL[cell]; Q, U = [], []
    for i in range(segs + 1):
        t = i / segs
        for sg in (-.5, .5): Q.append(a + d * ln * t + sd * sg * wd - fn * (droop * ln * t * t)); U.append((cu + .5 * (.5 + sg * .96), cv + .5 * (.992 - .975 * t)))
    Q = np.array(Q); return (Q, np.array(U), ln, Q.mean(0))
def fringecard(p, t0, t1, drop, flip, segs, tilt):
    """Tassels under a branch: a strip that hangs from the polyline p between t0 and t1."""
    cu, cv = CELL[1]; Q, U = [], []; a0 = at(p, t0)[0]; ax = L.norm(at(p, t1)[0] - a0); sd = L.norm(np.cross(ax, [0, 0, 1]))
    for i in range(segs + 1):
        t = i / segs; q = at(p, min(.999, t0 + (t1 - t0) * t))[0]
        for e in (0, 1): Q.append(q + np.array([0, 0, drop * (.12 if e == 0 else -.88)]) + sd * tilt * drop * e); U.append((cu + .5 * (.01 + .98 * (1 - t if flip else t)), cv + .5 * (.995 if e == 0 else .02)))
    Q = np.array(Q); return (Q, np.array(U), np.linalg.norm(a0 - at(p, t1)[0]), Q.mean(0))
def emit(name, sets, woods, trunks, axisfn, ref, H):
    """One entry per LOD in each list; cards are made for their distance, not thinned out of the near tree."""
    ctr = np.array([c[3] for c in sets[0]]) if sets[0] else np.zeros((1, 3)); size = np.array([c[2] for c in sets[0]]) if sets[0] else np.zeros(1); vis = lambda p: L.sky_visibility(p, ctr, size ** 2 * .26) if sets[0] else np.ones(len(p)); n = []
    for li, (cards, wood, tr) in enumerate(zip(sets, woods, trunks)):
        tr.c[:, 3] = 0; t = shade(tr, vis, 1e9, True, tr.c[:, 3]); wood = [w for w in wood if len(w.f)]
        if wood: t = M.join([t, shade(M.join(wood), vis, ref, True, 1.0)])
        prims = [('fbark', t)]
        if cards: prims.append(('fir', shade(cards_mesh(cards, axisfn, blend=.68), vis, ref)))
        out[f'{name}_{li}'] = prims; n.append((len(cards), len(prims[0][1].f), len(prims[1][1].f) if cards else 0))
    print(name, 'H %.1f' % H, 'cards, wood, leaves', n, flush=True)
def stem(H, lean, r0, wob, nseg=15, top=.03):
    yaw = rng.random() * 6.28; p = bend([0, 0, -.35], np.array([math.cos(yaw) * lean, math.sin(yaw) * lean, 1]), H + .35, nseg, -.06, wob); tt = np.linspace(0, 1, nseg + 1); r = r0 * ((1 - tt) ** .8 * (1 - top) + top); r[0] *= 1.75; r[1] *= 1.04
    q = at(p, .02)[0]; return np.insert(p, 1, q, 0), np.insert(r, 1, r[0] * .72)
def trunklods(p, r, sides=(12, 8, 5), cap=0):
    o = [L.tube(p, r, sides[0], max(1, round(r[2] * 6.283 * .9)), .5, rng.random())]
    for s, k in ((sides[1], 2), (sides[2], 4)): ix = np.unique(np.r_[0, 1, 2, np.arange(2 + k, len(p), k), len(p) - 1]); o.append(L.tube(p[ix], r[ix], s, max(1, round(r[2] * 6.283 * .9)), .5, 0))
    return o
def limb(p, r0, r1=.006, reach=1., thin=1.):
    """A limb for each LOD. reach < 1 ends the simple ones inside the foliage, where a straight stick would stand clear of the needles."""
    a, b = (len(p) - 1, len(p) - 1) if reach >= 1 else (max(2, round((len(p) - 1) * .5)), max(1, round((len(p) - 1) * reach * .7)))
    return [L.tube(p, np.linspace(r0, r1, len(p)), 5, .25, .5), L.tube(p[[0, max(1, a // 2), a]], np.array([r0, (r0 + r1) / 2, r1 * .5]) * thin, 4, .25, .5), L.tube(p[[0, b]], np.array([r0, r1 * .5]) * thin, 3, .25, .5)]
def seedname(n): global rng; rng = np.random.default_rng(sum(map(ord, n)) * 7)

def spruce(name, H, R, base, gap, per, r0, stubs=0, lean=.02, thin=0., cut=None, dying=0., shape=.8, far=1., lop=0., fork=None):
    """Whorls of sagging boughs whose tips turn up. base: height of the lowest living whorl. gap, per: spacing of whorls and boughs in each."""
    seedname(name); tp, tr = stem(H, lean, r0, .02 + .02 * thin, top=.02 if not cut else .45); S, W = [[], [], []], [[], [], []]; zt = lambda z: at(tp, min(.999, (z + .35) / (H + .35)))[0]; side = rng.random() * 6.28
    def leader(top, k=1.):
        for li, n in enumerate((6, 4, 3)):
            for i in range(n): yw = i * 6.283 / n + .4; S[li].append(boughcard(top - np.array([0, 0, .10 + .035 * H * k]), [math.cos(yw) * .05, math.sin(yw) * .05, 1], [math.cos(yw), math.sin(yw), 0], (.32 + .048 * H) * k, (.12 + .016 * H) * k, 0, 0, 1))
    if fork: # a second leader that took over when the first was hurt
        fz, fl = fork; f = bend(zt(fz), [math.cos(side) * .75, math.sin(side) * .75, 1], fl, 8, -.22, .03); [W[li].append(w) for li, w in enumerate(limb(f, r0 * .42, .02))]; leader(f[-1], .8)
        for i in range(int(fl / gap * 3.6)):
            v = .22 + .74 * i / (fl / gap * 3.6); a, _ = at(f, v); yw = i * 2.4; ln = R * .52 * (1.1 - v) * rng.uniform(.7, 1.2); d = np.array([math.cos(yw), math.sin(yw), .30 + .5 * v])
            for li, k in enumerate((1., 1.05, 1.15)):
                if li < 2 or i % 2: S[li].append(boughcard(a, d, [0, 0, 1], ln * k + .12, ln * .7 * k + .1, 0, .14, 2 if not li else 1))
                if not li: S[0].append(boughcard(a, d + np.array([-d[1], d[0], 0]) * .7, [0, 0, 1], ln * .7 + .1, ln * .5 + .1, 0, .14, 1))
    z = base; wi = 0
    while z < H - (.35 if not cut else .1):
        u = (z - base) / (H - base); prof = max(.05, (1 - u) ** shape * (.62 + .38 * min(1, u / .12))); n = max(3, per + int(rng.integers(-1, 2)) - (u > .8)); wm = rng.uniform(.82, 1.1)
        for i in range(n):
            yw = wi * 1.1 + i * 6.283 / n + rng.normal() * .22; ln = R * prof * wm * rng.uniform(.72, 1.14) * (1.35 if rng.random() < .05 else 1) * (1 + lop * math.cos(yw - side - 3.14))
            if thin and (rng.random() < thin or math.cos(yw - side) > .1 and rng.random() < thin * 1.3): continue
            el = np.interp(u, [0, .5, .85, 1], [-.12, .16, .55, .95]) + rng.normal() * .08; a = zt(z + rng.normal() * gap * .22); d = np.array([math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)]); sag = np.interp(u, [0, .6, 1], [.34, .22, .02])
            q = [a]; dd = d.copy() # sag first, then lift the tip
            for g in range(6): dd = L.norm(dd + [0, 0, -sag if g < 3 else sag * .8]); q.append(q[-1] + dd * ln / 6)
            p = np.array(q); dead = rng.random() < dying; cl = 3 if dead else 0
            for li, w in enumerate(limb(p, .010 + .010 * ln, .004, .5, .55)):
                if li < 2 or ln > R * .8: W[li].append(w)
            up = np.array([0, 0, 1.]); sdv = np.cross(d, up); roll = lambda m: L.norm(up + sdv * rng.uniform(-m, m)); mk = lambda li, t, l, w, a2, dr, sg: (lambda pt: S[li].append(boughcard(pt[0], L.norm(pt[1] * math.cos(a2) + np.cross(up, pt[1]) * math.sin(a2)), roll(.5), l, w, cl, dr, sg)))(at(p, t))
            # near: many small boughs; middle: three; far: one bough and one row of tassels per limb
            m = max(3, int(ln * 5.6))
            for g in range(m): t = .16 + .74 * (g + rng.random() * .6) / m; mk(0, t, ln * (.52 - .24 * t) * rng.uniform(.85, 1.15) + .14, ln * (.38 - .16 * t) + .12, (1 if g % 2 else -1) * rng.uniform(.45, .85), rng.uniform(.06, .26), 2)
            mk(0, .52, ln * .54 + .1, ln * .40 + .1, 0, .12, 2)
            for t, a2, k in ((.12, .5, .60), (.30, -.55, .56), (.46, .08, .60)): mk(1, t, ln * k + .12, ln * .50 + .12, a2 + rng.normal() * .15, .14, 1)
            mk(2, .06, ln * .98 + .1, ln * .80 + .12, rng.normal() * .1, .10, 1)
            if not dead:
                dr = (.30 + .30 * ln) * rng.uniform(.75, 1.2) * np.interp(u, [0, .75, 1], [1, .85, .5])
                for t0, t1 in ((.04, .52), (.44, .98)): S[0].append(fringecard(p, t0, t1, dr * rng.uniform(.8, 1.1), rng.random() < .3, 2, rng.normal() * .18))
                S[1].append(fringecard(p, .05, .98, dr, False, 2, rng.normal() * .2)); S[2].append(fringecard(p, .06, .98, dr * 1.12 * far, False, 1, rng.normal() * .22))
        z += gap * rng.uniform(.8, 1.2) * (1 - .35 * u); wi += 1
    if not cut: # the leader and its last twigs
        leader(at(tp, .985)[0])
    for i in range(stubs): # dead lower branches
        zz = base * (.28 + .70 * (i + rng.random()) / stubs); yw = i * 2.4; a = zt(zz); l = rng.uniform(.25, .9) * R * .55; p = bend(a, [math.cos(yw), math.sin(yw), rng.uniform(-.35, .1)], l, 4, .15, .10)
        for li, w in enumerate(limb(p, .011, .004, 1., .7)):
            if li < 2: W[li].append(w)
        if i % 3 == 0:
            for li in (0, 1): S[li].append(boughcard(p[1], p[3] - p[0], [0, 0, 1], l * 1.1, l * .7, 3, .2, 1))
    ax = lambda q: np.c_[(q[:, :2] - np.array([zt(max(0, v))[:2] for v in q[:, 2]])) / np.maximum(.3, np.hypot(q[:, 0], q[:, 1]))[:, None] * .9, np.full(len(q), .42)]
    emit(name, S, W, trunklods(tp, tr), ax, R, H)

def pine(name, H, R, base, nb, r0):
    """An old pine: a tall bare trunk with a bend in it, then a few heavy crooked limbs that carry flat separate cushions."""
    seedname(name); tp, tr = stem(H * .93, .05, r0, .055, top=.16); S, W, C = [[], [], []], [[], [], []], []; pads = []
    for i in range(nb):
        u = ((i + rng.random() * .7) / nb) ** .9; z = base + (H * .92 - base) * u; yw = i * 2.4 + rng.normal() * .45; ln = R * np.interp(u, [0, .25, .6, 1], [.72, 1., .86, .38]) * rng.uniform(.6, 1.15); a = at(tp, min(.995, z / (H * .93)))[0]; el = np.interp(u, [0, 1], [.05, .95]) + rng.normal() * .15
        p = bend(a, [math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)], ln, 7, -.10, .22)
        for li, w in enumerate(limb(p, .03 + .022 * ln, .012)): W[li].append(w)
        for t in ((.60, .97) if ln > 1.5 else (.95,)): c = at(p, t)[0] + [0, 0, .12]; pads.append((c, rng.uniform(.85, 1.35) * (.75 + .12 * ln)))
        if ln > 2: q = bend(at(p, .5)[0], np.cross(at(p, .5)[1], [0, 0, rng.choice([-1, 1])]) + [0, 0, .5], ln * .4, 4, -.1, .15); pads.append((q[-1], rng.uniform(.75, 1.15))); [W[li].append(w) for li, w in enumerate(limb(q, .03, .012)[:2])]
    pads.append((at(tp, .99)[0] + [0, 0, .1], 1.25))
    for c, r in pads:
        for li, (n, z) in enumerate(((22, .80), (12, 1.0), (max(4, 210 // len(pads)), 1.38))):
            for i in range(n): # cushions: twigs fan up and out from the limb end
                yw = i * 2.4 + rng.random(); e = rng.uniform(.05, 1.0) if i % 4 else 1.35; d = np.array([math.cos(yw) * math.cos(e), math.sin(yw) * math.cos(e), math.sin(e)]); o = np.array([math.cos(yw) * r * .25, math.sin(yw) * r * .25, -.10 * r]); f = L.norm(np.array([-math.sin(yw), math.cos(yw), rng.normal() * .8])); f = f if i % 2 else L.norm(np.array([0, 0, 1.]) + rng.normal(size=3) * .3)
                S[li].append(boughcard(c + o, d, f, r * z * rng.uniform(.8, 1.1) * (1 - .30 * math.sin(e)), r * z * .95, 2, .05, 1))
    P = np.array([c for c, _ in pads])
    def ax(q): i = np.argmin(np.linalg.norm(P - q.mean(0), axis=1)); return (q - P[i]) * [1, 1, 1.4] + [0, 0, .45] + np.r_[(P[i] - [0, 0, H * .7])[:2] * .12, 0]
    for i in range(4): yw = i * 2.1; p = bend(at(tp, .42 + .05 * i)[0], [math.cos(yw), math.sin(yw), .1], rng.uniform(.3, .8), 3, .1, .1); [W[li].append(w) for li, w in enumerate(limb(p, .025, .010)[:2])]
    emit(name, S, W, trunklods(tp, tr, (14, 9, 6)), ax, R, H)

def deadwood(name, H, r0):
    """A dead standing trunk: snapped off, its limbs broken to stubs, one or two still long."""
    seedname(name); tp, tr = stem(H, .05, r0, .035, top=.42); n = 24; W = [[], [], []]; S = [[], [], []]; tr[-1] *= .35
    for k in range(3): # splinters where it broke
        yw = k * 2.1 + .3; a = at(tp, .985)[0] + np.array([math.cos(yw), math.sin(yw), 0]) * r0 * .24; p = np.array([a - [0, 0, .5], a, a + [math.cos(yw) * .04, math.sin(yw) * .04, rng.uniform(.25, .85)]]); [W[li].append(L.tube(p, np.array([r0 * .22, r0 * .15, .008]), 4, .25, .5)) for li in range(3)]
    for i in range(n):
        u = .22 + .74 * (i + rng.random()) / n; a, _ = at(tp, u); yw = i * 2.4 + rng.normal() * .3; long = i % 6 == 1 or rng.random() < .16; ln = (rng.uniform(1.3, 2.7) if long else rng.uniform(.2, .8)) * (1.12 - .5 * u); p = bend(a, [math.cos(yw), math.sin(yw), rng.uniform(-.25, .25)], ln, 6 if long else 4, .22 if long else .05, .16)
        for li, w in enumerate(limb(p, .022 + .018 * ln, .010)):
            if li < 2 or long or ln > .5: W[li].append(w)
        if long:
            for g in range(5): b, bx = at(p, .3 + .14 * g); q = bend(b, bx * .5 + np.cross(bx, [0, 0, 1 if g % 2 else -1]) + [0, 0, -.35], ln * rng.uniform(.15, .38), 4, .4, .15); [W[li].append(w) for li, w in enumerate(limb(q, .013, .006)) if li < 2 or g % 2]
    emit(name, S, W, trunklods(tp, tr, (12, 8, 6)), lambda q: q, 2., H)

def birch(name, H, lean, crown, nb, budgets, stems=1, r0=.17, low=.24, broad=False):
    """Weeping birch, or with broad an alder: a dark trunk that forks low into spreading limbs under a round, dense crown."""
    global rng; rng = np.random.default_rng(abs(hash(name)) % 1000 if False else sum(map(ord, name)))
    cards, wood, trunks = [], [], []; cs = np.interp(crown, [1.1, 2.4], [.62, 1])
    for sidx in range(stems):
        h = H * (1 - .16 * sidx); yaw = rng.random() * 6.28; dd = np.array([math.cos(yaw), math.sin(yaw), 0]) * (lean + .13 * (stems > 1)); base = dd * (.9 if stems > 1 else 0); base[2] = -.35
        tr = bend(base, dd + [0, 0, 1], h, 15, -.10, .035); tr[0][2] = -.35; tt = np.linspace(0, 1, 16); rad = r0 * (1 - .12 * sidx) * ((1 - tt) ** .85 * .97 + .03) * h / 14; rad[0] *= 1.7; rad[1] *= 1.02
        # A finer start gives the root flare a curve.
        fl = at(tr, .018)[0]; tr = np.insert(tr, 1, fl, 0); rad = np.insert(rad, 1, rad[0] * .72)
        trunks.append(L.tube(tr, rad, 12, 1, .42, rng.random())); n = int(nb * (1 - .25 * sidx))
        for i in range(n):
            t = low + (.98 - low) * ((i + rng.random() * .8) / n) ** .92; a, ax = at(tr, t)
            if rng.random() < .12: continue
            yw = i * 2.4 + rng.normal() * .3; u = (t - low) / (1 - low)
            ln = crown * (np.interp(u, [0, .15, .4, .7, .9, 1], [.80, 1., 1., .95, .80, .62] if broad else [.62, .9, 1.0, .78, .46, .22])) * rng.uniform(*((.72, 1.12) if broad else (.55, 1.28))); el = (.48 + u * .78 if broad else .78 + u * .55) + rng.normal() * .14
            b = bend(a, [math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)], ln * 1.15, 7, .04 if broad else .40, .12 if broad else .08); rb = r0 * .27 * (1 - .6 * u) * (ln / crown) + .006
            wood.append((b, rb, .004)); m = max(4, int(ln * (3.6 if broad else 4.7)))
            for j in range(m):
                q = .22 + .78 * (j + rng.random() * .5) / m; p, bx = at(b, min(q, .99)); sd = L.norm(np.cross(bx, [0, 0, 1])) * (1 if j % 2 else -1); sl = rng.uniform(.45, .95) * (1.15 - .4 * q) * min(1.2, ln / 1.7)
                c = bend(p, bx * .55 + sd * rng.uniform(.5, 1.1) + [0, 0, rng.uniform(-.1, .5)], sl * 1.15, 4, .85, .14)
                if sl > .5: wood.append((c, .0085, .003))
                for g in range(5 if sl > .5 else 3):
                    pp, cx = at(c, [.98, .55, .2, .8, .38, .68, .9][g]); dr = L.norm(cx * .7 + [0, 0, -.85] + rng.normal(size=3) * .22 + sd * .2); fc = L.norm(np.r_[rng.normal(size=2), .25]); hang = not broad and rng.random() < .10 + .42 * q * q; cards.append(spraycard(pp, L.norm(cx * .30 + [0, 0, -1] + rng.normal(size=3) * .14), L.norm(np.r_[rng.normal(size=2), 0]), rng.uniform(.42, .86) * cs, rng.integers(2), rng.uniform(-.05, .08)) if hang else spraycard(pp, L.norm(cx * .9 + sd * .3 + [0, 0, -.25] + rng.normal(size=3) * .3), fc, rng.uniform(.34, .58) * cs * (1.45 if broad else 1), 2, rng.uniform(-.05, .2)))
            p, bx = at(b, .97); cards.append(spraycard(p, bx + [0, 0, -.2], L.norm(np.r_[rng.normal(size=2), .5]), rng.uniform(.5, .7) * cs, 2, .1) if broad else spraycard(p, bx * .2 + [0, 0, -1], L.norm(np.r_[rng.normal(size=2), 0]), rng.uniform(.6, .95) * cs, rng.integers(2), .06))
    tr = M.join(trunks); tr.c[:, 3] = 0; ctr = np.array([0, 0, H * .58]); ax = lambda q: (q - ctr) / np.array([crown, crown, H * .42]) + [0, 0, .25]
    lods(name, cards, wood, tr, ax, ('bark' if broad else 'birch', 'leaf'), crown, budgets, None)

def sallow(name, H, n, budgets):
    global rng; rng = np.random.default_rng(sum(map(ord, name))); cards, wood = [], []
    for i in range(n):
        yw = i * 2.4 + rng.normal() * .4; el = rng.uniform(.75, 1.4); d = np.array([math.cos(yw) * math.cos(el), math.sin(yw) * math.cos(el), math.sin(el)]); s_ = bend(np.array([math.cos(yw), math.sin(yw), 0]) * rng.uniform(.05, .35) + [0, 0, -.2], d, H * rng.uniform(.7, 1.1), 7, .10, .10)
        wood.append((s_, .034, .006))
        for j in range(11):
            q = .22 + .78 * (j + rng.random() * .6) / 11; p, ax = at(s_, min(.99, q)); a2 = rng.random() * 6.28; o = np.array([math.cos(a2), math.sin(a2), rng.uniform(-.1, .5)])
            for g in range(2): cards.append(spraycard(p, ax * rng.uniform(.4, .9) + o * [1, -.7][g], L.norm(np.r_[rng.normal(size=2), .9]), rng.uniform(.5, .8), 3, rng.uniform(.0, .22)))
    top = max(wood, key=lambda w: w[0][:, 2].max()); wood = [w for w in wood if w is not top]; tr = L.tube(top[0], np.linspace(top[1], top[2], 8), 5, .3, .5); c = np.array([0, 0, H * .3]); lods(name, cards, wood, tr, lambda q: (q - c) + [0, 0, .5], ('bark', 'leaf'), H * .55, budgets, None)

B0, B1, B2 = lambda c, t, b: (c, t, b, .75), lambda c, t, b: (c, t, b, 1.3), lambda c: (c, 60, 120, 2.0)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    birch('birchA', 14.5, .06, 3.1, 58, [B0(2300, 300, 5000), B1(2000, 110, 900), B2(980)], low=.17)
    birch('birchB', 12.5, .22, 2.4, 42, [B0(1800, 300, 4500), B1(1450, 110, 800), B2(800)], low=.20)
    birch('alder', 10.5, .05, 4.6, 44, [B0(2300, 300, 5000), B1(2000, 120, 900), B2(980)], r0=.27, low=.26, broad=True)
    birch('birchS', 5.2, .06, 1.15, 17, [B0(620, 200, 3000), B1(340, 90, 400), B2(240)], r0=.10)
    sallow('sallowA', 2.6, 13, [B0(286, 90, 1000), B1(260, 40, 300), B2(130)]); sallow('sallowB', 1.7, 9, [B0(198, 90, 700), B1(180, 40, 200), B2(100)])
    birch('birchD', 13.5, .02, 2.15, 62, [B0(1700, 260, 4000), B1(1000, 110, 800), B2(600)], r0=.14)
    spruce('firA', 17.5, 3.0, 1.5, .62, 5, .25, stubs=6, shape=.66, lop=.10)
    spruce('firB', 15.5, 2.3, 6.4, .50, 5, .21, stubs=22, lean=.05, shape=.48, lop=.34, fork=(11.2, 3.6))
    pine('firC', 14.5, 3.3, 7.4, 18, .27)
    spruce('firD', 11.0, 2.7, 2.6, .58, 5, .28, stubs=9, lean=.10, thin=.42, cut=True, dying=.45, shape=.30)
    deadwood('snag', 9.0, .25)
    spruce('sapA', 6.4, 1.55, .35, .40, 5, .075, shape=.92, lean=.03)
    spruce('sapB', 4.2, .95, .55, .44, 4, .045, shape=.70, lean=.09, thin=.12)
    L.write_glb(f'{L.TMP}/trees.glb', out)
