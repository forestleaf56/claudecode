"""Garments, hair and gear built on a Body. Layers follow actor-textures.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actor_lib import *
L = {n: i for i, n in enumerate(['linen', 'wool', 'boucle', 'leather', 'hide', 'quilt', 'iron', 'brass', 'wood', 'bark', 'moss', 'fleece', 'waxed', 'bone', 'pores', 'twill', 'shield', 'slate'])}
# Repeats per metre for each layer.
REP = dict(linen=5, wool=4, boucle=5, leather=3, hide=4, quilt=4.2, iron=3, brass=6, wood=2.6, bark=1.6, moss=2.5, fleece=4, waxed=2.4, bone=4, pores=40, twill=7, shield=1, slate=1)
def mat(m, layer, tint, wear=0.0, extra=0.0): return dress(m, L[layer], tint, wear, extra, REP[layer])
def B(*n): return [BONES.index(x) for x in n]
def edges_of(f): e = np.array([(q[i], q[(i + 1) % len(q)]) for q in f for i in range(len(q))]); return np.unique(np.sort(e, 1), axis=0)
def smooth(v, e, k=1, lam=0.5, hold=None):
    for _ in range(k):
        a = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(a, e[:, 0], v[e[:, 1]]); np.add.at(a, e[:, 1], v[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1)
        d = (a / np.maximum(c, 1).reshape((-1,) + (1,) * (v.ndim - 1)) - v) * lam
        if hold is not None: d *= (1 - hold).reshape((-1,) + (1,) * (v.ndim - 1))
        v = v + d
    return v
def push(v, bvh, off):
    off = np.broadcast_to(off, (len(v),)); out = v.copy()
    for i, p in enumerate(v):
        l, n, _, d = bvh.find_nearest(Vector(p))
        if l is None: continue
        s = (Vector(p) - l).dot(n)
        if d < 0.12 and s < off[i]: out[i] = np.array(l + n * float(off[i]))
    return out
def compact(v, f):
    u = np.unique([i for q in f for i in q]); m = -np.ones(len(v), int); m[u] = np.arange(len(u)); return v[u], [[int(m[i]) for i in q] for q in f], u
def shell(b, keep, off=0.012, it=14, sub=1, lam=0.6):
    """Taut fabric over a region of the body: bridge the hollows, keep clear of the skin. keep(points, weights) -> bool per vertex."""
    ok = keep(b.v, b.w); f = [q for q in b.body if ok[q].all()]; v, f, u = compact(b.v, f); e = edges_of(f); o = off(v, b.w[u]) if callable(off) else off; v = push(v, b.bvh, o)
    ec = {}
    for q in f:
        for i in range(len(q)): k = tuple(sorted((q[i], q[(i + 1) % len(q)]))); ec[k] = ec.get(k, 0) + 1
    rim = np.zeros(len(v)); rim[np.unique([i for k, c in ec.items() if c == 1 for i in k])] = 0.6
    for _ in range(it): v = push(smooth(v, e, 1, lam, rim), b.bvh, o)
    return v, f
def bridge(b, v, f, lo, hi, off, conv=60):
    """Pull a torso garment out to a smooth convex outline between two heights."""
    A = [i for i, n in enumerate(BONES) if 'arm' in n or n[:5] in ('twist', 'clavi') or n[:4] == 'hand' or n[0] == 'f' and n[1].isdigit()]; tb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, A].sum(1).max() < .45]); ys = np.linspace(lo - .04, hi + .06, 26); cz = b.joint['spine2'][2]; T = []
    for y in ys: a, r = outline(tb, y, 72, (0, cz), .5, conv); T.append(r)
    T = np.array(T)
    for _ in range(4): T[1:-1] = np.maximum(T[1:-1], (T[2:] + T[:-2]) / 2) * .5 + T[1:-1] * .5
    W = b.weights(v)[:, A].sum(1); th = np.arctan2(v[:, 0], v[:, 2] - cz) % (2 * np.pi); i = np.clip((v[:, 1] - ys[0]) / (ys[1] - ys[0]), 0, 24.999); j = th / (2 * np.pi) * 72; i0, j0 = i.astype(int), j.astype(int) % 72; fi, fj = i - i0, j - j.astype(int); g = lambda a, c: T[a, c % 72]
    R = (g(i0, j0) * (1 - fj) + g(i0, j0 + 1) * fj) * (1 - fi) + (g(i0 + 1, j0) * (1 - fj) + g(i0 + 1, j0 + 1) * fj) * fi + off; k = np.clip((hi + .03 - v[:, 1]) / .06, 0, 1) * np.clip((v[:, 1] - lo + .04) / .04, 0, 1) * np.clip(1 - W * 3, 0, 1); rad = np.hypot(v[:, 0], v[:, 2] - cz); s = 1 + (np.maximum(R / rad, 1) - 1) * k; v = v.copy(); v[:, 0] *= s; v[:, 2] = cz + (v[:, 2] - cz) * s; return smooth(v, edges_of(f), 3, .5, np.clip(W * 4, 0, 1))
def torso_uv(b, v, f, arms=True):
    """Metric uv: around the spine for the body, around the limb for sleeves."""
    W = b.weights(v); out = []; cz = b.joint['spine2'][2]
    A = {s: (b.joint[f'upperarm.{s}'], b.joint[f'hand.{s}']) for s in 'LR'}
    for q in f:
        p = v[q]; c = p.mean(0); w = W[q].mean(0); s = 'L' if c[0] > 0 else 'R'
        if arms and w[B(f'upperarm.{s}', f'forearm.{s}', f'twist.{s}', f'hand.{s}')].sum() > 0.5:
            a, h = A[s]; d = (h - a) / np.linalg.norm(h - a); x = np.cross([0, 0, 1.], d); x /= np.linalg.norm(x); y = np.cross(d, x); r = p - a; t = np.arctan2(r @ y, r @ x); t0 = np.arctan2((c - a) @ y, (c - a) @ x); t = t0 + (t - t0 + np.pi) % (2 * np.pi) - np.pi; out.append(np.stack([t * 0.062, r @ d], 1))
        else:
            t = np.arctan2(p[:, 0], p[:, 2] - cz); t0 = np.arctan2(c[0], c[2] - cz); t = t0 + (t - t0 + np.pi) % (2 * np.pi) - np.pi; out.append(np.stack([t * 0.145, p[:, 1]], 1))
    return out
_sim = 0
def drape(v, f, uv, pin, colliders, frames=26, grow=0.04, mass=0.35, stiff=18, bend=1.2, gravity=1.0, selfc=False, gap=0.004, wind=None):
    """Cloth solve in Blender. grow is extra cloth, which is what makes real folds; pin is 0..1 per vertex."""
    sc = bpy.context.scene; sc.gravity = (0, -9.81 * gravity, 0); sc.frame_start = 1; sc.frame_end = frames; cs = []
    for cv, cf in colliders:
        o = obj_from(cv, cf, name='col'); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.thickness_inner = 0.02; o.collision.cloth_friction = 12; o.collision.damping = 0.6; cs.append(o)
    ob = obj_from(v, f, uv); g = ob.vertex_groups.new(name='pin')
    for i, w in enumerate(pin):
        if w > 0.001: g.add([i], float(w), 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * 0.4; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 12; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.shrink_min = -grow
    c = m.collision_settings; c.use_collision = True; c.distance_min = gap; c.collision_quality = 3; c.use_self_collision = selfc; c.self_distance_min = 0.004
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for k in range(1, frames + 1): sc.frame_set(k)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = np.empty(len(e.data.vertices) * 3); e.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3).copy()
    for o in cs + [ob]: bpy.data.objects.remove(o)
    sc.frame_set(1); d = np.linalg.norm(a - v, axis=1); print(f'    drape {len(v)} verts, moved mean {d.mean()*100:.1f} max {d.max()*100:.1f} cm'); return a
def subdivide(v, f, uv, k=1):
    ob = obj_from(v, f, uv); apply(ob, ('SUBSURF', dict(levels=k, uv_smooth='PRESERVE_BOUNDARIES', boundary_smooth='PRESERVE_CORNERS'))); me = ob.data
    fv = [list(p.vertices) for p in me.polygons]; u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].uv.foreach_get('vector', u); u = u.reshape(-1, 2); fu, n = [], 0
    for q in fv: fu.append(u[n:n + len(q)]); n += len(q)
    r = verts(ob); bpy.data.objects.remove(ob); return r, fv, fu
def cloth(b, v, f, uv, hem=0.012, thick=0.004, w=None, smoothw=6):
    """Close open edges with a turned hem, then make a skinned Mesh."""
    e = {}; W = b.weights(v) if w is None else w; ed = edges_of(f)
    W = smooth(W, ed, smoothw, 0.5); W /= W.sum(1, keepdims=True)
    for k_, q in enumerate(f):
        for i in range(len(q)): a, c = q[i], q[(i + 1) % len(q)]; e.setdefault((min(a, c), max(a, c)), []).append((a, c, k_, i))
    rim4 = [x[0] for x in e.values() if len(x) == 1]; rim = [x[:2] for x in rim4]
    ob = obj_from(v, f); n = np.empty(len(v) * 3); ob.data.vertices.foreach_get('normal', n); n = n.reshape(-1, 3); bpy.data.objects.remove(ob)
    if hem and rim:
        ids = sorted({i for r in rim for i in r}); ix = {i: k for k, i in enumerate(ids)}; nb = {}
        inr = set(ids); acc = {i: [] for i in ids}
        for a, c in ed:
            if a in inr and c not in inr: acc[a].append(v[c] - v[a])
            if c in inr and a not in inr: acc[c].append(v[a] - v[c])
        d = np.array([np.mean(acc[i], 0) if acc[i] else -n[i] * .01 for i in ids]); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; R = v[ids]; N = n[ids]; k0 = len(v)
        v = np.vstack([v, R - N * thick - d * 0.001, R - N * thick * 1.3 + d * hem]); W = np.vstack([W, W[ids], W[ids]]); f = [list(q) for q in f]; uv = [np.asarray(u) for u in uv]; k = len(ids)
        for a, c, k_, i_ in rim4:
            A, C = ix[a], ix[c]; U = uv[k_]; ua, uc = U[i_], U[(i_ + 1) % len(U)]; di = U.mean(0) - (ua + uc) / 2; di = di / (np.linalg.norm(di) + 1e-9); f += [[c, a, k0 + A, k0 + C], [k0 + C, k0 + A, k0 + k + A, k0 + k + C]]; uv += [np.array([uc, ua, ua - di * thick, uc - di * thick]), np.array([uc, ua, ua + di * hem, uc + di * hem])]
    ob = obj_from(v, f, uv); ob.data.set_sharp_from_angle(angle=1.1); m = extract(ob); bpy.data.objects.remove(ob); m.w = W[m.vi]; return m

# ---------- radial helpers ----------
def outline(bvh, y, n=72, c=(0, 0), rmax=0.6, conv=4, ignore=None):
    """Outer radius around a vertical axis at height y (scalar or per angle), smoothed so straps bridge hollows. Angle 0 is front, + is her left."""
    a = np.arange(n) * 2 * np.pi / n; y = np.broadcast_to(y, (n,)); r = np.zeros(n)
    for i, t in enumerate(a):
        d = Vector((math.sin(t), 0, math.cos(t))); o = Vector((c[0], float(y[i]), c[1])) + d * rmax; h = bvh.ray_cast(o, -d, rmax); r[i] = rmax - h[3] if h[0] is not None else 0
    bad = r <= 0
    if bad.any() and not bad.all(): r[bad] = np.interp(np.nonzero(bad)[0], np.nonzero(~bad)[0], r[~bad], period=n)
    for _ in range(conv): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2 * 0.999)
    for _ in range(2): r = r * .5 + (np.roll(r, 1) + np.roll(r, -1)) * .25
    return a, r
def strap(path, nor, width, thick, bevel=0.3):
    """Flat band along a path; nor points away from the body."""
    p = np.asarray(path, float); closed = np.linalg.norm(p[0] - p[-1]) < 1e-6; t = np.gradient(p, axis=0)
    if closed: t[0] = t[-1] = p[1] - p[-2]
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; n = nor - t * (nor * t).sum(1, keepdims=True); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; s = np.cross(t, n); w, h = width / 2, thick; e = min(w, h) * bevel
    pr = np.array([[-w, 0], [-w, h - e], [-w + e, h], [w - e, h], [w, h - e], [w, 0]]); k = len(pr); ring = p[:, None] + pr[None, :, :1] * s[:, None] + pr[None, :, 1:] * n[:, None]; Ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    f, uv = [], []; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]
    for i in range(len(p) - 1):
        for j in range(k - 1): f.append([i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j]); uv.append(np.array([[per[j], Ls[i]], [per[j + 1], Ls[i]], [per[j + 1], Ls[i + 1]], [per[j], Ls[i + 1]]]))
    if not closed: f += [list(range(k))[::-1], [(len(p) - 1) * k + j for j in range(k)]]; uv += [pr[::-1], pr]
    m = solid(ring.reshape(-1, 3), f, uv, angle=0.7)
    mid = m.p - np.repeat(p, 1, 0)[np.argmin(((m.p[:, None] - p[None]) ** 2).sum(-1), 1)]
    if (m.n * mid).sum(1).mean() < 0: m.n = -m.n; m.tri = m.tri[:, ::-1]
    return m
def belt(b, bvh, y, width, thick=0.004, off=0.003, tilt=0.0, roll=0.0, conv=20, n=72):
    """Belt around the waist, tilted sideways (tilt) or front to back (roll), skinned as the cloth below it."""
    a = np.arange(n) * 2 * np.pi / n; yy = y + np.sin(a) * tilt + np.cos(a) * roll; c = (0, b.joint['spine1'][2]); _, r = outline(bvh, yy, n, c, conv=conv); r = r + off; p = np.stack([np.sin(a) * r, yy, np.cos(a) * r + c[1]], 1); no = np.stack([np.sin(a), a * 0, np.cos(a)], 1)
    m = strap(np.vstack([p, p[:1]]), np.vstack([no, no[:1]]), width, thick); m.w = b.weights(m.p); lock = np.zeros(len(BONES)); lock[B('hips')[0]] = .55; lock[B('spine1')[0]] = .45; m.w = m.w * .15 + lock * .85; return m, lambda ang: (np.array([np.interp(ang % (2 * np.pi), np.r_[a, 2 * np.pi], np.r_[p[:, k], p[0, k]]) for k in range(3)]), np.array([math.sin(ang), 0, math.cos(ang)]))
def place(m, pos, out, up=(0, 1, 0), s=1.0):
    """Orient a part modelled facing +Z, Y up, at a surface point."""
    z = np.array(out, float); z /= np.linalg.norm(z); x = np.cross(up, z); x /= np.linalg.norm(x); y = np.cross(z, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x * s, y * s, z * s, pos; return m.move(M)
def box(w, h, d, bevel=0.003, taper=0.0):
    x, y, z = w / 2, h / 2, d / 2; t = 1 - taper; v = [(-x * t, y, -z), (x * t, y, -z), (x, -y, -z), (-x, -y, -z), (-x * t, y, z), (x * t, y, z), (x, -y, z), (-x, -y, z)]; f = [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [6, 7, 3, 2], [5, 6, 2, 1], [7, 4, 0, 3]]; v = np.array(v, float)
    uv = [np.stack([(v[q] @ e1), (v[q] @ e2)], 1) for q, (e1, e2) in zip(f, [((1, 0, 0), (0, 1, 0))] * 2 + [((1, 0, 0), (0, 0, 1))] * 2 + [((0, 0, 1), (0, 1, 0))] * 2) for e1, e2 in [(np.array(e1, float), np.array(e2, float))]]
    m = solid(v, f, uv, bevel)
    if (m.n * m.p).sum(1).mean() < 0: m.n, m.tri = -m.n, m.tri[:, ::-1]
    return m
def lathe(prof, seg=24, squash=1.0):
    """Profile of (radius, y) revolved around Y."""
    p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, seg + 1); v = np.stack([p[:, None, 0] * np.cos(a), np.repeat(p[:, 1:2], seg + 1, 1), p[:, None, 0] * np.sin(a) * squash], -1).reshape(-1, 3); f, uv = [], []; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; R = p[:, 0].max()
    w = lambda j: j % seg
    k = seg + 1; vv = v.reshape(len(p), k, 3)[:, :-1].reshape(-1, 3)
    for i in range(len(p) - 1):
        for j in range(seg): f.append([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + w(j + 1), i * seg + w(j + 1)]); uv.append(np.array([[a[j] * R, s[i]], [a[j] * R, s[i + 1]], [a[j + 1] * R, s[i + 1]], [a[j + 1] * R, s[i]]]))
    m = solid(vv, f, uv, angle=0.7); c = np.array([0, p[:, 1].mean(), 0]); d = m.p - c; g = (np.cross(m.p[m.tri[:, 1]] - m.p[m.tri[:, 0]], m.p[m.tri[:, 2]] - m.p[m.tri[:, 0]]) * d[m.tri[:, 0]]).sum()
    if g < 0: m.n, m.tri = -m.n, m.tri[:, ::-1]
    return m
def buckle(w, h, r=0.0022):
    c = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; P = []
    for i in range(4):
        a, d = np.array(c[i]), np.array(c[(i + 1) % 4]); P += [a * .86 + d * .14, a * .5 + d * .5, a * .14 + d * .86]
    P = np.array([[x, y, 0] for x, y in P + P[:1]]); fr = tube(P, r, 8, squash=.8, cap=False); pr = tube(np.array([[-w / 2, 0, .001], [0, 0, .004], [w / 2 + .002, 0, .003]]), r * .8, 6); return join([fr, pr])
def pouch(w=0.09, h=0.1, d=0.045):
    b_ = box(w, h, d, .012, .08); fl = box(w * 1.06, h * .5, .006, .0025); fl.p[:, 1] += h * .27; fl.p[:, 2] += d / 2 + .003; top = box(w * 1.04, .006, d * 1.05, .002); top.p[:, 1] += h / 2 + .001
    st = lathe([(0, .004), (.005, .003), (.006, 0)], 10); st.p = st.p[:, [0, 2, 1]]; st.n = st.n[:, [0, 2, 1]]; st.tri = st.tri[:, ::-1]; st.p += [0, h * .08, d / 2 + .006]; return b_, join([fl, top]), st

# ---------- hair ----------
COLS = [(0.0, .25), (.25, .5), (.5, .75), (.75, 1.0)]
def card(c, nor, w0, w1, col=0, v0=0.0, v1=1.0, shade=1.0, flat=0.0):
    """Hair ribbon along c, facing nor, with a slight arch so it never reads as paper. uv is glTF style in the hair atlas (strands use its top 3/4)."""
    n = len(c); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; N = nor - t * (nor * t).sum(1, keepdims=True); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; S = np.cross(t, N); k = np.linspace(0, 1, n); w = (w0 + (w1 - w0) * k)[:, None]; u0, u1 = COLS[col]; u0 += .004; u1 -= .004
    P = np.stack([c - S * w / 2 - N * w * .16, c, c + S * w / 2 - N * w * .16], 1).reshape(-1, 3); nn = np.stack([N - S * .55, N, N + S * .55], 1).reshape(-1, 3); nn /= np.linalg.norm(nn, axis=1, keepdims=True); v = (v0 + (v1 - v0) * k) * .74 + .002
    uv = np.stack([np.tile([u0, (u0 + u1) / 2, u1], n), np.repeat(v, 3)], 1); q = []
    for i in range(n - 1):
        for j in (0, 1): a = i * 3 + j; q += [[a, a + 1, a + 4], [a, a + 4, a + 3]]
    m = Mesh(P, nn, uv, q); m.tint[:] = shade; return m
class Scalp:
    """Head-centred directions: yaw 0 is the face, + her left; elevation in degrees."""
    def __init__(s, b, lift=0.0):
        s.b = b; e = (b.joint['eye.L'] + b.joint['eye.R']) / 2; h = b.joint['headtop']; s.c = np.array([0, e[1] + (h[1] - e[1]) * .22, b.joint['head'][2] + .028]); s.lift = lift
    def dir(s, yaw, el): y, e = np.radians(yaw), np.radians(el); return np.array([np.sin(y) * np.cos(e), np.sin(e), np.cos(y) * np.cos(e)])
    def hit(s, d, off=0.0):
        o = s.c + d * .3; h = s.b.bvh.ray_cast(Vector(o), Vector(-d), .3); r = .3 - h[3] if h[0] is not None else .1; return s.c + d * (r + off)
    def arc(s, a, b, n, off0, off1, via=None):
        """Great-circle route over the skull."""
        P = []; pts = [a] + ([via] if via is not None else []) + [b]
        for k in np.linspace(0, len(pts) - 1, n):
            i = min(int(k), len(pts) - 2); t = k - i; x, y = pts[i], pts[i + 1]; w = np.arccos(np.clip(x @ y, -1, 1)); d = (np.sin((1 - t) * w) * x + np.sin(t * w) * y) / max(np.sin(w), 1e-6); d /= np.linalg.norm(d); g = k / (len(pts) - 1); P.append(s.hit(d, off0 + (off1 - off0) * g))
        P = np.array(P)
        for _ in range(2): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
        N = P - s.c; return P, N / np.linalg.norm(N, axis=1, keepdims=True)
def features(b, brow, brow_tile, lash=True):
    """Brow and lash cards in the bottom strip of the hair atlas."""
    out = []; jobs = [(f'{SYS}eyebrows/eyebrow{brow:03d}/eyebrow{brow:03d}.mhclo', brow_tile)] + ([(SYS + 'eyelashes/eyelashes01/eyelashes01.mhclo', 3)] if lash else [])
    for path, tile in jobs:
        v, vt, f, ft, w, _ = b.fit(path); uv = [np.stack([(vt[t][:, 0] + tile) / 4, .75 + (1 - vt[t][:, 1]) * .25], 1) for t in ft]; ob = obj_from(v, f, uv); m = extract(ob, weld=6); bpy.data.objects.remove(ob); m.w = b.weights(m.p); m.p += m.n * .0006; m.tint[:] = .55 if tile < 3 else .2; m.mat[:, 3] = .5; out.append(m)
    return join(out)
def eyes(b):
    v, vt, f, ft, w, _ = b.fit(SYS + 'eyes/high-poly/high-poly.mhclo'); ok = [i for i, t in enumerate(ft) if not (vt[t][:, 0].min() > .84 and vt[t][:, 1].max() < .16)]; f, ft = [f[i] for i in ok], [ft[i] for i in ok]; ob = obj_from(v, f, [np.stack([vt[t][:, 0], 1 - vt[t][:, 1]], 1) for t in ft]); m = extract(ob); bpy.data.objects.remove(ob); m.w = np.zeros((len(m.p), len(BONES)))
    for s, g in (('L', m.p[:, 0] > 0), ('R', m.p[:, 0] <= 0)): m.w[g, B(f'eye.{s}')[0]] = 1
    return m
def skin(b, keep, sub_face=True, hairline=None, hair=(0.3, 0.08, 0.03), whole=False):
    """Visible skin only. The face gets one subdivision; the seam ring is shared, so nothing cracks."""
    ok = keep(b.v, b.w); ix = [i for i, q in enumerate(b.body) if ok[q].all()]; f = [b.body[i] for i in ix]; uv = [np.stack([b.vt[b.bodyt[i]][:, 0], 1 - b.vt[b.bodyt[i]][:, 1]], 1) for i in ix]; v, f, u = compact(b.v, f); W = b.w[u]
    head = W[:, B('head', 'jaw', 'lidU.L', 'lidU.R', 'lidD.L', 'lidD.R', 'neck')].sum(1) > .5; parts = []
    for flag in ((True,) if whole else (True, False)):  # whole: subdivide all of it, so no fine edge meets a coarse one
        sel = list(range(len(f))) if whole else [i for i, q in enumerate(f) if head[q].all() == flag]
        if not sel: continue
        vv, ff, uu = compact(v, [f[i] for i in sel]); ob = obj_from(vv, ff, [uv[i] for i in sel]); groups(ob, W[uu])
        if flag and sub_face: apply(ob, ('SUBSURF', dict(levels=1, uv_smooth='PRESERVE_BOUNDARIES')))
        m = extract(ob, BONES, 6); bpy.data.objects.remove(ob); parts.append(m)
    m = join(parts)
    if hairline is not None: h = hairline(m.p); m.tint = np.tile(np.array(hair, float), (len(m.p), 1)); m.mat[:, 3] = h  # the shader blends by the mask; a pre-mixed tint left a pale rim
    return m

# ---------- boots ----------
def boots(b, tint, tris=5000, top=.80, cuff=.055, sole=0x17110c, straps=True, seed=1, cell=.0045):
    """Turned-shoe field boots, sculpted here as a distance field round this body's own leg. top: height as a share of the knee."""
    import importlib.util as iu
    s_ = iu.spec_from_file_location('beast_sdf', os.path.dirname(os.path.abspath(__file__)) + '/actor-beasts.py'); K = iu.module_from_spec(s_); s_.loader.exec_module(K); smin, ell = K.smin, K.ell
    V = lambda *a: np.array(a, float); u = b.v[b.used]; w = b.w[b.used]; knee, ank = b.joint['calf.L'], b.joint['foot.L']
    ft = u[(w[:, B('foot.L', 'toe.L')].sum(1) > .5) & (u[:, 1] < ank[1] * .8)]; heel = ft[ft[:, 2] < ft[:, 2].min() + .02].mean(0); tip = ft[ft[:, 2] > ft[:, 2].max() - .02].mean(0)
    z = V(tip[0] - heel[0], 0, tip[2] - heel[2]); z /= np.linalg.norm(z); x = V(z[2], 0, -z[0]); o = V(heel[0], 0, heel[2]); loc = lambda p: np.stack([(p - o) @ x, p[:, 1], (p - o) @ z], 1); q = loc(ft); z0 = q[:, 2].min() - .008; ln = q[:, 2].max() + .014 - z0; k = ln / .27
    def half(t):  # centre and half width of the foot at share t of its length
        s = q[np.abs((q[:, 2] - z0) / ln - t) < .07]; return (s[:, 0].min() + s[:, 0].max()) / 2, (s[:, 0].max() - s[:, 0].min()) / 2 + .007
    (hx, hw), (mx, mw), (bx, bw), (tx, tw) = half(.13), half(.42), half(.68), half(.88); Z = lambda t: z0 + ln * t
    # The leg, measured by rays from its own axis so the shaft clears the calf at every height.
    ys = np.linspace(ank[1] + .01, knee[1] * top, 9); C, R = [], []
    for y in ys:
        t = (y - ank[1]) / (knee[1] - ank[1]); c = ank + (knee - ank) * t; P = []
        for a in np.linspace(0, 2 * np.pi, 24, endpoint=False):
            h = b.bvh.ray_cast(Vector(c), Vector((math.sin(a), 0, math.cos(a))), .14)
            if h[0] is not None: P.append(np.array(h[0]))
        P = np.array(P); m = (P.min(0) + P.max(0)) / 2; C.append(m); R.append(np.abs(P - m)[:, [0, 2]].max(0) + .013)
    C, R = np.array(C), np.array(R); R = np.maximum(R, V(.040, .046)); R[-3:] += V(.002, .004, .006)[:, None]; hi = ys[-1]
    def leg(p, grow=0.):
        y = np.clip(p[:, 1], ys[0], hi); cx, cz, rx, rz = (np.interp(y, ys, a) for a in (C[:, 0], C[:, 2], R[:, 0], R[:, 1])); a = np.hypot((p[:, 0] - cx) / (rx + grow), (p[:, 2] - cz) / (rz + grow)); return (a - 1) * (np.minimum(rx, rz) + grow)
    def plan(l, g=0.):  # sole outline seen from above
        d = 9.
        for (c0, r0, a0), (c1, r1, a1) in (((hx, hw, .13), (mx, mw * .86, .42)), ((mx, mw * .86, .42), (bx, bw, .68)), ((bx, bw, .68), (tx, tw * .92, .86))):
            A, D = V(c0, Z(a0)), V(c1 - c0, Z(a1) - Z(a0)); s = l[:, [0, 2]] - A; t = np.clip(s @ D / (D @ D), 0, 1); e = np.linalg.norm(s - t[:, None] * D, axis=1) - (r0 + (r1 - r0) * t); d = smin(d, e, .02) if isinstance(d, np.ndarray) else e
        return d - g
    def f(p):
        l = loc(p); C3 = lambda a, c, r0, r1, sq=None: K.cone(l, a, c, r0, r1, sq); d = ell(l, (hx, .050, Z(.15)), (hw, .056, .044 * k)); d = smin(d, C3((hx, .055, Z(.18)), (bx, .040, Z(.66)), .038 * k, .034 * k, max(1., bw / (.036 * k))), .03); d = smin(d, ell(l, (tx, .034, Z(.80)), (tw * 1.02, .034 * k, ln * .20)), .025); A = loc(C[:1])[0]
        d = smin(d, C3((A[0], ys[0] + .012, A[2]), (bx * .6, .058, Z(.56)), .045 * k, .030 * k), .035); up = np.maximum(np.abs(p[:, 1] - (ys[0] + hi) / 2) - (hi - ys[0]) / 2, leg(p)); d = smin(d, up, .030)
        # creases where the ankle bends, slack in the shaft, a rolled cuff with a cut edge
        fr = np.exp(-((p[:, 1] - ank[1] - .035) / .045) ** 2); d = d + (.0030 * np.sin(p[:, 1] * 210 + 26 * l[:, 0] + 14 * l[:, 2]) * fr + .0016 * K.noise(p, 38, seed)) * (l[:, 1] > .03); toe = np.exp(-((l[:, 2] - Z(.62)) / .02) ** 2) * (l[:, 1] > .04); d = d + .0022 * np.sin(l[:, 2] * 330) * toe
        if cuff: d = np.minimum(d, np.maximum(np.abs(p[:, 1] - (hi - cuff / 2) - .006 * np.sin(np.arctan2(p[:, 0] - C[-1, 0], p[:, 2] - C[-1, 2]) * 3 + seed)) - cuff / 2, np.abs(leg(p, .004)) - .0042) - .0014)
        d = np.maximum(d, .012 - p[:, 1]); pl = plan(l); heelb = np.maximum(pl - .001, np.abs(p[:, 1] - .004) - .010); d = np.minimum(d, np.maximum(pl - .0045, np.abs(p[:, 1] - .011) - .0055) - .001); d = np.minimum(d, np.maximum(heelb, l[:, 2] - Z(.27)))
        return np.maximum(d, -np.maximum(leg(p, -.011), hi - .028 - p[:, 1]))  # a cup at the top only: a full hollow would leave walls thinner than the grid
    e = np.concatenate([ft, C + np.c_[R[:, 0], R[:, 0] * 0, R[:, 1]], C - np.c_[R[:, 0], R[:, 0] * 0, R[:, 1]]]); lo, up_ = e.min(0) - .03, e.max(0) + .03; lo[1], up_[1] = -.012, hi + .02
    P, F = K.nets(f, lo, up_, cell); P = smooth(P, edges_of(F.tolist()), 3, .5); l = loc(P); uv = K.box_uv(P, F); ob = obj_from(P, F.tolist(), uv); m = extract(ob); bpy.data.objects.remove(ob); l = loc(m.p); e_ = cell * .8; m.n = np.stack([f(m.p + d_) - f(m.p - d_) for d_ in np.eye(3) * e_], 1); m.n /= np.linalg.norm(m.n, axis=1, keepdims=True) + 1e-9; mat(m, 'leather', tint, .35)
    so = np.clip((.0185 - m.p[:, 1]) / .003, 0, 1); mud = np.clip((.075 - m.p[:, 1]) / .06, 0, 1); toe = np.exp(-((l[:, 2] - Z(.95)) / .035) ** 2) + np.exp(-((l[:, 2] - Z(.02)) / .02) ** 2); m.mat[:, 2] = np.clip(.30 + .55 * toe + .4 * mud + .2 * K.noise(m.p, 30, seed), 0, 1); m.tint = m.tint * (1 - so[:, None]) + lin(sole) * so[:, None]; m.tint *= (1 - .30 * mud * (.6 + .4 * K.noise(m.p, 45, 3)))[:, None]
    n0 = 2 * len(m.tri); m = decimate(m, min(1, (tris / 2 - (560 if straps else 0)) / len(m.tri))); out = [m]
    if straps:
        for y, wd in ((ank[1] + .055, .016), (hi - cuff - .030, .014)):
            c = np.array([np.interp(y, ys, C[:, i]) for i in (0, 1, 2)]); r = np.array([np.interp(y, ys, R[:, i]) for i in (0, 1)]) + .0025; a = np.linspace(0, 2 * np.pi, 25); N = np.stack([np.sin(a), a * 0, np.cos(a)], 1); st = strap(np.stack([c[0] + np.sin(a) * r[0], y + .004 * np.sin(a), c[2] + np.cos(a) * r[1]], 1), N, wd, .003); mat(st, 'leather', 0x2c1c11, .5); out.append(st if len(st.tri) < 420 else decimate(st, 420 / len(st.tri)))
            no = V(.93, 0, .37); bk = buckle(.017, wd + .009, .0016); bk = decimate(bk, .34); out.append(mat(place(bk, V(c[0], y, c[2]) + no * V(r[0], 0, r[1]) + no * .004, no), 'brass', 0x8a7347, .5))
    a = join(out); c = a.copy(); c.move(np.diag([-1., 1, 1, 1])); both = join([a, c]); both.w = b.weights(both.p); return both
