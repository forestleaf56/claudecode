"""Shared body, rig and garment tools for the Thornwake characters.
Human anatomy starts from the MakeHuman hm08 base mesh, targets and weights (CC0). Units: metres, Y up, facing +Z."""
import bpy, bmesh, json, os, struct, subprocess, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MH = ROOT + '/.cache/actors/mh/makehuman/data/'
PACK = ROOT + '/.cache/actors/packs/'
SYS = PACK + 'x_makehuman_system_assets_cc0/'
OUT = ROOT + '/public/assets/actors/'

# ---------- base mesh ----------
def read_obj(path):
    v, vt, f, ft, g, cur = [], [], [], [], [], ''
    for line in open(path, encoding='utf8', errors='ignore'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            q = [t.split('/') for t in p[1:]]
            f.append([int(t[0]) - 1 for t in q]); ft.append([int(t[1]) - 1 if len(t) > 1 and t[1] else 0 for t in q]); g.append(cur)
    return np.array(v, np.float64), np.array(vt or [[0, 0]], np.float64), f, ft, g
_base = None
def base():
    global _base
    if _base is None: _base = read_obj(MH + '3dobjs/base.obj')
    return _base
_targets = {}
def target(name):
    if name not in _targets:
        i, d = [], []
        for line in open(f'{MH}targets/{name}.target', encoding='utf8', errors='ignore'):
            p = line.split()
            if len(p) == 4 and p[0].isdigit(): i.append(int(p[0])); d.append([float(x) for x in p[1:]])
        _targets[name] = (np.array(i, int), np.array(d, float).reshape(-1, 3))
    return _targets[name]

def mix(value, names):
    """Barycentric split of 0..1 between evenly spaced named stops."""
    x = min(max(value, 0), 1) * (len(names) - 1); i = min(int(x), len(names) - 2); t = x - i
    return [(n, w) for n, w in ((names[i], 1 - t), (names[i + 1], t)) if w > 1e-4]
def human(sex=0.0, age=0.5, muscle=0.5, weight=0.5, height=0.5, race=(1, 0, 0), proportions=0.7, detail=None):
    """sex 0 female..1 male; age 0 baby, .1875 child, .5 young, 1 old; race = african, asian, caucasian."""
    v = base()[0].copy()
    G = [(n, w) for n, w in (('female', 1 - sex), ('male', sex)) if w > 0]
    if age < 0.1875: A = [('baby', 1 - age / 0.1875), ('child', age / 0.1875)]
    elif age < 0.5: t = (age - 0.1875) / 0.3125; A = [('child', 1 - t), ('young', t)]
    else: t = (age - 0.5) * 2; A = [('young', 1 - t), ('old', t)]
    A = [(n, w) for n, w in A if w > 1e-4]
    M, W = mix(muscle, ['minmuscle', 'averagemuscle', 'maxmuscle']), mix(weight, ['minweight', 'averageweight', 'maxweight'])
    def add(name, w):
        try: i, d = target(name)
        except FileNotFoundError: return
        v[i] += d * w
    s = sum(race)
    for g, gw in G:
        for a, aw in A:
            for r, rw in zip(('african', 'asian', 'caucasian'), race):
                if rw: add(f'macrodetails/{r}-{g}-{a}', gw * aw * rw / s)
            for m, mw in M:
                for q, qw in W:
                    w = gw * aw * mw * qw
                    add(f'macrodetails/universal-{g}-{a}-{m}-{q}', w)
                    h = (height - 0.5) * 2
                    if h: add(f'macrodetails/height/{g}-{a}-{m}-{q}-{"max" if h > 0 else "min"}height', w * abs(h))
                    p = (proportions - 0.5) * 2
                    if p: add(f'macrodetails/proportions/{g}-{a}-{m}-{q}-{"ideal" if p > 0 else "uncommon"}proportions', w * abs(p))
    for k, w in (detail or {}).items():
        for n in ([k.replace('?', 'l', 1), k.replace('?', 'r', 1)] if '?' in k else [k]):
            i, d = target(n); v[i] += d * w
    return v * 0.1

# ---------- rig ----------
MERGE = {
 'hips': ['root', 'spine05', 'pelvis.L', 'pelvis.R'], 'spine1': ['spine04', 'spine03'], 'spine2': ['spine02', 'breast.L', 'breast.R'], 'chest': ['spine01'],
 'neck': ['neck01', 'neck02'], 'head': ['neck03', 'head', '*'], 'jaw': ['jaw', 'oris05', 'oris06', 'oris06.L', 'oris06.R', 'oris07.L', 'oris07.R', 'special04', 'tongue*'],
}
for s in 'LR':
    MERGE |= {f'eye.{s}': [f'eye.{s}'], f'lidU.{s}': [f'orbicularis03.{s}'], f'lidD.{s}': [f'orbicularis04.{s}'],
      f'clavicle.{s}': [f'clavicle.{s}', f'shoulder01.{s}'], f'upperarm.{s}': [f'upperarm01.{s}', f'upperarm02.{s}'], f'forearm.{s}': [f'lowerarm01.{s}'], f'twist.{s}': [f'lowerarm02.{s}'],
      f'hand.{s}': [f'wrist.{s}'] + [f'metacarpal{i}.{s}' for i in range(1, 5)], f'thigh.{s}': [f'upperleg01.{s}', f'upperleg02.{s}'], f'calf.{s}': [f'lowerleg01.{s}', f'lowerleg02.{s}'],
      f'foot.{s}': [f'foot.{s}'], f'toe.{s}': [f'toe{i}-{j}.{s}' for i in range(1, 6) for j in range(1, 4)]}
    for i in range(1, 6):
        for j in range(1, 4): MERGE[f'f{i}{j}.{s}'] = [f'finger{i}-{j}.{s}']
PARENT = {'hips': None, 'spine1': 'hips', 'spine2': 'spine1', 'chest': 'spine2', 'neck': 'chest', 'head': 'neck', 'jaw': 'head'}
for s in 'LR':
    PARENT |= {f'eye.{s}': 'head', f'lidU.{s}': 'head', f'lidD.{s}': 'head', f'clavicle.{s}': 'chest', f'upperarm.{s}': f'clavicle.{s}', f'forearm.{s}': f'upperarm.{s}', f'twist.{s}': f'forearm.{s}', f'hand.{s}': f'twist.{s}',
      f'thigh.{s}': 'hips', f'calf.{s}': f'thigh.{s}', f'foot.{s}': f'calf.{s}', f'toe.{s}': f'foot.{s}'}
    for i in range(1, 6):
        for j in range(1, 4): PARENT[f'f{i}{j}.{s}'] = f'hand.{s}' if j == 1 else f'f{i}{j-1}.{s}'
BONES = list(PARENT)
_rig = None
def rigdata():
    global _rig
    if _rig is None:
        sk = json.load(open(MH + 'rigs/default.mhskel')); w = json.load(open(MH + 'rigs/default_weights.mhw'))['weights']
        owner = {}
        for b, src in MERGE.items():
            for n in src:
                if n.endswith('*') and n != '*': owner |= {k: b for k in sk['bones'] if k.startswith(n[:-1])}
                elif n != '*': owner[n] = b
        W = np.zeros((len(base()[0]), len(BONES)))
        for n, l in w.items():
            b = BONES.index(owner.get(n, 'head'))
            for i, x in l: W[i, b] += x
        W[W.sum(1) == 0, BONES.index('head')] = 1  # inner lids and mouth
        # Helper geometry has no weights: take them from the nearest body vertex when needed.
        _rig = (sk, W / np.maximum(W.sum(1, keepdims=True), 1e-9))
    return _rig
class Body:
    def __init__(self, tall=None, **k):
        self.v = human(**k); _, self.vt, self.f, self.ft, self.g = base(); self.g = np.array(self.g)
        ground = self.v[[i for f, g in zip(self.f, self.g) if g == 'body' for i in f]][:, 1].min(); self.v[:, 1] -= ground
        if tall: self.v *= tall / self.v[[i for f, g in zip(self.f, self.g) if g == 'body' for i in f]][:, 1].max()
        sk, self.w = rigdata(); J = sk['joints']; self.joint = {}
        heads = {'hips': 'spine05', 'spine1': 'spine04', 'spine2': 'spine02', 'chest': 'spine01', 'neck': 'neck01', 'head': 'head', 'jaw': 'jaw'}
        for b in BONES: self.joint[b] = self.v[J[sk['bones'][heads.get(b) or MERGE[b][0]]['head']]].mean(0)
        for s in 'LR':
            self.joint[f'upperarm.{s}'] = self.v[J[f'upperarm01.{s}____head']].mean(0)
            self.joint[f'lidU.{s}'] = self.joint[f'lidD.{s}'] = self.joint[f'eye.{s}']
        self.joint['headtop'] = np.array([0, self.v[[i for f, g in zip(self.f, self.g) if g == 'body' for i in f]][:, 1].max(), self.joint['head'][2]])
        self.body = [f for f, g in zip(self.f, self.g) if g == 'body']; self.bodyt = [t for t, g in zip(self.ft, self.g) if g == 'body']
        self.bvh = BVHTree.FromPolygons([Vector(p) for p in self.v], self.body)
        self.used = np.unique([i for f in self.body for i in f])
    def weights(self, p, k=1):
        """Skin weights of the nearest point on the body surface."""
        out = np.zeros((len(p), len(BONES)))
        for n, q in enumerate(p):
            loc, _, i, _ = self.bvh.find_nearest(Vector(q)); f = self.body[i]
            d = 1 / (np.linalg.norm(self.v[f] - np.array(loc), axis=1) + 1e-4) ** 2; out[n] = (self.w[f] * d[:, None]).sum(0) / d.sum()
        return out
    def fit(self, mhclo):
        """Fit a MakeHuman proxy (eyes, brows, boots...) to this body."""
        ref, scale, mode, folder = [], [1, 1, 1], None, os.path.dirname(mhclo)
        obj = None; mat = None
        for line in open(mhclo, encoding='utf8', errors='ignore'):
            p = line.split()
            if not p or p[0][0] == '#': continue
            if p[0] == 'obj_file': obj = p[1]
            elif p[0] == 'material': mat = p[1]
            elif p[0][1:] == '_scale':
                a, b, d = int(p[1]), int(p[2]), float(p[3]); k = 'xyz'.index(p[0][0]); scale[k] = abs(self.v[a, k] - self.v[b, k]) / d
            elif p[0] == 'verts': mode = 'v'
            elif p[0] in ('weights', 'delete_verts'): mode = None
            elif mode == 'v':
                if len(p) == 1: ref.append(([int(p[0])] * 3, [1, 0, 0], [0, 0, 0]))
                elif len(p) >= 9: ref.append(([int(x) for x in p[:3]], [float(x) for x in p[3:6]], [float(x) for x in p[6:9]]))
        i = np.array([r[0] for r in ref]); w = np.array([r[1] for r in ref]); o = np.array([r[2] for r in ref])
        v = (self.v[i] * w[:, :, None]).sum(1) + o * np.array(scale)
        _, vt, f, ft, _ = read_obj(folder + '/' + obj)
        return v, vt, f, ft, (self.w[i] * w[:, :, None]).sum(1), folder + '/' + (mat or '')

# ---------- meshes ----------
class Mesh:
    """Triangle soup with split corners merged: pos, nor, uv, tint (linear rgb 0..1), mat (layer, ao, wear, extra), weights."""
    def __init__(self, p, n, uv, tri, w=None, tint=None, mat=None):
        k = len(p); self.p, self.n, self.uv, self.tri = np.asarray(p, float), np.asarray(n, float), np.asarray(uv, float), np.asarray(tri, int).reshape(-1, 3)
        self.w = w; self.tint = np.ones((k, 3)) if tint is None else np.broadcast_to(np.asarray(tint, float), (k, 3)).copy()
        self.mat = np.tile([0, 1., 0, 0], (k, 1)) if mat is None else np.asarray(mat, float)
    def copy(self): return Mesh(self.p.copy(), self.n.copy(), self.uv.copy(), self.tri.copy(), None if self.w is None else self.w.copy(), self.tint.copy(), self.mat.copy())
    def rigid(self, bone, bones=BONES): self.w = np.zeros((len(self.p), len(bones))); self.w[:, bones.index(bone)] = 1; return self
    def move(self, M):
        M = np.asarray(M); self.p = self.p @ M[:3, :3].T + M[:3, 3]; N = np.linalg.inv(M[:3, :3]).T; self.n = self.n @ N.T; self.n /= np.linalg.norm(self.n, axis=1, keepdims=True) + 1e-12
        if np.linalg.det(M[:3, :3]) < 0: self.tri = self.tri[:, ::-1]
        return self
def join(ms):
    o = np.cumsum([0] + [len(m.p) for m in ms]); c = lambda k: np.concatenate([getattr(m, k) for m in ms])
    return Mesh(c('p'), c('n'), c('uv'), np.concatenate([m.tri + q for m, q in zip(ms, o)]), c('w') if ms[0].w is not None else None, c('tint'), c('mat'))
def lin(h): c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def obj_from(v, f, uv=None, name='m'):
    """uv: list of per-corner uv arrays per face. Blender object kept in our Y-up axes; nothing here depends on up except cloth gravity."""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [list(map(int, q)) for q in f])
    if uv is not None: me.uv_layers.new().data.foreach_set('uv', np.concatenate([np.asarray(q, float).reshape(-1) for q in uv]))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def apply(ob, *mods):
    for kind, kw in mods:
        m = ob.modifiers.new('x', kind)
        for k, x in kw.items(): setattr(m, k, x)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me; return ob
def verts(ob): a = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def groups(ob, W, bones=BONES):
    for j, b in enumerate(bones):
        if W[:, j].any():
            g = ob.vertex_groups.new(name=b)
            for i in np.nonzero(W[:, j] > 1e-3)[0]: g.add([int(i)], float(W[i, j]), 'REPLACE')
def read_groups(ob, bones=BONES):
    names = [g.name for g in ob.vertex_groups]; W = np.zeros((len(ob.data.vertices), len(bones))); ix = [bones.index(n) if n in bones else -1 for n in names]
    for i, v in enumerate(ob.data.vertices):
        for g in v.groups:
            if ix[g.group] >= 0: W[i, ix[g.group]] = g.weight
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def extract(ob, bones=None, weld=5):
    """Blender object to Mesh; corners that share position, normal and uv become one vertex."""
    me = ob.data; me.calc_loop_triangles(); L = len(me.loops)
    vi = np.empty(L, int); me.loops.foreach_get('vertex_index', vi); nn = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3)
    uv = np.zeros(L * 2, np.float32)
    if me.uv_layers: me.uv_layers[0].uv.foreach_get('vector', uv)
    uv = uv.reshape(-1, 2); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', t)
    key = np.concatenate([vi[:, None], np.round(nn, 2), np.round(uv, weld)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    m = Mesh(verts(ob)[vi[first]], nn[first], uv[first], inv.reshape(-1)[t])
    if bones: m.w = read_groups(ob, bones)[vi[first]]
    m.vi = vi[first]; return m
def solid(v, f, uv=None, bevel=0, sub=0, smooth=True, angle=0.6):
    """Hard-surface helper: optional bevel and subdivision, shaded by angle."""
    ob = obj_from(v, f, uv); mods = []
    if bevel: mods.append(('BEVEL', dict(width=bevel, segments=2, limit_method='ANGLE', angle_limit=0.5)))
    if sub: mods.append(('SUBSURF', dict(levels=sub)))
    if mods: apply(ob, *mods)
    if smooth: ob.data.shade_auto(True) if False else ob.data.set_sharp_from_angle(angle=angle)
    m = extract(ob); bpy.data.objects.remove(ob); return m
def decimate(m, ratio, weld=False):
    """weld: collapse across texture seams, so the two sides of a seam cannot part and show pinholes."""
    if weld:
        _, a, b = np.unique(np.round(m.p, 5), axis=0, return_index=True, return_inverse=True); b = b.reshape(-1); T = b[m.tri]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); ob = obj_from(m.p[a], T[ok], [m.uv[t] for t in m.tri[ok]])
    else: ob = obj_from(m.p, m.tri, [m.uv[t] for t in m.tri])
    me = ob.data
    # Carry every attribute through the collapse, then rebuild from the nearest original vertex.
    apply(ob, ('DECIMATE', dict(ratio=ratio))); e = extract(ob); bpy.data.objects.remove(ob)
    from mathutils.kdtree import KDTree
    kd = KDTree(len(m.p)); [kd.insert(Vector(p), i) for i, p in enumerate(m.p)]; kd.balance()
    i = np.array([max(kd.find_n(Vector(p), 10), key=lambda h: float(m.n[h[1]] @ q) * .03 - h[2])[1] for p, q in zip(e.p, e.n)]); e.w = None if m.w is None else m.w[[kd.find(Vector(np.round(p, 5)))[1] for p in e.p]]; e.tint = m.tint[i]; e.mat = m.mat[i]; e.n = m.n[i]; return e
def ao(m, bvh, rays=40, dist=0.25, bias=0.004):
    """Hemisphere occlusion per vertex against a combined BVH, written to mat[:,1]."""
    r = np.random.default_rng(1); out = np.zeros(len(m.p)); d = r.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    for i, (p, n) in enumerate(zip(m.p, m.n)):
        q = d + n * 1.0; q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-9; o = Vector(p + n * bias); h = 0
        for x in q:
            hit = bvh.ray_cast(o, Vector(x), dist)
            if hit[0] is not None: h += 1 - hit[3] / dist * 0.6
        out[i] = 1 - h / rays
    m.mat[:, 1] = out ** 0.9; return m
def tree(ms): m = join([Mesh(x.p, x.n, x.uv, x.tri) for x in ms]); return BVHTree.FromPolygons([Vector(p) for p in m.p], m.tri.tolist())

# ---------- curves ----------
def spline(pts, n):
    """Catmull-Rom through pts, evenly resampled."""
    P = np.asarray(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, 24, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-2]); out = np.array(out); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]; u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, out[:, k]) for k in range(out.shape[1])], 1)
def frames(c, up=(0, 0, 1)):
    t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; u = np.array(up, float); N = []
    for q in t:
        u = u - q * (u @ q); u /= np.linalg.norm(u) + 1e-12; N.append(u.copy())
    N = np.array(N); return t, N, np.cross(t, N)
def tube(c, r, seg=8, up=(0, 0, 1), squash=1.0, cap=True, uvscale=1.0, profile=None):
    """Swept tube with metric uv. r: scalar or per-point; profile: optional (seg,2) cross section."""
    c = np.asarray(c, float); r = np.broadcast_to(np.asarray(r, float), (len(c),)); t, N, B = frames(c, up); a = np.linspace(0, 2 * np.pi, seg + 1)
    pr = np.stack([np.cos(a), np.sin(a) * squash], 1) if profile is None else np.vstack([profile, profile[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    seg = len(pr) - 1; peri = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]
    p = c[:, None] + r[:, None, None] * (pr[None, :, :1] * N[:, None] + pr[None, :, 1:] * B[:, None]); uv = np.stack(np.broadcast_arrays(peri[None] * r.mean(), L[:, None]), -1) * uvscale
    i, j = np.meshgrid(np.arange(len(c) - 1), np.arange(seg), indexing='ij'); q = i * (seg + 1) + j; f = np.stack([q, q + 1, q + seg + 2, q + seg + 1], -1).reshape(-1, 4)
    P, U = p.reshape(-1, 3), uv.reshape(-1, 2); n = np.gradient(p, axis=0, edge_order=1); m = np.roll(p[:, :-1], -1, 1) - np.roll(p[:, :-1], 1, 1); m = np.concatenate([m, m[:, :1]], 1); n = np.cross(m, n); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12
    tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); n = n.reshape(-1, 3)
    if ((n * (P - np.repeat(c, seg + 1, 0))).sum(1)).mean() < 0: n = -n
    a, b, d = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
    if (np.cross(b - a, d - a) * n[tri[:, 0]]).sum() < 0: tri = tri[:, ::-1]
    m = Mesh(P, n, U, tri)
    if cap:
        for e, s in ((0, -1), (len(c) - 1, 1)):
            k = len(m.p); ring = p[e, :-1]; q = Mesh(np.vstack([ring, c[e:e + 1]]), np.tile(t[e] * s, (seg + 1, 1)), np.vstack([pr[:-1] * r[e], [[0, 0]]]) * uvscale, [[(x + 1) % seg, x, seg] if s < 0 else [x, (x + 1) % seg, seg] for x in range(seg)])
            a, b, d = q.p[q.tri[0]]
            if np.cross(b - a, d - a) @ q.n[0] < 0: q.tri = q.tri[:, ::-1]
            m = join([m, q])
    return m
def dress(m, layer, tint, wear=0.0, extra=0.0, scale=1.0):
    m.mat[:, 0] = layer; m.mat[:, 2] = wear; m.mat[:, 3] = extra; m.tint[:] = lin(tint) if isinstance(tint, int) else tint; m.uv = m.uv * scale; return m

# ---------- GLB ----------
def write_glb(path, joints, parents, meshes, bones=BONES, extras=None):
    """meshes: {name: Mesh}. Joints carry translations only, so runtime poses are plain model-axis rotations."""
    buf, views, acc = bytearray(), [], []
    def put(a, ctype, typ, target=None, norm=False, mm=False):
        while len(buf) % 4: buf.append(0)
        a = np.ascontiguousarray(a); views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes} | ({'target': target} if target else {})); buf.extend(a.tobytes())
        acc.append({'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(a), 'type': typ} | ({'normalized': True} if norm else {}) | ({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})); return len(acc) - 1
    nodes = [{'name': b, 'translation': [float(x) for x in (joints[b] - (joints[parents[b]] if parents[b] else 0))]} for b in bones]
    for i, b in enumerate(bones):
        if parents[b]: nodes[bones.index(parents[b])].setdefault('children', []).append(i)
    ibm = np.tile(np.eye(4, dtype=np.float32), (len(bones), 1, 1)); ibm[:, 3, :3] = -np.array([joints[b] for b in bones]); ib = put(ibm.reshape(-1, 16), 5126, 'MAT4')
    gm, roots = [], [i for i, b in enumerate(bones) if not parents[b]]
    for name, m in meshes.items():
        tri = m.tri; at = {'POSITION': put(m.p.astype(np.float32), 5126, 'VEC3', 34962, mm=True), 'NORMAL': put(np.c_[np.clip(np.round(m.n * 127), -127, 127), np.zeros(len(m.p))].astype(np.int8), 5120, 'VEC3', 34962, True), 'TEXCOORD_0': put(m.uv.astype(np.float32), 5126, 'VEC2', 34962)}
        views[acc[at['NORMAL']]['bufferView']]['byteStride'] = 4
        c = np.clip(m.tint, 0, 1); srgb = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
        at['_TINT'] = put(np.c_[srgb * 255, np.full(len(c), 255)].round().astype(np.uint8), 5121, 'VEC4', 34962, True)
        q = m.mat.copy(); q[:, 1:] = np.clip(q[:, 1:], 0, 1) * 255; at['_MAT'] = put(q.round().astype(np.uint8), 5121, 'VEC4', 34962)
        o = np.argsort(-m.w, 1)[:, :4]; w = np.take_along_axis(m.w, o, 1); w /= w.sum(1, keepdims=True) + 1e-12; w8 = np.floor(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
        at['JOINTS_0'] = put(np.where(w8 > 0, o, 0).astype(np.uint8), 5121, 'VEC4', 34962); at['WEIGHTS_0'] = put(w8.astype(np.uint8), 5121, 'VEC4', 34962, True)
        ix = put(tri.astype(np.uint32 if len(m.p) > 65535 else np.uint16).reshape(-1), 5125 if len(m.p) > 65535 else 5123, 'SCALAR', 34963)
        gm.append({'name': name, 'primitives': [{'attributes': at, 'indices': ix}]}); nodes.append({'name': name, 'mesh': len(gm) - 1, 'skin': 0}); roots.append(len(nodes) - 1)
        print(f'  {name}: {len(m.p)} verts, {len(tri)} tris')
    while len(buf) % 4: buf.append(0)
    doc = {'asset': {'version': '2.0', 'generator': 'Thornwake actor tools'}, 'scene': 0, 'scenes': [{'nodes': roots, 'extras': extras or {}}], 'nodes': nodes, 'meshes': gm, 'skins': [{'joints': list(range(len(bones))), 'inverseBindMatrices': ib}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    assert len(bones) >= 4, 'glTF needs four weights a vertex: give the rig four joints'
    with open(path + '.part', 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    os.replace(path + '.part', path)  # nobody ever loads half a file
    if os.path.basename(path).startswith('beast_'): subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'actor-pack.mjs'), path], check=True)
    print(path, os.path.getsize(path) // 1024, 'KB')
