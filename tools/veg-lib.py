"""Shared helpers for the vegetation asset build: mesh arrays, clustering, sky visibility, a small GLB writer."""
import json, struct, glob, os
import numpy as np
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PH, ACG, TMP, OUT = (os.path.join(ROOT, p) for p in ('.cache/ph', '.cache/acg', '.cache/veg', 'public/assets/veg'))
os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)

class M:
    """Triangle soup with welded vertices. p,n: (V,3) in Blender axes; uv: (V,2); c: (V,4) 0..1; f: (F,3)."""
    def __init__(s, p, n, uv, c, f): s.p, s.n, s.uv, s.c, s.f = np.asarray(p, float), np.asarray(n, float), np.asarray(uv, float), np.asarray(c, float), np.asarray(f, int)
    @staticmethod
    def join(ms):
        ms = [m for m in ms if len(m.f)]; off = np.cumsum([0] + [len(m.p) for m in ms])
        return M(*(np.concatenate([getattr(m, k) for m in ms]) for k in ('p', 'n', 'uv', 'c')), np.concatenate([m.f + o for m, o in zip(ms, off)]))
    def faces(s, keep):
        f = s.f[keep]; u, i = np.unique(f, return_inverse=True); return M(s.p[u], s.n[u], s.uv[u], s.c[u], i.reshape(-1, 3))
    def copy(s): return M(s.p.copy(), s.n.copy(), s.uv.copy(), s.c.copy(), s.f.copy())

def norm(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))

def from_mesh(me, uvname=None):
    """Welded arrays from a Blender mesh, plus the material index per triangle."""
    import bpy
    me.calc_loop_triangles(); nt = len(me.loop_triangles); nl = len(me.loops)
    tl = np.zeros(nt * 3, int); me.loop_triangles.foreach_get('loops', tl)
    mi = np.zeros(nt, int); me.loop_triangles.foreach_get('material_index', mi)
    lv = np.zeros(nl, int); me.loops.foreach_get('vertex_index', lv)
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    nn = np.zeros(nl * 3, np.float32); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3)
    a = me.attributes[uvname] if uvname else me.attributes.get('UVMap') or me.uv_layers.active
    if hasattr(a, 'data_type') and a.data_type == 'FLOAT_VECTOR': uv = np.zeros(nl * 3); a.data.foreach_get('vector', uv); uv = uv.reshape(-1, 3)[:, :2]
    else:
        uv = np.zeros(nl * 2); d = a.data; d.foreach_get('vector' if hasattr(d[0], 'vector') else 'uv', uv); uv = uv.reshape(-1, 2)
    col = np.zeros((nl, 4)); ca = me.attributes.get('Col')
    if ca:
        b = np.zeros(len(ca.data) * 4); ca.data.foreach_get('color', b); b = b.reshape(-1, 4); col = b if ca.domain == 'CORNER' else b[lv]
    key = np.round(np.concatenate([co[lv] * 1e5, uv * 1e5, nn * 60], 1)).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return M(co[lv][first], nn[first], uv[first], col[first], inv.reshape(-1)[tl].reshape(-1, 3)), mi

def islands(f, nv):
    """Connected component label per vertex."""
    p = np.arange(nv); e = np.concatenate([f[:, :2], f[:, 1:]])
    while True:
        q = p.copy(); m = np.minimum(p[e[:, 0]], p[e[:, 1]]); np.minimum.at(q, e[:, 0], m); np.minimum.at(q, e[:, 1], m)
        q = np.minimum(q, q[q])
        while True:
            r = q[q]
            if (r == q).all(): break
            q = r
        if (q == p).all(): return p
        p = q

def weld_islands(m):
    """Component label per vertex, joining across normal and uv seams by position."""
    _, inv = np.unique(np.round(m.p * 1e4).astype(np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1)
    lab = islands(inv[m.f], inv.max() + 1); return lab[inv]

def decimate(m, target, boundary=False):
    """Edge-collapse decimation through Blender; attributes survive. Smooth normals are rebuilt."""
    import bpy
    if len(m.f) <= target: return m
    # Weld by position and uv so the mesh collapses as one surface; uv seams stay as corner data.
    _, first, inv = np.unique(np.round(m.p * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    f = inv[m.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f, of = f[ok], m.f[ok]
    me = bpy.data.meshes.new('d'); me.from_pydata(m.p[first].tolist(), [], f.tolist())
    uv = me.uv_layers.new(name='UVMap'); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    lp = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', lp); assert (lp == f.reshape(-1)).all()
    uv.data.foreach_set('uv', m.uv[of.reshape(-1)].astype(np.float32).reshape(-1)); ca.data.foreach_set('color', m.c[of.reshape(-1)].astype(np.float32).reshape(-1))
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update()
    o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o)
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = target / len(f); md.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); r, _ = from_mesh(bpy.data.meshes.new_from_object(ev))
    bpy.data.objects.remove(o); return r

def sky_visibility(points, src, area, cell=0.45, k=0.55, dirs=26, reach=7.0):
    """Fraction of upper-hemisphere light that survives a voxelised leaf-area density field."""
    lo = src.min(0) - 1; n = np.ceil((src.max(0) + 1 - lo) / cell).astype(int); g = np.zeros(n)
    i = ((src - lo) / cell).astype(int); np.add.at(g, tuple(i.T), area / cell ** 3)
    ph = np.arange(dirs) * 2.399963; z = 1 - (np.arange(dirs) + .5) / dirs * 1.12; r = np.sqrt(np.maximum(0, 1 - z * z)); D = np.stack([r * np.cos(ph), r * np.sin(ph), z], 1); w = np.clip(z, .1, 1); w /= w.sum()
    out = np.zeros(len(points)); st = np.arange(cell * .9, reach, cell * .8)
    for d, wi in zip(D, w):
        tau = np.zeros(len(points))
        for t in st:
            q = ((points + d * t - lo) / cell).astype(int); ok = ((q >= 0) & (q < n)).all(1); tau[ok] += g[tuple(q[ok].T)] * cell * .8 * k
        out += wi * np.exp(-tau)
    return out

def tube(pts, rad, sides, uvscale=1.0, vscale=1.0, uoff=0.0, cap=False):
    """Swept tube along a polyline; u wraps around, v runs along in metres*vscale."""
    pts, rad = np.asarray(pts, float), np.asarray(rad, float); t = norm(np.gradient(pts, axis=0)); up = np.array([0, 0, 1.]) if abs(t[0][2]) < .9 else np.array([1., 0, 0])
    a = norm(np.cross(up, t[0])); P, N, U = [], [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    for i in range(len(pts)):
        a = norm(a - t[i] * np.dot(a, t[i])); b = np.cross(t[i], a)
        th = np.linspace(0, 2 * np.pi, sides + 1); d = np.outer(np.cos(th), a) + np.outer(np.sin(th), b)
        P.append(pts[i] + d * rad[i]); N.append(d); U.append(np.stack([np.linspace(0, 1, sides + 1) * uvscale + uoff, np.full(sides + 1, L[i] * vscale)], 1))
    f = []
    for i in range(len(pts) - 1):
        for j in range(sides): q = i * (sides + 1) + j; f += [[q, q + 1, q + sides + 2], [q, q + sides + 2, q + sides + 1]]
    P, N, U = map(np.concatenate, (P, N, U)); return M(P, N, U, np.ones((len(P), 4)), f)

def write_glb(path, meshes):
    """meshes: {name: [(material name, M), ...]}. Converts to Y-up."""
    bins, views, acc, nodes, gm, mats = [], [], [], [], [], []
    def add(a, typ, ct, target, mm=False, normalized=False):
        b = a.tobytes(); off = sum(len(x) for x in bins); bins.append(b + b'\0' * (-len(b) % 4)); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), 'target': target})
        e = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(a) if typ != 'SCALAR' else a.size, 'type': typ}
        if mm: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
        if normalized: e['normalized'] = True
        acc.append(e); return len(acc) - 1
    for name, prims in meshes.items():
        pr = []
        for mat, m in prims:
            if not len(m.f): continue
            if mat not in mats: mats.append(mat)
            yup = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype('<f4')
            uv = m.uv.astype('<f4').copy(); uv[:, 1] = 1 - uv[:, 1]
            at = {'POSITION': add(yup(m.p), 'VEC3', 5126, 34962, True), 'NORMAL': add(yup(norm(m.n)), 'VEC3', 5126, 34962), 'TEXCOORD_0': add(uv, 'VEC2', 5126, 34962),
                  'COLOR_0': add((np.clip(m.c, 0, 1) * 255 + .5).astype('u1'), 'VEC4', 5121, 34962, normalized=True)}
            pr.append({'attributes': at, 'indices': add(m.f.astype('<u4').reshape(-1), 'SCALAR', 5125, 34963), 'material': mats.index(mat)})
        gm.append({'name': name, 'primitives': pr}); nodes.append({'name': name, 'mesh': len(gm) - 1})
    j = {'asset': {'version': '2.0', 'generator': 'thornwake veg'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': gm, 'materials': [{'name': m, 'doubleSided': True} for m in mats], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': sum(map(len, bins))}]}
    js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); bb = b''.join(bins)
    with open(path, 'wb') as h: h.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bb), 0x004E4942) + bb)
    print('wrote', path, {k: sum(len(m.f) for _, m in v) for k, v in meshes.items()})
