"""Packs scanned CC0 materials into the two-image layers used by the actor shader, and authors quilt, skin, hair and eye maps.
n_<layer>.webp = normal.xy, ao;  s_<layer>.webp = roughness, normalised luminance, metalness."""
import numpy as np, os, glob, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = ROOT + '/.cache/actors/tex/'; O = ROOT + '/public/assets/actors/tex/'; os.makedirs(O, exist_ok=True)
SK = ROOT + '/.cache/actors/packs/x_makehuman_system_assets_cc0/'
N = 1024; rng = np.random.default_rng(7)
def img(p, mode='RGB', n=N): return np.asarray(Image.open(p).convert(mode).resize((n, n), Image.LANCZOS), np.float32) / 255
def save(a, name, q=90): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(O + name + '.part', 'WEBP', quality=q, method=5, **({'exact': True} if a.shape[-1] == 4 else {})); os.replace(O + name + '.part', O + name + '.webp')
def tolin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def tos(c): c = np.maximum(c, 0); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def blur(a, r):
    """Wrapping gaussian through the FFT, so tiles stay seamless."""
    fy, fx = np.fft.fftfreq(a.shape[0]), np.fft.rfftfreq(a.shape[1]); g = np.exp(-2 * (np.pi * r) ** 2 * (fy[:, None] ** 2 + fx[None] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * g, a.shape)
def noise(r, n=N): a = blur(rng.normal(size=(n, n)), r); return (a - a.mean()) / a.std()
def normal(h, k): # h in pixels
    x = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k / 2; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k / 2; z = 1 / np.sqrt(1 + x * x + y * y); return np.stack([-x * z, y * z, z], -1) # image rows run down, uv v runs up
def pack(name, nor, ao, rough, lum, metal=None):
    lum = tolin(lum) if lum.ndim == 2 else tolin(lum) @ [.2126, .7152, .0722]; lum = lum / lum.mean() * .5
    save(np.stack([nor[..., 0] * .5 + .5, nor[..., 1] * .5 + .5, ao], -1), 'n_' + name, 92); save(np.stack([rough, tos(np.clip(lum, 0, 1)), np.zeros_like(rough) if metal is None else metal], -1), 's_' + name, 86)
def scan(name, src, k=1.0, contrast=1.0, metal=None, rough=(1, 0)):
    d = T + src + '/'
    if os.path.exists(d + 'diff.jpg'): c, n, r, a = [img(d + f + '.jpg') for f in ('diff', 'nor', 'rough', 'ao')]
    else:
        g = lambda s: glob.glob(d + '*' + s + '.jpg'); c, n, r = img(g('_Color')[0]), img(g('_NormalGL')[0]), img(g('_Roughness')[0]); a = img(g('_AmbientOcclusion')[0]) if g('_AmbientOcclusion') else np.ones_like(c)
    n = n * 2 - 1; n[..., :2] *= k; n /= np.linalg.norm(n, axis=-1, keepdims=True); l = c.mean(-1); l = l.mean() + (l - l.mean()) * contrast; m = None
    if metal == 'rust': m = np.clip(1 - (c[..., 0] - c[..., 2]) * 4, 0, 1)
    elif metal: m = np.full(l.shape, metal)
    pack(name, n, a[..., 0], np.clip(r[..., 0] * rough[0] + rough[1], 0, 1), np.clip(l, 0.02, 1), m); return n, a[..., 0], r[..., 0], l
LAYERS = ['linen', 'wool', 'boucle', 'leather', 'hide', 'quilt', 'iron', 'brass', 'wood', 'bark', 'moss', 'fleece', 'waxed', 'bone', 'pores', 'twill', 'shield']
def fabrics():
    ln = scan('linen', 'rough_linen', 1.3, 1.6); scan('wool', 'caban', 1.6, 1.8); scan('boucle', 'wool_boucle', 1.4, .5); scan('hide', 'brown_leather', 1.4, 1.5, rough=(.9, 0))
    lw = scan('leather', 'Leather014', 1.3, 1.5); scan('iron', 'Metal056B', 1.0, 1, 'rust', (.8, .16)); scan('brass', 'Metal048C', 1, 1, .95, (.9, .08)); scan('wood', 'Wood060', 1.3, 1.5); scan('bark', 'Bark012', 1.2, 1.3)
    scan('moss', 'Moss002', 1.2, 1.4); scan('fleece', 'curly_teddy_natural', 1.6, 2.2); scan('twill', 'Fabric030', 1.6, 1.6)
    y, x = np.mgrid[0:N, 0:N] / N
    # Quilt: vertical channels sewn through wadding; stitches pull the cloth into small cross puckers.
    ch = 6; wob = noise(60) * .010; u = (x + wob * .25) * ch; d = np.abs(u % 1 - .5) * 2; puff = np.sqrt(np.clip(1 - d ** 2.6, 0, 1)); st = 26
    ph = np.floor(u).astype(int) * .37; puck = np.sin((y * st + ph + noise(40) * .22) * 2 * np.pi) * np.exp(-((1 - d) / .34) ** 2); fold = blur(rng.normal(size=(N, N)) , 9); fold = fold / fold.std() * (1 - d)
    h = puff * 17 + puck * 2.0 + fold * 1.1; seam = np.exp(-((1 - d) * N / ch / 2 / 2.4) ** 2); dash = (np.sin((y * st * 2) * 2 * np.pi) > -.35); h -= seam * 2.5; h += seam * dash * 3.2
    n = normal(h, .8); w = np.tile(ln[0][::2, ::2], (2, 2, 1)); n[..., :2] += w[..., :2] * .8; n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(.42 + .58 * puff ** .7 + .12 * dash * seam, 0, 1)
    pack('quilt', n, ao, np.clip(.86 + .06 * noise(20) * .3, 0, 1), np.clip(np.tile(ln[3][::2, ::2], (2, 2)) * (.86 + .14 * puff) + seam * dash * .12, 0.02, 1))
    # Waxed cloth: tight weave under a dressing that cracks pale along creases and shines where it pools.
    t = np.tile(ln[0][::2, ::2], (2, 2, 1)); cr = np.abs(noise(16)); cr2 = np.abs(noise(7)); crack = np.exp(-(cr / .06) ** 2) * (noise(50) > -.2) + .6 * np.exp(-(cr2 / .05) ** 2) * (noise(70) > .5); crack = blur(crack, .8); wax = noise(38)
    n = normal(noise(16) * 2.2 + noise(45) * 4 - crack * .15, .8); n[..., :2] += t[..., :2] * .55; n /= np.linalg.norm(n, axis=-1, keepdims=True)
    pack('waxed', n, np.clip(1 - crack * .2, 0, 1), np.clip(.56 + wax * .05 + crack * .22, .3, .95), np.clip(.62 + .035 * wax + .07 * crack + .018 * noise(3), 0.05, 1))
    g = np.abs(noise(5) * .6 + blur(rng.normal(size=(N, N)), 1.2) * 1.2); s = blur(np.repeat(rng.normal(size=(1, N)), N, 0) + rng.normal(size=(N, N)) * .3, 1.1); s = s / s.std()
    pack('bone', normal(s * .8 + noise(24) * 1.5, .7), np.clip(1 - np.clip(-s, 0, 3) * .16, 0, 1), np.clip(.55 + .08 * noise(18), 0, 1), np.clip(.5 + s * .07 + noise(40) * .06, .05, 1))
    # Skin micro relief: jittered cell pattern gives pores joined by fine furrows.
    k = 64; q = rng.random((k, k, 2)); best = np.full((2, N, N), 9.); gx, gy = np.meshgrid(np.arange(N) * k / N, np.arange(N) * k / N); ix, iy = gx.astype(int), gy.astype(int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            c = q[(iy + a) % k, (ix + b) % k]; dd = np.hypot(ix + b + c[..., 0] - gx, iy + a + c[..., 1] - gy); lo = np.minimum(best[0], dd); best[1] = np.minimum(np.maximum(best[0], dd), best[1]); best[0] = lo
    furrow = np.exp(-((best[1] - best[0]) / .16) ** 2); pore = np.exp(-(best[0] / .2) ** 2) * (noise(2.5) > .1); h = -furrow * 1.6 - pore * 2.8 + noise(1.6) * .25
    pack('pores', normal(h, .7), np.clip(1 - pore * .5, 0, 1), np.clip(.5 + furrow * .1 + pore * .2, 0, 1), np.clip(.5 - pore * .1 - furrow * .03, .05, 1))
def shield():
    """A shard of a great cast bell: brown bronze, brighter where hands and weather rub, green creeping in from the lip and the breaks.
    Marks are the founders' own: three plain cast rings and a row of tally notches."""
    y, x = np.mgrid[0:N, 0:N] / N; soft = lambda d, w=2.5: np.clip(.5 + d * N / w, 0, 1); r = np.hypot((x - .5) * .60, y - .34); g = lambda d, w: np.exp(-(d / w) ** 2)
    bands = sum(g(y - c, .0065) * a for c, a in ((.085, 1), (.112, .7), (.60, 1), (.632, .8), (.664, 1), (.90, .9))); rings = sum(g(r - c, .0050) for c in (.055, .095, .135)); k = np.abs((x * 15) % 1 - .5) / 15 * .60; notch = soft(.006 - k) * soft(.030 - np.abs(y - .755)) * (np.floor(x * 15) % 5 != 4) * (np.abs(x - .5) < .43)
    ham = noise(26) * .5 + noise(11) * .35; pit = np.clip(noise(2.2) - 1.7, 0, 1) * np.clip(noise(30) + .3, 0, 1); crack = np.abs(x - .73 - .05 * np.sin(y * 9) - .012 * np.sin(y * 41)); crack = g(crack, .0028) * (y < .47)
    h = bands * 9 + rings * 7 - notch * 8 + ham * 1.0 - pit * 4 - crack * 7; n = normal(h, .8); low = np.clip(blur(h, 7) - h, 0, 4) / 4
    edge = np.maximum(np.clip((y - .80) / .16, 0, 1), np.maximum(np.clip((np.abs(x - .5) - .41) / .09, 0, 1), np.clip((.055 - y) / .05, 0, 1))); run = np.repeat(noise(9)[:1], N, 0) * .22 + noise(34) * .28 + noise(7) * .20
    green = np.clip((edge * .95 + low * 1.7 + crack * .9 + run - .62) * 2.0, 0, 1); rub = np.clip((bands + rings) * .8 + ham * .12, 0, 1) * (1 - green)
    dark, mid, hi = np.array([.085, .050, .024]), np.array([.225, .132, .058]), np.array([.50, .325, .155]); t = np.clip(.45 + .22 * ham + .10 * noise(4), 0, 1)[..., None]; c = dark * (1 - t) + mid * t; c = c * (1 - rub[..., None]) + hi * rub[..., None]
    gt = np.clip(.5 + .3 * noise(6), 0, 1)[..., None]; vg = np.array([.040, .066, .050]) * (1 - gt) + np.array([.098, .138, .106]) * gt; c = c * (1 - green[..., None]) + vg * green[..., None]; c *= (1 - .55 * low - .7 * crack)[..., None]
    save(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(1 - low * .8 - crack * .5, 0, 1)], -1), 'n_shield', 92); save(tos(c), 's_shield', 92)
def skin(name, layers, tint=(1, 1, 1), sat=1.0, weather=0.0, n=2048, freckle=0.0, seed=1, marks=None):
    """Blend MakeHuman CC0 skins in linear light, then add sun, blotches and freckles. The alpha channel is unused."""
    r = np.random.default_rng(seed); c = sum(tolin(img(p, n=n)) * w for p, w in layers) / sum(w for _, w in layers); l = c @ [.2126, .7152, .0722]; c = l[..., None] + (c - l[..., None]) * sat; c = c * np.array(tint)
    global rng; rng = r
    if weather:
        c *= (1 + noise(60, n)[..., None] * .05 * weather * np.array([.6, 1, 1.2])) * (1 + noise(9, n)[..., None] * .045 * weather * np.array([.5, 1, 1.1])) * (1 + noise(2, n)[..., None] * .03 * weather)
    if freckle: f = np.clip(noise(2.4, n) - 1.35, 0, 1) * np.clip(noise(90, n) * .4 + .7, 0, 1); c *= 1 - f[..., None] * freckle * np.array([.45, .7, .85])
    line = np.zeros((n, n)); sun = np.zeros((n, n))
    if marks:
        def stamp(a, u, v, r_, k):
            x, y = u * n, (1 - v) * n; R = int(r_ * 3) + 1; x0, y0 = int(x), int(y); ys, xs = np.mgrid[max(0, y0 - R):min(n, y0 + R + 1), max(0, x0 - R):min(n, x0 + R + 1)]; g = k * np.exp(-((xs - x) ** 2 + (ys - y) ** 2) / r_ ** 2); w_ = a[ys[0, 0]:ys[-1, 0] + 1, xs[0, 0]:xs[0, -1] + 1]; np.maximum(w_, g, out=w_)
        for u, v, r_, k in marks['lines']: stamp(line, u, v, r_, k)
        for u, v, r_, k in marks['sun']: stamp(sun, u, v, r_, k)
        blot = np.clip(noise(13, n) * .7 + noise(5, n) * .5 - .15, 0, 1.6) * sun; c *= 1 - blot[..., None] * .20 * np.array([.62, .92, 1.0]); c *= 1 + (sun * noise(30, n))[..., None] * .06 * np.array([1, -.5, -.6]); spot = np.clip(noise(3.4, n) - 1.5, 0, 1) * sun; c *= 1 - np.clip(spot, 0, .8)[..., None] * .55 * np.array([.6, .85, .95]); c *= 1 - line[..., None] * .26 * np.array([.8, 1, 1])
    save(tos(c), 'skin_' + name, 88)
    det = l / np.maximum(blur(l, 5 * n / 2048 + 1), 1e-3); h = np.clip(det - 1, -.3, .3) * 7 - line * 1.5; nn = normal(h, 1.0)
    save(np.stack([nn[..., 0] * .5 + .5, nn[..., 1] * .5 + .5, np.ones_like(l)], -1), 'skinn_' + name, 88)
def S(k): return glob.glob(f'{SK}skins/{k}/*diffuse*.png')[0]
def face_marks():
    """Where Isaura's age sits, found on her own face and carried into texture space: crow's feet, brow, frown and under-eye lines, sun on the high places."""
    sys.path.insert(0, ROOT + '/tools'); import actor_dress as D, math; src = open(ROOT + '/tools/actor-isaura.py').read(); env = dict(vars(D)); D.clear(); exec(src[src.index('b = Body('):src.index('J = b.joint')], env); b = env['b']; from mathutils import Vector; r = np.random.default_rng(4)
    def uv(x, y):
        h = b.bvh.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), 1.); q, t = b.body[h[2]], b.bodyt[h[2]]; w = 1 / (np.linalg.norm(b.v[q] - np.array(h[0]), axis=1) + 1e-5) ** 2; best = None
        for a in range(1, len(q) - 1):  # barycentric in the fan triangle that holds the point
            A, B_, C = b.v[q[0]], b.v[q[a]], b.v[q[a + 1]]; m = np.stack([B_ - A, C - A], 1); s, *_ = np.linalg.lstsq(m, np.array(h[0]) - A, rcond=None); e = -min(s[0], s[1], 1 - s.sum())
            if best is None or e < best[0]: best = (e, b.vt[t[0]] * (1 - s.sum()) + b.vt[t[a]] * s[0] + b.vt[t[a + 1]] * s[1])
        return best[1][:2]
    e = b.joint['eye.L']; L_, S_ = [], []
    def line(pts, w=1.5, k=1.):
        p = np.array(pts, float); t = np.linspace(0, 1, 70); q = np.stack([np.interp(t, np.linspace(0, 1, len(p)), p[:, i]) for i in (0, 1)], 1)
        for i, (x, y) in enumerate(q): f = math.sin(math.pi * min(1, t[i] * 1.15 + .04)) ** .6; L_.append((*uv(x, y), w * (.6 + .5 * f), k * f))
    for s_ in (1, -1):
        X = lambda x: s_ * x
        for a, l, k in ((34, .013, .55), (17, .018, .9), (1, .020, 1.), (-16, .017, .85), (-33, .012, .5)):
            a += r.normal(0, 3); o = np.array([e[0] + .0195, e[1] - .001 + math.sin(math.radians(a)) * .004]); d = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))]); m = o + d * l * .5 + [0, -.0008]; line([(X(o[0]), o[1]), (X(m[0]), m[1]), (X(o[0] + d[0] * l), o[1] + d[1] * l - .001)], 1.6, k)
        line([(X(e[0] - .012), e[1] - .0125), (X(e[0]), e[1] - .0165), (X(e[0] + .015), e[1] - .0135)], 1.7, .7); line([(X(e[0] - .009), e[1] - .017), (X(e[0] + .003), e[1] - .0215), (X(e[0] + .014), e[1] - .019)], 1.5, .45)
        line([(X(.0065), e[1] + .013), (X(.0055), e[1] + .021), (X(.007), e[1] + .030)], 1.7, .75)
        for dx, dy, rr, k in ((.006, -.026, 95, 1.), (.018, -.012, 60, .7), (-.004, .046, 85, .8)): S_.append((*uv(X(e[0] + dx), e[1] + dy), rr, k))
    for y, w, k in ((.040, .030, .5), (.051, .036, .8), (.062, .030, .6)): line([(-w, e[1] + y - .003), (-w * .4, e[1] + y + .001), (0, e[1] + y - .001), (w * .5, e[1] + y + .0015), (w, e[1] + y - .003)], 1.7, k)
    S_.append((*uv(0, e[1] - .022), 70, 1.)); return dict(lines=L_, sun=S_)
def skins():
    skin('isaura', [(S('middleage_caucasian_female'), .50), (S('middleage_african_female'), .62)], (.84, .73, .62), .86, 1.7, freckle=.8, marks=face_marks())
    if 'hero' in sys.argv: return
    skin('fair_f', [(S('middleage_caucasian_female'), 1)], (.86, .76, .70), 1.0, 1.1, 1024, .4, 2); skin('fair_m', [(S('middleage_caucasian_male'), 1)], (.80, .66, .58), 1.0, 1.4, 1024, .2, 3)
    skin('old_f', [(S('old_caucasian_female'), 1)], (.84, .72, .66), .95, 1.4, 1024, .5, 4); skin('old_m', [(S('old_caucasian_male'), 1)], (.70, .62, .60), .9, 1.6, 1024, .3, 5)
    skin('dark_m', [(S('middleage_african_male'), 1), (S('middleage_caucasian_male'), .22)], (.95, .88, .84), 1.0, 1.0, 1024, 0, 6); skin('tan_f', [(S('middleage_caucasian_female'), .5), (S('middleage_african_female'), .7)], (.86, .8, .74), 1, 1, 1024, 0, 7)
    skin('drowned', [(S('old_caucasian_male'), 1)], (.33, .40, .36), .35, 3.0, 1024, 0, 8)
def hair():
    """Four card columns, dense to wispy. R strand shade, G per-strand id, B depth in the lock, A coverage."""
    W, H = 1024, 1024; A = np.zeros((H, W, 4), np.float32); r = np.random.default_rng(3); ys = np.arange(H); t = ys / (H - 1)
    for col, (cnt, spread, taper) in enumerate([(620, .47, .25), (420, .45, .45), (210, .44, .7), (70, .44, .8)]):
        for k in range(cnt):
            z = k / cnt; x0 = r.normal(0, .36) if col else r.uniform(-1, 1); x0 = np.clip(x0, -1, 1); end = r.uniform(.72, 1.0) if col < 2 else r.uniform(.5, 1.); wave = r.normal(0, .05) * np.sin(t * r.uniform(2, 7) + r.uniform(0, 6)) + r.normal(0, .06) * t
            x = (.5 + spread * np.clip(x0 * (1 - taper * t ** 1.5) + wave, -1, 1)) * W / 4; wd = r.uniform(.8, 1.7); sh, idv = .35 + .65 * z * r.uniform(.75, 1.0), r.random(); a = np.clip((end - t) / .12, 0, 1) * np.clip(t / r.uniform(.01, .09), 0, 1)
            xi = np.floor(x).astype(int)
            for o in (-1, 0, 1, 2):
                q = xi + o; ok = (q >= 1) & (q < W // 4 - 1); c = np.clip(wd * .5 + .5 - np.abs(q + .5 - x), 0, 1) * a; c = c * ok; q = np.clip(q, 0, W // 4 - 1) + col * W // 4; p = A[ys, q]; c = c[:, None]
                A[ys, q] = np.concatenate([p[:, :3] * (1 - c) + np.array([sh, idv, z]) * c, p[:, 3:] + (1 - p[:, 3:]) * c], 1)
    # Strands use the top three quarters; brows (three shapes) and lashes share the bottom strip.
    A = np.asarray(Image.fromarray((A * 255).astype(np.uint8), 'RGBA').resize((W, 768), Image.LANCZOS), np.float32) / 255; F = np.zeros((256, W, 4), np.float32); F[..., :3] = (.8, .5, 1)
    for i, f in enumerate(['eyebrows/eyebrow001', 'eyebrows/eyebrow004', 'eyebrows/eyebrow009', 'eyelashes/eyelashes01']): F[:, i * 256:i * 256 + 256, 3] = np.asarray(Image.open(glob.glob(SK + f + '/*.png')[0]).convert('RGBA').resize((256, 256), Image.LANCZOS), np.float32)[..., 3] / 255
    A = np.concatenate([A, F], 0)
    # Bleed colour outwards so mips do not darken at strand edges.
    rgb, a = A[..., :3].copy(), A[..., 3]
    for s in (2, 6, 18): b = np.stack([blur(rgb[..., i] * (a > .02), s) for i in range(3)], -1) / np.maximum(blur((a > .02).astype(float), s), 1e-3)[..., None]; rgb = np.where((a > .02)[..., None], rgb, b) if s == 2 else np.where((a > .02)[..., None], rgb, rgb * .5 + b * .5)
    save(np.concatenate([rgb, a[..., None]], -1), 'hair', 90)
def eyes():
    for k in ('brown', 'brownlight', 'grey', 'green'): Image.open(f'{SK}eyes/materials/{k}_eye.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(O + f'eye_{k}.webp', quality=92)
if __name__ == '__main__':
    if 'isaura' in sys.argv: skin('isaura', [(S('middleage_caucasian_female'), .50), (S('middleage_african_female'), .62)], (.84, .73, .62), .86, 1.7, freckle=.8, marks=face_marks()); sys.argv.remove('isaura'); sys.argv.append('hero')
    for f in sys.argv[1:] or ['fabrics', 'shield', 'skins', 'hair', 'eyes']: f != 'hero' and globals()[f]()
