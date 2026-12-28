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
if __name__ == '__main__':
    for n in sys.argv[1:]: print(n, flush=True); globals()[n]()
