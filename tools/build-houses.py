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
    def __init__(b, L, hw, F=.55, E=2.2, H=5.6, sag=.3, bow=.1, rib=2.3, base='stone', op=None, open_front=False, over=.55, louvre=False, prow=.9, noridge=False):
        b.__dict__.update(locals()); b.op = op or {}
    def w(b, x): return b.hw * (1 - b.bow * (2 * np.asarray(x) / b.L) ** 2)
    def prof(b, x, t, off=0):
        x = np.asarray(x, float); t = np.asarray(t, float); u = 2 * x / b.L; w = b.w(x); q = .15 * t + .85 * np.abs(t) ** 1.9; h = b.H - b.E + b.sag * (u * u - .35)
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
    for y in (.4, 1.5):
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
    k.beam([(0, 0, .0), (0, h, .0)], V(0, 0, 1), .035, .04, 'wood', c=.005); k.beam([(-w / 2, h * .52, .0), (w / 2, h * .52, .0)], V(0, 0, 1), .035, .04, 'wood', c=.005)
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
            else: k.beam([A, C], n, bw + .02, .06, 'tar', damp=dmp, rnd=rn)
        s += bw
    ss = np.linspace(0, S, max(3, int(S / 1.2)))
    if k.d < 2:
        for a, c in zip(ss[:-1], ss[1:]):   # dark lining seals the gaps between boards
            p, n, _ = at(a, y0 - .1, -.03); q, _, _ = at(c, y0 - .1, -.03); m = [min(ytop(a), ytop(c)), ] ; hit = [h for h in hol if h[0] < c and h[1] > a]
            if not hit: k.grid([[p, p + V(0, m[0] - y0 + .1, 0)], [q, q + V(0, m[0] - y0 + .1, 0)]], 'dark', flip=n)
        for h0, h1, a, bb, ty, c in hol:
            p, n, d = at(c, (a + bb) / 2, -.12 if ty != 'gate' else -.5); k.grid([[p - d - V(0, bb - a, 0) * .7, p - d + V(0, bb - a, 0) * .7], [p + d - V(0, bb - a, 0) * .7, p + d + V(0, bb - a, 0) * .7]], 'dark', flip=n)
    for h0, h1, a, bb, ty, c in hol:
        p, n, d = at(c, a, .03); k.push(tr(p[0], p[1] + (.08 if ty == 'win' else 0), p[2], np.arctan2(n[0], n[2])))
        if ty == 'door': door(k, meta); step(k, y0) if T0.base == 'stone' else None
        if ty == 'win': window(k)
        W = (k.T[-1] @ np.r_[0, 0, 0, 1])[:3]; f = (k.T[-1] @ np.r_[0, 0, 1, 0])[:3]
        if k.d == 0: meta[ty + 's' if ty != 'gate' else 'doors'].append([*map(float, W), float(np.arctan2(f[0], f[2]))])
        k.pop()
def body(k, b, meta):
    lod = k.d; L2 = b.L / 2; nx = {0: int(b.L / .3), 1: int(b.L / .9), 2: 4}[lod] + 1; nt = {0: 20, 1: 9, 2: 5}[lod]
    xs = np.linspace(-L2, L2, nx); ts = np.linspace(0, 1, nt); X, T = np.meshgrid(xs, ts, indexing='ij'); W2 = L2 - b.over; F = b.F
    def lump(x, y, z, a=.11): return a * fbm(np.stack([x * .55 + b.L, y * .55, z * .55], -1), 3) + a * .4 * fbm(np.stack([x * 2.3, y * 2.3 + b.L, z * 2.3], -1), 2)
    for sg in (1, -1):
        if b.noridge and False: continue
        z, y = b.prof(X, T); o = lump(X, y, z * sg) * np.minimum(1, 6 * (1 - T) + .4); z, y = b.prof(X, T, o + .02); y = y - .1 * np.exp(-T * 14) * 0
        top = np.stack([X, y, z * sg], -1); nrmref = np.stack([X * 0, np.full_like(X, .5), np.full_like(X, sg)], -1); eu = np.clip(1 - np.minimum(np.minimum(T * 4, 1), (L2 - np.abs(X)) * 1.8), 0, 1)
        k.grid(top, 'turf', damp=lambda P: .75 - eu * .5, flip=nrmref, edge=.5 + eu * .5)
        z2, y2 = b.prof(X, T, -.24); und = np.stack([X, y2, z2 * sg], -1); k.grid(und, 'tar', flip=-nrmref, rnd=.3)
        ed = np.stack([top[:, 0], (top[:, 0] + und[:, 0]) / 2 + V(0, -.03, .05 * sg), und[:, 0]], 1); k.grid(ed, 'soil', damp=.3, flip=V(0, -.2, sg))
        for e, dr in ((0, -1), (-1, 1)): g = np.stack([top[e], (top[e] + und[e]) / 2 + V(dr * .05, 0, 0), und[e]], 1); k.grid(g, 'soil', damp=.3, flip=V(dr, 0, 0))
        # eave log pegged against the turf, wall plate, rafter tails
        ex = np.linspace(-L2 - .15, L2 + .15, max(3, nx // 3)); ez, ey = b.prof(ex, ex * 0 + .02, .05)
        k.tube(np.stack([ex, ey - .1 + .02 * np.sin(ex * 1.7), ez * sg + .05 * sg], 1), np.interp(ex, [-L2, L2], [.085, .065]), 'pale', 9, damp=.35)
        if lod < 2:
            for x in np.arange(-W2 + .3, W2, .72):
                x += R(-.05, .05); a, c = b.prof(x, 0.); d, e = b.prof(x, .16, -.32); k.beam([(x, e, d * sg), (x, c - .22, (a - .3) * sg), (x, c - .42, (a + .1) * sg)], V(1, 0, 0), .09, .1, 'wood')
    # ridge beam: pale, sagging, sweeping up past the gables
    if not b.noridge:
        ex = L2 + b.prow; x = np.linspace(-ex, ex, 33 if lod == 0 else 13 if lod == 1 else 7); y = b.F + b.H + b.sag * ((2 * np.clip(np.abs(x), 0, L2) / b.L) ** 2 - .35) + .1 + np.clip(np.abs(x) - L2 + .4, 0, 9) ** 1.7 * .42; r = np.interp(np.abs(x), [0, L2, ex], [.3, .27, .1])
        k.beam(np.stack([x, y, x * 0], 1), V(0, 1, 0), r, r * .95, 'pale', c=.05, damp=.25, rnd=.4)
        if lod < 2:
            for e in (-1, 1): k.coil((e * (L2 + .28), y[-1] - .33, 0), V(1, .3 * e, 0), .19, 4, .016)
    # ribs
    n = max(2, int(round((b.L - .5) / b.rib)) + 1); rx = np.linspace(-L2 + .12, L2 - .12, n); meta['ribs'] = meta.get('ribs') or [float(q) for q in rx]
    for i, x in enumerate(rx):
        end = i in (0, n - 1); big = 1.25 if end else 1
        for sg in (1, -1):
            xo = x + .1 * sg; t = np.linspace(.05, 1, 12); z, y = b.prof(np.full(12, x), t, .13); w = float(b.w(x)); d = nrm(V(0, y[-1] - y[-2], z[-1] - z[-2])); e0 = V(xo, y[-1], z[-1]); ext = .95 * big
            foot = [V(xo, -.25, w + .55), V(xo, F * .5 + .3, w + .5), V(xo, F + b.E * .55, w + .36)] if b.base == 'stone' else [V(xo, F - .35, w - .2), V(xo, F + .3, w + .3), V(xo, F + b.E * .5, w + .33)]
            P = foot + [V(xo, yy, zz) for yy, zz in zip(y, z)] + [e0 + d * ext * .45 + V(0, .05, 0), e0 + d * ext * .8 + V(0, .22, 0), e0 + d * ext + V(0, .5, 0)]
            P = smooth(P, {0: 26, 1: 11, 2: 7}[lod]) * V(1, 1, sg); up = np.gradient(P, axis=0); up = nrm(np.cross(up, V(1, 0, 0))) * sg; s = np.linspace(0, 1, len(P))
            wd = np.interp(s, [0, .3, .8, 1], [.24, .2, .16, .05]) * big; k.beam(P, up, wd * .8, wd * 1.15, 'pale', c=.035, damp=lambda Q: .55 - Q[:, 1] * .4, rnd=R(.2, .7))
            if b.base == 'stone' and lod < 2: k.stone((xo, .0, sg * (w + .55)), (.62, .5, .62), 'stone', R(0, 3), n=5, damp=.5)
        if lod == 0: z, y = b.prof(x, 1., .16); k.coil((x, float(y) + .06, 0), V(1, 0, 0), .22 * big, 5, .017)
        if lod < 2 and not end:
            for sg in (1, -1): z, y = b.prof(x, .1, .12); k.coil((x + .1 * sg, float(y), sg * float(z)), V(0, 1, .2), .135, 3, .012)
    # walls
    hw = lambda x: float(b.w(x)) - .4; y0 = F; yt = F + b.E + .1
    fr = b.op.get('front', []); bk = b.op.get('back', []); li = b.op.get('left', []); ri = b.op.get('right', []); g0, g1 = hw(-W2), hw(W2)
    if not b.open_front: run(k, lambda s: (-W2 + s, hw(-W2 + s)), 2 * W2, y0, lambda s: yt, fr, meta, b)
    run(k, lambda s: (W2 - s, -hw(W2 - s)), 2 * W2, y0, lambda s: yt, bk, meta, b)
    run(k, lambda s: (W2, g1 - s), 2 * g1, y0, lambda s: b.ytop(W2, g1 - s, -.2), ri, meta, b)
    run(k, lambda s: (-W2, -g0 + s), 2 * g0, y0, lambda s: b.ytop(-W2, -g0 + s, -.2), li, meta, b)
    for sg in (1, -1):   # sills, plates and posts
        x = np.linspace(-W2 - .1, W2 + .1, 9 if lod < 2 else 4); k.beam(np.stack([x, x * 0 + F - .06, [sg * (hw(q) + .03) for q in x]], 1), V(0, 1, 0), .24, .22, 'wood', damp=.6, rnd=.2)
        if not (b.open_front and sg == 1): k.beam(np.stack([x, x * 0 + yt - .2, [sg * (hw(q) + .06) for q in x]], 1), V(0, 1, 0), .1, .16, 'wood', rnd=.3)
        e = sg * W2; g = hw(e); k.beam([(e, F - .06, -g - .15), (e, F - .06, g + .15)], V(0, 1, 0), .24, .22, 'wood', damp=.6, rnd=.25)
        k.beam([(e + sg * .07, yt + .12, -g + .1), (e + sg * .08, yt + .16, 0), (e + sg * .07, yt + .12, g - .1)], V(0, 1, 0), .14, .2, 'pale', damp=.2)
        if lod < 2 and b.H - b.E > 2.6:
            zz = np.linspace(-1, 1, 7); gy = yt + (b.H - b.E) * .52; gw = (g + .3) * .42; k.beam(np.stack([zz * 0 + e + sg * .08, gy + .1 * (1 - zz ** 2), zz * gw], 1), V(0, 1, 0), .12, .15, 'pale')
            k.beam([(e + sg * .08, yt + .2, 0), (e + sg * .08, gy + .1, 0)], V(sg, 0, 0), .14, .1, 'pale')
        for z in (-g, g): k.beam([(e, F - .1, z), (e, yt, z)], V(1, 0, 0), .22, .22, 'wood', c=.02, damp=lambda P: .6 - P[:, 1] * .4, rnd=.3)
    if b.open_front:
        for x in np.linspace(-W2, W2, max(3, int(b.L / 2.4) + 1)): k.beam([(x, F - .1, hw(x)), (x + .02, F + 1.2, hw(x) + .02), (x, yt, hw(x))], V(0, 0, 1), .22, .22, 'pale', c=.03, damp=lambda P: .5 - P[:, 1] * .4)
        k.beam([(-W2 - .2, yt - .06, hw(W2) + .05), (0, yt - .08, hw(0) + .02), (W2 + .2, yt - .06, hw(W2) + .05)], V(0, 1, 0), .2, .24, 'pale')
    k.grid([[(-W2, F - .02, -hw(-W2)), (-W2, F - .02, hw(-W2))], [(0, F - .02, -hw(0)), (0, F - .02, hw(0))], [(W2, F - .02, -hw(W2)), (W2, F - .02, hw(W2))]], 'tar', rnd=.6)
    if b.base == 'stone':
        per = [(x, sg * (hw(x) - .0), 0, x) for sg in (1, -1) for x in np.arange(-W2, W2 + .1, .52 if lod < 2 else 2.)] + [(e, z, np.pi / 2, z) for e in (-W2, W2) for z in np.arange(-hw(e) + .3, hw(e), .52 if lod < 2 else 2.)]
        ln = .56 if lod < 2 else 2.1
        for x, z, yw, _ in per:
            h = F - .16; o = nrm(V(x if yw else 0, 0, 0 if yw else z))
            k.stone(V(x, h / 2 + .02, z) + o * R(.0, .05) + V(R(-.04, .04) * (yw == 0), R(-.02, .02), 0), (ln * R(.85, 1.1), h * R(.9, 1.05), R(.4, .5)), 'stone', yw + R(-.08, .08), n=4, k=4.5, damp=.6)
            k.stone(V(x, -.22, z) + o * R(.07, .16) + V(.2 * (yw == 0), 0, .2 * (yw != 0)), (ln * R(1., 1.3), .6, R(.5, .7)), 'stone', yw + R(-.15, .15), n=4, k=4, damp=.75)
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
    c = Body(1.9, .75, F=y + .68, E=0, H=.62, sag=.05, rib=9, over=.2, prow=.35); X, T = np.meshgrid(np.linspace(-.95, .95, 8), np.linspace(0, 1, 7), indexing='ij')
    for sg in (1, -1):
        for o, m, f in ((.06, 'turf', 1), (-.03, 'tar', -1)): z, yy = c.prof(X, T, o); k.grid(np.stack([X, yy, z * sg], -1), m, damp=.6, flip=V(0, f, sg * f))
        z, yy = c.prof(X[:, 0], X[:, 0] * 0, .06); z2, y2 = c.prof(X[:, 0], X[:, 0] * 0, -.03); k.grid(np.stack([np.stack([X[:, 0], yy, z * sg], -1), np.stack([X[:, 0], y2, z2 * sg], -1)], 1), 'soil', flip=V(0, 0, sg))
    k.beam([(-1.35, y + 1.55, 0), (-.8, y + 1.36, 0), (0, y + 1.33, 0), (.8, y + 1.36, 0), (1.35, y + 1.55, 0)], V(0, 1, 0), [.06, .12, .13, .12, .06], .12, 'pale')
    if k.d == 0: meta['smoke'].append([0, y + .7, 0])
def porch(k, b, x, depth=1.7):
    """Small rib-and-turf canopy over a gable door; local frame at the wall, facing +Z."""
    for z in (.35, depth):
        for sx in (-1, 1): k.beam(smooth([(sx * 1.12, -b.F - .2, z), (sx * 1.2, .8, z), (sx * 1.05, 1.9, z), (sx * .5, 2.75, z), (-sx * .12, 3.1, z + .06 * sx), (-sx * .42, 3.5, z + .06 * sx)], 16 if k.d == 0 else 7), V(0, 0, 1), np.linspace(.17, .08, 16 if k.d == 0 else 7), .15, 'pale', c=.03, damp=lambda P: .5 - P[:, 1] * .4)
    Z, T = np.meshgrid(np.linspace(-.1, depth + .3, 9), np.linspace(0, 1, 9), indexing='ij')
    for sx in (-1, 1):
        px, py = 1.36 * (1 - (.3 * T + .7 * T ** 1.8)), 1.75 + 1.3 * T; o = .05 * fbm(np.stack([px * 2, py * 2, Z * 2], -1), 2); top = np.stack([sx * (px + .1 + o), py + .12 + o, Z], -1); bot = np.stack([sx * (px - .03), py - .04, Z], -1); f = V(sx, .7, 0)
        k.grid(top, 'turf', damp=.6, flip=f); k.grid(bot, 'tar', flip=-f); k.grid(np.stack([top[:, 0], bot[:, 0]], 1), 'soil', flip=V(sx, -.3, 0)); k.grid(np.stack([top[-1], bot[-1]], 1), 'soil', flip=V(0, 0, 1))
def T_(x, y, z, yaw): return tr(x, y, z, yaw)
def make(name):
    lods = []; meta = dict(doors=[], wins=[], smoke=[], box=[], h=0)
    for d in range(3):
        B.seed(sum(map(ord, name)) * 7); k = B.Kit(d)
        if name == 'hall':
            b = Body(19, 4.6, F=.7, E=2.7, H=7.6, sag=.75, rib=2.6, prow=1.5, op=dict(front=[('win', 3.2, .95), ('win', 14.8, .95), ('door', 9)], back=[('win', 4, .95), ('win', 13, .95)], right=[('door', 3.72)], left=[('win', 2.4, .95), ('win', 5, .95)])); body(k, b, meta); louvre(k, b, meta)
            k.push(tr(0, .7, 4.3)); porch(k, b, 0); k.pop(); k.push(tr(9.1, .7, 0, np.pi / 2)); porch(k, b, 0, 1.9); k.pop(); bx = [[0, 0, 9.2, 4.4]]
        elif name == 'long':
            b = Body(13, 3.5, F=.5, E=2.15, H=5.5, sag=.5, rib=2.45, prow=1., op=dict(front=[('win', 2.2, .9), ('door', 6), ('win', 9.8, .9)], back=[('win', 4, .9), ('win', 9, .9)], right=[('win', 2.6, .95)])); body(k, b, meta); chimney(k, 3.2, -.9, 4.3, 6.7, meta); bx = [[0, 0, 6.1, 3.3]]
        elif name == 'ell':
            b = Body(10.5, 3.2, F=.6, E=2.2, H=5.2, sag=.4, rib=2.3, op=dict(front=[('win', 7.9, .9)], back=[('win', 3, .9), ('win', 7, .9)], right=[('win', 2.4, .9)])); body(k, b, meta)
            k.push(tr(-2.6, 0, 3.1, -np.pi / 2)); w = Body(7.2, 2.5, F=.6, E=2.1, H=4.5, sag=.3, rib=2.2, op=dict(right=[('door', 1.93)], front=[('win', 4.6, .9)], back=[('win', 2., .9)])); body(k, w, meta); k.pop(); chimney(k, 2.4, .7, 4., 6.3, meta, .8); bx = [[0, 0, 5, 3], [-2.6, 3.2, 2.3, 3.4]]
        elif name == 'stilt':
            b = Body(8.4, 2.9, F=1.55, E=2.1, H=5., sag=.35, rib=2.1, base='stilt', op=dict(front=[('door', 3.65), ('win', 6., .9), ('win', 1.4, .9)], back=[('win', 3.6, .9)], left=[('win', 2., .9)])); body(k, b, meta); louvre(k, b, meta); bx = [[0, 0, 4, 2.7]]
        elif name == 'smoke':
            b = Body(5.2, 2.35, F=.5, E=2.3, H=6.3, sag=.18, bow=.05, rib=1.6, prow=.8, op=dict(front=[('door', 2.05)], right=[('win', 1.8, 1.9)])); body(k, b, meta); louvre(k, b, meta); bx = [[0, 0, 2.4, 2.2]]
        elif name == 'byre':
            b = Body(10, 3.1, F=.3, E=2.35, H=4.9, sag=.45, rib=2.35, open_front=True, op=dict(left=[('win', 2.2, .95)])); body(k, b, meta); bx = [[0, -2.4, 4.6, .4], [-4.5, 0, .3, 2.6], [4.5, 0, .3, 2.6]]
            if d == 0: meta['doors'].append([0, .3, 2.9, 0])
        elif name == 'hut':
            b = Body(6.4, 2.6, F=.45, E=2.05, H=4.4, sag=.22, rib=1.95, op=dict(front=[('door', 1.65), ('win', 3.9, .9)], left=[('win', 2., .9)])); body(k, b, meta); chimney(k, 1.6, -.6, 3.4, 5.4, meta, .7); bx = [[0, 0, 2.9, 2.4]]
        elif name == 'boat':
            b = Body(9, 2.9, F=1.0, E=2.5, H=5.3, sag=.4, rib=2.1, base='stilt', op=dict(right=[('gate', 2.1)], front=[('door', 2.4), ('win', 5.2, .95)], back=[('win', 4, .95)])); body(k, b, meta); bx = [[0, 0, 4.3, 2.7]]
        meta['box'] = bx; meta['h'] = b.F + b.H + 1; lods.append(k)
    B.dump(name, lods, OUT, meta)
ALL = 'hall long ell stilt smoke byre hut boat'.split()
if __name__ == '__main__':
    with Pool(3) as p: p.map(make, sys.argv[1:] or ALL, chunksize=1)
