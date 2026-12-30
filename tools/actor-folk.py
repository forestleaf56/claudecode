"""The people of the Reach. Usage: actor-folk.py [name ...]  ->  folk_<name>.glb and folk_<name>_far.glb. All original designs."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actor_dress import *
from mathutils.kdtree import KDTree
ARMS = [i for i, x in enumerate(BONES) if x[:5] == 'twist' or 'arm' in x or x[:4] == 'hand' or x[0] == 'f' and x[1].isdigit()]
HANDS = [i for i, x in enumerate(BONES) if x[:4] == 'hand' or x[0] == 'f' and x[1].isdigit()]
FOLK = {
 # race = african, asian, caucasian. gown: hem height as a fraction of knee height, None for a knee-length tunic.
 'edda': dict(tall=1.62, sex=.0, age=.93, muscle=.42, weight=.56, race=(.05, .05, .9), skin='old_f', eye='grey', coat=('wool', 0x3d3f43), sleeve=1, hem=.32, belt=0x2c251f, shawl=('boucle', 0x462f2d, .46), head=('wimple', 'linen', 0x908a7f), hair=(.40, .37, .32), style='bun', keys=True,
   detail={'nose/nose-hump-incr': .6, 'nose/nose-scale-vert-incr': .4, 'cheek/?-cheek-volume-decr': .7, 'cheek/?-cheek-bones-incr': .5, 'mouth/mouth-laugh-lines-in': .8, 'chin/chin-prominent-incr': .4}),
 'maud': dict(tall=1.66, sex=.0, age=.62, muscle=.45, weight=.74, race=(.0, .05, .95), skin='fair_f', eye='green', coat=('linen', 0x625744), sleeve=.72, hem=.42, belt=0x4a382b, apron=('linen', 0x827c6f, .55), vest=('wool', 0x48362c), head=('kerchief', 'linen', 0x613e36), hair=(.070, .036, .020), style='bun', pouches=3,
   detail={'nose/nose-point-up': .4, 'cheek/?-cheek-volume-incr': .7, 'mouth/mouth-scale-horiz-incr': .3, 'chin/chin-width-incr': .4, 'mouth/mouth-angles-up': .4}),
 'joss': dict(tall=1.84, sex=1.0, age=.60, muscle=.92, weight=.66, race=(.72, .0, .28), skin='dark_m', eye='brown', coat=('linen', 0x6c665b), sleeve=.40, hem=1.18, belt=0x2b211a, apron=('leather', 0x4b3b2f, .62, True), head=None, hair=(.012, .010, .009), style='crop', beard=.05, bracers=True,
   detail={'nose/nose-scale-horiz-incr': .3, 'chin/chin-width-incr': .7, 'chin/chin-bones-incr': .6, 'neck/neck-scale-horiz-incr': .5, 'eyebrows/eyebrows-trans-down': .5}),
 'wick': dict(tall=1.22, sex=.35, age=.27, muscle=.42, weight=.42, race=(.0, .1, .9), skin='fair_f', eye='brownlight', coat=('wool', 0x5f4e3a), sleeve=.9, hem=.95, belt=0x3a2e25, scarf=('boucle', 0x553530), head=('cap', 'fleece', 0x534a3f), hair=(.12, .078, .042), style='shag',
   detail={'nose/nose-point-up': .5, 'cheek/?-cheek-volume-incr': .3, 'ears/?-ear-scale-incr': .5}),
 'tamsin': dict(tall=1.74, sex=.08, age=.56, muscle=.78, weight=.50, race=(.25, .25, .5), skin='tan_f', eye='brown', coat=('twill', 0x2f3a3d), sleeve=.66, hem=1.12, belt=0x463528, vest=('hide', 0x4c3d32), hood=('waxed', 0x3c3a31), head=None, hair=(.030, .020, .015), style='plait', bracers=True, pouches=1,
   detail={'nose/nose-scale-vert-incr': .3, 'nose/nose-curve-concave': .3, 'cheek/?-cheek-bones-incr': .8, 'cheek/?-cheek-inner-decr': .5, 'mouth/mouth-lowerlip-volume-incr': .4, 'eyes/?-eye-corner1-up': .4}),
 'luth': dict(tall=1.70, sex=1.0, age=.90, muscle=.38, weight=.34, race=(.2, .1, .7), skin='old_m', eye='grey', coat=('wool', 0x534f45), sleeve=1.02, hem=.26, belt=0x7d7159, hood=('wool', 0x5f5a4d), mantle=('wool', 0x5f5a4d, .40), head=None, hair=(.33, .315, .285), style='tonsure', beard=.17, bells=True,
   detail={'nose/nose-hump-incr': .5, 'cheek/?-cheek-volume-decr': .9, 'forehead/forehead-scale-vert-incr': .5, 'ears/?-ear-scale-incr': .5, 'neck/neck-scale-vert-incr': .4}),
 'hob': dict(tall=1.69, sex=1.0, age=.80, muscle=.55, weight=.70, race=(.0, .0, 1.0), skin='old_m', eye='brownlight', coat=('waxed', 0x3d4043), sleeve=1, hem=.80, belt=0x2b241e, scarf=('boucle', 0x6c5236), head=('brim', 'waxed', 0x3a3a37), hair=(.20, .19, .17), style='fringe', beard=.09, moustache=True,
   detail={'nose/nose-scale-horiz-incr': .7, 'nose/nose-point-down': .4, 'cheek/?-cheek-volume-incr': .4, 'eyes/?-eye-bag-incr': .7, 'chin/chin-jaw-drop-decr': .2}),
 'fisher': dict(tall=1.76, sex=1.0, age=.52, muscle=.66, weight=.44, race=(.05, .1, .85), skin='fair_m', eye='grey', coat=('wool', 0x49473d), sleeve=.7, hem=1.10, belt=0x3b2f25, vest=('fleece', 0x625b4f), head=('cap', 'wool', 0x462e2b), hair=(.075, .042, .022), style='shag', beard=.035,
   detail={'nose/nose-scale-depth-incr': .5, 'chin/chin-prominent-decr': .3, 'cheek/?-cheek-bones-incr': .4, 'forehead/forehead-temple-decr': .4}),
 'nell': dict(tall=1.68, sex=.0, age=.50, muscle=.5, weight=.42, race=(.62, .08, .30), skin='tan_f', eye='brown', coat=('linen', 0x4e5750), sleeve=.80, hem=.36, belt=0x534231, vest=('quilt', 0x604638), head=('kerchief', 'linen', 0x968767), hair=(.018, .013, .011), style='bun', tone=0xa19083,
   detail={'mouth/mouth-scale-vert-incr': .4, 'nose/nose-scale-horiz-incr': .3, 'cheek/?-cheek-bones-incr': .5, 'chin/chin-width-decr': .3}),
 'peatman': dict(tall=1.79, sex=1.0, age=.66, muscle=.74, weight=.80, race=(.0, .25, .75), skin='fair_m', eye='brown', coat=('boucle', 0x3c332b), sleeve=.8, hem=1.0, belt=0x534231, hood=('wool', 0x3f443c), mantle=('wool', 0x3f443c, .24), head=None, hair=(.09, .045, .022), style='crop', beard=.085, moustache=True, pouches=1,
   detail={'nose/nose-scale-horiz-incr': .5, 'cheek/?-cheek-volume-incr': .5, 'chin/chin-width-incr': .5, 'forehead/forehead-nubian-incr': .3}),
 'wren': dict(tall=1.61, sex=.0, age=.46, muscle=.45, weight=.40, race=(.0, .35, .65), skin='fair_f', eye='green', coat=('twill', 0x553d37), sleeve=.95, hem=.50, belt=0x2c251f, apron=('linen', 0x595f5e, .6), shawl=('boucle', 0x535345, .26), head=None, hair=(.17, .115, .062), style='plait',
   detail={'nose/nose-point-up': .3, 'mouth/mouth-scale-horiz-decr': .3, 'cheek/?-cheek-bones-incr': .4, 'eyes/?-eye-scale-incr': .2}),
 'mower': dict(tall=1.89, sex=1.0, age=.44, muscle=.60, weight=.32, race=(.15, .1, .75), skin='fair_m', eye='brownlight', coat=('linen', 0x7a7260), sleeve=.42, hem=1.50, belt=0x3b2f25, legs=0x4a4134, head=('brim', 'linen', 0x8a764a), hair=(.10, .062, .034), style='shag', beard=.03, boots=0x3a2c20,
   detail={'nose/nose-scale-vert-incr': .5, 'cheek/?-cheek-volume-decr': .6, 'chin/chin-prominent-incr': .4, 'neck/neck-scale-vert-incr': .6}),
 'carter': dict(tall=1.70, sex=.04, age=.58, muscle=.80, weight=.70, race=(.55, .1, .35), skin='tan_f', eye='brown', coat=('wool', 0x4c3431), sleeve=.45, hem=1.46, belt=0x2b211a, legs=0x34363a, vest=('hide', 0x54432f), scarf=('boucle', 0x4f5246), head=None, hair=(.016, .012, .010), style='plait', bracers=True, pouches=2,
   detail={'nose/nose-scale-horiz-incr': .4, 'cheek/?-cheek-bones-incr': .7, 'chin/chin-width-incr': .4, 'mouth/mouth-scale-horiz-incr': .3}),
 'crone': dict(tall=1.52, sex=.0, age=.96, muscle=.30, weight=.42, race=(.1, .2, .7), skin='old_f', eye='grey', coat=('wool', 0x33302f), sleeve=1, hem=.20, belt=0x2c251f, hood=('wool', 0x3d3638), mantle=('wool', 0x3d3638, .56), head=None, hair=(.38, .365, .33), style='bun',
   detail={'nose/nose-hump-incr': .7, 'nose/nose-point-down': .5, 'cheek/?-cheek-volume-decr': .9, 'chin/chin-prominent-incr': .6}),
 'chandler': dict(tall=1.68, sex=1.0, age=.70, muscle=.50, weight=.95, race=(.05, .15, .8), skin='old_m', eye='green', coat=('twill', 0x3e4a48), sleeve=.95, hem=.52, belt=0x4a382b, apron=('hide', 0x5c4c39, .50), head=('cap', 'fleece', 0x4a4038), hair=(.14, .12, .10), style='fringe', beard=.07, moustache=True,
   detail={'cheek/?-cheek-volume-incr': .8, 'chin/chin-width-incr': .6, 'nose/nose-scale-horiz-incr': .5}),
}

def offhead(W):  # what lies on the shoulders stays there when the head turns or nods
    h = [i for i, n in enumerate(BONES) if n in ('head', 'jaw') or n.startswith('lid') or n.startswith('eye')]; W = W.copy(); W[:, B('chest')[0]] += W[:, h].sum(1) + W[:, B('neck')[0]] * .5; W[:, B('neck')[0]] *= .5; W[:, h] = 0; return W
FAR = 'far' in sys.argv  # Smooth draws everyone with the far models and its look is settled: rewrite them only on request
def build(name, C):
    clear(); rng = np.random.default_rng(sum(map(ord, name))); b = Body(tall=C['tall'], sex=C['sex'], age=C['age'], muscle=C['muscle'], weight=C['weight'], height=.5, race=C['race'], detail={k: v for k, v in C['detail'].items() if os.path.exists(f"{MH}targets/{k.replace('?', 'l', 1)}.target")})
    miss = [k for k in C['detail'] if not os.path.exists(f"{MH}targets/{k.replace('?', 'l', 1)}.target")]
    if miss: print('  no target', miss)
    J, S = b.joint, C['tall'] / 1.72; waist = J['spine1'][1] + .035 * S; hipy, knee, ny, cz = J['thigh.L'][1], J['calf.L'][1], J['neck'][1], J['spine1'][2]; parts = []; bodycol = (b.v, b.body); hair_c = np.array(C['hair'])
    def along(v, s, a, c): p, q = J[f'{a}.{s}'], J[f'{c}.{s}']; d = q - p; return ((v - p) @ d) / (d @ d)
    side = lambda v, a, c: np.where(v[:, 0] > 0, along(v, 'L', a, c), along(v, 'R', a, c))
    fore = lambda W: W[:, B('forearm.L', 'forearm.R', 'twist.L', 'twist.R', 'hand.L', 'hand.R')].sum(1) > .5
    headw = lambda W: W[:, B('head', 'jaw', 'lidU.L', 'lidU.R', 'lidD.L', 'lidD.R', 'eye.L', 'eye.R')].sum(1)
    def torso(off, sleeve, lo, grow, layer, tint, neck=.55, it=14, armcut=None):
        def keep(v, W): return (headw(W) < .1) & (W[:, B('neck')[0]] < neck) & (v[:, 1] > lo) & ~(fore(W) & (side(v, 'forearm', 'hand') > sleeve)) & (W[:, HANDS].sum(1) < .2) & (True if armcut is None else ~((W[:, B('upperarm.L', 'upperarm.R')].sum(1) > .5) & (side(v, 'upperarm', 'forearm') > armcut)) & ~fore(W))
        v, f = shell(b, keep, off, it); v = bridge(b, v, f, waist, J['upperarm.L'][1] - .05 * S, off + .001) if C['sex'] < .5 or off > .015 else v; uv = torso_uv(b, v, f); v, f, uv = subdivide(v, f, uv); W = b.weights(v); a = W[:, ARMS].sum(1); pin = np.clip(1 - a * 1.4, 0, 1) * .5
        if armcut is None: pin = np.maximum(pin, np.clip((side(v, 'forearm', 'hand') - sleeve + .16) / .10, 0, 1) * (a > .5))
        pin = np.maximum(pin, (v[:, 1] < waist + .05) * (a < .5)); pin = np.maximum(pin, np.linalg.norm(v - J['neck'], axis=1) < .11 * S)
        if grow: v = drape(v, f, uv, pin, [bodycol], 18, grow, .4, 22, 2.5)
        m = cloth(b, v, f, uv, .012, .006); mat(m, layer, tint); return m, v, f, a
    # Work dirt: elbows, cuffs, laps and hems carry the day.
    lay, tint = C['coat']; coat, cv, cf, ca = torso(.011, C['sleeve'], hipy - .01, .06, lay, tint); parts.append(coat); tcol = (cv, [q for q in cf if ca[q].max() < .45])
    gown = C['hem'] < .6; hem = knee * C['hem'] if not C['hem'] > 1 else knee * C['hem']; legs = [q for q in b.body if b.w[q][:, ARMS].sum(1).max() < .3]; legcol = (b.v, legs); lb = BVHTree.FromPolygons([Vector(p) for p in b.v], legs); cb = BVHTree.FromPolygons([Vector(p) for p in tcol[0]], tcol[1])
    v, f = shell(b, lambda v, W: (v[:, 1] < hipy + .09) & (v[:, 1] > J['foot.L'][1] + .06) & (W[:, ARMS].sum(1) < .02), .008, 8)
    uv = [np.stack([v[q][:, 0] * np.sign(v[q][:, 2].mean() - cz), v[q][:, 1]], 1) for q in f]; tr = cloth(b, *subdivide(v, f, uv), .0); mat(tr, 'twill', C.get('legs', 0x3a332b)); tr.mat[:, 3] = .5 * np.clip((tr.p[:, 1] - max(hem, knee * .5) + .02) / .05, 0, 1); parts.append(tr); trous = (v, f)

    def skirt(top, bottom, a0, a1, off, flare, n, m, grow, base, frames, pinrows=3, bend=1.6):
        ang = np.linspace(np.radians(a0), np.radians(a1), n); ys = np.linspace(top, bottom, m); P = []; prev = 0
        for i, y in enumerate(ys):
            aa, r = outline(lb if y < waist - .1 * S else base, y, 72, (0, cz), conv=30); r = np.interp(ang % (2 * np.pi), np.r_[aa, 2 * np.pi], np.r_[r, r[0]]) + off; r = np.maximum(r, prev) if y > hipy - .02 else np.maximum(r, prev + flare * (ys[i - 1] - y)); prev = r; P.append(np.stack([np.sin(ang) * r, np.full(n, y), np.cos(ang) * r + cz], 1))
        v = np.array(P).reshape(-1, 3); f, uv = [], []
        for i in range(m - 1):
            for j in range(n - 1): f.append([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1]); uv.append(np.array([[ang[j] * .17, ys[i]], [ang[j] * .17, ys[i + 1]], [ang[j + 1] * .17, ys[i + 1]], [ang[j + 1] * .17, ys[i]]]))
        pin = np.zeros((m, n)); pin[:pinrows] = 1; v = drape(v, f, uv, pin.reshape(-1), [legcol], frames, grow, .5, 14, bend, gap=.008); v = push(v, lb, .010)
        k = np.clip((waist - v[:, 1] - .10 * S) / max(waist - max(bottom, knee * .9) - .06, .05), 0, 1) ** .8 * .82; sx = np.clip(v[:, 0] / .16 / S * .5 + .5, 0, 1); sx = sx * sx * (3 - 2 * sx); low = np.clip((knee - v[:, 1]) / (knee * .7), 0, 1) * .55; W = np.zeros((len(v), len(BONES))); W[:, B('hips')[0]] = 1 - k
        for s_, q in (('L', sx), ('R', 1 - sx)): W[:, B(f'thigh.{s_}')[0]] = k * q * (1 - low); W[:, B(f'calf.{s_}')[0]] = k * q * low
        t = np.clip((v[:, 1] - waist + .04) / .06, 0, 1)[:, None]; return v, f, uv, W * (1 - t) + b.weights(v) * t
    sv, sf, suv, sw = skirt(waist + .03, hem, -4, 364, .014, .20 if gown else .24, 100, 32 if gown else 20, .06, cb, 34 if gown else 26); m = cloth(b, sv, sf, suv, .02, .006, sw); mat(m, lay, tint); m.skirt = True; parts.append(m); top_bv, scol = tcol, (sv, sf)
    if C.get('vest'):
        near_ = (coat.p[:, 1] < J['upperarm.L'][1] - .03 * S) & (coat.w[:, ARMS].sum(1) < .2); coat.mat[near_, 3] = .16; l, t = C['vest']; m, vv, vf, va = torso(.019, 1, waist - .03, 0, l, t, .35, 12, .12); parts.append(m); tcol = (np.vstack([tcol[0], vv]), tcol[1] + [[i + len(tcol[0]) for i in q] for q in vf])
    if C.get('apron'):
        l, t, h, *bib = C['apron']; both = BVHTree.FromPolygons([Vector(p) for p in np.vstack([tcol[0], sv])], tcol[1] + [[i + len(tcol[0]) for i in q] for q in sf]); top = J['chest'][1] + .10 * S if bib else waist + .02; n, mm = 34, 40 if bib else 26; ys = np.linspace(top, knee * h if h < .6 else knee * h + .1, mm); P = []; prev = None
        for y in ys:
            wd = np.radians(np.interp(y, [waist - .3, waist, top] if bib else [waist - .3, waist], [52, 56, 34] if bib else [50, 48])); a = np.linspace(-wd, wd, n); aa, r = outline(both, y, 72, (0, cz), conv=40); r = np.interp(a % (2 * np.pi), np.r_[aa, 2 * np.pi], np.r_[r, r[0]]) + .010
            if prev is not None and y < waist: r = np.maximum(r, prev)
            prev = r; P.append(np.stack([np.sin(a) * r, np.full(n, y), np.cos(a) * r + cz], 1))
        v = np.array(P).reshape(-1, 3); f = [[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(mm - 1) for j in range(n - 1)]; uv = [np.stack([v[q][:, 0], v[q][:, 1]], 1) for q in f]; e = edges_of(f); v = smooth(v, e, 3); W = b.weights(v); kd = KDTree(len(sv)); [kd.insert(Vector(p), i) for i, p in enumerate(sv)]; kd.balance(); low = v[:, 1] < waist
        W[low] = np.array([sw[kd.find(Vector(p))[1]] for p in v[low]]); m = cloth(b, v, f, uv, .012, .005, W); m.apron = True; parts.append(mat(m, l, t, .5))
        if bib:
            for s_ in (1, -1):
                o = v[0 if s_ < 0 else n - 1]; q = spline([o + [0, -.01, .002], [s_ * .10 * S, J['upperarm.L'][1] + .02, J['chest'][2] + .11 * S], [s_ * .085 * S, ny + .005, J['neck'][2] + .0], [s_ * .07 * S, J['upperarm.L'][1] - .02, J['chest'][2] - .13 * S], [s_ * .02, waist + .1, cz - .13 * S]], 30); nn = []
                for i, p in enumerate(q):
                    x = both.find_nearest(Vector(p)); q[i] = np.array(x[0] + x[1] * .006); nn.append(np.array(x[1]))
                q = smooth(q, np.array([[i, i + 1] for i in range(29)]), 4); st = strap(q, np.array(nn), .026, .004); st.w = b.weights(st.p); parts.append(mat(st, l, t, .3))
    wb = BVHTree.FromPolygons([Vector(p) for p in np.vstack([tcol[0], sv])], tcol[1] + [[i + len(tcol[0]) for i in q] for q in sf]); bl, at = belt(b, wb, waist, .036 * S, .005, .010 if C.get('apron') else .004); parts.append(mat(bl, 'hide' if name != 'luth' else 'linen', C['belt'], .3)); hipw = lambda m: (setattr(m, 'w', np.eye(len(BONES))[np.zeros(len(m.p), int)]), m)[1]
    p, o = at(0.); parts.append(hipw(mat(place(buckle(.040, .045, .0028), p + o * .009, o), 'iron', 0x8c8a84)))
    for i in range(C.get('pouches', 0)):
        p, o = at((1.15, 4.6, 5.3)[i]); bd, fl, st = pouch(.075, .09, .04)
        for q, l, c in ((bd, 'leather', 0x54361f), (fl, 'leather', 0x452b19), (st, 'brass', 0xb98a45)): parts.append(hipw(mat(place(q, p + o * .032 + [0, -.05, 0], o), l, c, .3)))
    if C.get('keys') or C.get('bells'):
        for k in range(3):
            p, o = at(5.2 + k * .16); q = lathe([(0, -.0), (.004, -.002), (.010, -.012), (.013, -.032), (.017, -.040), (.0, -.036)], 12) if C.get('bells') else join([lathe([(.0055, 0), (.0085, .0025), (.0085, -.0025), (.0055, 0)], 10), lathe([(.0022, -.008), (.0022, -.055), (0, -.056)], 6)]); q = join([q, lathe([(.0015, .05), (.0015, 0)], 5)]); q.p += p + o * .02 + [0, -.075 - k * .012, 0]; parts.append(hipw(mat(q, 'brass' if C.get('bells') else 'iron', 0xb98a45 if C.get('bells') else 0x8a8884)))
    # boots
    parts.append(boots(b, C.get('boots', 0x3f2b1c), 3000, .60 if C.get('boots') is None else .70, .045, straps=not C.get('skirt'), seed=len(name)))
    if C.get('bracers'):
        v, f = shell(b, lambda v, W: fore(W) & (W[:, HANDS].sum(1) < .3) & (side(v, 'forearm', 'hand') > .45) & (side(v, 'forearm', 'hand') < .95), .014, 8); uv = torso_uv(b, v, f); m = cloth(b, *subdivide(v, f, uv), .01, .005); parts.append(mat(m, 'leather', 0x4a3020, .4))
    sc = Scalp(b); allbv = lambda: tree(parts)
    # draped ring: shawl, mantle or scarf
    def neckout(y, n, pad):  # how far the neck reaches at each angle, so collars lie round it and not in it
        hb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, B('neck', 'chest')].sum(1).min() > .7]); r = outline(hb, np.broadcast_to(y, n).astype(float), n, (0, J['neck'][2]), .16 * S, 6)[1]; return np.clip(r + pad, 0, .135 * S)
    def ring(depth, layer, tint, r0=.082, thick=.006, n=112, rows=30, lift=.02, back=0., frames=40, point=0.):
        a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; P = []; L_ = depth * S; ro = neckout(ny + lift * S - .015, n, .022)
        for q in np.linspace(0, 1, rows):
            d = q * L_ * (1 + point * (np.maximum(0, -np.cos(a)) ** 6 + .35 * np.maximum(0, np.cos(a)) ** 6)); r = np.maximum(r0 * S, ro) + d * .80; y = ny + lift * S - d * .50 - back * (1 + np.cos(a)) * .5 * .03; P.append(np.stack([np.sin(a) * r * 1.12, y, np.cos(a) * r * .92 + J['neck'][2]], 1))
        v = np.array(P).reshape(-1, 3); f, uv = [], []; tb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if headw(b.w[q]).max() < .05])
        for k in range(len(v)):  # start above the shoulders, never inside them
            h = tb.ray_cast(Vector((v[k, 0], ny + .12 * S, v[k, 2])), Vector((0, -1, 0)), .6)
            if h[0] is not None: v[k, 1] = max(v[k, 1], h[0][1] + .016)
        for i in range(rows - 1):
            for j in range(n): k = (j + 1) % n; f.append([i * n + j, (i + 1) * n + j, (i + 1) * n + k, i * n + k]); uv.append(np.array([[j / n * 1.3, -i / rows * L_], [j / n * 1.3, -(i + 1) / rows * L_], [(j + 1) / n * 1.3, -(i + 1) / rows * L_], [(j + 1) / n * 1.3, -i / rows * L_]]))
        pin = np.zeros((rows, n)); pin[:2] = 1; x = join([z for z in parts]); y0 = v[:, 1].copy(); v = drape(v, f, uv, pin.reshape(-1), [bodycol, (cv, cf)] + ([(vv, vf)] if C.get('vest') else []), frames, .03, .4, 12, .9, gap=.012); v[:, 1] = np.minimum(v[:, 1], y0 + .004); W = offhead(b.weights(v)); W = smooth(W, edges_of(f), 14, .5); m = cloth(b, v, f, uv, .014, thick, W); parts.append(mat(m, layer, tint)); return v, f
    if C.get('shawl'): l, t, d = C['shawl']; ring(d, l, t, point=.45)
    if C.get('mantle'): l, t, d = C['mantle']; ring(d, l, t)
    def rolls(layer, tint, k=2, r=.026):
        for i in range(k):
            a = np.linspace(0, 2 * np.pi, 49); hb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, B('neck', 'head', 'chest')].sum(1).min() > .8]); y = ny + (.052 - i * .034) * S + np.cos(a) * -.012; _, rr = outline(hb, y[:-1], 48, (0, J['neck'][2] + .008), .3, 8); rr = np.minimum(np.r_[rr, rr[0]], .10 * S); P = np.stack([np.sin(a) * (rr + r * .8 + i * .012), y + .006 * np.sin(a * 2 + i * 2), np.cos(a) * (rr + r * .8 + i * .012) + J['neck'][2] + .008], 1)
            m = tube(P, r * S * (1 + .13 * np.sin(a * 5 + i)), 14, cap=False); g = m.p - np.array([0, 0, J['neck'][2]]); m.p += m.n * (.004 * np.sin(np.arctan2(g[:, 0], g[:, 2]) * 3 + g[:, 1] * 240))[:, None]; m.w = b.weights(m.p) * .4; m.w[:, B('neck')[0]] += .3; m.w[:, B('chest')[0]] += .3; parts.append(mat(m, layer, tint))
    if C.get('scarf'):
        l, t = C['scarf']; rolls(l, t); tb = tree(parts); q = []; nn = []
        for k in np.linspace(0, 1, 12):
            h = tb.ray_cast(Vector([.045 * S + .02 * k, ny + (.03 - .30 * k) * S, .6]), Vector([0, 0, -1])); q.append(np.array(h[0]) + [0, 0, .006]); nn.append([0, 0, 1.])
        st = strap(smooth(np.array(q), np.array([[i, i + 1] for i in range(11)]), 5), np.array(nn), .085 * S, .008); st.w = b.weights(st.p); parts.append(mat(st, l, t))
    if C.get('hood'):  # worn down: a deep roll that opens into a soft bag behind
        l, t = C['hood']; nphi, ns = 72, 22; ph = np.linspace(0, 2 * np.pi, nphi + 1)[:-1]; H = []; ro = np.maximum(.082 * S, neckout(ny - .01, nphi, .012)) / S; bag = np.exp(-((ph - np.pi) / .62) ** 2); wide = np.exp(-((ph - np.pi) / 1.25) ** 2); kp = [0, .16, .32, .46, .62, .80, 1]
        for q in np.linspace(0, 1, ns):
            ou = np.interp(q, kp, [.004, .010, .032, .046, .044, .036, .022]) + wide * np.interp(q, kp, [.020, .045, .085, .110, .105, .078, .030]); up = np.interp(q, kp, [-.012, .026, .040, .024, -.010, -.034, -.046]) + wide * np.interp(q, kp, [0, .012, .020, -.010, -.060, -.105, -.110]) + bag * np.interp(q, kp, [0, 0, .004, -.012, -.055, -.115, -.150]); r = (ro + ou + .004 * np.sin(ph * 9 + 4 * np.sin(q * 5)) * np.sin(q * np.pi)) * S; H.append(np.stack([np.sin(ph) * r * (1.1 + .1 * wide), ny + .014 * S + up * S - .015 * (1 + np.cos(ph)) - .030 * S * np.maximum(0, np.cos(ph)) ** .7, np.cos(ph) * r + J['neck'][2] + .01], 1))
        v = np.array(H).reshape(-1, 3); f = [[i * nphi + (j + 1) % nphi, i * nphi + j, (i + 1) * nphi + j, (i + 1) * nphi + (j + 1) % nphi] for i in range(ns - 1) for j in range(nphi)][::1]; f = [q[::-1] for q in f]; uv = [np.array([[(q[0] % nphi) + 0, i], [(q[0] % nphi) + 1, i], [(q[0] % nphi) + 1, i + 1], [(q[0] % nphi), i + 1]]) * .011 for q in f for i in [q[0] // nphi]]; hb = tree(parts); hold = np.repeat(np.interp(np.arange(ns), [0, 5, 6, ns], [1, 1, .5, .1]), nphi); e = edges_of(f)
        g = v.reshape(ns, nphi, 3); rise = np.zeros((ns, nphi))  # laid on whatever is under it, and never pushed sideways into itself
        for a_ in range(ns):
            for b_ in range(nphi):
                x_, y_, z_ = g[a_, b_]; h_ = hb.ray_cast(Vector((x_, ny + .10 * S, z_)), Vector((0, -1, 0)), .5)
                if h_[0] is not None: rise[a_, b_] = max(0, h_[0][1] + .013 - y_)
        for _ in range(6): m4 = (np.roll(rise, 1, 1) + np.roll(rise, -1, 1) + rise[np.r_[0, 0:ns - 1]] + rise[np.r_[1:ns, ns - 1]]) / 4; rise = np.maximum(rise, m4 * .97)
        print('   hood front', [round(float(t), 3) for t in g[:, 0, 1] - ny], 'rise', [round(float(t), 3) for t in rise[:, 0]], 'r', [round(float(t), 3) for t in g[:, 0, 2] - J['neck'][2]], 'chin', J['jaw'], ny, 'parts', [round(float(max([-9, *x.p[(abs(x.p[:, 0]) < .03) & (x.p[:, 2] > J['neck'][2])][:, 1]])) - ny, 3) for x in parts])
        g[:, :, 1] += rise; v = smooth(g.reshape(-1, 3), e, 2, .4)
        ob = obj_from(v, f); no = np.empty(len(v) * 3); ob.data.vertices.foreach_get('normal', no); bpy.data.objects.remove(ob); no = no.reshape(-1, 3)
        mid = v.reshape(ns, nphi, 3).mean(0); mid[:, 1] -= .02
        if ((v - np.tile(mid, (ns, 1))) * no).sum() < 0: f = [q[::-1] for q in f]; uv = [q[::-1] for q in uv]
        W = offhead(b.weights(v)) * .25; W[:, B('chest')[0]] += .6; W[:, B('neck')[0]] += .15; parts.append(mat(cloth(b, v, f, uv, .012, .006, W), l, t))
    # ---------- head: hair, beard, headwear ----------
    hp = []; HL = lambda y: np.interp(abs(y), [0, 18, 36, 48, 58, 70, 84, 104, 125, 150, 180], [47, 48, 43, 27, 9, -3, 4, -10, -24, -33, -36]) + (10 if C['sex'] > .5 and C['age'] > .7 else 0) * np.exp(-(y / 40) ** 2); hat = C.get('head'); style = C['style']; hidden = hat and hat[0] in ('wimple', 'kerchief')
    def add(c, N, w0, w1, col, v0=0., v1=.97, bone='head', shade=1.): m = card(c, N, w0, w1, col, v0, v1); m.tint[:] = np.clip(hair_c * rng.uniform(.65, 1.4) * shade, 0, 1); m.rigid(bone, BONES); hp.append(m)
    headtree = b.bvh
    def scalp_cards(count, off, length, grav, w, el0=0, rows=5, bald=None, curl=0., seg=8):
        """Locks rooted over the scalp, falling away from the crown and hanging under gravity."""
        for r in range(rows):
            for k in range(count):
                y = (k + rng.uniform(.2, .8)) / count * 360 - 180; e = HL(y) + (88 - HL(y)) * ((r + rng.uniform(0, .8)) / rows) ** 1.1 + el0
                if bald and bald(y, e): continue
                d = sc.dir(y, min(e, 87)); p = sc.hit(d, .002); N0 = (p - sc.c) / np.linalg.norm(p - sc.c); out = sc.dir(y, 0) * (1 if seg > 5 else .25); front = abs(y) < 60; g = np.array([0, -1., 0]) * grav + out * (.55 if not front else .75) * (1 if e > 40 else .35) + (np.array([math.copysign(.9, y), 0, -.2]) if front else 0); P = [p]; L_ = length * rng.uniform(.7, 1.15) * (.62 if front else 1); st_ = L_ / 7; dr = out * .6 + N0 * (.5 if seg > 5 else .2)
                for i in range(7):
                    dr = dr * .55 + g * .45; dr /= np.linalg.norm(dr); q = P[-1] + dr * st_ + rng.normal(0, curl, 3); h = headtree.find_nearest(Vector(q)); s = (Vector(q) - h[0]).dot(h[1]); m_ = off + .002 * r * min(1, 5 / rows)
                    if s < m_: q = np.array(h[0] + h[1] * m_)
                    P.append(q)
                P = np.array(P); add(spline(P, seg), spline(P, seg) - sc.c, w * rng.uniform(.8, 1.2), w * .45, rng.integers(0, 3), 0 if off < .01 else .05)
    if style in ('bun', 'plait'):
        gd = sc.dir(178, 8 if style == 'bun' else -26)
        for lay_, (cnt, lift, dy) in enumerate(((44, .0035, 0), (36, .0075, 12), (26, .0105, 30))):
            for k in range(cnt):
                y = (k + .5) / cnt * 340 - 170 + rng.normal(0, 2); el = HL(y) + rng.normal(0, 1.5) + dy * (1 if abs(y) < 95 else .4); a = sc.dir(y, min(el, 87)); via = None
                if abs(y) < 60: via = sc.dir(math.copysign(max(abs(y), 6) * .9 + 62 + abs(y) * .5, y), 62 - abs(y) * .3) if abs(y) > 20 else sc.dir(y * 2, 88)
                c, N = sc.arc(a, gd, 10, .001 + lift * .2, lift + .005, via); add(c, N, .034, .014, rng.integers(0, 2))
        o = sc.hit(gd, .022)
        if style == 'bun':
            for k in range(26): t = rng.uniform(0, 6.28); ax = np.array([rng.normal(), rng.normal(), rng.normal() * .3]); ax /= np.linalg.norm(ax); x = np.cross(ax, [0, 0, 1.]); x /= np.linalg.norm(x); y_ = np.cross(ax, x); q = np.linspace(t, t + 3.6, 9); c = o + (x * np.cos(q)[:, None] + y_ * np.sin(q)[:, None]) * [.036, .036, .026]; add(c, c - o, .020, .012, rng.integers(0, 2))
        else:
            br = spline([sc.hit(gd, .012), sc.hit(gd, .018) + [0, -.07, -.03], [.02, ny - .10, J['chest'][2] - .165 * S], [.03, ny - .24, J['chest'][2] - .175 * S], [.03, ny - .36, J['chest'][2] - .165 * S]], 60); tb = tree(parts)
            for i in range(8, 60):
                h = tb.ray_cast(Vector([br[i][0], br[i][1], -.6]), Vector([0, 0, 1]), .8)
                if h[0] is not None: br[i, 2] = min(br[i, 2], h[0][2] - .018)
            br = smooth(br, np.array([[i, i + 1] for i in range(59)]), 8, .5); en = np.interp(np.arange(60), [0, 10, 45, 59], [.8, 1, .8, .5])
            for k in range(3):
                th = np.linspace(0, 26, 60) + k * 2.094; c = br + np.stack([np.sin(th) * .012 * en, th * 0, np.sin(2 * th) * .006 * en], 1); m = tube(c, .011 * en, 8, squash=.85); g = m.uv.copy(); m.uv = np.stack([.01 + g[:, 0] / max(g[:, 0].max(), 1e-6) * .23, .08 + np.abs((g[:, 1] / .16) % 2 - 1) * .5], 1); m.tint[:] = np.clip(hair_c * (.8 + .2 * k), 0, 1); m.mat[:, 3] = 1; k_ = np.clip((ny + .02 - m.p[:, 1]) / .12, 0, 1); m.w = np.zeros((len(m.p), len(BONES))); m.w[:, B('head')[0]] = 1 - k_; m.w[:, B('chest')[0]] = k_; hp.append(m)
    elif style == 'crop': scalp_cards(38, .0015, .026, .8, .015, rows=15, curl=.0012, seg=5)
    elif style == 'shag': scalp_cards(26, .006, .105 * S, .75, .024, rows=6, curl=.003, bald=(lambda y, e: e > HL(y) + 16) if hat else None)
    elif style == 'fringe': scalp_cards(30, .005, .07, .8, .022, rows=5, bald=lambda y, e: e > 38 - 30 * (abs(y) < 62), curl=.002)
    elif style == 'tonsure': scalp_cards(34, .005, .045, .7, .020, rows=5, bald=lambda y, e: e > 44 - 60 * (abs(y) < 50), curl=.002)
    if C.get('beard'):
        n = 0; L_ = C['beard'] * S; mouth = sc.c * 0 + b.v[[i for q in b.body for i in q if b.w[q[0], B('jaw')[0]] > .5]].mean(0); chin = J['jaw']; fz = b.v[b.used][(b.v[b.used][:, 1] > ny + .03)][:, 2].max()
        for q in [q for q in b.body if b.w[q][:, B('head', 'jaw', 'neck')].sum(1).min() > .85]:
            c = b.v[q].mean(0); nrm = np.cross(b.v[q[1]] - b.v[q[0]], b.v[q[2]] - b.v[q[0]]); ar = np.linalg.norm(nrm); nrm /= ar + 1e-12; eye = J['eye.L'][1]; dy = (eye - c[1]) / S; ang = abs(math.degrees(math.atan2(c[0], c[2] - J['head'][2])))
            lips = abs(c[0]) < .030 * S and .062 < dy < .088 and nrm[2] > .3; lo_ = np.interp(ang, [0, 25, 45, 75, 88], [.088, .080, .066, .012, .0]); hi_ = np.interp(ang, [0, 60, 90], [.128, .122, .085]); must = C.get('moustache') or L_ > .1
            ok = (lo_ < dy < hi_ and ang < 88 or (must and .050 < dy < .063 and abs(c[0]) < .034 * S)) and not lips and nrm[2] > -.55 and nrm[1] > -.92
            if not ok or ar < 1e-9: continue
            for _ in range(2 if ar > 2.5e-5 else 1):
                if rng.random() > (.9 if L_ < .06 else .8): continue
                a_ = rng.dirichlet(np.ones(len(q))); p = (b.v[q] * a_[:, None]).sum(0); l_ = L_ * rng.uniform(.6, 1.1) * np.interp(ang, [0, 40, 85], [1, .7, .22]) if dy > .063 else .030 * S; d = nrm * .55 + np.array([math.copysign(.8, c[0]) if dy < .063 else -c[0] * 2, -1.1, .25]); d /= np.linalg.norm(d); g = np.array([-c[0] * 1.5, -1., .05]); pts = [p - nrm * .002, p + d * l_ * .35, p + d * l_ * .55 + g * l_ * .45]; cc = spline(pts, 5); add(cc, np.tile(nrm + [0, .1, .4], (5, 1)), .014 * S + l_ * .08, .006 * S, rng.integers(1, 4), .1, 1., 'jaw', .8); n += 1
        print('   beard cards', n)
    if hat:
        kind, l, t = hat; m = None
        if kind in ('wimple', 'kerchief', 'cap'):
            lim = lambda y: HL(y) + dict(wimple=5, kerchief=9, cap=2 if abs(y) > 60 else -6)[kind]; nA, nR = 72, 20; P = []; bump = .012 if hidden else .016
            for i in range(nR):
                q = i / (nR - 1); row = []
                for j in range(nA):
                    y = j / nA * 360 - 180; e0 = lim(y); e = 90 - (90 - e0) * q; d = sc.dir(y, e); o_ = bump + .006 * math.sin(q * 3.1) + (.030 * math.exp(-((abs(y) - 180) / 40) ** 2) * math.exp(-((e - 12) / 26) ** 2) if style == 'bun' else 0) + (.003 * math.sin(y * .16 + 5 * q) * q if hidden else 0) + (.022 * math.exp(-((q - .25) / .3) ** 2) if kind == 'cap' else 0); row.append(sc.hit(d, 0) + d * o_ * S)
                P.append(row)
            v = np.array(P).reshape(-1, 3); f = [[i * nA + j, (i + 1) * nA + j, (i + 1) * nA + (j + 1) % nA, i * nA + (j + 1) % nA] for i in range(nR - 1) for j in range(nA)]; uv = [np.array([[(q[0] % nA) * .0085, i * .012], [(q[0] % nA) * .0085, (i + 1) * .012], [(q[0] % nA + 1) * .0085, (i + 1) * .012], [(q[0] % nA + 1) * .0085, i * .012]]) for q in f for i in [q[0] // nA]]; v = smooth(v, edges_of(f), 5, .5, np.repeat((np.arange(nR) == nR - 1) * .8, nA)); v[:nA] = v[:nA].mean(0)
            m = cloth(b, v, f, uv, .010, .005, np.eye(len(BONES))[np.full(len(v), B('head')[0])]); parts.append(mat(m, l, t))
            edge = v[-nA:]; ed = np.vstack([edge, edge[:1]]); eN = ed - sc.c
            if kind == 'cap': r = tube(ed + eN / np.linalg.norm(eN, axis=1, keepdims=True) * .004, .014 * S, 10, cap=False); r.p += r.n * (.003 * np.sin(np.arange(len(r.p)) * 1.7))[:, None]; parts.append(mat(r.rigid('head', BONES), 'fleece' if l == 'fleece' else l, 0x8a7a60 if l == 'fleece' else t))
            if kind == 'kerchief': # the knot and two tails at the nape
                k0 = sc.hit(sc.dir(180, -30), .02)
                for s_ in (-1, 1): q = spline([k0, k0 + [s_ * .025, -.02, -.012], k0 + [s_ * .035, -.075, -.006], k0 + [s_ * .03, -.13, .004]], 10); st = strap(q, np.tile([0, .2, -1.], (10, 1)), .036, .004); parts.append(mat(st.rigid('head', BONES), l, t))
                kn = lathe([(0, .012), (.012, .008), (.015, 0), (.012, -.008), (0, -.012)], 10); kn.p += k0; parts.append(mat(kn.rigid('head', BONES), l, t))
            if kind == 'wimple': # cloth wraps the throat and falls to the collar
                rows = []; nn = 60; a = np.linspace(-np.pi, np.pi, nn + 1)[:-1]; hb = BVHTree.FromPolygons([Vector(p) for p in b.v], [q for q in b.body if b.w[q][:, B('neck', 'head', 'chest', 'jaw')].sum(1).min() > .8]); ey = J['eye.L'][1]
                top_ = np.interp(np.abs(np.degrees(a)), [0, 25, 50, 72, 90, 180], [ey - .118 * S, ey - .112 * S, ey - .085 * S, ey - .02 * S, ey + .02 * S, ey + .0]); bot = ny - .02 * S
                for q in np.linspace(0, 1, 16):
                    y = top_ * (1 - q) + bot * q; ro = outline(hb, y[np.r_[nn // 2:nn, 0:nn // 2]], nn, (0, J['neck'][2] + .008), .3, 3)[1]; ro = ro[np.r_[nn // 2:nn, 0:nn // 2]]; ro = np.minimum(ro, .125 * S) + (.008 + .012 * q + .004 * np.sin(a * 7 + q * 6) * q) * S; rows.append(np.stack([np.sin(a) * ro, y, np.cos(a) * ro + J['neck'][2] + .008], 1))
                v = np.array(rows).reshape(-1, 3); f = [[i * nn + j, (i + 1) * nn + j, (i + 1) * nn + (j + 1) % nn, i * nn + (j + 1) % nn] for i in range(15) for j in range(nn)]; uv = [np.array([[(q[0] % nn), i], [(q[0] % nn), i + 1], [(q[0] % nn) + 1, i + 1], [(q[0] % nn) + 1, i]]) * .011 for q in f for i in [q[0] // nn]]; v = smooth(v, edges_of(f), 4, .5); W = b.weights(v); W[:, B('jaw')[0]] *= .5; parts.append(mat(cloth(b, v, f, uv, .01, .005, W / W.sum(1, keepdims=True)), l, t))
        else: # broad felt brim against the rain
            c = sc.hit(sc.dir(0, 90)); a = np.linspace(0, 2 * np.pi, 61)[:-1]; P = []; R = .098 * S; base_y = J['eye.L'][1] + .052 * S
            for r, y in ((.02, .112), (.055, .108), (.078, .090), (.090, .050), (.094, .012), (.098, .0), (.118, -.004), (.150, -.012), (.185, -.028)): P.append(np.stack([np.sin(a) * r * S * .92, base_y + y * S - .022 * np.abs(np.sin(a)) ** 2 * (r > .1) + .010 * np.cos(a * 2 + .6) * (r > .12) - .012 * np.cos(a) * (r > .1) * -1, np.cos(a) * r * S * 1.13 + sc.c[2] - .012], 1))
            v = np.array(P).reshape(-1, 3); n = 60; f = [[i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n] for i in range(len(P) - 1) for j in range(n)] + [list(range(n))]; uv = [np.stack([v[q][:, 0], v[q][:, 2] + v[q][:, 1]], 1) for q in f]; v, f, uv = subdivide(v, f, uv); parts.append(mat(cloth(b, v, f, uv, .008, .005, np.eye(len(BONES))[np.full(len(v), B('head')[0])]), l, t)); q = P[4] + (P[4] - P[4].mean(0)) * .03; st = strap(np.vstack([q, q[:1]]), np.vstack([q, q[:1]]) - q.mean(0), .022, .003); parts.append(mat(st.rigid('head', BONES), 'hide', 0x5a3a22))
    # ---------- join, light, write ----------
    covered = hidden or style in ('bun', 'plait', 'crop', 'shag')
    def hl(p):
        out = []
        for q in p:
            d = q - sc.c; d /= np.linalg.norm(d); y, e = math.degrees(math.atan2(d[0], d[2])), math.degrees(math.asin(np.clip(d[1], -1, 1))); g = np.clip((e - HL(y) + 3) / 9, 0, 1) ** 1.5 if q[1] > ny + .05 else 0
            if style in ('fringe', 'tonsure') and e > (44 if style == 'tonsure' else 38) - (55 if abs(y) < 55 else 0): g *= .12
            out.append(g)
        return np.array(out)
    lowneck = ny - .10 * S; keepskin = (lambda v, W: (headw(W) + W[:, B('neck')[0]] > .3) & (v[:, 1] > ny - .06) | (W[:, HANDS].sum(1) > .02) | (fore(W) & (side(v, 'forearm', 'hand') > C['sleeve'] - .3)) | (v[:, 1] > lowneck) & (np.abs(v[:, 0]) < .09 * S) & (W[:, ARMS].sum(1) < .1)); sk = skin(b, keepskin, True, hl, hair_c * .55, True); skf = skin(b, keepskin, False, hl, hair_c * .55)
    if C.get('tone'): sk.tint *= 1
    ey = eyes(b); ft = features(b, {'joss': 7, 'luth': 9, 'hob': 9, 'fisher': 6, 'wick': 2}.get(name, 3), 2 if C['sex'] > .5 else 1); brow = ft.uv[:, 0] < .7; ft.tint[:] = np.where(brow[:, None], np.clip(hair_c * .5, .006, 1), .012); hair = join([ft] + hp); outfit = join(parts); d_ = outfit.p; sm_ = np.sin(d_[:, 0] * 23 + 4 * np.sin(d_[:, 1] * 11)) * np.sin(d_[:, 1] * 17 + 3 * np.sin(d_[:, 2] * 19)); dirt = np.clip(.30 + .35 * sm_ + .8 * np.clip((knee * 1.3 - d_[:, 1]) / knee, 0, 1) + .35 * np.clip(1 - np.abs(d_[:, 1] - waist) / .22, 0, 1) * (d_[:, 2] > cz), 0, 1); outfit.mat[:, 2] = np.maximum(outfit.mat[:, 2], dirt); outfit.tint = outfit.tint * (1 - .42 * dirt[:, None]) + np.array([.040, .031, .022]) * .42 * dirt[:, None]
    T_ = tree([sk, outfit, hair]); [ao(x, T_, r_, .15 * S) for x, r_ in ((sk, 32), (skf, 16), (outfit, 20), (hair, 12))]; oe = edges_of(outfit.tri.tolist()); outfit.mat[:, 1] = .38 + .62 * smooth(outfit.mat[:, 1], oe, 3, .5); hair.mat[:, 1] = .4 + .6 * hair.mat[:, 1]; meta = dict(height=C['tall'], kind='person', skin=C['skin'], eye=C['eye'])
    def thin(m, n): # each garment by itself, or a point of the skirt takes its cloth and weights from the trousers under it
        from mathutils.kdtree import KDTree
        ends = np.cumsum([0] + [len(q.p) for q in parts]); e = decimate(m, n / len(m.tri), True); kd = KDTree(len(m.p)); [kd.insert(Vector(p), i) for i, p in enumerate(m.p)]; kd.balance()
        took = np.bincount([np.searchsorted(ends, kd.find(Vector(p))[1], 'right') - 1 for p in e.p[e.tri].mean(1)], minlength=len(parts)); out = [] # as many triangles as it would get in the whole
        for g_, a_, z_, k_ in zip(parts, ends[:-1], ends[1:], took):
            t = m.tri[(m.tri[:, 0] >= a_) & (m.tri[:, 0] < z_)] - a_; q = Mesh(m.p[a_:z_].copy(), m.n[a_:z_], m.uv[a_:z_].copy(), t, m.w[a_:z_], m.tint[a_:z_].copy(), m.mat[a_:z_].copy()); ap = hasattr(g_, 'apron'); q = decimate(q, min(1, max(k_ * (2.2 if ap else 1), 12) / len(t)), True); out.append(q)
            if ap: q.p = q.p + q.n * .02 # clear of the skirt's larger facets
        if any(hasattr(g_, 'apron') for g_ in parts): # and the skirt a little in where the apron lies on it
            ap = np.vstack([g_.p for g_ in parts if hasattr(g_, 'apron')]); kd = KDTree(len(ap)); [kd.insert(Vector(p), i) for i, p in enumerate(ap)]; kd.balance()
            for g_, q in zip(parts, out):
                if hasattr(g_, 'skirt'):
                    r_ = (q.p - [0, 0, cz]) * [1, 0, 1]; r_ /= np.linalg.norm(r_, axis=1, keepdims=True); d = np.array([np.array(kd.find(Vector(p))[0]) for p in q.p]) - q.p; side = np.linalg.norm(d - (d * r_).sum(1, keepdims=True) * r_, axis=1)
                    q.p = q.p - r_ * .04 * ((side < .025) & (np.linalg.norm(d, axis=1) < .12))[:, None] # only what it covers
        return join(out)
    near = dict(skin=decimate(sk, min(1, 21000 / len(sk.tri)), True), eyes=decimate(ey, .4), hair=hair, outfit=decimate(outfit, min(1, 18000 / len(outfit.tri)), True)); fs = decimate(skf, min(1, 2300 / len(skf.tri)), True); far = dict(skin=fs, outfit=thin(outfit, 2500), hair=decimate(hair, min(1, 900 / len(hair.tri))))
    JT = {k: J[k] for k in BONES}; print(' ', name, 'near', {k: len(m.tri) for k, m in near.items()}, 'far', {k: len(m.tri) for k, m in far.items()}); write_glb(OUT + f'folk_{name}.glb', JT, PARENT, near, BONES, meta); FAR and write_glb(OUT + f'folk_{name}_far.glb', JT, PARENT, far, BONES, meta)
if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if a in FOLK] or FOLK: print(n, flush=True); build(n, FOLK[n])
