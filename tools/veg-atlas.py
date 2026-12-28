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
        return (.5 - (.045 + .03 * r.random() if y > .9 else r.normal() * .008), .92 + r.random() * .15, .72 + r.random() * .34)
    def leaves(pts, n, size, a0=.08, hang=.25):
        T = np.linspace(a0, 1, n)
        for i, t in enumerate(T):
            q = t * (len(pts) - 1); k = min(int(q), len(pts) - 2); at = pts[k] + (pts[k + 1] - pts[k]) * (q - k); ax = L.norm(pts[k + 1] - pts[k]); sd = np.cross(ax, [0, 0, 1.]) * (1 if i % 2 else -1)
            last = i == n - 1; d = ax * (1 if last else r.uniform(.25, .8)) + sd * (0 if last else r.uniform(.5, 1.1)) + np.array([0, -hang, r.normal() * .35])
            src = (SALLOW if kind == 'sallow' else (BIRCH if r.random() < .6 else BIRCH2))[r.integers(4 if kind == 'sallow' else 6)]
            z = size * r.uniform(.68, 1.1) * (1 - .25 * t); st = at + L.norm(d) * z * .18; s.stem(np.stack([at, (at + st) / 2, st]), .0013, .0009) if kind != 'sallow' else 0
            s.leaf(src, at + L.norm(d) * z * (.12 if kind != 'sallow' else 0), d, z, r.uniform(0, .45), tint())
    if kind == 'weep': # birch: a few long thin shoots that hang almost straight down, with air between them
        n = 7; xs = (np.arange(n) - (n - 1) / 2) * .118 + r.normal(size=n) * .03; r.shuffle(xs)
        s.stem(np.array([[xs.min() * .5, .455, 0], [0, .487, 0], [xs.max() * .5, .455, 0]]), .003, .003)
        for i, x in enumerate(xs):
            a = np.array([x * .45, .47, 0]); ln = r.uniform(.28, .82) if i else .9; k = np.linspace(0, 1, 16)[:, None]; bow = np.minimum(1, k * 3.2) ** .6; wob = np.cumsum(r.normal(0, .0045, (16, 3)), 0)
            c = np.concatenate([a[0] + (x - a[0]) * bow + r.normal() * .05 * k * k, a[1] - ln * k, r.normal() * .05 * k], 1) + wob * k; c[:, 0] = np.clip(c[:, 0], -.44, .44); s.stem(c, .0024, .0008)
            leaves(c, int(ln * 38), .056, .05, .7)
        return s
    # Unit cell: x in -.5..5, y from .5 (attachment) down to -.5 (tip).
    main = curve(r, (0, .485, 0), (r.normal() * .06, -.36, 0), r.normal() * .05); s.stem(main, .0048, .0013)
    size = .068 if kind == 'birch' else .13; leaves(main, 24, size)
    ns = {'birch': 13, 'sallow': 9}[kind]
    for i in range(ns):
        t = .06 + .72 * i / ns; k = int(t * 13); a = main[k]; sg = 1 if i % 2 else -1; ln = (.44 - .2 * t) * r.uniform(.6, 1.15); an = r.uniform(.35, .95)
        b = a + np.array([sg * math.sin(an) * ln, -math.cos(an) * ln, r.normal() * .05]); b[0] = np.clip(b[0], -.41, .41); b[1] = max(b[1], -.42)
        c = curve(r, a, b, -sg * .03); c[0] = a; s.stem(c, .0023, .0009); leaves(c, int(5 + ln * (30 if kind == 'birch' else 24)), size * .95, .12)
    return s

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
def save(name, rgb, a=None, q=88, aq=92):
    x = np.concatenate([rgb, a[..., None]], 2) if a is not None else rgb; im = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1'))
    for tag, k in (('', 1), ('_lo', 2)):
        i = im.resize((im.width // k, im.height // k), Image.BOX) if k > 1 else im
        if k > 1 and a is not None: # keep colour out of transparent texels
            c = Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype('u1')).resize(i.size, Image.BOX); i = Image.merge('RGBA', (*c.split(), i.split()[3]))
        i.save(f'{L.TMP}/{name}{tag}.webp', quality=q, method=6, exact=True, alpha_quality=aq); os.replace(f'{L.TMP}/{name}{tag}.webp', f'{L.OUT}/{name}{tag}.webp')
    print('tex', name, im.size, os.path.getsize(f'{L.OUT}/{name}.webp') // 1024, 'KB')

if __name__ == '__main__':
    what = sys.argv[1:] or ['spray', 'fir', 'bark']
    if 'spray' in what:
        setup(); A = np.zeros((2048, 2048, 4)); Nn = np.zeros((2048, 2048, 3)); Nn[:] = (.5, .5, 1); lf = np.zeros((2048, 2048))
        for i, (sd, k) in enumerate([(11, 'weep'), (12, 'weep'), (13, 'birch'), (21, 'sallow')]):
            r = render(spray(sd, k), f'spray{i}'); y, x = (i // 2) * R, (i % 2) * R; al = r['albedo'][..., 3]
            A[y:y + R, x:x + R, :3] = r['albedo'][..., :3]; A[y:y + R, x:x + R, 3] = al; w = r['normal'][..., 3:]; Nn[y:y + R, x:x + R] = r['normal'][..., :3] * w + Nn[y:y + R, x:x + R] * (1 - w); lf[y:y + R, x:x + R] = r['leaf'][..., 0]
        rgb = dilate(A[..., :3], (A[..., 3] > .6) * 1.); save('leaf_d', rgb, A[..., 3]); lf = dilate(lf[..., None].repeat(3, 2), A[..., 3])[..., 0]; Nn[..., 2] = lf; save('leaf_n', Nn)
    if 'fir' in what:
        t = f'{L.PH}/fir_tree_01/textures/fir_tree_01_twig_'; a = load(t + 'alpha_2k.png', 'L'); d = load(t + 'diff_2k.png'); n = load(t + 'nor_gl_2k.png'); m = load(t + 'mask_2k.png', 'L')
        save('fir_d', d, a); n[..., 2] = m; save('fir_n', n)
        b = f'{L.PH}/fir_tree_01/textures/fir_tree_01_'
        for k in ('bark',):
            save(f'{k}_d', load(f'{b}{k}_diff_2k.png', size=2048 if k != 'bark' else 1024), q=84); n = load(f'{b}{k}_nor_gl_2k.png', size=1024); n[..., 2] = load(f'{b}{k}_rough_2k.png', 'L', 1024); save(f'{k}_n', n, q=84)
    if 'bark' in what:
        W, H = 1024, 2048; r = np.random.default_rng(5); src = load(f'{L.PH}/japanese_sycamore/Diffuse.jpg')
        lum = Image.fromarray((src.mean(2) * 255).astype('u1')); print('bark src', src.shape)
        def tile(im): 
            a = np.asarray(im.resize((W, W), Image.LANCZOS)).astype(float) / 255; return np.concatenate([a, a[::-1]])[:H]
        g = tile(lum); blur = lambda a, x, y=None: np.fft.ifft2(np.fft.fft2(a) * np.outer(np.exp(-2 * (np.pi * np.fft.fftfreq(H) * (y or x)) ** 2), np.exp(-2 * (np.pi * np.fft.fftfreq(W) * x) ** 2))).real
        def nz(x, y): n = blur(r.normal(size=(H, W)), x, y); return (n - n.mean()) / n.std()
        det = g - blur(g, 24); base = np.array([.70, .67, .61]) * (1 + .055 * nz(60, 16) + .05 * nz(5, 1.2))[..., None]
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
        rough = np.clip((nz(16, 26) + .7 * nz(5, 9) + .35 * nz(2, 3) - 1.75) * 1.4, 0, 1); dark = np.clip(np.maximum(dark, rough) * (1 + .3 * nz(3, 2)), 0, 1); dark = np.clip(blur(dark, .8), 0, 1)
        lip = np.clip(np.roll(dark, 3, 0) - dark, 0, 1); col = base * (1 - dark[..., None]) + np.array([.115, .10, .09]) * (1 + det[..., None] * 1.6 + .25 * nz(2, 2)[..., None]) * dark[..., None]; col = col * (1 + .14 * lip[..., None])
        hgt = hgt - dark * .28 + lip * .2; dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 3.4; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 3.4; n = L.norm(np.stack([-dx, dy, np.ones_like(dx)], 2)) * .5 + .5; n[..., 2] = np.clip(.62 + .3 * dark, 0, 1)
        save('birch_d', col); save('birch_n', n)
