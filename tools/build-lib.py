"""Mesh toolkit for the settlement kit: chamfered boards, rounded stones, lathes, tubes, and ray-cast vertex AO via Blender's BVH.
Units are metres, Y up. Vertex data: r = AO, g = edge coordinate (|2g-1| -> 1 at an arris) or sway weight, b = damp/moss, a = per-part random."""
import numpy as np, json, os
import bpy  # registers mathutils
from mathutils.bvhtree import BVHTree
from mathutils import Vector
rng = np.random.default_rng(11)
def seed(n):
    global rng; rng = np.random.default_rng(n)
def R(a=0., b=1., n=None): return rng.uniform(a, b, n)
V = lambda *a: np.array(a, float)
def nrm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def _h(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 2147483647) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 0xffffff
def noise(p):
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
                o = o + w * _h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c)
    return o * 2 - 1
def fbm(p, o=4):
    s, a = 0, .5
    for k in range(o): s = s + a * noise(np.asarray(p) * 2 ** k + k * 17.3); a *= .5
    return s
TILE = dict(tar=1.5, wood=1.15, pale=1.15, stone=2.2, lichen=2.6, carved=2.6, turf=2.0, soil=1.3, iron=1.6, bronze=1.6, linen=.8, cloth=.8, rope=.25, glass=1, dark=2, net=1, eel=.5, peat=1.0, ground=2.2, salt=1.9, brush=1.1, sail=.9, obsid=1.6, clay=1.4, bone=1.6, hay=.35)
def spare(P, tol=.03):
    """Indices of the points a path needs to stay within tol of its shape (far models only)."""
    keep = {0, len(P) - 1}; todo = [(0, len(P) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        d = P[b] - P[a]; q = P[a + 1:b] - P[a]; t = np.clip(q @ d / max(d @ d, 1e-9), 0, 1); e = np.linalg.norm(q - t[:, None] * d, axis=1); i = int(e.argmax())
        if e[i] > tol: keep.add(a + 1 + i); todo += [(a, a + 1 + i), (a + 1 + i, b)]
    return sorted(keep)
class Kit:
    def __init__(s, detail=0): s.d = detail; s.m = {}; s.T = [np.eye(4)]; s.meta = {}
    def push(s, M): s.T.append(s.T[-1] @ M)
    def pop(s): s.T.pop()
    def add(s, mat, P, N, UV, D, I, Q=None):
        P = np.asarray(P, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); I = np.asarray(I, int).reshape(-1, 3)
        Q = P if Q is None else np.asarray(Q, float).reshape(-1, 3)
        g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-10; I = I[ok]; g = g[ok]
        fl = np.einsum('ij,ij->i', g, N[I].mean(1)) < 0; I[fl] = I[fl][:, ::-1]
        M = s.T[-1]; P = P @ M[:3, :3].T + M[:3, 3]; Q = Q @ M[:3, :3].T + M[:3, 3]; N = nrm(N @ np.linalg.inv(M[:3, :3]))
        s.m.setdefault(mat, []).append((P, N, np.asarray(UV, float).reshape(-1, 2), np.asarray(D, float).reshape(-1, 4), I, Q))
    # Chamfered rectangular section swept along a path. w is across (side), h is along `up`.
    def beam(s, pts, up, w, h, mat='wood', c=.012, damp=0, plank=False, twist=0, rnd=None, caps=True, jag=0, back=True):
        P = np.asarray(pts, float); n = len(P)
        if s.d == 2:
            i = spare(P); up = np.broadcast_to(np.asarray(up, float), (n, 3))[i]; w, h = np.broadcast_to(w, n)[i], np.broadcast_to(h, n)[i]; P = P[i]; n = len(P); caps = caps and max(w.max(), h.max()) > .24
            if (P @ s.T[-1][:3, :3].T + s.T[-1][:3, 3])[:, 1].max() < 1.: d = nrm(P[-1] - P[0]); back = back and nrm(np.cross(np.cross(d, up[0]), d))[1] < .8   # nobody sees the underside of a low plank
        w = np.broadcast_to(w, n) / 2.; h = np.broadcast_to(h, n) / 2.
        T = nrm(np.gradient(P, axis=0)); up = np.broadcast_to(np.asarray(up, float), (n, 3))
        S = nrm(np.cross(T, up)); U = np.cross(S, T)
        if twist: a = np.linspace(-twist, twist, n)[:, None]; S, U = S * np.cos(a) + U * np.sin(a), U * np.cos(a) - S * np.sin(a)
        rnd = R() if rnd is None else rnd; tile = TILE[mat]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        lo = s.d >= 1; c = 0 if lo else c
        chip = rng.uniform(.93, 1.0, (n, 2)) if mat == 'stone' and s.d == 0 and n > 2 else np.ones((n, 2))
        def ring(i, inset=0):
            a, b = max(w[i] - inset, 1e-3), max(h[i] - inset, 1e-3); a *= chip[i, 0]; b *= chip[i, 1]; k = min(c, a * .6, b * .6)
            x = np.array([-a + k, a - k, a, a, a - k, -a + k, -a, -a]); y = np.array([b, b, b - k, -b + k, -b, -b, -b + k, b - k]); return x, y
        SG = np.array([-1, 1, 1, -1, -1, 1, 1, -1]); u0, v0 = R(0, 1, 2); pk = int(R(0, 5))
        if damp is True: damp = .5
        VP, VN, VU, VD, VQ = [], [], [], [], []
        def put(i, x, y, cap=None, slide=0):
            VP.append(P[i] + S[i] * x[:, None] + U[i] * y[:, None] + T[i] * slide)
            VQ.append(P[i] + S[i] * (x * np.array([.45, .45, 1, 1, .45, .45, 1, 1]))[:, None] + U[i] * (y * np.array([1, 1, .45, .45, 1, 1, .45, .45]))[:, None] + T[i] * slide)  # AO is sampled away from arrises that touch neighbours
            VN.append(np.stack([U[i], U[i], S[i], S[i], -U[i], -U[i], -S[i], -S[i]]) if cap is None else np.repeat((T[i] * cap)[None], 8, 0))
            if cap is not None: uu, vv = u0 + x / tile, v0 + y / tile
            elif plank: uu = (pk + .5 + np.clip(x + .4 * y, -.14, .14) / .3) / 5; vv = np.full(8, v0 + (L[i] + slide) / tile)
            else: per = np.array([0, 2 * w[i], 2 * w[i], 2 * w[i] + 2 * h[i], 2 * w[i] + 2 * h[i], 4 * w[i] + 2 * h[i], 4 * w[i] + 2 * h[i], 4 * w[i] + 4 * h[i]]); uu = u0 + per / tile; vv = np.full(8, v0 + (L[i] + slide) / tile)
            VU.append(np.stack([uu, vv], 1)); dm = damp(VP[-1]) if callable(damp) else np.full(8, damp)
            VD.append(np.stack([np.ones(8), SG * .5 + .5, np.clip(dm, 0, 1), np.full(8, rnd)], 1))
        for i in range(n): put(i, *ring(i), slide=(c if i == 0 else -c if i == n - 1 else 0))
        F = []
        for i in range(n - 1):
            for k in range(8):
                if lo and (k % 2 or k == 4 and not back): continue
                q = (k + 1) % 8; a, b, e, f = i * 8 + k, i * 8 + q, i * 8 + 8 + k, i * 8 + 8 + q; F += [(a, b, f), (a, f, e)]
        if caps:
            for i, sg in ((0, -1), (n - 1, 1)):
                x, y = ring(i, c)
                put(i, x, y, sg); b = (len(VP) - 1) * 8; F += [(b, b + k, b + k + 1) for k in range(1, 7)]
                if not lo:
                    for k in range(8): q = (k + 1) % 8; a = i * 8; F += [(a + k, a + q, b + q), (a + k, b + q, b + k)]
        s.add(mat, np.concatenate(VP), np.concatenate(VN), np.concatenate(VU), np.concatenate(VD), F, np.concatenate(VQ))
    # Straight board with bow and twist.
    def board(s, a, b, up, w, h, mat='tar', seg=3, bow=.012, **k):
        a, b = np.asarray(a, float), np.asarray(b, float); seg = max(1, seg if s.d == 0 else 1); t = np.linspace(0, 1, seg + 1)[:, None]
        P = a + (b - a) * t; up = np.asarray(up, float); sd = nrm(np.cross(b - a, up))
        P = P + 4 * t * (1 - t) * (up * R(-bow, bow) + sd * R(-bow, bow) * .5)
        s.beam(P, up, w, h, mat, plank=(mat == 'tar'), twist=R(-1, 1) * bow * 1.6 if s.d == 0 else 0, **k)
    # Rounded stone: superellipsoid with low-frequency noise.
    def stone(s, ctr, dim, mat='stone', yaw=0, k=5., n=4, rough=.09, damp=.4, tilt=0, fn=None, oct=2, fr=1.3, rnd=None):
        n0 = n if n < 4 or n > 9 else n - 1 if n < 7 else n - 2; n = max(1, {0: n0, 1: max(2, n // 3), 2: max(1, n // 8)}[s.d]); g = np.linspace(-1, 1, n + 1); A, B = np.meshgrid(g, g, indexing='ij'); O = np.ones_like(A)
        fs = [(O, A, B), (-O, A, B), (A, O, B), (A, -O, B), (A, B, O), (A, B, -O)]; C = np.stack([np.stack(f, -1).reshape(-1, 3) for f in fs])
        Q = C / (np.abs(C) ** k).sum(-1, keepdims=True) ** (1 / k); off = R(0, 90, 3); dim = np.asarray(dim, float); half = dim / 2
        W = Q * half; q = W / dim.mean() * fr * 2 + off
        W = W * (1 + rough * 2 * fbm(q, oct)[..., None]) + rough * .5 * dim.min() * np.stack([fbm(q + 31, oct), fbm(q + 57, oct), fbm(q + 83, oct)], -1)
        if fn: W = fn(W)
        # far models: a stone near the ground has no underside
        G = np.arange((n + 1) ** 2).reshape(n + 1, n + 1); a, b, c, d = G[:-1, :-1].ravel(), G[1:, :-1].ravel(), G[:-1, 1:].ravel(), G[1:, 1:].ravel()
        F = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, c], 1)]); m = (n + 1) ** 2; I = np.concatenate([F + i * m for i in range(6) if s.d < 2 or i != 3 or (s.T[-1] @ np.r_[np.asarray(ctr, float), 1])[1] > 1.]); P = W.reshape(-1, 3)
        fnv = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); fnv[np.einsum('ij,ij->i', fnv, P[I].mean(1) - P.mean(0)) < 0] *= -1
        key = np.unique(np.round(C.reshape(-1, 3) * 512).astype(int), axis=0, return_inverse=True)[1].ravel(); acc = np.zeros((key.max() + 1, 3))
        for j in range(3): np.add.at(acc, key[I[:, j]], fnv)
        N = nrm(acc[key]); u0 = R(0, 1, 2); ax = [(2, 1), (2, 1), (0, 2), (0, 2), (0, 1), (0, 1)]; UV = np.concatenate([W[i][:, list(ax[i])] / TILE[mat] + u0 for i in range(6)])
        e = np.sort(np.abs(C).reshape(-1, 3), axis=1)[:, 1]; dm = damp(P + ctr) if callable(damp) else np.full(len(P), damp)
        D = np.stack([np.ones(len(P)), .5 + .5 * e * .96, np.clip(dm, 0, 1), np.full(len(P), R() if rnd is None else rnd)], 1)
        cy, sy, ct, st = np.cos(yaw), np.sin(yaw), np.cos(tilt), np.sin(tilt); M = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[ct, -st, 0], [st, ct, 0], [0, 0, 1]])
        s.add(mat, P @ M.T + ctr, N @ M.T, UV, D, I)
    # Grid surface from an (a,b,3) array of points.
    def grid(s, P, mat, damp=0, uv=None, flip=None, edge=None, rnd=None, closed=False):
        P = np.asarray(P, float); a, b = P.shape[:2]; du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1)
        if closed: dv[:, 0] = dv[:, -1] = (P[:, 1] - P[:, -2]) / 2
        N = nrm(np.cross(du, dv)); r = np.asarray(flip if flip is not None else V(0, 1, 0), float)
        if (N * r).sum() < 0: N = -N
        if uv is None:
            U = np.cumsum(np.r_[0, np.linalg.norm(np.diff(P.mean(1), axis=0), axis=1)]); Vv = np.c_[np.zeros(a), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)]
            uv = np.stack([np.repeat(U[:, None], b, 1), Vv], -1) / TILE[mat] + R(0, 1, 2)
        dm = damp(P) if callable(damp) else np.full((a, b), damp); g = np.full((a, b), .5) if edge is None else np.broadcast_to(edge, (a, b))
        D = np.stack([np.ones((a, b)), g, np.clip(dm, 0, 1), np.full((a, b), R() if rnd is None else rnd)], -1); G = np.arange(a * b).reshape(a, b); p, q, t, w = G[:-1, :-1].ravel(), G[1:, :-1].ravel(), G[:-1, 1:].ravel(), G[1:, 1:].ravel()
        s.add(mat, P, N, uv, D, np.concatenate([np.stack([p, q, w], 1), np.stack([p, w, t], 1)]))
    def tube(s, pts, r, mat='rope', sides=8, edge=None, damp=0, rnd=None):
        P = np.asarray(pts, float); n = len(P); r = np.broadcast_to(r, n)
        if s.d == 2: i = spare(P); P, r = P[i], r[i]; n = len(P)
        T = nrm(np.gradient(P, axis=0)); ref = V(0, 1, 0) if abs(T[0][1]) < .9 else V(1, 0, 0)
        U = nrm(ref - T[0] * (T[0] @ ref)); fr = []
        for i in range(n): U = nrm(U - T[i] * (T[i] @ U)); fr.append(U)
        U = np.array(fr); S = np.cross(T, U); sides = max(4, (min(sides, 5) if r.max() < .03 else sides) if s.d == 0 else sides // 2); sides = 3 if s.d == 2 and r.max() < .1 else sides; a = np.linspace(0, 2 * np.pi, sides + 1)
        N = np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * S[:, None]; Q = P[:, None] + N * r[:, None, None]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; uv = np.stack([np.repeat((a / (2 * np.pi))[None] * max(.05, float(np.max(r))) * 6.3, n, 0), np.repeat(L[:, None], sides + 1, 1)], -1) / TILE[mat] + R(0, 1, 2)
        G = np.arange(n * (sides + 1)).reshape(n, sides + 1); p, q, t, w = G[:-1, :-1].ravel(), G[1:, :-1].ravel(), G[:-1, 1:].ravel(), G[1:, 1:].ravel(); g = np.full((n, sides + 1), .5) if edge is None else np.repeat(np.broadcast_to(edge, n)[:, None], sides + 1, 1)
        D = np.stack([np.ones_like(g), g, np.full_like(g, damp), np.full_like(g, R() if rnd is None else rnd)], -1); s.add(mat, Q, N, uv, D, np.concatenate([np.stack([p, q, w], 1), np.stack([p, w, t], 1)]))
    def lathe(s, prof, mat, sides=32, ctr=(0, 0, 0), warp=None, edge=None, damp=0, inner=False, rnd=None):
        pr = np.asarray(prof, float); sides = {0: sides, 1: max(8, sides // 2), 2: max(6, sides // 4)}[s.d]; a = np.linspace(0, 2 * np.pi, sides + 1)
        r = np.repeat(pr[:, 0:1], sides + 1, 1); y = np.repeat(pr[:, 1:2], sides + 1, 1)
        if warp: r = warp(r, y, np.repeat(a[None], len(pr), 0))
        P = np.stack([r * np.cos(a), y, r * np.sin(a)], -1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]; mr = max(pr[:, 0].max(), .05)
        uv = np.stack([np.repeat((a * mr)[None], len(pr), 0), np.repeat(L[:, None], sides + 1, 1)], -1) / TILE[mat] + R(0, 1, 2)
        out = P * V(1, 0, 1) + 1e-6; s.push(tr(*ctr)); s.grid(P, mat, damp, uv, flip=(-out if inner else out), edge=edge if edge is None else np.asarray(edge)[:, None], closed=True, rnd=rnd); s.pop()
    def rope(s, a, b, sag=.1, r=.014, n=9, mat='rope', damp=0):
        a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n if s.d == 0 else 4)[:, None]; P = a + (b - a) * t; P[:, 1] -= (4 * t * (1 - t))[:, 0] * sag; s.tube(P, r, mat, 7, damp=damp)
    def coil(s, ctr, axis, r, turns=4, tr_=.014):
        ax = nrm(np.asarray(axis, float)); u = nrm(np.cross(ax, V(.31, .9, .2))); w = np.cross(ax, u); n = 14 * turns if s.d == 0 else 5 * turns; t = np.linspace(0, turns * 2 * np.pi, n)
        P = np.asarray(ctr) + (np.cos(t)[:, None] * u + np.sin(t)[:, None] * w) * r + ax * ((t / (2 * np.pi) - turns / 2) * tr_ * 2.1)[:, None]; s.tube(P, tr_, 'rope', 6)
    def merged(s):
        o = {}
        for m, L in s.m.items():
            b = 0; Is = []
            for q in L: Is.append(q[4] + b); b += len(q[0])
            o[m] = [np.concatenate([q[i] for q in L]) for i in range(4)] + [np.concatenate(Is), np.concatenate([q[5] for q in L])]
        return o
def tr(x=0, y=0, z=0, yaw=0, s=1, tilt=0, tiltz=0):
    c, n = np.cos(yaw), np.sin(yaw); M = np.eye(4); M[:3, :3] = np.array([[c, 0, n], [0, 1, 0], [-n, 0, c]]) * s
    cx, sx = np.cos(tilt), np.sin(tilt); cz, sz = np.cos(tiltz), np.sin(tiltz)
    M[:3, :3] = M[:3, :3] @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); M[:3, 3] = (x, y, z); return M
def bake_ao(o, rays=20, dist=1.6, ground=0., cull=False, skip=('net', 'cloth', 'sail')):
    P, I, b = [], [], 0
    for m, q in o.items():
        if m in skip: continue
        P.append(q[0]); I.append(q[4] + b); b += len(q[0])
    if not P: return
    if ground is not None: P.append(np.array([[-60, ground, -60], [60, ground, -60], [60, ground, 60], [-60, ground, 60]])); I.append(np.array([[0, 1, 2], [0, 2, 3]]) + b)
    t = BVHTree.FromPolygons(np.concatenate(P).tolist(), np.concatenate(I).tolist(), epsilon=0.)
    k = np.arange(rays) + .5; ph = np.arccos(np.sqrt(1 - k / rays)); th = np.pi * (1 + 5 ** .5) * k; H = np.stack([np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)], 1)
    for m, q in o.items():
        N = q[1]; A = np.where(np.abs(N[:, 2:3]) < .8, V(0, 0, 1), V(1, 0, 0)); X = nrm(np.cross(A, N)); Y = np.cross(N, X); O = q[5] + N * .035; a = np.zeros(len(N)); cast = t.ray_cast
        D = np.einsum('rk,vkj->vrj', H, np.stack([X, Y, N], 1))
        for i in range(len(N)):
            o_ = Vector(O[i]); s = 0.
            for d in D[i]:
                h = cast(o_, Vector(d), dist)[3]
                s += 1. if h is None else h / dist * .85
            a[i] = s / rays
        q[3][:, 0] = np.clip(a, .04, 1) ** 1.1
        if cull and m not in ('dark', 'glass', 'rope', 'turf', 'net', 'sail', 'cloth'):   # leave out triangles buried in walls or between stones
            I, P = q[4], q[0]; low = np.flatnonzero(a[I].max(1) < .075); T_ = P[I[low]]; ctr = T_.mean(1); hid = np.ones(len(low), bool)
            for w_ in ((1, 1, 1), (2, 2, .3), (.3, 2, 2), (2, .3, 2), (3, .5, .5), (.5, 3, .5), (.5, .5, 3)):
                w = np.array(w_) / sum(w_); S = np.einsum('tkj,k->tj', T_, w); Nt = nrm(q[1][I[low]].mean(1)); S = S + Nt * .012
                for i in np.flatnonzero(hid):
                    n = Nt[i]; x = nrm(np.cross(V(0, 0, 1) if abs(n[2]) < .8 else V(1, 0, 0), n)); y = np.cross(n, x); o_ = Vector(S[i])
                    for h_ in H:
                        h = cast(o_, Vector(h_[0] * x + h_[1] * y + h_[2] * n), dist)[3]
                        if h is None or h > .55: hid[i] = False; break
            q[4] = np.delete(I, low[hid], 0)
def dump(name, lods, outdir, meta=None, ao=True, rays=(20, 14, 10), dist=1.6, ground=0., cull=True):
    os.makedirs(outdir, exist_ok=True); man = dict(name=name, meta=meta or {}, lods=[]); f = open(f'{outdir}/{name}.bin', 'wb'); pos = 0
    for li, k in enumerate(lods):
        o = k.merged()
        if ao: bake_ao(o, rays[li], dist, ground, cull)
        L = {}
        for m, q in o.items():
            use, inv = np.unique(q[4], return_inverse=True); q = [x[use] for x in q[:4]] + [inv.reshape(-1, 3)]
            if not len(use): continue
            L[m] = dict(nv=len(q[0]), ni=int(q[4].size), off=pos)
            for arr in q[:3]: b = np.ascontiguousarray(arr.astype('f4')).tobytes(); f.write(b); pos += len(b)
            b = (np.clip(q[3], 0, 1) * 255 + .5).astype('u1').tobytes(); f.write(b); pos += len(b); b = q[4].astype('u4').tobytes(); f.write(b); pos += len(b)
        man['lods'].append(L)
    json.dump(man, open(f'{outdir}/{name}.json', 'w')); print(name, [sum(e['ni'] // 3 for e in L.values()) for L in man['lods']], flush=True)
