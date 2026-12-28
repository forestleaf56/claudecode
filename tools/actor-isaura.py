"""Isaura Venn, bell-warden. Usage: actor-isaura.py  ->  isaura.glb, isaura_low.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actor_dress import *
from mathutils.kdtree import KDTree
rng = np.random.default_rng(11); clear()
OCHRE, OCHRE2, SLATE, SLATE2, DARK, TAN, IRON, BRASS = 0x584628, 0x40311e, 0x464e54, 0x37424c, 0x3a281b, 0x6e4a2c, 0x9a9c9e, 0x8d7550
COPPER = np.array([.046, .029, .019])  # umber
b = Body(sex=0.06, age=0.60, muscle=0.66, weight=0.47, height=0.56, race=(.34, .10, .56), proportions=.72, detail={
  'nose/nose-hump-incr': .38, 'nose/nose-scale-vert-incr': .28, 'nose/nose-point-width-decr': .25, 'nose/nose-flaring-incr': .15, 'cheek/?-cheek-bones-incr': .75, 'cheek/?-cheek-volume-decr': .55, 'cheek/?-cheek-inner-decr': .3,
  'chin/chin-width-incr': .22, 'chin/chin-prominent-incr': .35, 'chin/chin-bones-incr': .5, 'chin/chin-cleft-incr': .2, 'mouth/mouth-scale-horiz-incr': .28, 'mouth/mouth-lowerlip-volume-incr': .3, 'mouth/mouth-upperlip-volume-incr': .15, 'mouth/mouth-laugh-lines-in': .45,
  'mouth/mouth-angles-down': .16, 'eyes/?-eye-eyefold-down': .3, 'eyes/?-eye-bag-incr': .35, 'eyes/?-eye-scale-incr': .12, 'eyes/?-eye-height2-decr': .22, 'eyebrows/eyebrows-trans-down': .3, 'eyebrows/eyebrows-angle-up': .2, 'forehead/forehead-temple-decr': .25,
  'neck/neck-scale-horiz-decr': .35, 'neck/neck-scale-depth-decr': .4, 'neck/neck-scale-vert-incr': .08, 'head/head-scale-horiz-decr': .30, 'head/head-scale-vert-decr': .16, 'torso/torso-vshape-incr': .25, 'breast/breast-volume-vert-up': .1} if True else {})
J = b.joint; print('height', J['headtop'][1]); waist = J['spine1'][1] + .035; hipy = J['thigh.L'][1]; knee = J['calf.L'][1]; cz = J['spine1'][2]
arm = lambda W: W[:, B('forearm.L', 'forearm.R', 'twist.L', 'twist.R', 'hand.L', 'hand.R')].sum(1)
def along(v, s, a='forearm', c='hand'): p, q = J[f'{a}.{s}'], J[f'{c}.{s}']; d = q - p; return ((v - p) @ d) / (d @ d)
def fore(v, s): return along(v, s)
hands = [i for i in range(len(BONES)) if BONES[i][:4] == 'hand' or BONES[i][0] == 'f' and BONES[i][1].isdigit()]
parts, skinparts = [], []

# ---------- coat ----------
def keep_coat(v, W):
    t = np.maximum(fore(v, 'L') * (v[:, 0] > 0), fore(v, 'R') * (v[:, 0] < 0)); far = arm(W) > .5
    return (W[:, B('head', 'jaw', 'lidU.L', 'lidU.R', 'lidD.L', 'lidD.R', 'eye.L', 'eye.R')].sum(1) < .1) & (W[:, B('neck')[0]] < .55) & (v[:, 1] > hipy - .01) & ~(far & (t > .9)) & (W[:, hands].sum(1) < .2)
v, f = shell(b, keep_coat, .013, 16); v = bridge(b, v, f, waist, J['upperarm.L'][1] - .05, .014); uv = torso_uv(b, v, f); v, f, uv = subdivide(v, f, uv)
Wc = b.weights(v); a_ = Wc[:, B('upperarm.L', 'upperarm.R', 'forearm.L', 'forearm.R', 'twist.L', 'twist.R')].sum(1); t = np.where(v[:, 0] > 0, fore(v, 'L'), fore(v, 'R'))
pin = np.clip(1 - a_ * 1.4, 0, 1) * .5; pin = np.maximum(pin, np.clip((t - .72) / .12, 0, 1) * (a_ > .5)); pin = np.maximum(pin, (v[:, 1] < waist + .05) * 1.0 * (a_ < .5)); pin = np.maximum(pin, np.clip(1 - np.linalg.norm(v - J['neck'], axis=1) / .13, 0, 1) > .1)
bodycol = (b.v, b.body)
v = drape(v, f, uv, pin, [bodycol], 24, .055, .4, 22, 3.0); coat_v, coat_f = v, f
coat = cloth(b, v, f, uv, .014, .006); mat(coat, 'quilt', SLATE); parts.append(coat)
Wt = b.weights(v); torso_ok = Wt[:, B('upperarm.L', 'upperarm.R', 'forearm.L', 'forearm.R', 'twist.L', 'twist.R')].sum(1) < .5; tf = [q for q in f if torso_ok[q].all()]

# ---------- trousers, boots ----------
v, f = shell(b, lambda v, W: (v[:, 1] < hipy + .09) & (v[:, 1] > J['foot.L'][1] + .06) & (W[:, hands].sum(1) < .01) & (W[:, B('forearm.L', 'forearm.R')].sum(1) < .01), .009, 8)
uv = [np.stack([np.arctan2(v[q][:, 2] - v[q][:, 2].mean(), 1) * .1 + v[q][:, 0] * np.sign(v[q][:, 2].mean() - cz), v[q][:, 1]], 1) for q in f]; v, f, uv = subdivide(v, f, uv)
pin = np.clip((v[:, 1] - hipy + .02) / .04, 0, 1); pin = np.maximum(pin, v[:, 1] < J['calf.L'][1] - .14); v = drape(v, f, uv, pin, [bodycol], 20, .06, .35, 18, 1.5); tr = cloth(b, v, f, uv, .0); mat(tr, 'wool', 0x2a2723); tr.mat[:, 3] = .5 * np.clip((tr.p[:, 1] - knee) / .05, 0, 1); parts.append(tr); trous = (v, f)  # extra .5: drawn behind the skirt
legs_torso = [q for q in b.body if b.w[q][:, [i for i in range(len(BONES)) if 'arm' in BONES[i] or BONES[i][:5] == 'twist' or i in hands]].sum(1).max() < .3]
# ---------- coat skirt ----------
def skirt(top, bottom, a0, a1, off, flare, n=112, m=26, grow=.05, cols=None, pinrows=3, base=None, hemwave=.0, frames=30, bend=2.0):
    ang = np.linspace(np.radians(a0), np.radians(a1), n); ys = np.linspace(top, bottom, m); bv = BVHTree.FromPolygons([Vector(p) for p in (base[0] if base else b.v)], base[1] if base else b.body); P = []; prev = 0
    for i, y in enumerate(ys):
        aa, r = outline(BVHTree.FromPolygons([Vector(p) for p in b.v], legs_torso) if y < waist - .1 else bv, y, 96, (0, cz), conv=30); r = np.maximum(np.interp(ang % (2 * np.pi), np.r_[aa, 2 * np.pi], np.r_[r, r[0]]), 0) + off; r = np.maximum(r, prev) if y > hipy - .02 else np.maximum(r, prev + flare * (ys[i - 1] - y)); prev = r; P.append(np.stack([np.sin(ang) * r, np.full(n, y), np.cos(ang) * r + cz], 1))
    P = np.array(P); P[1:, :, 1] += (np.sin(ang * 9) * hemwave)[None] * np.linspace(0, 1, m - 1)[:, None]; v = P.reshape(-1, 3); f, uv = [], []
    for i in range(m - 1):
        for j in range(n - 1): f.append([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1]); uv.append(np.array([[ang[j] * .17, ys[i]], [ang[j] * .17, ys[i + 1]], [ang[j + 1] * .17, ys[i + 1]], [ang[j + 1] * .17, ys[i]]]))
    pin = np.zeros((m, n)); pin[:pinrows] = 1; v = drape(v, f, uv, pin.reshape(-1), cols or [bodycol, trous], frames, grow, .5, 14, bend, gap=.008); v = push(v, BVHTree.FromPolygons([Vector(p) for p in trous[0]], trous[1]), .008)
    k = np.clip((waist - v[:, 1] - .10) / (waist - bottom - .06), 0, 1) ** .8 * .82; sx = np.clip(v[:, 0] / .16 * .5 + .5, 0, 1); sx = sx * sx * (3 - 2 * sx); W = np.zeros((len(v), len(BONES))); W[:, B('hips')[0]] = 1 - k; W[:, B('thigh.L')[0]] = k * sx; W[:, B('thigh.R')[0]] = k * (1 - sx)
    top_w = np.clip((v[:, 1] - waist + .04) / .06, 0, 1)[:, None]; return v, f, uv, W * (1 - top_w) + b.weights(v) * top_w
sv, sf, suv, sw = skirt(waist + .035, knee + .035, -4, 364, .016, .22, base=(coat_v, tf)); sk = cloth(b, sv, sf, suv, .02, .006, sw); mat(sk, 'quilt', SLATE); parts.append(sk)

# ---------- boots ----------
parts.append(boots(b, 0x4a3120, 7000, .84, .060))

# ---------- bracers ----------
def tube_shell(lo, hi, off, tint, layer, grow=None):
    out = []
    v, f = shell(b, lambda v, W: (arm(W) > .5) & (np.where(v[:, 0] > 0, fore(v, 'L'), fore(v, 'R')) > lo) & (np.where(v[:, 0] > 0, fore(v, 'L'), fore(v, 'R')) < hi), off, 10); uv = torso_uv(b, v, f); v, f, uv = subdivide(v, f, uv); m = cloth(b, v, f, uv, .01, .005); mat(m, layer, tint); return m
parts.append(tube_shell(.34, .97, .021, TAN, 'leather'))
def limb_strap(s, t, r_off, width, layer, tint, a='forearm', c='hand', thick=.003):
    p, q = J[f'{a}.{s}'], J[f'{c}.{s}']; d = q - p; d /= np.linalg.norm(d); o = p + (q - p) * t; x = np.cross(d, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(d, x); P, N = [], []
    for k in np.linspace(0, 2 * np.pi, 25)[:-1]:
        n = x * math.cos(k) + y * math.sin(k); h = b.bvh.ray_cast(Vector(o + n * .2), Vector(-n), .2); r = .2 - (h[3] if h[0] else .16); P.append(o + n * (r + r_off)); N.append(n)
    P, N = np.array(P), np.array(N); P = P * .6 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .2; m = strap(np.vstack([P, P[:1]]), np.vstack([N, N[:1]]), width, thick); m.w = b.weights(m.p); mat(m, layer, tint); return m, P, N
for s in 'LR':
    for t in (.44, .62, .82):
        m, P, N = limb_strap(s, t, .027, .016, 'hide', DARK); parts.append(m); i = int(np.argmax(N[:, 2])); q = place(buckle(.018, .02, .0016), P[i] + N[i] * .004, N[i], J[f'hand.{s}'] - J[f'forearm.{s}']); q.w = b.weights(q.p); parts.append(mat(q, 'brass', BRASS))

# ---------- belts and kit ----------
wbv = BVHTree.FromPolygons([Vector(p) for p in np.vstack([coat_v, sv])], tf + [[i + len(coat_v) for i in q] for q in sf])
def rig_hip(m, ang): m.w = np.zeros((len(m.p), len(BONES))); m.w[:, B('hips')[0]] = .8; m.w[:, B('spine1')[0]] = .2; return m
b1, at1 = belt(b, wbv, waist + .005, .052, .005, .001); parts.append(mat(b1, 'leather', DARK, .3))
b2, at2 = belt(b, wbv, waist - .035, .034, .005, .008, tilt=-.035, roll=-.012); parts.append(mat(b2, 'hide', TAN, .3))
p, o = at1(0.0); parts.append(rig_hip(mat(place(buckle(.055, .062, .0034), p + o * .009, o), 'brass', BRASS), 0)); p, o = at2(.35); parts.append(rig_hip(mat(place(buckle(.036, .042, .0026), p + o * .009, o), 'iron', IRON), 0))
for ang in np.linspace(.5, 5.8, 22):
    p, o = at1(ang); s_ = lathe([(0, .0025), (.0035, .002), (.0045, 0)], 8); s_.p = s_.p[:, [0, 2, 1]]; s_.n = s_.n[:, [0, 2, 1]]; s_.tri = s_.tri[:, ::-1]; parts.append(rig_hip(mat(place(s_, p + o * .0055, o), 'brass', BRASS), 0))
for ang, w, h, d, dy in ((1.05, .085, .10, .042, -.055), (1.62, .07, .085, .04, -.045), (4.35, .07, .12, .04, -.06)):
    p, o = at1(ang); bd, fl, st = pouch(w, h, d); pos = p + o * (d / 2 + .012) + [0, dy, 0]
    for m, l, c in ((bd, 'leather', 0x54361f), (fl, 'leather', 0x452b19), (st, 'brass', BRASS)): parts.append(rig_hip(mat(place(m, pos, o), l, c, .4), 0))
# belt tongue hanging from the main buckle
p, o = at1(.10); P = np.array([p + o * (.012 + .012 * math.sin(k * 2)) + np.array([.012 * k, -.17 * k, 0]) for k in np.linspace(0, 1, 9)]); m = strap(P, np.tile(o, (9, 1)), .036, .004); parts.append(rig_hip(mat(m, 'leather', DARK, .3), 0))
# baldric from right shoulder to left hip
tb = BVHTree.FromPolygons([Vector(p) for p in coat_v], tf)
n = 84; aa = np.arange(n) * 2 * np.pi / n; mid = (waist + .02 + J['upperarm.L'][1] + .015) / 2; half = (J['upperarm.L'][1] + .03 - waist) / 2 
C = np.array([.0, mid, J['chest'][2] * .5 + cz * .5]); ax = np.array([.115, -half, 0]); ln = np.linalg.norm(ax); ax /= ln; P, N = [], []
for k in aa:
    d = ax * math.cos(k) + np.array([0, 0, 1.]) * math.sin(k); h = tb.ray_cast(Vector(C + d * .6), Vector(-d), .6); P.append(C + d * (.6 - (h[3] if h[0] else .47))); N.append(d if h[0] is None else np.array(h[1]))
P, N = np.array(P), np.array(N); R = np.linalg.norm(P - C, axis=1)
for _ in range(16): R = np.maximum(R, (np.roll(R, 1) + np.roll(R, -1)) / 2 * .9995)
P = C + (P - C) / np.linalg.norm(P - C, axis=1, keepdims=True) * (R + .003)[:, None]; N = (P - C) / np.linalg.norm(P - C, axis=1, keepdims=True); bal = strap(np.vstack([P, P[:1]]), np.vstack([N, N[:1]]), .042, .005); bal.w = b.weights(bal.p); parts.append(mat(bal, 'leather', 0x4a3020, .3)); i = int(.17 * n); q = place(buckle(.045, .05, .003), P[i] + N[i] * .009, N[i], np.cross(N[i], P[i + 1] - P[i])); q.w = b.weights(q.p); parts.append(mat(q, 'brass', BRASS))

# ---------- standing collar ----------
ny = J['neck'][1]; nb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if (b.w[q][:, B('neck', 'head', 'chest')].sum(1) > .8).all()]); rows = []
for i, (dy, off) in enumerate(((-.012, .018), (.006, .012), (.022, .011), (.036, .014))):
    a, r = outline(nb, ny + .012 + dy, 48, (0, J['neck'][2] + .01), .3, 6); r = np.minimum(r, .092); yy = ny + dy + .012 + .026 * (1 - np.cos(a)) * .5 - .012 * np.exp(-((np.minimum(a, 2 * np.pi - a)) / .35) ** 2) * (i / 3); rows.append(np.stack([np.sin(a) * (r + off), yy, np.cos(a) * (r + off) + J['neck'][2] + .01], 1))
rows = np.array(rows)[:, np.r_[0:48, 0]]; P = rows.reshape(-1, 3); f, uv = [], []
for i in range(3):
    for j in range(48): f.append([i * 49 + j, i * 49 + j + 1, (i + 1) * 49 + j + 1, (i + 1) * 49 + j]); uv.append(np.array([[j, i * 2.8], [j + 1, i * 2.8], [j + 1, i * 2.8 + 2.8], [j, i * 2.8 + 2.8]]) * .0085)
v, f, uv = subdivide(P, f, uv); W = b.weights(v); W = W * .5; W[:, B('neck')[0]] += .3; W[:, B('chest')[0]] += .2; parts.append(mat(cloth(b, v, f, uv, .012, .006, W), 'quilt', SLATE2))

# ---------- cloak ----------
NU, NV = 11, 8  # simulated points across and down
def capsule(a, c, r, seg=14): m_ = tube(spline([a, (np.array(a) + c) / 2, c], 8), r, seg); return m_.p, m_.tri.tolist()
noarm = b.w[:, [i for i, x in enumerate(BONES) if x[:7] == 'forearm' or x[:5] == 'twist' or i in hands]].sum(1); upper = np.maximum(along(b.v, 'L', 'upperarm', 'forearm') * (b.w[:, B('upperarm.L')[0]] > .4), along(b.v, 'R', 'upperarm', 'forearm') * (b.w[:, B('upperarm.R')[0]] > .4))
torsocol = (b.v, [q for q in b.body if noarm[q].max() < .05 and upper[q].max() < .32]); ct_w = b.weights(coat_v); cu = np.maximum(along(coat_v, 'L', 'upperarm', 'forearm') * (ct_w[:, B('upperarm.L')[0]] > .4), along(coat_v, 'R', 'upperarm', 'forearm') * (ct_w[:, B('upperarm.R')[0]] > .4)); cn = ct_w[:, [i for i, x in enumerate(BONES) if x[:7] == 'forearm' or x[:5] == 'twist' or i in hands]].sum(1)
coatcol = (coat_v, [q for q in coat_f if cn[q].max() < .05 and cu[q].max() < .32]); armcol = [capsule(J[f'upperarm.{s_}'], J[f'upperarm.{s_}'] + [.05 * k_, -.30, -.01], .062) for s_, k_ in (('L', 1), ('R', -1))]
kit = join([x for x in parts if x.w[:, B('hips')[0]].min() > .3 or x is b1 or x is b2]); dressed = [torsocol, coatcol, (sv, sf), (kit.p, kit.tri.tolist())] + armcol
# A smooth form bridging the gap between arm and ribs, so the cloth hangs over the arms instead of being sucked behind them.
fa = np.linspace(0, 2 * np.pi, 49)[:-1]; fy = np.linspace(J['upperarm.L'][1] - .02, .50, 30); fk = (fy[0] - fy) / (fy[0] - fy[-1]); frx = np.interp(fk, [0, .12, .5, 1], [.205, .245, .275, .27]); frz = np.interp(fk, [0, .12, .5, 1], [.085, .115, .150, .165]); form = np.stack([np.stack([np.sin(fa) * x, np.full(48, y_), np.cos(fa) * z + J['upperarm.L'][2] + .012], 1) for x, z, y_ in zip(frx, frz, fy)]).reshape(-1, 3)
dressed.append((form, [[i * 48 + j, (i + 1) * 48 + j, (i + 1) * 48 + (j + 1) % 48, i * 48 + (j + 1) % 48] for i in range(29) for j in range(48)]))
sh = J['upperarm.L'][1]; top = ny + .005; n, m = 97, 72; u = np.linspace(-1, 1, n); s = np.linspace(0, 1, m); LEN = top - .30; P = np.zeros((m, n, 3))
for i, q in enumerate(s):
    d = q * LEN; a = np.pi + u * np.radians(118 + 6 * q); r = .085 + d * .92 if d < .27 else .333 + (d - .27) * .08; y = top + .03 - (d * .30 if d < .27 else .081 + (d - .27) * .99); P[i] = np.stack([np.sin(a) * r * 1.05, np.full(n, y), np.cos(a) * r * (.86 if d > .05 else 1) + J['neck'][2] - .005], 1)
v = P.reshape(-1, 3); f, uv = [], []
for i in range(m - 1):
    for j in range(n - 1): f.append([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1]); uv.append(np.array([[u[j] * .62, -s[i] * LEN], [u[j] * .62, -s[i + 1] * LEN], [u[j + 1] * .62, -s[i + 1] * LEN], [u[j + 1] * .62, -s[i] * LEN]]))
pin = np.zeros((m, n)); pin[:3] = 1; v = drape(v, f, uv, pin.reshape(-1), dressed, 46, .045, .55, 18, 5.0, gap=.007); hold = np.exp(-np.repeat(np.arange(m), n) / 5.); v = smooth(v, edges_of(f), 26, .5, hold); crease = v - smooth(v, edges_of(f), 30, .5); G = v.reshape(m, n, 3); clo_v, clo_f = v, f
gi = np.round(np.linspace(0, m - 1, NV)).astype(int); gj = np.round(np.linspace(0, n - 1, NU)).astype(int); extra = {}; par = {}
for a, i in enumerate(gi):
    for c, j in enumerate(gj): extra[f'cloak{a}_{c}'] = G[i, j].copy(); par[f'cloak{a}_{c}'] = 'chest'
# ---------- lantern, axe, braid joints ----------
lp, lo = at2(5.06); extra['lantern'] = lp + lo * .055 + [0, -.03, 0]; par['lantern'] = 'hips'
sc = Scalp(b); gather = sc.hit(sc.dir(180, 6), .003); NB = 0
extra['bell'] = np.zeros(3); par['bell'] = 'chest'  # placed once the yoke is
ALL = BONES + list(extra); PAR = PARENT | par; JT = {k: J[k] for k in BONES} | extra; ix = ALL.index
def pad(m): m.w = np.hstack([m.w, np.zeros((len(m.p), len(ALL) - m.w.shape[1]))]) if m.w.shape[1] < len(ALL) else m.w; return m
def cloak_weights(ii, jj):
    W = np.zeros((len(ii), len(ALL))); y = np.interp(ii, gi, np.arange(NV)); x = np.interp(jj, gj, np.arange(NU)); y0 = np.minimum(y.astype(int), NV - 2); x0 = np.minimum(x.astype(int), NU - 2); fy, fx = y - y0, x - x0; r = np.arange(len(ii))
    for dy, wy in ((0, 1 - fy), (1, fy)):
        for dx, wx in ((0, 1 - fx), (1, fx)):
            for q in range(len(ii)): W[r[q], ix(f'cloak{y0[q]+dy}_{x0[q]+dx}')] += wy[q] * wx[q]
    return W
ii, jj = np.meshgrid(np.arange(m), np.arange(n), indexing='ij'); Wk = cloak_weights(ii.reshape(-1).astype(float), jj.reshape(-1).astype(float))
def cloth_all(v, f, uv, W, hem, thick):  # same turned hem, full bone set
    global b; keepw = b.weights; r = cloth(b, v, f, uv, hem, thick, W, 0); return r
ck = cloth_all(v, f, uv, Wk, .034, .010); d = -ck.p[:, 1] + top; mat(ck, 'waxed', OCHRE); ck.mat[:, 2] = np.clip((LEN - .22 - d) / -.25, 0, 1) * .95; ck.tint *= (1 - .18 * np.clip((d - LEN * .5) / LEN, 0, 1))[:, None]
cn_ = crease @ np.array([0, 0, 0.]) if False else (crease * np.stack([v[:, 0], v[:, 0] * 0, v[:, 2] - J['neck'][2]], 1) / np.maximum(np.linalg.norm(v[:, [0, 2]] - [0, J['neck'][2]], axis=1), .05)[:, None]).sum(1); cn_ /= np.percentile(np.abs(cn_), 92) + 1e-9
from mathutils.kdtree import KDTree
kq = KDTree(len(v)); [kq.insert(Vector(p), i) for i, p in enumerate(v)]; kq.balance(); cw = np.clip(cn_[[kq.find(Vector(p))[1] for p in ck.p]], -1.2, 1.2); ck.tint *= (1 + .24 * np.clip(cw, 0, 1) - .30 * np.clip(-cw, 0, 1))[:, None]  # wax rubbed off the crests, dirt in the troughs
# ---------- hood, worn down ----------
nphi, ns = 150, 56; phi = np.linspace(0, 2 * np.pi, nphi + 1)[:-1]; back = ((1 - np.cos(phi)) / 2) ** 1.3; H = np.zeros((ns, nphi, 3)); cN = np.array([0, ny + .006, J['neck'][2] + .010]); bag = np.exp(-((phi - np.pi) / .50) ** 2); wide = np.exp(-((phi - np.pi) / 1.15) ** 2); crest = np.zeros((ns, nphi))
# A narrow turned collar in front that opens behind into the emptied hood, its cloth hanging in swags from shoulder to shoulder.
for i, q in enumerate(np.linspace(0, 1, ns)):
    kp = [0, .14, .30, .46, .62, .80, 1]; out_ = np.interp(q, kp, [.002, .006, .016, .025, .029, .031, .032]) + wide * np.interp(q, kp, [.012, .040, .076, .096, .099, .098, .094]); up_ = np.interp(q, kp, [-.010, .012, .017, .006, -.010, -.024, -.036]) + wide * np.interp(q, kp, [.0, .012, .020, -.012, -.066, -.118, -.160]) + bag * np.interp(q, kp, [0, 0, .002, -.010, -.034, -.062, -.096])
    # Folds are explicit: each is a soft-crested ridge that starts at a shoulder, sags across the back and dies out at the other.
    fold = 0.
    for q0, sag, w_, amp, c0, half in ((.24, .10, .038, .0085, np.pi, 1.7), (.40, .17, .044, .0110, np.pi + .12, 1.5), (.57, .20, .046, .0105, np.pi - .16, 1.25), (.73, .16, .040, .0080, np.pi + .1, 1.0), (.46, -.06, .050, .0060, .55, .9), (.50, -.08, .050, .0065, 2 * np.pi - .6, .9), (.70, .05, .045, .0050, 1.45, .7), (.66, .06, .045, .0055, 2 * np.pi - 1.5, .75)):
        dphi = (phi - c0 + np.pi) % (2 * np.pi) - np.pi; x = np.clip(np.abs(dphi) / half, 0, 1); e = (q - (q0 + sag * (1 - x ** 2) - sag * .5)) / w_; r_ = np.exp(-np.abs(e) ** 1.5) - .55 * np.exp(-((np.abs(e) - 1.9) / .8) ** 2); fold = fold + amp * r_ * (1 - x ** 2) ** .8; crest[i] += r_ * (1 - x ** 2)
    fold = fold * min(1, q / .10, (1 - q) / .06); R0 = .072 + .006 * back; rr = R0 + out_ + fold * .8
    H[i] = np.stack([np.sin(phi) * rr * (1.08 + .12 * wide), cN[1] + up_ - .034 * (1 - back) + fold * .75, np.cos(phi) * rr + cN[2]], 1)
v = H.reshape(-1, 3); f, uv = [], []
for i in range(ns - 1):
    for j in range(nphi): k = (j + 1) % nphi; f.append([i * nphi + j, i * nphi + k, (i + 1) * nphi + k, (i + 1) * nphi + j]); uv.append(np.array([[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]]) * [.0066, .007])
f = [q[::-1] for q in f]; uv = [q[::-1] for q in uv]; pin = np.zeros((ns, nphi)); pin[:6] = 1; pin[6:] = np.linspace(.5, .10, ns - 6)[:, None]; hb = tree([ck, coat]); e_ = edges_of(f)
q_ = np.repeat(np.linspace(0, 1, ns), nphi); wd_ = np.tile(wide, ns)
def lift(v, clear):
    # Raise the hood along its own broad normals until it clears the cloak and coat, spreading each push so no edge shows.
    G_ = smooth(v, e_, 25, .5).reshape(ns, nphi, 3); a = np.roll(G_, -1, 1) - np.roll(G_, 1, 1); c = np.gradient(G_, axis=0); n = np.cross(a, c).reshape(-1, 3); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    if (n[ns // 2 * nphi + nphi // 2] @ np.array([0, .3, -1])) < 0: n = -n
    need = np.zeros(len(v))
    for i, p in enumerate(v):
        if q_[i] < .10: continue
        h = hb.ray_cast(Vector(p + n[i] * .16), Vector(-n[i]), .30)
        if h[0] is not None: need[i] = max(0, .16 - h[3] + clear[i])
    need = np.minimum(need, .075); d = need.copy()
    for _ in range(30): d = np.maximum(smooth(d[:, None], e_, 1, .5)[:, 0], need * .92)
    return v + n * d[:, None]
v = lift(v, .007 + .006 * q_ + .006 * wd_ * q_); v = smooth(v, e_, 1, .2)
from mathutils.kdtree import KDTree
kc = KDTree(len(ck.p)); [kc.insert(Vector(p), i) for i, p in enumerate(ck.p)]; kc.balance(); Wc_ = np.zeros((len(v), len(ALL)))
for i, p in enumerate(v):
    for _, r_, d_ in kc.find_n(Vector(p), 12): Wc_[i] += ck.w[r_] / (d_ + .01)
Wc_ /= Wc_.sum(1, keepdims=True); Wn = np.zeros_like(Wc_); Wn[:, :len(BONES)] = b.weights(v) * .25; Wn[:, B('chest')[0]] += .6; Wn[:, B('neck')[0]] += .15
r_ = np.clip((q_ - .12) / .40, 0, 1) * np.clip(np.tile(back, ns) * 2.2 - .35, 0, 1); r_ = (r_ * r_ * (3 - 2 * r_))[:, None]; W = Wn * (1 - r_) + Wc_ * r_  # behind, it rides on the cloak's own cloth
hood = cloth(b, v, f, uv, .012, .006, W, 10); mat(hood, 'waxed', OCHRE); hood_v, hood_f = v, f; 
kd_ = KDTree(len(v)); [kd_.insert(Vector(p), i) for i, p in enumerate(v)]; kd_.balance(); cr = np.clip(crest.reshape(-1)[[kd_.find(Vector(p))[1] for p in hood.p]], -.6, 1); hood.tint *= (1 + .22 * np.clip(cr, 0, 1) - .50 * np.clip(-cr, 0, 1))[:, None]  # wax rubs off the crests and gathers in the troughs
hv_ = tree([hood]); hq = np.clip((q_ - .10) / .05, 0, 1) * np.clip((.965 - q_) / .02, 0, 1); hv_k = KDTree(len(v)); [hv_k.insert(Vector(p), i) for i, p in enumerate(v)]; hv_k.balance()
def under(m, reach):
    hid = np.zeros(len(m.p), bool); ax_ = np.array([0, 0, J['neck'][2]])
    for i, p in enumerate(m.p):
        if p[1] < ny - .32: continue
        o = p - ax_; o[1] = 0; o /= np.linalg.norm(o) + 1e-9
        for d in (o, o * .6 + [0, .8, 0], np.array([0, 1., 0])):
            h = hv_.ray_cast(Vector(p - d * .012), Vector(d / np.linalg.norm(d)), reach)
            if h[0] is not None and hq[hv_k.find(h[0])[1]] > .9: hid[i] = True; break
    m.tri = m.tri[~hid[m.tri].all(1)]; o = (m.p - ax_) * [1, 0, 1]; o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-9; m.p[hid] -= o[hid] * .014 + [0, .006, 0]; print('hidden under hood', hid.sum(), 'of', len(hid))
hood_cut = under
# brooch strap closing the cloak
p0, p1 = G[2, 2], G[2, n - 3]; print('cloak corners', p0, p1); mid = (p0 + p1) / 2; fr = tree([coat, hood, bal]); P = []
for k in np.linspace(0, 1, 15):
    q = p0 * (1 - k) + p1 * k; h = fr.ray_cast(Vector([q[0], q[1] - .035, .5]), Vector([0, 0, -1]), .6); P.append([q[0], q[1] - .035 - .03 * math.sin(k * np.pi), (h[0][2] + .013 if h[0] else q[2])])
P = spline(np.array(P), 24); chain = strap(P, np.tile([0, .3, 1.], (24, 1)), .022, .004); chain.w = b.weights(chain.p) * .2; chain.w[:, B('chest')[0]] += .8; parts.append(mat(chain, 'leather', DARK, .4))
for q in (0, -1): r = place(lathe([(0, .010), (.012, .008), (.016, .004), (.022, .005), (.024, 0)], 20), [0, 0, 0], [0, 1, 0], (0, 0, 1)); r.p = r.p[:, [0, 2, 1]] if False else r.p; M = P[q]; r = lathe([(0, .008), (.010, .0065), (.013, .003), (.019, .005), (.022, 0)], 20); r.p = np.c_[r.p[:, 0], -r.p[:, 2], r.p[:, 1]]; r.n = np.c_[r.n[:, 0], -r.n[:, 2], r.n[:, 1]]; place(r, M + [0, 0, .004], [P[q][0] * 2, .15, 1]); r.w = np.zeros((len(r.p), len(BONES))); r.w[:, B('chest')[0]] = 1; parts.append(mat(r, 'brass', BRASS))

hood_cut(ck, .055); hood_cut(bal, .05)
# ---------- bell-yoke, rope and bell ----------
def grain(m): m.uv = m.uv[:, ::-1].copy(); return m  # wood runs along the pole, not round it
back_ = tree([hood, ck, coat]); shy = J['upperarm.L'][1]; yk = shy + .072; BR = 0x86683f
def behind(x, y): h = back_.ray_cast(Vector((x, y, -.7)), Vector((0, 0, 1)), .8); return h[0][2] if h[0] is not None else -.12
zy = min(behind(x, y) for x in np.linspace(-.17, .17, 13) for y in (yk - .03, yk, yk + .03)) - .024; xs = np.linspace(-1, 1, 25); beam = np.stack([xs * .47, yk - .020 * xs ** 2 + .030 * xs, zy + .070 * xs ** 2], 1); chestw = lambda m: m.rigid('chest', ALL)
parts.append(chestw(mat(grain(tube(beam, np.interp(np.abs(xs), [0, .5, .9, 1], [.0300, .0265, .0215, .0225]), 10, squash=.82)), 'wood', 0x6d5136, .6)))
for e_ in (-1, 1):
    c = beam[0 if e_ < 0 else -1]; parts.append(chestw(mat(tube(np.array([c - [e_ * .026, -.002, 0], c + [e_ * .004, 0, 0], c + [e_ * .010, 0, 0]]), np.array([.0265, .0265, .0190]), 12, squash=.85), 'iron', 0x6f6a63, .7)))
    for q in (.56, .60, .64, .68): z_ = beam[int(round((e_ * q + 1) * 12))] if False else np.array([e_ * q * .47, np.interp(e_ * q, xs, beam[:, 1]), np.interp(e_ * q, xs, beam[:, 2])]); n_ = box(.0045, .012, .010, .001); n_.p += z_ + [0, .019, -.015]; parts.append(chestw(mat(n_, 'wood', 0x2a1d13)))  # tally notches
    # rope harness: over the shoulder and down to the brooch
    x0 = e_ * .118; bro = P[0] if P[0][0] * e_ > 0 else P[-1]; path = [beam[12] + [x0, -.012, .012]]; fr_ = tree([hood, ck, coat, bal])
    for t_ in np.linspace(0, 1, 16)[1:]:
        z_ = zy + .02 + (bro[2] - zy - .03) * t_; x_ = x0 * (1 - t_) + bro[0] * 1.12 * t_; h = fr_.ray_cast(Vector((x_, shy + .3, z_)), Vector((0, -1, 0)), .6)
        if h[0] is not None and h[0][1] > bro[1]: path.append([x_, h[0][1] + .008, z_])
    path.append(bro + np.array([e_ * .006, .010, .012])); rp = spline(np.array(path), 40); rp = np.vstack([rp[:1], (rp[:-2] + rp[1:-1] * 2 + rp[2:]) / 4, rp[-1:]]); rp_ = tube(rp, .0068, 8); rp_.w = b.weights(rp_.p) * .15; rp_.w[:, B('chest')[0]] += .85; parts.append(mat(rp_, 'boucle', 0x7d6a48, .3))
    for k in range(4): a_ = np.linspace(0, 2 * np.pi, 15); parts.append(chestw(mat(tube(np.stack([np.full(15, x0 + (k - 1.5) * .011), beam[12][1] + np.cos(a_) * .0335, zy + np.sin(a_) * .0300], 1), .0058, 6, cap=False), 'boucle', 0x7d6a48, .3)))
cx = .345; yc = float(np.interp(cx, beam[:, 0], beam[:, 1])); zc = float(np.interp(cx, beam[:, 0], beam[:, 2])); cyy = yc - .165; cz_ = zc - .012
for k in range(8):
    a_ = np.linspace(0, 2 * np.pi, 33); w_, h_ = .062 + rng.uniform(-.008, .010), .118 + rng.uniform(-.010, .012); parts.append(chestw(mat(tube(np.stack([cx + np.sin(a_) * w_ + rng.normal(0, .004), cyy + np.cos(a_) * h_ + (.118 - h_), cz_ - .010 * (k % 3) - .004 * np.cos(a_ * 2 + k)], 1), .0066, 6, cap=False), 'boucle', 0x86724e, .4)))
for k in range(5): a_ = np.linspace(0, 2 * np.pi, 15); parts.append(chestw(mat(tube(np.stack([cx + np.sin(a_) * .030, np.full(15, cyy + .100 - k * .0115), cz_ - .010 + np.cos(a_) * .026], 1), .0060, 6, cap=False), 'boucle', 0x86724e, .4)))
parts.append(chestw(mat(tube(np.array([[cx, cyy + .10, cz_ - .012], [cx, yc - .02, zc - .022], [cx, yc + .025, zc]]), .0066, 7), 'boucle', 0x86724e, .4)))
bx = -.405; yb = float(np.interp(bx, beam[:, 0], beam[:, 1])); bz = float(np.interp(bx, beam[:, 0], beam[:, 2])); extra['bell'][:] = [bx, yb - .040, bz]; bw = lambda m: m.rigid('bell', ALL); o_ = extra['bell']
prof = [(0, -.020), (.017, -.020), (.030, -.024), (.036, -.034), (.0385, -.050), (.0390, -.051), (.0402, -.054), (.0398, -.057), (.0415, -.085), (.0450, -.110), (.0458, -.1105), (.0470, -.114), (.0470, -.117), (.0540, -.134), (.0635, -.147), (.0650, -.152), (.0630, -.156), (.0575, -.153), (.0480, -.132), (.040, -.105), (.036, -.055), (0, -.034)]
prof = [(a * 1.95, b_ * 1.75 + .012) for a, b_ in prof]; bl = lathe(prof, 32); gr = np.clip((-.215 - bl.p[:, 1]) / .05, 0, 1) * .55; bl.p += o_; bl = mat(bl, 'brass', BR, .5); bl.tint = bl.tint * (1 - gr[:, None]) + lin(0x4f7a66) * gr[:, None]; parts.append(bw(bl)); a_ = np.linspace(0, 2 * np.pi, 17)
parts.append(bw(mat(tube(np.stack([o_[0] + np.sin(a_) * .012, o_[1] - .010 + np.cos(a_) * .013, np.full(17, o_[2])], 1), .0040, 7, cap=False), 'brass', BR, .5))); parts.append(bw(mat(tube(np.array([o_ + [0, -.06, 0], o_ + [0, -.255, 0], o_ + [0, -.288, 0]]), np.array([.004, .010, .021]), 8), 'iron', 0x5b5650, .5)))
hk = spline([[bx, yb - .005, bz + .026], [bx, yb + .024, bz], [bx, yb - .005, bz - .026], [bx, yb - .034, bz - .012], o_ + np.array([0, .004, 0])], 20); parts.append(chestw(mat(tube(hk, .0062, 8), 'iron', 0x5b5650, .6)))

# ---------- hair ----------
def hairline_el(y): return np.interp(abs(y), [0, 18, 36, 48, 58, 70, 84, 104, 125, 150, 180], [47, 47, 40, 22, 2, -9, 1, -10, -24, -33, -36])
hp = []; gd = sc.dir(178, -24); gdL = (gather - sc.c) / np.linalg.norm(gather - sc.c)
def strand_tint(grey=.2):
    if rng.random() < grey * 1.25: k = rng.uniform(.18, .62); return (COPPER * (1 - k) + np.array([.150, .142, .130]) * k) * rng.uniform(.8, 1.15)
    return COPPER * rng.choice([.70, .85, 1., 1.15, 1.35], p=[.16, .27, .32, .18, .07]) * np.array([1, rng.uniform(.92, 1.12), rng.uniform(.85, 1.2)])
greyat = lambda y: .16 + .42 * math.exp(-((abs(y) - 52) / 22) ** 2)  # it went first at the temples
def add_card(c, N, w0, w1, col, v0=0., v1=1., opaque=0.0, bone='head', grey=.2):
    m = card(c, N, w0, w1, col, v0, v1); m.tint[:] = np.clip(strand_tint(grey), 0, 1); m.mat[:, 3] = opaque; m.rigid(bone, ALL); hp.append(m)
def route(y, el):
    if abs(y) < 60: return sc.dir(math.copysign(max(abs(y), 6) * .9 + 62 + abs(y) * .5, y), 66 - abs(y) * .3) if abs(y) > 20 else sc.dir(y * 2, 88)
# An opaque painted cap lies under everything, so no gap between cards can ever show skin.
nc, nr_ = 128, 16; CP, CN = [], []
for k in range(nc + 1):
    y = -180 + 360 * k / nc; el = hairline_el(y) + 2.5 + 4.5 * math.exp(-((abs(y) - 66) / 16) ** 2); c, N = sc.arc(sc.dir(y, min(el, 88)), gdL, nr_, .0012, .0040, route(y, el)); CP.append(c); CN.append(N)
CP, CN = np.array(CP), np.array(CN); f, uv = [], []; I = lambda i, j: i * nr_ + j
for i in range(nc):
    for j in range(nr_ - 1): f.append([I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)]); t_ = i % 8; uv.append(np.array([[.01 + t_ * .028, .05 + j * .045], [.01 + (t_ + 1) * .028, .05 + j * .045], [.01 + (t_ + 1) * .028, .05 + (j + 1) * .045], [.01 + t_ * .028, .05 + (j + 1) * .045]]))
cap = solid(CP.reshape(-1, 3), f, uv, angle=3.); cd = cap.p - sc.c
if (cap.n * cd).sum(1).mean() < 0: cap.n = -cap.n; cap.tri = cap.tri[:, ::-1]
cy_ = np.degrees(np.arctan2(cd[:, 0], cd[:, 2])); cap.tint = COPPER * (.62 + .10 * np.sin(cy_ * 1.7) + .08 * np.sin(cy_ * 4.1))[:, None] + np.array([.030, .029, .027]) * np.exp(-((np.abs(cy_) - 52) / 20) ** 2)[:, None]; cap.mat[:, 3] = 1; cap.rigid('head', ALL); hp.append(cap)
for layer, (cnt, lift, dy, wd) in enumerate(((150, .0030, .5, .0125), (130, .0042, 7, .0115), (110, .0055, 17, .0105), (80, .0068, 32, .0095))):
    for k in range(cnt):
        y = (k + .5) / cnt * 352 - 176 + rng.normal(0, 1.2); el = hairline_el(y) + rng.normal(0, 1.6 if abs(y) < 90 else 1); el2 = el + dy * (1 if abs(y) < 95 else .4); a = sc.dir(y, min(el2, 88))
        c, N = sc.arc(a, gdL, 12, .0010 + lift * .3, lift + .003, route(y, el)); c += np.sin(np.linspace(0, np.pi, 12))[:, None] * N * rng.uniform(0, .0022); add_card(c, N, wd * rng.uniform(.75, 1.25), .006, 0 if layer < 2 else rng.integers(0, 2), 0 if layer == 0 else rng.uniform(0, .06), .97, grey=greyat(y))
for k in range(420):  # the hairline itself: short, fine and sparse, lying flat
    y = rng.uniform(-104, 104); a = sc.dir(y, hairline_el(y) - rng.gamma(1.6, 1.1) + 1.2); e = sc.dir(y * rng.uniform(1.04, 1.22), min(hairline_el(y) + rng.uniform(8, 20), 86)); c, N = sc.arc(a, e, 5, .0006, .0035); add_card(c, N, .0050, .0026, 3, 0, .9, grey=greyat(y))
for k in range(110):
    y = rng.choice([-1, 1]) * rng.uniform(8, 98); a = sc.dir(y, hairline_el(y) + rng.uniform(1, 5)); e = sc.dir(y * rng.uniform(.96, 1.10) + rng.normal(0, 3), hairline_el(y) - rng.gamma(2.2, 2.4)); c, N = sc.arc(a, e, 7, .0008, rng.uniform(.002, .0065)); add_card(c, N, .0034, .0012, 3, 0, 1, grey=greyat(y))
# Coiled and pinned: two twisted ropes of hair wound flat on the back of the head.
gn = gather - sc.c; gn /= np.linalg.norm(gn); gx = np.cross([0, 1., 0], gn); gx /= np.linalg.norm(gx); gy = np.cross(gn, gx); th = np.linspace(0, 2 * np.pi * 2.35, 110); rr = np.interp(th / th[-1], [0, 1], [.046, .011]); hh = np.interp(th / th[-1], [0, .6, 1], [.011, .017, .021]); core = gather + gx * (np.cos(th) * rr)[:, None] * .92 + gy * (np.sin(th) * rr)[:, None] * 1.08 + gn * hh[:, None]; core = np.vstack([core[:1] - gn * .012 - gy * .008, core]); T, NN, BB = frames(core, (0, 1, 0)); sL = np.r_[0, np.cumsum(np.linalg.norm(np.diff(core, axis=0), axis=1))]
for k in range(2):
    ph = sL / .034 * np.pi + k * np.pi; c = core + NN * (np.cos(ph) * .0058)[:, None] + BB * (np.sin(ph) * .0058)[:, None]; tb_ = tube(c, .0088, 9, cap=True); g = tb_.uv.copy(); tb_.uv = np.stack([.01 + (g[:, 0] / max(g[:, 0].max(), 1e-6)) * .23, .08 + (np.abs((g[:, 1] / .16) % 2 - 1)) * .5], 1); tb_.tint[:] = COPPER * (.95 + .25 * k); tb_.mat[:, 3] = 1; tb_.rigid('head', ALL); hp.append(tb_); tt, n_, b_ = frames(c)
    for r in range(26): o = rng.uniform(0, 2 * np.pi); s0 = rng.integers(0, 88); q = slice(s0, s0 + 22, 4); d = n_ * math.cos(o) + b_ * math.sin(o); add_card(c[q] + d[q] * .0091, d[q], .0060, .004, 2, 0, 1, grey=.24)
for a_, w_ in ((.5, .058), (-.75, .054)):  # two bronze pins
    d = gx * math.cos(a_) + gy * math.sin(a_); q = gather + gn * .026; pn = tube(np.array([q - d * w_, q + gn * .003, q + d * w_ * 1.05]), np.array([.0010, .0018, .0021]), 7); parts.append(mat(pn, 'brass', 0x857050, .4).rigid('head', ALL)); hd_ = lathe([(0, .0045), (.0042, .002), (.0048, -.001), (0, -.004)], 10); hd_.p += q + d * w_ * 1.07; parts.append(mat(hd_, 'brass', 0x857050, .4).rigid('head', ALL))
# The founder's cap band: a wide strap of scorched leather that kept hair out of the pour.
by = np.linspace(-180, 180, 121); be = lambda y: np.interp(abs(y), [0, 22, 45, 65, 85, 110, 145, 180], [57, 55, 47, 36, 21, 4, -12, -18]); nw = 9; BW = .036
rows_ = []
for dw in np.linspace(-1, 1, nw):
    q = np.array([sc.hit(sc.dir(y, be(y)), 0) for y in by]); tn = np.gradient(q, axis=0); tn[[0, -1]] = q[1] - q[-2]; nn = q - sc.c; nn /= np.linalg.norm(nn, axis=1, keepdims=True); cr_ = np.cross(tn, nn); cr_ /= np.linalg.norm(cr_, axis=1, keepdims=True); d = q + cr_ * dw * BW / 2 - sc.c; rows_.append([sc.hit(k / np.linalg.norm(k), 0) for k in d])
Bd = np.array(rows_); Br = np.linalg.norm(Bd - sc.c, axis=2); Bn = (Bd - sc.c) / Br[..., None]
for _ in range(14): Br[:, 1:-1] = Br[:, 1:-1] * .5 + (Br[:, 2:] + Br[:, :-2]) * .25; w_ = Br[:, 0] * .5 + (Br[:, 1] + Br[:, -2]) * .25; Br[:, 0] = Br[:, -1] = w_; Br[1:-1] = Br[1:-1] * .6 + (Br[2:] + Br[:-2]) * .2
Br += np.interp(np.abs(by), [0, 30, 60, 100, 180], [.0026, .0034, .0052, .0062, .0068])[None] + .0008 * (1 - np.linspace(-1, 1, nw)[:, None] ** 2); outer = sc.c + Bn * (Br + .0030)[..., None]; inner = sc.c + Bn * Br[..., None]; nb_ = len(by); vv = np.concatenate([outer.reshape(-1, 3), inner.reshape(-1, 3)]); I = lambda q, i, j: q * nw * nb_ + i * nb_ + j; f, uv = [], []; al_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(outer[nw // 2], axis=0), axis=1))]
for i in range(nw - 1):
    for j in range(nb_ - 1):
        for q in (0, 1): a = [I(q, i, j), I(q, i + 1, j), I(q, i + 1, j + 1), I(q, i, j + 1)]; u = np.array([[al_[j], i * .0045], [al_[j], (i + 1) * .0045], [al_[j + 1], (i + 1) * .0045], [al_[j + 1], i * .0045]]) / .5; f.append(a if q else a[::-1]); uv.append(u if q else u[::-1])
for i in (0, nw - 1):
    for j in range(nb_ - 1): a = [I(0, i, j), I(0, i, j + 1), I(1, i, j + 1), I(1, i, j)]; f.append(a if i else a[::-1]); uv.append(np.array([[al_[j], 0], [al_[j + 1], 0], [al_[j + 1], .004], [al_[j], .004]]) / .5)
band = solid(vv, f, uv, angle=.8); o_ = band.p - sc.c
if np.median((band.n * o_).sum(1)[np.linalg.norm(o_, axis=1) > np.median(np.linalg.norm(o_, axis=1))]) < 0: band.n = -band.n; band.tri = band.tri[:, ::-1]
kb = KDTree(inner.size // 3); [kb.insert(Vector(q), i) for i, q in enumerate(inner.reshape(-1, 3))]; kb.balance(); br2 = Br.reshape(-1); bd2 = Bn.reshape(-1, 3)
for x in hp:
    if x.mat[:, 3].max() >= .9 and x is not cap: continue
    o_ = x.p - sc.c; r_ = np.linalg.norm(o_, axis=1)
    for q in range(len(o_)):
        c2, i2, d2 = kb.find(Vector(sc.c + o_[q] / r_[q] * r_[q]))
        if d2 < .019: lim = br2[i2] - .0016; x.p[q] = sc.c + o_[q] / r_[q] * min(r_[q], lim + max(0, d2 - .011) * .9)
bp_ = inner[nw // 2]; bn = Bn[nw // 2]; parts.append(mat(band, 'leather', 0x34241a, .55).rigid('head', ALL))
for e_ in (1, nw - 2): st_ = outer[e_] + Bn[e_] * .0002; [parts.append(mat(tube(st_[k:k + 2], .0007, 4), 'linen', 0x6f6148).rigid('head', ALL)) for k in range(0, nb_ - 2, 2)]
for k in (37, 83):  # cast rings at the temples
    n0 = bn[k]; n0 = np.cross(outer[nw - 2][k] - outer[1][k], outer[nw // 2][k + 1] - outer[nw // 2][k - 1]); n0 *= np.sign(n0 @ bn[k]) / np.linalg.norm(n0); a_ = np.cross(n0, [0, 1., 0]); a_ /= np.linalg.norm(a_); c_ = np.cross(a_, n0); tt_ = np.linspace(0, 2 * np.pi, 21)
    for r_ in (.0045, .0095): parts.append(mat(tube(outer[nw // 2][k] + n0 * .0006 + r_ * (np.cos(tt_)[:, None] * a_ + np.sin(tt_)[:, None] * c_), .0011, 5, cap=False), 'brass', 0x857050, .4).rigid('head', ALL))

# ---------- lantern (rune-lantern, always lit) ----------
o = extra['lantern']; hx = lambda y, r, n=6: np.array([[math.sin(k * 2 * np.pi / n) * r, y, math.cos(k * 2 * np.pi / n) * r] for k in range(n)]); LN = []
def lan(m, l, t, wear=0, extra_=0): m.p += o; LN.append(mat(m, l, t, wear, extra_).rigid('lantern', ALL))
lan(lathe([(0, -.046), (.012, -.046), (.030, -.058), (.036, -.066), (.037, -.072), (.031, -.075), (.0, -.075)], 6), 'iron', 0x55504a); lan(lathe([(0, -.152), (.033, -.152), (.038, -.156), (.038, -.166), (.028, -.172), (.0, -.172)], 6), 'iron', 0x55504a)
for a, c in zip(hx(-.074, .033), hx(-.154, .034)): lan(tube(np.array([a, (a + c) / 2 * [1.04, 1, 1.04], c]), .0026, 6), 'brass', BRASS)
for y in (-.100, -.128): h = hx(y, .0345); lan(tube(np.vstack([h, h[:1]]), .0014, 5, cap=False), 'brass', BRASS)
lan(tube(np.array([[math.sin(t) * .013, -.034 + math.cos(t) * .013, 0] for t in np.linspace(0, 2 * np.pi, 17)]), .0022, 6, cap=False), 'iron', 0x55504a); lan(tube(np.array([[0, .012, 0], [0, -.022, 0]]), .003, 6), 'hide', DARK)
core = lathe([(0, -.148), (.012, -.146), (.020, -.128), (.022, -.112), (.016, -.092), (.007, -.080), (0, -.078)], 12); lan(core, 'bone', 0xffffff, 0, 1.0)  # extra 1 on a non-hair layer means emissive

# ---------- axe and shield ----------
def hand_frame(s):
    a, c = J[f'f21.{s}'], J[f'f51.{s}']; ax = a - c; ax /= np.linalg.norm(ax); palm = (J[f'f31.{s}'] * .55 + J[f'hand.{s}'] * .45); fd = J[f'f31.{s}'] - J[f'hand.{s}']; fd /= np.linalg.norm(fd); nrm = np.cross(ax, fd) * (1 if s == 'L' else -1); nrm /= np.linalg.norm(nrm)
    th = J[f'f12.{s}'] - palm
    if nrm @ (J[f'f33.{s}'] - J[f'f31.{s}'] - fd * ((J[f'f33.{s}'] - J[f'f31.{s}']) @ fd)) < 0: nrm = -nrm
    return palm, ax, fd, nrm
palm, ax, fd, nr = hand_frame('R'); grip = palm + nr * .030 + fd * .012; print('grip', grip, ax, nr)
AX = []  # the Clapper: a founder's hewing axe on a long haft, balanced by the clapper of a bell
hd = spline([[0, -.47, -.004], [0, -.25, 0], [0, 0, .002], [0, .30, .003], [0, .553, -.002]], 34); AX.append(mat(grain(tube(hd, np.interp(np.linspace(0, 1, 34), [0, .1, .45, .6, .95, 1], [.0165, .0150, .0142, .0150, .0138, .013]), 12, squash=.78)), 'wood', 0x5c4530, .6))
for lo_, n_ in ((-.075, 44), (.17, 18)): AX.append(mat(tube(np.array([[math.cos(k * 1.9) * .0150 * .80, lo_ + k * .0043, math.sin(k * 1.9) * .0156] for k in range(n_)]), .0024, 5), 'hide', 0x33231a, .5))
cl = lathe([(0, -.655), (.013, -.655), (.0165, -.648), (.0145, -.640), (.012, -.632), (.021, -.618), (.036, -.598), (.0425, -.575), (.0415, -.553), (.033, -.533), (.0215, -.515), (.0175, -.495), (.0195, -.488), (.0195, -.455), (.0165, -.450)], 24); AX.append(mat(cl, 'iron', 0x6d6760, .55)); [AX.append(mat(tube(np.stack([np.sin(a_) * r_, np.full(25, y_), np.cos(a_) * r_], 1), .0026, 6, cap=False), 'brass', 0x857050, .5)) for a_ in [np.linspace(0, 2 * np.pi, 25)] for r_, y_ in ((.0425, -.572), (.0200, -.484), (.0200, -.462))]
def blade():
    # A broad straight-edged cheek, even above and below the haft, pierced by a cast ring.
    n, k = 30, 26; V = np.zeros((2, n, k, 3))
    for i, s_ in enumerate(np.linspace(0, 1, n)):
        z = .010 + s_ * .125; sp = np.interp(s_, [0, .18, .45, 1], [.030, .030, .052, .098]); th = np.interp(s_, [0, .15, .30, .80, .90, 1], [.0165, .0110, .0068, .0046, .0036, .0002])
        for j, t_ in enumerate(np.linspace(-1, 1, k)): e_ = 1 - .35 * abs(t_) ** 6; zz = z + .010 * (1 - t_ ** 2) * s_ ** 2; y_ = .505 + sp * t_; V[0, i, j] = [th * e_, y_, zz]; V[1, i, j] = [-th * e_, y_, zz]
    vv = V.reshape(-1, 3); f, uv = [], []; I = lambda q, i, j: q * n * k + i * k + j
    for q in (0, 1):
        for i in range(n - 1):
            for j in range(k - 1): a = [I(q, i, j), I(q, i + 1, j), I(q, i + 1, j + 1), I(q, i, j + 1)]; a = a[::-1] if q == 0 else a; f.append(a); uv.append(vv[a][:, 1:])
    for j, fl in ((0, 0), (k - 1, 1)):
        for i in range(n - 1): a = [I(0, i, j), I(0, i + 1, j), I(1, i + 1, j), I(1, i, j)]; a = a[::-1] if fl else a; f.append(a); uv.append(vv[a][:, [0, 2]])
    for j in range(k - 1): a = [I(0, 0, j), I(0, 0, j + 1), I(1, 0, j + 1), I(1, 0, j)]; f.append(a[::-1]); uv.append(vv[a[::-1]][:, :2])
    m = solid(vv, f, uv, angle=.5); m = mat(m, 'iron', 0x8f9294); edge = np.clip((m.p[:, 2] - .112) / .022, 0, 1); m.tint *= (.80 + .75 * edge)[:, None]; m.mat[:, 2] = (1 - edge) * .7; return m
AX.append(blade()); a_ = np.linspace(0, 2 * np.pi, 27)
for x_ in (-1, 1): [AX.append(mat(tube(np.stack([np.full(27, x_ * t_), .505 + np.sin(a_) * r_, .068 + np.cos(a_) * r_], 1), .0021, 6, cap=False), 'brass', 0x857050, .4)) for r_, t_ in ((.024, .0066), (.013, .0066))]
AX.append(mat(lathe([(.0195, .468), (.0220, .474), (.0220, .536), (.0195, .542), (.012, .545)], 16, .92), 'iron', 0x7c7d7d, .6)); bk = box(.034, .046, .040, .005); bk.p += [0, .505, -.036]; AX.append(mat(bk, 'iron', 0x7c7d7d, .6)); wd = box(.004, .006, .020, .001); wd.p += [0, .554, 0]; AX.append(mat(wd, 'brass', BRASS))
M = np.eye(4); yv = ax; zv = fd * .94 + nr * -.34; zv -= yv * (zv @ yv); zv /= np.linalg.norm(zv); xv = np.cross(yv, zv); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = xv, yv, zv, grip
axe = join(AX).move(M).rigid('hand.R', ALL); tip = M @ [0, .59, .14, 1]; heel = M @ [0, .41, .14, 1]
SH = []  # a standing shard of a great bell: the bell's own curve from shoulder to lip, broken down both sides
ns_, nt_ = 61, 105; jag = np.random.default_rng(12); kn = lambda n_, a_: np.interp(np.linspace(0, 1, 200), np.linspace(0, 1, n_), jag.uniform(-1, 1, n_)) * a_
jl, jr, jt = kn(13, .060) + kn(31, .030) + kn(70, .012), kn(12, .064) + kn(33, .030) + kn(74, .012), kn(9, .030) + kn(21, .016) + kn(48, .006); V = np.zeros((2, nt_, ns_, 3)); UVs = np.zeros((nt_, ns_, 2)); chip = np.random.default_rng(5)
for i, t_ in enumerate(np.linspace(0, 1, nt_)):
    for j, q in enumerate(np.sign(np.linspace(-1, 1, ns_)) * np.abs(np.linspace(-1, 1, ns_)) ** .8):
        y0_ = .405 + np.interp((q + 1) / 2, np.linspace(0, 1, 200), jt) - .085 * max(0, q - .15) - .03 * q ** 2; y = y0_ + (-.425 - y0_) * t_; k = (.42 - y) / .845; r = np.interp(k, [0, .10, .30, .60, .78, .90, 1], [.172, .204, .218, .236, .266, .318, .368]); al = (-1.16 + np.interp(t_, np.linspace(0, 1, 200), jl)) if q < 0 else (1.10 + np.interp(t_, np.linspace(0, 1, 200), jr)); al *= 1 - .27 * k - .10 * np.exp(-(k / .16) ** 2)
        rib = sum(.0050 * np.exp(-((k - c) / .0085) ** 2) for c in (.085, .112, .60, .632, .664, .90)); th = .0150 + .017 * np.clip((k - .78) / .14, 0, 1); a = abs(q) * al
        for s_ in (0, 1): rr_ = r + (rib if s_ == 0 else -th); V[s_, i, j] = [math.sin(a) * rr_, y, math.cos(a) * rr_ - .235]
        UVs[i, j] = [.5 + a / 1.16 * .5, k]
vv = V.reshape(-1, 3); uvv = np.tile(UVs.reshape(-1, 2), (2, 1)); I = lambda s_, i, j: s_ * nt_ * ns_ + i * ns_ + j; f, uv = [], []
def grid(s_):
    f, uv = [], []
    for i in range(nt_ - 1):
        for j in range(ns_ - 1): a = [I(s_, i, j), I(s_, i + 1, j), I(s_, i + 1, j + 1), I(s_, i, j + 1)]; a = a if s_ == 0 else a[::-1]; f.append(a); uv.append(uvv[a])
    return f, uv
f, uv = grid(0); bd = mat(solid(vv, f, uv, angle=.7), 'shield', 0xffffff); bd.uv = np.clip(bd.uv, .004, .996); SH.append(bd)
f, uv = grid(1); bd = mat(solid(vv, f, [u * [.6, .85] for u in uv], angle=.9), 'brass', 0x5c4730, .9); SH.append(bd)  # raw casting inside
# The break: bright, coarse-grained bronze where the bell came apart, a finger thick and thicker at the lip.
rim_ = [(i, 0) for i in range(nt_)] + [(nt_ - 1, j) for j in range(1, ns_)] + [(i, ns_ - 1) for i in range(nt_ - 2, -1, -1)] + [(0, j) for j in range(ns_ - 2, 0, -1)]; nr2 = len(rim_); A0 = np.array([V[0][c] for c in rim_]); A1 = np.array([V[1][c] for c in rim_]); mid_c = vv.mean(0); mids = []
for t_ in (.30, .68): q = A0 * (1 - t_) + A1 * t_; o_ = q - mid_c; o_[:, 2] = 0; o_ /= np.linalg.norm(o_, axis=1, keepdims=True) + 1e-9; lip_ = np.array([c[0] == nt_ - 1 for c in rim_]); mids.append(q + o_ * (np.where(lip_, .002, chip.uniform(-.002, .007, nr2)))[:, None])
RV = np.concatenate([A0, mids[0], mids[1], A1]); f, uv = [], []; al2 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A0, axis=0), axis=1))]
for q in range(nr2):
    q1 = (q + 1) % nr2; u0, u1 = al2[q], al2[q] + .01
    for l_ in range(3): f.append([l_ * nr2 + q, (l_ + 1) * nr2 + q, (l_ + 1) * nr2 + q1, l_ * nr2 + q1]); uv.append(np.array([[u0, l_ * .008], [u0, l_ * .008 + .008], [u1, l_ * .008 + .008], [u1, l_ * .008]]))
bd = mat(solid(RV, f, uv, angle=.25), 'brass', 0xb08c5c, .25); bd.tint *= chip.uniform(.72, 1.12, len(bd.p))[:, None]; SH.append(bd)
fa, ha = J['forearm.L'], J['hand.L']; d = (ha - fa) / np.linalg.norm(ha - fa); out = np.cross([0, 0, 1.], d); out /= np.linalg.norm(out); out = out if out[1] > 0 else -out; out = out * .96 + np.array([0, 0, .28]); out -= d * (out @ d); out /= np.linalg.norm(out); M2 = np.eye(4); M2[:3, 2] = out; up_ = np.cross(d, out); up_ *= np.sign(up_[2]); up_ = up_ * math.cos(.46) - d * math.sin(.46); M2[:3, 1] = up_; M2[:3, 0] = np.cross(up_, out); M2[:3, 3] = fa + (ha - fa) * .78 + out * .084; 
SW, sd = [], np.cross(d, out); sd /= np.linalg.norm(sd); palmL, axL, fdL, nrL = hand_frame('L'); skb = tree([sk_] if 'sk_' in globals() else [coat])
inn = tree([Mesh(x.p, x.n, x.uv, x.tri).move(M2) for x in SH[1:2]])
def plate(q):  # out to the casting's own inner face, wherever it curves to
    h = inn.ray_cast(Vector(q - out * .03), Vector(out), .25); return q + out * (h[3] - .034) if h[0] is not None else q + out * .02
for at_, wd_s in ((.24, .038), (.62, .034)):  # two broad straps the forearm goes through, riveted to the plate on either side
    c = fa + (ha - fa) * at_; hw, dp = .060 - .010 * at_, .058 - .012 * at_; a_ = np.linspace(0, np.pi, 15); Q = np.array([c + sd * math.cos(x) * hw - out * math.sin(x) * dp for x in a_]); Q = np.vstack([plate(c + sd * (hw + .026)), plate(c + sd * (hw + .010)), c + sd * hw + out * .022, Q, c - sd * hw + out * .022, plate(c - sd * (hw + .010)), plate(c - sd * (hw + .026))]); Q = spline(Q, 40); N_ = np.cross(np.gradient(Q, axis=0), d); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); N_ *= np.sign((N_ * (Q - c)).sum(1).mean()); SW.append(mat(strap(Q, N_, wd_s, .0048), 'leather', 0x4a2f1e, .5))
    for e_ in (0, -1): hd_ = lathe([(0, .006), (.007, .0045), (.0105, 0)], 12); place(hd_, Q[e_] + (Q[2 if e_ == 0 else -3] - Q[e_]) * .25 - out * .004, sd, -out) if False else None; q = Q[1 if e_ == 0 else -2] - out * .006; SW.append(mat(tube(np.array([q, q - out * .004, q - out * .006]), np.array([.0085, .0070, .003]), 9), 'brass', 0x857050, .4))
    bkl = place(buckle(.030, wd_s + .012, .0026), c - out * (dp + .004) + sd * .012, -out, d); SW.append(mat(bkl, 'iron', IRON, .4))
gc = palmL + nrL * .026 + fdL * .010; bar = np.array([plate(gc + axL * .070), gc + axL * .064 + out * .012, gc + axL * .054, gc, gc - axL * .054, gc - axL * .064 + out * .012, plate(gc - axL * .070)]); SW.append(mat(tube(spline(bar, 30), .0085, 9), 'iron', 0x5b5650, .6)); SW.append(mat(tube(np.array([gc + axL * .046, gc, gc - axL * .046]), .0125, 10), 'hide', 0x33231a, .5))
for m_ in SW: m_.rigid('twist.L', ALL)
shield = join([join(SH).move(M2).rigid('twist.L', ALL)] + SW)

# ---------- skin, eyes, features ----------
sk_ = skin(b, lambda v, W: (W[:, B('head', 'jaw', 'neck', 'lidU.L', 'lidU.R', 'lidD.L', 'lidD.R')].sum(1) > .3) & (v[:, 1] > ny - .06) | (W[:, hands].sum(1) > .02), hairline=lambda p: np.array([np.clip((math.degrees(math.asin(np.clip(d[1], -1, 1))) - hairline_el(math.degrees(math.atan2(d[0], d[2]))) + 3) / 9, 0, 1) ** 1.5 if y > ny + .05 else 0 for d, y in zip((p - sc.c) / np.linalg.norm(p - sc.c, axis=1, keepdims=True), p[:, 1])]), hair=COPPER * .55)
# ears are not hair
ear = np.zeros(len(sk_.p)); 
ey = eyes(b); TL = []; ebv = tree([ey]); sbv = tree([sk_])
for s_ in 'LR':  # a thin wet bead where the eye meets the lower lid
    e0 = J[f'eye.{s_}']; Q = []
    for x_ in np.linspace(-.0125, .0125, 17):
        for y_ in np.linspace(.002, -.014, 33):
            o_ = Vector((e0[0] + x_, e0[1] + y_, e0[2] + .10)); h1, h2 = ebv.ray_cast(o_, Vector((0, 0, -1)), .2), sbv.ray_cast(o_, Vector((0, 0, -1)), .2)
            if h2[0] is not None and (h1[0] is None or h2[3] < h1[3]): 
                if Q is not None and y_ < .001: Q.append([o_[0], o_[1] + .0004, h2[0][2] - .0003])
                break
    if len(Q) > 6: Q = np.array(Q); Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4; t_ = tube(Q, .00055, 5); t_.uv[:] = ey.uv[np.argmax(np.abs(ey.p[:, 0] - e0[0]))]; t_.w = np.zeros((len(t_.p), len(BONES))); t_.w[:, B('head')[0]] = 1; TL.append(t_)
print('tear lines', [len(t_.p) for t_ in TL]); ey = join([ey] + TL); ft = features(b, 4, 1); ft.tint[:] = np.where((ft.uv[:, 0] < .7)[:, None], COPPER * .75 + .006, .014)
outfit = join([pad(x) for x in parts] + [pad(hood)] + LN); cloak = ck; hair = join([pad(ft)] + hp); gear = join([axe, shield]); sk_, ey = pad(sk_), pad(ey)
print('occlusion'); T_ = tree([sk_, outfit, cloak, hair])
for m_, r_ in ((sk_, 48), (outfit, 28), (cloak, 24), (hair, 16)): ao(m_, T_, r_, .16)
hair.mat[:, 1] = .35 + .65 * hair.mat[:, 1]; ao(gear, tree([gear]), 24, .06)
meta = dict(cloak=[NV, NU], braid=NB, axeTip=tip[:3].tolist(), axeHeel=heel[:3].tolist(), grip=grip.tolist(), gripAxis=ax.tolist(), shield=M2[:3, 3].tolist(), shieldOut=out.tolist(), height=float(J['headtop'][1]), bell=True, eye=float(J['eye.L'][1]))
meshes = dict(skin=sk_, eyes=ey, hair=hair, outfit=outfit, cloak=cloak, gear=gear); write_glb(OUT + 'isaura.glb', JT, PAR, meshes, ALL, meta)
def thin(m, k):  # fewer, wider, shorter-sampled cards for the phone tier
    n = len(m.p) // 3; r = np.unique(np.round(np.linspace(0, n - 1, max(3, n // 2 if n < 12 else n // 3))).astype(int)); i = (r[:, None] * 3 + np.arange(3)).reshape(-1); P = m.p[i].reshape(-1, 3, 3); c_ = P[:, 1:2].copy(); P = c_ + (P - c_) * k; q = [[a, a + 1, a + 4] if t == 0 else [a, a + 4, a + 3] for j in range(len(r) - 1) for a in (j * 3, j * 3 + 1) for t in (0, 1)]
    return Mesh(P.reshape(-1, 3), m.n[i], m.uv[i], q, m.w[i], m.tint[i], m.mat[i])
cards = [x for x in hp if x.mat[:, 3].max() < .9]; tubes = [x for x in hp if x.mat[:, 3].max() >= .9]
cards.sort(key=lambda x: -len(x.p)); step = max(1, len([x for x in cards if len(x.p) == 36]) // 72); hlow = join([decimate(pad(ft), .5)] + [thin(x, 2.1) for x in [x for x in cards if len(x.p) == 36][::step]] + [decimate(x, .30 if len(x.tri) > 3000 else .22) for x in tubes]); kd_ = tree([hair]); ao(hlow, T_, 12, .16); hlow.mat[:, 1] = .35 + .65 * hlow.mat[:, 1]
low = dict(skin=decimate(sk_, .15), eyes=decimate(ey, .3), hair=hlow, outfit=decimate(outfit, 9600 / len(outfit.tri)), cloak=decimate(cloak, 2100 / len(cloak.tri)), gear=decimate(gear, 3200 / len(gear.tri)))

tot = sum(len(m_.tri) for m_ in low.values()); print('low total', tot); write_glb(OUT + 'isaura_low.glb', JT, PAR, low, ALL, meta)
# The 'lite' tier: about 9k triangles in four draws; cloth, cloak and gear share one mesh and one material.
sl = [x for x in cards if len(x.p) == 36]; hl = join([decimate(pad(ft), .4)] + [thin(x, 3.0) for x in sl[::max(1, len(sl) // 30)]] + [decimate(x, .14 if len(x.tri) > 3000 else .09) for x in tubes]); kd_ = tree([hair]); ao(hl, T_, 12, .16); hl.mat[:, 1] = .35 + .65 * hl.mat[:, 1]
cut = lambda m, n: decimate(m, n / len(m.tri))
def seen(m, k=.13): dark = m.mat[:, 1] < k; f = m.tri[~dark[m.tri].all(1)]; print('hidden layers dropped', len(m.tri) - len(f), 'of', len(m.tri)); u, i = np.unique(f, return_inverse=True); return Mesh(m.p[u], m.n[u], m.uv[u], i.reshape(-1, 3), m.w[u], m.tint[u], m.mat[u])
lite = dict(skin=cut(sk_, 1400), eyes=cut(ey, 90), hair=hl, outfit=join([cut(seen(outfit), 4500), cut(cloak, 900), cut(gear, 1500)]))
print('lite total', sum(len(m_.tri) for m_ in lite.values())); # isaura_lite.glb is frozen as shipped: its look was approved by the user. Uncomment to replace it.
# write_glb(OUT + 'isaura_lite.glb', JT, PAR, lite, ALL, meta)
