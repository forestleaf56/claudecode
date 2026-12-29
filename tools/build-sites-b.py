@piece()
def noticeboard(k, m):
    """The hunts board: bark slips on tarred boards under a small ribbed roof."""
    for x in (-1.2, 1.2): pole(k, [(x, -.5, 0), (x * 1.02, 1.4, .02), (x * .98, 2.5, 0)], .16, damp=dampy(.6, .4))
    for i in range(7 if k.d < 2 else 2): h = .2 if k.d < 2 else .75; k.board((-1.25, .85 + (i + .5) * h, .06), (1.25, .85 + (i + .5) * h, .06), V(0, 0, 1), h - .008, .04, 'tar', seg=1, rnd=R(0, .8))
    for sg in (-1, 1):
        for i in range(3 if k.d < 2 else 1): q = (i + .5) / 3 if k.d < 2 else .5; k.beam(smooth([(-1.55, 2.36 + q * .5, sg * .55 * (1 - q)), (0, 2.46 + q * .5, sg * .57 * (1 - q)), (1.55, 2.36 + q * .5, sg * .55 * (1 - q))], 5), nrm(V(0, .55, sg * .5)), .3 if k.d < 2 else .75, .035, 'tar', c=.008, rnd=R(.35, .84), damp=.2)
        k.beam(smooth([(-1.55, 2.3, sg * .56), (0, 2.42, sg * .6), (1.55, 2.3, sg * .56)], 5), UP, .06, .1, 'pale', c=.01)
    k.beam(smooth([(-1.8, 3.05, 0), (0, 2.92, 0), (1.8, 3.05, 0)], 9), UP, .12, .12, 'pale', c=.02)
    if k.d < 2:
        for i in range(17): x, y = R(-1.05, 1.05), R(1., 2.1); w, h = R(.09, .15), R(.13, .22); a = R(-.2, .2); u, v = V(np.cos(a), np.sin(a), 0), V(-np.sin(a), np.cos(a), 0); c = V(x, y, .092 + i * .0012); k.grid([[c - u * w - v * h + V(0, 0, R(0, .03)), c - u * w + v * h], [c + u * w - v * h + V(0, 0, R(0, .03)), c + u * w + v * h]], 'pale' if i % 3 else 'sail', flip=V(0, 0, 1), rnd=R(0, .29)); k.stone(c + v * h * .8 + V(0, 0, .012), (.03, .03, .02), 'iron' if i % 4 else 'bronze', n=2)
    H.tally(k, (-1.1, 2.33, .62), (1.1, 2.33, .62), V(0, 0, 1), 19, .07) if k.d == 0 else None

# ------------------------------------------------------------------ Warden masonry, shared by Tarnhold, Nether Sallow and the Windstair
def bellw(t):
    """Half-width of the bell outline at height fraction t (0 at the lip, 1 at the crown)."""
    return np.interp(t, [0, .06, .2, .45, .75, .9, 1], [1., .84, .68, .58, .5, .34, 0])
def slab(k, p, e, o, th, hh, mat, damp, rnd, both=True, c=.022):
    """One coursed stone: dressed face, arris and returns only. The hidden back is left out unless `both` sides can be seen."""
    p, e = np.asarray(p, float), np.asarray(e, float); T = nrm(e - p); L = float(np.linalg.norm(e - p)); m = (p + e) / 2; U = nrm(np.cross(o, T)); U = U if U[1] > 0 else -U; c = 0 if k.d else min(c, L * .3, hh * .3); off = R(0, 1, 2); tl = B.TILE[mat]
    P, N, UV, D, Q, F = [], [], [], [], [], []
    def quad(pts, n, g, oo):
        b = len(P) * 4; pts = np.array(pts); P.append(pts); N.append(np.repeat(nrm(n)[None], 4, 0)); x, y, z = (pts - m) @ T, (pts - m) @ U, (pts - m) @ oo; UV.append(np.stack([x + z * abs(n @ T), y + z * abs(n @ U)], 1) / tl + off); dm = damp(pts) if callable(damp) else np.full(4, damp); D.append(np.stack([np.ones(4), np.full(4, g), np.clip(dm, 0, 1), np.full(4, rnd)], 1)); Q.append(m + ((pts - m) @ T)[:, None] * T * .5 + ((pts - m) @ U)[:, None] * U * .5 + oo * th / 2); F.extend([(b, b + 1, b + 2), (b, b + 2, b + 3)])
    for sg in ((1, -1) if both else (1,)):
        oo = o * sg; S = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; ring = lambda q, z: [m + T * a * (L / 2 - q) + U * b_ * (hh / 2 - q) + oo * z for a, b_ in S]; A, B_, C_ = ring(c, th / 2), ring(0, th / 2 - c), ring(0, 0 if both else th / 2 - .17); quad(A, oo, .5, oo)
        for i, n in enumerate((-U, T, U, -T)):
            j = (i + 1) % 4
            if c: quad([A[i], A[j], B_[j], B_[i]], oo + n, .92, oo)
            if i and (k.d < 2 or both): quad([B_[i], B_[j], C_[j], C_[i]], n, .5, oo)
    k.add(mat, np.concatenate(P), np.concatenate(N), np.concatenate(UV), np.concatenate(D), F, np.concatenate(Q))
def archring(k, a, d, out, o, w, sill, hh, th, damp, top=None, step=.36, wide=.42, jag=0.):
    """Cut stones set round a bell-shaped opening."""
    q = np.array([(w / 2 * bellw(t), t * hh, 0.) for t in (0, .03, .08, .16, .28, .42, .56, .7, .81, .9, .96)] + [(0., hh, 0.)]); C = smooth(np.concatenate([[(q[0, 0], -.75 if sill < .5 else -.02, 0)], q]), 60, 2)[:, :2]; C = np.concatenate([C * [-1, 1], C[::-1][1:]]); L_c = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    n = max(7, int(L_c[-1] / (step if k.d == 0 else step * 1.9))) | 1; js = np.linspace(0, L_c[-1], n + 1); js[1:-1] += R(-.05, .05, n - 1)
    for i in range(n):
        g = np.linspace(js[i] + .004, js[i + 1] - .004, 4 if k.d == 0 else 2); c2 = np.stack([np.interp(g, L_c, C[:, 0]), np.interp(g, L_c, C[:, 1])], 1); T = np.stack([np.interp(g + .03, L_c, C[:, 0]) - np.interp(g - .03, L_c, C[:, 0]), np.interp(g + .03, L_c, C[:, 1]) - np.interp(g - .03, L_c, C[:, 1])], 1); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; Nn = np.stack([-T[:, 1], T[:, 0]], 1); wd = wide + R(-jag, jag) + (.06 if i % 2 else 0) + (.1 if i == n // 2 else 0)
        P3 = np.array([a + d * (o + x) + UP * (sill + y) for x, y in c2 + Nn * wd / 2]); up3 = np.array([d * nx + UP * ny for nx, ny in Nn])
        if top is None or P3[:, 1].max() < top(o) + 1.2: k.beam(P3, up3, th + (.14 if i % 2 else .1), wd, 'stone', c=.025, damp=damp, rnd=R(.35, 1))
def facet(dim, n=15, lo=.52, hi=.86):
    """Splits a boulder along flat planes, the way bedrock breaks."""
    N = nrm(R(-1, 1, (n, 3)) + 1e-6); D_ = R(lo, hi, n); half = np.asarray(dim, float) / 2
    def f(W):
        q = W / half
        for a, b in zip(N, D_): t = q @ a; q = q - np.maximum(t - b, 0)[..., None] * a
        return q * half + .012 * half.min() * fbm(q * 5, 3)[..., None]
    return f
def crag(k, c, dim, yaw=0, n=16, damp=.5, **o): k.stone(c, dim, 'lichen', yaw, n=n, k=5, rough=.12, oct=3, damp=damp, fn=facet(dim, **o))
def wall(k, a, b, h, th=.7, ops=(), top=None, damp=dampy(.75, .22), y0=-.5, mat='stone', course=None, both=True):
    """Coursed rubble wall between two ground points. ops: (centre, width, sill, height, bell-headed?). top(s) gives a broken upper edge."""
    a, b = V(*a), V(*b); d = nrm(b - a); L = float(np.linalg.norm(b - a)); out = V(-d[2], 0, d[0]) * 1.; y = y0; c = 0
    def hole(s, yc):
        for o, w, sill, hh, bh in ops:
            if sill < yc < sill + hh and abs(s - o) < (w / 2 * bellw((yc - sill) / hh) + .16 if bh else w / 2): return True
        return False
    while y < h:
        hh = (R(.2, .42) if course is None else course) if k.d == 0 else R(.3, .48) if k.d == 1 else .78; hh = min(hh, h - y + .02); yc = y + hh / 2; s = 0 if c % 2 else -.0
        first = True
        while s < L - .04:
            l = min((R(.32, .98) * (.55 if first and c % 2 else 1)) if k.d == 0 else R(.55, 1.2) if k.d == 1 else 1.7, L - s); l = L - s if L - s - l < .22 else l; first = False
            edge = top is not None and k.d < 2 and top(s + l / 2) - yc < hh * 1.6
            if edge and not hole(s + l / 2, yc) and yc < top(s + l / 2) + hh * .35:   # broken tops end in tumbled single stones
                x_ = s
                while x_ < s + l - .08: w_ = min(R(.3, .62), s + l - x_); z_ = R(.62, 1.12); k.stone(a + d * (x_ + w_ / 2) + out * R(-.09, .09) + UP * (y + hh * z_ / 2 - .03), (w_ * 1.06, hh * z_ + .05, th * R(.7, 1.02)), mat, float(np.arctan2(-d[2], d[0])) + R(-.16, .16), n=4 if k.d == 0 else 6, k=4.5, rough=.12, damp=float(np.mean(damp(np.array([[0, y, 0.]])))) if callable(damp) else damp, tilt=R(-.1, .1), rnd=R()); x_ += w_
            elif not hole(s + l / 2, yc) and (top is None or yc < top(s + l / 2)):
                jy = R(-.018, .018) if k.d < 2 else 0; q = R(-.055, .065) if k.d == 0 else R(-.03, .04) if k.d == 1 else 0; p = a + d * s + out * q; e = a + d * (s + l) + out * q; slab(k, p + UP * (y + hh / 2 + jy) - d * .006, e + UP * (y + hh / 2 + jy) + d * .006, out, th + R(-.05, .07), hh + .012, mat, damp, R(), both)
            s += l
        y += hh; c += 1
    for o, w, sill, hh, bh in ops if k.d < 2 else ():   # dressed surround
        if bh:   # one ring of cut stones that follows the bell curve from foot to foot, each joint shared with its neighbour
            archring(k, a, d, out, o, w, sill, hh, th, damp, top)
        else:
            for sg in (-1, 1): k.beam([a + d * (o + sg * (w / 2 + .1)) + UP * sill, a + d * (o + sg * (w / 2 + .1)) + UP * (sill + hh)], out, .26, th + .16, 'stone', c=.03, damp=damp, rnd=R(.5, 1))
            k.beam([a + d * (o - w / 2 - .35) + UP * (sill + hh + .17), a + d * (o + w / 2 + .35) + UP * (sill + hh + .17)], UP, th + .2, .34, 'stone', c=.04, damp=damp, rnd=.8)
def broken(L, lo, hi, sd, holes=()):
    def f(s):
        v = lo + (hi - lo) * float(np.clip(.5 + 1.1 * fbm(V(s * .33 + sd, sd * 3.1, 0.), 3), 0, 1))
        for c, w, dp in holes: v -= dp * np.exp(-((s - c) / w) ** 2)
        return v
    return f
def clinker(k, b, stand=None, fresh=.3, rows=13):
    """Roof laid like an upturned hull: lapped strakes along the ridge, clenched to the ribs."""
    rows = {0: rows, 1: rows, 2: 4}[k.d]; L2 = b.L / 2
    for sg in (1, -1):
        for i in range(rows):
            t = (i + .5) / rows; seg = np.r_[-L2, np.sort(R(-L2 * .6, L2 * .6, 2 if k.d < 2 else 0)), L2]; pairs = list(zip(seg[:-1], seg[1:]))
            if stand is not None:   # in a ruin a strake survives only where two standing ribs still carry it
                pairs = [(a[0] - R(.05, .5), c[0] + R(.05, .5)) for a, c in zip(stand[:-1], stand[1:]) if min(a[1 + (sg < 0)], c[1 + (sg < 0)]) > t + .06 and c[0] - a[0] < 3.6 and R() < .85 - t * .7]
            for x0, x1 in pairs:
                sl = R(-.035, .035) if k.d < 2 else 0; worn_ = R() < .16 and k.d < 2 and stand is None
                xs = np.linspace(x0 + .02, x1 - .02, max(2, int((x1 - x0) / .9)) if k.d == 0 else 3); 
                z, y = b.prof(xs, np.full(len(xs), t), .05); z2, y2 = b.prof(xs, np.full(len(xs), t), .6); up = nrm(np.stack([xs * 0, y2 - y, (z2 - z)], 1) + np.stack([xs * 0, xs * 0 + .18, xs * 0 - .0], 1)) * V(1, 1, sg); g = (b.H - b.E + b.hw) * 1.02 / rows
                rn = R(.93, 1) if R() < fresh * .4 else R(0, .84); k.beam(np.stack([xs, y + (xs - xs[0]) / max(.1, xs[-1] - xs[0]) * sl, z * sg], 1), up, g * R(1.14, 1.36) if k.d < 2 else g * 1.28, .05, 'tar', c=.01, damp=.35, rnd=rn)
                if worn_ and x1 - x0 > 1.4: a0 = R(x0 + .1, x1 - 1.2); a1 = a0 + R(.7, 1.1); zz, yy = b.prof(np.array([a0, a1]), np.array([t, t]), .1); u2 = up[0]; k.beam(np.stack([np.array([a0, a1]), yy + .01, zz * sg], 1), np.stack([u2, u2]), g * R(1.5, 1.9), .045, 'tar', c=.01, damp=.2, rnd=R(.93, 1))   # mended later, in paler wood
    if stand is None:
        for sg in (1, -1): X, T = np.meshgrid(np.linspace(-L2, L2, 5), np.linspace(0, 1, 9), indexing='ij'); z, y = b.prof(X, T, -.06); k.grid(np.stack([X, y, z * sg], -1), 'dark', flip=V(0, -.5, -sg))
def holdribs(k, b, xs, stone=True, ruin=0):
    up_ = [[x, 1., 1.] for x in xs]
    if ruin:   # one stream for the breaks, so every LOD loses the same ribs
        g = np.random.default_rng(int(b.L * 100 + b.hw * 7)); up_ = [[x] + [1. if g.random() > ruin else float(g.uniform(.12, .6)) for _ in (0, 1)] for x in xs]
    for i, x in enumerate(xs):
        for sg in (1, -1):
            cutt = .3 + .7 * up_[i][1 if sg > 0 else 2] if up_[i][1 if sg > 0 else 2] < 1 else 1.
            t = np.linspace(.0, 1, 12); z, y = b.prof(np.full(12, x), t, .2); w = float(b.w(x)); P = [V(x, -.4, w + .95), V(x, 1.2, w + .62), V(x, b.F + b.E * .75, w + .32)] + [V(x + .08 * sg, yy, zz) for yy, zz in zip(y, z)] + [V(x + .08 * sg, y[-1] + .12, z[-1] - .12)]; P = smooth(P, {0: 24, 1: 11, 2: 7}[k.d]) * V(1, 1, sg)
            m = max(3, int(len(P) * cutt)); P = P[:m]; s = np.linspace(0, cutt, m); wd = np.interp(s, [0, .3, .85, 1], [.34, .26, .18, .16]); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), V(1, 0, 0))) * sg, wd * .85, wd * 1.1, 'pale', c=.035, damp=.35, rnd=R(.2, .7))
            if k.d < 2: k.stone((x, .1, sg * (w + .85)), (.8, 1.1, .9), 'stone', R(-.1, .1), n=5, k=5, damp=.6)
    return up_
def hold(k, m, L, hw, E, H, front=(), back=(), left=(), right=(), ruin=0., rib=2.8, sd=1., chim=None, low=(1.2, 4.), roof=True, F=.35):
    b = Hbody(L, hw + .55, F=F, E=E, H=H, sag=.35 if not ruin else .8, bow=0, rib=rib, prow=.5); w = L / 2 - .5; top = (lambda l, q: broken(l, low[0], low[1], sd + q)) if ruin else (lambda l, q: None); dm = dampy(.7, .16)
    # ops are given as (centre from the left seen from outside, width, sill, height, bell-headed)
    wall(k, (-w, 0, hw), (w, 0, hw), F + E, .7, front, top(2 * w, 0), dm, both=bool(ruin)); wall(k, (w, 0, -hw), (-w, 0, -hw), F + E, .7, back, top(2 * w, 3), dm, both=bool(ruin))
    gt = lambda q: (lambda s: min(b.ytop(w, s - hw - .35, -.3), 99 if not ruin else broken(2 * hw, low[0], low[1] + 2, sd + q)(s))); wall(k, (w, 0, hw + .35), (w, 0, -hw - .35), H + F, .7, right, gt(5), dm, both=bool(ruin)); wall(k, (-w, 0, -hw - .35), (-w, 0, hw + .35), H + F, .7, left, gt(8), dm, both=bool(ruin))
    for sx in (-1, 1):   # corner stones, long and short by turns
        for sz in (-1, 1):
            y = -.4; c = 0
            while y < (F + E if not ruin else low[0] + .5) - .1 and k.d < 2: h_ = R(.26, .4); l1, l2 = (.95, .55) if c % 2 else (.55, .95); k.stone((sx * (w + .02 - l1 / 2 + .36), y + h_ / 2, sz * (hw + .02 - l2 / 2 + .36)), (l1, h_ + .02, l2), 'stone', R(-.02, .02), n=3, k=9, rough=.045, damp=float(np.clip(.7 - y * .16, 0, 1))); y += h_; c += 1
    n = max(2, round((L - 1) / rib) + 1); xs = np.linspace(-w, w, n);
    up_ = holdribs(k, b, xs, ruin=ruin * .75)
    if roof: clinker(k, b, up_ if ruin else None)
    if not ruin:
        ex = L / 2 + .35; x = np.linspace(-ex, ex, 17 if k.d == 0 else 7); y = b.F + b.H + b.sag * (np.minimum(1, (2 * np.clip(x, -L / 2, L / 2) / L) ** 2) - .35) + .12 + np.clip(np.abs(x) - L / 2 + .4, 0, 9) ** 1.6 * .05; k.beam(np.stack([x, y, x * 0], 1), UP, .3, .28, 'pale', c=.05, damp=.2); [HS.bellframe(k, e * (L / 2 - .1), float(y[0 if e < 0 else -1]) + .1, 0, 1.1) for e in (-1, 1)]
    k.grid([[(-w, F * .5, -hw), (-w, F * .5, hw)], [(w, F * .5, -hw), (w, F * .5, hw)]], 'soil' if ruin else 'tar', flip=UP, rnd=.6, damp=.5)
    if not ruin:   # keep daylight out of empty rooms
        for z in (-hw + .45, hw - .45): k.grid([[(-w, 0, z), (-w, F + E, z)], [(w, 0, z), (w, F + E, z)]], 'dark', flip=V(0, 0, np.sign(z)))
        for x in (-w + .45, w - .45): k.grid([[(x, 0, -hw), (x, F + E + 1.5, -hw)], [(x, 0, hw), (x, F + E + 1.5, hw)]], 'dark', flip=V(np.sign(x), 0, 0))
    for ops, o, base in ((front, V(0, 0, 1), lambda c: V(-w + c, 0, hw)), (back, V(0, 0, -1), lambda c: V(w - c, 0, -hw)), (right, V(1, 0, 0), lambda c: V(w, 0, hw + .35 - c)), (left, V(-1, 0, 0), lambda c: V(-w, 0, -hw - .35 + c))):
        for c, wd, sill, hh, bh in ops:
            p = base(c) + UP * sill; ang = float(np.arctan2(o[0], o[2]))
            if ruin or wd > 2.: continue
            k.push(tr(*(p - o * .12), ang))
            if hh > 1.8:
                k.push(tr(0, 0, .1)); H_door(k, m); k.pop(); m['doors'].append([*map(float, p + o * .1), ang])
            else:
                k.grid([[(-wd * .5, 0, 0), (-wd * .5, hh, 0)], [(wd * .5, 0, 0), (wd * .5, hh, 0)]], 'glass', uv=[[(0, 0), (0, 1)], [(1, 0), (1, 1)]], flip=V(0, 0, 1)); k.beam([(0, 0, .05), (0, hh * .95, .05)], V(0, 0, 1), .05, .05, 'iron', c=.005); [k.beam([(-wd * .48, y, .05), (wd * .48, y, .05)], V(0, 0, 1), .035, .035, 'iron', c=.004) for y in np.arange(.35, hh * .8, .38)]; m['wins'].append([*map(float, p), ang])
            k.pop()
    if chim: HS.chimney(k, chim[0], chim[1], F + E * .6, F + H + 1.1, m, 1.) if not ruin else HS.chimney(k, chim[0], chim[1], 0, F + H * .55, dict(smoke=[]), 1.)
    if ruin and k.d < 2:
        for i in range(34 if k.d == 0 else 12): s = R(.3, .8); k.stone((R(-w - 1.2, w + 1.2), s * .2, R(-hw - 1.6, hw + 1.6)), (s, s * .6, s * .8), 'stone', R(0, 3), n=5, k=6, damp=.7, tilt=R(-.4, .4))
        for i in range(5): x = R(-w + 1, w - 1); k.beam([(x, .15, R(-hw, 0)), (x + R(-1, 1), R(.3, 1.4), R(0, hw))], UP, .2, .22, 'pale', c=.03, damp=.6)
    m['box'] = [[0, hw, w, .45], [0, -hw, w, .45], [w, 0, .45, hw], [-w, 0, .45, hw]] if ruin else [[0, 0, w + .4, hw + .4]]
Hbody = H.Body; HS = H
def H_door(k, m):
    k.push(tr(0, 0, 0)); H.door(k, m); k.pop()
D = lambda c: (c, 1.5, .3, 2.5, True); W = lambda c, s=1.35, h=1.5: (c, .8, s, h, True)
HALL = dict(L=16, hw=4., E=3.3, H=8., front=(D(7.5), W(3.), W(11.8)), back=(W(3.), W(7.5), W(12.)), left=(W(3., 1.5, 2.2), W(5.7, 1.5, 2.2)), right=(W(4.35, 1.5, 3.),))
FORGE = dict(L=8.5, hw=2.6, E=2.5, H=5.4, front=((3.75, 3.6, -.2, 2.6, False),), back=(W(3.7),), chim=(2.6, -1.4), rib=2.5)
MAPS = dict(L=8.5, hw=2.6, E=2.9, H=6.2, front=(D(2.4), W(5.6)), back=(W(2.5), W(5.)), right=(W(2.95, 1.5, 2.2),), rib=2.5)
BEDS = dict(L=11, hw=2.8, E=2.5, H=5.6, front=(D(5.), W(2.3), W(7.9)), back=(W(2.5), W(5), W(7.5)), chim=(-2.8, -.7), rib=2.5)
for nm, spec, sd in (('hall', HALL, 1.3), ('forge', FORGE, 4.1), ('maproom', MAPS, 7.7), ('beds', BEDS, 11.2)):
    def mk(spec, sd, ruin):
        def f(k, m): hold(k, m, **spec, sd=sd, ruin=.62 if ruin else 0., low=(1., spec['E'] + 1.4)); m['out'] = 2.2
        return f
    PIECES['hold_' + nm] = (mk(spec, sd, 0), dict(dist=1.8)); PIECES['hold_' + nm + '_r'] = (mk(spec, sd, 1), dict(dist=1.8))
def loft(k, m, ruin):
    s = 2.6; HT = 10.5; tp = broken(2 * s, 4.6, 8.5, 2.2) if ruin else None; tw = lambda i: ((lambda q: broken(2 * s, [6., 3., 4.5, 7.][i], [9., 5.5, 7., 10.2][i], i * 3.3)(q)) if ruin else None)
    for i in range(4):
        k.push(tr(yaw=i * pi / 2)); ops = [(s, 2.8, 7.25, 3., True)] + ([(s, 1.3, 0., 2.3, True)] if i == 0 else [(s, .5, 3.6, 1.3, True)]); wall(k, (-s, 0, s), (s, 0, s), HT, .8, ops, tw(i), dampy(.75, .1))
        if not ruin or i in (0, 3): P = smooth([(s + .75, -.4, s + .75), (s + .35, 3, s + .35), (s + .2, HT, s + .2)] + ([(s * .72, HT + 2.6, s * .72), (0.1, HT + 4.35, .1)] if not ruin else [(s + .15, HT + .6, s + .15)]), 18 if k.d == 0 else 8); k.beam(P, V(1, 0, -1), np.linspace(.42, .1 if not ruin else .3, len(P)), np.linspace(.42, .1 if not ruin else .3, len(P)), 'pale', c=.04, damp=dampy(.6, .06))
        if not ruin and k.d < 2 and i == 0: k.push(tr(0, .1, s - .1)); H_door(k, m); k.pop()
        k.pop()
    k.grid([[(-s, 7.1, -s), (-s, 7.1, s)], [(s, 7.1, -s), (s, 7.1, s)]], 'tar' if not ruin else 'dark', flip=UP) if not ruin else None
    if not ruin:
        n = {0: 11, 1: 7, 2: 4}[k.d]   # bell-curved cap of lapped shingles
        for j in range(9 if k.d < 2 else 3):
            t = j / (9 if k.d < 2 else 3); t1 = (j + 1.25) / (9 if k.d < 2 else 3); r0, r1 = (s + .55) * bellw(t * .97), (s + .55) * bellw(min(1, t1) * .97); y0, y1 = HT + 4.3 * t, HT + 4.3 * min(1, t1)
            for i in range(4): k.push(tr(yaw=i * pi / 2)); k.grid([[(-r0, y0 - .05, r0 + .08), (-r1, y1, r1)], [(0, y0 - .02, r0 + .1), (0, y1, r1)], [(r0, y0 - .05, r0 + .08), (r1, y1, r1)]], 'tar', flip=V(0, .5, 1), rnd=R(0, .84), damp=.3); k.pop()
        k.beam([(-s, 10., 0), (s, 10., 0)], UP, .3, .34, 'pale', c=.04); m['bell'] = [0, 9.75, 0]; k.push(tr(0, HT + 4.4, 0)); L_.bell(k, .001, 6, 0, False) if False else HS.bellframe(k, 0, .25, 0, 1.25, 0); k.pop(); m['doors'] = [[0, .1, s + .2, 0]]
    else: [k.stone((R(-4, 4), .15, R(-4, 4)), (R(.4, .9), .4, .6), 'stone', R(0, 3), n=5, damp=.7, tilt=R(-.4, .4)) for _ in range(26 if k.d < 2 else 6)]
    k.grid([[(-s + .5, .0, s - .5), (-s + .5, 7, s - .5)], [(s - .5, .0, s - .5), (s - .5, 7, s - .5)]], 'dark', flip=V(0, 0, 1)) if not ruin else None
    m.update(box=[[0, 0, s + .4, s + .4]], out=2.)
PIECES['hold_loft'] = (lambda k, m: loft(k, m, 0), dict(dist=2.)); PIECES['hold_loft_r'] = (lambda k, m: loft(k, m, 1), dict(dist=2.))
def garden(k, m, ruin):
    for a, b, l in (((-5, 0, 3.6), (-1.1, 0, 3.6), 3.9), ((1.1, 0, 3.6), (5, 0, 3.6), 3.9), ((5, 0, 3.6), (5, 0, -3.6), 7.2), ((5, 0, -3.6), (-5, 0, -3.6), 10), ((-5, 0, -3.6), (-5, 0, 3.6), 7.2)): wall(k, a, b, 1.15, .5, (), broken(l, .3, 1.5, l + a[0]) if ruin else None, dampy(.8, .3), -.3)
    for i, x in enumerate((-3.4, -1.2, 1.2, 3.4)):
        for z in (-1.7, 1.5):
            if ruin and R() < .4: continue
            k.stone((x, .1, z), (1.5, .42 if not ruin else .22, 2.5), 'soil', n=8, k=6, rough=.06 if not ruin else .2, damp=.4)
            if not ruin:
                for sg in (-1, 1): k.beam([(x + sg * .8, .16, z - 1.35), (x + sg * .8, .16, z + 1.35)], UP, .06, .36, 'tar', c=.01, rnd=R()); k.beam([(x - .8, .16, z + sg * 1.35), (x + .8, .16, z + sg * 1.35)], UP, .06, .36, 'tar', c=.01, rnd=R())
                if k.d < 2:
                    for u in np.arange(-1.1, 1.15, .32):
                        for v in (-.45, 0, .45):
                            for q in range(5 if k.d == 0 else 2): a = R(0, 6.28); h = [.5, .28, .34, .62][i] * R(.7, 1.2); o = V(np.cos(a), 0, np.sin(a)); b_ = V(x + v, .28, z + u); k.grid([[b_ - V(o[2], 0, -o[0]) * .03, b_ + o * h * .3 + UP * h * .7 - V(o[2], 0, -o[0]) * .06, b_ + o * h * .7 + UP * h * .75], [b_ + V(o[2], 0, -o[0]) * .03, b_ + o * h * .3 + UP * h * .7 + V(o[2], 0, -o[0]) * .06, b_ + o * h * .7 + UP * h * .75]], 'turf', flip=UP, rnd=R())
    if not ruin:
        for x in (-4.2, -3.2): k.lathe([(0, 1.05), (.12, 1.02), (.3, .8), (.38, .5), (.4, .35), (0, .35)], 'rope', 18, (x, .15, -2.9), damp=.2); k.beam([(x - .4, .42, -2.9), (x + .4, .42, -2.9)], UP, .8, .07, 'wood')
        for sg in (-1, 1): k.beam(smooth([(sg * 1.1, -.2, 3.6), (sg * 1.15, 1.5, 3.6), (sg * .7, 2.5, 3.6), (-sg * .3, 2.95, 3.6)], 10), V(0, 0, 1), .14, .14, 'pale', c=.02)
    m['box'] = [[-3, 3.6, 2, .3], [3, 3.6, 2, .3], [0, -3.6, 5, .3], [5, 0, .3, 3.6], [-5, 0, .3, 3.6]]
PIECES['hold_garden'] = (lambda k, m: garden(k, m, 0), {}); PIECES['hold_garden_r'] = (lambda k, m: garden(k, m, 1), {})
@piece()
def holdwall(k, m): wall(k, (-2.5, 0, 0), (2.5, 0, 0), 2.7, .85, (), None, dampy(.8, .2)); k.beam([(-2.55, 2.8, 0), (0, 2.82, 0), (2.55, 2.8, 0)], UP, 1.05, .24, 'stone', c=.05, damp=.7); m['box'] = [[0, 0, 2.5, .5]]
@piece()
def holdwall_r(k, m): wall(k, (-2.5, 0, 0), (2.5, 0, 0), 2.9, .85, (), broken(5, .5, 3.4, 5.1), dampy(.85, .2)); [k.stone((R(-2.4, 2.4), .12, R(.5, 1.7) * (1 if R() > .5 else -1)), (R(.35, .8), .4, .5), 'stone', R(0, 3), n=5, damp=.7, tilt=R(-.4, .4)) for _ in range(12 if k.d < 2 else 3)]; m['box'] = [[0, 0, 2.5, .5]]
@piece()
def holdwall_s(k, m): wall(k, (-2.5, 0, 0), (2.5, 0, 0), 2.9, .85, (), broken(5, .1, 1.7, 9.4), dampy(.85, .2)); [k.stone((R(-2.4, 2.4), .12, R(-1.8, 1.8)), (R(.35, .9), .45, .6), 'stone', R(0, 3), n=5, damp=.75, tilt=R(-.4, .4)) for _ in range(18 if k.d < 2 else 4)]; m['box'] = [[0, 0, 2.5, .5]]
def archway(k, w, h, d, n=9):
    """Free-standing gate whose opening is a bell outline."""
    W_ = w / 2 + 1.35; Ht = h + .5; top = lambda s: Ht + .75 * (1 - ((s - W_) / W_) ** 2); wall(k, (-W_, 0, 0), (W_, 0, 0), Ht + .8, d, ((W_, w, 0, h, True),), top, dampy(.75, .12), -.5)
    x = np.linspace(-W_ - .35, W_ + .35, 13 if k.d == 0 else 7); k.beam(np.stack([x, [top(np.clip(q + W_, 0, 2 * W_)) + .1 for q in x], x * 0], 1), UP, d + .34, .34, 'stone', c=.06, damp=.65, rnd=.7)
    for sg in (-1, 1): k.beam([(sg * (W_ + .1), -.4, 0), (sg * (W_ + .02), Ht * .5, 0), (sg * (W_ - .1), Ht + .1, 0)], V(0, 0, 1), .5, d + .3, 'stone', c=.07, damp=dampy(.75, .1), rnd=.6)
@piece(dist=1.8)
def holdgate(k, m):
    archway(k, 3.4, 4.2, 1.2); k.push(tr(0, 4.72, .66)); H.rings(k, .3); k.pop(); m['box'] = [[-2.3, 0, .8, .6], [2.3, 0, .8, .6]]

# ------------------------------------------------------------------ Nether Sallow
@piece(dist=1.8, ground=None)
def sallow_a(k, m): hold(k, m, 10, 3., 4.6, 7.8, front=(D(4.5), W(1.8), W(7.2), W(2., 3.6, 1.2), W(4.5, 3.6, 1.2), W(7., 3.6, 1.2)), back=(W(2.2), W(6.5), W(4.4, 3.6, 1.2)), left=(W(3.3, 3.8, 1.7),), right=(W(3.3, 1.4, 1.6),), ruin=.3, low=(3.4, 7.), sd=2.7, chim=(3.6, 0), F=.3)
@piece(dist=1.8, ground=None)
def sallow_b(k, m): hold(k, m, 7.5, 2.6, 3., 5.8, front=(D(3.2), W(5.5)), back=(W(3.),), left=(W(2.9, 1.5, 1.8),), ruin=.75, low=(1.4, 5.), sd=6.4, chim=(-2.4, .6), F=.3)
@piece(dist=1.8, ground=None)
def sallow_c(k, m): hold(k, m, 9, 2.7, 3.2, 6.4, front=(D(2.6), W(5.6)), back=(W(2.4), W(5.6)), right=(W(3.05, 1.5, 2.),), ruin=.12, low=(3.2, 7.), sd=8.8, chim=(-3., .5), F=.3)
@piece(dist=2., ground=None)
def nave(k, m):
    """Moot-house of the drowned parish: a gable pierced by one bell-shaped light, its ribs still standing over the water."""
    hold(k, m, 18, 4.6, 5., 11.5, front=(W(2.6, 1.6, 3.), W(6, 1.6, 3.), W(11, 1.6, 3.), W(14.4, 1.6, 3.)), back=(W(2.6, 1.6, 3.), W(6, 1.6, 3.), W(11, 1.6, 3.)), right=((4.95, 2., .1, 3.2, True), (4.95, 2.6, 4.6, 3.8, True)), left=((4.95, 2.4, 3., 4.4, True),), ruin=.55, low=(3.6, 12.), sd=3.9, rib=2.9, F=.3); m['box'] = [[0, 4.6, 8.5, .45], [0, -4.6, 8.5, .45], [-8.5, 0, .45, 4.6], [8.5, 3., .45, 1.7], [8.5, -3., .45, 1.7]]
@piece(dist=1.6)
def undercroft(k, m):
    """Way down under the parish: the great bell that was too heavy to raise lies half buried, and its mouth is the door."""
    s = 2.75; pr = smooth(np.c_[L_.BELL, L_.BELL[:, 0] * 0], 40 if k.d == 0 else 14 if k.d == 1 else 8, 0)[:, :2] * s; inn = L_.INN * s
    if k.d == 0:
        for y, a in ((-.4, .03), (-.48, .02), (-.98, .015), (-1.12, .035), (-1.2, .025), (-1.3, .015)): pr[:, 0] += a * s * np.exp(-((pr[:, 1] / s - y) / .02) ** 2)
    k.push(tr(0, 1.55, -4.1, .03, tilt=-pi / 2 + .07)); k.lathe(pr, 'bronze', 48, damp=.45, edge=np.interp(pr[:, 1] / s, [-1.6, -1.45, -1.2, -.1, 0], [1, .5, .62, .5, .7]))
    cut = -4.1 + 1.25; iy = np.append(np.sort(inn[:, 1][inn[:, 1] < cut]), cut); io = np.argsort(inn[:, 1]); inn = np.stack([np.interp(iy, inn[io, 1], inn[io, 0]), iy], 1)   # the lining stops at the masonry
    k.lathe(inn, 'bronze', 48, inner=True, damp=.4); k.pop()
    # the way in: a masoned wall fills the throat of the bell, and ribbed arches step down behind it into the dark
    y = -.1; hw = lambda y_: 1.05 * float(bellw(np.clip((y_ - .1) / 2.45, 0, 1))) if y_ < 2.55 else 0.
    while y < (3.05 if k.d == 0 else 3.3):
        h = R(.17, .3) if k.d == 0 else .32 if k.d == 1 else .8; q = (1.68 if k.d == 0 else 1.85) ** 2 - (y + h / 2 - 1.55) ** 2; x1 = np.sqrt(q) if q > 0 else 0; x0 = hw(y + h / 2) + .12
        for sg in (-1, 1):
            x = x0
            while x < x1 - .04: l = min(R(.3, .6) if k.d < 2 else 2, x1 - x); slab(k, V(sg * x, y + h / 2, -1.22), V(sg * (x + l), y + h / 2, -1.22), V(0, 0, 1.), .4 + R(-.05, .05), h, 'stone', .75, R(), True, .015); x += l
        y += h
    for i in range(4 if k.d < 2 else 1): archring(k, V(0, 0, -1.2 - i * .58), V(1, 0, 0), V(0, 0, 1), 0, 2.1, .1 - i * .13, 2.45, .5, .85, None, .3, .3, .03)
    k.grid([[(-1.6, -1., -3.3), (-1.6, 3.2, -3.3)], [(1.6, -1., -3.3), (1.6, 3.2, -3.3)]], 'dark', flip=V(0, 0, 1))
    for i, (y, z, w) in enumerate(((.02, 1.75, 1.75), (.27, 1.3, 1.6), (.52, .85, 1.5), (.62, .4, 1.7), (.54, -.05, 1.6), (.45, -.5, 1.5), (.36, -.95, 1.2), (.25, -1.4, 1.1), (.12, -1.85, 1.1), (-.02, -2.3, 1.1), (-.17, -2.75, 1.1))): k.beam([(-w + R(-.05, .05), y - .1, z), (0, y - .115 - .02 * (i in (1, 2, 5)), z + R(-.02, .02)), (w + R(-.05, .05), y - .1, z)], UP, .56, .34, 'stone', c=.045, damp=.8, rnd=R())
    prz = -4.1 - pr[:, 1]; o_ = np.argsort(prz); rb = lambda z: np.interp(z, prz[o_], pr[o_, 0]); nz, na = {0: (30, 56), 1: (12, 24), 2: (7, 12)}[k.d]
    Z = np.interp(np.linspace(0, 1, nz), [0, .1, .25, .5, .75, .92, 1], [-.35, -.6, -1.3, -3., -5., -6.6, -7.]); O = np.interp(np.linspace(0, 1, nz), [0, .1, .25, .5, .75, .92, 1], [.01, .4, 1., 1.75, 2.5, 1.5, .05])   # an earth bank wrapped round the outside of the bell only
    A = np.linspace(0, 2 * pi, na + 1)[:-1]; A = np.r_[A, A[0]]; r_ = np.where(Z > -4.1, rb(Z), np.interp(Z, [-7, -4.1], [0., rb(-4.1)]))[:, None] + O[:, None]; r_ = r_ * (1 + .12 * np.abs(np.cos(A))[None]); W_ = np.stack([r_ * np.cos(A), 1.55 + r_ * np.sin(A) * .96, np.repeat(Z[:, None], na + 1, 1)], -1); W_ = W_ + (fbm(W_ * .8, 4) * .5 * np.minimum(1, O[:, None] * 1.2))[..., None] * nrm(W_ * V(1, 1, 0) - V(0, 1.55, 0) + 1e-6)
    k.grid(W_, 'turf', damp=.7, flip=W_ - V(0, 1.55, -3.8), closed=False)
    for sg in (-1, 1):
        for _ in range(12 if k.d == 0 else 5): q = R(0, 1); k.stone((sg * (2.45 + q * 1.1 + R(-.2, .3)), .15 + (1 - q) * R(0, .9), .1 - q * 1.6 - R(0, 1.4)), (R(.5, 1.1), R(.35, .7), R(.5, .9)), 'stone', R(0, 3), n=6, damp=.85, rough=.13)
        P = smooth([(sg * 2.75, -.6, .5), (sg * 2.95, 1.4, .35), (sg * 2.75, 3.4, .1), (sg * 1.7, 4.9, -.1), (0, 5.35, -.2)], 18 if k.d == 0 else 8); k.beam(P, V(0, 0, 1), np.linspace(.34, .2, len(P)), np.linspace(.36, .22, len(P)), 'pale', c=.035, damp=dampy(.9, .2))
    HS.bellframe(k, 0, 5.55, -.2, 1.1, 0)
    m.update(doors=[[0, 0, .9, 0]], out=2., box=[[-2.5, -1.8, .9, 2.4], [2.5, -1.8, .9, 2.4], [0, -3.2, 1.8, .9]])
@piece(ground=None)
def streetlamp(k, m):
    P = smooth([(0, -.8, 0), (.03, 1.5, 0), (0, 3., .05), (0, 3.7, .35), (0, 3.75, .8)], 16 if k.d == 0 else 7); k.beam(P, nrm(np.cross(np.gradient(P, axis=0), V(1, 0, 0))), np.linspace(.2, .07, len(P)), np.linspace(.2, .07, len(P)), 'pale', c=.025, damp=dampy(.8, .15)); m['hook'] = [0, 3.3, .8]; k.tube([(0, 3.75, .8), (0, 3.55, .8)], .012, 'iron', 5); H.tally(k, (0, .9, .11), (0, 1.9, .1), V(0, 0, 1), 13, .08) if k.d == 0 else None

# ------------------------------------------------------------------ Lowreach
@piece(dist=1.8)
def lamphouse(k, m):
    """The keeper's light: a bell of glass and ribs carried on splayed legs above the reeds."""
    for i in range(8):
        a = i * pi / 4 + pi / 8; o = V(np.cos(a), 0, np.sin(a)); P = smooth([o * 4.1 - UP * 2.4, o * 3.2 + UP * 1.5, o * 2.5 + UP * 5., o * 2.35 + UP * 8.2], 12 if k.d == 0 else 6); k.beam(P, V(-o[2], 0, o[0]), .3, .3, 'pale', c=.04, damp=dampy(.7, .15)); o2 = V(np.cos(a + pi / 4), 0, np.sin(a + pi / 4))
        for y, r in ((1.3, 3.22), (4.4, 2.6)): k.beam([o * r + UP * y, o2 * r + UP * y], UP, .15, .18, 'wood', c=.02, damp=.4)
        if k.d < 2: k.beam([o * 3.2 + UP * 1.4, o2 * 2.6 + UP * 4.3], UP, .1, .1, 'wood', damp=.4)
    C = 2 * pi * 2.45; Hn = 24 if k.d < 2 else 8
    for i in range(Hn):   # keeper's room
        a = i / Hn * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); w = C / Hn
        if abs((a - pi / 2)) < .24 and k.d < 2: continue
        k.board(o * 2.45 + UP * 4.9, o * 2.35 + UP * 7.6, o, w + .03, .04, 'tar', seg=1, damp=.25, rnd=R())
    k.push(tr(0, 5., 2.42)); H.door(k, m); k.pop()
    for a in (.0, pi, -pi / 2): k.push(tr(np.cos(a) * 2.46, 5.95, np.sin(a) * 2.46, pi / 2 - a)); H.window(k); k.pop(); m['wins'].append([float(np.cos(a) * 2.46), 5.95, float(np.sin(a) * 2.46), float(pi / 2 - a)])
    for y, r0, r1 in ((4.85, 0, 3.9), (7.75, 0, 3.4)):
        n = 30 if k.d < 2 else 8
        for i in range(n): a = (i + .5) / n * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.board(o * .3 + UP * y, o * (r1 + R(-.05, .08)) + UP * y, UP, 2 * pi * r1 / n * .96, .06, 'wood', seg=1, damp=.4, rnd=R())
        for i in range(12):
            a = (i + .5) / 12 * 2 * pi; o = V(np.cos(a), 0, np.sin(a)) * (r1 - .1); 
            if y < 6 and abs(a - pi / 2) < .3: continue
            k.beam([o + UP * (y - .2), o + UP * (y + 1.)], V(-o[2], 0, o[0]), .1, .1, 'pale', c=.015); a2 = (i + 1.5) / 12 * 2 * pi; q = V(np.cos(a2), 0, np.sin(a2)) * (r1 - .1); k.rope(o + UP * (y + .92), q + UP * (y + .92), .08, .018, 6)
    for i in range(10):   # lantern: glass bell between pale ribs
        a = i / 10 * 2 * pi; ts = np.linspace(0, 1, 14 if k.d == 0 else 6); r = .25 + 1.75 * bellw(ts * .97); y = 7.9 + ts * 3.2; P = np.stack([np.cos(a) * r, y, np.sin(a) * r], 1); k.beam(P, V(-np.sin(a), 0, np.cos(a)), .1, .12, 'pale', c=.015, damp=.2)
    ts = np.linspace(0, 1, 14); k.lathe(np.c_[.2 + 1.72 * bellw(ts * .97), 7.9 + ts * 3.2], 'glass', 30); k.lathe([(0, 11.7), (.12, 11.6), (.3, 11.3), (.42, 11.1), (.36, 11.)], 'bronze', 16); [k.lathe([(r, y), (r + .06, y + .05), (r, y + .1)], 'bronze', 28) for r, y in ((1.98, 7.92), (1.25, 9.2), (1.08, 10.3))]
    for sx in (-.4, .4): k.beam([(sx, 4.8, 3.9), (sx, -.4, 6.2)], V(1, 0, 0), .1, .12, 'pale', damp=.4)
    for i in range(15): q = (i + .5) / 15; k.beam([(-.45, 4.8 - 5.2 * q, 3.9 + 2.3 * q), (.45, 4.8 - 5.2 * q, 3.9 + 2.3 * q)], UP, .07, .06, 'wood', c=.01)
    m.update(lamp=[0, 9.4, 0], doors=[[0, 0, 5.6, 0]], out=1.5, box=[[0, 0, 2.6, 2.6]], ribs=[])
@piece(dist=1.6)
def perch(k, m):
    b = Hbody(6.4, 2.5, F=2.6, E=1.95, H=4.4, sag=.4, lop=.2, rib=2., base='stilt', op=dict(front=[('door', 1.7), ('win', 4., .85)], back=[('win', 2.8, .85)], right=[('win', 1.9, .85)]), patch=((1.2, .2, 1.2, 1.),)); b.deck = 1.4; H.body(k, b, m); H.chimney(k, -1.7, -.6, 5.4, 7.3, m, .55); m.update(box=[[0, 0, 2.8, 2.2]], out=5.6)

# ------------------------------------------------------------------ The Rookery
def dome(k, r, h, y0, door=.7, damp=1., dens=20):
    n = {0: 60, 1: 26, 2: 12}[k.d]; nt = {0: 22, 1: 10, 2: 5}[k.d]; a = np.linspace(pi / 2 + door / r, pi / 2 + 2 * pi - door / r, n); t = np.linspace(0, 1, nt); A, T = np.meshgrid(a, t, indexing='ij'); q = r * np.cos(T * pi / 2) ** .75; y = y0 + h * np.sin(T * pi / 2) ** 1.1; P = np.stack([np.cos(A) * q, y, np.sin(A) * q], -1); c = V(0, y0 + h * .2, 0); N = nrm(P - c); P = P + N * (fbm(P * 1.6 + 3, 4) * .22 + fbm(P * V(3, 12, 3), 2) * .09)[..., None]; k.grid(P, 'brush', damp=damp, flip=N, rnd=.5); k.grid(P - N * .16, 'dark', flip=-N)
    if k.d == 2: return
    for _ in range(int(2 * pi * r * h * dens * (1 if k.d == 0 else .25))): i, j = int(R(0, n)), int(R(0, nt * .92)); d = nrm(N[i, j] * R(.25, .8) + nrm(np.cross(UP, N[i, j]) + 1e-6) * R(-1, 1) + UP * R(-.3, .5)); l = R(.2, .55); p = P[i, j]; k.tube([p - d * .08, p + d * l * .5, p + d * l], np.array([.013, .01, .004]) * (1 if k.d == 0 else 2), 'brush', 4, damp=damp, rnd=R())
@piece(dist=1.3)
def bower(k, m):
    dome(k, 2.5, 2.7, -.1, .75)
    for sg in (-1, 1): k.beam(smooth([(sg * .8, -.3, 2.35), (sg * .85, 1.2, 2.4), (sg * .5, 2.05, 2.2), (0, 2.3, 2.12)], 12), V(0, 0, 1), .12, .12, 'pale', c=.02, damp=.4)
    k.grid(np.stack([np.stack([np.linspace(-.7, .1, 6), np.linspace(1.85, 2.05, 6), 2.28 + .04 * np.sin(np.arange(6))], 1), np.stack([np.linspace(-.75, -.2, 6), np.zeros(6) + .05, 2.42 + .06 * np.sin(np.arange(6) * 2.)], 1)], 1), 'sail', flip=V(0, 0, 1), rnd=.7, edge=np.array([[.02, .25]])); [k.stone((np.cos(a) * 2.6, .02, np.sin(a) * 2.6), (.5, .4, .4), 'stone', a, n=5, damp=.8) for a in np.arange(2.1, 7.2, .5)]
    m.update(doors=[[0, 0, 2.5, 0]], box=[[0, -.3, 1.9, 1.8]], smoke=[[0, 2.8, 0]], out=1.4)
@piece(dist=1.5)
def nest(k, m):
    """Woven sleeping pod slung between four leaning poles, reached by a pegged ladder."""
    y0 = 4.4
    for i in range(5): a = i / 5 * 2 * pi + .3; o = V(np.cos(a), 0, np.sin(a)); s = V(-o[2], 0, o[0]); pole(k, [o * 2.9 - UP * .6, o * 2.2 + UP * 3.6, o * 1.7 + UP * 7.4, o * .2 + s * .3 + UP * 9.6, -o * .7 + s * .3 + UP * 10.8], [.34, .27, .2, .13, .06], damp=dampy(.6, .1))
    k.coil((0, 9.45, 0), UP, .4, 6, .03); k.push(tr(0, y0, 0)); dome(k, 1.95, 2.9, .3, .62, 1., 24)
    n = 40 if k.d == 0 else 14; pr = smooth([(.1, -1.05, 0), (.9, -.85, 0), (1.6, -.3, 0), (2.05, .3, 0), (2.15, .5, 0)], 12)[:, :2]; k.lathe(pr, 'brush', n, damp=1., warp=lambda q, y, a: q * (1 + .06 * np.sin(a * 13 + y * 9)), rnd=.4)
    for y in (.45, .0, -.5): q = float(np.interp(y, pr[:, 1], pr[:, 0])); k.lathe([(q - .02, y - .07), (q + .09, y), (q - .02, y + .07)], 'rope', 30)
    k.pop()
    for i in range(3): x = -.45 + i * .45; k.board((x, y0 + .35, 1.6), (x, y0 + .3, 3.1), UP, .43, .06, 'wood', seg=1, rnd=R())
    for sx in (-.3, .3): k.beam([(sx, y0 + .3, 3.0), (sx, -.2, 3.9)], V(1, 0, 0), .08, .08, 'pale', c=.012)
    for i in range(13): q = (i + .5) / 13; k.tube([(-.36, y0 + .3 - 4.6 * q, 3. + .9 * q), (.36, y0 + .3 - 4.6 * q, 3. + .9 * q)], .03, 'wood', 6)
    if k.d < 2: [k.rope((np.cos(a) * 2.1, y0 + .5, np.sin(a) * 2.1), (np.cos(a) * 1.85, y0 + 2.8, np.sin(a) * 1.85), -.05, .03, 5) for a in np.arange(5) / 5 * 2 * pi + .3]
    m.update(doors=[[0, 0, 4.0, 0]], out=1.2, box=[[0, 0, 1.4, 1.4]], hooks=[[0, y0 + 1.7, 2.4]])
@piece(dist=1.4)
def tallywall(k, m):
    """Every plank a person: the names the parish cut away, and a blank board for the next."""
    x = -3.6; i = 0
    while x < 3.6:
        w = R(.3, .46); h = 1.7 + .9 * np.sin((x + 3.6) / 7.2 * pi) + R(-.25, .3); k.board((x + w / 2, -.4, 0), (x + w / 2 + R(-.04, .04), h, R(-.05, .05)), V(0, 0, 1), w - .03, .07, 'pale' if i % 3 else 'tar', seg=2, bow=.015, damp=dampy(.6, .3), rnd=R(.1, 1))
        if k.d == 0: n = int(R(4, 9)); H.tally(k, (x + w / 2, h - .25, .04), (x + w / 2, h - .25 - n * .11, .04), V(0, 0, 1), n, .15); k.beam([(x + w * .2, h - .3 - n * .11, .045), (x + w * .8, h - .2, .045)], V(0, 0, 1), .035, .02, 'dark', c=.003) if i % 2 else None
        x += w; i += 1
    for y in (.5, 1.35): k.beam([(-3.7, y, -.09), (0, y + .05, -.09), (3.7, y, -.09)], V(0, 0, 1), .14, .1, 'wood', c=.02)
    for x in (-3.2, 0, 3.2): k.beam([(x, -.1, -1.), (x, 1.3, -.12)], V(1, 0, 0), .11, .11, 'wood', damp=.4)
    m['box'] = [[0, 0, 3.7, .3]]
@piece(dist=1.4)
def crowpole(k, m):
    pole(k, [(0, -.8, 0), (.12, 4, .05), (.0, 8.6, .1), (.25, 11.5, .1)], [.44, .36, .26, .12], damp=dampy(.6, .08))
    for i in range(24): y = .7 + i * .33; a = i * 2.2; k.tube([(np.cos(a) * .1, y, np.sin(a) * .1), (np.cos(a) * .52, y + .05, np.sin(a) * .52)], .03, 'wood', 6)
    n = 16 if k.d < 2 else 6
    for i in range(n): a = (i + .5) / n * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.board(o * .3 + UP * 8.7, o * (1.6 + R(-.05, .1)) + UP * 8.68, UP, .58, .06, 'wood', seg=1, rnd=R())
    for i in range(6): a = i / 6 * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.beam([o * .25 + UP * 7.6, o * 1.4 + UP * 8.6], V(-o[2], 0, o[0]), .1, .1, 'pale', c=.015); k.beam(smooth([o * 1.5 + UP * 8.6, o * 1.65 + UP * 9.6, o * 1.2 + UP * 10.5], 7), V(-o[2], 0, o[0]), .08, .08, 'pale', c=.012)
    if k.d < 2: brushface(k, (-1.5, 8.75, 1.), (1.5, 8.75, 1.), (-1.5, 9.6, 1.1), (1.5, 9.6, 1.1), (0, 0, 1), 20)
    m['box'] = [[0, 0, .5, .5]]

# ------------------------------------------------------------------ Glass quarry, Windstair
def prism(k, c, r, h, mat='obsid', n=6, tilt=(0, 0), yaw=0, chip=.12):
    k.push(tr(*c, yaw, 1, *tilt)); a = np.linspace(0, 2 * pi, n + 1)[:-1] + R(-.12, .12, n); q = np.stack([np.cos(a), np.sin(a)], 1) * (r * R(.85, 1.12, n))[:, None]; sl = R(-.3, .3, 2)
    for i in range(n):
        j = (i + 1) % n; A, B_ = q[i], q[j]; ha, hb = h + A @ sl, h + B_ @ sl; o = V((A + B_)[0], 0, (A + B_)[1]); k.grid([[(A[0], -1, A[1]), (A[0], ha - chip * r, A[1]), (A[0] * .84, ha, A[1] * .84)], [(B_[0], -1, B_[1]), (B_[0], hb - chip * r, B_[1]), (B_[0] * .84, hb, B_[1] * .84)]], mat, flip=o, edge=np.array([[.5, .5, .95]]), damp=.15, rnd=R())
        k.grid([[(0, h, 0), (0, h, 0)], [(A[0] * .84, ha, A[1] * .84), (B_[0] * .84, hb, B_[1] * .84)]], mat, flip=UP, damp=.4)
    k.pop()
def shard(k, c, s, yaw=0, tilt=0): k.stone(c, (s * R(.7, 1.1), s * R(1., 1.7), s * R(.6, .9)), 'obsid', yaw, k=9, n=3, rough=.16, damp=.2, tilt=tilt, fr=.5)
def basalt(k, W, D, hf, r=.44, gap=None):
    """Packed six-sided columns on one lattice, so neighbours share their faces. hf(x, z) is the height; gap(x) lifts the underside over an opening."""
    dx, dz = r * 1.732, r * 1.5; g = np.random.default_rng(int(W * 31 + D * 7)); step = 1 if k.d < 2 else 2; rr = r * (1.0 if step == 1 else 2.05); a = np.arange(7) / 6 * 2 * pi + pi / 6; ring = np.stack([np.cos(a), np.sin(a)], 1) * rr
    nz_, nx_ = int(D / dz), int(W / dx)
    for j in range(0, nz_ + 1, step):
        for i in range(0, nx_ + 1, step):
            jx, jh, br, tl1, tl2 = g.uniform(-1, 1, 5); x = -W / 2 + i * dx + (j % 2) * dx / 2; z = .6 - j * dz; h = hf(x, z) + jh * .45 + (-1.1 if br > .72 else 0); y0 = -1.2 if gap is None else gap(x)
            if h < y0 + .4: continue
            front = j < 3 or k.d == 0 and j < 4; y = y0; n = 0; tint = .5 + jx * .06
            while y < h - .05:
                l = min((g.uniform(.7, 1.5) if k.d == 0 and front else 99), h - y); l = h - y if h - y - l < .4 else l; o = g.uniform(-.018, .018, 2) if k.d == 0 else (0, 0); last = y + l > h - .06; sl = np.array([tl1, tl2]) * .16 if last else np.zeros(2); ya = y + .012; ch = .035 if k.d == 0 else 0
                q = ring * .992 + np.array([x + o[0], z + o[1]]); tp = np.array([y + l + (p_ - [x, z]) @ sl for p_ in q])
                rows = [np.c_[q[:, 0], np.full(7, ya), q[:, 1]], np.c_[q[:, 0], tp - ch, q[:, 1]]] + ([np.c_[(q[:, 0] - x) * .93 + x, tp, (q[:, 1] - z) * .93 + z]] if ch else [])
                for f in range(6):
                    if front or j >= nz_ - 0 or True:
                        nrm_ = V(q[f, 0] + q[f + 1, 0] - 2 * x, 0, q[f, 1] + q[f + 1, 1] - 2 * z)
                        if nrm_[2] < -.3 * rr and k.d < 2 and j < nz_: continue
                        G = np.stack([np.stack([w_[f] for w_ in rows]), np.stack([w_[f + 1] for w_ in rows])]); k.grid(G, 'obsid', flip=nrm_, edge=np.array([[.5, .55, .95]]) if ch else None, damp=float(np.clip(.5 - y * .12, .05, 1)), rnd=tint)
                if last or k.d == 0:
                    c = np.array([x, y + l, z]); t_ = rows[-1]; k.grid(np.stack([np.repeat(c[None], 7, 0), t_]), 'obsid', flip=UP, damp=.45 if last else .2, rnd=tint)
                y += l
def talus(k, W, z0, n):
    for _ in range(n if k.d == 0 else n // 2): q = R(0, 1) ** 1.6; s_ = R(.25, .75) * (1.1 - q * .6); k.stone((R(-W / 2, W / 2), s_ * .2 - .05, z0 + q * 2.4), (s_ * R(1., 1.9), s_ * .8, s_ * .9), 'obsid', R(0, 3), n=3, k=11, rough=.08, damp=.6, tilt=R(-.4, .4), rnd=.5)
@piece(dist=2.)
def adit(k, m):
    """Mouth of the glass delve: black columns parted round a timbered throat."""
    basalt(k, 17, 4.6, lambda x, z: 6.6 + 2.6 * np.exp(-(x / 4.5) ** 2) - z * 1.25 + 1.1 * np.sin(x * .9 + 1) + .8 * np.sin(x * 2.3) - abs(x) * .22, gap=lambda x: 3.75 - .28 * abs(x) + .3 * np.sin(x * 9) if abs(x) < 2.05 else -1.2)
    talus(k, 5, 1.2, 16); k.push(tr(6.2)); talus(k, 5, .9, 14); k.pop(); k.push(tr(-6.2)); talus(k, 5, .9, 14); k.pop()
    for sg in ():
        for i in range(13): x = 1.9 + R(0, 4.6); z = R(-2.6, .7) - .1 * x; prism(k, (sg * x, 0, z), R(.5, .85), R(2.6, 6.4) * (1.15 - x * .08) + (2.2 if z < -1 else 0), yaw=R(0, 1), tilt=(R(-.06, .06), sg * R(-.02, .1)))
    for i in (): prism(k, (R(-1.9, 1.9), 3.7, R(-2.6, -.7)), R(.5, .75), R(2.2, 4.), yaw=R(0, 1), tilt=(R(-.05, .1), R(-.1, .1)))
    for z in (0.9, -.5, -1.9):
        for sg in (-1, 1): P = smooth([(sg * 1.55, -.3, z), (sg * 1.6, 1.6, z), (sg * 1.15, 2.8, z), (sg * .4, 3.3, z), (0, 3.42, z)], 12 if k.d == 0 else 6); k.beam(P, V(0, 0, 1), .26, .28, 'pale', c=.035, damp=.35)
    for x in (-1.5, -.8, 0, .8, 1.5): k.beam([(x, 3.35 - abs(x) * .32, 1.1), (x, 3.35 - abs(x) * .32, -2.4)], UP, .5, .07, 'tar', rnd=R())
    k.grid([[(-1.9, -.2, -2.2), (-1.9, 3.6, -2.2)], [(1.9, -.2, -2.2), (1.9, 3.6, -2.2)]], 'dark', flip=V(0, 0, 1)); k.grid([[(-1.6, -.2, -.95), (-1.6, 3.4, -.95)], [(1.6, -.2, -.95), (1.6, 3.4, -.95)]], 'dark', flip=V(0, 0, 1)); [k.beam([(sg * .5, .06, 5.), (sg * .5, .06, -2.2)], UP, .09, .1, 'iron', c=.01, damp=.4) for sg in (-1, 1)]; [k.beam([(-.85, .0, z), (.85, .0, z)], UP, .2, .1, 'wood', damp=.6) for z in np.arange(-2, 5, .7)]
    for _ in range(6): a = R(-1, 1); shard(k, (np.sign(a) * (1.8 + abs(a) * 4), .2, R(.8, 3.4)), R(.3, .9), R(0, 3), R(-.6, .6))
    m.update(doors=[[0, 0, 1.2, 0]], out=2.4, box=[[-4.2, -.8, 2.5, 1.9], [4.2, -.8, 2.5, 1.9], [0, -2.2, 1.8, .4]], hooks=[[0, 2.9, 1.0]])
@piece(dist=1.4)
def columns_(k, m): basalt(k, 6.6, 3.4, lambda x, z: 2.5 - z * 1.15 + .8 * np.sin(x * 1.1 + 2) + .5 * np.sin(x * 2.7 + z)); talus(k, 6.4, .9, 15); m['box'] = [[0, -.9, 3.2, 1.7]]
PIECES['columns'] = PIECES.pop('columns_')
@piece()
def glasstack(k, m):
    for sg in (-1, 1): k.beam([(-1.7, .2, sg * .6), (1.3, .2, sg * .6), (1.8, .45, sg * .6)], UP, .12, .16, 'pale', c=.02, damp=.4)
    for x in (-1.2, 0, 1.): k.beam([(x, .32, -.75), (x, .32, .75)], UP, .14, .1, 'wood')
    for r in range(4): y = .5 + r * .24; [k.stone((-1.05 + i * .72 + R(-.04, .04), y, R(-.05, .05)), (.68, .22, 1.2 - r * .1), 'obsid', R(-.05, .05), n=3, k=14, rough=.02, damp=.05) for i in range(3 if r < 3 else 2)]
    for x in (-.8, .5): k.tube([(x, .35, -.7), (x, 1.42, -.62), (x, 1.5, 0), (x, 1.42, .62), (x, .35, .7)], .025, 'rope', 6)
    m['box'] = [[0, 0, 1.6, .8]]
@piece(dist=1.6)
def crane(k, m):
    """Quarry crane worked by a walking wheel."""
    for sg in (-1, 1): k.beam([(-1.6, -.4, sg * 1.3), (-.2, 6.8, sg * .25)], V(0, 0, 1), .3, .3, 'pale', c=.04, damp=dampy(.5, .1)); k.beam([(1.8, -.4, sg * 1.3), (.1, 6.8, sg * .25)], V(0, 0, 1), .26, .28, 'pale', c=.04, damp=dampy(.5, .1)); k.beam([(-1.2, 2., sg * 1.), (1.3, 2., sg * 1.)], UP, .18, .2, 'wood')
    k.beam(smooth([(-3.2, 5.1, 0), (0, 6.7, 0), (3.4, 8., 0), (5.2, 8.35, 0), (5.8, 8.8, 0)], 14 if k.d == 0 else 6), UP, .3, .34, 'pale', c=.04, damp=.2); k.push(tr(-.0, 2.1, 0)); wheel(k, (0, 0, .5), 1.65, 12); wheel(k, (0, 0, -.5), 1.65, 12); [k.beam([(np.cos(a) * 1.6, np.sin(a) * 1.6, -.5), (np.cos(a) * 1.6, np.sin(a) * 1.6, .5)], V(np.cos(a), np.sin(a), 0), .22, .05, 'tar', c=.008, rnd=R()) for a in np.arange(0, 6.28, .31 if k.d < 2 else 1.2)]; k.tube([(0, 0, -1.15), (0, 0, 1.15)], .12, 'wood', 10); k.pop()
    k.tube([(0, 2.25, 0), (-.0, 6.4, 0)], .03, 'rope', 6); k.tube([(.3, 6.75, 0), (5.1, 8.2, 0)], .025, 'rope', 6); k.tube([(5.15, 8.2, 0), (5.15, 2.2, 0)], .03, 'rope', 6); k.stone((5.15, 1.7, 0), (1.1, .8, .8), 'obsid', .3, n=4, k=9, rough=.06, damp=.1); [k.tube([(5.15, 2.4, 0), (5.15 + x, 2.05, z), (5.15 + x * 1.05, 1.3, z * 1.05)], .025, 'rope', 6) for x, z in ((.5, .3), (-.5, .3), (.5, -.3), (-.5, -.3))]
    for x, z in ((-2.9, .1), (-2.9, -.2)): k.stone((-2.9, 4.5, 0), (1., .9, .9), 'stone', n=5, damp=.3)
    m['box'] = [[0, 0, 1.8, 1.4]]
@piece(dist=2.)
def windgate(k, m):
    """The Windstair: split slate laid dry and corbelled inward, slotted so the wind sounds it, with stone chimes in the throat and the hill grown over its shoulders."""
    def jaw(z, s, dp, full=True):
        for sg in (-1, 1):
            y = -.7
            while y < 6.7 * s:
                hh = R(.07, .22) if k.d == 0 else R(.22, .4) if k.d == 1 else 1.2; t = np.clip(y / (6.7 * s), 0, .97); x = 2.2 * s * float(bellw(t)) + R(.12, .26); x1 = (4.7 - max(y, 0) * .27) * s + R(-.3, .4); slot = full and 2.2 < y < 4.6 and int(y / .42) % 3 == 0
                while x < x1 - .1:
                    l = min(R(.6, 1.9) if k.d < 2 else 3, x1 - x); g = R(.18, .4) if slot and R() < .5 else 0; zz = z + R(-.12, .12); slab(k, V(sg * x, y + hh / 2 + R(-.01, .01), zz), V(sg * (x + l + .02), y + hh / 2 + R(-.012, .012), zz), V(0, 0, 1.), dp + R(-.25, .2), hh + .008, 'stone', dampy(.7, .1), R(), True, .012); x += l + g
                y += hh
        if k.d < 2 or full: archring(k, V(0, 0, z), V(1, 0, 0), V(0, 0, 1), 0, 4.4 * s, 0., 6.7 * s, dp + .1, dampy(.7, .1), None, .19, .5, .1)
        crag(k, (R(-.1, .1), 7.45 * s, z), (6. * s, 1.5 * s, dp + .7), R(-.04, .04), lo=.7, hi=.95)
    jaw(1.1, 1., 1.5); jaw(-2., .84, 1.2, False)
    if k.d < 2: jaw(-4.6, .7, 1., False)
    k.push(tr(0, 7.5, 2.24)); HS.castmark(k, .42); k.pop()
    for i, x in enumerate((-1.05, -.55, 0, .5, 1.05)): L = [1.3, 1.9, 2.3, 1.7, 1.1][i]; k.tube([(x, 6.3 - abs(x) * 1.4, .6), (x, 5. - abs(x) * .8, .6)], .018, 'rope', 5); k.beam([(x, 5. - abs(x) * .8, .6), (x + .02, 5. - abs(x) * .8 - L * .55, .6), (x, 5. - abs(x) * .8 - L, .6)], V(0, 0, 1), .17, .1, 'lichen', c=.03)
    for sg in (-1, 1):
        for x, y, z, w, h, dd in ((5., 1.8, -2.6, 4.2, 7.6, 7.6), (4.6, .4, 1.9, 2.7, 3.2, 2.4), (4.7, 3.2, 1.0, 2.5, 4.2, 2.6), (4.2, 6., .6, 2.8, 3., 3.), (6., .1, 2.7, 2.2, 1.7, 1.9)): crag(k, (sg * (x + R(-.15, .15)), y, z), (w, h, dd), R(-.5, .5), damp=.55)
        for j in range(9 if k.d == 0 else 3): k.beam([(sg * (3.1 + R(0, 1.6)), .06 + j * .05, 2.9 + R(-.2, .7)), (sg * (4. + R(0, 1.6)), .06 + j * .05, 3.1 + R(-.3, .7))], UP, R(.4, .8), .09, 'stone', c=.012, damp=.6, rnd=R())
    crag(k, (0, 8.2, -4.0), (10., 4.4, 7.4), 0, n=20, damp=.6); k.grid([[(-2.2, -.2, -5.4), (-2.2, 5, -5.4)], [(2.2, -.2, -5.4), (2.2, 5, -5.4)]], 'dark', flip=V(0, 0, 1))
    for i in range(5): k.beam([(-2.7 + i * .1, .04 + i * .17 - .1, 3.6 - i * .5), (0, .05 + i * .17 - .1, 3.62 - i * .5), (2.7 - i * .1, .04 + i * .17 - .1, 3.6 - i * .5)], UP, .6, .26, 'stone', c=.03, damp=.6, rnd=R())
    m.update(doors=[[0, .2, 1.8, 0]], out=2.6, box=[[-3.4, -2.6, 1.6, 4.4], [3.4, -2.6, 1.6, 4.4], [0, -5., 2., .5]])
@piece()
def stairs(k, m):   # 3 m wide flight, 4 m long along +Z falling 1.6 m
    for i in range(9): k.beam([(-1.5 + R(-.1, .1), -i * .18 - .1, -2 + i * .46), (0, -i * .18 - .1 + R(-.02, .02), -2 + i * .46), (1.5 + R(-.1, .1), -i * .18 - .1, -2 + i * .46)], UP, .56, .3, 'stone', c=.05, damp=.6, rnd=R())

# ------------------------------------------------------------------ What fills the gaps between Harrowmere's houses
def turfsheet(k, P, th=.2, damp=.6):
    """A thick sheet of sods over planks. P[i, j] is the upper face; j runs from the low eave up."""
    P = np.asarray(P, float); W = P + UP * (.07 * fbm(P * V(1.1, 1.1, 1.1) + 3., 3))[..., None]; lo = W - UP * th; k.grid(W, 'turf', damp=damp, flip=UP); k.grid(lo, 'tar', flip=-UP)
    for a, b in ((W[:, 0], lo[:, 0]), (W[0], lo[0]), (W[-1], lo[-1])): c = a.mean(0) - W.reshape(-1, 3).mean(0); drop = UP * (R(.02, .12, len(a))[:, None] if k.d == 0 else .06); k.grid(np.stack([a, (a + b) / 2 + nrm(c * V(1, 0, 1)) * .04, b - drop], 1), 'soil', flip=c * V(1, 0, 1), damp=.4)
@piece()
def annex(k, m):
    """Lean-to for a gable end: back at -Z against the house, sods on poles, one boarded side, winter wood inside."""
    n = {0: (15, 9), 1: (7, 4), 2: (3, 2)}[k.d]; X, T = np.meshgrid(np.linspace(-2.45, 2.45, n[0]), np.linspace(0, 1, n[1]), indexing='ij'); turfsheet(k, np.stack([X, 1.95 + T * 1. - .1 * np.cos(X * 1.2) * (1 - T), 1.6 - T * 3.], -1))
    for x in (-2.1, 0, 2.1): pole(k, [(x, -.4, 1.25), (x + R(-.07, .07), .9, 1.27), (x, 1.78, 1.25)], .17, damp=dampy(.6, .4)); k.beam([(x, 1.68, 1.5), (x, 2.62, -1.35)], UP, .11, .12, 'wood', c=.015)
    k.beam([(-2.55, 1.78, 1.27), (0, 1.7, 1.27), (2.55, 1.8, 1.27)], UP, .15, .15, 'pale', c=.02)
    for x in (-2.1, 2.1): pole(k, [(x, -.4, -1.25), (x, 2.55, -1.25)], .16, damp=dampy(.6, .3))
    for i in range(10 if k.d < 2 else 1): z = -1.25 + (i + .5) * (.25 if k.d < 2 else 2.5); k.board((-2.16, -.1, z if k.d < 2 else 0), (-2.16, 1.72 + (1.25 - (z if k.d < 2 else 0)) * .33 - R(0, .12), z if k.d < 2 else 0), V(-1, 0, 0), .24 if k.d < 2 else 2.5, .035, 'tar', seg=1, damp=lambda P: .7 - P[:, 1] * .4, rnd=R(0, 1))
    if k.d == 2: k.beam([(-1.9, .55, -.75), (.9, .55, -.75)], UP, .8, 1.15, 'wood')
    else:
        for r in range(6):
            for j in range(14 - r % 2): k.tube([(-1.85 + j * .2 + r % 2 * .1, .1 + r * .185, -1.1), (-1.85 + j * .2 + r % 2 * .1, .1 + r * .185, -.35 + R(-.08, .08))], R(.08, .105), 'wood', 7 if k.d == 0 else 5, rnd=R())
        k.stone((1.5, .42, -.6), (.7, .85, .7), 'wood', n=5, k=3.5, damp=.4); k.beam([(1.05, 1.35, -1.15), (2.05, 1.35, -1.15)], UP, .3, .04, 'pale')
    m['box'] = [[0, -.35, 2.3, .95], [2.1, 1.2, .15, .15], [0, 1.25, .12, .12], [-2.1, 1.2, .15, .15]]
@piece()
def passage(k, m):
    """Covered way between two houses: three bent ribs under a bowed turf roof, open at both ends. People walk along Z."""
    for z in (-1.9, 0, 1.9): k.beam(smooth([(-1.65, -.4, z), (-1.75, 1.1, z), (-1.45, 2.3, z), (-.75, 2.95, z), (0, 3.12, z), (.75, 2.95, z), (1.45, 2.3, z), (1.75, 1.1, z), (1.65, -.4, z)], {0: 24, 1: 13, 2: 7}[k.d]), V(0, 0, 1), .17, .17, 'pale', c=.03, damp=dampy(.6, .35))
    n = {0: (11, 21), 1: (5, 11), 2: (2, 6)}[k.d]; Z, A = np.meshgrid(np.linspace(-2.4, 2.4, n[0]), np.linspace(-1, 1, n[1]), indexing='ij'); X = 2.15 * np.sin(A * 1.35) / np.sin(1.35); Y = 2.2 + 1.2 * (np.cos(A * 1.35) - np.cos(1.35)) / (1 - np.cos(1.35)) - .1 * np.cos(Z * .7) * (1 - abs(A)); W = np.stack([X, Y + .05 * fbm(np.stack([X, Y, Z], -1) * 1.6, 3), Z], -1); lo = W * V(.94, 1, 1) - UP * .22; k.grid(W, 'turf', damp=.6, flip=UP); k.grid(lo, 'tar', flip=-UP)
    for e, o in ((np.stack([W[0], lo[0]], 1), V(0, 0, -1)), (np.stack([W[-1], lo[-1]], 1), V(0, 0, 1)), (np.stack([W[:, 0], lo[:, 0] - UP * .06], 1), V(-1, 0, 0)), (np.stack([W[:, -1], lo[:, -1] - UP * .06], 1), V(1, 0, 0))): k.grid(e, 'soil', flip=o, damp=.4)
    for sg in (-1, 1):
        for i in range(6 if k.d < 2 else 1): k.board((sg * 1.74, .25 + i * .21 if k.d < 2 else .75, -1.95), (sg * 1.74, .25 + i * .21 if k.d < 2 else .75, 1.95), V(sg, 0, 0), .2 if k.d < 2 else 1.25, .035, 'tar', seg=1, damp=.45, rnd=R(0, 1))
    H.bellframe(k, 0, 3.2, 2.1, .55) if k.d < 2 else None; k.rope((-1.4, 2.35, 1.9), (1.4, 2.35, 1.9), .35, .012, 7) if k.d == 0 else None
    m['box'] = [[-1.72, 0, .14, 2.05], [1.72, 0, .14, 2.05]]

# ------------------------------------------------------------------ Oxbow, Eelweirs, Blackmere, Kilns
@piece()
def haymow(k, m):
    """Hay on a pole frame, kept above the flood."""
    for x in (-1.4, 1.4):
        for z in (-1.1, 1.1): pole(k, [(x, -1.6, z), (x, 1.4, z), (x * .96, 4.1, z * .92)], .17, damp=dampy(.75, .3))
    for z in (-1.1, 1.1): k.beam([(-1.8, 1.05, z), (1.8, 1.05, z)], UP, .13, .15, 'wood')
    n = {0: 34, 1: 16, 2: 8}[k.d]; pr = smooth([(0, 1.1, 0), (1.55, 1.12, 0), (1.95, 1.7, 0), (1.9, 2.7, 0), (1.35, 3.8, 0), (.5, 4.6, 0), (0, 4.8, 0)], 18 if k.d == 0 else 9)[:, :2]; k.lathe(pr, 'hay', n, damp=.2, warp=lambda q, y, a: q * (1 + .1 * fbm(np.stack([np.cos(a) * 2, y * 1.5, np.sin(a) * 2], -1), 3)))
    if k.d < 2:
        for _ in range(420 if k.d == 0 else 110): a = R(0, 6.28); y = R(1.15, 4.4); q = float(np.interp(y, pr[2:, 1], pr[2:, 0])); p = V(np.cos(a) * q, y, np.sin(a) * q); o = V(np.cos(a), R(-.9, .1), np.sin(a)); l = R(.15, .4); k.tube([p, p + o * l * .4, p + o * l * .6 - UP * l * .5], [.011, .009, .004], 'hay', 4, rnd=R())
    k.rope((-1.9, 3.2, .4), (1.9, 3.2, .4), -.9, .025, 9); m['box'] = [[0, 0, 1.6, 1.3]]
    for _ in range(260 if k.d == 0 else 60 if k.d == 1 else 0):
        a, t = R(0, 6.283), R(.1, .95); q = float(np.interp(t * (len(pr) - 1), np.arange(len(pr)), pr[:, 0])); y = float(np.interp(t * (len(pr) - 1), np.arange(len(pr)), pr[:, 1])); o = V(np.cos(a), 0, np.sin(a)); p = o * q * 1.0 + UP * y; l = R(.2, .55); k.tube([p, p + (o * .35 - UP + V(-o[2], 0, o[0]) * R(-.6, .6)) * l], np.array([.013, .005]) * (1 if k.d == 0 else 2.2), 'hay', 3, rnd=R())
@piece(ground=None)
def weir(k, m):   # 5 m of staked hurdle standing in water, top about 0.75 m above y = 0
    for x in np.arange(-2.4, 2.5, .6): j = R(-.06, .06); pole(k, [(x, -2.4, 0), (x + j, 0, j * .5), (x + j * 1.5, R(.8, 1.25), j)], .11, 'wood', damp=.7)
    for j in range(12 if k.d < 2 else 4): y = -.8 + j * (.115 if k.d < 2 else .34); x = np.linspace(-2.55, 2.55, 30 if k.d == 0 else 9); k.tube(np.c_[x, y + .02 * np.sin(x * 2 + j), .07 * np.cos((x + 2.4) / .6 * pi + j * pi)], .03 if k.d < 2 else .1, 'wood', 6, damp=.7, rnd=R())
@piece(ground=None)
def eeltrap(k, m):   # woven bottle trap, lying along X
    pr = smooth([(.34, 0, 0), (.3, .25, 0), (.33, .7, 0), (.3, 1.2, 0), (.14, 1.6, 0), (.1, 1.8, 0)], 16)[:, :2]; k.push(tr(-.9, .34, 0, 0, 1, 0, -pi / 2)); k.lathe(pr, 'rope', 20, damp=.3); [k.tube([(np.cos(a) * float(np.interp(y, pr[:, 1], pr[:, 0])) * 1.03, y, np.sin(a) * float(np.interp(y, pr[:, 1], pr[:, 0])) * 1.03) for y in np.linspace(0, 1.8, 8)], .011, 'wood', 4) for a in np.arange(0, 6.2, .42 if k.d == 0 else 1.2)]; k.lathe([(.36, -.02), (.38, .02), (.34, .05)], 'wood', 20); k.lathe([(.3, .02), (.12, .4), (.1, .5)], 'dark', 14, inner=True); k.pop()
@piece(dist=1.6)
def bigrib(k, m):
    """What the tarn left on the shore: a rib as long as a boat, and the bone it grew from."""
    for i, (x, h) in enumerate(((-3.6, 1.7), (-2.4, 2.6), (-1.2, 3.3), (0, 3.6), (1.2, 3.1), (2.4, 2.2))):
        for sg in ((1, -1) if i not in (1, 4) else (1,)):
            br = R(.55, 1.) if R() > .5 else 1; P = smooth([(x, .25, 0), (x - .1, .8 * h * .4, sg * 1.1), (x - .3, h * .8, sg * 1.6), (x - .5, h, sg * 1.1), (x - .6, h * .92, sg * .45)], 18 if k.d == 0 else 8); P = P[:max(4, int(len(P) * br))]; w = np.linspace(.3, .09, len(P)); k.beam(P, V(1, 0, 0), w * .6, w, 'bone', c=.05, damp=lambda Q: .7 - Q[:, 1] * .25, rnd=R(.3, .7))
        k.stone((x, .22, 0), (.8, .62, .6), 'bone', R(-.1, .1), n=6, k=2.6, rough=.1, damp=.7); k.stone((x, .7, 0), (.22, .8, .2), 'bone', 0, n=5, k=2.5, damp=.5, tilt=.4)
    m['box'] = [[-.6, 0, 3.6, .5]]
@piece()
def cairn(k, m):
    y = 0
    for i, r in enumerate((.95, .8, .68, .55, .44, .32, .24)):
        for j in range(max(1, int(5 - i * .7)) if k.d < 2 else 1): a = j * 2.4 + i; q = r * .45 * (j > 0); k.stone((np.cos(a) * q, y + .14, np.sin(a) * q), (r * 1.05, .32, r * .95), 'lichen', R(0, 3), n=5, k=3.6, damp=.5)
        y += .26
    pole(k, [(0, 1.4, 0), (.05, 2.4, 0), (.4, 2.85, 0), (.75, 2.8, 0)], .08); m['hook'] = [.74, 2.74, 0]; m['box'] = [[0, 0, .7, .7]]
@piece(dist=1.6)
def kiln(k, m):
    """Charcoal clamp: a turf and clay dome round a timber throat, breathing smoke at its vents."""
    n = {0: 56, 1: 24, 2: 12}[k.d]; pr = smooth([(3.3, -.3, 0), (3.2, .5, 0), (2.9, 1.6, 0), (2.2, 2.7, 0), (1.2, 3.5, 0), (.55, 3.75, 0), (.5, 3.95, 0)], 24 if k.d == 0 else 10)[:, :2]; k.lathe(pr, 'clay', n, damp=lambda P: np.clip(.15 + P[..., 1] * .2, 0, 1), warp=lambda q, y, a: q * (1 + .07 * fbm(np.stack([np.cos(a) * 2.5, y, np.sin(a) * 2.5], -1), 4)) - .12 * np.exp(-((((a * 9 / (2 * pi)) % 1) - .5) / .09) ** 2) * (y < .8) * (y > .25))
    for i in range(9): a = (i + .5) / 9 * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.stone(o * 3.12 + UP * .5, (.34, .34, .34), 'dark', n=4, k=2.2); k.stone(o * 3.3 + UP * .82, (.62, .22, .4), 'stone', pi / 2 - a, n=4, damp=.5)
    for i in range(26 if k.d < 2 else 9): a = i / (26 if k.d < 2 else 9) * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.stone(o * 3.4, (.85 if k.d < 2 else 2.4, .55, .6), 'stone', pi / 2 - a, n=5, damp=.6)
    for i in range(10 if k.d < 2 else 5): a = i / (10 if k.d < 2 else 5) * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); k.beam(smooth([o * 3.5 + UP * 0, o * 3.1 + UP * 1.5, o * 2.35 + UP * 2.75, o * 1.25 + UP * 3.68, o * .6 + UP * 4.05], 12 if k.d == 0 else 6), V(-o[2], 0, o[0]), .12, .13, 'wood', c=.02, damp=.8, rnd=.1)
    k.lathe([(.62, 3.8), (.7, 3.9), (.62, 4.05)], 'iron', 20); k.lathe([(0, 3.9), (.55, 3.9)], 'dark', 14); m.update(smoke=[[0, 4., 0], [2.6, 1.2, 1.6], [-2.4, 1.3, -1.8]], box=[[0, 0, 2.6, 2.6]])
@piece()
def colliershut(k, m):
    """Burner's shelter: split poles leaned to a point and packed with turf."""
    n = 26 if k.d < 2 else 9
    for i in range(n):
        a = i / n * 2 * pi; o = V(np.cos(a), 0, np.sin(a)); 
        if abs(a - pi / 2) < .32: continue
        k.beam([o * 2.3 - UP * .2, o * 1.2 + UP * 1.7, -o * R(.05, .3) + UP * R(3.6, 4.2)], o, .3 if k.d < 2 else .9, .1, 'wood', c=.02, damp=dampy(.6, .15), rnd=R())
    pr = [(2.42, -.05), (2.3, .3), (1.72, 1.2), (1.3, 1.85)]; A = np.linspace(pi / 2 + .42, pi / 2 + 2 * pi - .42, 40 if k.d == 0 else 14); P = np.array([[(np.cos(a) * r * (1 + .03 * np.sin(a * 7)), y, np.sin(a) * r * (1 + .03 * np.sin(a * 7))) for r, y in smooth(np.c_[pr, np.zeros(4)], 8)[:, :2]] for a in A]); k.grid(P, 'turf', flip=P * V(1, .4, 1), damp=.7); [k.beam([(sg * .75, -.2, 2.2), (sg * .7, 1.5, 1.55)], V(1, 0, 0), .13, .13, 'pale') for sg in (-1, 1)]; k.beam([(-.95, 1.5, 1.55), (.95, 1.5, 1.55)], UP, .13, .13, 'pale'); k.grid([[(-.7, 0, 1.3), (-.5, 1.5, .9)], [(.7, 0, 1.3), (.5, 1.5, .9)]], 'dark', flip=V(0, 0, 1)); m.update(doors=[[0, 0, 2.2, 0]], out=1.4, box=[[0, 0, 1.7, 1.6]])
