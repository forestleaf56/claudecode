"""Small lives about the village: goat, dog, crow, heron. Usage: actor-wild.py [names]. Sculpted here, no outside models."""
import sys, os, importlib.util; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
_s = importlib.util.spec_from_file_location('beasts', H + '/actor-beasts.py'); K = importlib.util.module_from_spec(_s); _s.loader.exec_module(K)
from actor_dress import *
from importlib import import_module
V, cone, ell, smin, nets, noise, skinned, mirror, body_mesh, fur, eyeballs = (getattr(K, n) for n in ('V', 'cone', 'ell', 'smin', 'nets', 'noise', 'skinned', 'mirror', 'body_mesh', 'fur', 'eyeballs'))
def save(name, J, PAR, meshes, far, meta): K.finish(name, J, PAR, meshes, far, meta)
def four(name):
    clear(); rng = np.random.default_rng(len(name) * 7); G = name == 'goat'
    if G: top, hb, hf, ls, nk, hd = .70, -.36, .22, .085, (0, .84, .42), (0, .93, .52)
    else: top, hb, hf, ls, nk, hd = .54, -.32, .20, .080, (0, .62, .36), (0, .68, .45)
    k = top / .70; J = {'hips': (0, top * .97, hb), 'spine1': (0, top, hb * .5), 'spine2': (0, top, 0), 'chest': (0, top * .96, hf * .8), 'neck1': (0, top * 1.02, hf + .10), 'neck2': nk, 'head': hd, 'jaw': (0, hd[1] - .03, hd[2] + .03), 'tail0': (0, top * .98, hb - .12), 'tail1': (0, top * (1.04 if G else .94), hb - .18), 'tail2': (0, top * (1.08 if G else .84), hb - .23), 'tail3': (0, top * (1.1 if G else .74), hb - .29)}
    PAR = {'hips': None, 'spine1': 'hips', 'spine2': 'spine1', 'chest': 'spine2', 'neck1': 'chest', 'neck2': 'neck1', 'head': 'neck2', 'jaw': 'head', 'tail0': 'hips', 'tail1': 'tail0', 'tail2': 'tail1', 'tail3': 'tail2'}
    for s, q in (('L', 1), ('R', -1)):
        J |= {f'scap.{s}': (.07 * q, top * .98, hf), f'arm.{s}': (ls * q, top * .74, hf + .07), f'fore.{s}': (ls * q, top * .56, hf - .02), f'paw.{s}': (ls * q, .09 * k, hf + .01), f'thigh.{s}': (.07 * q, top * .93, hb), f'shin.{s}': (ls * 1.05 * q, top * .60, hb + .10), f'hock.{s}': (ls * q, top * .35, hb - .11), f'pad.{s}': (ls * q, .06 * k, hb - .07)}
        PAR |= {f'scap.{s}': 'chest', f'arm.{s}': f'scap.{s}', f'fore.{s}': f'arm.{s}', f'paw.{s}': f'fore.{s}', f'thigh.{s}': 'hips', f'shin.{s}': f'thigh.{s}', f'hock.{s}': f'shin.{s}', f'pad.{s}': f'hock.{s}'}
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq); E = lambda c, r, t=0: ell(q, c, r, t); j = {n[:-2] if n.endswith('.L') else n: J[n] for n in J if not n.endswith('.R')}
        d = E((0, top * .80, .10), (.125, .17, .23)) if G else E((0, top * .80, .12), (.095, .135, .20)); d = smin(d, E((0, top * .78, -.12), (.142, .155, .24)) if G else C((0, top * .82, 0), (0, top * .86, hb), .088, .070), .07); d = smin(d, E((0, top * .86, hb), (.105, .115, .13) if G else (.085, .095, .11)), .05)
        d = smin(d, C((0, top * .92, hf + .04), nk, .085 * k, .058 * k, .85), .05); d = smin(d, C((0, top * .78, hf + .08), (0, nk[1] - .04, nk[2]), .062 * k, .040 * k), .05)
        for a, b, r0, r1 in ((j['scap'], j['arm'], .055, .042), (j['arm'], j['fore'], .043, .030), (j['fore'], j['paw'], .027, .017), (j['thigh'], j['shin'], .068, .038), (j['shin'], j['hock'], .036, .018), (j['hock'], j['pad'], .018, .0155)): d = smin(d, C(a, b, r0 * k, r1 * k), .026)
        for z in (hf + .012, hb - .068):
            if G:
                for t in (-.011, .011): d = smin(d, C((ls + t, .06, z), (ls + t * 1.3, .016, z + .024), .017, .015), .006)
            else:
                for t in (-.014, 0, .014): d = smin(d, C((ls + t, .034, z + .01), (ls + t * 1.4, .015, z + .042), .012, .011), .006)
        if G: d = smin(d, E((0, .945, .53), (.046, .052, .075), .5), .03); d = smin(d, C((0, .93, .57), (0, .855, .70), .040, .026, .85), .025); d = smin(d, E((0, .848, .708), (.025, .022, .022)), .012); e = ell(q, (.095, .935, .50), (.055, .010, .022), .3); d = smin(d, e, .012); eye_ = (.043, .940, .572)
        else: d = smin(d, E((0, .695, .455), (.050, .050, .062)), .03); d = smin(d, C((0, .685, .49), (0, .658, .60), .033, .021, .92), .022); d = smin(d, E((0, .668, .605), (.015, .013, .013)), .005); e = C((.034, .738, .435), (.066, .716, .468), .017, .009); d = smin(d, e, .012); d = -smin(-d, E((0, .648, .575), (.04, .0035, .05), .15), .003); d = smin(d, C((0, .645, .47), (0, .636, .575), .022, .012), .008); eye_ = (.029, .703, .500)
        d = -smin(-d, ell(q, eye_, (.012, .010, .014)), .006); t0 = [J[f'tail{i}'] for i in range(4)]
        for i in range(3): d = smin(d, C(t0[i], t0[i + 1], .022 - .005 * i, .017 - .005 * i), .015)
        return d
    P, F = nets(f, (-.17, -.01, -.75), (.17, 1.06, .75), .0078); B_ = list(J); segs = [('hips', J['hips'], J['spine1'], .1), ('spine1', J['spine1'], J['spine2'], .12), ('spine2', J['spine2'], J['chest'], .12), ('chest', J['chest'], J['neck1'], .12), ('chest', (0, top * .72, .1), (0, top * .72, .2), .1), ('neck1', J['neck1'], J['neck2'], .07), ('neck2', J['neck2'], J['head'], .05), ('head', J['head'], (0, hd[1] - .07, hd[2] + .15), .05)] + [(f'tail{i}', J[f'tail{i}'], J[f'tail{min(i+1,3)}'] if i < 3 else tuple(V(*J['tail3']) + [0, 0, -.03]), .02) for i in range(4)] + mirror([(f'{a}.L', J[f'{a}.L'], J[f'{b}.L'], r) for a, b, r in (('scap', 'arm', .05), ('arm', 'fore', .045), ('fore', 'paw', .03), ('thigh', 'shin', .06), ('shin', 'hock', .035), ('hock', 'pad', .025))] + [('paw.L', J['paw.L'], (ls, .01, hf + .04), .025), ('pad.L', J['pad.L'], (ls, .01, hb - .03), .025)])
    W = skinned(P, B_, PAR, segs, F=F); a_, b_ = (lin(0x8f8674), lin(0x3d3228)) if G else (lin(0x6b5238), lin(0x241d18))
    def tint(p, n): m = np.clip(noise(p, 7, 5 if G else 2) * 2.4 + (.15 if G else .35) + (p[:, 1] - top * .85) * (1. if G else 3.), 0, 1)[:, None]; c = a_ * (1 - m) + b_ * m; l = np.clip((.16 - p[:, 1]) / .12, 0, 1)[:, None] * .6; return c * (1 - l) + lin(0x2a2118) * l
    body = body_mesh(P, F, W, 'hide', tint); parts = [body]
    if G:
        for s in (1, -1): q = spline([V(s * .022, .985, .515), V(s * .036, 1.055, .485), V(s * .060, 1.085, .42), V(s * .085, 1.07, .36)], 18); m = tube(q, np.linspace(.0155, .004, 18) * (1 + .10 * np.sin(np.arange(18) * 2.4)), 9); parts.append(mat(m, 'bone', 0x5b5142, .3).rigid('head', B_))
    ey = eyeballs([eyeL := ((.043, .940, .572) if G else (.029, .703, .500)), (-eyeL[0], *eyeL[1:])], .0078, J); ey.mat[:, 0] = L['bone']; ey.tint[:] = lin(0x8a6a2c if G else 0x120d09); parts.append(ey); out = join(parts); comb = lambda p, n: V(np.sign(p[0]) * .15, -.75 if G else -.35, -.8); belly = lambda p: p[1] < top * .86 and p[1] > top * .5
    ln = lambda p: (.055 if G else .034) + (.055 if G and belly(p) else 0) + (.05 if p[2] < hb - .12 and not G else 0); kp = lambda c, n: (c[:, 1] > top * .52) * (c[:, 2] < hd[2] - .02) * (1 + (c[:, 2] < hb - .12) * 2); cl = lambda p: tint(p[None], p[None] * 0)[0] * 1.15; h1 = [fur(None, body, 1000, kp, comb, ln, lambda p: .015, cl, rng, 3, .003, .12, (1, 4), .2)]; h2 = [fur(None, body, 130, kp, comb, lambda p: ln(p) * 1.4, lambda p: .042, cl, rng, 2, .003, .12, (1, 4), .2)]
    if G:
        for h_, n_ in ((h1, 16), (h2, 4)):
            for _ in range(n_): o = V(rng.normal(0, .009), .835, .655 + rng.normal(0, .014)); c = card(spline([o, o + [0, -.05, .004], o + [rng.normal(0, .006), -.10, -.004]], 4), np.tile(V(rng.normal(0, .5), 0, 1.), (4, 1)), .022, .007, 2); c.tint[:] = a_ * 1.2; h_.append(c.rigid('head', B_))
    save(name, J, PAR, dict(outfit=decimate(out, 7000 / len(out.tri)), hair=join(h1)), dict(outfit=decimate(out, 1500 / len(out.tri)), hair=join(h2)), dict(kind=name, height=hd[1] + .08))
def bird(name):
    clear(); rng = np.random.default_rng(3); C_ = name == 'crow'; J = {'root': (0, 0, 0), 'neck': (0, .19, .055) if C_ else (0, .60, .09), 'head': (0, .235, .085) if C_ else (0, .88, .13), 'tail': (0, .10, -.08) if C_ else (0, .46, -.15)}; PAR = {'root': None, 'neck': 'root', 'head': 'neck', 'tail': 'root'}; B_ = list(J)  # four joints: glTF wants four weights a vertex; B_ = list(J)
    def f(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); C = lambda a, b, r0, r1, sq=None: cone(q, a, b, r0, r1, sq)
        if C_: d = ell(q, (0, .145, 0), (.050, .055, .098), .55); d = smin(d, C((0, .19, .045), (0, .232, .080), .038, .030), .03); d = smin(d, ell(q, (0, .238, .088), (.027, .027, .034)), .012); d = smin(d, C((0, .10, -.08), (0, .062, -.20), .026, .010, 1.7), .03); return smin(d, C((.018, .11, .01), (.022, .062, .012), .020, .008), .015)
        d = ell(q, (0, .52, -.03), (.070, .078, .165), .42); n = [(0, .56, .08), (0, .64, .155), (0, .72, .135), (0, .79, .075), (0, .86, .085), (0, .895, .13)]
        for a, b, r0, r1 in zip(n, n[1:], (.040, .028, .022, .020, .020), (.028, .022, .020, .020, .021)): d = smin(d, C(a, b, r0, r1), .02)
        d = smin(d, ell(q, (0, .895, .145), (.022, .022, .038)), .012); return smin(d, C((.030, .46, -.04), (.032, .40, -.035), .028, .010), .02)
    P, F = nets(f, (-.12, .0, -.26), (.12, 1.0, .25), .0052 if C_ else .0070); W = np.zeros((len(P), 4)); y0, y1 = (.18, .215) if C_ else (.60, .82); t = np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1); fr = P[:, 2] > (.0 if C_ else .02); t = t * fr; W[:, 1] = t * (1 - np.clip(t * 2 - 1, 0, 1)); W[:, 2] = np.clip(t * 2 - 1, 0, 1); W[:, 0] = 1 - W[:, 1] - W[:, 2]
    dk, gr, wh = lin(0x1b1c20), lin(0x7f878c), lin(0xb9b7ad); tint = (lambda p, n: np.tile(dk, (len(p), 1)) * (1 + .3 * noise(p, 60))[:, None]) if C_ else (lambda p, n: np.where((p[:, 1] > .60)[:, None], wh, gr) * (1 - .85 * ((np.abs(p[:, 1] - .912) < .012) & (p[:, 2] < .15))[:, None])); body = body_mesh(P, F, W, 'hide', tint); body.uv *= 3; parts = [body]; R = lambda m, bn: m.rigid(bn, B_)
    bk = [(0, .240, .112), (0, .238, .140), (0, .226, .162)] if C_ else [(0, .895, .175), (0, .890, .24), (0, .882, .305)]; parts.append(R(mat(tube(spline(bk, 7), np.linspace(.011 if C_ else .010, .0012, 7), 8, squash=.75), 'bone', 0x1a1918 if C_ else 0xa5894a), 'head'))
    for s in (1, -1):
        lg = [(.022 * s, .068, .012), (.024 * s, .034, .002), (.024 * s, .006, .012)] if C_ else [(.032 * s, .41, -.035), (.036 * s, .22, -.055), (.036 * s, .01, -.030)]; r = .0034 if C_ else .0062; c = V(.10, .09, .08) * .3 if C_ else lin(0x6b6544); m = R(mat(tube(np.array(lg), r, 6), 'hide', 0xffffff), 'root'); m.tint[:] = c; parts.append(m)
        for a in (-.5, 0, .5, 3.14): o = V(*lg[-1]); l = .026 if C_ else .062; m = R(mat(tube(np.array([o, o + V(math.sin(a) * l * .5, .002, math.cos(a) * l * .5), o + V(math.sin(a) * l, -.003, math.cos(a) * l)]), r * V(.9, .7, .35), 5), 'hide', 0xffffff), 'root'); m.tint[:] = c; parts.append(m)
    ey = eyeballs([((.021 if C_ else .018) * s, *((.244, .100) if C_ else (.901, .160))) for s in (1, -1)], .0042, J); ey.mat[:, 0] = L['bone']; ey.tint[:] = lin(0x0a0908 if C_ else 0xc9a530); parts.append(ey)
    # feathers: overlapping quills laid along the folded wing and tail
    def quill(o, d, no, l, w, col): d = d / np.linalg.norm(d); n = 5; c = o + d * np.linspace(0, l, n)[:, None] + V(0, -1, 0) * (np.linspace(0, 1, n) ** 2 * l * .08)[:, None]; m = card(c, np.tile(no, (n, 1)), w, w * .35, 0); m.uv[:, 0] = .12; m.mat[:, 0] = L['twill']; m.mat[:, 3] = 0; q = m.p.reshape(n, 3, 3); q[1:4] = q[1:4, 1:2] + (q[1:4] - q[1:4, 1:2]) * 1.35; m.p = q.reshape(-1, 3); m.tint[:] = col * rng.uniform(.75, 1.3); return R(m, 'root')
    S = 1 if C_ else 1.75; O = V(0, .165, .05) if C_ else V(0, .565, .08)
    for s in (1, -1):
        for row, (cnt, l, w) in enumerate(((9, .165, .024), (10, .10, .022), (9, .055, .020))):
            for i in range(cnt): t = i / (cnt - 1); o = O + V(s * (.043 + .006 * row) * (S ** .6), .020 * S - .060 * S * t * (1 - row * .1), (-.012 - .035 * t + .012 * row) * S); parts.append(quill(o, V(-s * .10, -.42, -1.), V(s, .35, 0), l * S * (1 - .25 * t), w * S, (dk if C_ else (gr * (.42 if row == 0 else .9))) * (1 + .25 * row)))
    for i in range(7): a = (i - 3) * .085; parts.append(quill(V(math.sin(a) * .02, .085, -.10) if C_ else V(math.sin(a) * .03, .455, -.17), V(math.sin(a), -.35, -1.), V(0, 1, -.3), .115 * S * (1 if C_ else .7), .026 * S, dk if C_ else gr * .8))
    if not C_:
        for i in range(9): o = V(rng.normal(0, .012), .60, .12); parts.append(quill(o, V(rng.normal(0, .1), -1, .22), V(0, 0, 1), rng.uniform(.10, .17), .010, wh))
        for s in (1, -1): parts.append(R(quill(V(.008 * s, .912, .125), V(.1 * s, -.12, -1), V(0, 1, 0), .13, .006, dk), 'head'))
    out = join(parts); far = decimate(out, min(1, 420 / len(out.tri))); save(name, J, PAR, dict(outfit=decimate(out, min(1, (1500 if C_ else 3600) / len(out.tri)))), dict(outfit=far), dict(kind=name, height=.27 if C_ else .92))
if __name__ == '__main__':
    for n in sys.argv[1:] or ['goat', 'dog', 'crow', 'heron']: print(n, flush=True); (four if n in ('goat', 'dog') else bird)(n)
