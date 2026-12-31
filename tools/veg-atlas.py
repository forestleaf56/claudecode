"""Bakes birch and sallow leaf sprays (scanned CC0 leaves arranged on twigs), the birch bark, and packs the foliage atlases."""
import bpy, sys, os, math, glob, importlib.util
import numpy as np
from PIL import Image, ImageFilter
s = importlib.util.spec_from_file_location('L', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veg-lib.py')); L = importlib.util.module_from_spec(s); s.loader.exec_module(L)
R = 1024
def leafmat(name, d, rp):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; k = nt.links.new
    out, mix, em, tr = N('ShaderNodeOutputMaterial'), N('ShaderNodeMixShader'), N('ShaderNodeEmission'), N('ShaderNodeBsdfTransparent')
    if d:
        f = glob.glob(f'{L.ACG}/{d}/*_Color.jpg')[0]; c = N('ShaderNodeTexImage'); c.image = bpy.data.images.load(f); o = N('ShaderNodeTexImage'); o.image = bpy.data.images.load(f.replace('Color', 'Opacity')); n = N('ShaderNodeTexImage'); n.image = bpy.data.images.load(f.replace('Color', 'NormalGL'))
        for i in (c, o, n): i.image.colorspace_settings.name = 'Non-Color'
        k(o.outputs[0], mix.inputs[0]); col, nor = c.outputs[0], n.outputs[0]
        nm = N('ShaderNodeNormalMap'); k(nor, nm.inputs[1]); nout = nm.outputs[0]
    else:
        v = N('ShaderNodeRGB'); v.outputs[0].default_value = (.30, .21, .15, 1); col = v.outputs[0]; mix.inputs[0].default_value = 1; nout = N('ShaderNodeNewGeometry').outputs['Normal']
    if rp == 'albedo':
        h = N('ShaderNodeHueSaturation'); a = N('ShaderNodeAttribute'); a.attribute_name = 'tint'; k(col, h.inputs['Color']); sp = N('ShaderNodeSeparateColor'); k(a.outputs[0], sp.inputs[0]); k(sp.outputs[0], h.inputs['Hue']); k(sp.outputs[1], h.inputs['Saturation']); k(sp.outputs[2], h.inputs['Value']); k(h.outputs[0], em.inputs[0])
    elif rp == 'normal':
        # Flip to face the camera, then encode.
        sp = N('ShaderNodeSeparateXYZ'); k(nout, sp.inputs[0]); lt = N('ShaderNodeMath'); lt.operation = 'SIGN'; k(sp.outputs[2], lt.inputs[0])
        sc = N('ShaderNodeVectorMath'); sc.operation = 'SCALE'; k(nout, sc.inputs[0]); k(lt.outputs[0], sc.inputs[3])
        ma = N('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = (.5,) * 3; ma.inputs[2].default_value = (.5,) * 3; k(sc.outputs[0], ma.inputs[0]); k(ma.outputs[0], em.inputs[0])
    else: em.inputs[0].default_value = (1, 1, 1, 1) if d else (0, 0, 0, 1)
    k(tr.outputs[0], mix.inputs[1]); k(em.outputs[0], mix.inputs[2]); k(mix.outputs[0], out.inputs[0]); return m

BIRCH = [('LeafSet024', c * .333 + .012, r * .333 + .01, .31, .32, (c * .333 + .165, r * .333 + .012)) for c in range(3) for r in (1, 2)]
BIRCH2 = [('LeafSet014', (.05, .37, .71)[c], (.03, .53)[r], .25, .43, ((.175, .5, .83)[c], (.035, .535)[r])) for c in range(3) for r in range(2)]
SALLOW = [('LeafSet013', x, .1, .085, .82, (x + .043, .12)) for x in (.2, .34, .495, .68)]

class Spray:
    def __init__(s, seed): s.r = np.random.default_rng(seed); s.v, s.f, s.uv, s.t, s.m = [], [], [], [], []
    def leaf(s, src, at, dirn, size, droop, tint):
        set_, u, v, w, h, stem = src; asp = w * (.5 if set_ == 'LeafSet013' else 1) and (w / h * (2 if set_ == 'LeafSet013' else 1)); r = s.r
        d = L.norm(np.array(dirn, float)); side = L.norm(np.cross(d, L.norm(np.array([r.normal() * .5, r.normal() * .5, 1.])))); up = np.cross(side, d)
        b = len(s.v); nseg = 4; fold = .22 + r.random() * .2
        for i in range(nseg + 1):
            a = i / nseg
            for j in (-.5, 0, .5):
                p = np.array(at) + d * size * a + side * size * asp * j + up * (size * asp * abs(j) * 2 * fold - droop * size * a * a)
                s.v.append(p); s.uv.append((u + w * (j + .5), v + h * a)); s.t.append(tint)
        for i in range(nseg):
            for j in range(2): q = b + i * 3 + j; s.f.append((q, q + 1, q + 4, q + 3)); s.m.append(set_)
    def stem(s, pts, r0, r1):
        t = L.tube(pts, np.linspace(r0, r1, len(pts)), 5); b = len(s.v); s.v += list(t.p); s.uv += [(0, 0)] * len(t.p); s.t += [(.5, 1, 1)] * len(t.p); s.f += [tuple(x + b) for x in t.f]; s.m += ['stem'] * len(t.f)

def curve(r, a, b, sag, n=14, wob=.02):
    t = np.linspace(0, 1, n)[:, None]; p = np.array(a) * (1 - t) + np.array(b) * t; p[:, 0] += sag * np.sin(np.pi * t[:, 0]); w = np.cumsum(r.normal(0, wob / 3, (n, 3)), 0); w[:, 2] *= .6; return p + w * t

def spray(seed, kind):
    s = Spray(seed); r = s.r
    def tint(): 
        y = r.random()
        if kind == 'sallow': return (.5 + r.normal() * .008, .62 + r.random() * .15, .62 + r.random() * .3)
        return (.5 - (.045 + .03 * r.random() if y > .9 else r.normal() * .008), .74 + r.random() * .14, .66 + r.random() * .36)
    def leaves(pts, n, size, a0=.08, hang=.25):
        T = np.linspace(a0, 1, n)
        for i, t in enumerate(T):
            sh = .70 + .42 * t
            q = t * (len(pts) - 1); k = min(int(q), len(pts) - 2); at = pts[k] + (pts[k + 1] - pts[k]) * (q - k); ax = L.norm(pts[k + 1] - pts[k]); sd = np.cross(ax, [0, 0, 1.]) * (1 if i % 2 else -1)
            last = i == n - 1; d = ax * (1 if last else r.uniform(.25, .8)) + sd * (0 if last else r.uniform(.5, 1.1)) + np.array([0, -hang, r.normal() * .35])
            src = (SALLOW if kind == 'sallow' else (BIRCH if r.random() < .6 else BIRCH2))[r.integers(4 if kind == 'sallow' else 6)]
            z = size * r.uniform(.68, 1.1) * (1 - .25 * t); st = at + L.norm(d) * z * .18; s.stem(np.stack([at, (at + st) / 2, st]), .0013, .0009) if kind != 'sallow' else 0
            s.leaf(src, at + L.norm(d) * z * (.12 if kind != 'sallow' else 0), d, z, r.uniform(0, .45), (lambda q: (q[0], q[1], q[2] * sh))(tint()))
    if kind == 'weep': # birch: a few long thin shoots that hang almost straight down, with air between them
        n = 8; xs = (np.arange(n) - (n - 1) / 2) * .108 + r.normal(size=n) * .022; r.shuffle(xs)
        s.stem(np.array([[xs.min() * .5, .455, 0], [0, .487, 0], [xs.max() * .5, .455, 0]]), .003, .003)
        for i, x in enumerate(xs):
            a = np.array([x * .45, .47, 0]); ln = r.uniform(.30, .84) if i else .9; k = np.linspace(0, 1, 16)[:, None]; bow = np.minimum(1, k * 3.2) ** .6; wob = np.cumsum(r.normal(0, .0045, (16, 3)), 0)
            c = np.concatenate([a[0] + (x - a[0]) * bow + r.normal() * .05 * k * k, a[1] - ln * k, r.normal() * .05 * k], 1) + wob * k; c[:, 0] = np.clip(c[:, 0], -.44, .44); s.stem(c, .0030, .0013); leaves(c, int(ln * 44), .056, .05, .7)
            for j in range(int(ln * 8)): # short side shoots, so a hanging strand never thins to a row of separate leaves
                q = r.uniform(.08, .85) * 15; m = c[int(q)]; e = m + np.array([r.choice([-1, 1]) * r.uniform(.02, .05), -r.uniform(.05, .13), r.normal() * .02]); w = curve(r, m, e, 0, 6, .006); s.stem(w, .0018, .0010); leaves(w, 4, .050, .2, .6)
        return s
    # Unit cell: x in -.5..5, y from .5 (attachment) down to -.5 (tip).
    main = curve(r, (0, .485, 0), (r.normal() * .06, -.36, 0), r.normal() * .05); s.stem(main, .0048, .0013)
    size = .062 if kind == 'birch' else .105; leaves(main, 25 if kind == 'birch' else 30, size)
    ns = {'birch': 16, 'sallow': 11}[kind]
    for i in range(ns):
        t = .06 + .72 * i / ns; k = int(t * 13); a = main[k]; sg = 1 if i % 2 else -1; ln = (.50 - .16 * t) * r.uniform(.66, 1.12); an = r.uniform(.45, 1.15)
        b = a + np.array([sg * math.sin(an) * ln, -math.cos(an) * ln, r.normal() * .05]); b[0] = np.clip(b[0], -.41, .41); b[1] = max(b[1], -.42)
        c = curve(r, a, b, -sg * .03); c[0] = a; s.stem(c, .0023, .0009); leaves(c, int(3 + ln * (34 if kind == 'birch' else 30)), size * .95, .12)
    return s

class Needles:
    """Conifer boughs built needle by needle. Unit cell as in Spray; colours are display values."""
    def __init__(s, seed): s.r = np.random.default_rng(seed); s.v, s.f, s.c, s.n = [], [], [], []
    def add(s, v, f, c, n): b = len(s.v); s.v += [tuple(x) for x in v]; s.f += [tuple(i + b for i in q) for q in f]; s.c += [tuple(x) for x in c]; s.n += [tuple(x) for x in n]
    def stem(s, p, r0, r1, col=(.34, .255, .18)):
        n = len(p); t = L.norm(np.gradient(p, axis=0)); sd = L.norm(np.c_[-t[:, 1], t[:, 0], np.zeros(n)]); w = np.linspace(r0, r1, n)[:, None]; V, F, C, N = [], [], [], []
        for i in range(n):
            for j in (-1, 0, 1): V.append(p[i] + sd[i] * w[i] * j + [0, 0, .001 - .001 * abs(j)]); C.append(np.array(col) * s.r.uniform(.8, 1.2)); N.append(L.norm(sd[i] * j * .8 + [0, 0, 1]))
        for i in range(n - 1):
            for j in (0, 1): a = i * 3 + j; F.append((a, a + 1, a + 4, a + 3))
        s.add(V, F, C, N)
    def needles(s, p, ln, step, tone, spread=.95, brush=0., wid=.00115):
        L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; k = max(3, int(L_[-1] / step * 3.4)); r = s.r
        for i in range(k):
            for sg in (-1, 1):
                q = (i + r.random()) / k * L_[-1]; j = min(np.searchsorted(L_, q, 'right') - 1, len(p) - 2); u = (q - L_[j]) / max(1e-9, L_[j + 1] - L_[j]); a = p[j] + (p[j + 1] - p[j]) * u; ax = L.norm(p[j + 1] - p[j]); sd = np.array([-ax[1], ax[0], 0]) * sg
                g = spread * r.uniform(.45, 1.25); up = r.normal() * .75 + .1 + brush * r.normal(); d = L.norm(ax * math.cos(g) + sd * math.sin(g) + [0, 0, up]); z = ln * r.uniform(.7, 1.12) * (1 - .35 * (q / L_[-1]) ** 3); w = L.norm(np.array([-d[1], d[0], 0])) * wid * r.uniform(.8, 1.2)
                z0 = np.array([0, 0, .004 + up * .004]); n = L.norm(sd * .55 + [0, 0, 1.]); t = tone * r.uniform(.55, 1.30) * (1 + .22 * np.clip(up, -1, 1)); young = np.clip((q / L_[-1] - .55) * 2, 0, 1) * r.random(); c = (np.array([.215, .315, .135]) * (1 - young) + np.array([.40, .50, .21]) * young) * t
                s.add([a - w * .8 + z0, a + w * .8 + z0, a + d * z * .6 + w + z0, a + d * z + z0, a + d * z * .6 - w + z0], [(0, 1, 2, 3, 4)], [c * .82, c * .82, c, c * 1.12, c], [n] * 5)

def conifer_cell(seed, kind):
    s = Needles(seed); r = s.r
    def twig(a, b, sag, ln, step, r0, tone=1., n=8): c = curve(r, a, b, sag, n, .012); c[0] = a; s.stem(c, r0, r0 * .45); s.needles(c, ln, step, tone); return c
    if kind == 'bough': # a flat branch from above: a main stem, side branches and their twigs, open between them
        m = twig((0, .49, 0), (r.normal() * .03, -.47, 0), r.normal() * .03, .021, .0065, .0046, 1., 20)
        for i in range(25):
            t = .05 + .87 * i / 25; a = m[min(18, int(t * 19))]; sg = 1 if i % 2 else -1; w = .47 * (1 - t) ** .75 * r.uniform(.62, 1.08) + .03; an = r.uniform(.72, 1.0); b = a + np.array([sg * math.sin(an) * w, -math.cos(an) * w, 0]); b[0] = np.clip(b[0], -.47, .47); c = twig(a, b, -sg * .015, .020, .0065, .0028, r.uniform(.8, 1.1))
            for j in range(int(w * 17)):
                u = .22 + .72 * (j + r.random() * .5) / max(1, int(w * 17)); a2 = c[min(6, int(u * 7))]; ax = L.norm(b - a); s2 = 1 if j % 2 else -1; an2 = r.uniform(.6, .95) * s2; d = np.array([ax[0] * math.cos(an2) - ax[1] * math.sin(an2), ax[0] * math.sin(an2) + ax[1] * math.cos(an2), 0]); l2 = w * (.40 - .22 * u) * r.uniform(.7, 1.2) + .018; twig(a2, a2 + d * l2, 0, .018, .0065, .0019, r.uniform(.75, 1.2), 5)
    elif kind == 'fringe': # a branch from the side: twigs hang from it in tassels of uneven length
        m = np.c_[np.linspace(-.495, .47, 24), .40 + .055 * np.sin(np.linspace(0, 2.6, 24)) - .10 * np.linspace(0, 1, 24) ** 2, np.zeros(24)]; s.stem(m, .0085, .003); s.needles(m, .019, .008, 1.)
        n = 44
        for i in range(n):
            t = (i + r.random()) / n; a = m[min(22, int(t * 23))]; env = .30 + .55 * math.sin(math.pi * min(1, t * .9 + .12)) ** 1.2; l = env * r.choice([.35, .55, .8, 1.]) * r.uniform(.75, 1.05); b = a + np.array([r.normal() * .03 + .05, -l, 0]); b[0] = np.clip(b[0], -.48, .48); b[1] = max(b[1], -.48); c = twig(a, b, r.normal() * .012, .018, .0066, .0021, r.uniform(.72, 1.15), 9)
            for j in range(int(l * 15)): u = r.uniform(.05, .85); a2 = c[int(u * 8)]; twig(a2, a2 + [r.choice([-1, 1]) * r.uniform(.015, .055), -r.uniform(.03, .09), 0], 0, .017, .0066, .0016, r.uniform(.72, 1.2), 4)
        for i in range(9): a = m[2 + i * 2]; twig(a, a + [r.uniform(.03, .09), r.uniform(.02, .07), 0], 0, .017, .0066, .0016, 1.1, 4)
    elif kind == 'pad': # an old pine: forked twigs that end in round brushes of long needles
        tips = []
        for i in range(17):
            an = (i / 16 - .5) * 2.7 + r.normal() * .08; l = (.80 - .25 * abs(an)) * r.uniform(.42, 1.05); b = np.array([math.sin(an) * l * .75, .47 - math.cos(an) * l, 0]); b[0] = np.clip(b[0], -.40, .40); c = curve(r, (0, .49, 0), b, r.normal() * .05, 10, .02); c[0] = (0, .49, 0); s.stem(c, .0055, .003); tips.append((c[-1], c[-1] - c[-3], r.uniform(.8, 1.2)))
            for j in range(2): a = c[r.integers(4, 8)]; d = np.array([r.choice([-1, 1]) * r.uniform(.05, .11), -r.uniform(.03, .10), 0]); s.stem(np.array([a, a + d * .5, a + d]), .003, .002); tips.append((a + d, d, r.uniform(.7, 1.1)))
        for p, d, tn in tips:
            d = L.norm(d); p = np.clip(p, -.41, .41)
            for k in range(105):
                an = r.normal() * 1.05; e = np.array([d[0] * math.cos(an) - d[1] * math.sin(an), d[0] * math.sin(an) + d[1] * math.cos(an), 0]); a = p - d * r.uniform(0, .055); z = r.uniform(.045, .078); w = np.array([-e[1], e[0], 0]) * .0021; zz = np.array([0, 0, r.uniform(.002, .03)]); c = np.array([.25, .345, .175]) * tn * r.uniform(.65, 1.3); n = L.norm(np.array([*(e[:2] * .7), 1.]))
                s.add([a - w + zz, a + w + zz, a + e * z * .6 + w + zz, a + e * z + zz, a + e * z * .6 - w + zz], [(0, 1, 2, 3, 4)], [c * .8, c * .8, c, c * 1.15, c], [n] * 5)
    else: # a dying branch: grey twigs, a few living tufts and beard lichen
        m = curve(r, (0, .49, 0), (.05, -.46, 0), .06, 18, .03); m[0] = (0, .49, 0); grey = (.42, .38, .33); s.stem(m, .0075, .003, grey)
        for i in range(19):
            t = .06 + .86 * i / 19; a = m[int(t * 17)]; sg = 1 if i % 2 else -1; w = (.42 - .22 * t) * r.uniform(.45, 1.1); b = a + np.array([sg * w * .8, -w * r.uniform(.1, .7), 0]); b[0] = np.clip(b[0], -.46, .46); c = curve(r, a, b, 0, 8, .03); c[0] = a; s.stem(c, .0042, .0022, grey)
            if r.random() < .5: s.needles(c[3:], .025, .008, r.uniform(.7, 1.))
            for j in range(4):
                a2 = c[r.integers(2, 8)]; d = a2 + np.array([sg * r.uniform(.0, .08), -r.uniform(.03, .11), 0]); e = curve(r, a2, d, 0, 5, .02); s.stem(e, .0025, .0018, grey)
                if r.random() < .42: s.needles(e, .023, .0075, r.uniform(.7, 1.1))
                elif r.random() < .5:
                    for q in range(5): g = curve(r, a2, a2 + [r.normal() * .02, -r.uniform(.05, .13), 0], 0, 5, .015); s.stem(g, .0022, .0014, (.44, .47, .36))
    return s

def render_cols(sp, out):
    S = bpy.context.scene; res = {}; v, c, n = map(np.array, (sp.v, sp.c, sp.n)); print(out, len(sp.f), 'faces', flush=True)
    for rp in ('albedo', 'normal'):
        me = bpy.data.meshes.new('s'); me.from_pydata(v.tolist(), [], sp.f); a = me.attributes.new('k', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', (np.clip(c, 0, 1) if rp == 'albedo' else n * .5 + .5).astype(np.float32).reshape(-1))
        m = bpy.data.materials.new('k'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o_, e, k = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'k'; nt.links.new(k.outputs['Vector'], e.inputs[0]); nt.links.new(e.outputs[0], o_.inputs[0]); me.materials.append(m)
        o = bpy.data.objects.new('s', me); S.collection.objects.link(o); f = f'{L.TMP}/{out}_{rp}.png'; S.render.filepath = f; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o); res[rp] = np.asarray(Image.open(f).convert('RGBA')).astype(float) / 255
    return res

def mipchain(name, rgb, a, cells, cut=.42, sharp=(1.1, .55), tags=('', '_lo')):
    """Ships our own mipmaps next to an alpha-tested atlas, as <name>_m.webp and <name>_lo_m.webp: level 1 at the left, the rest stacked at its right.
    Averaged mipmaps close the gaps between twigs and wash out their tones, so far trees turn into flat blobs. Here every level is sharpened and then
    scaled, cell by cell, until as much of it passes the alpha test as at full size."""
    blur = lambda x: (np.roll(x, 1, 0) + np.roll(x, -1, 0) + 2 * x) / 4
    soft = lambda x: blur(blur(x).swapaxes(0, 1)).swapaxes(0, 1)
    half = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, *x.shape[2:]).mean((1, 3))
    n0 = a.shape[0]; full = [(a[y * n0 // 2048:(y + h) * n0 // 2048, x * n0 // 2048:(x + w) * n0 // 2048] > cut).mean() for x, y, w, h in cells]; lev = {}; p, w = rgb * (a[..., None] + .02), a + .02; al = a
    for l in range(1, 9):
        p, w, al = half(p), half(w), half(al); c = p / w[..., None]; c = np.clip(c + sharp[1] * (c - soft(c)) * (al[..., None] > .2), 0, 1); b = np.clip(al + sharp[0] * (al - soft(al)), 0, 1); n = b.shape[0]
        for (x, y, cw, ch), f in zip(cells, full):
            t = b[y * n // 2048:max(y * n // 2048 + 1, (y + ch) * n // 2048), x * n // 2048:max(x * n // 2048 + 1, (x + cw) * n // 2048)]; k = np.linspace(.4, 5, 231); t *= k[np.argmin([abs((t * q > cut).mean() - f) for q in k])]
        lev[l] = np.concatenate([c, np.clip(b, .02, 1)[..., None]], 2)
    for tag, s0 in (('', 1), ('_lo', 2)):
        if tag not in tags: continue
        n = n0 // s0 // 2; im = np.zeros((n, n + n // 2, 4)); y = 0; im[:, :n] = lev[s0]
        for l in range(s0 + 1, 9): q = lev[l]; im[y:y + len(q), n:n + len(q)] = q; y += len(q)
        i = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('u1')); f = f'{L.OUT}/{name}{tag}_m.webp'; i.save(f + '.tmp', 'WEBP', quality=86, method=6, exact=True, alpha_quality=92); os.replace(f + '.tmp', f); print('mips', name + tag, i.size, os.path.getsize(f) // 1024, 'KB')

QUARTERS = [(x, y, 1024, 1024) for y in (0, 1024) for x in (0, 1024)]
def render(sp, out):
    S = bpy.context.scene; res = {}
    v, uv, t = map(np.array, (sp.v, sp.uv, sp.t)); names = sorted(set(sp.m))
    for rp in ('albedo', 'normal', 'leaf'):
        me = bpy.data.meshes.new('s'); me.from_pydata(v.tolist(), [], sp.f); ul = me.uv_layers.new(name='UVMap'); lv = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', lv); ul.data.foreach_set('uv', uv[lv].astype(np.float32).reshape(-1))
        ta = me.attributes.new('tint', 'FLOAT_VECTOR', 'POINT'); ta.data.foreach_set('vector', t.astype(np.float32).reshape(-1))
        for n in names: me.materials.append(leafmat(n + rp, None if n == 'stem' else n, rp))
        me.polygons.foreach_set('material_index', [names.index(x) for x in sp.m]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        o = bpy.data.objects.new('s', me); S.collection.objects.link(o); f = f'{L.TMP}/{out}_{rp}.png'; S.render.filepath = f; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o); res[rp] = np.asarray(Image.open(f).convert('RGBA')).astype(float) / 255
    return res

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; o = bpy.data.objects.new('c', c); o.location = (0, 0, 5); S.collection.objects.link(o); S.camera = o
    S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = False; S.cycles.transparent_max_bounces = 40; S.render.resolution_x = S.render.resolution_y = R; S.render.film_transparent = True
    S.view_settings.view_transform = 'Raw'; S.display_settings.display_device = 'sRGB'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.dither_intensity = 0

def dilate(rgb, a, it=9):
    """Push-pull fill so mips never bleed the clear colour."""
    levels = [(rgb * a[..., None], a)]
    while levels[-1][1].shape[0] > 4 and levels[-1][1].shape[1] > 4:
        c, w = levels[-1]; H, W = w.shape; c2 = c.reshape(H // 2, 2, W // 2, 2, -1).sum((1, 3)); w2 = w.reshape(H // 2, 2, W // 2, 2).sum((1, 3)); m = np.maximum(1, w2); levels.append((c2 / m[..., None], w2 / m))
    c, w = levels[-1]; fill = c / np.maximum(1e-4, w)[..., None]; bad = w < 1e-4; fill[bad] = fill[~bad].mean(0) if (~bad).any() else .3
    for c, w in reversed(levels[:-1]):
        up = np.asarray([[1.]]); f = fill.repeat(2, 0).repeat(2, 1); k = np.clip(w, 0, 1)[..., None]; fill = np.where(k > 1e-3, (c + f * (1 - k)), f)
    return fill
def load(p, mode='RGB', size=None):
    im = Image.open(p)
    if im.mode.startswith('I'): im = Image.fromarray((np.asarray(im).astype(float) / 257).astype('u1'))
    im = im.convert(mode)
    if size: im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im).astype(float) / 255
def save(name, rgb, a=None, q=88, aq=92, tags=('', '_lo')):
    x = np.concatenate([rgb, a[..., None]], 2) if a is not None else rgb; im = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1'))
    for tag, k in (('', 1), ('_lo', 2)):
        if tag not in tags: continue
        i = im.resize((im.width // k, im.height // k), Image.BOX) if k > 1 else im
        if k > 1 and a is not None: # keep colour out of transparent texels
            c = Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype('u1')).resize(i.size, Image.BOX); i = Image.merge('RGBA', (*c.split(), i.split()[3]))
        i.save(f'{L.TMP}/{name}{tag}.webp', quality=q, method=6, exact=True, alpha_quality=aq); os.replace(f'{L.TMP}/{name}{tag}.webp', f'{L.OUT}/{name}{tag}.webp')
    print('tex', name, tags, im.size, [os.path.getsize(f'{L.OUT}/{name}{t}.webp') // 1024 for t in tags], 'KB')

if __name__ == '__main__':
    what = sys.argv[1:] or ['spray', 'fir', 'firbark', 'bark']
    if 'spray' in what:
        setup(); A = np.zeros((2048, 2048, 4)); Nn = np.zeros((2048, 2048, 3)); Nn[:] = (.5, .5, 1); lf = np.zeros((2048, 2048))
        for i, (sd, k) in enumerate([(11, 'weep'), (12, 'weep'), (13, 'birch'), (21, 'sallow')]):
            r = render(spray(sd, k), f'spray{i}'); y, x = (i // 2) * R, (i % 2) * R; al = r['albedo'][..., 3]
            A[y:y + R, x:x + R, :3] = r['albedo'][..., :3]; A[y:y + R, x:x + R, 3] = al; w = r['normal'][..., 3:]; Nn[y:y + R, x:x + R] = r['normal'][..., :3] * w + Nn[y:y + R, x:x + R] * (1 - w); lf[y:y + R, x:x + R] = r['leaf'][..., 0]
        rgb = dilate(A[..., :3], (A[..., 3] > .6) * 1.); save('leaf_d', rgb, A[..., 3]); lf = dilate(lf[..., None].repeat(3, 2), A[..., 3])[..., 0]; Nn[..., 2] = lf; save('leaf_n', Nn); mipchain('leaf_d', rgb, A[..., 3], QUARTERS)
    if 'fir' in what:
        setup(); A = np.zeros((2048, 2048, 4)); Nn = np.zeros((2048, 2048, 3)); Nn[:] = (.5, .5, 1)
        for i, (sd, k) in enumerate([(31, 'bough'), (32, 'fringe'), (33, 'pad'), (34, 'dying')]):
            q = render_cols(conifer_cell(sd, k), f'fir{i}'); y, x = (i // 2) * R, (i % 2) * R; A[y:y + R, x:x + R] = q['albedo']; w = q['normal'][..., 3:]; Nn[y:y + R, x:x + R] = q['normal'][..., :3] * w + Nn[y:y + R, x:x + R] * (1 - w)
        rgb = dilate(A[..., :3], (A[..., 3] > .6) * 1.); green = np.clip((rgb[..., 1] - rgb[..., 0] * 1.02) * 14, 0, 1); save('fir_d', rgb, A[..., 3]); Nn[..., 2] = green; save('fir_n', Nn); mipchain('fir_d', rgb, A[..., 3], QUARTERS)
    if 'firbark' in what: # old conifer bark: upright plates that flake in layers, split by deep dark furrows
        n = 1024; r = np.random.default_rng(8); fy, fx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n), indexing='ij')
        def nz(x, y): q = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * np.exp(-2 * np.pi ** 2 * ((fx * x) ** 2 + (fy * y) ** 2))).real; return (q - q.mean()) / q.std()
        yy, xx = np.mgrid[0:n, 0:n] / n
        def plates(cols, rows, warp): # tileable cells; returns the way to the nearest furrow and a value per cell
            C = np.array([((i + .5 * (j % 2) + r.uniform(-.32, .32)) / cols, (j + r.uniform(-.38, .38)) / rows) for j in range(rows) for i in range(cols)]); v = r.random(len(C)); X = xx + warp * nz(26, 60) / n; Y = yy + warp * 2 * nz(40, 40) / n; d1 = np.full((n, n), 9.); d2 = d1.copy(); w = np.zeros((n, n))
            for (cx, cy), t in zip(C, v):
                dx = np.abs(X - cx) % 1; dy = np.abs(Y - cy) % 1; d = np.hypot(np.minimum(dx, 1 - dx) * cols, np.minimum(dy, 1 - dy) * rows * .62); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); w = np.where(m, t, w); d1 = np.where(m, d, d1)
            return d2 - d1, w
        ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); e, w = plates(9, 5, 24); e2, w2 = plates(21, 24, 9); e3, _ = plates(13, 4, 20)
        fur = ss(.0, .30, e + .07 * nz(4, 11)) * (.55 + .45 * ss(.0, .20, e3 + .05 * nz(4, 9))); layer = ss(.0, .22, e2 + .08 * nz(3, 5)); grain = nz(1.2, 5); hgt = fur * (.62 + .22 * w2 + .16 * w) * (.86 + .14 * layer) + .022 * grain
        col = (np.array([.40, .335, .285]) * (.74 + .34 * w2 + .16 * w)[..., None] + np.array([.05, .02, .0]) * nz(30, 60)[..., None] * .3) * (.80 + .20 * layer)[..., None]; col = np.array([.135, .098, .078]) * (1 - fur[..., None]) + col * fur[..., None]
        lichen = ss(.9, 1.6, nz(17, 24) + .35 * nz(4, 4))[..., None] * fur[..., None] * .35; col = col * (1 - lichen) + np.array([.37, .385, .31]) * lichen; col *= (1 + .11 * grain + .09 * nz(1.2, 1.2))[..., None]; lin = (np.clip(col, 0, 1) ** 2.2).mean(); col = np.clip(col, 0, 1) * (.062 / lin) ** (1 / 2.2)
        dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 5.; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 5.; nn = L.norm(np.stack([-dx, dy, np.ones_like(dx)], 2)) * .5 + .5; nn[..., 2] = np.clip(.97 - .22 * fur * layer, 0, 1); save('bark_d', col, q=80); save('bark_n', nn, q=78)
    if 'bark' in what:
        W, H = 1024, 2048; r = np.random.default_rng(5); src = load(f'{L.PH}/japanese_sycamore/Diffuse.jpg')
        lum = Image.fromarray((src.mean(2) * 255).astype('u1')); print('bark src', src.shape)
        def tile(im): 
            a = np.asarray(im.resize((W, W), Image.LANCZOS)).astype(float) / 255; return np.concatenate([a, a[::-1]])[:H]
        g = tile(lum); blur = lambda a, x, y=None: np.fft.ifft2(np.fft.fft2(a) * np.outer(np.exp(-2 * (np.pi * np.fft.fftfreq(H) * (y or x)) ** 2), np.exp(-2 * (np.pi * np.fft.fftfreq(W) * x) ** 2))).real
        def nz(x, y): n = blur(r.normal(size=(H, W)), x, y); return (n - n.mean()) / n.std()
        det = g - blur(g, 24); base = np.array([.60, .575, .525]) * (1 + .055 * nz(60, 16) + .05 * nz(5, 1.2))[..., None]
        base += np.array([.045, .0, -.05]) * np.clip(nz(70, 40), 0, 3)[..., None] * .6; base *= 1 + det[..., None] * .55
        hgt = det * .5 + .06 * nz(6, 1.4)
        yy, xx = np.mgrid[0:H, 0:W]; dark = np.zeros((H, W))
        def stamp(cx, cy, hw, hh, fn):
            X = np.arange(int(cx - hw), int(cx + hw) + 1); Y = np.arange(int(cy - hh), int(cy + hh) + 1); gx, gy = np.meshgrid((X - cx) / hw, (Y - cy) / hh); v = np.clip(fn(gx, gy), 0, 1); ix = np.ix_(Y % H, X % W); dark[ix] = np.maximum(dark[ix], v)
        for _ in range(520): # lenticels
            w = r.gamma(2.2, 13) + 5; h = r.uniform(1.6, 4.2); stamp(r.random() * W, r.random() * H, w, h * 1.5, lambda x, y: (1.15 - (np.abs(x) ** 2.2 + np.abs(y) ** 1.7)) * 1.3 * r.uniform(.5, .95))
        for _ in range(15): # old branch chevrons
            w = r.uniform(55, 120); h = w * r.uniform(.35, .6); ph = r.normal(size=8)
            stamp(r.random() * W, r.random() * H, w, h, lambda x, y: (1 - np.abs(x) ** 1.4 - np.abs((y + .25 - np.abs(x) * .75) * (2.0 + .3 * np.sin(x * 9 + ph[0])) + .14 * np.sin(x * 23 + ph[1])) ** 1.5) * 1.7)
        rough = np.clip((nz(16, 26) + .7 * nz(5, 9) + .35 * nz(2, 3) - 1.45) * 1.4, 0, 1); dark = np.clip(np.maximum(dark, rough) * (1 + .3 * nz(3, 2)), 0, 1); dark = np.clip(blur(dark, .8), 0, 1)
        lip = np.clip(np.roll(dark, 3, 0) - dark, 0, 1); col = base * (1 - dark[..., None]) + np.array([.115, .10, .09]) * (1 + det[..., None] * 1.6 + .25 * nz(2, 2)[..., None]) * dark[..., None]; col = col * (1 + .14 * lip[..., None])
        hgt = hgt - dark * .28 + lip * .2; dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 3.4; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 3.4; n = L.norm(np.stack([-dx, dy, np.ones_like(dx)], 2)) * .5 + .5; n[..., 2] = np.clip(.62 + .3 * dark, 0, 1)
        save('birch_d', col, q=76); save('birch_n', n, q=76)
