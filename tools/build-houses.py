"""Harrowmere house kit: keel-arched turf roofs carried by pale whale-like ribs over tarred plank walls."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib; B = importlib.import_module("build-lib")
import numpy as np
from multiprocessing import Pool
V, R, nrm, tr, fbm = B.V, B.R, B.nrm, B.tr, B.fbm
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache', 'kit')
def smooth(P, n, it=2):
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, L[-1], n); Q = np.stack([np.interp(t, L, P[:, i]) for i in range(3)], 1)
    for _ in range(it): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    return Q
class Body:
    def __init__(b, L, hw, F=.55, E=2.2, H=5.6, sag=.3, bow=.1, rib=2.3, base='stone', op=None, open_front=False, over=.55, louvre=False, prow=.9, noridge=False, lop=.0, patch=(), boss=True, dips=(), worn=(), fresh=(), shag=1., wall='upright'):
        b.__dict__.update(locals()); b.op = op or {}; b.sag = sag * 1.45 + .08
    def w(b, x): return b.hw * (1 - b.bow * (2 * np.asarray(x) / b.L) ** 2)
    def crest(b, x):
        """Height of the ridge above the eave: the long sag, a slow uneven line, and places where a rafter has given."""
        x = np.asarray(x, float); u = 2 * np.clip(x / b.L, -.5, .5); h = b.sag * (np.minimum(1, (u - b.lop) ** 2) - .35) + .1 * np.sin(x * 1.15 + b.L * 2.1) * (1 - u ** 4) * min(1, b.sag * 1.6)
        for x0, a, w in b.dips: h = h - a * 1.45 * np.exp(-((x - x0) / w) ** 2)
        return b.H - b.E + h
    def prof(b, x, t, off=0):
        x = np.asarray(x, float); t = np.asarray(t, float); u = 2 * x / b.L; w = b.w(x); q = .15 * t + .85 * np.abs(t) ** 1.9; h = b.crest(x)
        z = w * (1 - q); y = b.F + b.E + h * t; dz = -w * (.15 + 1.615 * np.abs(t) ** .9); n = np.stack([h * np.ones_like(dz), -dz], -1); n = n / np.linalg.norm(n, axis=-1, keepdims=True)
        return z + n[..., 0] * off, y + n[..., 1] * off
    def ytop(b, x, z, off):
        t = np.linspace(0, 1, 40); zz, yy = b.prof(np.full(40, x), t, off); return float(np.interp(abs(z), zz[::-1], yy[::-1]))
def door(k, meta, name=None, plain=False):
    w, h = 1.06, 1.9
    for sx in (-1, 1): k.beam([(sx * (w / 2 + .11), -.12, .05), (sx * (w / 2 + .10), h * .5, .06), (sx * (w / 2 + .05), h + .2, .05)], V(0, 0, 1), .2, .2, 'pale', damp=lambda P: .5 - P[:, 1])
    a = np.linspace(-1, 1, 9 if k.d == 0 else 4); k.beam(np.stack([a * (w / 2 + .42), h + .17 + .16 * (1 - a * a), a * 0 + .09], 1), V(0, 0, 1), np.interp(abs(a), [0, 1], [.3, .13]), .2, 'pale')
    if k.d == 0:
        for r in (.05, .085): k.tube([(np.cos(q) * r, h + .33 + np.sin(q) * r, .2) for q in np.linspace(0, 2 * np.pi, 17)], .008, 'dark', 5)
    x = -w / 2
    for i in range(4):
        bw = w / 4; k.board((x + bw / 2, .0, -.02 + R(-.008, .008)), (x + bw / 2, h, -.02), V(0, 0, 1), bw - .008, .05, 'tar', rnd=.865 + R(0, .05), damp=lambda P: .55 - P[:, 1]); x += bw
    for y in (.4, 1.5) if k.d < 2 else ():
        k.beam([(-w / 2 + .02, y, .02), (0, y, .02), (w / 2 - .22, y, .02)], V(0, 0, 1), [.075, .055, .03], .014, 'iron', c=.003)
        if k.d == 0:
            for sx in (-.4, -.15, .1): k.stone((sx, y, .032), (.032, .032, .02), 'iron', n=2, rough=0, damp=0)
            k.tube([(w / 2 - .22 + .06 * np.sin(q), y + .045 * np.cos(q) - .045, .025) for q in np.linspace(0, 4.4, 9)], .009, 'iron', 5)
    if k.d == 0: k.tube([(w / 2 - .14 + .05 * np.sin(q), .98 + .06 * np.cos(q), .045) for q in np.linspace(0, 6.28, 13)], .011, 'iron', 6)
def step(k, F):
    n = max(1, int(round(F / .24)))
    for i in range(n): k.stone((R(-.05, .05), -.2 - i * F / n, .5 + i * .36), (1.35 + i * .18, .3, .62), 'stone', R(-.06, .06), k=7, n=5, rough=.06, damp=.45)
def window(k, lit=True):
    w, h = .62, .7
    for sx in (-1, 1): k.beam([(sx * (w / 2 + .05), -.1, .05), (sx * (w / 2 + .05), h + .08, .05)], V(0, 0, 1), .11, .15, 'pale')
    k.beam([(-w / 2 - .2, -.09, .07), (w / 2 + .2, -.09, .07)], V(0, 0, 1), .11, .2, 'pale'); a = np.linspace(-1, 1, 7 if k.d == 0 else 3)
    k.beam(np.stack([a * (w / 2 + .2), h + .08 + .07 * (1 - a * a), a * 0 + .07], 1), V(0, 0, 1), .13, .18, 'pale')
    if k.d < 2: k.beam([(0, 0, .0), (0, h, .0)], V(0, 0, 1), .035, .04, 'wood', c=.005); k.beam([(-w / 2, h * .52, .0), (w / 2, h * .52, .0)], V(0, 0, 1), .035, .04, 'wood', c=.005)
    k.grid([[(-w / 2, 0, -.03), (-w / 2, h, -.03)], [(w / 2, 0, -.03), (w / 2, h, -.03)]], 'glass', uv=[[(0, 0), (0, 1)], [(1, 0), (1, 1)]], flip=V(0, 0, 1))
    if k.d < 2:
        for sx in (-1, 1):
            k.push(tr(sx * (w / 2 + .1), 0, .1, yaw=-sx * R(.05, .5))); x0 = sx * .02
            for i in range(2): c = x0 + sx * (.09 + i * .165); k.board((c, -.03, 0), (c, h + .03, 0), V(0, 0, 1), .158, .03, 'tar', seg=2, bow=.006, rnd=.9)
            for y in (.12, h - .12): k.beam([(x0, y, .025), (x0 + sx * .33, y, .025)], V(0, 0, 1), .06, .025, 'wood', c=.005)
            k.pop()
def run(k, pos, S, y0, ytop, ops, meta, T0):
    """Lapped vertical boards along s in [0,S], pos(s)->(x,z), interrupted by openings (type, s_center, sill)."""
    sz = dict(door=(1.3, 0, 2.18), win=(.84, None, .86), gate=(2.3, 0, 2.5)); dmp = lambda P: .62 - (P[:, 1] - y0) * .75
    def at(s, y, o=0): (x, z), (x1, z1) = pos(max(0, s - .05)), pos(min(S, s + .05)); d = nrm(V(x1 - x, 0, z1 - z)); n = V(-d[2], 0, d[0]); x, z = pos(s); return V(x, y, z) + n * o, n, d
    hol = []
    for ty, c, *r in ops: w, a, h = sz[ty]; a = r[0] if a is None else a; hol.append((c - w / 2, c + w / 2, y0 + a, y0 + a + h, ty, c))
    s, i = 0, 0
    if T0.wall == 'lap':   # weatherboards laid along the wall, each one shedding water over the next
        sg_ = np.linspace(0, S, 60); tops = np.array([ytop(q) for q in sg_]); y = y0 - .06; s = S
        while y < tops.max() - .08:
            st = R(.17, .235) if k.d < 2 else .62; ok = sg_[tops > y + st * .6]
            if len(ok) > 1:
                cuts = [(ok[0], ok[-1])]
                for h0, h1, a, bb, *_ in hol:
                    if a - .03 < y + st * .7 and y + st * .3 < bb + .02: cuts = [c for u, v in cuts for c in ((u, min(v, h0)), (max(u, h1), v)) if c[1] - c[0] > .06]
                for u, v in cuts:
                    while v - u > .02:
                        e = min(v, u + R(1.7, 3.3)) if k.d < 2 else v; e = v if v - e < .5 else e; A, n, d = at(u, y + st / 2, .04 + R(0, .006)); C, _, _ = at(e, y + st / 2, .04 + R(0, .006)); rn = R(0, .72) if R() > .07 else R(.93, 1)
                        if k.d < 2: k.board(A, C + V(0, R(-.012, .012), 0), n + V(0, .2, 0), st + .05, R(.026, .036), 'tar', seg=2, bow=.008, damp=dmp, rnd=rn)
                        else: h_ = V(0, st / 2 + .02, 0); k.grid([[A - h_, A + h_], [C - h_, C + h_]], 'tar', flip=n, damp=lambda Q: .62 - (Q[..., 1] - y0) * .75, rnd=rn)
                        u = e + .006
            y += st
        if k.d < 2:   # the frame shows between: slim posts nailed over the joints
            for q in np.arange(1.1, S - .8, 1.9):
                if not any(h[0] - .15 < q < h[1] + .15 for h in hol): A, n, d = at(q, y0 - .05, .085); k.board(A, V(A[0], ytop(q) - .04, A[2]), n, .11, .035, 'pale', seg=1, damp=.35)
    while s < S - .04:
        bw = min(R(.19, .29) if k.d < 2 else .9, S - s); c = s + bw / 2; i += 1; top = ytop(c); spans = [(y0 - R(.0, .12), top)]
        for h0, h1, a, bb, *_ in hol:
            if h0 < c < h1:
                n = []
                for p, q in spans:
                    if a - p > .15: n.append((p, a))
                    if q - bb > .12: n.append((bb, q))
                spans = n
        lap = i % 2; rn = R(0, .72) if R() > .06 else R(.93, 1)
        for p, q in spans:
            if q - p < .08: continue
            A, n, d = at(c, p, .018 + lap * .034 + R(0, .008)); C = A + V(0, q - p, 0) + d * R(-.02, .02)
            if k.d < 2: k.board(A, C, n, bw + (.05 if lap else .015), R(.026, .04), 'tar', seg=3, bow=.014, damp=dmp, rnd=rn)
            else: h_ = d * (bw / 2 + .02); F_ = A + n * .03; k.grid([[F_ - h_, F_ - h_ + V(0, q - p, 0)], [F_ + h_, F_ + h_ + V(0, q - p, 0)]], 'tar', flip=n, damp=lambda Q: .62 - (Q[..., 1] - y0) * .75, rnd=rn)
        s += bw
    ss = np.unique(np.round(np.r_[np.linspace(0, S, max(3, int(S / 1.2))), [h[j] for h in hol for j in (0, 1)]], 3))
    if k.d < 2:
        for a, c in zip(ss[:-1], ss[1:]):   # dark lining seals the gaps between boards, up to the frame of every opening
            p, n, _ = at(a, y0 - .1, -.03); q, _, _ = at(c, y0 - .1, -.03); m = [min(ytop(a), ytop(c)), ] ; hit = [h for h in hol if h[0] < c - .01 and h[1] > a + .01]
            for u, v in ([(0, m[0] - y0 + .1)] if not hit else [(0, hit[0][2] - y0 + .1), (hit[0][3] - y0 + .1, m[0] - y0 + .1)]):
                if v - u > .02: k.grid([[p + V(0, u, 0), p + V(0, v, 0)], [q + V(0, u, 0), q + V(0, v, 0)]], 'dark', flip=n)
        for h0, h1, a, bb, ty, c in hol:
            p, n, d = at(c, (a + bb) / 2, -.12 if ty != 'gate' else -.5); k.grid([[p - d - V(0, bb - a, 0) * .7, p - d + V(0, bb - a, 0) * .7], [p + d - V(0, bb - a, 0) * .7, p + d + V(0, bb - a, 0) * .7]], 'dark', flip=n)
    for h0, h1, a, bb, ty, c in hol:
        p, n, d = at(c, a, .03); k.push(tr(p[0], p[1] + (.08 if ty == 'win' else 0), p[2], np.arctan2(n[0], n[2])))
        if ty == 'door': door(k, meta); step(k, y0) if T0.base == 'stone' else None; hood(k) if T0.base == 'stone' and T0.L < 18 else None
        if ty == 'win': window(k)
        W = (k.T[-1] @ np.r_[0, 0, 0, 1])[:3]; f = (k.T[-1] @ np.r_[0, 0, 1, 0])[:3]
        if k.d == 0: meta[ty + 's' if ty != 'gate' else 'doors'].append([*map(float, W), float(np.arctan2(f[0], f[2]))])
        k.pop()
def _hash(i, j, s): q = np.sin(np.asarray(i) * 127.1 + np.asarray(j) * 311.7 + s * 74.7) * 43758.5453; return q - np.floor(q)
def blades(k, C, h, n, r, lean=.45, w=.013, wet=.5, droop=None):
    """Grass tufts as bent blades. C: root points, h: height of each tuft."""
    m = len(C); a = R(0, 6.283, (m, n)); q = R(0, 1, (m, n)) ** .7 * r; H = np.asarray(h)[:, None] * R(.55, 1.15, (m, n)); D = np.stack([np.cos(a), a * 0, np.sin(a)], -1); S_ = np.stack([-np.sin(a), a * 0, np.cos(a)], -1); B0 = np.asarray(C)[:, None] + D * q[..., None]; l = (H * lean * R(.5, 1.6, (m, n)))[..., None]; w = w * R(.8, 1.6, (m, n))[..., None]
    M_ = B0 + D * l * .35 + UP_ * H[..., None] * .62; E_ = B0 + D * l + UP_ * H[..., None]; seg = [B0 - S_ * w, B0 + S_ * w, M_ - S_ * w * .8, M_ + S_ * w * .8, E_] if k.d == 0 else [B0 - S_ * w * 2.2, B0 + S_ * w * 2.2, E_]
    if droop is not None:   # hanging over the drip edge: out, then down
        O_ = nrm(D * .6 + droop); l = H[..., None] * .5; M_ = B0 + O_ * l * .8 + UP_ * H[..., None] * .12; E_ = B0 + O_ * l * 1.25 - UP_ * H[..., None] * .75; w = w * 1.1; seg = [B0 - S_ * w, B0 + S_ * w, M_ - S_ * w * .9, M_ + S_ * w * .9, E_] if k.d == 0 else [B0 - S_ * w * 2.4, B0 + S_ * w * 2.4, E_]
    P = np.stack(seg, 2).reshape(-1, 3); c = len(seg); N = np.repeat((UP_ + D * .35).reshape(-1, 3), c, 0); uv = np.tile([(0, 0), (.02, 0), (0, .12), (.02, .12), (.01, .2)] if c == 5 else [(0, 0), (.04, 0), (.02, .2)], (m * n, 1)) + np.repeat(R(0, 1, (m, 2)), n * c, 0)
    b0 = np.arange(m * n)[:, None] * c; F = np.concatenate([b0 + t for t in ([(0, 1, 3), (0, 3, 2), (2, 3, 4)] if c == 5 else [(0, 1, 2)])])
    k.add('turf', P, N, uv, np.stack([np.ones(len(P)), np.tile([.05, .05, .6, .6, 1.] if c == 5 else [.1, .1, 1.], m * n), np.full(len(P), wet), np.repeat(R(0, 1, m * n), c)], 1), F, P + UP_ * .12)
UP_ = V(0, 1, 0)
def growth(k, b, xs, top, und, sg, L2):
    """What lives on a turf roof: shaggy ridge, seeded clumps, leafy plants, and roots, bark and moss hanging at the drip edge."""
    hi = k.d == 0; at = lambda x, j: np.stack([np.interp(x, xs, top[:, j, i]) for i in range(3)], -1)
    n = int(b.L * (5 if hi else 2.6) * b.shag); x = R(-L2 + .2, L2 - .2, n); C = at(x, -2) + np.c_[x * 0, R(-.04, .02, n), R(0, .25, n) * sg]; g = .5 + .9 * np.clip(fbm(np.stack([x * .8, x * 0 + b.L, x * 0], -1), 2) + .35, 0, 1); blades(k, C, .4 * g + .08, 7 if hi else 5, .13)
    n = int(b.L * (6.4 if hi else 2.9) * b.shag); x = R(-L2 + .05, L2 - .05, n); C = at(x, 0) + V(0, -.03, 0); g = np.clip(fbm(np.stack([x * 1.1, x * 0 + sg, x * 0 + b.L], -1), 2) + .6, .15, 1.6); blades(k, C, .4 * g, 7 if hi else 5, .13, droop=V(0, 0, sg))
    n = int(b.L * (4.5 if hi else 1.5) * b.shag); x = R(-L2 + .3, L2 - .3, n); j = rngint(1, top.shape[1] - 3, n); C = np.array([[np.interp(x_, xs, top[:, j_, i]) for i in range(3)] for x_, j_ in zip(x, j)]).reshape(-1, 3); blades(k, C - V(0, .03, 0), R(.14, .5, n), 9 if hi else 5, .17)
    for x_ in R(-L2 + .5, L2 - .5, int(b.L * .55 * b.shag) if hi else 0):   # low leafy plants: docks and stonecrop
        c = at(x_, int(rngint(1, top.shape[1] - 2, 1)[0])); s_ = R(.12, .26); a0 = R(0, 6)
        for i in range(7): a = a0 + i * .9 + R(-.2, .2); d = V(np.cos(a), 0, np.sin(a)); t = V(-d[2], 0, d[0]); l = s_ * R(.7, 1.2); k.grid([[c + d * .02, c + d * l * .5 + t * l * .22 + UP_ * l * .5, c + d * l + UP_ * l * .32], [c + d * .021, c + d * l * .5 - t * l * .22 + UP_ * l * .5, c + d * l * 1.01 + UP_ * l * .32]], 'turf', damp=.8, flip=UP_, edge=.95)
    # birch bark laid under the sods, curling out below the eave in torn sheets
    x = -L2 + .1
    while x < L2 - .3:
        w = R(.35, .9) if hi else R(.7, 1.4); d = R(.05, .17); a, c = [V(*[np.interp(q, xs, und[:, i]) for i in range(3)]) + V(0, .1, 0) for q in (x, min(x + w, L2))]; o = V(0, 0, sg)
        if R() < .7: k.grid([[a, a + o * .1 - UP_ * d * R(.5, 1), a + o * .13 - UP_ * d * R(1, 1.6)], [c, c + o * .1 - UP_ * d * R(.5, 1), c + o * .13 - UP_ * d * R(1, 1.6)]], 'pale', flip=o, damp=.45, rnd=R())
        x += w * R(.8, 1.05)
    n = int(b.L * (4.5 if hi else 1.6) * b.shag)
    for x_ in R(-L2 + .1, L2 - .1, n):   # roots and moss dripping from the cut edge
        c = V(*[np.interp(x_, xs, (top[:, 0, i] + und[:, i]) / 2) for i in range(3)]) + V(0, -.05, .07 * sg); l = R(.1, .38) * (1 if hi else 1.25); q = R(-.05, .05); w = R(.008, .02) * (1 if hi else 2); k.grid([[c + V(-w, 0, 0), c + V(q - w * .7, -l * .6, .02 * sg)], [c + V(w, 0, 0), c + V(q + w * .7, -l * .6, .02 * sg)], [c + V(w, 0, 0), c + V(q * 1.4, -l, .01 * sg)]][:2], 'turf', flip=V(0, .2, sg), damp=1., edge=np.array([[.15, .5]]))
def rngint(a, c, n): return np.floor(R(a, c, n)).astype(int)
def body(k, b, meta):
    lod = k.d; L2 = b.L / 2; nx = {0: int(b.L / .17), 1: int(b.L / .5), 2: 4}[lod] + 1; arc = float(np.hypot(b.hw, b.H - b.E)) * 1.12; nc = max(6, int(round(arc / .62))); nt = 5 if lod == 2 else nc * (3 if lod == 0 else 2) + 1
    # three rows a course near, two farther off: lap, body and the step down onto the course below
    row = np.array([.04, .5, .97] if lod == 0 else [.05, .95]); xs = np.linspace(-L2, L2, nx); ts = np.linspace(0, 1, nt) if lod == 2 else np.r_[((np.arange(nc)[:, None] + row) / nc).ravel(), 1.]; ts[0] = 0; X, T = np.meshgrid(xs, ts, indexing='ij'); W2 = L2 - b.over; F = b.F
    n = max(2, int(round((b.L - .5) / b.rib)) + 1); rx = np.linspace(-L2 + .12, L2 - .12, n)
    def lump(x, y, z, a=.11): return a * fbm(np.stack([x * .55 + b.L, y * .55, z * .55], -1), 3) + a * .75 * fbm(np.stack([x * 2.3, y * 2.3 + b.L, z * 2.3], -1), 2)
    def spots(L, x, t, sg): return sum((np.exp(-(((x - x0) / w) ** 2 + ((t - t0) / h) ** 2) ** 2) for x0, t0, w, h, s_ in L if s_ == sg), x * 0.)
    def sods(x, t, sg):
        """Relief of an old turf roof: it has sagged between the ribs and grown together, so a course shows only here and there and never as an even band."""
        P3 = lambda a_, b_, s_: np.stack([x * a_ + b_, t * s_, x * 0 + sg * 3.7 + b_ * .31], -1); q = np.clip(t * nc + .85 * fbm(P3(.75, b.L, 2.2), 3) * np.clip(np.minimum(t, 1 - t) * 8, 0, 1), 0, nc - .001); c = np.minimum(np.floor(q), nc - 1); f = q - c; p = x * 1.5 + .5 * (c % 2); i = np.floor(p); r = _hash(i, c, sg * 3 + int(b.L * 10)); fx = np.minimum(p - i, 1 - p + i) * .667
        tie = np.min(np.abs(x[..., None] - rx - .1 * sg), -1); hold = np.clip(tie / .5, 0, 1); wear = np.clip(spots(b.worn, x, t, sg), 0, 1); gr = np.exp(-(fx / .07) ** 2) if lod == 0 else 0; heavy = .8 + .4 * _hash(c, c * 0, sg + b.L)
        show = np.clip(fbm(P3(.55, b.L + 40, 3.), 3) * 2.6 + .3, 0, 1); slip = (r > .95) * hold; lap = (1 - f) * .13 * heavy * show * (1 - .6 * wear)   # where a course still shows, it lies thick over the head of the one below
        belly = hold * hold * np.sin(np.pi * np.clip(t * 1.15, 0, 1)) * (.09 + .07 * np.sin(x * 1.7 + sg + b.L))
        o = lap + .03 - belly * .8 + (r - .5) * .06 * (.3 + .7 * hold) - gr * .05 * (.5 + r) * show - .11 * wear - .07 * slip + .07 * np.clip(spots(b.fresh, x, t, sg), 0, 1)
        return np.maximum(o, -.17), np.clip(wear + .7 * slip + .25 * gr * show + .5 * show * np.clip(f * 1.6 - .75, 0, 1), 0, 1), .5 + (r - .5) * (.35 + .65 * show)
    for sg in (1, -1):
        z, y = b.prof(X, T)
        if lod < 2: so, wear, rr = sods(X, T, sg)
        else: so, wear, rr = 0., np.clip(spots(b.worn, X, T, sg), 0, 1), X * 0 + .5
        o = lump(X, y, z * sg, .11 if lod == 2 else .15) * np.minimum(1, 6 * (1 - T) + .4) + so
        if lod < 2: o = o * np.minimum(1, 9 * (1 - T) + .3); rag = np.exp(-T * 17) * (.42 * fbm(np.stack([X * 1.15, X * 0 + sg, X * 0 + b.L], -1), 2) + .26 * fbm(np.stack([X * 5.3, X * 0 + sg, X * 0], -1), 2) - .05)   # the drip edge is never cut straight
        else: rag = 0.
        z, y = b.prof(X, T, o + .02); y = y + rag * 1.3; z = z - rag * .5
        top = np.stack([X, y, z * sg], -1); nrmref = np.stack([X * 0, np.full_like(X, .5), np.full_like(X, sg)], -1); eu = np.clip(1 - np.minimum(np.minimum(T * 4, 1), (L2 - np.abs(X)) * 1.8), 0, 1); new = np.clip(spots(b.fresh, X, T, sg), 0, 1)
        k.grid(top, 'turf', uv=np.stack([X / 2 + int(b.L) % 3 / 3, T * nc / 4], -1), damp=lambda P: .75 - eu * .5, flip=nrmref, edge=np.clip(.5 + np.maximum(eu * (.3 if lod < 2 else .1), new * .5) - wear * .5 + (rr - .5) * .5 * (lod < 2), 0, 1))
        U = np.linspace(0, 1, 6 if lod == 0 else nt if lod == 2 else 5); XU, TU = np.meshgrid(xs, U, indexing='ij'); z2, y2 = b.prof(XU, TU, -.24 - .16 * np.exp(-TU * 9) * (1 + .5 * np.sin(XU * 1.9 + b.L))); und = np.stack([XU, y2, z2 * sg], -1); s_ = 2 if lod == 0 else 1; k.grid(und[sorted({*range(0, nx, s_), nx - 1})], 'tar', flip=-nrmref[:1, :1], rnd=.3)
        ed = np.stack([top[:, 0], (top[:, 0] + und[:, 0]) / 2 + V(0, -.05, .09 * sg), und[:, 0]], 1); k.grid(ed, 'soil', damp=.3, flip=V(0, -.2, sg))
        for e, dr in ((0, -1), (-1, 1)): zu, yu = b.prof(X[e], T[e], -.24 - .16 * np.exp(-T[e] * 9) * (1 + .5 * np.sin(X[e] * 1.9 + b.L))); ue = np.stack([X[e], yu, zu * sg], -1); g = np.stack([top[e], (top[e] + ue) / 2 + V(dr * .05, 0, 0), ue], 1); k.grid(g, 'soil', damp=.3, flip=V(dr, 0, 0))
        if lod < 2: growth(k, b, xs, top, und[:, 0], sg, L2)
        # eave log pegged against the turf, wall plate, rafter tails
        ex = np.linspace(-L2 - .15, L2 + .15, max(5, nx // 6)); ez, ey = b.prof(ex, ex * 0 + .02, .05)
        k.tube(np.stack([ex, ey - (.1 if lod < 2 else .2) + .02 * np.sin(ex * 1.7), ez * sg + .05 * sg], 1), np.interp(ex, [-L2, L2], [.085, .065]), 'pale', 9, damp=.35)
        if lod < 2:
            for x in np.arange(-W2 + .3, W2, .72):
                x += R(-.05, .05); a, c = b.prof(x, 0.); d, e = b.prof(x, .16, -.32); k.beam([(x, e, d * sg), (x, c - .22, (a - .3) * sg), (x, c - .42, (a + .1) * sg)], V(1, 0, 0), .09, .1, 'wood')
    # ridge beam: pale, sagging, sweeping up past the gables
    if not b.noridge:
        ex = L2 + min(b.prow, .42); x = np.linspace(-ex, ex, 33 if lod == 0 else 13 if lod == 1 else 5); y = b.F + b.E + b.crest(np.clip(x, -L2, L2)) + .1 + np.clip(np.abs(x) - L2 + .4, 0, 9) ** 1.7 * .06; r = np.interp(np.abs(x), [0, L2, ex], [.3, .27, .21])
        if lod == 2: y = y - .05; r = r * 1.15   # sits down into the coarser turf
        k.beam(np.stack([x, y, x * 0], 1), V(0, 1, 0), r, r * (.95 if lod < 2 else 1.25), 'pale', c=.05, damp=.25, rnd=.4)
        if lod < 2:
            for e in (-1, 1): k.coil((e * (L2 + .16), float(np.interp(e * (L2 + .16), x, y)), 0), V(1, .05 * e, 0), .24, 4, .016)
        if b.L > 3:
            for e in (-1, 1): bellframe(k, e * (L2 - .1), float(np.interp(e * (L2 - .1), x, y)) + .1, 0, 1.15 if b.L > 15 else .95)
    # ribs
    meta['ribs'] = meta.get('ribs') or [float(q) for q in rx]
    for i, x in enumerate(rx):
        end = i in (0, n - 1); big = 1.25 if end else 1
        for sg in (1, -1):
            xo = x + .1 * sg; t = np.linspace(.05, 1, 12); z, y = b.prof(np.full(12, x), t, .13); w = float(b.w(x)); d = nrm(V(0, y[-1] - y[-2], z[-1] - z[-2])); e0 = V(xo, y[-1], z[-1]); ext = .95 * big
            foot = [V(xo, -.25, w + .55), V(xo, F * .5 + .3, w + .5), V(xo, F + b.E * .55, w + .36)] if b.base == 'stone' else [V(xo, F - .35, w - .2), V(xo, F + .3, w + .3), V(xo, F + b.E * .5, w + .33)]
            P = foot + [V(xo, yy, zz) for yy, zz in zip(y, z)] + [e0 + d * .13]
            if lod == 2: z, y = b.prof(np.full(nt, x), ts, .2); P = np.array([foot[0], foot[2]] + [V(xo, yy, zz) for yy, zz in zip(y, z)]) * V(1, 1, sg)
            else: P = smooth(P, {0: 26, 1: 13}[lod]) * V(1, 1, sg)
            up = np.gradient(P, axis=0); up = nrm(np.cross(up, V(1, 0, 0))) * sg; s = np.linspace(0, 1, len(P))
            wd = np.interp(s, [0, .3, .8, 1], [.24, .2, .17, .15]) * big; k.beam(P, up if lod < 2 else -up, wd * (.8 if lod < 2 else 1.35), wd * 1.15, 'pale', c=.035, damp=lambda Q: .55 - Q[:, 1] * .4, rnd=R(.2, .7), back=lod < 2 or end, caps=lod < 2)
            if b.base == 'stone' and lod < 2: k.stone((xo, .0, sg * (w + .55)), (.62, .5, .62), 'stone', R(0, 3), n=5, damp=.5)
        if lod == 0: z, y = b.prof(x, 1., .16); k.coil((x, float(y) + .06, 0), V(1, 0, 0), .22 * big, 5, .017)
        if lod < 2 and not end:
            for sg in (1, -1): z, y = b.prof(x, .1, .12); k.coil((x + .1 * sg, float(y), sg * float(z)), V(0, 1, .2), .135, 3, .012)
    # walls
    hw = lambda x: float(b.w(x)) - .4; y0 = F; yt = F + b.E + .1
    fr = b.op.get('front', []); bk = b.op.get('back', []); li = b.op.get('left', []); ri = b.op.get('right', []); g0, g1 = hw(-W2), hw(W2)
    if not b.open_front: run(k, lambda s: (-W2 + s, hw(-W2 + s)), 2 * W2, y0, lambda s: yt, fr, meta, b)
    run(k, lambda s: (W2 - s, -hw(W2 - s)), 2 * W2, y0, lambda s: yt, bk, meta, b)
    run(k, lambda s: (W2, g1 - s), 2 * g1, y0, lambda s: yt if lod == 2 else b.ytop(W2, g1 - s, -.2), ri, meta, b)
    run(k, lambda s: (-W2, -g0 + s), 2 * g0, y0, lambda s: yt if lod == 2 else b.ytop(-W2, -g0 + s, -.2), li, meta, b)
    for e in (-1, 1): gable(k, b, e, W2, hw, yt)
    for q in b.patch: roofpatch(k, b, *q)
    for sg in (1, -1):   # sills, plates and posts
        x = np.linspace(-W2 - .1, W2 + .1, 9 if lod < 2 else 4); k.beam(np.stack([x, x * 0 + F - .06, [sg * (hw(q) + .03) for q in x]], 1), V(0, 1, 0), .24, .22, 'wood', damp=.6, rnd=.2)
        if not (b.open_front and sg == 1): k.beam(np.stack([x, x * 0 + yt - .2, [sg * (hw(q) + .06) for q in x]], 1), V(0, 1, 0), .1, .16, 'wood', rnd=.3)
        e = sg * W2; g = hw(e); k.beam([(e, F - .06, -g - .15), (e, F - .06, g + .15)], V(0, 1, 0), .24, .22, 'wood', damp=.6, rnd=.25)
        k.beam([(e + sg * .07, yt + .12, -g + .1), (e + sg * .08, yt + .16, 0), (e + sg * .07, yt + .12, g - .1)], V(0, 1, 0), .14, .2, 'pale', damp=.2)
        if False:
            zz = np.linspace(-1, 1, 7); gy = yt + (b.H - b.E) * .52; gw = (g + .3) * .42; k.beam(np.stack([zz * 0 + e + sg * .08, gy + .1 * (1 - zz ** 2), zz * gw], 1), V(0, 1, 0), .12, .15, 'pale')
            k.beam([(e + sg * .08, yt + .2, 0), (e + sg * .08, gy + .1, 0)], V(sg, 0, 0), .14, .1, 'pale')
        for z in (-g, g): k.beam([(e, F - .1, z), (e, yt, z)], V(1, 0, 0), .22, .22, 'wood', c=.02, damp=lambda P: .6 - P[:, 1] * .4, rnd=.3)
    if b.open_front:
        for x in np.linspace(-W2, W2, max(3, int(b.L / 2.4) + 1)): k.beam([(x, F - .1, hw(x)), (x + .02, F + 1.2, hw(x) + .02), (x, yt, hw(x))], V(0, 0, 1), .22, .22, 'pale', c=.03, damp=lambda P: .5 - P[:, 1] * .4)
        k.beam([(-W2 - .2, yt - .06, hw(W2) + .05), (0, yt - .08, hw(0) + .02), (W2 + .2, yt - .06, hw(W2) + .05)], V(0, 1, 0), .2, .24, 'pale')
    k.grid([[(-W2, F - .02, -hw(-W2)), (-W2, F - .02, hw(-W2))], [(0, F - .02, -hw(0)), (0, F - .02, hw(0))], [(W2, F - .02, -hw(W2)), (W2, F - .02, hw(W2))]], 'tar', rnd=.6)
    if b.base == 'stone':
        per = [(x, sg * (hw(x) - .0), 0, x) for sg in (1, -1) for x in np.arange(-W2, W2 + .1, .52 if lod < 2 else 2.)] + [(e, z, np.pi / 2, z) for e in (-W2, W2) for z in np.arange(-hw(e) + .3, hw(e), .52 if lod < 2 else 2.)]
        ln = .56 if lod < 2 else 2.45
        for x, z, yw, _ in per:
            h = F - .16; o = nrm(V(x if yw else 0, 0, 0 if yw else z))
            k.stone(V(x, h / 2 + .02, z) + o * R(.0, .05) + V(R(-.04, .04) * (yw == 0), R(-.02, .02) if lod < 2 else -.12, 0), (ln * R(.85, 1.1), h * R(.9, 1.05) + (.3 if lod == 2 else 0), R(.4, .5)), 'stone', yw + R(-.08, .08), n=4, k=4.5, damp=.6)
            if lod == 0: k.stone(V(x, -.22, z) + o * R(.07, .16) + V(.2 * (yw == 0), 0, .2 * (yw != 0)), (ln * R(1., 1.3), .6, R(.5, .7)), 'stone', yw + R(-.15, .15), n=4, k=4, damp=.75)
    else:
        dk = b.__dict__.get('deck', 1.5); xs = np.linspace(-W2 + .1, W2 - .1, max(2, int(b.L / 2.6) + 1))
        for z in (-hw(0) + .1, 0, hw(0) - .05, hw(0) + dk):
            for x in xs:
                a = V(x + R(-.08, .08), -2.6, z + R(-.08, .08)); c = V(x, F - .1, z); q = np.linspace(0, 1, 5)[:, None]; k.tube(a + (c - a) * q + np.c_[R(-1, 1, 5), q[:, 0] * 0, R(-1, 1, 5)] * .022, .12 * np.linspace(1.12, .92, 5), 'wood', 9, damp=.7, rnd=.35)
            k.beam([(-W2 - .2, F - .24, z), (0, F - .25, z), (W2 + .2, F - .24, z)], V(0, 1, 0), .16, .2, 'wood', damp=.5)
        if lod < 2:
            for x0, x1 in zip(xs[:-1], xs[1:]): k.board((x0, -.3, hw(0) + dk + .1), (x1, F - .3, hw(0) + dk + .1), V(0, 0, 1), .1, .07, 'wood', damp=.6); k.board((x1, -.3, -hw(0) - .02), (x0, F - .3, -hw(0) - .02), V(0, 0, 1), .1, .07, 'wood', damp=.6)
        x = -W2 - .2
        while x < W2 + .2:
            bw = R(.18, .27) if lod < 2 else 1.; k.board((x + bw / 2, F - .11 + R(-.01, .01), hw(0) - .3), (x + bw / 2, F - .11 + R(-.012, .012), hw(0) + dk + .25 + R(-.06, .08)), V(0, 1, 0), bw - .014, .05, 'wood', seg=2, bow=.01, damp=.45, rnd=R(0, 1)); x += bw
        for x in xs: k.beam([(x, F - .5, hw(0) + dk + .12), (x + R(-.03, .03), F + .95, hw(0) + dk + .14)], V(0, 0, 1), .11, .11, 'pale', c=.02) if abs(x) > .75 or len(xs) < 3 else None
        for x0, x1 in zip(xs[:-1], xs[1:]):
            if min(abs(x0), abs(x1)) > .75 or x0 * x1 > 0: k.rope((x0, F + .85, hw(0) + dk + .14), (x1, F + .85, hw(0) + dk + .14), .12, .018); k.rope((x0, F + .45, hw(0) + dk + .14), (x1, F + .45, hw(0) + dk + .14), .1, .014)
        ns = int(np.ceil((F + .9) / .24))
        for sx in (-.55, .55): k.beam([(sx, F - .15, hw(0) + dk + .2), (sx, F - .15 - ns * .24, hw(0) + dk + .2 + ns * .27)], V(0, 1, 0), .07, .22, 'wood', damp=.6)
        for i in range(ns): k.board((-.62, F - .12 - (i + 1) * .24, hw(0) + dk + .3 + i * .27 + .1), (.62, F - .12 - (i + 1) * .24, hw(0) + dk + .3 + i * .27 + .1), V(0, 1, 0), .26, .045, 'wood', seg=1, damp=.5)
def rings(k, r, bronze=True):
    """Gable boss: the stepped section of a bell mould turned about +Z. The founder's mark of the Reach."""
    k.push(tr(tilt=np.pi / 2)); pr = [(0, .05), (r * .2, .06), (r * .24, .03), (r * .42, .03), (r * .46, .08), (r * .58, .08), (r * .62, .04), (r * .78, .04), (r * .82, .1), (r * .96, .1), (r, .06), (r, -.05)]
    k.lathe(pr, 'pale', 28, edge=[.5, .8, .5, .5, .9, .9, .5, .5, .9, .9, .8, .5], damp=.2, rnd=.6)
    if bronze: k.lathe([(0, .1), (r * .12, .095), (r * .2, .07), (r * .22, .03)], 'bronze', 16, edge=[.8, .8, .9, .5])
    k.pop()
def bellframe(k, x, y, z=0, s=1., yaw=np.pi / 2):
    """Gable end of the Reach: two short posts, a bowed yoke and one small bell."""
    k.push(tr(x, y, z, yaw, s)); n = 9 if k.d == 0 else 5 if k.d == 1 else 3
    for sg in (-1, 1): k.beam([(sg * .34, -.45, 0), (sg * .27, .3, 0), (sg * .25, .82, 0)], V(0, 0, 1), [.14, .11, .1], [.15, .12, .1], 'pale', c=.02, damp=.25, rnd=.5)
    q = np.linspace(-1, 1, n); k.beam(np.stack([q * .44, .92 - .13 * q * q, q * 0], 1), V(0, 1, 0), np.interp(np.abs(q), [0, 1], [.15, .11]), np.interp(np.abs(q), [0, 1], [.17, .09]), 'pale', c=.025, damp=.2, rnd=.55)
    if k.d < 2:
        k.tube([(0, .86, 0), (0, .72, 0)], .014, 'iron', 5); k.lathe([(0, .73), (.07, .72), (.1, .66), (.115, .52), (.14, .4), (.185, .32), (.18, .3), (.13, .36)], 'bronze', 18, edge=[.7, .7, .5, .5, .6, 1, .9, .5], damp=.25); k.tube([(0, .5, 0), (0, .25, 0)], .022, 'iron', 6); k.beam([(-.3, .12, 0), (.3, .12, 0)], V(0, 1, 0), .06, .08, 'pale', c=.012)
    k.pop()
def castmark(k, r):
    """The wardens' cast ring: two raised bronze rings and a boss, plainly concentric."""
    k.push(tr(tilt=np.pi / 2))
    for q, w in ((r, .075), (r * .56, .055)): k.lathe([(q - w * r / .4, -.02), (q - w * r / .8, .07), (q + w * r / .8, .07), (q + w * r / .4, -.02)], 'bronze', 32, edge=[.4, .95, .95, .4], damp=.2)
    k.lathe([(0, .1), (r * .16, .08), (r * .24, -.02)], 'bronze', 16, edge=[.8, .9, .5]); k.pop()
def tally(k, a, b, out, n=9, h=.1):
    """Flood tally: notches cut along a board, every fifth one longer."""
    a, b = V(*a), V(*b); d = nrm(b - a); up = np.cross(out, d)
    for i in range(n): c = a + (b - a) * (i + .5) / n; q = h * (1.7 if i % 5 == 4 else 1); k.beam([c - up * q / 2, c + up * q / 2], out, .022, .02, 'dark', c=.003)
def gable(k, b, e, W2, hw, yt):
    """Everything proud of the gable boards: verge boards, herringbone upper planking, battens, flood rail and founder's boss."""
    x = e * W2; g = hw(x); o = V(e, 0, 0); pk = b.ytop(x, 0, -.32); lod = k.d
    t = np.linspace(.04, 1, 12 if lod == 0 else 6)
    for sg in (1, -1):
        z, y = b.prof(np.full(len(t), x), t, -.36); P = np.stack([z * 0 + x + e * .16, y, z * sg], 1); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), o)) * sg, .08, .24, 'pale', c=.015, damp=.2, rnd=.45)
    if lod == 2:   # far model: one boarded sheet that follows the arch, with the post and the founder's boss kept
        z, y = b.prof(np.full(5, x), np.linspace(.05, 1, 5), -.24); y = np.maximum(y, yt - .1); k.grid(np.stack([np.stack([y * 0 + x, y, z * q], 1) for q in (-1, 0, 1)], 1), 'wood', flip=o, rnd=.8)
        k.beam([(x + e * .15, yt + .1, 0), (x + e * .16, pk - .05, 0)], o, .17, .09, 'pale', caps=False)
        if b.boss and pk - yt > 1.5: r = min(.46, (pk - yt) * .17); a = np.arange(8) * np.pi / 4; c = V(x + e * .3, yt + (pk - yt) * .46, 0); P = np.r_[[c], c + np.c_[a * 0 - e * .04, np.sin(a) * r, np.cos(a) * r]]; k.add('pale', P, np.repeat(o[None], 9, 0), P[:, [2, 1]], np.tile([1, .5, .2, .6], (9, 1)), [(0, i + 1, (i + 1) % 8 + 1) for i in range(8)])
        return
    ytop = lambda z: b.ytop(x, z, -.34); y = yt + .25; i = 0
    while y < pk + g * .55:
        for sg in (1, -1):
            zz = np.linspace(.03, g + .3, 40); yy = y - .55 * zz; ok = np.array([yy[j] < ytop(zz[j]) - .02 and yy[j] > yt + .2 for j in range(40)])
            if ok.sum() > 2:
                j = np.flatnonzero(ok); a, c = j[0], j[-1]; q = e * (.06 + (i % 2) * .045 + R(0, .012)); k.board((x + q, yy[a], sg * zz[a]), (x + q, yy[c], sg * zz[c]), o, .238 if i % 2 else .262, .042, 'wood', seg=1, bow=.008, damp=.1, rnd=R(.45, 1))
        y += .25; i += 1
    k.beam([(x + e * .15, yt + .1, 0), (x + e * .16, pk - .05, 0)], o, .15, .09, 'pale', c=.02)
    if b.boss and pk - yt > 1.5: k.push(tr(x + e * .2, yt + (pk - yt) * .46, 0, e * np.pi / 2)); rings(k, min(.46, (pk - yt) * .17)); k.pop()
    ops = b.op.get('right' if e > 0 else 'left', []); hol = [(c - (.85 if ty == 'door' else 1.35 if ty == 'gate' else .8), c + (.85 if ty == 'door' else 1.35 if ty == 'gate' else .8)) for ty, c, *_ in ops]
    s = .55
    while s < 2 * g - .3:   # battens over the lower boards
        if not any(a < s < c for a, c in hol): z = (g - s) * e; k.beam([(x + e * .1, b.F + .02, z), (x + e * .11 + R(-.01, .01), yt + .05, z + R(-.02, .02))], o, .085, .06, 'pale', c=.012, damp=lambda P: .6 - (P[:, 1] - b.F) * .5, rnd=R(.3, 1))
        s += R(.62, .8)
    if lod == 0: tally(k, (x + e * .19, yt + .14, -g * .62), (x + e * .19, yt + .14, g * .62), o, 17)
def roofpatch(k, b, x, t, w=1.4, l=1.3, sg=1):
    """Slip repaired with planks: boards along the ridge direction pinned by two battens."""
    n = max(3, int(l / .22)); dt = l / (b.H - b.E + 1.2)
    if k.d == 2: return
    for i in range(n):
        q = t + dt * i / n; z, y = b.prof(np.array([x - w / 2, x + w / 2]), np.full(2, q), .13); z2, y2 = b.prof(x, q, .6); up = nrm(V(0, float(y2) - y.mean(), float(z2) - z.mean())); j = R(-.12, .12)
        k.board((x - w / 2 + j, y[0], sg * z[0]), (x + w / 2 + j, y[1], sg * z[1]), up * V(1, 1, sg), .24, .035, 'tar', seg=1, bow=.01, damp=.5, rnd=R(.3, 1))
    for u in (-.33, .33):
        q = np.linspace(t - .04, t + dt, 5); z, y = b.prof(np.full(5, x + u * w), q, .18); P = np.stack([z * 0 + x + u * w, y, z * sg], 1); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), V(1, 0, 0))) * sg, .09, .05, 'pale', c=.01)
def lean(k, b, x0, x1, depth=2., sg=1, h0=2., h1=1.35, wall=True):
    """Open lean-to against a long wall: plank roof on crooked posts, some boards newer than others."""
    zw = float(b.w((x0 + x1) / 2)) - .35; F = b.F; up = nrm(V(0, depth, (h0 - h1) * sg)); x = x0 - .15
    while x < x1 + .1:
        w = R(.2, .3) if k.d < 2 else .8; k.board((x + w / 2, F + h0 + .06 + R(0, .03), sg * zw), (x + w / 2 + R(-.03, .03), F + h1 - .06 + R(-.03, .03), sg * (zw + depth + R(.1, .3))), up, w + .03, .035, 'tar', seg=2, bow=.03, damp=.45, rnd=R(.2, 1)); x += w
    for y, z in ((h0 - .06, zw + .06), (h1 - .02, zw + depth)): k.beam([(x0 - .3, F + y, sg * z), ((x0 + x1) / 2, F + y - .05, sg * z), (x1 + .3, F + y, sg * z)], V(0, 1, 0), .14, .15, 'pale', c=.02)
    for x in np.linspace(x0, x1, max(2, int((x1 - x0) / 2) + 1)): j = R(-.08, .08); k.beam([(x, -.35, sg * (zw + depth)), (x + j, F * .5 + .6, sg * (zw + depth + .03)), (x, F + h1 - .06, sg * (zw + depth))], V(1, 0, 0), .16, .16, 'pale', c=.025, damp=lambda P: .6 - P[:, 1] * .4); k.stone((x, 0, sg * (zw + depth)), (.5, .35, .5), 'stone', R(0, 3), damp=.6)
    if wall and k.d < 2:
        for z in np.arange(zw + .1, zw + depth, .27): k.board((x0, -.1, sg * z), (x0, F + np.interp(z, [zw, zw + depth], [h0, h1]) - .12, sg * z), V(-1, 0, 0), .26, .032, 'tar', seg=1, damp=lambda P: .7 - P[:, 1] * .4, rnd=R(0, 1))
        for r in range(4):
            for j in range(int((x1 - x0) * 3.2)): xx = x0 + .35 + j * .3 + (r % 2) * .15; k.tube([(xx, .12 + r * .24, sg * (zw + .15)), (xx, .12 + r * .24, sg * (zw + .95 + R(0, .15)))], R(.1, .14), 'wood', 7, rnd=R()) if xx < x1 - .1 else None
def bellhouse(k, r, F, E, H, meta, ops):
    """Round house under a turf roof with the outline of a hung bell, ribs meeting through a bronze crown ring."""
    lod = k.d; A = {0: 72, 1: 30, 2: 14}[lod]; nc = 10; nt = {0: 31, 1: 21, 2: 6}[lod]; row = np.array([.04, .5, .97] if lod == 0 else [.05, .95]); t = np.linspace(0, 1, nt) if lod == 2 else np.r_[((np.arange(nc)[:, None] + row) / nc).ravel(), 1.]; t[0] = 0
    def pr(t, off=0):
        t = np.asarray(t, float); y = F + E - .3 + (H - E + .3) * np.interp(t, [0, .12, .3, .55, .78, .92, 1], [0, .06, .22, .55, .84, .965, 1.]); q = np.interp(t, [0, .12, .3, .55, .78, .92, 1], [r + .95, r + .45, r * .84, r * .62, r * .47, r * .28, .12]); dy, dq = np.gradient(y), np.gradient(q); n = np.hypot(dy, dq) + 1e-9; return q + dy / n * off, y - dq / n * off
    def surf(off, nz=0): f = t * nc - np.floor(t * nc); q, y = pr(t, off + ((1 - f) * .05 if nz and lod < 2 else 0) * np.minimum(1, 5 * (1 - t))); a = np.linspace(0, 2 * np.pi, A + 1); W = 0 if not nz else nz * fbm(np.stack([np.cos(a)[None] * 2.2 + q[:, None] * 0, y[:, None] * .9 + a[None] * 0, np.sin(a)[None] * 2.2 + q[:, None] * 0], -1), 3); W = W if not nz else W * np.minimum(1, 6 * (1 - t))[:, None]; W = np.concatenate([W[:, :-1], W[:, :1]], 1) if nz else 0; qq = q[:, None] + W; rg = np.exp(-t * 16)[:, None] * (.3 * np.sin(a * 5 + 1.3) * np.sin(a * 3) + .14 * np.sin(a * 23) * np.sin(a * 13 + 2))[None] * .55 if nz and lod < 2 else 0; return np.stack([qq * np.cos(a), np.repeat(y[:, None], A + 1, 1) + W * .3 + rg, qq * np.sin(a)], -1)
    top = surf(.06, .26); out = top * V(1, 0, 1) + V(0, 1.5, 0); ja = np.linspace(0, 1, A + 1)[None]; hc = np.floor(t * nc)[:, None]; sod = _hash(np.floor(ja * 27 * (1 - .5 * t[:, None])), hc, r); head = np.clip((t * nc - np.floor(t * nc)) * 1.6 - .75, 0, 1)[:, None] * (lod < 2); k.grid(top, 'turf', uv=np.stack([np.repeat(ja * 9, nt, 0), np.repeat(t[:, None] * nc / 4, A + 1, 1)], -1), damp=.6, flip=out, edge=np.clip(np.clip(1 - t * 4, 0, 1)[:, None] * .3 * (lod < 2) + .5 + (sod - .5) * .5 * (lod < 2) - head * .15, 0, 1), closed=True); und = surf(-.26); k.grid(und, 'tar', flip=-out, rnd=.3, closed=True)
    k.grid(np.stack([top[0], (top[0] + und[0]) / 2 + V(0, -.06, 0), und[0]], 0), 'soil', damp=.35, flip=(top[0] * V(1, 0, 1))[None], closed=True)
    nr = 9
    for i in range(nr):
        a = (i + .5) / nr * 2 * np.pi + np.pi / 2; o = V(np.cos(a), 0, np.sin(a)); q, y = pr(np.linspace(.03, 1, 14), .13); P = [o * (r + 1.0) + V(0, -.3, 0), o * (r + 1.05) + V(0, F + E * .4, 0)] + [o * qq + V(0, yy, 0) for qq, yy in zip(q, y)] + [o * .04 + V(0, y[-1] + .1, 0)]
        P = smooth(P, {0: 26, 1: 12, 2: 7}[lod]); side = V(-o[2], 0, o[0]); up = nrm(np.cross(side, np.gradient(P, axis=0))); s = np.linspace(0, 1, len(P)); wd = np.interp(s, [0, .3, .8, 1], [.24, .19, .13, .1]); k.beam(P, up if lod < 2 else -up, wd * (.85 if lod < 2 else 1.3), wd * 1.1, 'pale', c=.03, damp=lambda Q: .55 - Q[:, 1] * .3, rnd=R(.2, .7), back=lod < 2, caps=lod < 2)
        if lod < 2: k.stone(o * (r + 1.0), (.6, .45, .6), 'stone', R(0, 3), n=5, damp=.5)
    bellframe(k, 0, float(pr(np.array([.98, .99, 1.]), 0)[1][2]) + .3, 0, 1.25, 0)
    cy = float(pr(np.array([.9, .95, 1.]), 0)[1][1]); k.lathe([(.62, cy - .1), (.68, cy - .02), (.68, cy + .1), (.6, cy + .16), (.52, cy + .1)], 'bronze', 24, edge=[.6, .9, .9, .9, .5]); k.lathe([(1.5, cy - 1.3), (1.56, cy - 1.24), (1.5, cy - 1.18)], 'rope', 28)
    C = 2 * np.pi * r; run(k, lambda s: (r * np.sin(s / r - np.pi), r * np.cos(s / r - np.pi)), C, F, lambda s: F + E + .1, [(ty, C / 2 + a * r, *q) for ty, a, *q in ops], meta, Body(6, r))
    a = np.linspace(0, 2 * np.pi, 25); k.tube(np.stack([np.cos(a) * (r + .08), a * 0 + F + E - .12, np.sin(a) * (r + .08)], 1), .075, 'pale', 6); k.lathe([(0, F - .02), (r, F - .02)], 'tar', 24, rnd=.6)
    n = int(C / (.56 if lod < 2 else 1.6))
    for i in range(n):
        a = i / n * 2 * np.pi; o = V(np.cos(a), 0, np.sin(a)); k.stone(o * (r + .02) + V(0, F / 2 - .06, 0), (C / n * 1.02, F, .46), 'stone', np.pi / 2 - a, n=4, k=4.5, damp=.6)
        if lod == 0: k.stone(o * (r + .16) + V(0, -.2, 0), (C / n * 1.2, .55, .6), 'stone', np.pi / 2 - a, n=4, k=4, damp=.75)
def hood(k, d=.75):
    """Short plank hood over a door, in the door's own frame."""
    for sx in (-1, 1): k.beam([(sx * .78, 1.75, .06), (sx * .78, 2.12, d * .55), (sx * .78, 2.24, d)], V(1, 0, 0), .08, .09, 'pale', c=.015)
    for i in range(4 if k.d < 2 else 1): w = 1 if k.d < 2 else 4; q = (i + w / 2) / 4; k.board((-.98 + R(-.04, .04), 2.62 - q * .4 + R(0, .015), q * d), (.98 + R(-.04, .04), 2.62 - q * .4 + R(0, .015), q * d), nrm(V(0, d, .4)), d / 4 * w + .05, .03, 'tar', seg=1, damp=.4, rnd=R(.3, 1))
    k.board((-.9, 2.2, d - .02), (.9, 2.2, d - .02), V(0, 0, 1), .13, .04, 'pale', seg=1); tally(k, (-.6, 2.2, d + .02), (.6, 2.2, d + .02), V(0, 0, 1), 11, .06) if k.d == 0 else None
def chimney(k, x, z, y0, y1, meta, w=.9):
    y = y0
    while y < y1:
        h = R(.17, .25) if k.d < 2 else .8; tw = w * np.interp(y, [y0, y1], [1.15, .92]); q = [(-1, 0), (0, -1), (1, 0), (0, 1)]
        for a, c in q:
            for j in ((-.25, .25) if k.d < 2 else (0,)):
                l = tw * (.52 if k.d < 2 else 1); k.stone((x + a * tw * .38 + (c != 0) * j * tw * .98, y + h / 2, z + c * tw * .38 + (a != 0) * j * tw * .98), (l if c else .3, h * 1.04, l if a else .3), 'stone', R(-.06, .06), n=3, k=6, rough=.07, damp=.35)
        y += h
    k.stone((x, y + .03, z), (w * 1.2, .12, w * 1.2), 'stone', n=5, k=9, damp=.4, fn=None); k.grid([[(x - .22, y + .095, z - .22), (x - .22, y + .095, z + .22)], [(x + .22, y + .095, z - .22), (x + .22, y + .095, z + .22)]], 'dark')
    for a in (-1, 1): k.stone((x + a * w * .4, y + .22, z), (.22, .3, w * .9), 'stone', n=3, damp=.3)
    k.stone((x, y + .42, z), (w * 1.15, .1, w * 1.05), 'stone', R(-.1, .1), n=5, k=8, damp=.5, rough=.05)
    if k.d == 0: meta['smoke'].append([x, y + .35, z])
def louvre(k, b, meta):
    y = b.F + b.H - .1; w = .6
    for sx in (-1, 1):
        for sz in (-1, 1): k.beam([(sx * w, y - .5, sz * .42), (sx * w, y + .8, sz * .42)], V(1, 0, 0), .1, .1, 'pale')
        if k.d < 2:
            for i in range(5): k.board((-w, y - .05 + i * .16, sx * .43), (w, y - .05 + i * .16, sx * .43), nrm(V(0, .8, sx * .6)), .15, .02, 'tar', seg=1); k.board((sx * w, y - .05 + i * .16, -.42), (sx * w, y - .05 + i * .16, .42), nrm(V(sx * .6, .8, 0)), .15, .02, 'tar', seg=1)
    c = Body(1.9, .75, F=y + .68, E=0, H=.62, sag=.05, rib=9, over=.2, prow=.35); X, T = np.meshgrid(np.linspace(-.95, .95, 8 if k.d < 2 else 3), np.linspace(0, 1, 7 if k.d < 2 else 4), indexing='ij')
    for sg in (1, -1):
        for o, m, f in ((.06, 'turf', 1), (-.03, 'tar', -1)): z, yy = c.prof(X, T, o); k.grid(np.stack([X, yy, z * sg], -1), m, damp=.6, flip=V(0, f, sg * f))
        z, yy = c.prof(X[:, 0], X[:, 0] * 0, .06); z2, y2 = c.prof(X[:, 0], X[:, 0] * 0, -.03); k.grid(np.stack([np.stack([X[:, 0], yy, z * sg], -1), np.stack([X[:, 0], y2, z2 * sg], -1)], 1), 'soil', flip=V(0, 0, sg))
    k.beam([(-1.12, y + 1.34, 0), (-.8, y + 1.35, 0), (0, y + 1.33, 0), (.8, y + 1.35, 0), (1.12, y + 1.34, 0)], V(0, 1, 0), [.1, .12, .13, .12, .1], .12, 'pale')
    if k.d == 0: meta['smoke'].append([0, y + .7, 0])
def porch(k, b, x, depth=1.7):
    """Small rib-and-turf canopy over a gable door; local frame at the wall, facing +Z."""
    for z in (.35, depth):
        for sx in (-1, 1): k.beam(smooth([(sx * 1.12, -b.F - .2, z), (sx * 1.2, .8, z), (sx * 1.05, 1.9, z), (sx * .5, 2.75, z), (sx * .2, 3.0, z + .04 * sx), (0, 3.06, z + .04 * sx)], 16 if k.d == 0 else 7), V(0, 0, 1), np.linspace(.17, .08, 16 if k.d == 0 else 7), .15, 'pale', c=.03, damp=lambda P: .5 - P[:, 1] * .4)
    Z, T = np.meshgrid(np.linspace(-.1, depth + .3, 9 if k.d < 2 else 2), np.linspace(0, 1, 9 if k.d < 2 else 5), indexing='ij')
    for sx in (-1, 1):
        px, py = 1.36 * (1 - (.3 * T + .7 * T ** 1.8)), 1.75 + 1.3 * T; o = .05 * fbm(np.stack([px * 2, py * 2, Z * 2], -1), 2); top = np.stack([sx * (px + .1 + o), py + .12 + o, Z], -1); bot = np.stack([sx * (px - .03), py - .04, Z], -1); f = V(sx, .7, 0)
        k.grid(top, 'turf', damp=.6, flip=f); k.grid(bot, 'tar', flip=-f); k.grid(np.stack([top[:, 0], bot[:, 0]], 1), 'soil', flip=V(sx, -.3, 0)); k.grid(np.stack([top[-1], bot[-1]], 1), 'soil', flip=V(0, 0, 1))
def T_(x, y, z, yaw): return tr(x, y, z, yaw)
def make(name):
    lods = []; meta = dict(doors=[], wins=[], smoke=[], box=[], h=0)
    for d in range(3):
        B.seed(sum(map(ord, name)) * 7); k = B.Kit(d)
        if name == 'hall':
            b = Body(19, 4.6, F=.7, E=2.7, H=7.6, dips=((-4.6, .22, 1.5),), worn=((-1.6, .45, 1.6, .22, 1), (6.2, .6, 1.3, .2, 1), (3, .4, 2., .3, -1)), fresh=((2.6, .55, 1.2, .2, 1), (-6, .4, 1.4, .3, -1)), sag=.95, lop=.12, patch=((-5.2, .3, 1.6, 1.5), (4.1, .18, 1.3, 1.)), rib=2.6, prow=1.5, op=dict(front=[('win', 3.2, .95), ('win', 14.8, .95), ('door', 9)], back=[('win', 4, .95), ('win', 13, .95)], right=[('door', 3.72)], left=[('win', 2.4, .95), ('win', 5, .95)])); body(k, b, meta); louvre(k, b, meta)
            k.push(tr(0, .7, 4.3)); porch(k, b, 0); k.pop(); k.push(tr(9.1, .7, 0, np.pi / 2)); porch(k, b, 0, 1.9); k.pop(); bx = [[0, 0, 9.2, 4.4]]
        elif name == 'long':
            b = Body(13, 3.5, F=.5, E=2.15, H=5.5, dips=((2., .2, 1.),), worn=((-.6, .5, 1.5, .24, 1), (2.6, .3, 1.2, .2, -1)), fresh=((3.9, .35, 1., .2, 1),), sag=.8, lop=-.22, patch=((-3.7, .22, 1.5, 1.2),), rib=2.45, prow=1., op=dict(front=[('win', 2.2, .9), ('door', 6), ('win', 9.8, .9)], back=[('win', 4, .9), ('win', 9, .9)], right=[('win', 2.6, .95)])); body(k, b, meta); chimney(k, 3.2, -.9, 4.3, 6.7, meta); bx = [[0, 0, 6.1, 3.3]]
        elif name == 'hall_low':   # a long, low, tired hall: gable porch, plank aisle down one side, sods worn thin
            b = Body(16.5, 3.6, F=.42, E=2., H=5., sag=1.05, lop=.3, dips=((-3.4, .3, 1.3),), patch=((-5.9, .2, 1.8, 1.5), (4.6, .3, 1.3, 1.1, -1)), worn=((-3.6, .5, 2.1, .3, 1), (3.6, .72, 1.7, .2, 1), (1., .35, 2.4, .3, -1)), fresh=((6., .4, .9, .22, 1), (-6, .5, 1., .25, -1)), rib=2.7, prow=1.2, shag=.8, op=dict(front=[('win', 2.4, .85), ('win', 12.8, .85)], back=[('win', 5, .85), ('win', 11, .85)], right=[('door', 2.81)], left=[('win', 2.7, .9)])); body(k, b, meta)
            lean(k, b, -3.4, 3.2, 2.2, 1, 1.95, 1.25); k.push(tr(7.85, .42, 0, np.pi / 2)); porch(k, b, 0, 1.8); k.pop(); chimney(k, -4.6, .7, 3.6, 6., meta, .85); meta['out'] = 3.2; bx = [[0, 0, 7.9, 3.4], [-.1, 3.9, 3.5, 1.2]]
        elif name == 'hall_tall':   # short and steep, newly turfed: porch on the long side, wood store against the back
            b = Body(10.2, 3.7, wall='lap', F=.65, E=2.75, H=7.5, sag=.38, lop=-.1, dips=((2.2, .12, .9),), patch=((-3.1, .2, 1.2, 1.2),), worn=((3.4, .25, .9, .18, 1),), fresh=((0., .5, 1.6, .3, 1), (-2.4, .4, 1.3, .3, -1)), rib=1.95, prow=1.3, shag=1.25, op=dict(front=[('door', 4.55), ('win', 1.5, 1.), ('win', 7.6, 1.)], back=[('win', 7.4, 1.)], right=[('win', 2.9, 1.)], left=[('win', 2.9, 1.)])); body(k, b, meta); louvre(k, b, meta)
            k.push(tr(0, .65, 3.38)); porch(k, b, 0, 1.6); k.pop(); lean(k, b, -3.9, .6, 1.9, -1, 2.3, 1.5); meta['out'] = 3.; bx = [[0, 0, 4.7, 3.5], [-1.6, -4., 2.4, 1.]]
        elif name == 'ell':
            b = Body(10.5, 3.2, F=.6, E=2.2, H=5.2, dips=((-1.2, .18, 1.),), worn=((1., .5, 1.3, .25, 1), (-1, .4, 1.4, .25, -1)), sag=.62, lop=.2, patch=((3.4, .2, 1.4, 1.3), (-2.2, .3, 1.2, 1., -1)), rib=2.3, op=dict(front=[('win', 7.9, .9)], back=[('win', 3, .9), ('win', 7, .9)], right=[('win', 2.4, .9)])); body(k, b, meta)
            k.push(tr(-2.6, 0, 3.1, -np.pi / 2)); w = Body(7.2, 2.5, wall='lap', F=.6, E=2.1, H=4.5, sag=.3, rib=2.2, op=dict(right=[('door', 1.93)], front=[('win', 4.6, .9)], back=[('win', 2., .9)])); body(k, w, meta); k.pop(); chimney(k, 2.4, .7, 4., 6.3, meta, .8); bx = [[0, 0, 5, 3], [-2.6, 3.2, 2.3, 3.4]]
        elif name == 'stilt':
            b = Body(8.4, 2.9, wall='lap', F=1.55, E=2.1, H=5., worn=((2., .55, 1., .22, 1), (0, .4, 1.2, .25, -1)), sag=.55, lop=.2, patch=((-1., .2, 1.3, 1.1),), rib=2.1, base='stilt', op=dict(front=[('door', 3.65), ('win', 6., .9), ('win', 1.4, .9)], back=[('win', 3.6, .9)], left=[('win', 2., .9)])); body(k, b, meta); louvre(k, b, meta); bx = [[0, 0, 4, 2.7]]
        elif name == 'ringhall':   # the ringers' hall at Marrow: one end still roofed and lit, the other down to its ribs since the flood
            b = Body(9.4, 3.8, F=1.4, E=2.5, H=6.9, wall='lap', base='stilt', sag=.7, lop=.35, rib=1.9, prow=1.1, shag=1.3, dips=((2.6, .4, 1.2),), patch=((-2.6, .2, 1.5, 1.4), (1.2, .35, 1.4, 1.1)), worn=((3., .5, 1.5, .35, 1), (2.6, .4, 1.6, .3, -1)), op=dict(front=[('door', 4.), ('win', 1.7, .95), ('win', 6.6, .95)], back=[('win', 3., .95)], left=[('win', 2.8, 1.)])); k.push(tr(-3.4)); body(k, b, meta); louvre(k, b, meta)
            for i, x in enumerate((6.3, 8.2, 10.1, 12.)):   # what is left of the far bays
                for sg in (1, -1):
                    cut = (1., 1., 1., .62)[i] if sg == 1 else (1., .72, 1., .34)[i]; t = np.linspace(.05, cut, 11); z, y = b.prof(np.full(11, 4.6), t, .1); lx = .16 * i * np.linspace(0, 1, 11) ** 2
                    P = [V(x, -2.4, b.hw - .1), V(x, b.F + .4, b.hw + .22), V(x, b.F + b.E * .6, b.hw + .28)] + [V(x + q, yy, zz) for q, yy, zz in zip(lx, y, z)]; P = smooth(P, {0: 24, 1: 12, 2: 7}[d]) * V(1, 1, sg); up = nrm(np.cross(np.gradient(P, axis=0), V(1, 0, 0))) * sg
                    k.beam(P, up if d < 2 else -up, np.linspace(.27, .16, len(P)), np.linspace(.3, .18, len(P)), 'pale', c=.035, damp=lambda Q: .8 - Q[:, 1] * .1, rnd=R(.2, .7), back=True, caps=True, jag=.1 if cut < 1 and d == 0 else 0)
            k.beam([(4.4, b.F + b.E + float(b.crest(4.4)) + .05, 0), (6.4, 6.55, 0), (8.6, 6.3, .05), (10.4, 5.75, .1)], UP_, .27, .25, 'pale', c=.04, damp=.4, rnd=.4)   # broken ridge
            for t, x0, x1, sg in ((.3, 4.4, 12.2, 1), (.62, 4.4, 9.4, 1), (.28, 4.4, 10.3, -1), (.55, 4.4, 7.2, -1)): z, y = b.prof(4.6, t, -.05); k.beam([(x0, float(y), sg * float(z)), ((x0 + x1) / 2, float(y) - .12, sg * float(z)), (x1, float(y) - R(.1, .5), sg * (float(z) + R(0, .2)))], UP_, .13, .13, 'wood', c=.015, damp=.5, rnd=R())
            for x0, x1, t0, t1, sg in ((4.5, 6.9, .02, .42, 1), (4.5, 5.9, .4, .86, 1), (4.5, 7.6, .0, .3, -1), (4.5, 5.7, .28, .8, -1), (8.3, 9.8, .02, .24, 1)):   # sods still holding on
                n = {0: (12, 9), 1: (6, 4), 2: (3, 2)}[d]; X, T = np.meshgrid(np.linspace(x0, x1, n[0]), np.linspace(t0, t1, n[1]), indexing='ij'); rg = fbm(np.stack([X * 1.3, T * 5 + sg, X * 0], -1), 3); z, y = b.prof(X * 0 + 4.6, np.clip(T + .16 * rg, 0, 1), .1); X = X + .7 * fbm(np.stack([T * 6, T * 0 + x1, T * 0], -1), 3) * (X > (x0 + x1) / 2); W = np.stack([X, y, z * sg], -1); lo = W - UP_ * .2
                k.grid(W, 'turf', uv=np.stack([X / 2, T * 2.5], -1), damp=.7, flip=V(0, 1, sg)); k.grid(lo, 'tar', flip=V(0, -1, -sg))
                for e0, e1, o in ((W[-1], lo[-1], V(1, 0, 0)), (W[:, 0], lo[:, 0], V(0, -.3, sg))): k.grid(np.stack([e0, e1 - UP_ * (R(0, .2, len(e0))[:, None] if d == 0 else .1)], 1), 'soil', flip=o)
            for x in (4.9, 6.3, 8.2, 10.1): k.beam([(x, b.F - .2, -b.hw + .3), (x, b.F - .22, 0), (x, b.F - .2 - (x > 9) * .7, b.hw - .3)], UP_, .16, .2, 'wood', damp=.6)
            q = 0
            for i in range(26 if d < 2 else 7):   # floor and wall boards, with gaps where the river helped itself
                w = 1 if d < 2 else 3.7; z = -b.hw + .4 + i * .27 * w
                if R() > .22: k.board((4.6, b.F - .06, z), (R(6.2, 10.6), b.F - .06 - R(0, .15), z), UP_, .25 * w, .05, 'wood', seg=2, damp=.55, rnd=R())
            for sg in (1, -1):
                for i in range(9 if d < 2 else 3):
                    w = 1 if d < 2 else 3; x1 = (9.9, 9.7, 8.1, 8.3, 7.9, 6.2, 6.4, 5.8, 5.3)[int(i * w)]; k.board((4.6, b.F + .1 + i * .25 * w, sg * (b.hw - .28)), (x1 + R(-.3, .3), b.F + .1 + i * .25 * w - R(0, .1), sg * (b.hw - .28)), V(0, 0, sg), .26 * w, .04, 'tar', seg=2, damp=.5, rnd=R(0, 1))
            k.pop(); bx = [[-3.4, 0, 4.7, 3.7], [5.4, 3.5, 4.4, .3], [5.4, -3.5, 4.4, .3]]; meta['doors'] = []
        elif name == 'smoke':
            b = Body(5.2, 2.35, wall='lap', F=.5, E=2.3, H=6.3, sag=.18, bow=.05, rib=1.6, prow=.8, op=dict(front=[('door', 2.05)], right=[('win', 1.8, 1.9)])); body(k, b, meta); louvre(k, b, meta); bx = [[0, 0, 2.4, 2.2]]
        elif name == 'byre':
            b = Body(10, 3.1, F=.3, E=2.35, H=4.9, dips=((-2.4, .24, 1.2),), worn=((-1., .62, 1.5, .24, 1), (3.4, .2, 1., .15, 1), (0, .45, 1.8, .3, -1)), fresh=((.8, .3, 1., .2, 1),), sag=.7, lop=.15, patch=((-1.2, .16, 1.7, 1.6), (2.3, .4, 1.2, .9)), rib=2.35, open_front=True, op=dict(left=[('win', 2.2, .95)])); body(k, b, meta); bx = [[0, -2.4, 4.6, .4], [-4.5, 0, .3, 2.6], [4.5, 0, .3, 2.6]]
            if d == 0: meta['doors'].append([0, .3, 2.9, 0])
        elif name == 'hut':
            b = Body(6.4, 2.6, F=.45, E=2.05, H=4.4, dips=((-1., .12, .8),), worn=((1.6, .55, .9, .22, 1), (-1, .4, 1., .25, -1)), sag=.4, lop=-.2, patch=((.1, .25, 1.1, 1.),), rib=1.95, op=dict(front=[('door', 1.65), ('win', 3.9, .9)], left=[('win', 2., .9)])); body(k, b, meta); chimney(k, 1.6, -.6, 3.4, 5.4, meta, .7); bx = [[0, 0, 2.9, 2.4]]
        elif name == 'boat':
            b = Body(9, 2.9, F=1.0, E=2.5, H=5.3, sag=.4, rib=2.1, base='stilt', op=dict(right=[('gate', 2.1)], front=[('door', 2.4), ('win', 5.2, .95)], back=[('win', 4, .95)])); body(k, b, meta); bx = [[0, 0, 4.3, 2.7]]
        elif name == 'round': b = Body(6, 3.1, F=.5, E=2.05, H=6.1); bellhouse(k, 3.1, .5, 2.05, 6.1, meta, [('door', 0), ('win', 1.25, .9), ('win', -1.3, .9), ('win', 2.7, .9)]); bx = [[0, 0, 2.9, 2.9]]; meta['smoke'] = [[0, 6.9, 0]]; meta['ribs'] = [0]
        elif name == 'lean':
            b = Body(9, 2.9, F=.5, wall='lap', E=2.3, H=5.3, dips=((-1.6, .2, 1.),), worn=((.6, .6, 1.2, .24, 1),), fresh=((-1., .3, .9, .2, 1),), sag=.6, lop=.25, rib=2.15, patch=((-2.6, .2, 1.3, 1.2),), op=dict(front=[('door', 2.1), ('win', 3.9, .9)], back=[('win', 5.6, .9)], left=[('win', 2.3, .9)])); body(k, b, meta); lean(k, b, .9, 4.1, 2.1); lean(k, b, -3.6, .2, 1.7, -1, 1.9, 1.2); chimney(k, 2.7, -.7, 4., 6.2, meta, .75); bx = [[0, 0, 4.1, 2.7], [2.5, 3.2, 1.8, 1.1], [-1.7, -3.1, 2.1, .9]]
        elif name == 'twin':
            b = Body(8.4, 3.3, F=.6, E=2.5, H=6.1, worn=((-1.8, .55, 1.2, .25, 1), (1, .4, 1.4, .25, -1)), fresh=((2.8, .4, .8, .2, 1),), sag=.5, lop=-.15, rib=2.2, prow=1.1, patch=((1.4, .2, 1.4, 1.4),), op=dict(front=[('door', 3.7), ('win', 6., 1.)], left=[('win', 2.6, 1.)], back=[('win', 3, 1.)])); body(k, b, meta)
            k.push(tr(6.5, 0, -.75, .13)); w = Body(6.6, 2.5, F=.4, E=1.9, H=4.1, dips=((-.8, .15, .8),), worn=((-1.4, .5, 1., .25, 1),), sag=.45, lop=.3, rib=2.1, patch=((.6, .22, 1.5, 1.2),), op=dict(front=[('win', 3.4, .85)], right=[('win', 1.9, .85)])); body(k, w, meta); k.pop(); chimney(k, 1.9, -.8, 4.8, 7.1, meta, .85); bx = [[0, 0, 4, 3.1], [6.4, -.75, 3.1, 2.3]]
        meta['box'] = bx; meta['h'] = b.F + b.H + 1; lods.append(k)
    B.dump(name, lods, OUT, meta)
ALL = 'ringhall hall hall_low hall_tall long ell stilt smoke byre hut boat round lean twin'.split()
if __name__ == '__main__':
    with Pool(3) as p: p.map(make, sys.argv[1:] or ALL, chunksize=1)
