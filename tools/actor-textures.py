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
    """Warden's shield face: planks under worn paint, a bell mouth ringed by eight thorns."""
    c = img(glob.glob(T + 'Wood060/*_Color.jpg')[0]); n = img(glob.glob(T + 'Wood060/*_NormalGL.jpg')[0]) * 2 - 1; r = img(glob.glob(T + 'Wood060/*_Roughness.jpg')[0])[..., 0]
    c, n, r = [np.rot90(q).copy() for q in (c, n, r)]; n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1); y, x = np.mgrid[0:N, 0:N] / N * 2 - 1; rr, an = np.hypot(x, y), np.arctan2(x, -y); w = tolin(c) @ [.2126, .7152, .0722]; w = w / w.mean()
    k = np.floor((x + 1) * 4.5); jit = (k * .618) % 1; gap = np.exp(-(((x + 1) * 4.5 - np.round((x + 1) * 4.5)) / .035) ** 2)
    sec = np.abs((an / (2 * np.pi) * 8) % 1 - .5) * 2; bend = np.abs(((an + (rr - .3) * .5) / (2 * np.pi) * 8) % 1 - .5) * 2; soft = lambda d: np.clip(d * N / 2.5, 0, 1)
    thorn = soft((np.clip((.80 - rr) / .5, 0, 1) ** 1.25 * .60 - bend) * rr * .4) * (rr > .31); ring = soft(.018 - np.abs(rr - .845)); ring2 = soft(.012 - np.abs(rr - .325)); dots = soft(.016 - np.hypot(rr - .70, (sec - 1) * rr * np.pi / 8)) ; ochre = np.clip(thorn + ring + ring2 + dots, 0, 1)
    scr = np.zeros((N, N)); q = np.random.default_rng(5)
    for _ in range(60):
        a, L_, px, py = q.normal(.9, .5), q.uniform(.05, .5), q.uniform(-.8, .8), q.uniform(-.8, .8); u, v = (x - px) * np.cos(a) + (y - py) * np.sin(a), -(x - px) * np.sin(a) + (y - py) * np.cos(a); scr = np.maximum(scr, np.exp(-(v / q.uniform(.002, .005)) ** 2) * (np.abs(u) < L_ / 2))
    worn = noise(14) * .5 + noise(4) * .35 + (w - 1) * 1.4 + rr ** 3 * .8 - .1; paint = np.clip((1.05 - worn) * 3, 0, 1) * (1 - scr) * (1 - gap); blue, och, wood = np.array([.040, .072, .098]), np.array([.36, .175, .045]), np.array([.17, .105, .062])
    col = wood * (w * (.7 + .5 * jit))[..., None]; pc = (blue * (1 - ochre[..., None]) + och * ochre[..., None]) * (.8 + .25 * jit + noise(30) * .05)[..., None] * (.75 + .25 * w)[..., None]; col = (col * (1 - paint[..., None]) + pc * paint[..., None]) * (1 - gap * .8)[..., None] * (1 - scr * .25)[..., None]
    h = -gap * 6 - scr * 2.5 + paint * 1.1; m = normal(h, .8); m[..., :2] += n[..., :2] * (1.2 - paint * .5)[..., None]; m /= np.linalg.norm(m, axis=-1, keepdims=True)
    save(np.stack([m[..., 0] * .5 + .5, m[..., 1] * .5 + .5, 1 - gap * .6], -1), 'n_shield', 92); save(tos(col), 's_shield', 90)
def skin(name, layers, tint=(1, 1, 1), sat=1.0, weather=0.0, n=2048, freckle=0.0, seed=1):
    """Blend MakeHuman CC0 skins in linear light, then add sun, blotches and freckles. The alpha channel is unused."""
    r = np.random.default_rng(seed); c = sum(tolin(img(p, n=n)) * w for p, w in layers) / sum(w for _, w in layers); l = c @ [.2126, .7152, .0722]; c = l[..., None] + (c - l[..., None]) * sat; c = c * np.array(tint)
    global rng; rng = r
    if weather:
        c *= (1 + noise(60, n)[..., None] * .05 * weather * np.array([.6, 1, 1.2])) * (1 + noise(9, n)[..., None] * .045 * weather * np.array([.5, 1, 1.1])) * (1 + noise(2, n)[..., None] * .03 * weather)
    if freckle: f = np.clip(noise(2.4, n) - 1.35, 0, 1) * np.clip(noise(90, n) * .4 + .7, 0, 1); c *= 1 - f[..., None] * freckle * np.array([.45, .7, .85])
    save(tos(c), 'skin_' + name, 88)
    det = l / np.maximum(blur(l, 5 * n / 2048 + 1), 1e-3); h = np.clip(det - 1, -.3, .3) * 7; nn = normal(h, 1.0)
    save(np.stack([nn[..., 0] * .5 + .5, nn[..., 1] * .5 + .5, np.ones_like(l)], -1), 'skinn_' + name, 88)
def S(k): return glob.glob(f'{SK}skins/{k}/*diffuse*.png')[0]
def skins():
    skin('isaura', [(S('middleage_caucasian_female'), .50), (S('middleage_african_female'), .62)], (.90, .72, .60), 1.0, 1.0, freckle=.5)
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
    for f in sys.argv[1:] or ['fabrics', 'shield', 'skins', 'hair', 'eyes']: f != 'hero' and globals()[f]()
