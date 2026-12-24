@piece()
def noticeboard(k, m):
    """The hunts board: bark slips on tarred boards under a small ribbed roof."""
    for x in (-1.2, 1.2): pole(k, [(x, -.5, 0), (x * 1.02, 1.4, .02), (x * .98, 2.5, 0)], .16, damp=dampy(.6, .4))
    for i in range(7 if k.d < 2 else 2): h = .2 if k.d < 2 else .75; k.board((-1.25, .85 + (i + .5) * h, .06), (1.25, .85 + (i + .5) * h, .06), V(0, 0, 1), h - .008, .04, 'tar', seg=1, rnd=R(0, .8))
    for sg in (-1, 1):
        P = smooth([(-1.5, 2.3, sg * .55), (0, 2.42, sg * .58), (1.5, 2.3, sg * .55)], 7); Q = P * V(1, 1, 0) + V(0, .5, 0); k.grid(np.stack([P, (P + Q) / 2 + UP * .1, Q], 1), 'tar', flip=V(0, 1, sg), rnd=.5); k.beam(P, UP, .06, .1, 'pale', c=.01)
    k.beam(smooth([(-1.8, 3.05, 0), (0, 2.92, 0), (1.8, 3.05, 0)], 9), UP, .12, .12, 'pale', c=.02)
    if k.d < 2:
        for i in range(17): x, y = R(-1.05, 1.05), R(1., 2.1); w, h = R(.09, .15), R(.13, .22); a = R(-.2, .2); u, v = V(np.cos(a), np.sin(a), 0), V(-np.sin(a), np.cos(a), 0); c = V(x, y, .092 + i * .0012); k.grid([[c - u * w - v * h + V(0, 0, R(0, .03)), c - u * w + v * h], [c + u * w - v * h + V(0, 0, R(0, .03)), c + u * w + v * h]], 'pale' if i % 3 else 'sail', flip=V(0, 0, 1), rnd=R(0, .29)); k.stone(c + v * h * .8 + V(0, 0, .012), (.03, .03, .02), 'iron' if i % 4 else 'bronze', n=2)
    H.tally(k, (-1.1, 2.33, .62), (1.1, 2.33, .62), V(0, 0, 1), 19, .07) if k.d == 0 else None
