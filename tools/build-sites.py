"""Pieces for the outlying places. Saltmarket: thorn-works, sail roofs and salt-block stores. Each place has its own section."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib; B = importlib.import_module('build-lib'); H = importlib.import_module('build-houses'); L_ = importlib.import_module('build-landmarks')
import numpy as np
from multiprocessing import Pool
V, R, nrm, tr, fbm, smooth = B.V, B.R, B.nrm, B.tr, B.fbm, H.smooth; UP = V(0, 1, 0); pi = np.pi
PIECES = {}
def piece(**o):
    def d(f): PIECES[f.__name__] = (f, o); return f
    return d
dampy = lambda a=.55, b=.35: (lambda P: a - P[..., 1] * b)
def pole(k, P, r, mat='pale', damp=.3): P = smooth(P, {0: 12, 1: 6, 2: 3}[k.d]); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), V(.13, .02, .99))), np.linspace(r, r * .72, len(P)) if np.isscalar(r) else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r), np.linspace(r, r * .72, len(P)) if np.isscalar(r) else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r), mat, c=.02, damp=damp, rnd=R(.2, .8))
def brushface(k, P00, P10, P01, P11, out, dens=26, rough=.13):
    """Packed blackthorn between four corners: a lumpy core with twigs standing out of it."""
    P00, P10, P01, P11 = map(lambda q: np.asarray(q, float), (P00, P10, P01, P11)); out = nrm(np.asarray(out, float)); w = np.linalg.norm(P10 - P00); h = np.linalg.norm(P01 - P00); nu, nv = {0: (int(w * 5), int(h * 6)), 1: (int(w * 1.6), int(h * 2)), 2: (2, 2)}[k.d]; nu, nv = max(nu, 2), max(nv, 2)
    a, b = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); f = lambda a, b: P00 * ((1 - a) * (1 - b))[..., None] + P10 * (a * (1 - b))[..., None] + P01 * ((1 - a) * b)[..., None] + P11 * (a * b)[..., None]
    S = f(a, b); ed = np.minimum(1, 8 * np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))); S = S + out * ((fbm(S * 1.4 + 7, 4) * rough * 1.6 + fbm(S * V(2, 9, 2), 2) * rough * .8) * ed)[..., None]; S = S - out * (np.clip(fbm(S * .9 + 31, 3) * 1.6 - .25, 0, .55) * .75 * ed)[..., None]; k.grid(S, 'brush', damp=.2, flip=out, rnd=R(.3, .7))
    T = nrm(P10 - P00)
    for i in range(int(w * h * (1.5 if k.d < 2 else .35))):   # whole stems that sprang loose: they break the outline
        u, v = R(0, 1), R(0, 1) ** .7; d = nrm(T * R(-1, 1) + out * R(.3, .9) + UP * R(-.5, .7)); l = R(.6, 1.5); p = P00 * (1 - u) * (1 - v) + P10 * u * (1 - v) + P01 * (1 - u) * v + P11 * u * v - out * .1; q = p + d * l; k.tube([p, p + d * l * .5 + UP * l * .1, q - UP * l * .12], np.array([.035, .024, .007]) * (1 if k.d < 2 else 1.8), 'brush', 5 if k.d == 0 else 3, rnd=R(.5, 1))
        for _ in range(4 if k.d == 0 else 0): t = R(.3, .95); a = p + d * l * t + UP * l * .1 * (1 - abs(2 * t - 1)); k.tube([a, a + nrm(d * .5 + V(R(-1, 1), R(-1, 1), R(-1, 1))) * R(.1, .3)], np.array([.012, .003]), 'brush', 4, rnd=R(.5, 1))
    if k.d == 2: return
    n = int(w * h * dens * (1.35 if k.d == 0 else .5)); u, v = R(0, 1, n), R(0, 1, n); T = nrm(P10 - P00); O = f(u, v)
    for i in range(n):
        d = nrm(T * R(-1, 1) * 1.1 + out * R(.35, 1.) + UP * R(-.75, .15)); l = R(.18, .48); p = O[i] - out * .04; k.tube([p, p + d * l * .55 + UP * .01, p + d * l - UP * R(0, .06)], np.array([.012, .009, .004]) * (1.15 if k.d == 0 else 1.9), 'brush', 4, rnd=R())
def crest(k, a, b, n, hi=1.1):
    """Thorn stems standing up out of the top of a wall."""
    a, b = V(*a), V(*b)
    for t in R(0, 1, {0: n, 1: n // 2, 2: n // 4}[k.d]): p = a + (b - a) * t + V(0, -.3, R(-.3, .3)); d = nrm(V(R(-.7, .7), 1, R(-.6, .6))); l = R(.35, hi) + .3; k.tube([p, p + d * l * .6, p + d * l + V(R(-.2, .2), -.08, R(-.2, .2))], np.array([.03, .02, .005]) * (1 if k.d < 2 else 1.8), 'brush', 4, rnd=R(.4, 1))
def patchwork(k, x, y, w, h, kind, zf):
    """A mend on the face of a thorn wall: planks, a withy hurdle or an old sail lashed over the hole."""
    P = lambda u, v, o=.22: V(x + u, y + v, zf(y + v) + o)
    if kind == 'planks':
        n = max(2, int(h / .3))
        for i in range(n if k.d < 2 else 2): v = (i + .5) / n * h if k.d < 2 else (i + .5) * h / 2; k.board(P(-w / 2 - R(0, .25), v + R(-.05, .05)), P(w / 2 + R(0, .25), v + R(-.05, .05)), V(0, .15, 1), (.26 if k.d < 2 else h / 2), .045, 'tar', seg=1, rnd=R())
        for s in (-1, 1): k.beam([P(s * w * .36, -.2, .28), P(s * w * .36, h + .2, .28)], V(0, 0, 1), .1, .06, 'pale', c=.01)
    elif kind == 'withy':
        n = {0: 15, 1: 8, 2: 4}[k.d]
        for i in range(n): v = (i + .5) / n * h; xs = np.linspace(-w / 2, w / 2, 9 if k.d == 0 else 3); k.tube([P(q, v, .24 + (.05 * (-1) ** (i + j) if k.d == 0 else 0)) for j, q in enumerate(xs)], .045 if k.d == 0 else h / n * .5, 'wood', 5 if k.d == 0 else 3, rnd=R())
        for q in np.linspace(-w / 2, w / 2, 5): k.tube([P(q, -.2, .24), P(q, h + .25, .24)], .035, 'pale', 5 if k.d == 0 else 3)
    else:
        n = {0: 11, 1: 5, 2: 2}[k.d]; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(0, 1, n), indexing='ij'); Q = np.stack([P(a * w / 2 * (1 - .08 * np.sin(b * pi)), b * h - .12 * (1 - a * a) * b, .3 + .07 * np.sin(a * 7 + b * 3)) for a, b in zip(u.ravel(), v.ravel())]).reshape(n, n, 3); k.grid(Q, 'sail', flip=V(0, 0, 1), rnd=R(.18, .5), uv=np.stack([u * w / 2, v * h], -1) / .9)
        def at(a, b):   # on the woven grid itself, so the paint never sinks through a fold
            i, j = (a + 1) / 2 * (n - 1), b * (n - 1); i0, j0 = min(int(i), n - 2), min(int(j), n - 2); f, g = i - i0, j - j0; return Q[i0, j0] * (1 - f) * (1 - g) + Q[i0 + 1, j0] * f * (1 - g) + Q[i0, j0 + 1] * (1 - f) * g + Q[i0 + 1, j0 + 1] * f * g + V(0, 0, .02)
        def stroke(L, q):   # the traders' balance, painted on every sail they give the wall
            L = np.array(L, float); g_ = np.gradient(L, axis=0); n_ = np.stack([-g_[:, 1], g_[:, 0]], 1); n_ /= np.linalg.norm(n_, axis=1)[:, None] + 1e-9; k.grid([[at(*(p_ - e_ * q)), at(*(p_ + e_ * q))] for p_, e_ in zip(L, n_)], 'sail', flip=V(0, 0, 1), rnd=.7)
        stroke([(x_, .7 - .03 * abs(x_)) for x_ in np.linspace(-.6, .6, 9)], .026); stroke([(0, y_) for y_ in np.linspace(.22, .8, 6)], .03); stroke([(-.22, .21), (0, .21), (.22, .21)], .02)
        for x_ in (-.55, .55): stroke([(x_ + np.cos(q) * .2, .42 - np.sin(q) * .1) for q in np.linspace(0, pi, 9)], .024); stroke([(x_ - .2, .42), (x_, .66)], .01); stroke([(x_ + .2, .42), (x_, .66)], .01)
        for a in (-1, 1):
            for b in (0, 1): k.rope(P(a * w / 2, b * h, .3), P(a * (w / 2 + .5), b * h + .35, .15), .015, .01, 4)
def saltdrip(k, a, b, n):
    if k.d: return
    for t in R(0, 1, n): p = V(*a) + (V(*b) - V(*a)) * t; l = R(.1, .42); k.tube([p, p - UP * l * .5, p - UP * l], [.035, .022, .005], 'salt', 6)
def block(k, c, d, yaw=0, tilt=0, rnd=None): k.stone(c, d, 'salt', yaw, n=5, k=9, rough=.035, damp=.15 if rnd is None else .3 + .5 * rnd, tilt=tilt, rnd=rnd)
def cone(k, c, r, h, n=40):
    pr = [(r * 1.12, -.12), (r, .05), (r * .72, h * .36), (r * .42, h * .68), (r * .16, h * .93), (0, h)]; pr = smooth(np.c_[pr, np.zeros(6)], 14 if k.d == 0 else 6, 1)[:, :2]
    k.lathe(pr, 'salt', n, c, warp=lambda q, y, a: q * (1 + .1 * fbm(np.stack([np.cos(a) * 1.6 + c[0], y, np.sin(a) * 1.6 + c[2]], -1), 3)), damp=lambda P: np.clip(.8 - P[..., 1] * 2, 0, 1))
def sailcloth(k, P, rnd, weight=.12):
    a, b = P.shape[:2]; u, v = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'); W = weight * np.sin(u * pi) * np.sin(v * pi); L1 = np.linalg.norm(P[-1, 0] - P[0, 0]); L2 = np.linalg.norm(P[0, -1] - P[0, 0]); k.grid(P, 'sail', flip=UP, edge=W, rnd=rnd, uv=np.stack([u * L1, v * L2], -1) / .9)
def awning(k, c, w, d, h0, h1, rnd, sag=.22, yaw=0):
    """Square of cloth on four corners, h0 at the back and h1 at the front, sagging between its ropes."""
    n = {0: 15, 1: 7, 2: 3}[k.d]; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); pin = 1 - .1 * (1 - v * v) * np.abs(u) ; x = u * w / 2 * pin; z = v * d / 2 * (1 - .1 * (1 - u * u) * np.abs(v)); y = h0 + (h1 - h0) * (v + 1) / 2 - sag * (1 - u * u) * (1 - .4 * v * v) - .03 * np.sin(u * 14) * (1 - v * v)
    k.push(tr(*c, yaw)); sailcloth(k, np.stack([x, y, z], -1), rnd)
    if k.d < 2:   # hanging scalloped edge along the front
        t = np.linspace(-1, 1, 33 if k.d == 0 else 9); e = np.stack([t * w / 2, h1 - sag * (1 - t * t) * .6, t * 0 + d / 2], 1); f = e - UP * (.16 + .1 * np.abs(np.sin(t * 8)))[:, None]; k.grid(np.stack([e, f], 1), 'sail', flip=V(0, 0, 1), edge=np.array([[.02, .35]]), rnd=rnd)
    k.pop()
def frame4(k, w, d, h0, h1, r=.13):
    for sx in (-1, 1):
        for z, h in ((-d / 2, h0), (d / 2, h1)):
            j = R(-.07, .07); pole(k, [(sx * w / 2 * 1.04, -.4, z * 1.04), (sx * w / 2 + j, h * .5, z + j), (sx * w / 2, h + .3, z)], r, damp=dampy()); 
            if k.d < 2: e = V(sx * w / 2 + sx * .9, .02, z * 1.0 + np.sign(z) * 1.0); k.rope((sx * w / 2, h + .02, z), e, .02, .012, 4); k.tube([e - UP * .15, e + UP * .22 + V(-sx * .05, 0, 0)], .025, 'wood', 5)
    k.beam([(-w / 2 - .2, h0, -d / 2), (0, h0 - .05, -d / 2), (w / 2 + .2, h0, -d / 2)], UP, .09, .1, 'pale', c=.015); k.beam([(-w / 2 - .2, h1, d / 2), (0, h1 - .06, d / 2), (w / 2 + .2, h1, d / 2)], UP, .09, .1, 'pale', c=.015)
def wheel(k, c, r, sp=10):
    k.push(tr(*c, tilt=pi / 2)); m = 36; a = np.linspace(0, 2 * pi, m + 1 if k.d == 0 else 13)
    k.lathe([(r - .1, -.05), (r, -.05), (r, .05), (r - .1, .05), (r - .1, -.05)], 'wood', m, damp=.5, edge=[.5, .9, .9, .5, .5]); k.lathe([(r + .012, -.045), (r + .012, .045)], 'iron', m); k.lathe([(0, -.16), (.1, -.16), (.13, 0), (.1, .16), (0, .16)], 'wood', 14)
    for i in range(sp if k.d < 2 else 4): q = i / sp * 2 * pi if k.d < 2 else i * pi / 2; o = V(np.cos(q), 0, np.sin(q)); k.beam([o * .08, o * (r - .07)], UP, .05, .06, 'wood', c=.012)
    k.pop()

# ------------------------------------------------------------------ Saltmarket
@piece(dist=1.4)
def thornwall(k, m, mend=()):
    for x in (-2.5, 2.5) if k.d == 0 else (-2.5,):
        for sg in (-1, 1): pole(k, [(x, -.6, sg * 1.62), (x + R(-.05, .05), 2.4, sg * 1.2), (x, 5.45, sg * .62)], .24, damp=dampy(.6, .18))
        for y in (.5, 2.6, 4.7): w = 1.75 - y * .19; k.beam([(x, y, -w), (x, y + .02, w)], UP, .15, .17, 'wood', c=.02, damp=.3)
    for sg in (-1, 1):
        brushface(k, (-2.5 * sg, .25, sg * 1.3), (2.5 * sg, .25, sg * 1.3), (-2.5 * sg, 5., sg * .55), (2.5 * sg, 5., sg * .55), (0, .16, sg), 24)
        for y in (1.5, 3.6): w = 1.62 - y * .19; k.beam([(-2.6, y, sg * w), (0, y - .04, sg * (w + .02)), (2.6, y, sg * w)], UP, .1, .12, 'pale', c=.02, damp=.2)
        if k.d < 2: k.beam([(-2.3, .3, sg * 1.62), (2.3, 3.6, sg * 1.02)], V(0, .2, sg), .1, .11, 'wood', c=.015)
        x = -2.5
        while x < 2.5: w = R(.5, .9) if k.d < 2 else 2.5; k.stone((x + w / 2, .02, sg * 1.55), (w, .55, .55), 'stone' if R() > .3 else 'salt', R(-.1, .1), n=5, damp=.6); x += w
    for z, y, w, h in ((0, 5.28, .8, .06), (-.4, 5.42, .06, .34), (.4, 5.42, .06, .34)): k.beam([(-2.55, y, z), (0, y - .02, z), (2.55, y, z)], UP, w, h, 'tar', c=.01, damp=.5, rnd=R())
    crest(k, (-2.5, 5.1, 0), (2.5, 5.1, 0), 26)
    for sg in (1, -1):
        k.push(tr(yaw=0 if sg > 0 else pi)); [patchwork(k, *q[1:], (lambda y: 1.3 - (y - .25) * .158)) for q in mend if q[0] == sg]; k.pop()
    for z in (-.44, .44): saltdrip(k, (-2.4, 5.22, z), (2.4, 5.22, z), 16)
    m['box'] = [[0, 0, 2.5, 1.5]]
@piece(dist=1.8)
def thornwall_b(k, m): thornwall(k, m, ((1, -.9, .9, 1.9, 2.1, 'planks'), (1, 1.3, 2.9, 1.3, 1.5, 'withy'), (-1, .7, 1.2, 1.8, 2, 'withy')))
@piece(dist=1.8)
def thornwall_c(k, m): thornwall(k, m, ((1, .6, 1.7, 2.3, 2.2, 'sail'), (-1, -1, 1, 1.7, 1.6, 'planks'), (-1, 1.1, 3, 1.5, 1.3, 'sail')))
@piece(dist=1.8)
def thorntower(k, m):
    c = lambda y: 1.95 - y * .085
    for a in range(4):
        k.push(tr(yaw=a * pi / 2)); pole(k, [(c(-.6), -.6, c(-.6)), (c(4) + .05, 4, c(4)), (c(9.3), 9.3, c(9.3))], .3, damp=dampy(.6, .15)); q = .12
        brushface(k, (-c(.4), .4, c(.4) - q), (c(.4), .4, c(.4) - q), (-c(6.2), 6.2, c(6.2) - q), (c(6.2), 6.2, c(6.2) - q), (0, .08, 1), 17)
        for y in (.5, 2.6, 4.6, 6.3, 7.6): k.beam([(-c(y) - .15, y, c(y)), (c(y) + .15, y, c(y))], UP, .15, .17, 'pale', c=.02, damp=.25)
        if k.d < 2: k.beam([(-c(.6), .6, c(.6) + .08), (c(4.5), 4.5, c(4.5) + .08)], V(0, 0, 1), .11, .1, 'wood'); [k.board((x, 6.5, c(6.5) + .05), (x, 7.55 + R(-.05, .1), c(7.5) + .05), V(0, 0, 1), .3, .035, 'tar', seg=1, rnd=R()) for x in np.arange(-1.3, 1.35, .32)]
        saltdrip(k, (-1.3, 6.2, c(6.2) + .1), (1.3, 6.2, c(6.2) + .1), 9); crest(k, (-c(6.2), 6.35, c(6.2)), (c(6.2), 6.35, c(6.2)), 9, .6); patchwork(k, *((.35, 2.9, 1.5, 1.5, 'planks'), (-.3, 3.1, 1.4, 1.6, 'withy'), (.2, .8, 1.7, 1.5, 'sail'), (-.35, 1.0, 1.5, 1.4, 'planks'))[a], lambda y: c(y) - .16); k.pop()
        o = V(np.cos(a * pi / 2 + .4), 0, np.sin(a * pi / 2 + .4)); [k.stone(o * 2.3 + V(R(-1, 1), 0, R(-1, 1)), (R(.5, .9), .55, .6), 'stone', R(0, 3), damp=.6, n=5) for _ in range(3)]
    k.grid([[(-1.6, 6.45, -1.6), (-1.6, 6.45, 1.6)], [(1.6, 6.45, -1.6), (1.6, 6.45, 1.6)]], 'tar', rnd=.5)
    n = {0: 13, 1: 7, 2: 3}[k.d]; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); r = np.maximum(np.abs(u), np.abs(v)); y = 9.1 + 1.9 * (1 - r) ** 1.6 - .12 * (1 - (np.minimum(np.abs(u), np.abs(v)) / np.maximum(r, 1e-6)) ** 2) * r; sailcloth(k, np.stack([u * 1.75, y, v * 1.75], -1), .22, .05)
    top_ = lambda a, b: 9.1 + 1.9 * (1 - max(abs(a), abs(b))) ** 1.6 - .12 * (1 - (min(abs(a), abs(b)) / max(abs(a), abs(b), 1e-6)) ** 2) * max(abs(a), abs(b))
    for f in range(4 if k.d < 2 else 0):   # the traders' mark: a balance, painted in ochre red on every face
        k.push(tr(yaw=f * pi / 2)); at = lambda t, r: V(t * 1.75, top_(t, r) + .02, r * 1.75 + .012)
        def stroke(L, w):
            L = np.array(L, float); g_ = np.gradient(L, axis=0); n_ = np.stack([-g_[:, 1], g_[:, 0]], 1); n_ /= np.linalg.norm(n_, axis=1)[:, None] + 1e-9; k.grid([[at(*(p_ - q_ * w)), at(*(p_ + q_ * w))] for p_, q_ in zip(L, n_)], 'sail', flip=V(0, .6, 1), rnd=.7)
        stroke([(-.4, .7), (-.2, .66), (0, .65), (.2, .66), (.4, .7)], .022); stroke([(0, .52), (0, .7), (0, .92)], .022)
        for x_ in (-.4, .4): stroke([(x_ + np.cos(q) * .13, .8 + max(0, np.sin(q)) * .1) for q in np.linspace(0, pi, 7)], .02); stroke([(x_ - .13, .8), (x_ + .13, .8)], .014)
        k.pop()
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k.rope((sx * 1.72, 9.12, sz * 1.72), (sx * 1.35, 8.2, sz * 1.35), .02, .014, 4)
    pole(k, [(0, 6.4, 0), (0, 9, 0), (.02, 11.9, 0)], .16)
    m['box'] = [[0, 0, 2, 2]]; m['top'] = [0, 8, 0]
@piece(dist=1.6)
def saltgate(k, m):   # beam between two towers, 7.4 m apart; leaves stand open
    for z in (-.45, .45): k.beam(smooth([(-3.9, 5.5, z), (-1.5, 6., z * .9), (0, 6.12, z * .85), (1.5, 6., z * .9), (3.9, 5.5, z)], 17 if k.d == 0 else 7), UP, .24, .34, 'pale', c=.04, damp=.25)
    for x in (-2.6, -1.3, 0, 1.3, 2.6): k.beam([(x, 6.15 - abs(x) * .09, -.75), (x, 6.18 - abs(x) * .09, .75)], UP, .14, .14, 'wood')
    k.push(tr(0, 7.05, 0)); H.rings(k, .85); k.pop(); k.push(tr(0, 7.05, 0, pi)); H.rings(k, .85); k.pop(); k.beam([(0, 6.1, 0), (0, 6.5, 0)], V(0, 0, 1), .3, .16, 'pale')
    for sg in (-1, 1):
        k.push(tr(sg * 2.75, .15, .3, -sg * 1.35)); x = 0
        while x < 2.5: w = .25 if k.d < 2 else .8; k.board((-sg * (x + w / 2), R(0, .06), 0), (-sg * (x + w / 2), 3.5 + .5 * np.sin(x / 2.5 * pi) + R(-.04, .04), 0), V(0, 0, 1), w - .012, .05, 'tar', damp=dampy(.7, .4), rnd=R()); x += w
        for y in (.5, 2.9): k.beam([(-sg * 0, y, .06), (-sg * 2.5, y, .06)], V(0, 0, 1), .18, .07, 'pale'); k.beam([(0, y, -.06), (-sg * 1.9, y, -.05)], V(0, 0, 1), .07, .03, 'iron')
        k.beam([(0, .5, .07), (-sg * 2.4, 2.9, .07)], V(0, 0, 1), .15, .06, 'pale'); k.pop()
    m['hooks'] = [[-1.3, 5.75, 0], [1.3, 5.75, 0]]
@piece(dist=2.)
def scales(k, m):
    """The great balance: salt in one pan, old bells in the other."""
    for i, (r, y, n) in enumerate(((3.1, .12, 16), (2.2, .42, 12))):
        for j in range(n): a = j / n * 2 * pi + i * .2; k.stone((np.cos(a) * (r - .4), y - .08, np.sin(a) * (r - .4)), (2 * pi * r / n * .95, .55, 1.05), 'salt' if R() > .45 else 'stone', -a + pi / 2, k=7, n=6, rough=.05, damp=.45)
    k.lathe([(0, .62), (1.7, .62)], 'salt', 24, damp=.7)
    for sg in (-1, 1): P = smooth([(0, -.2, sg * 1.25), (0, 2.5, sg * .95), (0, 6, sg * .5), (0, 8.6, sg * .16), (0, 9.3, sg * .05)], 24 if k.d == 0 else 9); k.beam(P, V(1, 0, 0), np.interp(np.linspace(0, 1, len(P)), [0, .8, 1], [.5, .34, .1]), np.interp(np.linspace(0, 1, len(P)), [0, .8, 1], [.42, .3, .1]), 'pale', c=.05, damp=dampy(.5, .15))
    for a in (-.7, .7): P = smooth([(a * 3.2, -.1, 0), (a * 1.6, 3., 0), (0, 5.4, 0)], 10); k.beam(P, V(0, 0, 1), .22, .24, 'pale', c=.03, damp=dampy(.5, .2))
    k.coil((0, 8.65, 0), UP, .33, 7, .03); k.tube([(0, 8.3, -.75), (0, 8.3, .75)], .1, 'bronze', 12); th = .075; e = 4.6
    P = np.array([(x, 8.25 + x * th + .5 * (abs(x) / e) ** 2 * -1 + .25 * (abs(x) / e) ** 6, 0) for x in np.linspace(-e, e, 25 if k.d == 0 else 9)]); k.beam(P, UP, np.interp(np.abs(P[:, 0]), [0, e], [.34, .16]), np.interp(np.abs(P[:, 0]), [0, e], [.5, .2]), 'pale', c=.05, damp=.2)
    k.tube([(0, 8.5, .3), (0, 9.4, .3)], [.05, .015], 'bronze', 8); k.push(tr(0, 8.28, .3)); H.rings(k, .5); k.pop()
    for sg in (-1, 1):
        t = P[0 if sg < 0 else -1]; py = t[1] - 4.9; k.coil((t[0], t[1], 0), V(1, 0, 0), .15, 4, .02); k.tube([t, t - UP * .7], .03, 'rope', 6)
        for a in np.arange(4) * pi / 2 + .5: k.rope((t[0], t[1] - .7, 0), (t[0] + np.cos(a) * 1.25, py + .12, np.sin(a) * 1.25), .03, .022, 7)
        k.lathe([(0, py - .14), (.7, py - .1), (1.25, py + .08), (1.32, py + .16), (1.24, py + .16), (.7, py - .02), (0, py - .05)], 'bronze', 36, (t[0], 0, 0), edge=[.5, .5, .6, 1, .9, .5, .5], damp=.3)
        if sg < 0:
            for q in range(9): a = q * 2.4; r = .28 * np.sqrt(q); block(k, (t[0] + np.cos(a) * r, py + .2 + (.34 if q < 3 else 0), np.sin(a) * r), (.42, .34, .36), a)
        else:
            for x, z, s, ti in ((-.35, .2, .55, 0), (.45, -.25, .42, .25), (.25, .55, .3, -.4), (-.25, -.6, .33, .9)): k.push(tr(t[0] + x, py + .02 + 1.6 * s * .98, z, x * 9, 1, ti)); L_.bell(k, s, 26, 0, False); k.pop()
    m['r'] = 3.1
@piece(dist=2.)
def sailhall(k, m):
    X = [-7.2, -2.4, 2.4, 7.2]; top = 7.6; eav = 2.7; W = 4.7
    for i, x in enumerate(X):
        for sg in (-1, 1): P = smooth([(x + .1 * sg, -.6, sg * W * 1.0), (x + .1 * sg, 2.7, sg * W * .82), (x + .1 * sg, 5.6, sg * W * .4), (x + .1 * sg, top - .1, sg * .18), (x + .1 * sg, top + .06, 0)], 22 if k.d == 0 else 8); w = np.interp(np.linspace(0, 1, len(P)), [0, .8, 1], [.3, .2, .16]); k.beam(P, V(1, 0, 0), w, w * 1.1, 'pale', c=.035, damp=dampy(.5, .3))
        k.coil((x, top + .05, 0), V(1, 0, 0), .24, 6, .022); H.bellframe(k, x, top + .28, 0, 1.1)
    n = {0: 13, 1: 7, 2: 3}[k.d]
    for b in range(3):
        for sg in (-1, 1):
            u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing='ij'); s = 4 * u * (1 - u); x = X[b] + (X[b + 1] - X[b]) * u; y = top - .05 - s * .75 * (1 - v * .35) - (top - eav) * (.72 * v + .28 * v ** 2) - .28 * np.sin(v * pi) + s * .5 * v; z = sg * ((W * 1.18) * v ** .92 - s * .45 * v); sailcloth(k, np.stack([x, y, z], -1), [.1, .7, .2, .4, .12, .15][b * 2 + (sg > 0)])
            if k.d < 2: e = np.linspace(0, 1, 25 if k.d == 0 else 7); s = 4 * e * (1 - e); E = np.stack([X[b] + 4.8 * e, eav - .05 - s * .75 * .65 + s * .5, sg * (W * 1.18 - s * .45)], 1); k.grid(np.stack([E, E - UP * (.22 + .1 * np.abs(np.sin(e * 15)))[:, None]], 1), 'sail', flip=V(0, 0, sg), edge=np.array([[.02, .3]]), rnd=.7); k.tube(E, .022, 'rope', 6)
        for sg in (-1, 1):
            if (b, sg) == (1, 1): continue
            for r in range(3 if k.d < 2 else 1):
                q = X[b] + .3
                while q < X[b + 1] - .3: w = min(R(.5, .75) if k.d < 2 else 4.2, X[b + 1] - .2 - q); block(k, (q + w / 2, (.2 + r * .37) if k.d < 2 else .55, sg * W * .84), (w * .98, .4 if k.d < 2 else 1.1, .5), 0); q += w
            k.beam([(X[b] + .1, 1.3, sg * W * .84), (X[b + 1] - .1, 1.3, sg * W * .84)], UP, .6, .09, 'tar', damp=.2)
    for sg in (-1, 1):   # end screens and guy ropes
        for z in (-3.6, 3.6): k.rope((sg * 7.2, 5.3, np.sign(z) * 1.8), (sg * 10.6, .05, z * .9), .06, .025); k.tube([(sg * 10.6, -.3, z * .9), (sg * 10.75, .5, z * .9)], .05, 'wood', 6)
        x = -3.4
        while x < 3.4 and k.d < 2:
            w = R(.22, .3); 
            if not (sg > 0 and abs(x) < 1.1): k.board((sg * 7.2, -.05, x), (sg * 7.2, 1.7 + R(0, .5) + (3.4 - abs(x)) * .4, x), V(sg, 0, 0), w - .01, .035, 'tar', damp=dampy(.6, .3), rnd=R())
            x += w
    k.grid([[(-7, .06, -3.7), (-7, .06, 3.7)], [(7, .06, -3.7), (7, .06, 3.7)]], 'tar', rnd=.6, flip=UP)
    for x in (-4.6, 0, 4.4): k.beam([(x - 1.3, .82, 0), (x + 1.3, .8, 0)], UP, 1., .09, 'pale', c=.02); [k.beam([(x + a, 0, c), (x + a, .8, c * .8)], V(1, 0, 0), .1, .1, 'wood') for a in (-1., 1.) for c in (-.35, .35)]; [k.beam([(x - 1.2, .45, z), (x + 1.2, .45, z)], UP, .3, .07, 'wood') for z in (-.95, .95)]; k.tube([(x, 4.9, 0), (x, 2.9, 0)], .014, 'rope', 5)
    m.update(doors=[[0, .06, 4.1, 0]], out=1.6, box=[[-4.8, 3.95, 2.3, .35], [4.8, 3.95, 2.3, .35], [0, -3.95, 7.2, .35], [-7.2, 0, .3, 3.6]], hooks=[[-4.6, 2.75, 0], [0, 2.75, 0], [4.4, 2.75, 0]])
@piece(dist=1.6)
def salthouse(k, m):
    """Corbelled store of salt blocks, banded with timber, a bronze-lipped vent on top."""
    r0, Hh = 2.7, 5.4; rad = lambda y: r0 * np.sqrt(max(0., 1 - (max(y, 0) / (Hh + .25)) ** 2.3)) + .28 * np.exp(-max(y, 0) * 2.2); y = -.4; c = 0
    while y < Hh - .35:
        h = R(.3, .42) if k.d == 0 else .6 if k.d == 1 else 1.4; r = rad(y + h / 2); n = max(5, int(2 * pi * r / ({0: .62, 1: 1.1, 2: 2.2}[k.d])))
        for j in range(n):
            a = (j + (c % 2) * .5) / n * 2 * pi; q = (a - pi / 2 + pi) % (2 * pi) - pi
            if abs(q) * r < .72 and y < 1.75: continue
            o = V(np.cos(a), 0, np.sin(a)); lean = float(np.arctan2(rad(y) - rad(y + h), h)); k.push(tr(*(o * (r - .2) + UP * (y + h / 2)), pi / 2 - a, 1, -lean * .7)); w = 2 * pi * r / n * .985; k.stone((0, 0, R(-.03, .04)), (w, h * 1.02, .55), 'salt' if y > .5 or R() > .5 else 'stone', 0, n=4, k=8, rough=.04, damp=float(np.clip(.75 - y * .5, 0, 1)), tilt=0); k.pop()
        y += h; c += 1
    k.lathe([(0, Hh - .6), (rad(Hh - .8), Hh - .75)], 'dark', 12); k.lathe([(.5, Hh - .45), (.62, Hh - .3), (.6, Hh - .1), (.45, Hh)], 'bronze', 20, edge=[.6, .9, .9, .9])
    for y in (2.05, 3.55): k.lathe([(rad(y) + .02, y - .09), (rad(y) + .12, y - .07), (rad(y) + .12, y + .07), (rad(y) - .02, y + .1)], 'pale', 36, edge=[.5, .9, .9, .5], damp=.3)
    for i in range(7 if k.d < 2 else 4): a = pi / 2 + .42 + i * (2 * pi - .84) / 6; P = np.array([V(np.cos(a) * (rad(y) + .14), y, np.sin(a) * (rad(y) + .14)) for y in np.linspace(-.3, 4.3, 12 if k.d == 0 else 5)]); k.beam(P, V(np.cos(a), .3, np.sin(a)), .17, .16, 'pale', c=.025, damp=dampy(.5, .3))
    k.grid([[(-.8, 0, 1.95), (-.8, 1.9, 1.95)], [(.8, 0, 1.95), (.8, 1.9, 1.95)]], 'dark', flip=V(0, 0, 1)); k.push(tr(0, .1, 2.5)); H.door(k, m); H.hood(k, .6); H.step(k, .15); k.pop(); m.update(doors=[[0, .1, 2.6, 0]], box=[[0, 0, 2.3, 2.3]], out=1.7)
@piece()
def saltheap(k, m): cone(k, (0, 0, 0), 2.1, 1.75, 44); cone(k, (1.9, 0, .8), 1.05, .8, 24); [block(k, (R(-2.6, 2.6), .1, 2.0 + R(0, .5)), (.4, .3, .35), R(0, 3), R(-.2, .2)) for _ in range(4)]; k.beam([(1.2, .5, 1.1), (1.5, 1.9, 1.75)], V(1, 0, 0), .045, .045, 'wood')
@piece()
def saltstack(k, m):
    for x in (-.8, 0, .8): k.beam([(x, .06, -.7), (x, .06, .7)], UP, .14, .12, 'wood', damp=.5)
    for r in range(5):
        for i in range(5 - (r > 2)):
            for j in range(3 if k.d < 2 else 1):
                if R() > (.05 + r * .09): block(k, (-.88 + i * .44 + (r % 2) * .05, .32 + r * .36, (-.48 + j * .48) if k.d < 2 else 0), (.42, .35, .46 if k.d < 2 else 1.4), R(-.05, .05))
    m['box'] = [[0, 0, 1.1, .75]]
@piece()
def saltpan(k, m):
    for r in range(2):
        for x, z, yw, n in ((0, -1.05, 0, 6), (0, 1.05, 0, 6), (-1.75, 0, pi / 2, 3), (1.75, 0, pi / 2, 3)):
            for i in range(n):
                q = (i - (n - 1) / 2) * .6 + (r % 2) * .1
                if z > 0 and 1 < i < 4 and r == 0: continue
                k.stone((x + (q if yw == 0 else 0), .18 + r * .36, z + (q if yw else 0)), (.62, .4, .5), 'stone', yw + R(-.05, .05), n=5, k=6, damp=.4)
    k.grid([[(-1.4, .05, -.8), (-1.4, .05, .9)], [(1.4, .05, -.8), (1.4, .05, .9)]], 'peat', flip=UP); a = 1.72; b = 1.05
    for p, q in (((-a, -b), (a, -b)), ((-a, b), (a, b)), ((-a, -b), (-a, b)), ((a, -b), (a, b))): k.beam([(p[0], .92, p[1]), (q[0], .92, q[1])], UP, .06, .3, 'iron', c=.01)
    n = 17 if k.d == 0 else 5; x, z = np.meshgrid(np.linspace(-a, a, n), np.linspace(-b, b, n), indexing='ij'); k.grid(np.stack([x, .93 + .05 * fbm(np.stack([x * 2, z * 2, z * 0], -1), 3), z], -1), 'salt', flip=UP, damp=.1)
    for sg in (-1, 1): pole(k, [(sg * 2.1, -.3, 0), (sg * 2.05, 1.5, 0), (sg * 1.95, 2.5, 0)], .12); 
    k.tube([(-2.2, 2.4, 0), (2.2, 2.42, 0)], .05, 'wood', 8); [k.tube([(x, 2.4, 0), (x, 1.5, .1)], .012, 'rope', 5) for x in (-.8, .8)]; k.beam([(-1.2, 1.5, .1), (1.2, 1.48, .1)], UP, .12, .05, 'pale'); m.update(smoke=[[0, 1.1, 0]], box=[[0, 0, 1.9, 1.2]])
def counter(k, w, z, goods):
    k.beam([(-w / 2, .95, z), (0, .94, z), (w / 2, .95, z)], UP, .75, .07, 'pale', c=.015, damp=.1); x = -w / 2
    while x < w / 2: b = R(.2, .28) if k.d < 2 else .8; k.board((x + b / 2, R(0, .05), z + .3), (x + b / 2, .9, z + .32), V(0, 0, 1), b - .008, .03, 'tar', damp=dampy(.7, .6), rnd=R()); x += b
    if k.d == 2: return
    for x in np.arange(-w / 2 + .3, w / 2 - .2, .42):
        if goods == 'salt': cone(k, (x, 1.0, z + R(-.12, .1)), R(.12, .18), R(.2, .34), 14)
        elif goods == 'bells': k.push(tr(x, 1.0 + .17 * 1.58, z + R(-.1, .1))); L_.bell(k, R(.11, .17), 16, 0, False); k.pop()
        else: k.stone((x, 1.05, z), (.26, .16, .34), ['linen', 'sail', 'wood'][int(R(0, 3))] if False else 'pale', R(-.3, .3), n=4, k=5, rough=.05, damp=.1)
@piece()
def stall_a(k, m): frame4(k, 3.6, 2.5, 2.75, 2.25); awning(k, (0, 0, 0), 3.9, 3.0, 2.85, 2.32, .12); counter(k, 3.2, .85, 'salt'); saltdrip(k, (0, 0, 0), (0, 0, 0), 0); [block(k, (-1.2 + i * .5, .2, -.6), (.44, .36, .4), R(-.2, .2)) for i in range(4)]; m['box'] = [[0, .85, 1.7, .5]]
@piece()
def stall_b(k, m):
    frame4(k, 3.2, 2.3, 2.5, 2.7); awning(k, (0, 0, 0), 3.5, 2.8, 2.55, 2.8, .7); counter(k, 2.8, .8, 'bells'); k.tube([(-1.6, 2.25, .2), (1.6, 2.25, .2)], .035, 'wood', 7); m['box'] = [[0, .8, 1.5, .5]]; m['hooks'] = [[-1.1, 2.2, .2], [-.4, 2.2, .2], [.4, 2.2, .2], [1.1, 2.2, .2]]
@piece()
def stall_c(k, m): frame4(k, 4.4, 2.6, 2.6, 2.1, .12); awning(k, (0, 0, 0), 4.7, 3.1, 2.7, 2.18, .4); counter(k, 4., .9, 'cuts'); [k.stone((-1.6 + i * .6, .28, -.5 + .2 * (i % 2)), (.52, .56, .5), 'peat' if i % 3 else 'salt', R(0, 3), n=6, k=2.6, rough=.1) for i in range(6)]; m['box'] = [[0, .9, 2.1, .5]]
@piece()
def wagon(k, m, salt=True):
    for sg in (-1, 1): wheel(k, (0, .92, sg * 1.02), .92, 12); k.beam([(-3.5, .72, sg * .42), (-1.4, 1.02, sg * .6), (1.6, 1.05, sg * .62)], UP, .1, .13, 'pale', c=.02)
    k.tube([(0, .92, -1.1), (0, .92, 1.1)], .06, 'iron', 8); x = -1.35
    while x < 1.55: w = R(.2, .28) if k.d < 2 else .7; k.board((x + w / 2, 1.14, -.75), (x + w / 2, 1.14, .75), UP, w - .012, .04, 'wood', seg=1, damp=.3, rnd=R()); x += w
    for sg in (-1, 1):
        for x in np.arange(-1.3, 1.55, .4 if k.d < 2 else 1.4): k.beam([(x, 1.1, sg * .74), (x * 1.04, 2., sg * .98)], V(1, 0, 0), .05, .06, 'pale', c=.01)
        for y, z in ((1.45, .83), (1.95, .97)): k.beam([(-1.45, y, sg * z), (1.6, y, sg * z)], UP, .05, .09, 'wood', c=.01)
    if salt == 'wood':
        for r in range(3):
            for j in range(5 - r): y, z = 1.3 + r * .25, (j - (4 - r) / 2) * .28; k.tube([(-1.2 + R(-.1, .1), y, z), (1.35 + R(-.1, .15), y, z)], R(.11, .14), 'wood', 7 if k.d < 2 else 4)
    elif salt == 'hay':
        k.stone((.1, 1.85, 0), (3.3, 1.5, 2.2), 'hay', n=16, k=3.6, rough=.07, oct=4, damp=.1)
        for _ in range(420 if k.d == 0 else 90 if k.d == 1 else 0): u_ = nrm(V(R(-1, 1), R(-.25, 1), R(-1, 1))); q_ = u_ / (np.abs(u_) ** 3.6).sum() ** (1 / 3.6); p = V(.1, 1.85, 0) + q_ * V(1.62, .74, 1.08); l_ = R(.25, .6); k.tube([p, p + V(R(-.5, .5), -.8 * abs(u_[2]) - R(0, .3), u_[2] * .4 + R(-.15, .15)) * l_], np.array([.012, .005]) * (1 if k.d == 0 else 2), 'hay', 3, rnd=R())
    elif salt == 'glass':
        for i in range(9 if k.d < 2 else 4): k.stone((-1.1 + (i % 5) * .56, 1.36 + (i // 5) * .3, R(-.1, .1)), (R(.4, .52), R(.26, .34), R(1., 1.35)), 'obsid', R(-.08, .08), n=3, k=14, rough=.03, damp=.35)
        for _ in range(26 if k.d == 0 else 8): p = V(R(-1.2, 1.3), 1.22, R(-.66, .66)); k.tube([p, p + V(R(-.3, .3), R(.05, .25), R(-.2, .2))], [.012, .005], 'hay', 3)
    elif salt == 'coal':
        for i in range(95 if k.d == 0 else 30 if k.d == 1 else 8): a, b = R(-1, 1), R(-1, 1); q = (1 - a * a) * (1 - b * b); z_ = 1 if k.d == 0 else 1.7 if k.d == 1 else 3; k.stone((a * 1.3, 1.24 + q * .62 * R(.7, 1), b * .7), (R(.16, .34) * z_, R(.12, .2) * z_, R(.12, .22) * z_), 'clay', R(0, 3), n=2, k=8, rough=.06, damp=1., tilt=R(-.5, .5), rnd=R())
        for x, z in ((1.1, .45), (.75, -.5)): k.stone((x, 1.85, z), (.6, .75, .5), 'hay', R(0, 3), n=6, k=3, rough=.1)
    if salt != 'coal' and k.d < 2:   # lashings over the load
        hh = {'wood': 2.02, 'hay': 2.86, 'glass': 1.86}.get(salt, 1.88)
        for x in (-.75, .85): k.tube(smooth([(x, 1.12, -1.0), (x, hh * .82, -.86), (x + .03, hh, -.3), (x - .03, hh, .3), (x, hh * .82, .86), (x, 1.12, 1.0)], 11), .022, 'rope', 6)
    for r in range(2 if salt is True else 0):
        for i in range(6):
            for j in range(3 if k.d < 2 else 1):
                if R() > r * .35: block(k, (-1.15 + i * .46, 1.34 + r * .33, (-.46 + j * .46) if k.d < 2 else 0), (.43, .33, .43 if k.d < 2 else 1.3), R(-.06, .06), rnd=R())
    k.beam([(-3.2, -.05, .1), (-3.15, .78, 0)], V(0, 0, 1), .08, .08, 'wood'); m['box'] = [[0, 0, 1.7, 1.2]]
@piece()
def cart(k, m): wagon(k, m, 'wood')
@piece()
def cart_hay(k, m): wagon(k, m, 'hay')
@piece()
def cart_glass(k, m): wagon(k, m, 'glass')
@piece()
def cart_coal(k, m): wagon(k, m, 'coal')
@piece(dist=1.4)
def tent(k, m):
    """Trader's sleeping tent: cloth over three bent ribs, open at the front."""
    n = {0: 17, 1: 9, 2: 5}[k.d]; X = [-2.2, 0, 2.2]
    for i, x in enumerate(X): k.beam(smooth([(x, -.3, -1.75), (x, 1.3, -1.6), (x, 2.45, -.7), (x, 2.75, 0), (x, 2.45, .7), (x, 1.3, 1.6), (x, -.3, 1.75)], 18 if k.d == 0 else 8), V(1, 0, 0), .1, .1, 'pale', c=.015)
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, n), indexing='ij'); s = np.abs(np.sin(u * 2 * pi)) * .16; x = -2.5 + 5 * u; a = v * 1.52; y = 2.82 * np.cos(a) ** .55 * (1) - s * .7; z = 1.82 * np.sin(a) * (1 - s * .5); sailcloth(k, np.stack([x, y, z], -1), .15, .04)
    if k.d < 2: z = np.linspace(-1.55, 1.55, 13); y = 2.7 * np.cos(z / 1.82) ** .8; k.grid(np.stack([np.stack([z * 0 - 2.2, z * 0, z], 1), np.stack([z * 0 - 2.2, y, z * .97], 1)], 1), 'sail', flip=V(-1, 0, 0), rnd=.4, edge=.03); k.stone((.2, .22, -.9), (1.9, .34, .8), 'peat', n=6, k=4, rough=.05); k.stone((.2, .42, -.9), (1.7, .16, .7), 'linen' if False else 'pale', n=6, k=4)
    for sg in (-1, 1): [k.rope((x, 1.6, sg * 1.55), (x, .02, sg * 2.7), .02, .012, 4) for x in X] if k.d < 2 else None
    m['box'] = [[-.3, -1.2, 2.1, .5], [-.3, 1.2, 2.1, .5]]
@piece(ground=None)
def bunting(k, m):   # 6 m rope of pennants, hung between masts
    n = 25 if k.d == 0 else 9; t = np.linspace(0, 1, n); k.tube(np.c_[t * 6, -.6 * 4 * t * (1 - t), t * 0], .014, 'rope', 5, edge=.1)
    for i in range(12 if k.d < 2 else 5): q = (i + .5) / (12 if k.d < 2 else 5); y = -.6 * 4 * q * (1 - q); w = .16 if k.d < 2 else .34; k.grid([[(q * 6 - w, y, 0), (q * 6 - w * .25, y - .55, .02)], [(q * 6 + w, y, 0), (q * 6 + w * .25, y - .55, .02)]], 'sail', flip=V(0, 0, 1), edge=np.array([[.1, .5]]), rnd=[.1, .7, .4, .9][i % 4])

import re
for f in ('build-sites-b.py',):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), f)
    if os.path.exists(p): exec(compile(open(p).read(), p, 'exec'))
def make(name):
    f, o = PIECES[name]; lods, meta = [], dict(doors=[], wins=[], smoke=[], box=[])
    for d in range(3): B.seed(sum(map(ord, name)) * 17 + 3); k = B.Kit(d); m = dict(doors=[], wins=[], smoke=[]); f(k, m); meta = {**m, 'ribs': m.get('ribs', []), 'box': m.get('box', [])} if d == 0 else meta; lods.append(k)
    B.dump(name, lods, H.OUT, meta, dist=o.get('dist', 1.2), ground=o.get('ground', 0.))
if __name__ == '__main__':
    with Pool(3) as p: p.map(make, sys.argv[1:] or list(PIECES), chunksize=1)
