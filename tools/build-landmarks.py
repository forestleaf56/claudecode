"""Harrowmere yard pieces, the Sunken Belfry and Crag Shrine."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib; B = importlib.import_module('build-lib'); H = importlib.import_module('build-houses')
import numpy as np
from multiprocessing import Pool
V, R, nrm, tr, fbm, smooth = B.V, B.R, B.nrm, B.tr, B.fbm, H.smooth
UP = V(0, 1, 0); pi = np.pi
BELL = np.array([(0, 0), (.16, -.005), (.3, -.03), (.4, -.1), (.45, -.2), (.48, -.4), (.52, -.7), (.58, -1.), (.68, -1.25), (.8, -1.42), (.88, -1.52), (.9, -1.58), (.86, -1.6), (.78, -1.5)])
INN = np.array([(.78, -1.5), (.66, -1.3), (.54, -1.), (.46, -.6), (.4, -.25), (.2, -.1), (0, -.08)])
def bell(k, s, sides=28, top=.0, clap=True, crown=True):
    pr = smooth(np.c_[BELL, BELL[:, 0] * 0], 30 if k.d == 0 else 14 if k.d == 1 else 8, 0)[:, :2] * s
    if k.d == 0:   # raised bands
        for y, a in ((-.33, .02), (-.4, .02), (-1.12, .025), (-1.2, .02)): pr[:, 0] += a * s * np.exp(-((pr[:, 1] / s - y) / .022) ** 2)
    c = (0, top, 0); e = np.interp(pr[:, 1] / s, [-1.6, -1.45, -1.2, -.1, 0], [1, .5, .62, .5, .7]); k.lathe(pr, 'bronze', sides, c, edge=e, damp=.2); k.lathe(INN * s, 'bronze', sides, c, inner=True, damp=.1)
    if crown and k.d < 2:
        for a in (0, pi / 2): k.tube([(np.cos(a) * np.cos(q) * .13 * s, top + np.sin(q) * .2 * s - .01, np.sin(a) * np.cos(q) * .13 * s) for q in np.linspace(0, pi, 9)], .035 * s, 'bronze', 7)
    if clap: k.tube([(0, top - .1 * s, 0), (.02 * s, top - .9 * s, 0), (.02 * s, top - 1.45 * s, 0), (.02 * s, top - 1.72 * s, 0)], [.02 * s, .025 * s, .09 * s, .04 * s], 'iron', 8)
def carved(k, P, up, w, h, mat='pale', **kw): k.beam(P, up, w, h, mat, c=.03, **kw)
def ribpair(k, z, span, top, w=.3, n=30, ext=1.1, foot=-.6, damp=lambda P: .55 - P[:, 1] * .35):
    for sg in (1, -1):
        P = smooth([(sg * span * 1.02, foot, z + .11 * sg), (sg * span * 1.06, top * .2, z + .11 * sg), (sg * span * 1., top * .45, z + .11 * sg), (sg * span * .78, top * .7, z + .11 * sg), (sg * span * .42, top * .89, z + .1 * sg), (sg * .12, top - .01, z + .05 * sg), (-sg * .04, top + .02, z + .05 * sg)], n if k.d == 0 else 12 if k.d == 1 else 8)
        t = np.linspace(0, 1, len(P)); up = nrm(np.cross(np.gradient(P, axis=0), V(0, 0, 1))); wd = np.interp(t, [0, .25, .75, 1], [1.1, 1, .8, .7]) * w; carved(k, P, up, wd * .85, wd * 1.1, damp=damp, rnd=R(.3, .7))
    if ext > .8: H.bellframe(k, 0, top + .12, z, 1., 0)
    if k.d == 0: k.coil((0, top + .03, z), V(0, 0, 1), w * 1.0, 6, .02)
def post(k, h=2.9):
    """Carved bell-post: twisted shaft with chiselled collars and a rib arm toward +Z."""
    n = {0: 90, 1: 16, 2: 5}[k.d]; y = np.linspace(-.5, h, n); pr = np.c_[np.interp(y, [-.5, .5, h * .6, h], [.14, .125, .105, .085]), y]
    if k.d == 0:
        for c in (.55, .62, 1.32, 1.39, 2.2, 2.27): pr[:, 0] += .022 * np.exp(-((y - c) / .025) ** 2)
        for c in (.585, 1.355, 2.235): pr[:, 0] -= .02 * np.exp(-((y - c) / .02) ** 2)
    def warp(r, yy, a):
        m = np.where((yy > .7) & (yy < 1.25), 1, 0) ; q = np.where((yy > 1.46) & (yy < 2.12), 1, 0); return r - m * .014 * np.clip(np.sin(a * 6 + yy * 9) * 3 - 1, 0, 1) - q * .014 * np.clip(np.sin(a * 6 - yy * 9) * 3 - 1, 0, 1) - .006 * np.sin(a * 2 + 1)
    k.lathe(pr, 'pale', 72, warp=warp if k.d == 0 else None, damp=lambda P: .75 - P[..., 1] * .7, rnd=.5)
    m = 16 if k.d == 0 else 7; P = smooth([(0, h - .55, .02), (0, h - .1, .1), (0, h + .22, .32), (0, h + .24, .62), (0, h + .08, .86), (0, h + .12, .98)], m); up = nrm(np.cross(np.gradient(P, axis=0), V(1, 0, 0))); carved(k, P, up, np.linspace(.13, .055, m), np.linspace(.16, .05, m), damp=.2, rnd=.55)
    k.stone((0, h + .03, 0), (.24, .2, .24), 'pale', n=5, k=3, rough=.03, damp=.35); k.tube([(0, h + .17, .62), (0, h + .02, .62)], .012, 'rope')
    for a in np.arange(0, 6.28, 1.05): k.stone((np.cos(a) * .3, .02, np.sin(a) * .3), (.32, .3, .26), 'stone', a, damp=.7, n=4)
def eel(k, L, r, v):
    """A hung eel, head up on its string. v: 0 straight, 1 S-bend, 2 curled tail, 3 split and pegged open, 4 thick with a sideways twist."""
    n = {0: 18, 1: 7, 2: 4}[k.d]; t = np.linspace(0, 1, n); ph = R(0, 6.28); c, s = np.cos(ph), np.sin(ph); w = [.02, .075, .05, .015, .06][v] * L * 1.6; r = r * [1, .95, 1, 1.05, 1.35][v]
    off = w * np.sin(t * [3, 6.4, 4, 2, 5][v]) * t ** .8; y = -t * L
    if v == 2: q = np.clip((t - .72) / .28, 0, 1); off = off + .13 * (1 - np.cos(q * 3.6)); y = y + .14 * np.sin(q * 3.6) * q + .1 * q
    P = np.c_[off * c, y, off * s]; W = r * np.interp(t, [0, .025, .07, .12, .17, .5, .8, 1], [.3, .62, .92, .88, 1, .95, .6, .06]); T = nrm(np.gradient(P, axis=0)); tw = ph + t * [.4, 1., 1.6, .2, 3.2][v]; U = np.stack([np.cos(tw), tw * 0, np.sin(tw)], 1); U = nrm(U - T * (U * T).sum(1)[:, None]); S = np.cross(T, U); m = {0: 11, 1: 6, 2: 4}[k.d]; a = np.linspace(0, 2 * pi, m + 1); rn = R(0, .5) + .05 * v; hd = np.interp(t, [0, .1, .6, 1], [1.0, 1.05, 1.2, 1.9])
    ring = P[:, None] + (U[:, None] * np.cos(a)[None, :, None] * hd[:, None, None] + S[:, None] * np.sin(a)[None, :, None] * np.interp(t, [0, .1, .6, 1], [1.05, .95, .8, .35])[:, None, None]) * W[:, None, None]
    belly = np.clip(-np.cos(a), 0, 1)[None] ** 1.5 * np.ones((n, 1)); k.grid(ring, 'eel', damp=belly, flip=ring - P[:, None], edge=(t * .5 + .02)[:, None], rnd=rn, closed=True, uv=np.stack([np.repeat(a[None] * .05, n, 0), np.repeat(t[:, None] * L * 2, m + 1, 1)], -1))
    if k.d == 2: return
    for sg, a0, h in ((1, .3, 1.), (-1, .48, .8)):   # dorsal and anal fins run together round the tail
        q = np.linspace(a0, 1, n); Q, Uq = np.stack([np.interp(q, t, P[:, i]) for i in range(3)], 1), np.stack([np.interp(q, t, U[:, i]) for i in range(3)], 1); wq = np.interp(q, t, W * hd); f = r * h * np.interp(q, [a0, a0 + .12, .9, 1], [0, .75, .8, .5]) * (1 + .12 * np.sin(q * 70)); F = np.stack([Q + Uq * sg * (wq * .9)[:, None], Q + Uq * sg * (wq + f)[:, None]], 1)
        k.grid(F, 'eel', damp=.0, flip=S.mean(0), edge=(q * .5)[:, None], rnd=rn + .1); k.grid(F, 'eel', damp=.0, flip=-S.mean(0), edge=(q * .5)[:, None], rnd=rn + .1)
    if k.d == 0:
        for sg in (-1, 1):
            i = 3; o = P[i] + S[i] * sg * W[i] * .85; k.grid([[o, o + T[i] * r * 1.1 + S[i] * sg * r * .35], [o + U[i] * r * .5, o + T[i] * r * 1.5 + S[i] * sg * r * .9 + U[i] * r * .5]], 'eel', flip=S[i] * sg, edge=.1, rnd=rn)   # pectoral fin behind the gill
            e = P[1] + S[1] * sg * W[1] * .8 + U[1] * W[1] * .45; k.stone(e, (r * .32,) * 3, 'glass' if False else 'dark', n=3, k=2, rough=0)
        k.tube([P[0] + T[0] * r * .2 + U[0] * -r * .9, P[0] + T[0] * r * 1.9 - U[0] * r * .82], r * .14, 'dark', 4)   # mouth line
        k.tube([P[0] + V(0, .05, 0), P[0] + V(0, .0, 0), P[2]], .006, 'rope', 4, edge=.01)
    if v == 3:   # split belly showing pale flesh, held open by two pegs
        q = np.linspace(.2, .78, 9); Q = np.stack([np.interp(q, t, P[:, i]) for i in range(3)], 1); o = np.sin((q - .2) / .58 * pi) * r * 1.5; g = np.stack([Q - U[1] * r * 1.02 - S[1] * o[:, None], Q - U[1] * r * .6, Q - U[1] * r * 1.02 + S[1] * o[:, None]], 1); k.grid(g, 'eel', damp=1., flip=-U[1], edge=(q * .5)[:, None], rnd=.99)
        for y_ in (.36, .6): c_ = np.array([np.interp(y_, t, P[:, i]) for i in range(3)]) - U[1] * r * 1.1; k.tube([c_ - S[1] * r * 1.9, c_ + S[1] * r * 1.9], .005, 'pale', 4, edge=y_ * .5)
def make(name):
    lods = []; meta = {}; gd = 0.; ds = 1.6
    for d in range(3):
        B.seed(sum(map(ord, name)) * 13 + 5); k = B.Kit(d)
        if name == 'bellpost': post(k); meta = dict(hook=[0, 2.92, .62])
        elif name == 'bell_s': bell(k, .17, 22, -.05); k.tube([(0, .02, 0), (0, -.06, 0)], .014, 'rope'); gd = None
        elif name == 'bell_t': bell(k, 1.25, 40, -.3); k.beam([(-1., 0, 0), (0, .03, 0), (1., 0, 0)], UP, .34, .36, 'pale', c=.04); [k.beam([(x, .2, 0), (x, -.32, 0)], V(0, 0, 1), .08, .42, 'iron', c=.01) for x in (-.18, .18)]; gd = None
        elif name == 'bell_f':   # a cracked casting set down mouth first on two sleepers, its headstock laid by
            s, top = 1.05, 1.98; n = {0: 44, 1: 20, 2: 12}[d]; pr = smooth(np.c_[BELL, BELL[:, 0] * 0], {0: 46, 1: 18, 2: 9}[d], 0)[:, :2]; y = pr[:, 1]
            if d < 2:
                for c, a in ((-.3, .022), (-.37, .022), (-.62, .016), (-1.04, .026), (-1.12, .026), (-1.2, .018), (-1.46, .024)): pr[:, 0] += a * np.exp(-((y - c) / .017) ** 2)
            gap = lambda a, c, w: np.exp(-((((a - c + pi) % (2 * pi)) - pi) / w) ** 2)
            def dent(r, yy, a): return r * (1 - .035 * np.sin(a * 2 + .7) * np.clip(-yy / s / 1.5, 0, 1) - .05 * gap(a, 2.2, .35) * np.exp(-((yy / s + .95) / .3) ** 2))
            pr = pr * s; b0 = len(k.m.get('bronze', [])); k.lathe(pr, 'bronze', n, (0, top, 0), warp=dent, edge=np.interp(pr[:, 1] / s, [-1.6, -1.45, -1.2, -.1, 0], [1, .5, .68, .5, .8]), damp=lambda P: np.clip(.62 + .5 * (P[..., 1] / s + .7) * -.5, .25, 1), rnd=.4)
            P_ = k.m['bronze'][b0][0]; ang = np.arctan2(P_[:, 2], P_[:, 0]); lip = -.2 * gap(ang, .75, .14) + -.09 * gap(ang, 3.9, .3) - .05 * gap(ang, 5.2, .15); P_[:, 1] = np.maximum(P_[:, 1], top - s * 1.6 - lip * s * (1 + .25 * np.sin(ang * 41) + .2 * np.sin(ang * 17)))   # a piece gone from the lip
            k.lathe(INN * s, 'bronze', n, (0, top, 0), inner=True, damp=.6)
            if d < 2:
                for q in range(3):
                    a = q * pi / 3 + .3; k.tube([(np.cos(a) * np.cos(t) * .2 * s, top + np.sin(t) * .25 * s - .02, np.sin(a) * np.cos(t) * .2 * s) for t in np.linspace(0, pi, 9 if d == 0 else 5)], .042 * s, 'bronze', 8, damp=.4)
                yy = np.linspace(-1.36, -.42, 14 if d == 0 else 6); a = .75 + .09 * np.sin(yy * 9) + .05 * np.sin(yy * 23); r = np.interp(-yy * s, -pr[:, 1], pr[:, 0]) + .004; k.tube(np.stack([np.cos(a) * r, top + yy * s, np.sin(a) * r], 1), np.interp(yy, [-1.36, -.42], [.03, .006]), 'dark', 5)   # the crack that spoiled it
            for z in (-.52, .5): k.beam([(-1.25, .13, z), (0, .12, z + .03), (1.2, .14, z - .02)], UP, .3, .26, 'wood', c=.03, damp=.75, rnd=R(.2, .7))
            if d < 2:
                for x, z, w in ((-.86, .52, .2), (.84, -.5, -.3)): k.beam([(x, .33, z - .16), (x + w * .2, .3, z + .18)], UP, .14, .12, 'pale', c=.012, damp=.4, rnd=R())
            k.beam([(1.28, .14, 1.05), (.3, .19, 1.32), (-.75, .15, 1.5)], UP, .32, .3, 'pale', c=.04, damp=.6, rnd=.35)
            if d < 2:
                for t in (.36, .6): c = V(1.28 - 2.03 * t, .17, 1.05 + .45 * t); k.beam([c + V(-.06, .0, -.18), c + V(-.06, .17, -.17), c + V(0, .17, .17), c + V(0, 0, .19)], V(1, 0, .25), .07, .02, 'iron', c=.004)
                k.coil((-.95, .06, 1.0), V(.05, 1, 0), .3, 4, .022)
        elif name == 'mootbell':
            for i, (r0, y, n, hh) in enumerate(((2.75, .1, 15, .5), (2.1, .38, 11, .42))):
                for j in range(n): a = j / n * 2 * pi + i * .2; k.stone((np.cos(a) * (r0 - .35), y - .12, np.sin(a) * (r0 - .35)), (2 * pi * r0 / n * .93, hh + .2, 1.), 'stone', -a + pi / 2, k=6, n=8, rough=.06, damp=.55)
            k.lathe([(0, .5), (1.6, .5), (1.75, .47)], 'soil', 24, damp=.4)
            # the bell: solid grid with a jagged crack widening to the lip
            s, top = 1.38, 3.05; m = {0: 72, 1: 30, 2: 14}[d]; ny = {0: 60, 1: 22, 2: 10}[d]; pr = smooth(np.c_[BELL, BELL[:, 0] * 0], ny, 0)[:, :2]; y = pr[:, 1]
            if d < 2:
                for c, a in ((-.3, .018), (-.36, .018), (-.52, .014), (-1.06, .02), (-1.13, .02), (-1.44, .02)): pr[:, 0] += a * np.exp(-((y - c) / .016) ** 2)
            cw = np.interp(-y, [0, .62, .75, 1.1, 1.6], [0, 0, .03, .075, .16]); jag = .06 * fbm(np.c_[y * 9, y * 0, y * 0], 3) * (cw > 0); tt = np.linspace(0, 1, m + 1)
            def surf(p, off=0): A = (cw / 2 + jag)[:, None] * (1 - tt) + (2 * pi - cw / 2 + jag)[:, None] * tt + .9; rr = (p[:, 0] + off)[:, None]; return np.stack([np.cos(A) * rr * s, np.repeat(p[:, 1:] * s, m + 1, 1) + top, np.sin(A) * rr * s], -1)
            S = surf(pr); rel = 0
            if d == 0: # low relief: a band of leaning ribs round the waist
                A = tt[None] * 2 * pi; band = np.exp(-((y - (-.79)) / .17) ** 6)[:, None]; rel = .02 * band * np.clip(np.sin(A * 18 + y[:, None] * 5) * 2, 0, 1); S[..., 0] *= 1 + rel; S[..., 2] *= 1 + rel
            I_ = surf(np.c_[np.maximum(pr[:, 0] - .1, .0), pr[:, 1] - .0], 0); e = np.interp(y, [-1.6, -1.45, -1.2, 0], [1, .55, .6, .6])[:, None] + (rel > .012) * .3
            cl = S * V(1, 0, 1); k.grid(S, 'bronze', damp=.35, flip=cl + V(0, .001, 0), edge=np.clip(e, 0, 1)); k.grid(I_, 'bronze', damp=.1, flip=-cl)
            for j in (0, -1): k.grid(np.stack([S[:, j], I_[:, j]], 1), 'bronze', flip=np.cross(UP, S[:, j].mean(0)) * (-1 if j == 0 else 1), edge=.9)
            for a in (0, pi / 2): k.tube([(np.cos(a) * np.cos(q) * .22, top + np.sin(q) * .3 - .02, np.sin(a) * np.cos(q) * .22) for q in np.linspace(0, pi, 9)], .055, 'bronze', 8)
            k.tube([(0, top - .3, 0), (.1, 1.5, .05), (.13, .95, .06), (.15, .72, .06)], [.035, .04, .15, .06], 'iron', 10)
            for a in (.35, .35 + pi / 2):
                k.push(tr(yaw=a)); ribpair(k, 0, 2.15, 4.15, .32, ext=1.15, foot=.1); k.pop()
            k.coil((0, 4.12, 0), UP, .33, 5, .024); k.coil((0, 3.55, 0), V(1, 0, .2), .13, 6, .025); k.tube([(0, 4.1, 0), (0, 3.3, 0)], .06, 'rope'); meta = dict(r=2.9)
        elif name == 'gate':
            for z, w in ((-.9, .34), (.9, .34)): ribpair(k, z, 2.95, 5.3, w)
            k.beam([(0, 5.6, -2.), (0, 5.33, -1.2), (0, 5.27, 0), (0, 5.33, 1.2), (0, 5.6, 2.)], UP, [.1, .22, .26, .22, .1], .24, 'pale', c=.04)
            for sg in (-1, 1):
                for y, x in ((1.1, 3.12), (2.3, 2.96), (3.6, 2.35)): k.beam([(sg * x, y, -1.15), (sg * x, y + .02, 0), (sg * x, y, 1.15)], UP, .13, .15, 'pale', damp=.3)
                for z in (-.9, .9): [k.stone((sg * (3.05 + .32 * np.cos(a)), .0, z + .32 * np.sin(a)), (.45, .5, .4), 'stone', a, n=5, damp=.7) for a in np.arange(0, 6.2, 1.25)]
                z = -1.05
                while z < 1.05: w = R(.16, .26) if d < 2 else .7; k.board((sg * (3.1), R(-.1, 0), z + w / 2), (sg * 3.02, R(1.5, 2.1), z + w / 2), V(sg, 0, 0), w - .01, .035, 'tar', damp=lambda P: .6 - P[:, 1] * .5); z += w
            meta = dict(hooks=[[0, 5.05, 0], [-1.35, 4.2, 0], [1.35, 4.2, 0]]); [k.beam([(sg * 1.35, 4.35, -1.1), (sg * 1.35, 4.33, 1.1)], UP, .1, .12, 'pale') for sg in (-1, 1)]; [k.tube([(x, y + .25, 0), (x, y, 0)], .014, 'rope') for x, y in ((0, 5.05), (-1.35, 4.2), (1.35, 4.2))]
        elif name in ('walk_a', 'walk_b', 'walk_c'):
            rail = name == 'walk_b'; x = -1.5
            for z in (-.62, .62): k.beam([(-1.55, .33, z), (0, .32, z), (1.55, .33, z)], UP, .13, .15, 'wood', damp=.7)
            while x < 1.49:
                w = min(R(.17, .27), 1.5 - x) if d < 2 else .75; gone = name == 'walk_c' and .1 < x < .35
                if not gone and w > .05: k.board((x + w / 2 + R(-.01, .01), .435 + R(-.008, .012), -.86 + R(-.07, .07)), (x + w / 2 + R(-.02, .02), .435 + R(-.008, .012), .86 + R(-.07, .07)), UP, w - .016, .05, 'wood', seg=3, bow=.012, damp=.45, rnd=R())
                x += w
            for z in (-.8, .8):
                h = (1.25 if rail else R(.5, .72)); k.tube([(-1.35, -1.6, z), (-1.33, 0, z + R(-.02, .02)), (-1.36 + R(-.03, .03), h, z)], [.1, .095, .08], 'pale' if rail else 'wood', 10, damp=.6); k.stone((-1.35, h, z), (.17, .05, .17), 'wood', n=3, k=3)
                if rail: k.rope((-1.36, 1.15, z), (1.64, 1.15, z), .16, .02); k.coil((-1.36, 1.13, z), UP, .09, 3, .016)
            gd = .0
        elif name == 'eelrack':
            for x in (-1.9, 0, 1.9):
                for sg in (-1, 1): k.beam([(x, -.9, sg * 1.05), (x, 1.1, sg * .36), (x + .04 * sg, 2.25, -sg * .1)], V(1, 0, 0), .1, .1, 'pale', c=.02, damp=lambda P: .5 - P[:, 1] * .4)
                k.coil((x, 2.06, 0), V(1, 0, 0), .11, 4, .013); k.board((x, .75, -.46), (x, .75, .46), V(1, 0, 0), .06, .06, 'wood')
            for y, z in ((2.14, 0), (1.45, .3), (1.45, -.3)): k.tube([(-2.35, y, z), (0, y - .05, z), (2.35, y + .02, z)], [.05, .045, .035], 'wood', 9)
        elif name == 'eels':
            for y, z in ((2.1, 0), (1.42, .33), (1.42, -.33)):
                for x in np.arange(-1.75, 1.8, .16 if d < 2 else .4):
                    if R() < .3 or min(abs(x), abs(abs(x) - 1.9)) < .1: continue
                    k.push(tr(x + R(-.03, .03), y, z)); eel(k, R(.6, 1.05) if y > 2 else R(.45, .68), R(.022, .031) * (1 if d < 2 else 1.6), [0, 1, 4, 2, 3, 1, 0, 4, 2, 1][int(R(0, 10))]); k.pop()
        elif name == 'peat':
            for layer in range(9):
                r = 1.35 * np.sqrt(max(.03, 1 - (layer / 9.6) ** 2)) ; n = int(2 * pi * r / .34) if d < 2 else 5
                for j in range(n):
                    a = (j + layer * .5) / n * 2 * pi; q = V(np.cos(a) * r, .13 + layer * .165, np.sin(a) * r); u = V(-np.sin(a), 0, np.cos(a)); L = (.17 if d < 2 else 2 * pi * r / n * .5); k.beam([q - u * L, q, q + u * L], nrm(UP + V(np.cos(a), 0, np.sin(a)) * .12), R(.17, .23), R(.13, .16), 'peat', c=.02, damp=.1, twist=R(-.06, .06) if d == 0 else 0)
            k.stone((0, .7, 0), (2.2, 1.5, 2.2), 'peat', n=5, k=2.4, damp=.1); k.stone((0, 1.58, 0), (1.55, .3, 1.5), 'turf', n=8, k=2.6, rough=.14, damp=.8)
            if d < 2: [k.board((x * .8, 0.02, 1.6 + R(0, .3)), (x * .8 + .3, .02, 1.65 + R(0, .3)), UP, .2, .14, 'peat', bow=0) for x in (-1, -.3, .5)]
        elif name == 'netframe':
            for x in (-1.9, 1.9):
                k.beam([(x, -.4, 0), (x * 1.01, 1.2, .02), (x, 2.35, 0)], V(0, 0, 1), .12, .12, 'pale', c=.02, damp=lambda P: .5 - P[:, 1] * .5); k.beam([(x, -.1, .75), (x, 1.35, .03)], V(1, 0, 0), .08, .08, 'wood', damp=.4)
            k.tube([(-2.25, 2.2, .02), (0, 2.13, 0), (2.25, 2.22, .02)], .05, 'wood', 9); k.tube([(-2.05, .5, .05), (2.05, .53, .05)], .035, 'wood', 8); [k.coil((x, 2.2, 0), V(0, 0, 1), .1, 4, .013) for x in (-1.9, 1.9)]
        elif name == 'net':
            n = 24 if d == 0 else 8; x, t = np.meshgrid(np.linspace(-1.8, 1.8, n), np.linspace(0, 1, n), indexing='ij')
            for o in (0, 1): z = .07 + .1 * np.sin(x * 4 + o * 2) * (.3 + t) + o * .1; k.grid(np.stack([x, 2.13 - t * (1.55 + .25 * np.sin(x * 3.1 + o)) - .09 * np.sin(x * 9) ** 2 * (1 - t), z], -1), 'net', uv=np.stack([x * 1.6, t * 2.6], -1), flip=V(0, 0, 1), edge=t * .45)
            for x_ in np.arange(-1.7, 1.75, .28): t_ = 2.13 - 1.58 - .25 * np.sin(x_ * 3.1); k.stone((x_, t_, .1), (.09, .07, .09), 'pale', n=3, k=2.5, damp=.1)
        elif name == 'fence':
            for i, x in enumerate(np.linspace(-1.2, 1.2, 6)): k.tube([(x, -.35, 0), (x + R(-.02, .02), .5, 0), (x + R(-.04, .04), R(1.0, 1.25), 0)], [.036, .034, .028], 'wood', 7, damp=.5)
            for j in range(13 if d < 2 else 5):
                y = .1 + j * (.072 if d < 2 else .19); x = np.linspace(-1.34, 1.34, 34 if d == 0 else 12); k.tube(np.c_[x, y + .014 * np.sin(x * 2 + j) + .1 * (j / 13) * np.sin(x * 1.3), .042 * np.cos((x + 1.2) / .48 * pi + j * pi)], (.021 if d < 2 else .06), 'wood', 6, damp=max(0, .6 - y * .5), rnd=R())
        elif name == 'logpile':
            for x in (-1.15, 1.15):
                for z in (-.28, .28): k.tube([(x, -.3, z), (x * 1.02, 1.25, z)], .05, 'wood', 7)
            for r in range(6):
                for j in range(12 - r % 2): 
                    x = -.98 + j * .18 + (r % 2) * .09; q = R(.07, .095); k.tube([(x, .1 + r * .165, -.42 + R(-.06, .06)), (x, .1 + r * .165, .42 + R(-.06, .06))], q, 'wood', 8, rnd=R()); 
                    if d < 2: [k.stone((x, .1 + r * .165, sg * .43), (q * 1.9, q * 1.9, .1), 'pale', n=3, k=2.6, rough=.05, damp=0) for sg in (-1, 1)]
        elif name == 'bench': k.beam([(-1.1, .44, 0), (0, .42, .02), (1.1, .44, 0)], UP, .38, .11, 'pale', c=.03, damp=.2); [k.beam([(x, -.1, z * 1.25), (x * .96, .4, z)], V(1, 0, 0), .09, .09, 'wood') for x in (-.85, .85) for z in (-.12, .12)]
        elif name == 'cloth':
            for q, (x0, w, h) in enumerate(((-1.55, 1.1, 1.35), (-.25, .85, 1.05), (.8, 1.15, 1.5))):
                n = 22 if d == 0 else 7; x, t = np.meshgrid(np.linspace(0, w, n), np.linspace(0, 1, n), indexing='ij'); z = (.03 + .09 * t) * np.sin(x * 15 + q * 2 + 1.5 * np.sin(t * 2 + q)); k.grid(np.stack([x0 + x * (1 - .05 * t), -.02 - t * h - .05 * np.sin(x / w * pi), z], -1), 'cloth', flip=V(0, 0, 1), edge=t * .5, rnd=[.1, .45, .8][q], uv=np.stack([x, t * h], -1) / .8)
        elif name == 'clothline':
            for x in (-2, 2): k.beam([(x, -.4, 0), (x * 1.01, 1., 0), (x * 1.03, 2.05, 0)], V(0, 0, 1), .1, .1, 'pale', c=.02, damp=lambda P: .5 - P[:, 1] * .5)
            k.rope((-2.05, 1.95, 0), (2.05, 1.95, 0), .1, .014, 15)
        elif name == 'punt':   # fen punt: flat floor, slab sides, blunt raked ends, and a small bell-post stepped at the bow (+X)
            n = 13 if d == 0 else 7 if d == 1 else 4; u = np.linspace(-1, 1, n); X = u * 2.75; w = np.interp(u, [-1, -.5, .3, 1], [.5, .64, .66, .4]); y0 = -.1 + .3 * np.clip((np.abs(u) - .62) / .38, 0, 1) ** 1.6; yt = y0 * .25 + .33 + .06 * u ** 2
            if d < 2: [k.beam(np.stack([X, y0 + .0 * X, w * q], 1), UP, .27, .045, 'tar', c=.008, damp=.5, rnd=R(0, .8)) for q in (-.78, -.39, 0, .39, .78)]
            else: k.grid(np.stack([np.stack([X, y0, -w], 1), np.stack([X, y0, w], 1)], 1), 'tar', flip=UP)
            for sg in (-1, 1):
                for lo, hi, o in ((0, .56, .0), (.48, 1.02, .03)):
                    a = y0 + (yt - y0) * lo; b = y0 + (yt - y0) * hi; k.beam(np.stack([X, (a + b) / 2, sg * (w + o + .06 * (lo + hi) / 2)], 1), nrm(np.stack([X * 0, X * 0 + 1, X * 0 + sg * .22], 1)), .035, b - a, 'tar', c=.008, damp=lambda P: .75 - P[:, 1] * 1.2, rnd=R(0, .8))
                k.beam(np.stack([X, yt + .02, sg * (w + .1)], 1), UP, .1, .055, 'pale', c=.012, damp=.25)
            for e in (-1, 1): q = 0 if e < 0 else -1; k.beam([(e * 2.75, (y0[q] + yt[q]) / 2, -w[q] - .06), (e * 2.75, (y0[q] + yt[q]) / 2, w[q] + .06)], UP, .06, yt[q] - y0[q] + .12, 'pale', c=.015, damp=.4); k.beam([(e * 2.45, yt[q] + .02, -w[q] - .08), (e * 2.45, yt[q] + .02, w[q] + .08)], UP, .55, .045, 'wood', c=.01, damp=.3)
            for x in (-1.15, .7): k.beam([(x, .24, -.62), (x, .24, .62)], UP, .26, .045, 'wood', c=.01)
            for x in np.arange(-1.9, 2., .62) if d < 2 else (): k.beam([(x, -.045, -.6), (x, -.045, .6)], UP, .07, .06, 'wood', c=.01)
            P = smooth([(2.35, .1, 0), (2.35, .8, 0), (2.38, 1.32, 0), (2.56, 1.52, 0), (2.78, 1.47, 0)], 14 if d == 0 else 6); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), V(0, 0, 1))), np.linspace(.12, .05, len(P)), np.linspace(.12, .05, len(P)), 'pale', c=.015, damp=.2); k.push(tr(2.74, 1.42, 0)); bell(k, .11, 16, -.03); k.pop()
            H.tally(k, (2.42, .5, .0), (2.42, 1.15, .0), V(1, 0, 0), 9, .07) if d == 0 else None
            k.tube([(-2.5, .42, .3), (2.3, .47, -.22)], .024, 'wood', 7); k.coil((-1.95, .32, -.1), UP, .17, 4, .018) if d < 2 else None; k.stone((-.2, .02, .1), (.5, .12, .4), 'net' if False else 'rope', n=5, k=3) if d < 2 else None; gd = None
        elif name == 'ferry':
            for z in np.linspace(-1.7, 1.7, 7): k.tube([(-3.4, -.12, z), (0, -.14, z), (3.4, -.12, z)], .27, 'wood', 12, damp=.8)
            x = -3.2
            while x < 3.2: w = R(.2, .3); k.board((x + w / 2, .18, -1.95 + R(-.05, .05)), (x + w / 2, .18, 1.95 + R(-.05, .05)), UP, w - .012, .06, 'wood', damp=.45, rnd=R()); x += w if d < 2 else .3
            for sg in (-1, 1):
                for x in (-2.8, 0, 2.8): k.beam([(x, .1, sg * 1.85), (x, 1.15, sg * 1.87)], V(0, 0, 1), .11, .11, 'pale')
                k.beam([(-3, 1.1, sg * 1.87), (0, 1.07, sg * 1.87), (3, 1.1, sg * 1.87)], UP, .1, .09, 'pale'); k.rope((-2.8, .65, sg * 1.87), (0, .65, sg * 1.87), .06, .018); k.rope((0, .65, sg * 1.87), (2.8, .65, sg * 1.87), .06, .018)
            ribpair(k, 0, 1.75, 3.0, .17, ext=.6, foot=.2); k.coil((2.2, .3, .9), UP, .28, 5, .03); gd = None
        elif name == 'floodpost':   # height of every remembered flood, ringed and notched into one tall post
            y = np.linspace(-.8, 4.2, 70 if d == 0 else 14 if d == 1 else 6); r = np.interp(y, [-.8, 0, 4.2], [.21, .19, .13]); mk = (.7, 1.25, 1.55, 2.3, 3.1)
            if d == 0:
                for c in mk: r = r + .035 * np.exp(-((y - c) / .05) ** 4)
            k.lathe(np.c_[r, y], 'pale', 14, damp=lambda P: .9 - P[..., 1] * .22, rnd=.5)
            for i, c in enumerate(mk): q = float(np.interp(c, y, r)); k.lathe([(q + .01, c - .05), (q + .035, c - .03), (q + .035, c + .03), (q + .01, c + .05)], 'bronze' if i in (1, 4) else 'iron', 16, edge=[.5, .9, .9, .5], damp=.3) if d < 2 else None; H.tally(k, (-.0, c + .1, .21 - c * .012), (.0, c + .1 + .1 * (i + 2), .21 - c * .012), V(0, 0, 1), i + 2, .11) if d == 0 else None
            k.push(tr(0, 4.22, 0)); k.lathe([(0, .28), (.1, .26), (.2, .12), (.27, .02), (.27, -.05), (.12, -.05)], 'bronze', 18, edge=[.6, .6, .7, .95, .9, .5]); k.pop()
            for a in np.arange(0, 6.2, .9): k.stone((np.cos(a) * .42, 0, np.sin(a) * .42), (.45, .5, .4), 'stone', a, n=5, damp=.8)
        elif name == 'winch':
            for z in (-.55, .55): k.beam([(0, -.8, z), (0, 1.35, z)], V(0, 0, 1), .22, .22, 'pale', c=.03, damp=.5)
            k.tube([(0, .95, -.8), (0, .95, .8)], .13, 'wood', 12); k.coil((0, .95, 0), V(0, 0, 1), .15, 14, .025); [k.beam([(-.6 * np.cos(a), .95 - .6 * np.sin(a), .85), (.6 * np.cos(a), .95 + .6 * np.sin(a), .85)], V(0, 0, 1), .06, .05, 'wood') for a in (.4, .4 + pi / 2)]
        elif name.startswith('stand'):
            i = int(name[-1]); hh, w, t = [(5.4, 1.75, 1.05), (4.6, 2.1, .95), (3.9, 1.35, 1.15), (6.2, 1.55, 1.1)][i]
            def shape(W):
                y = np.clip(W[..., 1] / hh + .5, 0, 1); W = W.copy(); W[..., 0] *= 1.05 - .42 * y ** 1.6; W[..., 2] *= 1.05 - .35 * y ** 1.4; W[..., 0] += [.35, -.25, .15, -.4][i] * y ** 2; W[..., 1] += W[..., 0] * [.5, -.45, .3, -.6][i] * y ** 3
                c = W * V(1.6, .55, 1.6) + i * 7; W += nrm(W * V(1, 0, 1)) * (.16 * fbm(c, 5) - .05 * np.clip(np.abs(fbm(W * V(2.2, .5, 2.2) + 9 + i, 3)) * -6 + 1, 0, 1))[..., None]
                return W
            k.stone((0, hh / 2 - .5, 0), (w, hh, t), 'carved', n={0: 64, 1: 42, 2: 48}[d], k=5.5, rough=.035, damp=lambda P: .55 - P[:, 1] * .14, fn=shape, fr=.6); [k.stone((np.cos(a) * w * .62, -.02, np.sin(a) * t * .85), (R(.35, .6), .5, R(.3, .5)), 'lichen', a, n=6, damp=.6) for a in np.arange(0, 6.2, .8)]
        elif name == 'altar':
            k.stone((0, .92, 0), (2.7, .34, 1.35), 'lichen', n=24, k=9, rough=.05, damp=.35, oct=4); k.stone((-.85, .35, 0), (.55, 1., .9), 'lichen', n=10, damp=.5); k.stone((.85, .35, 0), (.5, 1., .95), 'lichen', n=10, damp=.5)
            k.lathe([(0, 1.13), (.2, 1.12), (.36, 1.2), (.42, 1.32), (.44, 1.33), (.41, 1.32), (.33, 1.2), (0, 1.16)], 'bronze', 30, edge=[.5, .5, .5, .9, 1, .9, .5, .5])
        elif name == 'strand':   # wind-bell line, 0..1 in x scaled at run time; hangs below y = 0
            n = 25 if d == 0 else 9; t = np.linspace(0, 1, n); k.tube(np.c_[t * 6, -.75 * 4 * t * (1 - t), t * 0], .022, 'rope', 7, edge=.5 * 4 * t * (1 - t) * .6)
        elif name == 'windbell':
            k.tube([(0, .02, 0), (0, -.14, 0)], .014, 'rope'); bell(k, .15, 20, -.13); k.tube([(0, -.35, 0), (0, -.54, 0)], .009, 'rope'); k.board((0, -.54, 0), (0, -.84, 0), V(0, 0, 1), .1, .012, 'pale', bow=0); gd = None
        elif name == 'chime':
            P = smooth([(0, -.6, 0), (.03, 1.6, 0), (-.05, 3., .05), (.18, 4.1, .1), (.75, 4.75, .1), (1.45, 4.7, .1)], 24 if d == 0 else 9); carved(k, P, nrm(np.cross(np.gradient(P, axis=0), V(0, 0, 1))), np.linspace(.24, .07, len(P)), np.linspace(.26, .08, len(P)), damp=lambda Q: .6 - Q[:, 1] * .3)
            [k.stone((np.cos(a) * .4, .05, np.sin(a) * .4), (R(.4, .6), R(.4, .6), .45), 'lichen', a, n=6, damp=.6) for a in np.arange(0, 6.2, .9)]; meta = dict(hooks=[[1.38, 4.66, .1], [.95, 4.7, .1], [.55, 4.5, .1]])
        elif name == 'rubble':
            for i in range(26 if d < 2 else 9): a, r = R(0, 6.28), 2.6 * np.sqrt(R()); s = R(.35, 1.) * (1.2 - r * .25); k.stone((np.cos(a) * r, s * .22 * (1.6 - r * .3), np.sin(a) * r), (s * R(.9, 1.5), s * .75, s), 'stone', R(0, 3), n=6, k=7, rough=.07, damp=.7, tilt=R(-.4, .4))
        elif name in ('cause_a', 'cause_b'):
            brk = name[-1] == 'b'; L = 7.; H0 = 1.05
            def cut(x): return 9 if not brk else np.interp(x, [-3.5, -.5, 1.2, 2.4, 3.5], [9, 9, .75, .05, -.9]) + R(-.25, .25)
            for c in range(9 if d < 2 else 3):
                h = .42 if d < 2 else 1.26; y = H0 - .3 - c * h
                for sg in (-1, 1):
                    x = -L / 2 - (c % 2) * .3
                    while x < L / 2 - .1:
                        l = R(.65, 1.15) if d < 2 else 2.4; xc = x + l / 2; ar = np.hypot((xc - 0), (y + 1.9) * 1.05); ok = y < cut(xc) and not (ar < 1.75 and abs(xc) < 1.6 and not brk)
                        if ok: q = R(-.05, .05); k.beam([(x + .012, y - h / 2, sg * (1.62 + q)), (x + l - .012, y - h / 2, sg * (1.62 + q))], UP, .8, h - .02, 'stone', c=.035, damp=lambda P: .95 - np.clip(P[:, 1] - .1, 0, 2) * .45, rnd=R())
                        x += l
                if d == 0 and c < 5 and not brk: pass
            x = -L / 2
            while x < L / 2 - .1:
                l = R(.7, 1.1) if d < 2 else 1.75; z = -1.95
                while z < 1.9:
                    w = min(R(.7, 1.3) if d < 2 else 3.9, 1.95 - z)
                    if w > .25 and cut(x + l / 2) > H0 - .1 and R() > (.05 if d < 2 else 0): k.push(tr(x + l / 2, H0 - .1 + R(-.035, .03), z + w / 2, R(-.02, .02), 1, R(-.03, .03), R(-.03, .03))); k.beam([(-l / 2 + .015, 0, 0), (l / 2 - .015, 0, 0)], UP, w - .03, .22, 'stone', c=.04, damp=.55, rnd=R()); k.pop()
                    z += max(w, .2)
                x += l
            for sg in (-1, 1):   # what is left of the parapet: coping blocks, some shoved aside, a rare upright
                x = -3.4
                while x < 3.2:
                    l = R(.6, 1.35); xc = x + l / 2; x += l + .03; q = R()
                    if cut(xc) < 1.5 or q < .28: continue
                    if q > .9: k.beam([(xc, .9, sg * 1.75), (xc + R(-.08, .08), R(1.5, 1.95), sg * (1.75 + R(-.05, .12)))], V(0, 0, 1), .42, .36, 'stone', c=.05, damp=.6)
                    else: k.push(tr(xc, H0 + .2, sg * (1.72 + R(-.06, .1)), R(-.09, .09), 1, R(-.04, .04), R(-.05, .05))); k.beam([(-l / 2, 0, 0), (0, R(-.01, .02), 0), (l / 2, 0, 0)], UP, R(.36, .46), R(.36, .46), 'stone', c=.05, damp=.7, rnd=R()); k.pop()
            k.stone((0 if not brk else -1.2, -.6, 0), ((L - .4) if not brk else 4.4, 2.6, 2.7), 'soil', n=6, k=8, damp=.4) if brk else [k.stone((sg * 2.65, -.75, 0), (1.7, 3., 2.7), 'soil', n=5, k=8, damp=.4) for sg in (-1, 1)]; gd = None; ds = 1.2
        elif name == 'tower':
            hs = 3.6; HT = 22.
            side = lambda y: hs - y * .034 + .35 * np.exp(-max(y, 0) / 1.6)
            def top(x, z): a = np.arctan2(z, x); return HT - 1.2 + 1.8 * float(fbm(V(np.cos(a) * 1.4 + 3, np.sin(a) * 1.4, 2.), 3)) - 9.5 * np.exp(-((((a - 1.0 + pi) % (2 * pi)) - pi) / .62) ** 2)
            holes = {0: [(-1.25, 1.25, 1.6, 5.6)], 1: [(-.28, .28, 8, 10.)], 2: [(-.28, .28, 6.5, 8.5)], 3: [(-.28, .28, 9, 11)]}
            for s_ in range(4): holes[s_].append((-1.3, 1.3, 14.2, 18.3))
            def inhole(s_, u, y, m=0):
                return any(a < u < b for a, b in cuts(s_, y))
            def cuts(s_, y):
                o = []
                for a, b, y0, y1 in holes[s_]:
                    sp = y1 - (b - a) * .85; r = (b - a) * .97
                    if not y0 < y < sp + r: continue
                    h = (b - a) / 2 if y < sp else np.sqrt(max(0, r * r - ((y - sp) * .98) ** 2)) - (r - (b - a) / 2)
                    if h > .04: o.append(((a + b) / 2 - h - .03, (a + b) / 2 + h + .03))
                return o
            y, ci = -2.5, 0
            while y < HT + .5:
                h = ([.52, .43, .56, .4, .48, .58, .44][ci % 7] * R(.95, 1.06)) if d == 0 else .85 if d == 1 else 1.7; yc = y + h / 2; led = min(abs(yc - q) for q in (6.3, 13.2, 19.2)) < h * .5; S = side(yc) + (.17 if led else 0)
                for s_ in range(4):
                    k.push(tr(yaw=s_ * pi / 2)); u0, e0 = -S + (.0 if (ci + s_) % 2 else .95), S - (.95 if (ci + s_) % 2 else 0); parts = [(u0, e0)]; laid = []
                    for a, b in cuts(s_, yc): parts = [c for p, q in parts for c in ((p, min(q, a)), (max(p, b), q)) if c[1] - c[0] > .12]   # courses end cleanly at every opening
                    for u, e in parts:
                        while u < e - .05:
                            l = min({0: R(.62, 1.2), 1: 1.5, 2: 2.6}[d], e - u); l = e - u if e - u - l < .32 else l; uc = u + l / 2; wx = k.T[-1][:3, :3] @ V(uc, 0, S); t_ = top(wx[0], wx[2])
                            if yc < t_:
                                j = 0 if d == 2 else R(-.028, .028) + (R(.04, .1) if R() > .95 else -R(.06, .18) if R() > .95 else 0); loose = t_ - yc < h * 1.2; g = .008 if d == 0 else 0; k.beam([(u + g, y, S - .45 + j), (uc, y + R(-.006, .006), S - .45 + j + .01), (u + l - g, y, S - .45 + j)] if d == 0 else [(u, y, S - .45 + j), (u + l, y, S - .45 + j)], UP, .92, (h - .012 if d < 2 else h) * (R(.6, 1.) if loose and d == 0 else 1), 'stone', c=.03, damp=lambda P: np.clip(1.05 - (P[:, 1] - 1.4) * .2, .32, 1) + (.35 if led else 0), rnd=R(), twist=R(-.012, .012) if d == 0 else 0)
                                if laid and abs(laid[-1][1] - u) < .02: laid[-1][1] = u + l
                                else: laid.append([u, u + l])
                            u += l
                    if d < 2:   # packed core behind the facing: no light between the courses
                        for u, e in laid:
                            for w, f in ((S - .1, 1), (S - .8, -1)): k.grid([[(u + .03, y - h / 2 - .02, w), (u + .03, y + h / 2 + .02, w)], [(e - .03, y - h / 2 - .02, w), (e - .03, y + h / 2 + .02, w)]], 'stone', flip=V(0, 0, f), damp=.75, rnd=.22)
                    k.pop()
                y += h; ci += 1
            for s_ in range(4):   # voussoirs
                k.push(tr(yaw=s_ * pi / 2))
                for a, b, y0, y1 in holes[s_]:
                    if b - a < 1 or d == 2: continue
                    sp = y1 - (b - a) * .85; r = (b - a) * .97; S = side(sp) + .05
                    for sg in (-1, 1):
                        cx = -sg * (r - (b - a) / 2); am = np.arccos((r - (b - a) / 2) / r); n = 7
                        for i in range(n):
                            q = (i + .5) / n * am; p = V(sg * np.cos(q) * (r + .2) + cx, sp + np.sin(q) * (r + .2), S - .42); t = V(-sg * np.sin(q), np.cos(q), 0); L = (r + .2) * am / n / 2 - .01
                            wx = k.T[-1][:3, :3] @ p
                            if p[1] < top(wx[0], wx[2]) + .6: k.beam([p - t * L, p + t * L], V(sg * np.cos(q), np.sin(q), 0), 1.04, .46, 'stone', c=.035, damp=.5, rnd=R())
                        for i in range(int((sp - y0) / .5)): k.beam([(sg * ((b - a) / 2 + .2), y0 + i * .5 + .01, S - .42), (sg * ((b - a) / 2 + .2), y0 + i * .5 + .48, S - .42)], V(0, 0, 1), .46, 1.02, 'stone', c=.035, damp=.6, rnd=R())
                k.pop()
            for q in range(4):   # curved stone ribs clasp the corners
                a = q * pi / 2 + pi / 4; o = V(np.cos(a), 0, np.sin(a)); ht = [18.6, 19.6, 13.4, 19.][q]; n = int(ht / .8) if d < 2 else 7
                yy = np.linspace(-2.5, ht, n + 1); rr = np.array([side(max(v, 0)) * 1.414 - .25 + 1.75 * np.exp(-max(v, 0) / 5.) for v in yy]); P = o * rr[:, None] + UP * yy[:, None]
                for i in range(n): g = (P[i + 1] - P[i]) * .005; w = np.interp(yy[i], [0, 18], [1.05, .62]); k.beam([P[i] + g, P[i + 1] - g], o, w, w * 1.05, 'stone', c=.05, damp=float(np.clip(1. - yy[i] * .1, .35, 1)), rnd=R())
            S = side(13) - .8; k.grid([[(-S, 13.4, -S), (-S, 13.4, S)], [(S, 13.4, -S), (S, 13.4, S)]], 'tar', rnd=.2); k.grid([[(-S, .6, -S), (-S, .6, S)], [(S, .6, -S), (S, .6, S)]], 'dark')
            for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)): c = V(sx, 0, sz) * (side(3) - 1.1); u = V(sz, 0, sx) * 2.6; k.grid([[c - u - UP * 2, c - u + UP * 13], [c + u - UP * 2, c + u + UP * 13]], 'dark', flip=V(sx, 0, sz))
            k.beam([(-3.4, 18.35, 0), (0, 18.2, 0), (3.4, 18.35, 0)], UP, .45, .5, 'pale', c=.05, damp=.4)
            for i, (z, t_) in enumerate(((-2.3, .05), (-.75, -.04), (.9, .1))):  # surviving roof ribs
                k.push(tr(0, 18.6, z, 0, 1, t_)); 
                for sg in ((1, -1) if i != 2 else (-1,)):
                    P = smooth([(sg * 3., -.4, .1 * sg), (sg * 3.05, 1.2, .1 * sg), (sg * 2.6, 3.4, .1 * sg), (sg * 1.5, 5.6, .1 * sg), (sg * .3, 7.15, .1 * sg), (0, 7.4, .1 * sg)], 22 if d == 0 else 8); m = len(P) if i != 2 else len(P) * 2 // 3; P = P[:m]; carved(k, P, nrm(np.cross(np.gradient(P, axis=0), V(0, 0, 1))), np.linspace(.36, .14, m), np.linspace(.42, .16, m), damp=.3)
                k.pop()
            k.beam([(0, 25.9, -3.2), (0, 25.95, -1.), (.1, 25.5, .7)], UP, .24, .26, 'pale', c=.04, damp=.3); meta = dict(bell=[0, 17.9, 0], h=HT); ds = 2.6; gd = None
        lods.append(k)
    B.dump(name, lods, H.OUT, meta, ground=gd, dist=ds)
ALL = 'tower mootbell stand0 stand1 stand2 stand3 gate bellpost bell_s bell_t bell_f walk_a walk_b walk_c eelrack eels peat floodpost netframe net fence logpile bench cloth clothline punt ferry winch altar strand windbell chime rubble cause_a cause_b'.split()
if __name__ == '__main__':
    with Pool(3) as p: p.map(make, sys.argv[1:] or ALL, chunksize=1)
