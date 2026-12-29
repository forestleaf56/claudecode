"""The Reach's rarer things, built with the tools of actor-beasts.py. Usage: actor-fiends.py [tarn ...]. Original designs."""
import sys, os, importlib.util; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
_s = importlib.util.spec_from_file_location('beasts', os.path.join(HERE, 'actor-beasts.py')); _m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m); globals().update({k: v for k, v in vars(_m).items() if not k.startswith('__')})
def quad(mid, front, hind):
    """Four-legged skeleton for src/actors/beast.js: mid = body bones by name, front/hind = the left leg's four joints."""
    J = dict(mid); chain = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head', 'jaw']; P = {b: a for a, b in zip([None] + chain, chain)}; P |= {'tail0': 'hips', 'tail1': 'tail0', 'tail2': 'tail1', 'tail3': 'tail2'}
    for s, k in (('L', 1), ('R', -1)):
        for names, pts, root in ((('scap', 'arm', 'fore', 'paw'), front, 'chest'), (('thigh', 'shin', 'hock', 'pad'), hind, 'hips')):
            for i, (n, p) in enumerate(zip(names, pts)): J[f'{n}.{s}'] = (p[0] * k, p[1], p[2]); P[f'{n}.{s}'] = f'{names[i - 1]}.{s}' if i else root
    return J, P
def weigh(m, body):
    """Give loose parts the weights of the nearest hide."""
    from mathutils.kdtree import KDTree
    kd = KDTree(len(body.p)); [kd.insert(Vector(p), i) for i, p in enumerate(body.p)]; kd.balance(); m.w = np.array([body.w[kd.find(Vector(p))[1]] for p in m.p]); return m
def one(m, body, p):
    """The whole part follows the hide at p."""
    m.w = np.tile(body.w[np.argmin(((body.p - p) ** 2).sum(1))], (len(m.p), 1)); return m
def unbridge(m, bones):
    """Drop the few faces that would stretch across an open mouth."""
    h, j = m.w[:, bones.index('head')][m.tri], m.w[:, bones.index('jaw')][m.tri]; m.tri = m.tri[~((h.max(1) > .6) & (j.max(1) > .6))]; return m
def part(m, keep):
    t = m.tri[keep]; u = np.unique(t); r = -np.ones(len(m.p), int); r[u] = np.arange(len(u)); return Mesh(m.p[u].copy(), m.n[u], m.uv[u].copy(), r[t], m.w[u], m.tint[u].copy(), m.mat[u].copy())

def plank(c, across, w, t):
    """A sawn timber along c: across = the direction of its width, w and t per point. Sharp edges, grain along it."""
    n = len(c); w = np.broadcast_to(w, n); t = np.broadcast_to(t, n); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); A = V(*across) - T * (T @ V(*across))[:, None]; A /= np.linalg.norm(A, axis=1, keepdims=True); N = np.cross(T, A); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    v = np.stack([c + A * (w * a)[:, None] / 2 + N * (t * b)[:, None] / 2 for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))], 1).reshape(-1, 3); f, uv = [[3, 2, 1, 0], [4 * n - 4, 4 * n - 3, 4 * n - 2, 4 * n - 1]], [np.array([[0, 0], [.1, 0], [.1, .1], [0, .1]])] * 2
    for i in range(n - 1):
        for j in range(4): k = (j + 1) % 4; o = j * .37; h = (w if j % 2 == 0 else t)[i]; f.append([4 * i + j, 4 * i + k, 4 * i + 4 + k, 4 * i + 4 + j]); uv.append(np.array([[s[i], o], [s[i], o + h], [s[i + 1], o + h], [s[i + 1], o]]))
    return solid(v, f, uv, angle=.7)

# ---------- the Tarn Mother ----------
def tarn():
    """A very old thing of the deep water, broad and blind-pale about the eyes. She lay round a sunk bell for forty years: the boat that carried it is
    grown into her back, her spawn glows in the hollow where the bell stood, and she hunts with two great ringed eardrums."""
    clear(); rng = np.random.default_rng(31)
    J, PAR = quad({'hips': (0, 1.35, -1.45), 'spine1': (0, 1.48, -.75), 'spine2': (0, 1.55, 0), 'chest': (0, 1.48, .75), 'neck1': (0, 1.42, 1.35), 'neck2': (0, 1.40, 1.80), 'head': (0, 1.42, 2.15), 'jaw': (0, 1.27, 2.20), 'tail0': (0, 1.08, -2.0), 'tail1': (0, .80, -2.8), 'tail2': (0, .55, -3.6), 'tail3': (0, .40, -4.25)},
                  [(.68, 1.62, .85), (.90, 1.40, 1.02), (1.32, .95, .72), (1.26, .20, 1.14)], [(.62, 1.20, -1.45), (1.04, .82, -1.02), (1.02, .46, -1.66), (1.02, .13, -1.44)])
    HM = [(0, 2.32, -.22), (.50, .44, .78)]
    wr = np.random.default_rng(8); WT = [] # glands: rows down each side of the spine, over the brow and jaw, scattered on the flank
    for i in range(150):
        k = i % 5; z = wr.uniform(-2.6, 1.5); WT.append(((wr.uniform(.42, .72), 0, z) if k < 2 else (wr.uniform(.2, .75), 0, wr.uniform(2.0, 3.2)) if k == 2 else (wr.uniform(.8, 1.15), 0, wr.uniform(-1.8, 1.3))) + (wr.uniform(.035, .095) * (1 if k < 2 else .7), k))
    def glands(p):
        g = np.zeros(len(p)); x = np.abs(p[:, 0]); up = np.clip((p[:, 1] - 1.0) / .2, 0, 1)
        for wx, _, wz, r, k in WT: d2 = (x - wx) ** 2 + (p[:, 2] - wz) ** 2; m = d2 < (3 * r) ** 2; g[m] = np.maximum(g[m], r * np.exp(-(d2[m] / (r * r)) ** 1.5))
        return g * up * (ell(p, *HM) > .04) * ~((np.abs(x - .5) < .16) & (np.abs(p[:, 2] - 2.78) < .16))
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0, y=0: ell(q, c, r, t, y); x, y, z = q.T
        d = E((0, 1.10, .05), (1.02, .78, 1.55)); d = smin(d, E((0, 1.36, .95), (.92, .60, .78)), .3); d = smin(d, E((0, 1.14, -1.35), (.78, .60, .82)), .3); d = smin(d, E((0, 1.72, -.18), (.80, .50, 1.18)), .3)
        d = smin(d, C((0, 1.42, 1.2), (0, 1.42, 2.1), .66, .54), .25); d = smin(d, E((0, .98, 1.75), (.52, .40, .62)), .22); d = -smin(-d, ell(q, *HM), .10)
        d = smin(d, E((0, 1.50, 2.55), (.82, .35, .82), .06), .14); d = smin(d, E((0, 1.42, 3.02), (.66, .23, .50), .08), .14); d = smin(d, E((.42, 1.76, 2.62), (.19, .14, .26), .1), .09); d = smin(d, E((.60, 1.50, 2.30), (.26, .30, .34)), .1)
        d = -smin(-d, E((.86, 1.50, 2.24), (.11, .26, .27)), .03); d = -smin(-d, E((.535, 1.775, 2.80), (.085, .080, .085)), .025); d = -smin(-d, E((.16, 1.585, 3.44), (.045, .03, .05)), .02)
        d = smin(d, E((0, 1.13, 2.72), (.71, .19, .76), -.05), .02); gape = 1.285 + .05 * np.clip((z - 2.5) / .9, 0, 1) - .09 * np.clip((x - .35) / .4, 0, 1) ** 2; mouth = np.maximum(np.abs(y - gape) - .044, 2.30 + .25 * np.clip(x, 0, 1) - z); d = -smin(-d, mouth, .02); d = -smin(-d, E((0, 1.27, 2.78), (.52, .10, .55)), .03)
        d = smin(d, E((.72, 1.40, .95), (.32, .50, .44)), .16); d = smin(d, C((.85, 1.40, 1.02), (1.32, .95, .72), .27, .185), .12); d = smin(d, E((1.36, .93, .68), (.17, .19, .19)), .08); d = smin(d, C((1.32, .95, .72), (1.26, .26, 1.10), .20, .125), .08); d = smin(d, E((1.26, .14, 1.22), (.20, .10, .22)), .08)
        d = smin(d, E((.72, 1.02, -1.35), (.32, .42, .50)), .16); d = smin(d, C((.65, 1.18, -1.45), (1.04, .82, -1.02), .27, .17), .12); d = smin(d, C((1.04, .82, -1.02), (1.02, .46, -1.66), .165, .105), .08); d = smin(d, C((1.02, .46, -1.66), (1.02, .14, -1.46), .105, .10), .06)
        for ox, oz, l_ in ((1.26, 1.24, .52), (1.02, -1.38, .40)):
            for a in (-.85, -.28, .28, .85): d = smin(d, C((ox, .10, oz), (ox + math.sin(a) * l_, .040, oz + math.cos(a) * l_), .068, .034), .035); d = smin(d, E((ox + math.sin(a) * l_, .042, oz + math.cos(a) * l_), (.050, .038, .050)), .02)
            d = smin(d, E((ox, .045, oz + l_ * .36), (l_ * .62, .020, l_ * .46)), .03)
        d = smin(d, C((0, 1.10, -1.85), (0, .76, -2.85), .44, .27), .25); d = smin(d, C((0, .76, -2.85), (0, .50, -3.85), .27, .13), .12); d = smin(d, C((0, .50, -3.85), (0, .36, -4.60), .13, .03), .08); d = smin(d, E((0, .82, -3.30), (.045, .46, 1.25), .22), .07)
        side = np.clip((x - .45) / .3, 0, 1) * np.clip((1.75 - y) / .3, 0, 1) * np.clip((y - .45) / .2, 0, 1) * np.clip((1.5 - z) / .3, 0, 1) * np.clip((z + 2.3) / .4, 0, 1); d = d - .040 * side * np.maximum(0, np.sin((z + .25 * (y - 1.1)) * 2 * np.pi / .27)) ** 1.6
        nk = np.exp(-((z - 1.55) / .30) ** 2) * np.clip((1.5 - y) / .5, 0, 1); d = d - .035 * nk * np.maximum(0, np.sin(z * 2 * np.pi / .15)) ** 1.5; up = np.clip((y - 1.2) / .5, 0, 1); return d - .035 * noise(p, 5, 1) * np.clip((y - .5) / .5, 0, 1) - .022 * up * np.maximum(0, noise(p, 17, 4)) ** 1.0 - .010 * noise(p, 34, 6) - .62 * glands(p) + .016 * np.clip(1 - np.abs(noise(p, 11, 12)) * 4, 0, 1)
    P, F = nets(f, (-1.95, -.02, -4.75), (1.95, 2.50, 3.70), .036)
    segs = [('hips', J['hips'], J['spine1'], .7), ('spine1', J['spine1'], J['spine2'], .75), ('spine2', J['spine2'], J['chest'], .78), ('chest', J['chest'], J['neck1'], .7), ('neck1', J['neck1'], J['neck2'], .55), ('neck2', J['neck2'], J['head'], .45), ('head', J['head'], (0, 1.5, 3.3), .45), ('jaw', (0, 1.10, 2.4), (0, 1.10, 3.2), .30), ('tail0', J['tail0'], J['tail1'], .35), ('tail1', J['tail1'], J['tail2'], .3), ('tail2', J['tail2'], J['tail3'], .25), ('tail3', J['tail3'], (0, .36, -4.6), .2)] + mirror([('scap.L', (.68, 1.6, .8), J['arm.L'], .34), ('arm.L', J['arm.L'], J['fore.L'], .27), ('fore.L', J['fore.L'], J['paw.L'], .20), ('paw.L', J['paw.L'], (1.26, .05, 1.6), .20), ('thigh.L', J['thigh.L'], J['shin.L'], .32), ('shin.L', J['shin.L'], J['hock.L'], .18), ('hock.L', J['hock.L'], J['pad.L'], .13), ('pad.L', J['pad.L'], (1.02, .05, -1.05), .16)])
    bones = list(J); jw, hd = bones.index('jaw'), bones.index('head'); W = skinned(P, bones, PAR, segs, F=F); ax = np.abs(P[:, 0]); gape = 1.285 + .05 * np.clip((P[:, 2] - 2.5) / .9, 0, 1) - .09 * np.clip((ax - .35) / .4, 0, 1) ** 2; fr = np.clip((P[:, 2] - 2.32 - .22 * ax) / .16, 0, 1)[:, None]; top = P[:, 1] > gape; I = np.eye(len(bones)); W = np.where(top[:, None], W * (1 - fr) + I[hd] * fr, W * (1 - fr) + I[jw] * fr)
    olive, dark, pale, moss, mouthc = lin(0x2b2d20), lin(0x0d0f0a), lin(0x7d745d), lin(0x36401f), lin(0x3a1613)
    def tint(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; b = np.clip((1.05 - y) / .55 - n[:, 1] * .45 + noise(p, 4, 3) * .35, 0, 1)[:, None]; k = np.clip(noise(p, 6, 2) * 1.7 + n[:, 1] * .5 - .1, 0, 1)[:, None]; c = olive * (1 - k) + dark * k; c = c * (1 - b * .85) + pale * b * .85; sp = np.clip(noise(p, 15, 9) * 3 - 1.5, 0, 1)[:, None] * (1 - b); c = c * (1 - .6 * sp) + lin(0x8a8250) * .6 * sp
        leg = np.clip((.55 - y) / .4, 0, 1)[:, None] * (x > .85)[:, None]; c = c * (1 - leg * .85) + dark * leg * .85; inn = ((ell(np.stack([x, y, z], 1), (0, 1.27, 2.78), (.60, .13, .62)) < .02) & (z > 2.25))[:, None]; c = np.where(inn, mouthc * .7, c); hol = (ell(p, HM[0], tuple(1.06 * v for v in HM[1])) < 0)[:, None]; c = np.where(hol, lin(0x2c3a26), c); gl = np.clip(glands(p) / .05, 0, 1)[:, None]; c = c * (1 - .55 * gl) + lin(0x77693c) * .55 * gl; cr = np.clip(1 - np.abs(noise(p, 11, 12)) * 4, 0, 1)[:, None]; return c * (1 - .5 * cr) * (1 + .30 * noise(p, 22, 8))[:, None]
    body = body_mesh(P, F, W, 'hide', tint); body.uv *= .8; g = np.clip(noise(body.p, 5, 7) * 1.6 + body.n[:, 1] * 1.0 - .62, 0, 1) * np.clip((body.p[:, 1] - 1.55) / .25, 0, 1) * (body.p[:, 2] < 1.6) * (ell(body.p, *HM) > .02); g = np.clip(g * 2.2 + .5 * noise(body.p, 26, 11) * (g > 0), 0, 1)[:, None]; body.tint[:] = body.tint * (1 - g) + moss * (1 + .35 * noise(body.p, 13, 5))[:, None] * g
    bt = tree([body]); parts = []; roots = []; cards = []; eggs = []; drums = []
    rim = lambda a, k=1.0: V(math.sin(a) * HM[1][0] * k, 0, HM[0][2] + math.cos(a) * HM[1][2] * k)
    def ground(x, z, y=3.4): h = bt.ray_cast(Vector((x, y, z)), Vector((0, -1, 0)), 4); return np.array(h[0]) if h[0] is not None else V(x, 1.9, z)
    # the boat: ribs standing out of her back either side of the hollow, two strakes still nailed to them
    tops = {}
    for s in (1, -1):
        for i, z in enumerate(np.linspace(-1.12, .62, 6)):
            wd = .62 - .20 * ((z + .25) / .9) ** 2; o = ground(s * wd, z); hgt = [.75, 1.25, 1.05, 1.42, 1.18, .62][i if s > 0 else 5 - i] * rng.uniform(.85, 1.08); q = spline([o - V(s * .06, .28, 0), o + V(s * .08, .10, 0), o + V(s * .30, .42 * hgt, -.05), o + V(s * .36, .80 * hgt, -.12), o + V(s * .26, 1.12 * hgt, -.20)], 18); m = plank(q + rng.normal(0, .004, (18, 3)), (0, 0, 1), .17 * np.interp(np.arange(18), [0, 12, 15, 16, 17], [1.1, .85, .75, .5, .08]), .085); m.p += m.n * (.012 * noise(m.p, 20, i + 3))[:, None]; mat(m, 'wood', 0x2b241c, .7); m.tint *= (.55 + .6 * np.clip((m.p[:, 1] - 1.8) / 1.0, 0, 1))[:, None]; parts.append(one(m, body, o)); tops[s, i] = q
    for s, lv, i0, i1 in ((1, 7, 0, 4), (1, 11, 1, 3), (-1, 6, 1, 5), (-1, 10, 2, 4)):
        q = [tops[s, i][lv] + V(s * .055, rng.uniform(-.02, .02), 0) for i in range(i0, i1 + 1)]; q = [q[0] + V(0, -.02, -.17)] + q + [q[-1] + V(0, -.05, .15)]; c = spline(q, 20); c = c + .7 * (np.linspace(c[0], c[-1], 20) - c) * V(.3, 1, .3); m = plank(c, (0, 1, 0), .25 * np.interp(np.arange(20), [0, 1, 3, 16, 18, 19], [.2, .7, 1, 1, .8, .3]), .045); m.p += m.n * (.010 * noise(m.p, 22, lv))[:, None]; mat(m, 'wood', 0x352c22, .7); parts.append(weigh(m, body))
    # the yoke the bell hung from, fallen across, with an iron strap, a snapped rope and green run down from it
    a, b_ = V(-.86, 2.72, -.62), V(.80, 3.02, .12); c = spline([a, (a + b_) / 2 + V(0, .09, 0), b_], 16); m = tube(c, .105 * np.interp(np.arange(16), [0, 7, 15], [.8, 1.15, .8]), 9, squash=.85); m.p += m.n * (.010 * noise(m.p, 18, 5))[:, None]; mat(m, 'wood', 0x3f362b, .6); gr = np.exp(-((np.linalg.norm(m.p - (a + b_) / 2, axis=1)) / .26) ** 2)[:, None]; m.tint = m.tint * (1 - gr) + lin(0x3d5c4c) * gr; parts.append(one(m, body, V(0, 2.0, -.2)))
    mid = (a + b_) / 2 + V(0, .07, 0); dr = (b_ - a) / np.linalg.norm(b_ - a)
    for o in (-.13, .13): t = np.linspace(0, 2 * np.pi, 25); sd = np.cross(dr, V(0, 1, 0)); sd /= np.linalg.norm(sd); u = np.cross(sd, dr); parts.append(one(mat(tube(np.array([mid + dr * o + (u * math.cos(k) + sd * math.sin(k)) * .137 for k in t]), .020, 6, cap=False), 'iron', 0x6a625a, .9), body, V(0, 2.0, -.2)))
    for k, l_ in ((0, .62), (1, .95), (2, .40)): o = mid + dr * (k - 1) * .05 - V(0, .1, 0); q = spline([o, o + V(.02, -l_ * .5, .03), o + V(rng.uniform(-.1, .1), -l_, rng.uniform(-.1, .1))], 12); parts.append(one(mat(tube(q, .024 * np.interp(np.arange(12), [0, 9, 11], [1, 1, 1.5]), 6), 'boucle', 0x5a4c36, .7), body, V(0, 2.0, -.2)))
    # spawn in the hollow
    for i in range(120):
        a_, r_ = rng.uniform(0, 6.28), math.sqrt(rng.uniform(0, 1)) * .92; o = V(math.sin(a_) * r_ * .50, 0, HM[0][2] + math.cos(a_) * r_ * .76); o = ground(o[0], o[2], 2.6); r = rng.uniform(.045, .095) * (1.15 - .5 * r_); m = lathe([(r * math.sin(t), r * math.cos(t)) for t in np.linspace(.02, 3.12, 8)], 12); m.p += o + V(0, r * .5 + .05 * (1 - r_), 0); mat(m, 'bone', 0xb8c49a, 0, 1. if rng.random() < .62 else 0.); eggs.append(one(m, body, V(0, 1.9, -.2)))
    # eardrums, ringed like a cast bell seen from below
    for s in (1, -1):
        pr = [(.004, .030)]; pr += [(r, .030 - .10 * r + (.016 if i % 4 < 2 else 0)) for i, r in enumerate(np.linspace(.03, .25, 23))]; m = lathe([(r, y) for r, y in pr] + [(.275, -.02)], 36); m.p = np.stack([m.p[:, 1] * s, m.p[:, 0] * 1.02, m.p[:, 2] * 1.0 * s], 1); m.n = np.stack([m.n[:, 1] * s, m.n[:, 0], m.n[:, 2] * s], 1); m.tri = m.tri[:, ::-1].copy(); rr = np.linalg.norm(m.p[:, 1:], axis=1); m.p += V(.765 * s, 1.50, 2.24); mat(m, 'leather', 0x453d28, .2); m.tint *= (.55 + .75 * (np.sin(rr * 2 * np.pi / .0436) > 0))[:, None]; m.tint[rr < .06] = lin(0x2e2a1a); drums.append(m.rigid('head', bones))
    # strainers under the lip, barbels, gill plumes
    lip = lambda t: V(math.sin(t) * .70, 1.335 - .09 * max(0, abs(math.sin(t)) * .70 - .35) ** 2 / .16, 2.60 + math.cos(t) * .80)
    for t in np.linspace(-1.45, 1.45, 84):
        o = lip(t) * [.93, 1, 1] - V(0, 0, .06); l_ = rng.uniform(.10, .17) * (1 - .3 * abs(t) / 1.45); q = spline([o + V(0, .04, 0), o - V(0, l_ * .5, .01), o - V(0, l_, .035)], 5); parts.append(mat(tube(q, .0135 * V(1, .95, .8, .5, .1), 5, squash=.5, up=(math.cos(t), 0, -math.sin(t))), 'bone', 0x5d4f36 if rng.random() < .6 else 0x332a1e, .4).rigid('head', bones))
    for s in (1, -1):
        for k, (t, l_, r) in enumerate(((.42, .75, .034), (.72, 1.0, .040), (1.02, .8, .034))): o = lip(t * s) + V(0, .05, 0); w = V(math.sin(t) * s, 0, math.cos(t)); q = spline([o - w * .05, o + w * .16 + V(0, .02, 0), o + w * .30 + V(0, -.30 * l_, 0), o + w * .24 + V(s * .06, -.70 * l_, .02), o + w * .40 + V(s * .10, -.98 * l_, .08)], 20); m = tube(q, np.linspace(r, .006, 20), 7); parts.append(mat(m, 'hide', 0x352c20, .2).rigid('head', bones))
        for k in range(4):
            o = V(s * .74, 1.62 - .13 * k, 1.92 - .05 * k); d = V(s * 1., .62 - .34 * k, -.62); d /= np.linalg.norm(d); l_ = (.85, .95, .85, .62)[k]; q = spline([o - d * .10, o + d * l_ * .4, o + d * l_ * .8 - V(0, .08, 0), o + d * l_ - V(0, .24, .06)], 16); parts.append(mat(tube(q, np.linspace(.050, .012, 16), 7), 'hide', 0x35201b, .1).rigid('neck2', bones))
            for i in range(90): j = int(rng.uniform(2, 16)); e = np.cross(d, V(rng.normal(), rng.normal(), rng.normal())); e /= np.linalg.norm(e); e = e * .8 + d * .55; n_ = rng.uniform(.16, .34); cd = card(spline([q[j], q[j] + e * n_ * .5, q[j] + e * n_ - V(0, .07, 0)], 4), np.tile(np.cross(e, d), (4, 1)), .040, .018, int(rng.integers(0, 4))); cd.tint[:] = lin(0x4a1f1a) * rng.uniform(.4, 1.5); cards.append(cd.rigid('neck2', bones))
    # reeds and roots she has gathered
    for i in range(44):
        s = rng.choice([-1, 1]); o = ground(s * rng.uniform(.45, .85), rng.uniform(-1.3, 1.0)); d = V(s * rng.uniform(.0, .5), 1, rng.uniform(-.5, .1)); d /= np.linalg.norm(d); l_ = rng.uniform(.25, .80); q = spline([o - d * .08, o + d * l_ * .5, o + d * l_ + V(s * .08, -.05, -.03)], 7); m = tube(q, rng.uniform(.006, .011) * V(1, 1, 1, 1, .9, .7, .2), 5); mat(m, 'wood', 0xffffff, .3); m.tint[:] = lin([0x7d7146, 0x5b5c33, 0x39371f][rng.integers(3)]) * rng.uniform(.6, 1.2); roots.append(one(m, body, o))
    for i in range(34):
        s = rng.choice([-1, 1]); z = rng.uniform(-1.4, 1.1); q = []
        for t in np.linspace(0, 1, 12): a_ = .35 + t * 1.5; h = bt.ray_cast(Vector((s * math.sin(a_) * 2, 1.15 + math.cos(a_) * 2, z + .25 * math.sin(t * 4 + z * 3))), Vector((-s * math.sin(a_), -math.cos(a_), 0)), 2); h[0] is not None and q.append(np.array(h[0]) + np.array(h[1]) * .012)
        if len(q) < 5: continue
        e = q[-1]; l_ = rng.uniform(.15, .5); q += [e + V(s * .04, -l_ * .5, 0), e + V(s * .02, -l_, rng.uniform(-.1, .1))]; m = tube(spline(q, 22), np.linspace(rng.uniform(.016, .036), .004, 22), 6); roots.append(weigh(mat(m, 'bark', 0x2e261d, .3), body))
    ey = eyeballs([(.500, 1.765, 2.750), (-.500, 1.765, 2.750)], .092, J); ey.mat[:, 0] = L['bone']; ey.mat[:, 3] = 1; fw = (ey.p - V(0, 1.765, 2.75)) * [1, 1, 1]; fw[:, 0] = np.abs(fw[:, 0]) - .50; pu = (fw @ (V(.5, .12, .85) / np.linalg.norm(V(.5, .12, .85)))) / .092; ey.tint[:] = lin(0xb9b98e) * np.interp(pu, [-1, .55, .72, .80, 1], [.35, .8, 1.1, .25, .12])[:, None]; ey.mat[pu > .76, 3] = 0; core = unbridge(body, bones); outfit = join([core] + parts + roots)
    down = lambda p, n: V(n[0] * .4, -1., -.25); L_ = lambda p: .16 + .26 * np.clip((1.9 - p[1]) / .8, 0, 1) + (.25 if p[2] > 1.2 and p[1] < 1.1 else 0); clr = lambda p: (lin(0x2b3417) if rng.random() < .5 else lin(0x17150e))
    kp = lambda c, n: (c[:, 1] > .75) * (np.abs(c[:, 0]) < 1.05) * (c[:, 2] > -2.6) * ((c[:, 2] < 1.5) * (.35 + np.clip(noise(c, 5, 7) * 2, 0, 1.5)) + .7 * (c[:, 2] > 1.5) * (c[:, 2] < 2.0) * (c[:, 1] > 1.6) + 1.2 * (c[:, 1] < 1.15) * (c[:, 2] > 2.2)) * (ell(c, *HM) > .05); hair = join([fur(None, body, 1900, kp, down, L_, lambda p: .065, clr, rng, 4, .02, .10, (0, 4), .5)] + cards)
    near = dict(outfit=join([unbridge(decimate(outfit, 46000 / len(outfit.tri), True), bones)] + [ey, join(eggs)] + drums), hair=hair); near['outfit'].w = near['outfit'].w; e2 = [decimate(join(eggs), .30)]
    far = dict(outfit=join([unbridge(decimate(core, 6000 / len(core.tri), True), bones), join(parts[:17]), decimate(join(parts[17:]), .10), decimate(ey, .6), decimate(join(drums), .3)] + e2), hair=join([fur(None, body, 420, kp, down, lambda p: L_(p) * 1.1, lambda p: .11, clr, rng, 2, .02, .12, (0, 4), .35)] + cards[::5])); finish('tarn', J, PAR, near, far, dict(kind='tarn', height=2.3, jaw=[0, 1.2, 3.0]))

# ---------- the three that walk ----------
def hoop(bvh, b, ys, offs, layer, tint, c=(0, 0), n=56, arc=None, thick=.006, wear=.5, bone=None, conv=16, dent=.004, seed=0, rmax=.5):
    """A plate bent round the body: one row per height in ys, standing offs away from what it covers. arc = (from, to) in degrees leaves a gap."""
    a0, a1 = arc or (0, 360); a = np.radians(np.linspace(a0, a1, n + (0 if arc is None else 1), endpoint=arc is not None)); rows = []
    for y, o in zip(ys, offs): r = outline(bvh, y, 72, c, rmax, conv)[1]; rr = np.interp(a % (2 * np.pi), np.linspace(0, 2 * np.pi, 73), np.r_[r, r[0]]) + o; rows.append(np.stack([np.sin(a) * rr + c[0], np.full(len(a), float(y)), np.cos(a) * rr + c[1]], 1))
    return sheet(rows, b, layer, tint, arc is None, thick, wear, bone, dent, seed)
def sheet(rows, b, layer, tint, closed, thick=.006, wear=.5, bone=None, dent=.004, seed=0, hem=.012):
    v = np.array(rows); m_, n = v.shape[:2]; v = v.reshape(-1, 3); v = v + (noise(v, 14, seed) * dent)[:, None] * V(1, .3, 1); f, uv = [], []; w = np.linalg.norm(v[:n] - np.roll(v[:n], 1, 0), axis=1).mean()
    for i in range(m_ - 1):
        for j in range(n if closed else n - 1): k = (j + 1) % n; f.append([(i + 1) * n + j, (i + 1) * n + k, i * n + k, i * n + j]); h0, h1 = [np.linalg.norm(v[:(q + 1) * n].reshape(-1, n, 3)[1:, 0] - v[:(q + 1) * n].reshape(-1, n, 3)[:-1, 0], axis=1).sum() for q in (i, i + 1)]; uv.append(np.array([[j * w, h1], [(j + 1) * w, h1], [(j + 1) * w, h0], [j * w, h0]]))
    c = v.mean(0); nm = np.array([np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]) @ (v[q].mean(0) - V(c[0], v[q].mean(0)[1], c[2])) for q in f]).sum()
    if nm < 0: f = [q[::-1] for q in f]; uv = [q[::-1] for q in uv]
    W = b.weights(v) if bone is None else np.tile(np.eye(len(BONES))[B(bone)[0]], (len(v), 1)); return mat(cloth(b, v, f, uv, hem, thick, W, 4 if bone is None else 0), layer, tint, wear)
def limb(b, a, c, s, t0, t1, r0, r1, layer, tint, wear=.5, n=24, bone=None, flare=0., arc=None, squash=1.):
    """A tapered sleeve of plate round a limb, following one bone."""
    p, q = b.joint[f'{a}.{s}'], b.joint[f'{c}.{s}']; d = q - p; L_ = np.linalg.norm(d); d /= L_; x = np.cross(d, V(0, 0, 1.)); x /= np.linalg.norm(x); y = np.cross(d, x); th = np.radians(np.linspace(*(arc or (0, 360)), n, endpoint=arc is not None)); rows = []
    for k in np.linspace(0, 1, 7): r = r0 + (r1 - r0) * k + flare * (abs(k - .5) * 2) ** 3; o = p + d * L_ * (t0 + (t1 - t0) * k); rows.append(o + (x * np.cos(th)[:, None] + y * np.sin(th)[:, None] * squash) * r)
    m = sheet(rows, b, layer, tint, arc is None, .005, wear, bone or f'{a}.{s}', .002, 1, .008); return m
def lump(c, r, rng, layer, tint, wear=.3, seg=8, rough=.35):
    m = lathe([(math.sin(t), math.cos(t)) for t in np.linspace(.02, 3.12, seg - 1)], seg); k = 1 + rough * noise(m.p, 3.1, int(rng.integers(999))); m.p = m.p * k[:, None] * V(*(np.ones(3) * r)) * rng.uniform(.75, 1.25, 3); a = rng.uniform(0, 6.28); R_ = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); m.p = m.p @ R_ + V(*c); m.n = m.n @ R_; m.uv = m.uv * r; return mat(m, layer, tint, wear)
def grip(b, s='R'): return (b.joint[f'hand.{s}'] * .25 + b.joint[f'f31.{s}'] * .75) + V(0, -.028, .0)
def human_out(name, b, near, far, hair, hfar, h):
    JT = {k: b.joint[k] for k in BONES}; n = dict(outfit=near); f = dict(outfit=far)
    if hair is not None: n['hair'] = hair; f['hair'] = hfar
    g = grip(b); finish(name, JT, PARENT, n, f, dict(kind=name, height=h) | (dict(grip=g.tolist(), gripAxis=[0., 0., 1.], axeHeel=(g - V(0, .1, 0)).tolist()) if name != 'wight' else {}))

def wight():
    """What was left in the kiln when nobody drew it: a labourer's shape in fired clay and ash, cracked over live embers, a beehive kiln for a head."""
    clear(); rng = np.random.default_rng(4); b = Body(tall=1.94, sex=1., age=.6, muscle=.80, weight=.42, height=.5, race=(.3, .3, .4), detail={}); J = b.joint; ny = J['neck'][1]; allv = lambda v, W: W[:, B('head', 'jaw')].sum(1) < .75
    sk = skin(b, allv, True, whole=True); hands = np.clip(sk.w[:, [i for i, n in enumerate(BONES) if n[:4] == 'hand' or n[0] == 'f' and n[1].isdigit()]].sum(1), 0, 1); from mathutils.kdtree import KDTree
    seeds = []; kd = None; order = rng.permutation(len(sk.p)); G = {}
    for i in order: # cells, finer on the hands
        p = sk.p[i]; r = .112 * (1 - .66 * hands[i]) * (.55 + .9 * ((i * 37) % 10) / 10); key = tuple((p / .1).astype(int)); near_ = [q for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for q in G.get((key[0] + dx, key[1] + dy, key[2] + dz), ())]
        if all(np.linalg.norm(p - q) > r for q in near_): G.setdefault(key, []).append(p); seeds.append(p)
    kd = KDTree(len(seeds)); [kd.insert(Vector(p), i) for i, p in enumerate(seeds)]; kd.balance(); jig = sk.p + np.stack([noise(sk.p, 26, k) for k in (1, 2, 3)], 1) * .010 * (1 - .7 * hands)[:, None]; near2 = [kd.find_n(Vector(p), 2) for p in jig]; cell = np.array([q[0][1] for q in near2]); gap = np.array([q[1][2] - q[0][2] for q in near2]); w_ = .0075 * (1 - .55 * hands) * np.clip(1 + 1.1 * noise(sk.p, 3.5, 6), .12, 2.4)
    lift = rng.uniform(.002, .020, len(seeds))[cell] * (1 - .8 * hands); edge = np.clip((gap - w_) / (.022 * (1 - .6 * hands)), 0, 1); p2 = sk.p + sk.n * (lift * np.sqrt(edge) - .004 * (1 - edge) + .005 * noise(sk.p, 40, 9) * (1 - hands))[:, None]
    keep = ~((gap[sk.tri] < w_[sk.tri]).sum(1) >= 2); pl = part(Mesh(p2, sk.n, sk.uv, sk.tri, sk.w, sk.tint, sk.mat), keep); u = np.unique(sk.tri[keep]); cc = cell[u]; dark = rng.random(len(seeds))[cc] < np.interp(pl.p[:, 1], [.3, 1.0, 1.7], [.70, .35, .55]); ob = obj_from(pl.p, pl.tri.tolist()); no = np.empty(len(pl.p) * 3); ob.data.vertices.foreach_get('normal', no); bpy.data.objects.remove(ob); pl.n = no.reshape(-1, 3)
    a_, b_ = np.abs(pl.n[:, 0]), np.abs(pl.n[:, 2]); pl.uv = np.stack([np.where(a_ > b_, pl.p[:, 2], pl.p[:, 0]), pl.p[:, 1]], 1) + rng.uniform(0, 3, (len(seeds), 2))[cc]; pl.mat[:, 0] = np.where(dark, L['bark'], L['wood']); pl.uv *= np.where(dark, REP['bark'], 3.)[:, None]; ash = np.array([lin(0x8f877b), lin(0x6b645b), lin(0x7a5545), lin(0xa39b8e)])[rng.integers(0, 4, len(seeds))][cc]; coal = np.array([lin(0x1b1816), lin(0x292421)])[rng.integers(0, 2, len(seeds))][cc]; pl.tint = np.where(dark[:, None], coal, ash) * (.55 + .5 * edge[u])[:, None] * (1 + .25 * noise(pl.p, 18, 3))[:, None]; pl.mat[:, 2] = .25; pl.mat[:, 3] = 0
    dust = np.clip(pl.n[:, 1] * 1.3 - .3, 0, 1)[:, None]; pl.tint = pl.tint * (1 - .6 * dust) + lin(0xa9a297) * .6 * dust
    # a stoker's apron, burnt to the belt on one side
    hy = J['thigh.L'][1]; wy = J['spine1'][1]; bv = BVHTree.FromPolygons([Vector(p) for p in pl.p], pl.tri.tolist()); R_ = []; aa = np.radians(np.linspace(-78, 84, 46))
    for t in np.linspace(0, 1, 18): y = wy + .03 - .66 * t; r = outline(bv, max(y, hy - .02), 72, (0, J['spine1'][2]), .5, 30)[1]; rr = np.interp(aa % (2 * np.pi), np.linspace(0, 2 * np.pi, 73), np.r_[r, r[0]]) + .016 + .07 * t + .016 * t * np.sin(aa * 9 + t); R_.append(np.stack([np.sin(aa) * rr, np.full(46, y), np.cos(aa) * rr + J['spine1'][2]], 1))
    ap = sheet(R_, b, 'leather', 0x2a211b, False, .006, .4, 'hips', .005, 3); ap.w = b.weights(ap.p); k = np.clip((hy + .05 - ap.p[:, 1]) / .5, 0, 1)[:, None] * .6; ap.w = ap.w * k + np.eye(len(BONES))[B('hips')[0]] * (1 - k); c = ap.p[ap.tri].mean(1); ang = np.arctan2(c[:, 0], c[:, 2]); ap = part(ap, c[:, 1] > wy - .60 + .34 * np.clip(ang / 1.4 + .2, 0, 1) ** 2 + .07 * np.abs(np.sin(ang * 13)) + .04 * np.sin(ang * 31))
    a = np.linspace(0, 2 * np.pi, 61); r = outline(bv, wy + .03, 60, (0, J['spine1'][2]), .5, 30)[1]; r = np.r_[r, r[0]] + .022; bl_ = mat(tube(np.stack([np.sin(a) * r, np.full(61, wy + .03), np.cos(a) * r + J['spine1'][2]], 1), .020, 8, squash=.6), 'leather', 0x1c1613, .4).rigid('hips', BONES)
    fire = skin(b, allv, False); fire.p = fire.p - fire.n * .003; mat(fire, 'bone', 0xffffff, 0, 1.); parts = [ap, bl_]; low = []
    # the kiln: courses of brick drawn in to a flue, one arch left open
    c0 = V(0, ny - .035, J['neck'][2] + .015); R0, H = .205, .40
    def bricks(bev, step=1):
        out = []; g = np.random.default_rng(12); y = 0; row = 0
        while y < H + .13:
            fl = y > H; r = .080 if fl else R0 * math.sqrt(max(.0, 1 - (y / (H * 1.10)) ** 2.4)); n = max(7, int(2 * math.pi * r / .072)); bh = .042
            for j in range(n):
                a = (j + .5 * (row % 2)) / n * 2 * math.pi; da = abs((a + math.pi) % (2 * math.pi) - math.pi)
                if not fl and .035 < y < .24 and da * r < .072 * math.sqrt(max(0, 1 - max(0, (y - .14) / .11) ** 2)) + .012: continue
                if fl and g.random() < (.25 if y < H + .06 else .62) or not fl and g.random() < .035: continue
                w = 2 * math.pi * r / n * .93; m = box(w * g.uniform(.9, 1), bh * .9, .058 * g.uniform(.85, 1.2), bev); m = place(m, c0 + V(math.sin(a) * r, y, math.cos(a) * r * 1.04) + g.normal(0, .0025, 3), V(math.sin(a), .12 + .9 * (y / H) ** 3 * (not fl), math.cos(a)) + g.normal(0, .05, 3)); soot = np.clip(1.25 - da / .9, 0, 1) * (y > .15) * .75 + (.7 if fl else 0) + .25 * g.random(); mat(m, 'hide', 0xffffff, .1); m.tint[:] = lin([0x7a4a36, 0x6a3f30, 0x86604a, 0x5e4a40][g.integers(4)]) * (1 - soot) + lin(0x15110f) * soot; out.append(m.rigid('head', BONES))
            y += bh; row += 1
        return out
    core = lathe([(.150, 0), (.165, .08), (.150, .22), (.10, .34), (.06, .42), (.0, .43)], 16); core.p += c0; parts_fire = [mat(core, 'bone', 0xffffff, 0, 1.).rigid('head', BONES)]
    for a in np.linspace(-1.5, 1.5, 9): q = place(box(.034, .075, .07, .004), c0 + V(math.sin(a) * .088, .14 + math.cos(a) * .100, R0 + .012), V(0, 0, 1), V(math.sin(a), math.cos(a), 0)); parts.append(mat(q, 'hide', 0x2e2420, .1).rigid('head', BONES))
    for k in (-.05, 0, .05): parts.append(mat(tube(np.array([c0 + V(k, .055, R0 + .004), c0 + V(k * .95, .15, R0 + .014), c0 + V(k * .8, .235, R0 - .004)]), .0085, 6), 'iron', 0x4a4038, 1.).rigid('head', BONES)) # grate
    # clinker run down over the shoulders, a right hand fused into slag, billets still charring in his back
    top = tree([pl]); rk = np.random.default_rng(5)
    for i in range(46): s = rk.choice([-1, 1]); x, z = s * rk.uniform(.02, .24), rk.uniform(-.14, .08); h = top.ray_cast(Vector((x, 2.2, z)), Vector((0, -1, 0)), 1.2); h[0] is not None and parts.append(weigh(lump(np.array(h[0]) + V(0, .008, 0), rk.uniform(.024, .058), rk, 'leather' if rk.random() < .5 else 'bark', 0x231f1c if rk.random() < .6 else 0x5b5148, .2, 7), pl))
    hr = grip(b)
    for i in range(26): parts.append(lump(hr + rk.normal(0, 1, 3) * V(.050, .040, .055) + V(-.03, -.02, 0), rk.uniform(.032, .062), rk, 'leather' if rk.random() < .6 else 'bark', 0x1e1a18 if rk.random() < .7 else 0x6a5e52, .2, 7).rigid('hand.R', BONES))
    for i in range(7): o = V(rk.uniform(-.17, .17), J['chest'][1] + rk.uniform(-.12, .14), J['chest'][2] - .13); d = V(o[0] * 1.6 + rk.normal(0, .15), rk.uniform(.35, 1.), -1); d /= np.linalg.norm(d); l_ = rk.uniform(.22, .46); r = rk.uniform(.026, .042); m = tube(spline([o - d * .08, o + d * l_ * .5 + rk.normal(0, .012, 3), o + d * l_], 9), r, 9); m.p += m.n * (.005 * noise(m.p, 40, i))[:, None]; parts.append(mat(m, 'bark', 0x1a1614, .1).rigid('chest', BONES)); e = lathe([(0, .012), (r * .75, .006), (r * .8, 0)], 8); e = place(Mesh(e.p[:, [0, 2, 1]], e.n[:, [0, 2, 1]], e.uv, e.tri[:, ::-1]), o + d * (l_ + .001), d); parts_fire.append(mat(e, 'bone', 0xffffff, 0, 1.).rigid('chest', BONES))
    outfit = join([decimate(pl, min(1, 30000 / len(pl.tri))), decimate(fire, min(1, 7000 / len(fire.tri)))] + parts_fire + parts + bricks(.004)); far = join([decimate(pl, 4200 / len(pl.tri)), decimate(fire, 1500 / len(fire.tri)), decimate(join(parts_fire), .6), decimate(join(parts), .22)] + bricks(0)); print('   cells', len(seeds)); human_out('wight', b, outfit, far, None, None, 1.94)

def warden_bell(h, r, seg=40):
    """Bell profile, mouth down, height h, lip radius r; three cast rings high on the shoulder and two above the lip."""
    P = []
    for t in np.linspace(0, 1, 34): rr = np.interp(t, [0, .05, .13, .30, .60, .82, .94, 1], [.02, .34, .50, .57, .64, .76, .92, 1.0]) * r; rr += r * .035 * max(np.exp(-((t - c) / .012) ** 2) for c in (.20, .245, .29, .80, .84)); P.append((rr, h * (1 - t)))
    return lathe(P, seg)
def unrung():
    """Wardens drowned at their posts. The water took the men and left the harness standing: plate over nothing, a cracked bell where the head was."""
    clear(); rng = np.random.default_rng(6); b = Body(tall=1.98, sex=1., age=.5, muscle=.72, weight=.40, height=.5, race=(.3, .3, .4), detail={}); J = b.joint; ny = J['neck'][1]; hipy, knee = J['thigh.L'][1], J['calf.L'][1]; cz = J['spine1'][2]; A = [i for i, x in enumerate(BONES) if 'arm' in x or x[:5] == 'twist' or x[:4] == 'hand' or x[0] == 'f' and x[1].isdigit()]; bv = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, A].sum(1).max() < .35 and b.w[q][:, B('head', 'jaw')].sum(1).max() < .1]); C0 = (0, cz); parts = []
    IRON, DARK, BRZ = 0x6d6a62, 0x45443f, 0x7d6a42; wy = J['spine1'][1]
    # breast and back in two halves that no longer meet at the left side, lames below, tassets over the hips
    parts.append(hoop(bv, b, np.linspace(ny - .035, wy + .14, 12), np.interp(np.arange(12), [0, 2, 5, 9, 11], [.030, .055, .070, .062, .040]), 'iron', IRON, C0, 60, (-262, 74), .008, .55, 'chest', 90, .005, 1))
    for k, (y0, y1) in enumerate(((wy + .165, wy + .075), (wy + .095, wy + .005), (wy + .025, wy - .065))): parts.append(hoop(bv, b, np.linspace(y0, y1, 4), [.030 + .004 * k, .038 + .004 * k, .042 + .004 * k, .046 + .004 * k], 'iron', DARK if k % 2 else IRON, C0, 48, (-268 + 6 * k, 80 - 9 * k), .006, .7, ('spine2', 'spine1', 'hips')[k], 20, .005, k + 3))
    for y, o, r in ((ny - .055, .056, .010), (wy + .150, .060, .008)): a = np.radians(np.linspace(-262, 74, 60)); q = outline(bv, y, 72, C0, .5, 20)[1]; rr = np.interp(a % (2 * np.pi), np.linspace(0, 2 * np.pi, 73), np.r_[q, q[0]]) + o; parts.append(mat(tube(np.stack([np.sin(a) * rr, np.full(60, y), np.cos(a) * rr + cz], 1), r, 7), 'brass', BRZ, .5).rigid('chest', BONES))
    for a0, a1, bn, d_ in ((-74, -8, 'thigh.R', .0), (8, 74, 'thigh.L', .02), (100, 168, 'hips', .05), (-168, -100, 'hips', .01)):
        for k in range(3): parts.append(hoop(bv, b, np.linspace(hipy + .115 - .085 * k, hipy + .010 - .085 * k - d_ * (k == 2), 4), np.array([.040, .050, .058, .066]) + .012 * k, 'iron', [IRON, DARK, 0x5b574e][k], C0, 12, (a0 + 2 * k, a1 - 2 * k), .005, .75, 'hips' if k < 1 else bn, 20, .004, k + 9))
    for s, sg in (('L', 1), ('R', -1)):
        sh, el = J[f'upperarm.{s}'], J[f'forearm.{s}']; d = (el - sh) / np.linalg.norm(el - sh)
        for k in range(4 if s == 'L' else 3): # shoulder lames like nested bells
            m = lathe([(.012, .040), (.050, .034), (.085, .010), (.104, -.030), (.112, -.055)], 26); up = V(sg * .75, .66, 0) if k == 0 else V(sg * (.75 - .10 * k), .66 - .16 * k, 0); up /= np.linalg.norm(up); x = np.cross(up, V(0, 0, 1)); x /= np.linalg.norm(x); z = np.cross(x, up); M = np.stack([x, up, z]); sc_ = 1.30 - .08 * k; m.p = (m.p * sc_) @ M + sh + d * (.052 * k - .012) + V(0, .030 - .006 * k, 0); m.n = m.n @ M; parts.append(mat(m, 'iron', IRON if k % 2 == 0 else DARK, .6).rigid(f'clavicle.{s}' if k == 0 else f'upperarm.{s}', BONES))
        parts.append(limb(b, 'upperarm', 'forearm', s, .34, .86, .080, .066, 'iron', DARK, .75, flare=.006, arc=(20, 300))); parts.append(limb(b, 'forearm', 'hand', s, .10, .92, .074, .052, 'iron', IRON, .6, flare=.010)); parts.append(limb(b, 'forearm', 'hand', s, -.10, .10, .060, .078, 'iron', DARK, .7, flare=.006)); parts.append(limb(b, 'forearm', 'hand', s, .80, .88, .062, .062, 'brass', BRZ, .5))
        parts.append(limb(b, 'thigh', 'calf', s, .30, .84, .106, .082, 'iron', DARK, .7, flare=.004, arc=(150, 390))); parts.append(limb(b, 'calf', 'foot', s, .12, .92, .078, .056, 'iron', IRON, .65, flare=.010)); parts.append(limb(b, 'calf', 'foot', s, .84, .90, .068, .070, 'brass', BRZ, .5)); kn = J[f'calf.{s}']; m = lathe([(.004, .052), (.035, .044), (.058, .020), (.066, -.008)], 18); m.p = m.p[:, [0, 2, 1]]; m.n = m.n[:, [0, 2, 1]]; m.tri = m.tri[:, ::-1]; m.p += kn + V(0, .005, .038); parts.append(mat(m, 'iron', IRON, .6).rigid(f'calf.{s}', BONES))
        fo, to = J[f'foot.{s}'], J[f'toe.{s}']; f0 = V(fo[0], .05, fo[2] - .045); f1 = V(to[0], .038, to[2] + .085) # sabaton in five lames
        for k in range(6): t = k / 5; c = f0 + (f1 - f0) * t; m = tube(np.array([c, c + (f1 - f0) * .20]), np.array([.056, .060]) * (1 - .22 * abs(t - .45)) * (1 if k < 5 else .8), 14, squash=.78 - .2 * t); m.p[:, 1] = np.maximum(m.p[:, 1], .004); parts.append(mat(m, 'iron', IRON if k % 2 else DARK, .7).rigid(f'foot.{s}' if t < .65 else f'toe.{s}', BONES))
        h0, h1 = J[f'hand.{s}'], J[f'f31.{s}']; m = place(box(.088, .100, .030, .008, .1), (h0 + h1) / 2 + V(0, .012, 0), V(0, 1, 0), (h1 - h0) / np.linalg.norm(h1 - h0)); parts.append(mat(m, 'iron', IRON, .6).rigid(f'hand.{s}', BONES))
        for i in range(1, 6):
            for j in range(1, 4): p = J[f'f{i}{j}.{s}']; q = J[f'f{i}{j + 1}.{s}'] if j < 3 else p + (p - J[f'f{i}2.{s}']) * .8; parts.append(mat(tube(np.array([p - (q - p) * .08, (p + q) / 2, q + (q - p) * .05]), V(.0125, .0135, .0115) * (1 if j < 3 else .85), 8), 'iron', DARK if j % 2 else IRON, .6).rigid(f'f{i}{j}.{s}', BONES))
    # the helm: a small bell, cracked from the lip up, its canons broken off
    bell = warden_bell(.345, .172, 56); bell.p += V(0, ny + .020, J['head'][2] + .012); c = bell.p[bell.tri].mean(1); an = np.degrees(np.arctan2(c[:, 0], c[:, 2] - J['head'][2] - .012)); hh = (c[:, 1] - ny - .020) / .345; crack = 4.5 + 9 * (1 - hh) + 3.0 * np.sin(hh * 34) + 2 * np.sin(hh * 71); gone = (np.abs(an - 5 * np.sin(hh * 9)) < crack) & (hh < .70) | (np.abs(an + 128 + 14 * np.sin(hh * 20)) < 26 * (1 - hh / .26)) & (hh < .26); bell.w = np.zeros((len(bell.p), len(BONES))); keep = part(mat(bell, 'brass', 0x6f5a34, .3), ~gone); g = np.clip(.5 + noise(keep.p, 14, 2) * .9 + (1 - (keep.p[:, 1] - ny - .020) / .345) * .5 - .25, 0, 1)[:, None]; keep.tint = keep.tint * (1 - g) + lin(0x4e7463) * g; parts.append(keep.rigid('head', BONES)); lip = part(mat(Mesh(bell.p * 1., -bell.n, bell.uv, bell.tri[:, ::-1], bell.w, bell.tint.copy(), bell.mat.copy()), 'brass', 0x231d14, .9), ~gone); q = lip.p - V(0, 0, J['head'][2] + .012); lip.p[:, 0] *= .955; lip.p[:, 2] = q[:, 2] * .955 + J['head'][2] + .012; parts.append(lip.rigid('head', BONES))
    for k in (-1, 1): o = V(k * .030, ny + .360, J['head'][2] + .012); parts.append(mat(tube(spline([o, o + V(k * .012, .035, 0), o + V(k * (.002 if k > 0 else .02), .070 if k > 0 else .045, 0)], 8), .013, 7), 'brass', 0x5b6b4a, .6).rigid('head', BONES))
    parts.append(hoop(bv, b, np.linspace(ny + .055, ny - .050, 5), [.045, .038, .050, .075, .100], 'iron', DARK, (0, J['neck'][2]), 40, None, .006, .7, 'neck', 10, .003, 5, .3))
    lit = lathe([(.0, .034), (.018, .026), (.026, .0), (.018, -.026), (0, -.034)], 9); lit.p += V(.0, ny + .165, J['head'][2] + .03); mat(lit, 'bone', 0xffffff, 0, 1.).rigid('head', BONES); parts.append(lit)
    # the striking bar: what a warden beats a bell with when the rope is gone
    h = grip(b); m = tube(np.array([h + V(0, 0, z) for z in np.linspace(-.42, 1.02, 16)]), .0175 * np.interp(np.arange(16), [0, 1, 13, 15], [1.2, 1, 1.15, 1.3]), 9, up=(0, 1, 0)); m.p += m.n * (.0015 * noise(m.p, 60, 1))[:, None]; parts.append(mat(m, 'iron', 0x57534b, .8).rigid('hand.R', BONES)); q = spline([h + V(0, 0, .96), h + V(0, -.10, 1.05), h + V(0, -.21, 1.00), h + V(0, -.25, .88)], 12); parts.append(mat(tube(q, np.linspace(.019, .007, 12), 8), 'iron', 0x5d574c, .7).rigid('hand.R', BONES)); hd = lathe([(0, .075), (.030, .066), (.044, .03), (.044, -.03), (.030, -.066), (0, -.075)], 14); hd.p = hd.p[:, [0, 2, 1]]; hd.n = hd.n[:, [0, 2, 1]]; hd.tri = hd.tri[:, ::-1]; hd.p += h + V(0, 0, 1.06); parts.append(mat(hd, 'iron', 0x6a665c, .6).rigid('hand.R', BONES))
    for z in (-.36, .10): parts.append(mat(tube(np.array([h + V(math.sin(t) * .020, math.cos(t) * .020, z + t * .0065) for t in np.linspace(0, 40, 90)]), .0048, 5), 'boucle', 0x4a3f2e, .7).rigid('hand.R', BONES))
    # a rag of the wardens' cloth front and back
    armour = tree(parts)
    for sg, w_, l_ in ((1, .20, .72), (-1, .34, .92)):
        rows = []
        for t in np.linspace(0, 1, 16): y = wy + .02 - l_ * t; x = np.linspace(-w_ / 2, w_ / 2, 15) * (1 + .25 * t); rr = (outline(bv, max(y, hipy - .05), 72, C0, .5, 20)[1][[0, 36][sg < 0]] + .085 + .10 * t * (1 - .4 * t)) * sg; rows.append(np.stack([x, y + .05 * t * np.sin(np.arange(15) * 1.7 + t * 2) * (t > .8), cz + rr + .018 * np.sin(x * 34 + t * 3) * (.4 + t)], 1))
        m = sheet(rows, b, 'wool', 0x2b3436 if sg > 0 else 0x30302a, False, .004, .9, None, .004, 4); k = np.clip((hipy + .06 - m.p[:, 1]) / .5, 0, 1)[:, None] * .5; hp = np.eye(len(BONES))[B('hips')[0]]; m.w = m.w * k + hp * (1 - k); cu = m.p[m.tri].mean(1); parts.append(part(m, (cu[:, 1] > wy + .02 - l_ * (.80 + .20 * np.sin(cu[:, 0] * 60 + 2)))))
    hp_ = [] # weed threaded through the empty joints
    for i in range(300):
        s = 'LR'[i % 2]; a, c_ = [('upperarm', 'forearm'), ('thigh', 'calf'), ('forearm', 'hand'), ('calf', 'foot'), ('spine2', 'chest'), ('neck', 'head')][rng.integers(6)]; n0, n1 = (f'{a}.{s}', f'{c_}.{s}') if a not in ('spine2', 'neck') else (a, c_); p = J[n0] + (J[n1] - J[n0]) * rng.uniform(.05, .95); an_ = rng.uniform(0, 6.28); r = .05 if a not in ('spine2', 'neck') else .15; o = p + V(math.sin(an_) * r, 0, math.cos(an_) * r); l_ = rng.uniform(.12, .40); q = spline([o, o + V(math.sin(an_) * .02, -l_ * .5, math.cos(an_) * .02), o + V(math.sin(an_) * .02, -l_, math.cos(an_) * .02) + rng.normal(0, .02, 3)], 5); cd = card(q, np.tile(V(math.sin(an_), .2, math.cos(an_)), (5, 1)), .038, .016, int(rng.integers(0, 4))); cd.tint[:] = lin(0x2c351d if rng.random() < .6 else 0x1b1a12) * rng.uniform(.6, 1.5); hp_.append(cd.rigid(n0, BONES))
    outfit = join(parts); print('   raw', len(outfit.tri)); near = decimate(outfit, min(1, 34000 / len(outfit.tri)), True); far = decimate(outfit, 7000 / len(outfit.tri), True); human_out('unrung', b, near, far, join(hp_), decimate(join(hp_[::3]), .6), 1.98)

def ringer():
    """The Fourth Ringer: still roped to the bell nobody hung. The wheel that should have turned it stands at the back like a drowned sun, three small bells hang at the
    hem of the rope and one hook is empty. No face: wet rope where a face would be."""
    clear(); rng = np.random.default_rng(14); b = Body(tall=2.04, sex=.9, age=.8, muscle=.45, weight=.12, height=.5, race=(.2, .2, .6), detail={}); J = b.joint; ny = J['neck'][1]; hipy, knee = J['thigh.L'][1], J['calf.L'][1]; wy = J['spine1'][1]; cz = J['spine1'][2]; A = [i for i, x in enumerate(BONES) if 'arm' in x or x[:5] == 'twist' or x[:4] == 'hand' or x[0] == 'f' and x[1].isdigit()]; parts = []
    sk = skin(b, lambda v, W: W[:, B('head', 'jaw')].sum(1) < .5, False); mat(sk, 'linen', 0x47463c, .8); bv = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, A].sum(1).max() < .35 and b.w[q][:, B('head', 'jaw')].sum(1).max() < .1])
    hips = np.eye(len(BONES))[B('hips')[0]]
    def robe(y0, y1, off, flare, folds, layer, tint, n=110, rows=34, arc=None, tear=.10, seed=0):
        R_ = []; a = np.radians(np.linspace(*(arc or (0, 360)), n, endpoint=arc is not None)); hy = hipy - .03
        for t in np.linspace(0, 1, rows): y = y0 + (y1 - y0) * t; r = outline(bv, max(y, hy), 72, (0, cz), .5, 26)[1]; rr = np.interp(a % (2 * np.pi), np.linspace(0, 2 * np.pi, 73), np.r_[r, r[0]]) + off; dn = max(0, wy - y); amp = .055 * min(1, dn / .55); rr = rr + flare * dn + amp * (np.sin(a * folds + 1.6 * np.sin(a * 3 + seed) + .5 * t) * .7 + .3 * np.sin(a * (folds * 1.7) + seed)); R_.append(np.stack([np.sin(a) * rr, np.full(n, y) - .02 * np.sin(a * 5 + seed) * t, np.cos(a) * rr * 1.04 + cz - .06 * t * t], 1))
        m = sheet(R_, b, layer, tint, arc is None, .005, .8, None, .004, seed); k = np.clip((hipy + .05 - m.p[:, 1]) / .75, 0, 1)[:, None] * .55; lg = m.p[:, 1] < hipy + .05; m.w[lg] = (m.w * k + hips * (1 - k))[lg]; c = m.p[m.tri].mean(1); aa = np.arctan2(c[:, 0], c[:, 2] - cz); m = part(m, c[:, 1] > y1 + tear * (np.abs(np.sin(aa * 13 + seed)) ** 2 + .6 * np.abs(np.sin(aa * 29 + 1))) * (tear > 0)); wet = np.clip((.75 - m.p[:, 1]) / .7, 0, 1)[:, None]; m.tint = m.tint * (1 - .55 * wet) * (1 + .3 * noise(m.p, 9, seed))[:, None]; return m
    parts.append(robe(ny - .03, .04, .022, .16, 11, 'wool', 0x2b3638, tear=.16, seed=1)); parts.append(robe(wy + .10, .30, .055, .24, 8, 'waxed', 0x1c1d18, arc=(38, 322), tear=.30, seed=4)); 
    # shoulder cape, soaked and heavy, and a deep hood with nothing but rope inside
    capeb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, B('head', 'jaw')].sum(1).max() < .1 and b.w[q][:, B('forearm.L', 'forearm.R', 'twist.L', 'twist.R', 'hand.L', 'hand.R')].sum(1).max() < .1]); R_ = []; a = np.linspace(0, 2 * np.pi, 97)[:-1]
    for t in np.linspace(0, 1, 18):
        r = .085 + .235 * t ** .8 + .05 * t * np.abs(np.sin(a)) + .012 * t * np.sin(a * 13 + 3 * np.sin(a * 2)); x, z = np.sin(a) * r * 1.18, np.cos(a) * r * .95 + J['neck'][2]; y = []
        for xx, zz in zip(x, z): h = capeb.ray_cast(Vector((xx, ny + .3, zz)), Vector((0, -1, 0)), .9); y.append((h[0][1] if h[0] is not None else -9) + .030)
        y = np.array(y); lim = ny + .015 - .42 * t ** 1.5; y = np.where(y < lim - .12, lim - .12, y); y = np.minimum(y, ny + .06); R_.append(np.stack([x, (np.roll(y, 1) + y + np.roll(y, -1)) / 3, z], 1))
    cp = sheet(R_, b, 'waxed', 0x1e1f1a, True, .006, .8, None, .004, 6, .015); c = cp.p[cp.tri].mean(1); parts.append(part(cp, c[:, 1] > c[:, 1].min() + .05 * np.abs(np.sin(np.arctan2(c[:, 0], c[:, 2]) * 17))))
    hc = V(0, J['head'][1] + .085, J['head'][2] + .015); H_ = []; el = np.linspace(-100, 100, 41) # hood: arches over the head from front to nape
    for t in np.linspace(0, 1, 20):
        z = .165 - .36 * t; rad = np.interp(t, [0, .15, .5, .8, 1], [.142, .150, .158, .128, .060]); an = np.radians(np.linspace(-138, 138, 41)); drop = np.interp(t, [0, .2, 1], [0, -.012, -.10]); H_.append(np.stack([hc[0] + np.sin(an) * rad * .92, hc[1] + drop + np.cos(an) * rad * 1.20 + .030 * np.exp(-(an / .25) ** 2) * (1 - t) + .006 * np.sin(an * 7 + t * 9), hc[2] + z - .035 * np.cos(an) * (1 - t) * -1 - .05 * (1 - np.cos(an)) * (1 - t) * .5], 1))
    hood = sheet(H_, b, 'waxed', 0x1e1f1a, False, .007, .8, 'head', .004, 8, .016); parts.append(hood); void = lathe([(0, .12), (.07, .10), (.108, .03), (.110, -.05), (.08, -.13), (.05, -.20)], 18); void.p += hc + V(0, 0, -.035); parts.append(mat(void, 'wool', 0x050505, .0).rigid('head', BONES))
    for s in (-1, 1): e = lathe([(0, .011), (.009, .006), (.012, 0), (.009, -.006), (0, -.011)], 8); e.p += hc + V(s * .036, .012, .082); parts.append(mat(e, 'bone', 0xffffff, 0, 1.).rigid('head', BONES))
    def rope(q, r, tint=0x7a6c50, bone=None, n=None, wear=.6): c = spline(q, n or max(8, int(len(q) * 6))); m = tube(c, r, 7); g = m.uv; m.p += m.n * (r * .16 * np.sin((m.uv[:, 1] / r * 1.1 + m.uv[:, 0] / r)))[:, None]; mat(m, 'boucle', tint, wear); return m.rigid(bone, BONES) if bone else m
    for i in range(30): x = rng.uniform(-.085, .085); o = hc + V(x, .105 - .35 * abs(x) + rng.uniform(-.02, .02), .115 - abs(x) * .35 + rng.uniform(-.012, .010)); l_ = rng.uniform(.26, .62); parts.append(rope([o, o + V(x * .2, -l_ * .4, .018), o + V(x * .5 + rng.normal(0, .01), -l_ * .75, .004 + .05 * (l_ > .4)), o + V(x * .6 + rng.normal(0, .02), -l_, .02 + .07 * (l_ > .4))], rng.uniform(.005, .0095), [0x5f553f, 0x3d382b, 0x756a50][rng.integers(3)], 'head', 14))
    # the bell wheel
    wc = V(0, J['chest'][1] + .22, J['chest'][2] - .235); RW = .72; tilt = .16; X_ = V(1, 0, 0); Y_ = V(0, math.cos(tilt), -math.sin(tilt)); Zw = np.cross(X_, Y_); at = lambda a, r, z=0: wc + X_ * math.sin(a) * r + Y_ * math.cos(a) * r + Zw * z; wheel = []; gone = (math.radians(38), math.radians(84))
    for z, w_, t_ in ((-.034, .070, .022), (.034, .070, .022), (0, .040, .050)):
        aa = np.linspace(gone[1] + (.05 if z else 0), 2 * math.pi + gone[0] - (.03 if z > 0 else 0), 78); c = np.array([at(x, RW - (.02 if z else 0), z) for x in aa]); nn = np.array([at(x, 1) - wc for x in aa]); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); f, uv, v = [], [], []; n = len(c)
        v = np.stack([c + nn * w_ / 2 * p + Zw * t_ / 2 * q for p, q in ((1, 1), (-1, 1), (-1, -1), (1, -1))], 1).reshape(-1, 3); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; f = [[0, 1, 2, 3], [4 * n - 1, 4 * n - 2, 4 * n - 3, 4 * n - 4]]; uv = [np.array([[0, 0], [.05, 0], [.05, .05], [0, .05]])] * 2
        for i in range(n - 1):
            for j in range(4): k = (j + 1) % 4; f.append([4 * i + j, 4 * i + 4 + j, 4 * i + 4 + k, 4 * i + k]); uv.append(np.array([[s_[i], j * .2], [s_[i + 1], j * .2], [s_[i + 1], j * .2 + w_], [s_[i], j * .2 + w_]]))
        m = solid(v, f, uv, angle=.7); g = (np.cross(m.p[m.tri[:, 1]] - m.p[m.tri[:, 0]], m.p[m.tri[:, 2]] - m.p[m.tri[:, 0]]) * m.n[m.tri[:, 0]]).sum(1).mean()
        ctr = np.array([np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]) @ (v[q].mean(0) - c[min(q) // 4]) for q in f[2:]]).sum()
        if ctr < 0: m.n, m.tri = -m.n, m.tri[:, ::-1]
        m.p += (noise(m.p, 20, 3) * .003)[:, None] * m.n; wheel.append(mat(m, 'wood', 0x4a3e30, .7))
    for k in range(8):
        a0 = k * math.pi / 4 + .20; brk = gone[0] < a0 % (2 * math.pi) < gone[1]; r1 = RW * (.52 if brk else .97); q = np.array([at(a0, r) for r in np.linspace(.03, r1, 9)]); wheel.append(mat(plank(q, np.cross(at(a0, 1) - wc, Zw), .060 * np.interp(np.arange(9), [0, 7, 8], [1, 1, .3 if brk else 1]), .034), 'wood', 0x40362a, .7))
    hb = lathe([(0, .07), (.075, .066), (.085, .03), (.085, -.03), (.075, -.066), (0, -.07)], 18); M = np.stack([X_, Zw, np.cross(X_, Zw)]); hb.p = hb.p @ M + wc; hb.n = hb.n @ M; wheel.append(mat(hb, 'iron', 0x4e4a43, .9)); aa = np.linspace(gone[1] + .1, 2 * math.pi + gone[0] - .1, 90); wheel.append(rope([at(x, RW + .030, .004 * math.sin(x * 20)) for x in aa[::3]], .017, 0x6f6248, None, 120)); parts += [m.rigid('chest', BONES) for m in wheel]
    # ropes from the rim to the wrists, with the ringers' woollen grips, faded
    def sally(c, d, bone): m = tube(spline([c - d * .16, c - d * .08, c, c + d * .08, c + d * .16], 26), .030 * np.interp(np.arange(26), [0, 3, 13, 22, 25], [.5, .95, 1.1, .95, .5]), 10); m.p += m.n * (.004 * noise(m.p, 70, 2))[:, None]; mat(m, 'fleece', 0xffffff, .5); t = ((m.p - c) @ d + .16) / .32; m.tint[:] = np.array([lin(0x6e2f28), lin(0x8b8168), lin(0x33465a)])[np.clip((t * 9).astype(int), 0, 8) % 3]; return m.rigid(bone, BONES)
    for s, sg in (('L', 1), ('R', -1)):
        h0, el = J[f'hand.{s}'], J[f'forearm.{s}']; d = (h0 - el) / np.linalg.norm(h0 - el); x = np.cross(d, V(0, 0, 1.)); x /= np.linalg.norm(x); y = np.cross(d, x); q = []
        for k in np.linspace(0, 1, 100): an = k * 6.5 * 2 * np.pi; o = el + (h0 - el) * (.30 + .62 * k); q.append(o + (x * math.cos(an) + y * math.sin(an)) * np.interp(k, [0, 1], [.050, .036]))
        parts.append(rope(q, .0095, 0x7a6c50, f'forearm.{s}', 260)); e = el + (h0 - el) * .6 + V(0, -.04, 0); parts.append(rope([e, e + V(0, -.18, -.02), e + V(sg * .02, -.40, -.03), e + V(sg * .03, -.66, -.02)], .010, 0x7a6c50, f'forearm.{s}', 26)); parts.append(sally(e + V(sg * .012, -.33, -.027), V(0, -1, 0), f'forearm.{s}'))
        w0 = at(sg * 1.75 if s == 'R' else 1.75, RW + .03); sh = J[f'upperarm.{s}'] + V(0, .08, -.06); parts.append(rope([w0, (w0 + sh) / 2 + V(0, -.16, -.03), sh, J[f'upperarm.{s}'] + V(sg * .02, -.02, .09)], .012, 0x7a6c50, 'chest', 30))
        for i in range(1, 6): p, q_ = J[f'f{i}2.{s}'], J[f'f{i}3.{s}']; d_ = (q_ - p) / np.linalg.norm(q_ - p); o = q_ + d_ * .012; parts.append(mat(tube(spline([o, o + d_ * .024, o + d_ * .050 + V(0, -.012, 0)], 6), .0062 * V(1, 1, .9, .7, .45, .08), 6), 'bone', 0x3c342a, .6).rigid(f'f{i}3.{s}', BONES))
    # belt of rope, three hand bells and the empty hook
    bb = tree(parts[1:3])
    for k in range(3): a = np.linspace(0, 2 * np.pi, 61); r = outline(bb, wy + .02 - .022 * k, 60, (0, cz), .6, 20)[1]; r = np.r_[r, r[0]] + .010; m = rope(np.stack([np.sin(a) * r, wy + .02 - .022 * k + .012 * np.sin(a * 2 + k), np.cos(a) * r + cz], 1), .013, 0x6a5e45, None, 160); m.w = b.weights(m.p); parts.append(m)
    for k, an in enumerate((-58, -26, 26, 58)):
        a = math.radians(an); r = np.interp(an % 360, np.arange(0, 361, 6), np.r_[outline(bb, wy - .10, 60, (0, cz), .7, 20)[1], [.3]]) + .045; o = V(math.sin(a) * r, wy - .015, math.cos(a) * r + cz); l_ = (.16, .24, .20, .22)[k]; parts.append(rope([o, o + V(0, -l_ / 2, .004), o + V(0, -l_, 0)], .008, 0x6a5e45, 'hips', 10)); e = o + V(0, -l_, 0)
        if k == 2: parts.append(mat(tube(spline([e, e + V(0, -.03, 0), e + V(.022, -.055, 0), e + V(.040, -.035, 0), e + V(.036, -.015, 0)], 14), .0055, 7), 'iron', 0x6a645a, .7).rigid('hips', BONES)); continue
        bl = warden_bell(.135, .066, 28); bl.p += e + V(0, -.140, 0); mat(bl, 'brass', 0x8a6f3c, .35); g = np.clip(noise(bl.p, 30, k) + .3, 0, 1)[:, None]; bl.tint = bl.tint * (1 - g) + lin(0x4e7463) * g; parts.append(bl.rigid('hips', BONES))
    # the great clapper he pulled out of the fourth bell
    h = grip(b); parts.append(mat(tube(np.array([h + V(0, 0, z) for z in np.linspace(-.40, .98, 14)]), .021, 10, up=(0, 1, 0)), 'iron', 0x4a463e, .9).rigid('hand.R', BONES)); bl = lathe([(0, .17), (.030, .155), (.055, .10), (.105, .02), (.118, -.05), (.095, -.12), (.045, -.16), (0, -.17)], 22); bl.p = bl.p[:, [0, 2, 1]] * V(1, 1, -1); bl.n = bl.n[:, [0, 2, 1]] * V(1, 1, -1); bl.p += h + V(0, 0, 1.08); parts.append(mat(bl, 'iron', 0x5a5346, .7).rigid('hand.R', BONES))
    hp_ = []
    for i in range(260): t = rng.uniform(gone[1] + .1, 2 * math.pi + gone[0] - .1) if i % 3 else None; o = at(t, RW + .02, rng.uniform(-.05, .05)) if i % 3 else V(rng.normal(0, .19), ny - .05 - rng.uniform(0, .10), J['neck'][2] + .20 * rng.choice([-1, 1])); l_ = rng.uniform(.10, .45); q = spline([o, o + V(0, -l_ * .5, 0) + rng.normal(0, .012, 3), o + V(0, -l_, 0) + rng.normal(0, .02, 3)], 5); cd = card(q, np.tile(V(rng.normal(), .2, rng.normal()), (5, 1)), .040, .016, int(rng.integers(0, 4))); cd.tint[:] = lin(0x2c351d if rng.random() < .6 else 0x17160f) * rng.uniform(.6, 1.5); hp_.append(cd.rigid('chest', BONES))
    outfit = join(parts + [sk]); print('   raw', len(outfit.tri)); near = decimate(outfit, min(1, 44000 / len(outfit.tri)), True); far = decimate(outfit, 4600 / len(outfit.tri), True); human_out('ringer', b, near, far, join(hp_), decimate(join(hp_[::3]), .6), 2.04)

# ---------- the rest on four legs ----------
def slab(c, out, up, w, h, t, rng, tint, layer='slate', sheets=2, back=True):
    """One split slate, facing out: sheets stacked with ragged, knapped outlines of their own, so the edge steps back where flakes have come away. back=False leaves out the side that lies on the hide."""
    n = 13 if max(w, h) > .10 else 10; a = np.sort(np.linspace(0, 2 * np.pi, n, endpoint=False) + rng.uniform(-.17, .17, n)); C, S = np.cos(a), np.sin(a); r = 1 / np.maximum(np.maximum(np.abs(C), np.abs(S)), .74); r *= rng.uniform(.84, 1.06, n); r[rng.integers(n)] *= rng.uniform(.62, .80) # squarish, uneven, one good bite out
    skew = rng.uniform(-.25, .25); X, Y = C * r * w / 2 * (1 - .22 * S * r * rng.uniform(-.3, 1)) + skew * S * r * h * .25, S * r * h / 2; Y = np.where(S < -.3, Y - h * rng.uniform(-.05, .12, n), Y)
    v, f, uv = [], [], []; ou, ov, sc = rng.uniform(0, 1), .375 + rng.uniform(-1, 1) * max(0, .33 - h * 1.25), max(.42, h * 1.7); per = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Y)))]; z = -t / 2; cu = np.array([X.mean(), Y.mean()]); tw = rng.uniform(-.10, .10, 2)
    for q in range(sheets):
        k = 1 - q * rng.uniform(.10, .20, n) * (rng.random(n) < .75) - q * .03; x, y = cu[0] + (X - cu[0]) * k, cu[1] + (Y - cu[1]) * k; z1 = z + t * (.62 if q == 0 else .38) if sheets > 1 else t / 2; top = z1 + (x * tw[0] + y * tw[1]) + rng.normal(0, t * .06, n); out_ = 1 + rng.uniform(-.02, .05, n) * (q == 0); o = len(v)
        v += [(cu[0] + (x[i] - cu[0]) * out_[i], cu[1] + (y[i] - cu[1]) * out_[i], z) for i in range(n)] + [(x[i], y[i], top[i]) for i in range(n)] + [(cu[0] + rng.normal(0, w * .08), cu[1] + rng.normal(0, h * .08), z1 + rng.normal(0, t * .08))]
        P2 = lambda i: (ou + v[i][0] / sc, ov + v[i][1] / sc); e0, e1 = .77 + rng.uniform(0, .05), .77 + .21 * min(1, t / .035)
        for i in range(n): m_ = (i + 1) % n; u0, u1 = per[i] / .35 + ou, (per[i] + math.hypot(X[m_] - X[i], Y[m_] - Y[i])) / .35 + ou; f += [[o + i, o + m_, o + n + m_, o + n + i], [o + n + i, o + n + m_, o + 2 * n]]; uv += [np.array([[u0, e1], [u1, e1], [u1, e0], [u0, e0]]), np.array([P2(o + n + i), P2(o + n + m_), P2(o + 2 * n)])]
        z = z1 - t * .04
    if back: f.append(list(range(n))[::-1]); uv.append(np.array([P2(i) for i in range(n)][::-1])); uv[-1] = np.clip(uv[-1], [-9, .01], [9, .74])
    uv = [np.c_[x[:, 0], np.clip(x[:, 1], .01, .74)] if len(x) == 3 else x for x in uv]
    m = solid(v, f, uv, angle=.55); fresh = (m.uv[:, 1] > .755)[:, None]; m = place(m, c, out, up); mat(m, layer, tint, .1); m.tint = np.clip(m.tint * rng.uniform(.7, 1.3) * np.where(fresh, 1.25, 1.), 0, 1); return m

def ram():
    """A crag beast the hill has begun to shingle over: wool below, lapped slate above, and two ploughshares of stacked stone where horns should be."""
    clear(); rng = np.random.default_rng(17)
    J, PAR = quad({'hips': (0, 1.28, -.86), 'spine1': (0, 1.36, -.45), 'spine2': (0, 1.40, 0), 'chest': (0, 1.33, .45), 'neck1': (0, 1.36, .80), 'neck2': (0, 1.33, 1.10), 'head': (0, 1.30, 1.36), 'jaw': (0, 1.18, 1.44), 'tail0': (0, 1.24, -1.22), 'tail1': (0, 1.12, -1.34), 'tail2': (0, 1.00, -1.38), 'tail3': (0, .90, -1.38)},
                  [(.25, 1.40, .50), (.33, 1.02, .70), (.33, .78, .44), (.32, .16, .52)], [(.24, 1.16, -.86), (.33, .82, -.60), (.31, .50, -1.04), (.31, .11, -.94)])
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0: ell(q, c, r, t)
        d = E((0, 1.10, .42), (.38, .46, .56), -.1); d = smin(d, C((0, 1.12, .10), (0, 1.14, -.70), .37, .33), .2); d = smin(d, E((0, 1.16, -.86), (.34, .38, .38), .2), .15); d = smin(d, E((0, 1.48, .40), (.28, .30, .50), .15), .16)
        d = smin(d, C((0, 1.28, .65), (0, 1.32, 1.28), .30, .185, .9), .15); d = smin(d, E((0, 1.34, 1.42), (.165, .19, .20)), .08); d = smin(d, C((0, 1.32, 1.48), (0, 1.14, 1.82), .140, .095, .9), .06); d = smin(d, E((0, 1.11, 1.85), (.100, .078, .080), .3), .04); d = smin(d, C((0, 1.17, 1.46), (0, 1.035, 1.76), .080, .046, .9), .03); d = -smin(-d, ell(q, (0, 1.075, 1.80), (.12, .013, .15), .45), .008); d = -smin(-d, ell(q, (.045, 1.13, 1.925), (.018, .024, .025), .4), .01); d = -smin(-d, ell(q, (.135, 1.345, 1.575), (.034, .028, .040)), .015)
        d = smin(d, E((.27, 1.18, .58), (.15, .34, .24), -.25), .08); d = smin(d, C((.31, 1.02, .66), (.33, .78, .46), .155, .105), .08); d = smin(d, C((.33, .78, .46), (.32, .48, .49), .098, .056), .05); d = smin(d, C((.32, .48, .49), (.32, .14, .52), .050, .050), .04)
        d = smin(d, E((.25, 1.04, -.80), (.17, .36, .28), .3), .1); d = smin(d, C((.26, 1.12, -.84), (.33, .82, -.62), .19, .120), .08); d = smin(d, C((.33, .82, -.62), (.31, .50, -1.03), .112, .056), .05); d = smin(d, C((.31, .50, -1.03), (.31, .13, -.94), .050, .046), .04); d = smin(d, C((0, 1.22, -1.16), (0, 1.02, -1.34), .075, .04), .06)
        for z in (.53, -.93): d = smin(d, E((.32, .135, z), (.066, .050, .070)), .03) # pastern; the hooves are parts
        y, z = q[:, 1], q[:, 2]; fz = np.clip((z - 1.40) / .15, 0, 1)
        d = smin(d, C((.060, 1.455, 1.50), (.150, 1.395, 1.53), .034, .030), .03); d = smin(d, C((.150, 1.300, 1.52), (.105, 1.215, 1.66), .034, .022), .03); d = smin(d, C((0, 1.36, 1.56), (0, 1.215, 1.80), .050, .036), .035) # brow, cheekbone, bridge
        d = -smin(-d, E((.165, 1.345, 1.575), (.036, .030, .040)), .014); d = -smin(-d, E((.062, 1.150, 1.925), (.020, .015, .026)), .010); d = -smin(-d, E((.135, 1.235, 1.70), (.030, .055, .075)), .03) # eye, nostril, hollow cheek
        fold = np.sin((y * 1.0 + z * .75) * 150 + 2.5 * noise(p, 16, 21)) * np.exp(-(((z - 1.80) / .07) ** 2 + ((y - 1.18) / .07) ** 2)) + np.sin((y - z * .4) * 170 + 2 * noise(p, 18, 22)) * np.exp(-(((z - 1.50) / .06) ** 2 + ((y - 1.27) / .06) ** 2))
        d = d - .0085 * fold * fz - fz * (.012 * noise(p, 34, 31) + .007 * np.clip(noise(p, 70, 32), -.2, 1))
        return d - .010 * noise(p, 14, 4) - .020 * noise(p, 6, 1) * np.clip((p[:, 1] - .7) / .4, 0, 1)
    P, F = nets(f, (-.62, -.02, -1.50), (.62, 1.92, 2.05), .0165)
    segs = [('hips', J['hips'], J['spine1'], .30), ('spine1', J['spine1'], J['spine2'], .32), ('spine2', J['spine2'], J['chest'], .34), ('chest', J['chest'], J['neck1'], .36), ('neck1', J['neck1'], J['neck2'], .25), ('neck2', J['neck2'], J['head'], .18), ('head', J['head'], (0, 1.14, 1.85), .13), ('jaw', (0, 1.13, 1.56), (0, 1.035, 1.76), .055), ('tail0', J['tail0'], J['tail1'], .07)] + mirror([('scap.L', (.25, 1.42, .46), J['arm.L'], .18), ('arm.L', J['arm.L'], J['fore.L'], .14), ('fore.L', J['fore.L'], J['paw.L'], .09), ('paw.L', J['paw.L'], (.31, .03, .64), .07), ('thigh.L', J['thigh.L'], J['shin.L'], .18), ('shin.L', J['shin.L'], J['hock.L'], .10), ('hock.L', J['hock.L'], J['pad.L'], .07), ('pad.L', J['pad.L'], (.31, .03, -.80), .07)])
    bones = list(J); W = skinned(P, bones, PAR, segs, F=F); y_ = 1.075 - (P[:, 2] - 1.80) * .48; up = (P[:, 1] > y_) & (P[:, 2] > 1.62); jw, hd = bones.index('jaw'), bones.index('head'); W[up, hd] += W[up, jw]; W[up, jw] = 0; lo = ~up & (P[:, 2] > 1.64); W[lo] = 0; W[lo, jw] = 1
    hide, dk, pale = lin(0x3b332b), lin(0x171412), lin(0x6c655c)
    def tint(p, n): l_ = np.clip((.75 - p[:, 1]) / .4, 0, 1)[:, None]; fc = np.clip((p[:, 2] - 1.45) / .2, 0, 1)[:, None]; c = hide * (1 - l_ * .8) + dk * l_ * .8; blot = np.clip(.5 + .9 * noise(p, 13, 41) + .5 * noise(p, 40, 42), 0, 1)[:, None]; c = c * (1 - .6 * fc) + (pale * blot + hide * .55 * (1 - blot)) * .6 * fc; nose = np.clip((p[:, 2] - 1.83) / .05, 0, 1)[:, None]; c = c * (1 - .75 * nose) + dk * 1.3 * .75 * nose; hf = (p[:, 1] < .10)[:, None]; return np.where(hf, dk * .7, c) * (1 + .25 * noise(p, 14, 8))[:, None]
    body = body_mesh(P, F, W, 'hide', tint); bt = tree([body]); face = body.p[:, 2] > 1.40; body.uv *= 1.7; cen = body.p[body.tri].mean(1); fl = (cen[:, 1] > .80) & (cen[:, 2] < 1.36); coat = part(body, fl); coat.mat[:, 0] = L['fleece']; coat.uv *= .55; coat.tint[:] = lin(0x2c251d) * (.8 + .5 * np.clip(noise(coat.p, 9, 51), -1, 1))[:, None]; bare = part(body, ~fl); parts = []; SL = [0x4b5056, 0x3d4247, 0x565a5b, 0x464649, 0x34393e, 0x494d4a]
    def lichen(m): g = np.clip(noise(m.p, 11, 5) * 2.0 + m.n[:, 1] * .6 - .95, 0, 1)[:, None]; m.tint = m.tint * (1 - g) + lin(0x74754c) * .7 * g; g2 = np.clip(noise(m.p, 17, 15) * 2.4 - .8, 0, 1)[:, None]; m.tint = m.tint * (1 - g2) + lin(0xa9a79a) * .8 * g2; return m
    for z in np.linspace(-1.10, 1.20, 21): # rubble close to the hide, so no gap between the big ones is bare
        cy = np.interp(z, [-1.2, -.8, .4, 1.2], [1.0, 1.05, 1.1, 1.22]); span = np.interp(z, [-1.12, -.7, .5, .9, 1.18], [50, 78, 84, 68, 50]); n = int(np.interp(z, [-1.12, 0, 1.2], [5, 10, 7]))
        for k in range(n):
            a = math.radians(-span + 2 * span * (k + rng.random()) / n); d = V(math.sin(a), math.cos(a), 0); h = bt.ray_cast(Vector(V(0, cy, z + rng.uniform(-.04, .04)) + d * 1.4), Vector(-d), 1.4)
            if h[0] is not None: nn = np.array(h[1]); parts.append(one(lichen(slab(np.array(h[0]) + nn * .010, nn + rng.normal(0, .16, 3), V(d[0] * .1 + rng.normal(0, .5), .05, 1), rng.uniform(.08, .15), rng.uniform(.09, .16), rng.uniform(.014, .024), rng, SL[rng.integers(6)], sheets=1, back=False)), body, np.array(h[0])))
    for row, z in enumerate(np.linspace(-1.12, 1.18, 17)): # shingles, tail to neck, each lapping the one behind
        cy = np.interp(z, [-1.2, -.8, .4, 1.2], [1.0, 1.05, 1.1, 1.22]); span = np.interp(z, [-1.12, -.7, .5, .9, 1.18], [55, 82, 88, 70, 48]); n = int(np.interp(z, [-1.12, 0, 1.18], [6, 11, 7]))
        for k in range(n):
            a = math.radians(-span + 2 * span * (k + .5 + .5 * (row % 2) * (k < n - 1)) / n) + rng.normal(0, .03); d = V(math.sin(a), math.cos(a), 0); h = bt.ray_cast(Vector(V(0, cy, z) + d * 1.4), Vector(-d), 1.4)
            if h[0] is None: continue
            nn = np.array(h[1]); o = np.array(h[0]) + nn * (.020 + rng.uniform(0, .020)); w = rng.uniform(.15, .25) * (1.15 if abs(a) < .5 else 1); m = slab(o, nn + V(0, 0, -.32 - rng.uniform(0, .15)), V(d[0] * .1, .05, 1), w, rng.uniform(.19, .32), rng.uniform(.024, .046), rng, SL[rng.integers(6)]); parts.append(one(lichen(m), body, np.array(h[0])))
    for i in range(9): z = np.linspace(-.75, .95, 9)[i]; h = bt.ray_cast(Vector((0, 3, z)), Vector((0, -1, 0)), 3); o = np.array(h[0]); hh = [.12, .16, .20, .24, .30, .36, .34, .26, .16][i]; parts.append(one(lichen(slab(o + V(rng.normal(0, .02), hh * .38, -.05), V(1, .1, rng.normal(0, .15)), V(0, 1, -.45), .15, hh, .050, rng, SL[i % 5])), body, o)) # a ridge of upended slates
    horn_o = V(.105, 1.45, 1.36)
    for s in (1, -1):
        X = lambda x, y, z: V(s * x, y, z); c = spline([X(.09, 1.44, 1.38), X(.24, 1.56, 1.30), X(.42, 1.50, 1.20), X(.52, 1.28, 1.20), X(.51, 1.05, 1.36), X(.43, .94, 1.60), X(.35, .97, 1.82)], 40); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); sz = np.interp(np.arange(40), [0, 8, 26, 36, 39], [.125, .135, .105, .055, .020]) * (1 if s > 0 else .95)
        m = tube(c, sz * .74, 9, squash=.8); mat(m, 'slate', 0x2a2d31, .2); m.uv = m.uv * [1.6, .7]; m.uv[:, 1] = .02 + .7 * np.abs((m.uv[:, 1] % 2) - 1); parts.append(m.rigid('head', bones))
        gap = np.linalg.norm(np.diff(c, axis=0), axis=1)
        for i in range(39): side = V(s, .0, .15); m = slab((c[i] + c[i + 1]) / 2 + rng.normal(0, .003, 3), T[i] + rng.normal(0, .035, 3), side, sz[i] * 1.95 * rng.uniform(.93, 1.10), sz[i] * 1.68 * rng.uniform(.93, 1.10), gap[i] * rng.uniform(1.05, 1.35), rng, SL[rng.integers(6)], sheets=1 + (i % 3 == 0), back=False); parts.append(lichen(m).rigid('head', bones)) # bedded one on the next, no daylight between
    for i in range(16): a = rng.uniform(-1, 1); o = V(a * .125, 1.47 - abs(a) * .05 + rng.uniform(-.02, .03), 1.50 + rng.uniform(-.07, .05)); parts.append(lichen(slab(o, V(a * .7, .55, 1.), V(0, 1, -.4), rng.uniform(.07, .12), rng.uniform(.08, .15), .026, rng, SL[rng.integers(6)])).rigid('head', bones)) # the boss of the brow
    for s in (1, -1): # cloven hooves of layered horn, each toe splayed a little, two dew claws behind
        for z, bn in ((.555, 'paw'), (-.905, 'pad')):
            for t in (-1, 1):
                v = []
                for y, w, z0, z1 in ((.150, .024, -.040, .040), (.110, .030, -.052, .062), (.055, .035, -.060, .092), (.002, .038, -.066, .122)):
                    for a in np.linspace(0, 2 * math.pi, 14, endpoint=False): e = lambda q: math.copysign(abs(q) ** .75, q); x = e(math.cos(a)); q = e(math.sin(a)); v.append([w * x * (1 - .45 * max(q, 0) ** 2) + t * (.036 + (.15 - y) * .10), y + .003 * math.sin(a * 5), (z0 + z1) / 2 + q * (z1 - z0) / 2])
                fc = [[i * 14 + k, (i + 1) * 14 + k, (i + 1) * 14 + (k + 1) % 14, i * 14 + (k + 1) % 14] for i in range(3) for k in range(14)] + [list(range(14))[::-1], list(range(42, 56))]; fc = [q[::-1] for q in fc]
                uv = [np.array([[v[k][0] * 2 + v[k][2], v[k][1] * 3] for k in q]) for q in fc]; m = solid(np.array(v) + V(s * .32, 0, z), fc, uv, angle=.9); mat(m, 'bark', 0x2b2621, .25); m.tint = np.clip(m.tint * (1 + .35 * np.sin(m.p[:, 1] * 190))[:, None] * np.where(m.p[:, 1] < .02, 1.6, 1.)[:, None], 0, 1); parts.append(m.rigid(f"{bn}.{'L' if s > 0 else 'R'}", bones))
                d_ = lathe([(0, .018), (.013, .006), (.010, -.030), (0, -.040)], 7); d_.p = d_.p + V(s * .32 + t * .034, .190, z - .075); parts.append(mat(d_, 'bark', 0x211d19, .2).rigid(f"{bn}.{'L' if s > 0 else 'R'}", bones))
    for s in (1, -1): # a shelf of slate over each eye
        for k, (y, z) in enumerate(((1.402, 1.500), (1.408, 1.545), (1.396, 1.590))): parts.append(lichen(slab(V(s * (.112 - .008 * abs(k - 1)), y, z), V(s * .35, 1., .1 * (k - 1)), V(s * -.7, .2, .4 * (k - 1)), .055, .050, .017, rng, SL[k + 1], sheets=1)).rigid('head', bones))
    for i in range(34):
        t = rng.random(); x = np.clip(rng.normal(0, .040) * (1.3 - t), -.062, .062); q = Vector((x, 1.8, 1.55 + t * .22)); h = bt.ray_cast(q, Vector((0, -1, 0)), 1.)
        if h[0] is not None and h[0][1] > 1.15: nn = np.array(h[1]); parts.append(lichen(slab(np.array(h[0]) + nn * .003, nn + V(0, .25, 0), V(0, .5, -1), rng.uniform(.030, .055) * (1.2 - .5 * t), rng.uniform(.035, .065) * (1.2 - .5 * t), .011, rng, SL[rng.integers(6)], sheets=1, back=False)).rigid('head', bones))
    ey = eyeballs([(.126, 1.342, 1.566), (-.126, 1.342, 1.566)], .028, J); ey.mat[:, 0] = L['bone']; ey.tint[:] = lin(0x4a2f10); pu = np.abs(ey.p[:, 0]) > .1455; ey.tint[pu] = lin(0x0c0a08)
    wool = lambda p: lin([0x5b5142, 0x74695a, 0x3e362c][rng.integers(3)]) * 1.05; down = lambda p, n: V(n[0] * .5, -1., -.30); Lw = lambda p: .13 + .16 * np.clip((1.15 - p[1]) / .3, 0, 1) + .12 * (p[2] > .7) * (p[1] < 1.2)
    kp = lambda c, n: (c[:, 1] > .66) * (c[:, 2] < 1.32) * (.45 + .55 * (c[:, 1] < 1.32) + 1.5 * (np.abs(c[:, 1] - 1.12) < .12)) * (.5 + 1.2 * (c[:, 1] < 1.25) + .8 * (c[:, 2] > .75)); hair = fur(None, body, 4600, kp, down, Lw, lambda p: .036 + .012 * (p[1] < .95), wool, rng, 3, .02, .22, (0, 4), .35); stub = fur(None, body, 1900, lambda c, n: (c[:, 2] > 1.36) * (c[:, 2] < 1.86) * (c[:, 1] < 1.50) * (.6 + (c[:, 1] < 1.22) * 1.2), lambda p, n: V(n[0] * .5, -.55, .35 if p[1] > 1.2 else -.25), lambda p: .026 + .080 * (p[1] < 1.12) * (p[2] < 1.76), lambda p: .014, lambda p: wool(p) * rng.uniform(.25, .8), rng, 2, .003, .22, (0, 4), .15); hair = join([hair, stub])
    outfit = join([bare, coat] + parts); print('   raw', len(outfit.tri)); near = dict(outfit=join([decimate(bare, 11000 / len(bare.tri)), decimate(coat, 4200 / len(coat.tri)), join(parts), ey]), hair=hair); hard = join(parts); far = dict(outfit=join([decimate(bare, 1700 / len(bare.tri)), decimate(coat, 900 / len(coat.tri)), decimate(hard, 6500 / len(hard.tri), True), ey]), hair=fur(None, body, 380, kp, down, lambda p: Lw(p) * 1.25, lambda p: .13, wool, rng, 2, .02, .28, (0, 4), .35)); finish('ram', J, PAR, near, far, dict(kind='ram', height=1.75, jaw=[0, 1.08, 1.75]))

def eel():
    """An eel gone long in the dark of the weirs. The lamp on its brow is the colour of a ferryman's window; behind it is mostly throat."""
    clear(); rng = np.random.default_rng(23); cy = lambda z: np.interp(z, [-3.3, -2.4, -1.4, -.5, .3, 1.0, 1.6], [.13, .19, .28, .38, .42, .47, .54]); rad = lambda z: np.interp(z, [-3.35, -2.9, -2.0, -1.0, 0, .8, 1.25], [.012, .055, .125, .195, .235, .235, .19])
    J, PAR = quad({'hips': (0, .39, -.50), 'spine1': (0, .41, -.10), 'spine2': (0, .43, .30), 'chest': (0, .46, .70), 'neck1': (0, .49, 1.02), 'neck2': (0, .52, 1.28), 'head': (0, .55, 1.50), 'jaw': (0, .49, 1.54), 'tail0': (0, .33, -.95), 'tail1': (0, .26, -1.55), 'tail2': (0, .20, -2.15), 'tail3': (0, .16, -2.75)},
                  [(.17, .47, .74), (.24, .40, .80), (.46, .32, .62), (.52, .07, .80)], [(.15, .37, -.50), (.27, .31, -.34), (.38, .20, -.62), (.38, .06, -.52)])
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0: ell(q, c, r, t); x, y, z = q.T
        d = (np.sqrt((x / .80) ** 2 + (y - cy(z)) ** 2) - rad(z)) * .8; d = np.maximum(d, z - 1.42); d = np.maximum(d, -3.4 - z); d = smin(d, E((0, .55, 1.62), (.185, .150, .36), .04), .10); d = smin(d, C((0, .53, 1.70), (0, .55, 2.05), .130, .075, 1.15), .06); d = smin(d, C((0, .445, 1.52), (0, .435, 2.06), .105, .060, 1.2), .03); d = smin(d, E((.10, .66, 1.72), (.050, .042, .075)), .03)
        d = -smin(-d, np.maximum(np.abs(y - (.492 + .03 * (z - 1.6) + .02 * np.sin(z * 14))) - .013, 1.46 + x * .2 - z), .010); d = -smin(-d, E((.125, .665, 1.755), (.030, .028, .032)), .012); g = np.zeros(len(p))
        for k in range(5): zz = 1.16 - .055 * k; g = np.maximum(g, np.exp(-((z - zz - .10 * (y - .45)) / .010) ** 2) * (y < .58) * (y > .34) * (x > .08))
        d = d + .022 * g; d = smin(d, C((.16, .45, .78), (.30, .38, .76), .085, .060), .05); d = smin(d, C((.30, .38, .76), (.46, .32, .63), .058, .044), .03); d = smin(d, C((.46, .32, .63), (.52, .08, .78), .042, .030), .03); d = smin(d, C((.14, .36, -.48), (.27, .30, -.35), .062, .044), .04); d = smin(d, C((.27, .30, -.35), (.38, .19, -.61), .040, .028), .02); d = smin(d, C((.38, .19, -.61), (.38, .06, -.53), .026, .024), .02)
        for ox, oz, l_ in ((.52, .82, .25), (.38, -.50, .18)):
            for a in (-.75, -.25, .25, .75): d = smin(d, C((ox, .045, oz), (ox + math.sin(a) * l_, .020, oz + math.cos(a) * l_), .022, .010), .016)
            d = smin(d, E((ox, .024, oz + l_ * .42), (l_ * .55, .010, l_ * .50)), .012)
        return d - .006 * noise(p, 26, 4) - .010 * noise(p, 9, 3)
    P, F = nets(f, (-.86, -.02, -3.45), (.86, .86, 2.18), .0165)
    segs = [('hips', J['hips'], J['spine1'], .2), ('spine1', J['spine1'], J['spine2'], .22), ('spine2', J['spine2'], J['chest'], .22), ('chest', J['chest'], J['neck1'], .22), ('neck1', J['neck1'], J['neck2'], .2), ('neck2', J['neck2'], J['head'], .17), ('head', J['head'], (0, .56, 2.05), .15), ('jaw', (0, .44, 1.60), (0, .43, 2.05), .08), ('tail0', J['tail0'], J['tail1'], .2), ('tail0', J['hips'], J['tail0'], .12), ('tail1', J['tail1'], J['tail2'], .16), ('tail2', J['tail2'], J['tail3'], .12), ('tail3', J['tail3'], (0, .13, -3.3), .1)] + mirror([('scap.L', (.17, .47, .74), J['arm.L'], .07), ('arm.L', J['arm.L'], J['fore.L'], .07), ('fore.L', J['fore.L'], J['paw.L'], .05), ('paw.L', J['paw.L'], (.52, .02, 1.02), .07), ('thigh.L', J['thigh.L'], J['shin.L'], .06), ('shin.L', J['shin.L'], J['hock.L'], .05), ('hock.L', J['hock.L'], J['pad.L'], .04), ('pad.L', J['pad.L'], (.38, .02, -.36), .06)])
    bones = list(J); W = skinned(P, bones, PAR, segs, F=F); jw, hd = bones.index('jaw'), bones.index('head'); lip = .492 + .03 * (P[:, 2] - 1.6) + .02 * np.sin(P[:, 2] * 14); fr = np.clip((P[:, 2] - 1.47 - .2 * np.abs(P[:, 0])) / .06, 0, 1)[:, None]; I = np.eye(len(bones)); W = np.where((P[:, 1] > lip)[:, None], W * (1 - fr) + I[hd] * fr, W * (1 - fr) + I[jw] * fr)
    back, mid, belly = lin(0x15191a), lin(0x3a3d2c), lin(0x9a8a62)
    def tint(p, n): h = (p[:, 1] - cy(p[:, 2])) / np.maximum(rad(p[:, 2]), .05); k = np.clip(.5 + h * .8 + .5 * noise(p, 7, 2), 0, 1)[:, None]; c = mid * (1 - k) + back * k; b = np.clip(-h * 1.4 - .35 + .3 * noise(p, 10, 6), 0, 1)[:, None]; c = c * (1 - b) + belly * b; sp = np.clip(noise(p, 24, 9) * 4 - 1.8, 0, 1)[:, None] * (1 - b); c = c * (1 - sp * .5) + lin(0x7a7444) * sp * .5; m_ = ((np.abs(p[:, 1] - .492 - .03 * (p[:, 2] - 1.6)) < .035) & (np.abs(p[:, 0]) < .115) & (p[:, 2] > 1.5) & (p[:, 2] < 2.05))[:, None]; return np.where(m_, lin(0x5a1f1c), c) * (1 + .2 * noise(p, 18, 8))[:, None]
    body = body_mesh(P, F, W, 'hide', tint); body.uv *= 1.3; body = unbridge(body, bones); parts = []; glow = []
    def fin(rows, tint_): # rows of points root to edge
        n = len(rows[0]); v = np.array(rows).reshape(-1, 3); f = [[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(len(rows) - 1) for j in range(n - 1)]; uv = [np.stack([v[q][:, 2], v[q][:, 1] + np.abs(v[q][:, 0])], 1) for q in f]; ob = obj_from(v, f, uv); m = extract(ob); bpy.data.objects.remove(ob); m2 = Mesh(m.p.copy(), -m.n, m.uv.copy(), m.tri[:, ::-1].copy()); m = join([m, m2]); mat(m, 'hide', 0xffffff, 0); m.tint[:] = tint_(m.p); return weigh(m, body)
    for sg, z0, z1, hh in ((1, 1.05, -3.42, .21), (-1, -.95, -3.42, .13)): # ribbon fin with rays
        z = np.linspace(z0, z1, 150); ray = np.abs(np.sin(np.arange(150) * np.pi / 3)); prof = hh * np.interp(np.linspace(0, 1, 150), [0, .06, .5, .9, 1], [.1, .8, 1, .8, .5]) * (1 + .12 * noise(np.stack([z, z * 0, z * 0], 1), 9, 3)); rows = [np.stack([.012 * np.sin(z * 9) * t, cy(z) + sg * (rad(z) * .86 + prof * t * (1 - .16 * (1 - ray))), z - .10 * t], 1) for t in np.linspace(0, 1, 5)]; parts.append(fin(rows, lambda p: lin(0x2a2f24) * (1 + .5 * np.sin(p[:, 2] * 150))[:, None] + lin(0x6e3a1e) * .5 * np.clip((np.abs(p[:, 1] - cy(p[:, 2])) - rad(p[:, 2]) - .08) / .1, 0, 1)[:, None]))
    for s in (1, -1): # needles, long and uneven, some outside the lip
        for k in range(24):
            t = k / 23; z = 1.56 + .50 * t; x = s * np.interp(z, [1.5, 1.7, 1.95, 2.07], [.140, .135, .088, .030]); yy = .492 + .03 * (z - 1.6) + .02 * math.sin(z * 14); l_ = rng.uniform(.035, .075) * (1.5 if k % 5 == 3 else 1)
            for up in (1, -1): q = spline([V(x, yy + up * .020, z), V(x * 1.08, yy - up * l_ * .4, z + .006), V(x * .98, yy - up * l_, z - .012)], 5); parts.append(mat(tube(q, .0062 * V(1, .9, .7, .45, .08), 5), 'bone', 0xb9ab7e, .1).rigid('head' if up > 0 else 'jaw', bones))
    stalk = spline([V(0, .66, 1.60), V(0, .84, 1.58), V(.02, 1.02, 1.72), V(.03, 1.05, 1.98), V(.03, .93, 2.18), V(.03, .84, 2.22)], 26); parts.append(mat(tube(stalk, np.linspace(.026, .009, 26), 8), 'hide', 0x2c2a20, .1).rigid('head', bones)); e = stalk[-1]; lamp = lathe([(0, .012), (.024, 0), (.046, -.030), (.052, -.060), (.040, -.092), (.016, -.112), (0, -.118)], 14); lamp.p += e; glow.append(mat(lamp, 'bone', 0xffffff, 0, 1.).rigid('head', bones))
    for k in range(7): a = k / 7 * 6.283; q = spline([e + V(0, .012, 0), e + V(math.sin(a) * .050, -.030, math.cos(a) * .050), e + V(math.sin(a) * .058, -.070, math.cos(a) * .058), e + V(math.sin(a) * .030, -.150 - .05 * (k % 3), math.cos(a) * .030)], 9); parts.append(mat(tube(q, np.linspace(.008, .003, 9), 5), 'hide', 0x231f17, .1).rigid('head', bones)) # the skin that cages the light
    for s in (1, -1):
        for k in range(22): z = 1.0 - k * .165; yy = cy(z) - .15 * rad(z); x = s * rad(z) * .80 * .975; m = lathe([(0, .010), (.010, .007), (.015, 0)], 8); m.p = m.p * (1.1 - k * .02); m = place(Mesh(m.p[:, [0, 2, 1]], m.n[:, [0, 2, 1]], m.uv, m.tri[:, ::-1]), V(x, yy, z), V(s, -.1, 0)); glow.append(weigh(mat(m, 'bone', 0xffffff, 0, 1.), body))
        for k in range(3): o = V(s * (.05 + .035 * k), .44 - .01 * k, 2.02 - .06 * k); q = spline([o, o + V(s * .05, -.06, .10), o + V(s * .11, -.20, .10), o + V(s * .13, -.30, .02)], 12); parts.append(mat(tube(q, np.linspace(.010, .002, 12), 5), 'hide', 0x3a3324, .1).rigid('jaw', bones))
    ey = eyeballs([(.118, .667, 1.752), (-.118, .667, 1.752)], .030, J); ey.mat[:, 0] = L['bone']; ey.tint[:] = lin(0xc9c39a); pu = (np.abs(ey.p[:, 0]) > .137); ey.tint[pu] = lin(0x0a0a08)
    P_ = join(parts); near = dict(outfit=join([unbridge(decimate(body, min(1, 24000 / len(body.tri)), True), bones), P_, ey] + glow)); far = dict(outfit=join([unbridge(decimate(body, 3600 / len(body.tri), True), bones), decimate(join(parts[:2]), .35, True), decimate(join(parts[2:]), .18), decimate(ey, .5), decimate(join(glow), .5)])); finish('eel', J, PAR, near, far, dict(kind='eel', height=.95, jaw=[0, .43, 1.9]))

def widow():
    """She weaves in the shallows on legs like bundled reeds. Where a head would be there is an eel-trap, and the spines in its throat point inwards."""
    clear(); rng = np.random.default_rng(41)
    J, PAR = quad({'hips': (0, 1.92, -.36), 'spine1': (0, 2.00, -.12), 'spine2': (0, 2.06, .10), 'chest': (0, 2.04, .32), 'neck1': (0, 2.08, .54), 'neck2': (0, 2.14, .74), 'head': (0, 2.16, .94), 'jaw': (0, 2.10, 1.00), 'tail0': (0, 1.84, -.60), 'tail1': (0, 1.62, -.78), 'tail2': (0, 1.38, -.86), 'tail3': (0, 1.16, -.88)},
                  [(.17, 2.06, .34), (.26, 1.96, .42), (.60, 1.32, .16), (.70, .10, .66)], [(.18, 1.90, -.36), (.52, 1.52, -.16), (.62, .90, -.78), (.68, .09, -.62)]); bones = list(J); parts = []; REED = [0x8a7b4a, 0x6a6a3c, 0x3d3a22, 0x9a8c5c]
    def stem(q, r, tint, bn, n=None, seg=6, joints=0, layer='wood', wear=.3):
        c = spline(q, n or max(6, len(q) * 4)); k = len(c); rr = np.broadcast_to(r, k).copy() if np.ndim(r) else np.full(k, float(r))
        if joints: s = np.linspace(0, joints, k); rr *= 1 + .28 * np.exp(-((s - np.round(s)) / .10) ** 2)
        m = tube(c, rr, seg); g = m.uv.copy(); m.uv = np.stack([g[:, 1], g[:, 0]], 1); mat(m, layer, 0xffffff, wear); m.tint[:] = (lin(tint) if isinstance(tint, int) else tint) * rng.uniform(.65, 1.2); return m.rigid(bn, bones) if bn else m
    # legs: bundles of living stem lashed at the joints
    for s, sg in (('L', 1), ('R', -1)):
        for chain in (('arm', 'fore', 'paw'), ('thigh', 'shin', 'hock', 'pad')):
            for a, c in zip(chain, chain[1:]):
                p, q = V(*J[f'{a}.{s}']), V(*J[f'{c}.{s}']); d = q - p; ln = np.linalg.norm(d); d /= ln; x = np.cross(d, V(0, 0, 1.)); x /= np.linalg.norm(x); y = np.cross(d, x); lowr = c in ('paw', 'pad'); up = a in ('arm', 'thigh'); r0 = .046 if up else .034 if not lowr else .028; r1 = r0 * (.62 if lowr else .78)
                parts.append(stem([p - d * .02, (p + q) / 2 + y * .008, q + d * .015], np.linspace(r0, r1, 40) * .85, 0x2b2718, f'{a}.{s}', 40, 8, 5, 'bark'))
                for k in range(7 if up else 6): an = k / 6.3 * 6.283 + rng.uniform(-.3, .3); o0, o1 = (x * math.cos(an) + y * math.sin(an)) * r0 * 1.0, (x * math.cos(an + .9) + y * math.sin(an + .9)) * r1 * 1.0; parts.append(stem([p - d * rng.uniform(.0, .06) + o0 * .8, p + d * ln * .30 + o0 * 1.22, p + d * ln * .7 + o1 * 1.2, q + d * rng.uniform(-.02, .05) + o1 * .7], np.linspace(.0145, .010, 30) * rng.uniform(.8, 1.2), REED[rng.integers(4)], f'{a}.{s}', 30, 5, 6))
                for t in ((.04, .5, .93) if not lowr else (.05, .36, .66)): # lashings
                    r = r0 + (r1 - r0) * t + .019; o = p + d * ln * t; parts.append(stem([o + d * .0065 * w + (x * math.cos(w) + y * math.sin(w)) * r for w in np.linspace(-9, 9, 34)], .0052, 0x4e4430, f'{a}.{s}', 70, 4, 0, 'boucle', .5))
        for bn, tz in (('paw', 1), ('pad', 1)): # heron-splayed root feet
            o = V(*J[f'{bn}.{s}']) * [1, 0, 1] + V(0, .05, 0)
            for a in (-.9, -.3, .3, .9, 2.8): l_ = .24 if a < 2 else .14; parts.append(stem([o + V(0, .05, 0), o + V(math.sin(a) * l_ * .4, .015, math.cos(a) * l_ * .4), o + V(math.sin(a) * l_, -.035, math.cos(a) * l_)], np.linspace(.020, .005, 14), 0x3a3222, f'{bn}.{s}', 14, 6, 2, 'bark'))
    # trunk: a narrow ribbed cage of withies, wrapped
    ring = lambda z: (np.interp(z, [-.52, -.36, -.1, .15, .36, .56, .74], [.05, .15, .145, .135, .165, .10, .062]), np.interp(z, [-.52, -.36, -.1, .15, .36, .56, .74], [.05, .17, .19, .19, .21, .11, .066]), np.interp(z, [-.52, -.36, -.12, .10, .32, .54, .74], [1.86, 1.90, 1.96, 2.02, 2.01, 2.08, 2.14]))
    bz = lambda z: 'hips' if z < -.24 else 'spine1' if z < -.01 else 'spine2' if z < .21 else 'chest' if z < .45 else 'neck1' if z < .64 else 'neck2'
    T = np.linspace(-.54, .78, 45); an = np.linspace(0, 2 * np.pi, 25); rows = [np.stack([np.sin(an[:-1]) * ring(z)[0] * .86, ring(z)[2] + np.cos(an[:-1]) * ring(z)[1] * .86, np.full(24, z)], 1) for z in T]; v = np.array(rows).reshape(-1, 3); f = [[i * 24 + j, i * 24 + (j + 1) % 24, (i + 1) * 24 + (j + 1) % 24, (i + 1) * 24 + j] for i in range(44) for j in range(24)]; ob = obj_from(v, f, [np.array([[i * .03, j * .03], [i * .03, j * .03 + .03], [i * .03 + .03, j * .03 + .03], [i * .03 + .03, j * .03]]) for i in range(44) for j in range(24)]); core = extract(ob); bpy.data.objects.remove(ob)
    if ((core.p - V(0, 2.0, .1)) * core.n * V(1, 1, 0)).sum() < 0: core.n, core.tri = -core.n, core.tri[:, ::-1]
    segs = [('hips', J['hips'], J['spine1'], .2), ('spine1', J['spine1'], J['spine2'], .2), ('spine2', J['spine2'], J['chest'], .2), ('chest', J['chest'], J['neck1'], .2), ('neck1', J['neck1'], J['neck2'], .15), ('neck2', J['neck2'], J['head'], .12)]; core.w = skinned(core.p, bones, PAR, segs, it=0); mat(core, 'boucle', 0x26241a, .5); near_ = core; parts.append(core)
    for i in range(58): # long withies nose to tail
        a = i / 58 * 6.283; z0, z1 = rng.uniform(-.56, -.30), rng.uniform(.30, .74); zz = np.linspace(z0, z1, 11); q = [V(math.sin(a + .25 * math.sin(z * 4)) * ring(z)[0], ring(z)[2] + math.cos(a + .25 * math.sin(z * 4)) * ring(z)[1], z) + V(math.sin(a), math.cos(a), 0) * rng.uniform(-.004, .014) for z in zz]; parts.append(weigh(stem(q, rng.uniform(.006, .012), REED[rng.integers(4)], None, 26, 5), core))
    for z in (-.40, -.20, .02, .24, .42, .60): r = ring(z); parts.append(weigh(stem([V(math.sin(t) * (r[0] + .016), r[2] + math.cos(t) * (r[1] + .016), z + .010 * t / 3 * (-1 if t > 9.4 else 1)) for t in np.linspace(0, 18.8, 60)], .0085, 0x4e4430, None, 110, 5, 0, 'boucle', .5), core))
    # the creel slung under her tail, half full of something wrapped
    cc = V(0, 1.62, -.66); pr = [(.03, .24), (.13, .21), (.20, .10), (.23, -.04), (.21, -.18), (.14, -.27), (.02, -.30)]; pt = np.array(pr); yy = np.linspace(.24, -.30, 30); rr = np.interp(-yy, -pt[:, 1], pt[:, 0]); bk = []
    inn = lathe(list(zip(rr * .90, yy)), 20); inn.p += cc; bk.append(mat(inn, 'boucle', 0x1a1811, .5).rigid('tail0', bones))
    for i in range(30): a = i / 30 * 6.283; bk.append(stem([cc + V(math.sin(a) * r, y, math.cos(a) * r * .95) for r, y in zip(rr[::3] + .004, yy[::3])], .0085, REED[i % 4], 'tail0', 24, 5))
    for i, y in enumerate(np.linspace(.21, -.27, 17)): r = float(np.interp(-y, -pt[:, 1], pt[:, 0])) + .006; t = np.linspace(0, 6.283, 61); bk.append(stem(np.stack([np.sin(t) * (r + .010 * np.cos(t * 15 + i * np.pi)), cc[1] + y + 0 * t, cc[2] + np.cos(t) * (r + .010 * np.cos(t * 15 + i * np.pi)) * .95], 1), .0070, REED[(i * 3) % 4], 'tail0', 120, 4))
    parts += bk
    for k in range(6): a = k / 6 * 6.283; parts.append(stem([V(math.sin(a) * .06, 1.88, -.50 + math.cos(a) * .05), cc + V(math.sin(a) * .13, .23, math.cos(a) * .12)], .0085, 0x5a4c36, 'tail0', 10, 5, 0, 'boucle'))
    # the trap
    hc = V(0, 2.17, .86); ax = V(0, -.10, 1); ax /= np.linalg.norm(ax); ux = V(1, 0, 0); vx = np.cross(ax, ux); H = lambda t: np.interp(t, [0, .12, .35, .70, .92, 1], [.045, .105, .150, .165, .185, .215]); LN = .62; pt3 = lambda t, a, k=1.: hc + ax * (t * LN - .10) + (ux * math.sin(a) + vx * math.cos(a)) * H(t) * k
    for i in range(34): a = i / 34 * 6.283; parts.append(stem([pt3(t, a + .12 * t) for t in np.linspace(0, 1 + rng.uniform(-.02, .07), 9)], .0075, REED[i % 4], 'head', 24, 5))
    for i, t in enumerate(np.linspace(.04, .99, 20)): w = np.linspace(0, 6.283, 69); parts.append(stem([pt3(t, x, 1 + .045 * math.cos(x * 17 + i * np.pi)) for x in w], .0062 if i < 19 else .013, REED[(i * 3) % 4] if i < 19 else 0x4e4430, 'head', 120, 4))
    for i in range(22): a = i / 22 * 6.283; parts.append(stem([pt3(.985, a), pt3(.90, a, .72), pt3(.66, a, .30 + .10 * (i % 2)), pt3(.50, a, .16 + .16 * (i % 2))], np.linspace(.0085, .0018, 14), 0xa8966a if i % 3 else 0x6a5a38, 'head', 14, 5)) # the throat
    dark = lathe([(.030, 0), (.095, .07), (.135, .20), (.145, .36)], 18); M = np.stack([ux, ax, np.cross(ux, ax)]); dark.p = dark.p @ M + hc - ax * .09; dark.n = -(dark.n @ M); dark.tri = dark.tri[:, ::-1]; parts.append(mat(dark, 'wool', 0x060605, 0).rigid('head', bones)); gl = []
    for x, y, z, r in ((-.045, .030, .17, .013), (.045, .030, .17, .013), (-.020, .058, .15, .008), (.020, .058, .15, .008)): m = lathe([(0, r), (r * .7, r * .7), (r, 0), (r * .7, -r * .7), (0, -r)], 8); m.p += hc + ux * x + vx * -y * -1 + ax * z; gl.append(mat(m, 'bone', 0xffffff, 0, 1.).rigid('head', bones))
    # weaving arms, folded under the breast, a bobbin always turning between them
    for s in (1, -1):
        for a, b_, c, e in (((.10, 1.92, .42), (.26, 1.68, .58), (.09, 1.62, .84), (.02, 1.70, .92)), ((.08, 1.88, .30), (.20, 1.58, .40), (.07, 1.48, .66), (.02, 1.54, .78))):
            q = [V(s * p[0], p[1], p[2]) for p in (a, b_, c, e)]; parts.append(stem([q[0], q[1]], np.linspace(.020, .014, 12), REED[1], 'chest', 12, 6, 2)); parts.append(stem([q[1], q[2]], np.linspace(.015, .010, 12), REED[0], 'chest', 12, 6, 2)); [parts.append(stem([q[2], q[2] * .6 + q[3] * .4 + V(s * .02 * k, .02, 0), q[3] + V(s * .012 * k, .01 * k, .02 * k)], np.linspace(.0075, .002, 8), 0x3a3222, 'chest', 8, 5)) for k in (-1, 0, 1)]
    bob = lathe([(0, .09), (.018, .085), (.020, .05), (.034, .03), (.036, -.03), (.020, -.05), (.018, -.085), (0, -.09)], 12); bob.p = bob.p[:, [1, 0, 2]] * V(1, 1, 1); bob.n = bob.n[:, [1, 0, 2]]; bob.tri = bob.tri[:, ::-1]; bob.p += V(0, 1.68, .92); parts.append(mat(bob, 'boucle', 0x9a937e, .3).rigid('chest', bones))
    # her weaving: torn net falling from flanks and creel
    net = []
    for sg, z0, z1, top, l_ in ((1, -.42, .42, .02, 1.05), (-1, -.42, .42, .02, .85), (0, -.17, .17, 0, .80)):
        nx = 11 if sg else 8; ny = int(l_ / .075); at = lambda i, j: (V(sg * (ring(np.clip(z0 + (z1 - z0) * i / nx, -.5, .7))[0] + .015 + .10 * math.sin(j / ny * 1.6) + .02 * math.sin(i * 1.3 + j * .4)), 1.99 - .02 * abs(i - nx / 2) - j / ny * l_, z0 + (z1 - z0) * i / nx + .02 * math.sin(j * .7 + i)) if sg else V(z0 + (z1 - z0) * i / nx, 1.40 - j / ny * l_, -.72 - .10 * math.sin(j / ny * 2) + .02 * math.sin(i * 2 + j * .5)))
        for i in range(nx + 1):
            for j in range(ny):
                if rng.random() < .08 + .75 * (j / ny) ** 3: continue
                a = at(i, j)
                for di in (-.5, .5):
                    o = at(i + (.5 if j % 2 else 0), j); e = at(i + (.5 if j % 2 else 0) + di, j + 1); m = tube(np.array([o, (o + e) / 2 + V(0, -.006, 0), e]), .0030, 3, cap=False); mat(m, 'linen', 0x8f866c, .6); m.tint *= rng.uniform(.5, 1.1); bn = ('hips' if a[2] < -.2 else 'spine1' if a[2] < .05 else 'spine2' if a[2] < .25 else 'chest') if sg else 'tail1'; net.append(m.rigid(bn, bones))
    hp = []
    for i in range(420): # wet weed and split reed trailing off everything
        k = i % 5; z = rng.uniform(-.5, .55); r = ring(z); a = rng.uniform(-2.2, 2.2); o = V(math.sin(a) * r[0] * 1.05, r[2] + math.cos(a) * r[1] * 1.05, z); bn = bz(z)
        if k == 3: o = cc + V(math.sin(a) * .20, rng.uniform(-.25, .1), -math.cos(a) * .20); bn = 'tail0'
        if k == 4: t = rng.uniform(.1, .95); o = pt3(t, a + 3.14 if rng.random() < .5 else a); bn = 'head'
        l_ = rng.uniform(.12, .55); d = V(math.sin(a) * .06, -l_, rng.normal(0, .04)); cd = card(spline([o, o + d * .5 + V(math.sin(a) * .03, 0, 0), o + d], 5), np.tile(V(math.sin(a), .2, rng.normal(0, .4)), (5, 1)), .042, .014, int(rng.integers(0, 4))); cd.tint[:] = lin([0x3b4422, 0x211f14, 0x776a42][rng.integers(3)]) * rng.uniform(.6, 1.4); hp.append(cd.rigid(bn, bones))
    near_o = join(parts + gl + net); print('   raw', len(near_o.tri)); hair = join(hp); near = dict(outfit=join([decimate(join(parts), min(1, 46000 / sum(len(m.tri) for m in parts))), join(gl), decimate(join(net), .8)]), hair=hair); far = dict(outfit=join([decimate(join(parts), 9000 / sum(len(m.tri) for m in parts)), join(gl), join(net[::3])]), hair=decimate(join(hp[::2]), .6)); finish('widow', J, PAR, near, far, dict(kind='widow', height=2.45, jaw=[0, 2.1, 1.3]))

if __name__ == '__main__':
    for n in sys.argv[1:]: print(n, flush=True); globals()[n]()
