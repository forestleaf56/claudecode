"""Creatures of the Reach, sculpted from anatomy-shaped distance fields. Usage: actor-beasts.py [hound stag husk]. Original designs."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actor_dress import *
V = lambda *a: np.array(a, float)
# ---------- distance field ----------
def cone(p, a, b, r0, r1, sq=None):
    """Tapered capsule; sq squashes the cross section sideways (x)."""
    q = p if sq is None else p * [1 / sq, 1, 1]; a, b = (V(*a), V(*b)) if sq is None else (V(*a) * [1 / sq, 1, 1], V(*b) * [1 / sq, 1, 1]); d = b - a; t = np.clip(((q - a) @ d) / (d @ d + 1e-12), 0, 1); return (np.linalg.norm(q - a - t[:, None] * d, axis=1) - (r0 + (r1 - r0) * t)) * (1 if sq is None else min(sq, 1))
def ell(p, c, r, pitch=0.0, yaw=0.0):
    q = p - V(*c); s, k = math.sin(pitch), math.cos(pitch); q = np.stack([q[:, 0], q[:, 1] * k - q[:, 2] * s, q[:, 1] * s + q[:, 2] * k], 1)
    if yaw: s, k = math.sin(yaw), math.cos(yaw); q = np.stack([q[:, 0] * k - q[:, 2] * s, q[:, 1], q[:, 0] * s + q[:, 2] * k], 1)
    r = V(*r); a = np.linalg.norm(q / r, axis=1); b = np.linalg.norm(q / r ** 2, axis=1) + 1e-9; return a * (a - 1) / b
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def nets(f, lo, hi, h):
    """Naive surface nets: smooth, even quads straight from the field."""
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; sh = tuple(len(a) for a in ax); G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([f(G[i:i + 200000]) for i in range(0, len(G), 200000)]).reshape(sh); S = D < 0; n = tuple(x - 1 for x in sh); acc = np.zeros(n + (3,)); cnt = np.zeros(n)
    c0 = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; at = lambda o: tuple(slice(o[i], o[i] + n[i]) for i in range(3))
    for o in c0:
        for a in range(3):
            if o[a]: continue
            e = list(o); e[a] = 1; d0, d1 = D[at(o)], D[at(e)]; x = (d0 < 0) != (d1 < 0); t = np.where(x, d0 / np.where(x, d0 - d1, 1), 0); cnt += x
            for q in range(3): acc[..., q] += x * (o[q] + (t if q == a else 0))
    act = cnt > 0; idx = -np.ones(n, int); idx[act] = np.arange(act.sum()); cell = np.stack(np.nonzero(act), 1); P = V(*lo) + (cell + acc[act] / cnt[act][:, None]) * h; F = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; s0 = [slice(1, n[i]) for i in range(3)]; s0[a] = slice(0, n[a]); s1 = list(s0); s1[a] = slice(1, n[a] + 1); x = S[tuple(s0)] != S[tuple(s1)]; q = np.stack(np.nonzero(x), 1); base = q + [0 if i == a else 1 for i in range(3)]; flip = S[tuple(s0)][x]
        eb, ec = np.eye(3, dtype=int)[b], np.eye(3, dtype=int)[c]; ids = [idx[tuple((base - u).T)] for u in (eb + ec, ec, 0 * eb, eb)]; quad = np.stack(ids, 1); quad[~flip] = quad[~flip][:, ::-1]; F.append(quad)
    F = np.concatenate(F); F = F[(F >= 0).all(1)]; print('   field', sh, 'verts', len(P)); return P, F
def noise(p, f, seed=0):
    r = np.random.default_rng(seed); o = 0
    for i in range(5): d = r.normal(size=3); d /= np.linalg.norm(d); o = o + np.sin(p @ d * f * r.uniform(.7, 1.5) + 3 * np.sin(p @ r.normal(size=3) * f * .5) + r.uniform(0, 6))
    return o / 5
def skinned(P, bones, par, segs, power=3.0, it=6, F=None):
    """Weights from distance to each bone's segments; segs = [(bone, a, b, radius)]."""
    W = np.zeros((len(P), len(bones)))
    for bn, a, b, r in segs: a, b = V(*a), V(*b); d = b - a; t = np.clip(((P - a) @ d) / (d @ d + 1e-12), 0, 1); q = np.linalg.norm(P - a - t[:, None] * d, axis=1) / r; i = bones.index(bn); W[:, i] = np.maximum(W[:, i], 1 / (q ** power + 1e-3))
    W = W ** 2; W[W < W.max(1, keepdims=True) * .08] = 0; W /= W.sum(1, keepdims=True); W = smooth(W, edges_of(F.tolist()) if F is not None else np.zeros((0, 2), int), it, .5) if F is not None else W; return W / W.sum(1, keepdims=True)
def box_uv(P, F):
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; n = np.abs(np.cross(b - a, c - a)); k = n.argmax(1); return [np.stack([P[q][:, (i + 1) % 3 if i != 1 else 0], P[q][:, 1 if i != 1 else 2]], 1) for q, i in zip(F, k)]
def mirror(segs): return segs + [(b.replace('.L', '.R'), (-a[0], *a[1:]), (-c[0], *c[1:]), r) for b, a, c, r in segs if '.L' in b]
def body_mesh(P, F, W, layer, tint_fn, face_layer=None):
    P2 = P; ob = obj_from(P2, F.tolist(), box_uv(P2, F)); m = extract(ob); bpy.data.objects.remove(ob)
    m.w = W[m.vi] if getattr(m, 'vi', None) is not None else None
    if m.w is None or len(m.w) != len(m.p):
        from mathutils.kdtree import KDTree
        kd = KDTree(len(P)); [kd.insert(Vector(p), i) for i, p in enumerate(P)]; kd.balance(); m.w = W[[kd.find(Vector(p))[1] for p in m.p]]
    m.mat[:, 0] = L[layer]; m.uv *= REP[layer]; m.tint[:] = tint_fn(m.p, m.n); return m
def fur(bvh, m, n, keep, dirfn, length, width, tint, rng, segs=4, lift=.006, stiff=.5, col=(0, 4), sag=.0):
    """Cards rooted on a mesh, combed along dirfn(p, n)."""
    A = np.linalg.norm(np.cross(m.p[m.tri[:, 1]] - m.p[m.tri[:, 0]], m.p[m.tri[:, 2]] - m.p[m.tri[:, 0]]), axis=1); c = m.p[m.tri].mean(1); nn = m.n[m.tri].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; k = np.clip(keep(c, nn), 0, None); pr = A * k; pr /= pr.sum(); out = []
    for i in rng.choice(len(A), n, p=pr):
        r = rng.dirichlet([1, 1, 1]); p = (m.p[m.tri[i]] * r[:, None]).sum(0); w = (m.w[m.tri[i]] * r[:, None]).sum(0); no = nn[i]; d = dirfn(p, no) + rng.normal(0, .16, 3); d -= no * min(0, d @ no); d /= np.linalg.norm(d) + 1e-9; l_ = length(p) * rng.uniform(.65, 1.3); pts = [p - no * lift * .5]; v = d * (1 - stiff * .5) + no * stiff; v /= np.linalg.norm(v)
        for _ in range(segs): v = v * .72 + d * .28 + V(0, -sag, 0); v /= np.linalg.norm(v); pts.append(pts[-1] + v * l_ / segs)
        cd = card(np.array(pts), np.tile(no * .8 + V(0, .4, 0), (segs + 1, 1)), width(p) * rng.uniform(.7, 1.3), width(p) * .35, int(rng.integers(*col)), 0, 1.); cd.tint[:] = np.clip(tint(p) * rng.uniform(.6, 1.35), 0, 1); cd.w = np.tile(w, (len(cd.p), 1)); out.append(cd)
    return join(out)
def finish(name, JT, PAR, meshes, far, meta):
    JT = {k: V(*v) for k, v in JT.items()}; bones = list(JT); T_ = tree([m for m in meshes.values()]); size = max(m.p[:, 1].max() for m in meshes.values())
    for k, m in list(meshes.items()) + list(far.items()):
        if k == 'eyes': continue
        ao(m, T_, 20 if k != 'hair' else 8, .11 * size); m.mat[:, 1] = .32 + .68 * m.mat[:, 1]
    print('  ', name, {k: len(m.tri) for k, m in meshes.items()}, 'far', {k: len(m.tri) for k, m in far.items()}); write_glb(OUT + f'beast_{name}.glb', JT, PAR, meshes, bones, meta); write_glb(OUT + f'beast_{name}_far.glb', JT, PAR, far, bones, meta)
def eyeballs(cs, r, JT, bone='head'):
    out = []
    for c in cs: e = lathe([(r * math.sin(a), r * math.cos(a)) for a in np.linspace(.02, 3.12, 9)], 14); e.p += V(*c); out.append(e.rigid(bone, list(JT)))
    return join(out)
def teeth(rows, JT): # (points, dir, length, radius, bone)
    out = []
    for p, d, l_, r, bn in rows: q = spline([V(*p) - V(*d) * l_ * .25, V(*p) + V(*d) * l_ * .5, V(*p) + V(*d) * l_ + V(0, 0, -l_ * .16)], 5); out.append(mat(tube(q, r * np.array([1, .95, .75, .45, .04]), 6), 'bone', 0xb3a27c, .5).rigid(bn, list(JT)))
    return out

# ---------- gale-hound ----------
def hound():
    """A sighthound starved by weather: deep keel, wind-slits in the flanks that whistle, a torn mane that never settles."""
    clear(); rng = np.random.default_rng(5)
    J = {'hips': (0, .90, -.46), 'spine1': (0, .955, -.24), 'spine2': (0, .965, .02), 'chest': (0, .92, .24), 'neck1': (0, .97, .44), 'neck2': (0, 1.08, .60), 'head': (0, 1.19, .74), 'jaw': (0, 1.155, .80), 'tail0': (0, .90, -.60), 'tail1': (0, .80, -.74), 'tail2': (0, .68, -.86), 'tail3': (0, .58, -1.00)}
    PAR = {'hips': None, 'spine1': 'hips', 'spine2': 'spine1', 'chest': 'spine2', 'neck1': 'chest', 'neck2': 'neck1', 'head': 'neck2', 'jaw': 'head', 'tail0': 'hips', 'tail1': 'tail0', 'tail2': 'tail1', 'tail3': 'tail2'}
    for s, k in (('L', 1), ('R', -1)):
        J |= {f'scap.{s}': (.085 * k, .95, .30), f'arm.{s}': (.105 * k, .76, .43), f'fore.{s}': (.115 * k, .57, .27), f'paw.{s}': (.115 * k, .13, .31), f'thigh.{s}': (.085 * k, .86, -.48), f'shin.{s}': (.125 * k, .60, -.33), f'hock.{s}': (.115 * k, .315, -.66), f'pad.{s}': (.115 * k, .06, -.585)}
        PAR |= {f'scap.{s}': 'chest', f'arm.{s}': f'scap.{s}', f'fore.{s}': f'arm.{s}', f'paw.{s}': f'fore.{s}', f'thigh.{s}': 'hips', f'shin.{s}': f'thigh.{s}', f'hock.{s}': f'shin.{s}', f'pad.{s}': f'hock.{s}'}
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0, y=0: ell(q, c, r, t, y)
        d = ell(q, (0, .79, .24), (.118, .225, .25), -.25)                                       # keel
        d = smin(d, C((0, .84, .05), (0, .88, -.34), .108, .070), .07); d = smin(d, C((0, .955, .30), (0, .945, -.44), .062, .064, .8), .05)  # waist, loin
        d = smin(d, E((.055, .86, -.50), (.075, .125, .135), .3), .05); d = smin(d, E((.075, .90, .30), (.052, .155, .085), -.35), .04)       # croup, shoulder blade
        d = smin(d, C((0, .95, .38), (0, 1.12, .66), .098, .062, .82), .06); d = smin(d, C((0, .86, .42), (0, 1.03, .62), .070, .046), .05)   # neck, throat
        # ribs, spine knuckles and hip points stand out of the thin hide
        rib = np.exp(-((q[:, 1] - .80) / .13) ** 2) * np.exp(-((q[:, 2] - .10) / .20) ** 2) * np.clip(q[:, 0] / .07, 0, 1); d = d - .0085 * rib * np.maximum(0, np.sin((q[:, 2] * 1.0 + (q[:, 1] - .8) * .42) * 2 * np.pi / .052)) ** 1.5; sp = np.exp(-(q[:, 0] / .022) ** 2) * (q[:, 1] > .93) * (q[:, 2] < .42); d = d - .012 * sp * (.5 + .5 * np.sin(q[:, 2] * 2 * np.pi / .062)); d = smin(d, E((.062, .965, -.40), (.022, .02, .032)), .03)
        for i in range(3): z0 = .02 - i * .088; d = -smin(-d, ell(q, (.118 - i * .008, .845 + i * .012, z0), (.055, .062, .011), .42), .012)   # wind-slits
        # foreleg
        d = smin(d, C((.085, .95, .32), (.105, .76, .43), .050, .050), .04); d = smin(d, C((.105, .76, .43), (.115, .57, .27), .055, .036), .035); d = smin(d, C((.115, .59, .27), (.115, .36, .295), .037, .024), .025); d = smin(d, C((.115, .36, .295), (.115, .13, .31), .021, .020), .015); d = smin(d, E((.115, .145, .308), (.024, .028, .026)), .015); d = smin(d, C((.115, .13, .31), (.115, .055, .345), .021, .024), .02)
        for t in (-.021, -.007, .007, .021): d = smin(d, C((.115 + t, .050, .345), (.115 + t * 1.6, .022, .415 - abs(t) * .9), .0125, .0120), .007)
        # hind leg: long thigh, bowed gaskin, high hock
        d = smin(d, E((.098, .74, -.43), (.050, .155, .092), .42), .035); d = smin(d, C((.088, .84, -.47), (.125, .60, -.33), .066, .038), .035); d = smin(d, C((.125, .60, -.33), (.115, .315, -.66), .038, .017), .022); d = smin(d, C((.122, .53, -.44), (.118, .43, -.56), .030, .018), .02); d = smin(d, E((.115, .325, -.672), (.017, .034, .022)), .012); d = smin(d, C((.115, .315, -.655), (.115, .065, -.59), .019, .018), .012)
        for t in (-.020, -.007, .007, .020): d = smin(d, C((.115 + t, .050, -.585), (.115 + t * 1.6, .021, -.515 - abs(t) * .9), .0125, .0115), .007)
        d = smin(d, C((0, .90, -.58), (0, .80, -.74), .036, .020), .03); d = smin(d, C((0, .80, -.74), (0, .68, -.86), .020, .015), .02); d = smin(d, C((0, .68, -.86), (0, .58, -1.0), .015, .009), .015)
        # skull: narrow, long, with a hard brow and hollow cheeks
        d = smin(d, E((0, 1.200, .755), (.058, .062, .088), .12), .03); d = smin(d, C((0, 1.198, .80), (0, 1.150, 1.075), .043, .0235, .92), .025); d = smin(d, E((0, 1.158, 1.085), (.021, .019, .021)), .010); d = smin(d, C((.030, 1.228, .79), (.026, 1.205, .85), .014, .010), .012); d = smin(d, C((.045, 1.17, .74), (.040, 1.155, .84), .020, .010), .015)
        d = -smin(-d, ell(q, (.046, 1.205, .835), (.017, .013, .020)), .008); d = -smin(-d, ell(q, (.034, 1.170, .90), (.012, .014, .055)), .014); d = -smin(-d, ell(q, (.011, 1.162, 1.108), (.006, .005, .008)), .003)
        e = C((.040, 1.235, .715), (.072, 1.325, .635), .026, .006); e = np.maximum(e, -C((.052, 1.262, .725), (.080, 1.335, .655), .020, .006)); d = smin(d, e, .012)
        jw = C((.0, 1.125, .80), (0, 1.098, 1.035), .032, .0145, .95); jw = smin(jw, C((.038, 1.150, .76), (.012, 1.108, .95), .016, .010), .012); gap = ell(q, (0, 1.123, .985), (.05, .0105, .125), .10); d = smin(d, jw, .012); d = -smin(-d, gap, .004); return d + .0016 * noise(p, 60, 2) * (q[:, 1] > .1)
    P, F = nets(f, (-.21, -.01, -1.05), (.21, 1.36, 1.13), .0088); j = {k: V(*v) for k, v in J.items()}
    segs = [('hips', J['hips'], J['spine1'], .10), ('spine1', J['spine1'], J['spine2'], .10), ('spine2', J['spine2'], J['chest'], .12), ('chest', J['chest'], J['neck1'], .13), ('chest', (0, .75, .22), (0, .75, .32), .14), ('neck1', J['neck1'], J['neck2'], .08), ('neck2', J['neck2'], J['head'], .06), ('head', J['head'], (0, 1.16, 1.08), .05), ('jaw', (0, 1.115, .86), (0, 1.098, 1.035), .022), ('tail0', J['tail0'], J['tail1'], .03), ('tail1', J['tail1'], J['tail2'], .02), ('tail2', J['tail2'], J['tail3'], .02), ('tail3', J['tail3'], (0, .5, -1.1), .02)] + mirror([('scap.L', (.09, .98, .27), J['arm.L'], .06), ('arm.L', J['arm.L'], J['fore.L'], .05), ('fore.L', J['fore.L'], J['paw.L'], .04), ('paw.L', J['paw.L'], (.115, .02, .41), .03), ('thigh.L', J['thigh.L'], J['shin.L'], .07), ('shin.L', J['shin.L'], J['hock.L'], .04), ('hock.L', J['hock.L'], J['pad.L'], .03), ('pad.L', J['pad.L'], (.115, .02, -.51), .028)])
    bones = list(J); W = skinned(P, bones, PAR, segs, F=F); upper = (P[:, 1] > 1.123 - (P[:, 2] - .985) * .1) & (P[:, 2] > .86); W[upper, bones.index('head')] += W[upper, bones.index('jaw')]; W[upper, bones.index('jaw')] = 0; low = ~upper & (P[:, 2] > .87) & (P[:, 1] < 1.13); W[low] = 0; W[low, bones.index('jaw')] = 1
    slate, pale, dark = lin(0x5a5c5e), lin(0x8d8a80), lin(0x1c1b1c)
    def tint(p, n): t = np.clip((.86 - p[:, 1]) / .22 - n[:, 1] * .3, 0, 1)[:, None] * (p[:, 1] > .5)[:, None]; c = slate * (1 - t) + pale * t; k = np.clip(noise(p, 9, 3) * 1.2 - .1, 0, 1)[:, None]; c = c * (1 - .5 * k); m_ = (np.clip((p[:, 2] - .92) / .1, 0, 1) * (p[:, 1] > 1.0) + np.clip((.35 - p[:, 1]) / .25, 0, .8))[:, None]; m_ = np.clip(m_, 0, .85); sl = sum(np.exp(-(((np.abs(p[:, 0]) - .10) / .04) ** 2 + ((p[:, 1] - .85) / .07) ** 2 + ((p[:, 2] - (.02 - i * .088)) / .014) ** 2)) for i in range(3))[:, None]; return (c * (1 - m_) + dark * m_) * (1 - .9 * np.clip(sl, 0, 1)) + V(.09, .012, .008) * np.clip(sl, 0, 1) * .6
    body = body_mesh(P, F, W, 'hide', tint); T = []
    for s in (1, -1):
        for i, z in enumerate((1.075, 1.045, 1.015, .985, .955, .925)): T += [((s * (.013 + i * .0032), 1.135 + (1.03 - z) * .1, z), (s * .1, -1, .05), .030 if i == 1 else .014, .0042 if i == 1 else .0032, 'head'), ((s * (.010 + i * .0030), 1.112 + (1.03 - z) * .06, z - .014), (s * .1, 1, .05), .026 if i == 0 else .012, .004 if i == 0 else .003, 'jaw')]
        for q, z, y in ((1, .425, .018), (-1, -.505, .018)):
            for t in (-.021, -.007, .007, .021): T.append(((s * .115 + t * 1.6, y, z - abs(t) * .9), (0, -.55, 1), .026, .0042, ('paw.' if q > 0 else 'pad.') + ('L' if s > 0 else 'R')))
    parts = [body] + teeth(T, J); outfit = join(parts); comb = lambda p, n: V(np.sign(p[0]) * .1, -.18 if p[1] < .95 else .22, -1.) if p[1] > .5 else V(0, -.6, -.8); mane = lambda p: np.exp(-((p[2] - .46) / .24) ** 2) * (p[1] > .86); ridge = lambda p: np.exp(-(p[0] / .035) ** 2) * (p[1] > .92)
    hair = fur(None, body, 2100, lambda c, n: ((c[:, 1] > .60) * (c[:, 2] < .80) * (.18 + 1.6 * np.exp(-((c[:, 2] - .48) / .22) ** 2) * (c[:, 1] > .86) + 1.8 * np.exp(-(c[:, 0] / .035) ** 2) * (c[:, 1] > .92)) + 2.2 * (c[:, 2] < -.62) * (c[:, 1] > .5) + .5 * (c[:, 2] < -.38) * (c[:, 1] > .45) * (c[:, 0] ** 2 > .004)) * (1 - .9 * (np.abs(c[:, 2] + .07) < .13) * (np.abs(c[:, 1] - .85) < .07)), comb, lambda p: .055 + .17 * mane(p) + .07 * ridge(p) + (.10 if p[2] < -.62 else 0), lambda p: .015 + .010 * mane(p), lambda p: lin(0x55534f) * (1 - .40 * mane(p)) if p[1] > .8 else lin(0x77736a), rng, 4, .003, .14, (1, 4), .16)
    eyes_ = eyeballs([(.0385, 1.204, .832), (-.0385, 1.204, .832)], .0105, J); eyes_.mat[:, 0] = L['bone']; eyes_.tint[:] = lin(0xd8c46a); outfit = join([outfit, eyes_])
    near = dict(outfit=decimate(outfit, min(1, 19000 / len(outfit.tri))), hair=hair); hf = fur(None, body, 170, lambda c, n: (c[:, 1] > .60) * (c[:, 2] < .75) * (.1 + 2 * np.exp(-((c[:, 2] - .48) / .22) ** 2) * (c[:, 1] > .86)) + 3 * (c[:, 2] < -.62) * (c[:, 1] > .5), comb, lambda p: .07 + .16 * mane(p), lambda p: .05, lambda p: lin(0x404145), rng, 2, .004, .35)
    finish('hound', J, PAR, near, dict(outfit=decimate(outfit, 2600 / len(outfit.tri)), hair=hf), dict(kind='hound', height=1.0, jaw=[0, 1.12, .95]))

# ---------- mire-stag ----------
def stag():
    """The bog grown up around an elk that drowned long before the village: peat hump, bog-oak antlers trailing roots, moss for a beard."""
    clear(); rng = np.random.default_rng(9)
    J = {'hips': (0, 2.42, -1.22), 'spine1': (0, 2.56, -.62), 'spine2': (0, 2.62, .08), 'chest': (0, 2.45, .66), 'neck1': (0, 2.50, 1.16), 'neck2': (0, 2.62, 1.62), 'head': (0, 2.74, 2.02), 'jaw': (0, 2.62, 2.12), 'tail0': (0, 2.36, -1.56), 'tail1': (0, 2.16, -1.70), 'tail2': (0, 1.92, -1.74), 'tail3': (0, 1.70, -1.74)}
    PAR = {'hips': None, 'spine1': 'hips', 'spine2': 'spine1', 'chest': 'spine2', 'neck1': 'chest', 'neck2': 'neck1', 'head': 'neck2', 'jaw': 'head', 'tail0': 'hips', 'tail1': 'tail0', 'tail2': 'tail1', 'tail3': 'tail2'}
    for s, k in (('L', 1), ('R', -1)):
        J |= {f'scap.{s}': (.30 * k, 2.55, .74), f'arm.{s}': (.40 * k, 1.98, 1.06), f'fore.{s}': (.40 * k, 1.60, .66), f'paw.{s}': (.38 * k, .30, .74), f'thigh.{s}': (.28 * k, 2.26, -1.24), f'shin.{s}': (.42 * k, 1.62, -.86), f'hock.{s}': (.38 * k, .98, -1.62), f'pad.{s}': (.38 * k, .20, -1.44)}
        PAR |= {f'scap.{s}': 'chest', f'arm.{s}': f'scap.{s}', f'fore.{s}': f'arm.{s}', f'paw.{s}': f'fore.{s}', f'thigh.{s}': 'hips', f'shin.{s}': f'thigh.{s}', f'hock.{s}': f'shin.{s}', f'pad.{s}': f'hock.{s}'}
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0: ell(q, c, r, t)
        d = E((0, 2.05, .62), (.46, .72, .74), -.18); d = smin(d, C((0, 2.10, .15), (0, 2.18, -.95), .47, .36), .25); d = smin(d, E((0, 2.18, -1.20), (.38, .46, .46), .25), .2); d = smin(d, E((0, 2.74, .52), (.33, .50, .72), .12), .22); d = smin(d, E((0, 2.95, .30), (.22, .28, .44), .2), .15)
        d = smin(d, C((0, 2.42, .95), (0, 2.66, 1.92), .36, .185, .84), .2); d = smin(d, C((0, 2.05, 1.12), (0, 2.42, 1.78), .24, .12), .16)
        d = smin(d, E((.31, 2.28, .84), (.17, .52, .30), -.32), .1); d = smin(d, C((.38, 1.98, 1.00), (.40, 1.58, .68), .20, .135), .1); d = smin(d, C((.40, 1.62, .68), (.39, .98, .70), .140, .080), .07); d = smin(d, E((.39, .95, .72), (.088, .10, .09)), .05); d = smin(d, C((.39, .92, .70), (.38, .30, .72), .062, .058), .04); d = smin(d, E((.38, .30, .735), (.074, .08, .08)), .04); d = smin(d, C((.38, .28, .74), (.38, .14, .82), .064, .070), .04)
        d = smin(d, E((.30, 1.98, -1.10), (.19, .52, .36), .38), .12); d = smin(d, C((.30, 2.16, -1.18), (.42, 1.62, -.88), .24, .145), .1); d = smin(d, C((.42, 1.62, -.88), (.38, .99, -1.60), .140, .070), .07); d = smin(d, C((.41, 1.46, -1.06), (.40, 1.22, -1.36), .11, .062), .06); d = smin(d, E((.38, 1.00, -1.63), (.066, .115, .080)), .04); d = smin(d, C((.38, .96, -1.61), (.38, .22, -1.45), .064, .056), .04); d = smin(d, C((.38, .24, -1.45), (.38, .13, -1.38), .066, .070), .04)
        for z, y in ((.90, .10), (-1.31, .10)):
            for t in (-1, 1): d = smin(d, C((.38 + t * .040, .15, z - .07), (.38 + t * .068, .055, z + .09), .062, .046), .018)
        # head: long, Roman-nosed, heavy lipped
        d = smin(d, E((0, 2.77, 2.03), (.155, .165, .21), .1), .08); d = smin(d, C((0, 2.76, 2.14), (0, 2.50, 2.70), .130, .092, .86), .06); d = smin(d, E((0, 2.475, 2.74), (.098, .085, .105), .35), .05); d = smin(d, C((.085, 2.83, 2.12), (.080, 2.76, 2.28), .042, .030), .03); d = smin(d, C((.115, 2.66, 2.02), (.085, 2.56, 2.36), .055, .035), .05)
        d = -smin(-d, ell(q, (.128, 2.775, 2.235), (.042, .034, .052)), .02); d = -smin(-d, ell(q, (.048, 2.50, 2.835), (.024, .020, .030), .5), .012); d = -smin(-d, ell(q, (.10, 2.60, 2.45), (.030, .035, .14), .4), .035)
        jw = C((0, 2.60, 2.14), (0, 2.385, 2.63), .088, .046, .9); d = smin(d, jw, .03); d = -smin(-d, ell(q, (0, 2.435, 2.60), (.13, .016, .20), .42), .010)
        e = C((.15, 2.84, 1.95), (.44, 2.90, 1.84), .060, .012, None); e = np.maximum(e, -C((.20, 2.875, 2.00), (.44, 2.935, 1.90), .045, .012)); d = smin(d, e, .03); d = smin(d, C((.085, 2.90, 1.98), (.13, 3.00, 1.93), .062, .058), .04)
        d = smin(d, C((0, 2.34, -1.52), (0, 2.12, -1.70), .085, .05), .06); rib = np.exp(-((q[:, 1] - 2.0) / .36) ** 2) * np.exp(-((q[:, 2] - .02) / .5) ** 2) * np.clip(q[:, 0] / .3, 0, 1); d = d - .018 * rib * np.maximum(0, np.sin((q[:, 2] + (q[:, 1] - 2) * .35) * 2 * np.pi / .17)) ** 1.5
        hump = np.clip((q[:, 1] - 2.45) / .4, 0, 1) * (q[:, 2] < 1.5); return d - .035 * hump * noise(p, 7, 1) - .012 * noise(p, 16, 4) * np.clip((q[:, 1] - 1.2) / .6, 0, 1)
    P, F = nets(f, (-.80, -.02, -1.90), (.80, 3.42, 2.95), .027)
    segs = [('hips', J['hips'], J['spine1'], .4), ('spine1', J['spine1'], J['spine2'], .42), ('spine2', J['spine2'], J['chest'], .45), ('chest', J['chest'], J['neck1'], .48), ('chest', (0, 1.8, .6), (0, 1.9, .9), .45), ('neck1', J['neck1'], J['neck2'], .3), ('neck2', J['neck2'], J['head'], .2), ('head', J['head'], (0, 2.52, 2.75), .15), ('jaw', (0, 2.54, 2.28), (0, 2.385, 2.63), .07), ('tail0', J['tail0'], J['tail1'], .08)] + mirror([('scap.L', (.30, 2.6, .66), J['arm.L'], .24), ('arm.L', J['arm.L'], J['fore.L'], .2), ('fore.L', J['fore.L'], J['paw.L'], .13), ('paw.L', J['paw.L'], (.38, .05, .95), .09), ('thigh.L', J['thigh.L'], J['shin.L'], .25), ('shin.L', J['shin.L'], J['hock.L'], .13), ('hock.L', J['hock.L'], J['pad.L'], .09), ('pad.L', J['pad.L'], (.38, .05, -1.25), .09)])
    bones = list(J); W = skinned(P, bones, PAR, segs, F=F); y_ = 2.435 - (P[:, 2] - 2.60) * .45; up = (P[:, 1] > y_) & (P[:, 2] > 2.42); W[up, bones.index('head')] += W[up, bones.index('jaw')]; W[up, bones.index('jaw')] = 0; lo = ~up & (P[:, 2] > 2.44); W[lo] = 0; W[lo, bones.index('jaw')] = 1
    hide, peat, moss, pale = lin(0x40342a), lin(0x1d1611), lin(0x4a5228), lin(0x82766a)
    def tint(p, n): k = np.clip((p[:, 1] - 2.35) / .5 + noise(p, 5, 2) * .5, 0, 1)[:, None] * (p[:, 2] < 1.7)[:, None]; c = hide * (1 - k) + peat * k; m_ = np.clip(noise(p, 6, 7) * 1.5 + n[:, 1] * .9 - .35, 0, 1)[:, None] * np.clip((p[:, 1] - 1.9) / .4, 0, 1)[:, None]; c = c * (1 - m_) + moss * m_; f_ = np.clip((p[:, 2] - 2.12) / .3, 0, 1)[:, None] * .8; c = c * (1 - f_) + pale * f_; l_ = np.clip((1.15 - p[:, 1]) / .5, 0, 1)[:, None] * .75; return (c * (1 - l_) + peat * l_) * (1 + .18 * noise(p, 14, 8))[:, None]
    body = body_mesh(P, F, W, 'hide', tint)
    # peat hide over the hump and flanks swaps to the moss scan where moss grows
    g = np.clip(noise(body.p, 6, 7) * 1.5 + body.n[:, 1] * .9 - .35, 0, 1) * np.clip((body.p[:, 1] - 1.9) / .4, 0, 1) * (body.p[:, 2] < 1.8); fm = g[body.tri].mean(1) > .42; a_ = Mesh(body.p, body.n, body.uv, body.tri[~fm], body.w, body.tint, body.mat); c_ = Mesh(body.p.copy(), body.n, body.uv / REP['hide'] * REP['moss'], body.tri[fm], body.w, body.tint * 1.35, body.mat.copy()); c_.mat[:, 0] = L['moss']
    def trim(m): u = np.unique(m.tri); r = -np.ones(len(m.p), int); r[u] = np.arange(len(u)); return Mesh(m.p[u], m.n[u], m.uv[u], r[m.tri], m.w[u], m.tint[u], m.mat[u])
    a_, c_ = trim(a_), trim(c_); parts = []; roots = []; cards = []
    def branch(pts, r0, r1, n, seg=9, tint_=0x2b211a, layer='bark'):
        c = spline(pts, n); r = np.linspace(r0, r1, n) * (1 + .09 * np.sin(np.arange(n) * 1.9 + rng.uniform(0, 6))); m = tube(c, r, seg); m.p += m.n * (.10 * r0 * noise(m.p, 26, int(rng.integers(99))))[:, None]; return mat(m, layer, tint_, .3).rigid('head', bones), c, r
    for s in (1, -1): # bog oak: a low, wide main beam, tines rising like drowned branches, no two sides alike
        k = 1 if s > 0 else .93; X = lambda x, y, z: V(s * x, y, z); beam = [X(.115, 2.97, 1.94), X(.34, 3.16, 1.80), X(.78 * k, 3.30, 1.62), X(1.22 * k, 3.58, 1.62), X(1.52 * k, 3.98, 1.80), X(1.55 * k, 4.32 * (1 if s > 0 else .97), 2.04)]; m, c, r = branch(beam, .088, .020, 44, 12); parts.append(m); tips = [c[-1]]
        for t, d, l_ in ((.10, (.10, .34, 1.0), .62), (.24, (.05, 1., .42), .52), (.42, (.12, 1, -.12), .86), (.56, (.25, .82, .75), .74), (.70, (.55, .85, -.45), .66), (.84, (.75, .55, .2), .42)):
            i = int(t * 43); d = V(*d) * [s, 1, 1]; d /= np.linalg.norm(d); l_ *= rng.uniform(.85, 1.12); side = np.cross(d, V(0, 0, 1)); q, cc, rr = branch([c[i] - d * .02, c[i] + d * l_ * .35 + side * rng.uniform(-.07, .07), c[i] + d * l_ * .7 + V(0, .06, 0) + side * rng.uniform(-.08, .08), c[i] + d * l_ + V(0, .13, .02)], r[i] * .72, .011, 16, 8); parts.append(q); tips.append(cc[-1])
            if t > .3: j_ = 9; e = V(d[0] * .3 + s * .6, .7, -d[2] + rng.uniform(-.4, .4)); e /= np.linalg.norm(e); q, cc, rr = branch([cc[j_], cc[j_] + e * .15, cc[j_] + e * .30 + V(0, .05, 0)], rr[j_] * .7, .008, 8, 6); parts.append(q)
        for _ in range(26): # roots hang where the beam runs low
            i = int(rng.uniform(5, 40)); o = c[i] - V(0, r[i] * .8, 0); l_ = rng.uniform(.22, .95) * (1 if i < 34 else .5); sw = rng.normal(0, .10, 2); n_ = 7; q = spline([o, o + V(sw[0] * .4, -l_ * .4, sw[1] * .4), o + V(sw[0], -l_ * .75, sw[1]), o + V(sw[0] * .7, -l_, sw[1] * 1.3)], n_); roots.append(mat(tube(q, np.linspace(rng.uniform(.006, .014), .0025, n_), 5), 'bark', 0x3a2c20, .2).rigid('head', bones))
        for _ in range(90): i = int(rng.uniform(3, 43)); o = c[i] + V(rng.uniform(-1, 1) * r[i] * .7, -r[i] * .55, rng.uniform(-1, 1) * r[i] * .7); l_ = rng.uniform(.10, .42); q = spline([o, o + V(0, -l_ * .5, 0) + rng.normal(0, .02, 3), o + V(0, -l_, 0) + rng.normal(0, .03, 3)], 4); cd = card(q, np.tile(V(rng.normal(), .2, rng.normal()), (4, 1)), .07, .03, int(rng.integers(0, 4))); cd.tint[:] = moss * rng.uniform(.5, 1.5); cards.append(cd.rigid('head', bones))
    # roots gripping the shoulders and dragging from the belly
    bt = tree([body]); kdw = lambda p: body.w[np.argmin(((body.p - p) ** 2).sum(1))]
    for _ in range(30):
        s = rng.choice([-1, 1]); z = rng.uniform(-.9, 1.1); q = []
        for t in np.linspace(0, 1, 11): a = rng.uniform(-.02, .02) + t * 1.75; y = 2.95 - .95 * (1 - math.cos(a)) * .9; h = bt.ray_cast(Vector((s * 1.2, y - .15, z + .22 * math.sin(t * 4 + z * 3))), Vector((-s, 0, 0)), 1.2); q.append(np.array(h[0]) + V(s * .012, 0, 0) if h[0] is not None else None)
        q = [x for x in q if x is not None]
        if len(q) < 5: continue
        e = q[-1]; q += [e + V(s * .03, -.20, 0), e + V(s * .02, -.42 - rng.uniform(0, .4), rng.uniform(-.1, .1))]; c = spline(q, 22); m = tube(c, np.linspace(rng.uniform(.018, .034), .004, 22), 6); m.p += m.n * (.004 * noise(m.p, 40, 3))[:, None]; m.w = np.array([kdw(x) for x in c])[np.argmin(((m.p[:, None] - c[None]) ** 2).sum(-1), 1)]; roots.append(mat(m, 'bark', 0x33271d, .3))
    # split hooves
    outfit = join([a_, c_] + parts + roots); hf_ = outfit.p[:, 1] < .115; outfit.tint[hf_] = lin(0x14110f); outfit.mat[hf_, 0] = L['hide']
    ey = eyeballs([(.112, 2.775, 2.228), (-.112, 2.775, 2.228)], .031, J); ey.mat[:, 0] = L['bone']; ey.tint[:] = lin(0xcfd6c6)
    down = lambda p, n: V(n[0] * .4, -1., -.35); beard = lambda p: np.exp(-((p[2] - 1.45) / .5) ** 2) * (p[1] < 2.5); L_ = lambda p: .22 + .60 * beard(p) + (.26 if p[1] < 1.95 and p[2] > -.9 else 0); clr = lambda p: (moss * .9 if rng.random() < .45 else lin(0x2a2018)) * 1.1
    kp = lambda c, n: (c[:, 1] > 1.45) * (c[:, 2] < 1.98) * (.45 + 1.7 * np.exp(-((c[:, 2] - 1.45) / .45) ** 2) * (n[:, 1] < .2) + 1.4 * (c[:, 1] < 1.9) * (np.abs(c[:, 2]) < 1.0) + .8 * (c[:, 1] > 2.7)); hair = join([fur(None, body, 1500, kp, down, L_, lambda p: .085, clr, rng, 4, .02, .18, (1, 4), .5)] + cards)
    near = dict(outfit=join([decimate(outfit, 30000 / len(outfit.tri)), ey]), hair=hair); core = join([a_, c_]); far_o = join([decimate(core, 3200 / len(core.tri)), decimate(join(parts), .16)] + [decimate(x, .3) for x in roots[::4]]); far = dict(outfit=far_o, hair=fur(None, body, 230, kp, down, lambda p: L_(p) * 1.1, lambda p: .22, clr, rng, 2, .02, .28, (0, 4), .35))
    finish('stag', J, PAR, near, far, dict(kind='stag', height=3.3, jaw=[0, 2.45, 2.6]))

# ---------- husk ----------
def husk():
    """The drowned, bound for burial in reed matting that the fen has begun to unpick."""
    clear(); rng = np.random.default_rng(21); b = Body(tall=1.78, sex=.8, age=.80, muscle=.36, weight=.02, height=.5, race=(.2, .2, .6), detail={k: v for k, v in {'cheek/?-cheek-volume-decr': 1, 'cheek/?-cheek-inner-decr': 1, 'cheek/?-cheek-bones-incr': .8, 'eyes/?-eye-eyefold-down': .6, 'neck/neck-scale-horiz-decr': .6, 'mouth/mouth-scale-horiz-incr': .5, 'mouth/mouth-scale-vert-decr': .4, 'head/head-age-incr': .5, 'stomach/stomach-tone-incr': .5}.items() if os.path.exists(f"{MH}targets/{k.replace('?', 'l', 1)}.target")})
    J = b.joint; ny = J['neck'][1]; waist = J['spine1'][1]; hipy, knee = J['thigh.L'][1], J['calf.L'][1]; cz = J['spine1'][2]; parts = []
    sk = skin(b, lambda v, W: np.ones(len(v), bool), True); sk.tint[:] = 1
    REED, REED2, WET, LIN_ = 0x8a7b4a, 0x6a6a3c, 0x3d3a22, 0x7c745c; A = [i for i, x in enumerate(BONES) if 'arm' in x or x[:5] == 'twist' or x[:4] == 'hand' or x[0] == 'f' and x[1].isdigit()]; tb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, A].sum(1).max() < .4])
    # matting: long reeds laid down the trunk, held by twisted cords, ends splayed
    lashes = [waist + .30, waist + .17, waist + .02, hipy - .04]
    prof = {}
    def wall(y): 
        k = round(y, 2)
        if k not in prof: prof[k] = outline(tb, k, 72, (0, cz), .5, 30)[1]
        return prof[k]
    for i in range(150):
        a = rng.uniform(0, 2 * np.pi); y0 = waist + rng.uniform(.26, .42) - .05 * math.cos(a); y1 = hipy - rng.uniform(.02, .34); lay = rng.uniform(.006, .024); q = []; dr = rng.uniform(-.25, .25); n = 11
        for t in np.linspace(0, 1, n):
            y = y0 + (y1 - y0) * t; an = a + dr * t; r = np.interp(an % (2 * np.pi), np.linspace(0, 2 * np.pi, 73), np.r_[wall(max(y, hipy - .12)), wall(max(y, hipy - .12))[0]]) + lay; bulge = min(abs(y - l_) for l_ in lashes); r += .020 * min(1, bulge / .06) + max(0, hipy - .04 - y) * .22 + max(0, y - lashes[0]) * .30; q.append([math.sin(an) * r, y, math.cos(an) * r + cz])
        m = tube(np.array(q), rng.uniform(.0045, .0085) * np.r_[np.linspace(.7, 1, 3), np.ones(n - 5), [.8, .4]], 5, squash=.6); c = lin([REED, REED2, WET][rng.choice(3, p=[.5, .3, .2])]) * rng.uniform(.6, 1.2); m.w = b.weights(m.p); low = np.clip((hipy + .02 - m.p[:, 1]) / .3, 0, 1)[:, None]; hW = np.zeros(len(BONES)); hW[B('hips')[0]] = 1; m.w = m.w * (1 - .6 * low) + hW * .6 * low; mat(m, 'wood', 0xffffff, .4); m.tint[:] = c; parts.append(m)
    base_ = join(parts); wb = BVHTree.FromPolygons([Vector(p) for p in np.vstack([base_.p, b.v])], base_.tri.tolist() + [[i + len(base_.p) for i in q] for q in b.body if b.w[q][:, A].sum(1).max() < .4])
    for l_ in lashes:
        for k in range(2): a = np.linspace(0, 2 * np.pi, 61); _, r = outline(wb, l_ + k * .017 + .010 * np.sin(a[:-1] + l_ * 9), 60, (0, cz), .5, 12); r = np.r_[r, r[0]] + .004; m = tube(np.stack([np.sin(a) * r, l_ + k * .017 + .010 * np.sin(a + l_ * 9), np.cos(a) * r + cz], 1), .0075, 7, cap=False); m.w = b.weights(m.p); parts.append(mat(m, 'boucle', 0x4e4430, .5))
    # a burial basket woven over the brow and eyes, broken open at the mouth
    sc = Scalp(b); lim = lambda y: 8 - 34 * np.clip((abs(y) - 50) / 60, 0, 1)
    for k in range(40): y = k * 9 - 180 + rng.normal(0, 1.4); e1 = lim(y) - rng.uniform(0, 14); q = [sc.hit(sc.dir(y + (1 if k % 2 else -1) * 2 * math.sin(e), e)) + sc.dir(y, e) * (.016 + .004 * math.sin(e * .9 + k * 3.14)) for e in np.linspace(86, e1, 12)]; m = tube(np.array(q), .0052, 5, squash=.6); mat(m, 'wood', 0xffffff, .4); m.tint[:] = lin(REED if k % 3 else WET) * rng.uniform(.55, 1.1); parts.append(m.rigid('head', BONES))
    for i, e in enumerate(np.linspace(74, -22, 19)):
        ys = np.arange(-180, 181, 6.); ok = np.array([e > lim(y) - 2 for y in ys]); run = []
        for y, o in list(zip(ys, ok)) + [(0, False)]:
            if o: run.append(sc.hit(sc.dir(y, e + 1.5 * math.sin(y * .1 + i))) + sc.dir(y, e) * (.018 + .0045 * math.cos(y / 9 * np.pi + i * np.pi)))
            elif len(run) > 3: m = tube(np.array(run), .0050, 5, squash=.7, cap=False); mat(m, 'wood', 0xffffff, .4); m.tint[:] = lin([REED, REED2, WET][i % 3]) * rng.uniform(.6, 1.1); parts.append(m.rigid('head', BONES)); run = []
            else: run = []
    # sheaf of standing reeds broken off behind the shoulders
    for i in range(46):
        o = V(rng.normal(0, .075), waist + .30 + rng.uniform(-.08, .08), J['chest'][2] - .115 - rng.uniform(0, .03)); d = V(o[0] * 2.2 + rng.normal(0, .10), 1, -.42 + rng.normal(0, .10)); d /= np.linalg.norm(d); l_ = rng.uniform(.25, .78); q = spline([o - d * .28, o, o + d * l_ * .5, o + d * l_ + V(rng.normal(0, .05), -.05 * l_, -.08 * l_)], 8); m = tube(q, rng.uniform(.004, .0075) * np.r_[np.ones(6), [.8, .3]], 5); mat(m, 'wood', 0xffffff, .3); m.tint[:] = lin([REED, REED2, WET][rng.integers(3)]) * rng.uniform(.6, 1.2); parts.append(m.rigid('chest', BONES))
        if rng.random() < .22: e = q[-1]; h = spline([e - d * .01, e + d * .05, e + d * .11], 6); m = tube(h, .013 * V(.4, .95, 1, 1, .9, .3), 7); parts.append(mat(m, 'fleece', 0x3b2a1c, .3).rigid('chest', BONES))
    # rotten linen round the limbs
    def wrap_(s, a, c, t0, t1, turns, tint):
        p, q = J[f'{a}.{s}'], J[f'{c}.{s}']; d = q - p; ln = np.linalg.norm(d); d /= ln; x = np.cross(d, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(d, x); P, N = [], []
        for k in np.linspace(0, 1, int(turns * 16)): an = k * turns * 2 * np.pi; o = p + d * ln * (t0 + (t1 - t0) * k); n = x * math.cos(an) + y * math.sin(an); h = b.bvh.ray_cast(Vector(o + n * .2), Vector(-n), .2); P.append(o + n * (.2 - h[3] + .006 + .003 * math.sin(k * 40) if h[0] else .06)); N.append(n)
        P = np.array(P); P = np.vstack([P, P[-1] + V(.01, -.06, -.01), P[-1] + V(.015, -.15, .0)]); N += [N[-1]] * 2; m = strap(smooth(P, np.array([[i, i + 1] for i in range(len(P) - 1)]), 2), np.array(N), .036, .003); m.w = b.weights(m.p); parts.append(mat(m, 'linen', tint, .9))
    for s in 'LR': wrap_(s, 'forearm', 'hand', .15, .92, 5 if s == 'L' else 3.4, LIN_); wrap_(s, 'calf', 'foot', .20, .88, 5.5 if s == 'R' else 3, 0x665f4a)
    wrap_('L', 'upperarm', 'forearm', .45, .9, 2.4, LIN_)
    for s in 'LR':
        for i in range(1, 6): p, q = J[f'f{i}2.{s}'], J[f'f{i}3.{s}']; d = q - p; d /= np.linalg.norm(d); o = q + d * .016; parts.append(mat(tube(spline([o, o + d * .022, o + d * .046 + V(0, -.012, 0)], 6), .0058 * V(1, 1, .9, .7, .45, .08), 6), 'bone', 0x4a4032, .8).rigid(f'f{i}3.{s}', BONES))
    hp = []
    for i in range(130): # weed trailing from the binding
        a = rng.uniform(0, 2 * np.pi); y = lashes[rng.integers(4)] if rng.random() < .75 else ny - .02; r = outline(wb, y, 60, (0, cz), .5, 8)[1][int(a / (2 * np.pi) * 60) % 60] if i % 1 == 0 else .15; o = V(math.sin(a) * (r + .006), y, math.cos(a) * (r + .006) + cz); l_ = rng.uniform(.10, .42); q = spline([o, o + V(math.sin(a) * .02, -l_ * .5, math.cos(a) * .02), o + V(math.sin(a) * .03, -l_, math.cos(a) * .03) + rng.normal(0, .02, 3)], 5); cd = card(q, np.tile(V(math.sin(a), .2, math.cos(a)), (5, 1)), .045, .02, int(rng.integers(0, 4))); cd.tint[:] = lin(0x2f3a1c) * rng.uniform(.5, 1.4); cd.w = np.tile(b.weights(o[None])[0], (len(cd.p), 1)); hp.append(cd)
    for i in range(110): y = rng.uniform(70, 290); e = lim((y + 180) % 360 - 180) + rng.uniform(-12, 6); o = sc.hit(sc.dir(y, e), .004); l_ = rng.uniform(.14, .34); q = spline([o, o + sc.dir(y, 0) * .03 + V(0, -l_ * .4, 0), o + sc.dir(y, 0) * .035 + V(0, -l_, 0)], 6); cd = card(q, np.tile(sc.dir(y, 10), (6, 1)), .032, .014, int(rng.integers(0, 4))); cd.tint[:] = lin(0x1f2016) * rng.uniform(.6, 1.6); hp.append(cd.rigid('head', BONES))
    outfit = join(parts); hair = join(hp); JT = {k: J[k] for k in BONES}; skf = skin(b, lambda v, W: np.ones(len(v), bool), False); skf.tint[:] = 1
    ey = eyes(b); near = dict(skin=decimate(sk, .30), eyes=decimate(ey, .4), outfit=decimate(outfit, 22000 / len(outfit.tri)), hair=hair); far = dict(skin=decimate(skf, 2300 / len(skf.tri)), outfit=decimate(join(parts[:150:3] + parts[158:]), .10), hair=decimate(join(hp[::3]), .5)); finish('husk', JT, PARENT, near, far, dict(kind='husk', height=1.78))
if __name__ == '__main__':
    for n in [a for a in sys.argv[1:]] or ['hound', 'stag', 'husk']: print(n, flush=True); globals()[n]()
