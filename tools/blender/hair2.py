# v10.25: 28 more hair shapes → assets/models/hair2.glb (the game turns each of them into four hairstyles, see js/hairstyles.js)
from hairlib import *
def locks(P, pts, k=.012):   # several tapering locks of hair, blended into each other
    f = None
    for c in pts: g = chain(P, c, .01); f = g if f is None else smin(f, g, k)
    return f
def fringe(P, n, y, w=.062, r=.0125, amp=.006, z=.088, lean=0, seed=1):   # a row of locks falling over the forehead
    rg = np.random.default_rng(seed); L = []
    for i in range(n):
        u = (i + .5) / n * 2 - 1; x = u * w; zz = z - .5 * x * x / .07 * 1.35; yy = y + rg.uniform(-amp, amp) + .012 * u * u; l = lean + rg.uniform(-.006, .006)
        L.append([(x * .75, 1.788, zz - .045, r), (x * .95 + l * .3, 1.764, zz + .002, r * 1.05), (x + l, (1.764 + yy) / 2 + .004, zz + .0145, r * .95), (x + l * 1.8, yy, zz + .0125, r * .34)])
    return locks(P, L)
def sides(P, y=1.655, r=.014, x=.088, out=.004, seed=5):   # tufts over the ears and temples
    Q = mir(P); rg = np.random.default_rng(seed); L = []
    for i, z in enumerate((.034, .008, -.02, -.048, -.072)):
        xx = x - (.006 if z > .03 else 0) - max(0, -.04 - z) * .55; L.append([(xx * .86, 1.765, z * .9, r), (xx + out, 1.715, z, r), (xx + out * 1.6, y + rg.uniform(-.008, .008) + (.016 if .02 > z > -.03 else 0), z - .004, r * .35)])
    return locks(Q, L)
def nape(P, y=1.575, r=.016, n=5, seed=6):
    rg = np.random.default_rng(seed); L = []
    for i in range(n): u = (i + .5) / n * 2 - 1; x = u * .055; L.append([(x * 1.1, 1.72, -.1 + abs(u) * .02, r), (x * 1.05, 1.64, -.1 + abs(u) * .022, r), (x * 1.02, y + rg.uniform(-.008, .008), -.088 + abs(u) * .02, r * .35)])
    return locks(P, L)
def stamp(P, f, pts, k):   # blend one lock into the field, computed only in the box around it (P is the regular grid)
    q = np.float32(pts); m = q[:, 3].max() + 2.2 * k; ax = (P[:, 0, 0, 0], P[0, :, 0, 1], P[0, 0, :, 2]); sl = tuple(slice(max(0, np.searchsorted(a, q[:, i].min() - m) - 1), np.searchsorted(a, q[:, i].max() + m) + 1) for i, a in enumerate(ax))
    if min(f[sl].shape): f[sl] = smin(f[sl], chain(P[sl], pts, .008), k)
def tufts(P, f, n=110, seed=1, size=.0105, turn=.7, bend=.35, lift=.012, steps=4, L=.022, pole=(0, .95, -.3), front=1.716, side=1.655, k=.0045, spread=1.75, mirror=False):
    """loose locks combed over the surface: each one starts near the crown side, runs along the hair, bends and lifts off at the tip → airy, tousled hair"""
    f = f.copy(); base = f.copy(); rg = np.random.default_rng(seed); C = np.float32([0, 1.7, -.014]); O = P[0, 0, 0]; h = P[1, 0, 0, 0] - O[0]; rr = np.arange(.075, .17, .0015); u = np.float32(pole); u /= np.linalg.norm(u); lim = np.array(base.shape) - 1
    def rho(d): q = np.clip(np.rint((C + rr[:, None] * d - O) / h).astype(int), 0, lim); g = np.nonzero(base[q[:, 0], q[:, 1], q[:, 2]] < 0)[0]; return rr[g[-1]] if len(g) else None
    e1 = np.cross(u, [1, 0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1)
    for i in range(n):
        th = .12 + spread * ((i + .5) / n) ** .62; ph = i * 2.39996 + rg.uniform(-.2, .2); d = u * np.cos(th) + (e1 * np.cos(ph) + e2 * np.sin(ph)) * np.sin(th); a = rg.uniform(-turn, turn); b = rg.uniform(.5, 1) * bend * (1 if rg.random() < .5 else -1); r = size * rg.uniform(.75, 1.2); pts = []
        for j in range(steps + 1):
            w = j / steps; R_ = rho(d)
            if R_ is None: break
            p = C + d * (R_ - r * .45 + lift * (np.sin(w * 2.2) * .5 + w * w * .75)); lo = front if p[2] > .042 and abs(p[0]) < .068 else side
            if p[1] < lo or (j == 0 and p[1] < 1.715 and p[2] > .02): break
            pts.append((*p, r * (1 - w) ** .6 + .0012 if w > .3 else r * (.75 + w)))
            t = -(u - d * (d @ u)); t /= np.linalg.norm(t) + 1e-6; t = t * np.cos(a) + np.cross(d, t) * np.sin(a); a += b; d = d + t * L / R_ * rg.uniform(.85, 1.15); d /= np.linalg.norm(d)
        if len(pts) < 3: continue
        if len(pts) <= steps: pts[-1] = (*pts[-1][:3], .0015)
        stamp(P, f, pts, k)
        if mirror: stamp(P, f, [(-x, y, z, q) for x, y, z, q in pts], k)
    return f
def fluff(P, a, b, s): return a * noise(P, 48, s) + b * noise(P, 95, s + 1)
def fluffy(P):   # the photo: big airy tousled top, choppy fringe to the brows, ears half covered
    f = smin(capf(P, .017 + .02 * top(P), lo=.007), ell(P, (0, 1.772, -.005), (.093, .05, .098)), .02); f = smin(f, fringe(P, 8, 1.7, r=.0128, amp=.009, lean=.012, seed=2), .014); f = smin(smin(f, sides(P, 1.662, .017, .09), .016), nape(P, 1.588), .016)
    return tufts(P, f, 150, 3, .0098, .7, .3, .014, L=.026, front=1.702) - fluff(P, .002, .0016, 71) - strands(P, crownang(P, .01, -.045), 17, .0022, 24, P[..., 1] * 48)
def fluffycurtains(P):
    Q = mir(P); f = smin(capf(P, .016 + .018 * top(P), lo=.006), ell(Q, (.03, 1.775, .0), (.066, .042, .092)), .02)
    f = smin(f, locks(Q, [[(.006, 1.792, .05, .015), (.032, 1.778, .087, .0165), (.062, 1.735, .086, .015), (.082, 1.69, .055, .006)], [(.01, 1.795, .02, .015), (.055, 1.782, .05, .017), (.086, 1.735, .045, .015), (.094, 1.675, .022, .006)]]), .014)
    f = smin(smin(f, sides(P, 1.655, .016, .09), .016), nape(P, 1.58), .016); f = tufts(P, f, 60, 5, .011, .35, .25, .011, pole=(0, .8, .6), front=1.722, mirror=True) - strands(P, Q[..., 0] * 22 - P[..., 1] * 15, 2.4, .0026) - fluff(P, .002, .0014, 73); return smax(f, -seg(P, (0, 1.815, .11), (0, 1.83, -.01), .009), .012)
def wolfcut(P):
    f = smin(capf(P, .016 + .02 * top(P), lo=.006), ell(P, (0, 1.775, -.01), (.09, .048, .095)), .02); f = smin(f, fringe(P, 6, 1.7, r=.0135, amp=.01, seed=8), .013); f = smin(f, sides(P, 1.625, .0165, .092, .008), .014)
    f = smin(f, locks(P, [[(x, 1.66, -.095 + abs(x) * .3, .02), (x * 1.15, 1.575, -.092 + abs(x) * .4, .018), (x * 1.35, 1.495 + .02 * (i % 2), -.098 + abs(x) * .45, .005)] for i, x in enumerate((-.066, -.034, 0, .034, .066))]), .016); return tufts(P, f, 130, 7, .0098, .5, .25, .013, side=1.63, L=.025, front=1.704) - strands(P, crownang(P, 0, -.05), 18, .003, 25, P[..., 1] * 30) - fluff(P, .002, .0015, 75)
def broccoli(P): y = P[..., 1]; m = ss(1.705, 1.745, y - .1 * (P[..., 2] - .02)); f = smax(skull(P) - .003 - m * .02, line(P) - y, .005); c = smin(ell(P, (0, 1.79, .012), (.09, .043, .095)), chain(P, [(-.062, 1.752, .062, .02), (0, 1.756, .09, .022), (.062, 1.752, .062, .02)], .02), .02); return smin(f, c - curls(P, 135, .0125, 81), .008)
def edgar(P): y, z = P[..., 1], P[..., 2]; m = ss(1.71, 1.735, y - .12 * z); f = smax(skull(P) - .0025 - m * .013, line(P) - y, .004); fr = smax(np.abs(skull(P) - .009) - .0075, smax(np.abs(y - 1.75) - .026, .03 - z, .004), .005); f = smin(f, fr, .012); return f - strands(P, np.arctan2(P[..., 0], P[..., 2] + .02), 30, .0018) * (.4 + m)
def crop(P): f = smin(fade(P), fringe(P, 9, 1.733, r=.0095, amp=.005, z=.084, seed=11), .01); return f - .0035 * top(P) * np.abs(noise(P, 160, 83))
def bowl(P): y = P[..., 1]; f = ell(P, (0, 1.722, -.012), (.106, .094, .118)); f = smax(f, 1.695 + .015 * ss(.05, .1, P[..., 2]) - y, .008); f = smin(f, capf(P, .006), .01); return f - strands(P, crownang(P, 0, -.02), 34, .002)
def flow(P):   # pushed back past the ears, flicks up at the nape
    Q = mir(P); f = smin(capf(P, .012 + .015 * top(P), lo=.004), chain(P, [(-.05, 1.768, .05, .015), (0, 1.784, .066, .02), (.05, 1.768, .05, .015)], .02), .02); f = smin(f, locks(Q, [[(.05, 1.775, .045, .013), (.085, 1.725, .02, .0145), (.094, 1.672, -.022, .014), (.082, 1.6, -.056, .012), (.086, 1.565, -.074, .004)], [(.05, 1.72, -.08, .018), (.052, 1.62, -.09, .017), (.056, 1.555, -.104, .005)], [(.012, 1.7, -.1, .02), (.016, 1.61, -.1, .017), (.018, 1.545, -.112, .005)]]), .016)
    return tufts(P, f, 90, 11, .0105, .35, .2, .009, pole=(0, .55, .83), front=1.75, side=1.62) - strands(P, P[..., 0] * 26 + P[..., 1] * 4, 2.2, .002)
def spiky(P):
    f = fade(P); L = []; rg = np.random.default_rng(13)
    for zi in range(5):
        for xi in range(5 if zi % 2 == 0 else 4): x = (xi - (2 if zi % 2 == 0 else 1.5)) * .029; z = .062 - zi * .033; h = 1.778 - 3.2 * x * x - 2 * (z + .01) ** 2; L.append([(x, h - .012, z, .0165), (x * 1.18 + rg.uniform(-.006, .006), h + .024, z + .008, .0095), (x * 1.34 + rg.uniform(-.009, .009), h + .05 + rg.uniform(-.006, .008), z + .016, .0018)])
    return smin(f, locks(P, L, .006), .01)
def slick(P): f = smin(capf(P, .008 + .014 * top(P), edge=.02), chain(P, [(-.045, 1.765, .045, .013), (0, 1.782, .058, .017), (.045, 1.765, .045, .013)], .02), .02); return f - .0034 * np.sin(P[..., 0] * 330 + 1.2 * noise(P, 25, 84)) * ss(1.66, 1.75, P[..., 1])
def undercut(P):   # sides shaved, a long top swept over to one side
    f = smin(smax(skull(P) - .0045, line(P) - P[..., 1], .004), smax(capf(P, .012), .0 * P[..., 1] + 1.742 - P[..., 1], .006), .006); t = locks(P, [[(.056, 1.768, z, .012), (.012, 1.797, z + .008, .0195), (-.048, 1.783, z + .012, .02), (-.088, 1.738, z * .85 + .01, .0125), (-.1, 1.7, z * .8 + .006, .004)] for z in (.07, .04, .008, -.026, -.056)], .014)
    t = smin(t, locks(P, [[(.045, 1.765, .06, .012), (.005, 1.785, .085, .0155), (-.042, 1.757, .092, .013), (-.074, 1.712, .072, .004)]]), .012); f = smin(f, t, .012); return f - strands(P, P[..., 2] * 24 + P[..., 0] * 6, 2.4, .003) * ss(1.7, 1.74, P[..., 1])
def emo(P):
    f = smin(capf(P, .013 + .014 * top(P), lo=.006), ell(P, (0, 1.77, -.01), (.09, .044, .095)), .02); f = smin(f, locks(P, [[(.05, 1.785, .035, .013), (.01, 1.783, .08, .0145), (-.038, 1.745, .099, .0125), (-.072, 1.69, .076, .005)], [(.05, 1.775, .05, .012), (.03, 1.765, .09, .012), (-.008, 1.733, .106, .0105), (-.046, 1.692, .1, .004)], [(.055, 1.76, .06, .011), (.066, 1.73, .07, .009), (.074, 1.69, .055, .004)], [(.0, 1.795, .02, .014), (-.06, 1.77, .06, .015), (-.09, 1.71, .045, .012), (-.096, 1.64, .025, .004)]]), .012)
    f = smin(smin(f, sides(P, 1.625, .0145, .09), .014), nape(P, 1.545), .016); return f - strands(P, P[..., 0] * 18 + P[..., 2] * 12, 2.6, .0026)
def surfer(P): Q = mir(P); f = smin(capf(P, .014 + .008 * top(P)), curtain(P, 1.535, .1, -.05, 1), .02); f = smin(f, locks(Q, [[(.01, 1.79, .055, .014), (.055, 1.76, .076, .0155), (.086, 1.7, .056, .015), (.094, 1.63, .038, .015), (.09, 1.565, .042, .005)]]), .015); f = tufts(P, f, 90, 13, .0105, .4, .5, .011, side=1.6, front=1.74) - strands(P, crownang(P) + .13 * np.sin(P[..., 1] * 62), 26, .003) - fluff(P, .003, .0018, 85); return smax(f, -seg(P, (0, 1.805, .11), (0, 1.818, -.02), .007), .01)
def cornrows(P): x, y, z = P[..., 0], P[..., 1], P[..., 2]; u = np.arctan2(x, y - 1.66) * 9; w = np.arctan2(z + .014, y - 1.66); f = capf(P, .003, edge=.012, lo=.001); f = f - .0085 * np.abs(np.cos(u * 1.05)) ** .7 * (.78 + .22 * np.sin(w * 34 + np.sign(np.sin(u)) * 1.5)) * ss(0, .012, y - line(P)); return smin(f, locks(P, [[(q * 1.1, 1.66, -.088, .009), (q * 1.05, 1.6, -.088, .0095), (q * 1.05, 1.55, -.092, .0085), (q * 1.1, 1.505, -.098, .005)] for q in (-.045, -.022, 0, .022, .045)], .002), .006)
def locs(P):
    f = capf(P, .012 + .008 * top(P)); L = []; rg = np.random.default_rng(17)
    for i in range(30): a = (i * 2.39996) % 6.2832; rr = .35 + .65 * ((i + .5) / 30) ** .5; sx, cz = np.sin(a), np.cos(a); x, z = sx * .085 * rr, -.014 + cz * .1 * rr; yt = 1.79 - .045 * rr * rr; drop = .062 if cz > .45 else .1; L.append([(x * .8, yt, z * .8, .0105), (x * 1.16, yt - .012, z * 1.14 + (.006 if cz > .4 else 0), .0105), (x * 1.27 + rg.uniform(-.004, .004), yt - drop * .62, z * 1.2 + (.01 if cz > .4 else 0), .0098), (x * 1.28 + rg.uniform(-.007, .007), yt - drop, z * 1.2 + (.008 if cz > .4 else 0), .0065)])
    g = np.minimum.reduce([chain(P, c, .004) for c in L]); return smin(f, g, .003) - .0016 * noise(P, 260, 88)
def fauxhawk(P): f = fade(P); t = locks(P, [[(0, 1.77, z, .02), (sx, 1.808 - abs(z) * .2, z + .006, .0155), (sx * 1.8, 1.838 - abs(z) * .3, z + .014, .004)] for z, sx in ((.066, .006), (.042, -.006), (.015, .005), (-.012, -.005), (-.04, .004), (-.066, 0))], .012); return smin(f, t, .02) - strands(P, P[..., 2] * 30, 2.4, .0025) * ss(1.74, 1.78, P[..., 1])
def perm(P): f = smin(capf(P, .02 + .02 * top(P), edge=.05, lo=.006), ell(P, (0, 1.775, 0), (.098, .05, .1)), .02); f = smin(f, chain(P, [(-.066, 1.735, .062, .018), (-.03, 1.732, .088, .017), (.02, 1.735, .094, .018), (.066, 1.735, .062, .018)], .015), .015); f = smin(smin(f, sides(P, 1.655, .018, .09), .02), nape(P, 1.58, .018), .02); return tufts(P, f, 170, 9, .0115, 1.5, .95, .013, 4, .0165, k=.0035) - curls(P, 120, .0025, 87)
def pixie(P): f = smin(capf(P, .011 + .012 * top(P), lo=.004), locks(P, [[(.045, 1.785, .03, .012), (.005, 1.782, .075, .014), (-.042, 1.755, .088, .013), (-.076, 1.71, .06, .004)], [(.05, 1.775, .045, .011), (.055, 1.755, .072, .01), (.07, 1.715, .06, .004)]]), .014); f = smin(f, sides(P, 1.64, .0115, .086, .001), .012); return f - strands(P, crownang(P, .03, -.03), 24, .0026)
def bangs(P, y=1.703): z = P[..., 2]; h = y + .02 * ss(.035, .075, np.abs(P[..., 0])) * -1; return smax(np.abs(skull(P) - .0125) - .0075, smax(np.abs(P[..., 1] - (h + 1.775) / 2) - (1.775 - h) / 2, .034 - z, .006), .006) - strands(P, np.arctan2(P[..., 0], z + .02), 34, .0014)
def spacebuns(P): q = mir(P) - np.float32([.066, 1.795, -.02]); r = np.linalg.norm(q, axis=-1); b = (r - .034) - .003 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 3 + r * 40 + q[..., 2] * 170); f = smin(tied(P, crownang(P)), b, .006); f = smax(f, -seg(P, (0, 1.788, .1), (0, 1.8, -.12), .003), .005); Q = mir(P); return smin(f, locks(Q, [[(.05, 1.765, .055, .009), (.079, 1.71, .05, .0085), (.083, 1.63, .046, .003)]]), .008)
def halfup(P): f = longh(P); f = smin(f, ell(P, (0, 1.772, -.105), (.017, .016, .018)), .012); t = locks(P, [[(0, 1.772, -.112, .014), (.0, 1.76, -.142, .021), (0, 1.7, -.15, .024), (0, 1.6, -.135, .018), (0, 1.52, -.125, .005)]]); return smin(f, t - strands(P, np.arctan2(P[..., 0], P[..., 2] + .14), 8, .0026), .005)
def hime(P): f = smin(longh(P), bangs(P), .006); Q = mir(P); return smin(f, smax(chain(Q, [(.075, 1.75, .06, .013), (.084, 1.68, .05, .013), (.084, 1.6, .046, .0125)], .01), 1.602 - P[..., 1], .004), .006)
def bobbangs(P): return smin(bob(P), bangs(P), .008)
def bigcurls(P): f = smin(capf(P, .022, lo=.008), curtain(P, 1.44, .118, -.058), .03); Q = mir(P); f = smin(f, locks(Q, [[(.02, 1.788, .05, .017), (.068, 1.75, .06, .019), (.098, 1.68, .036, .022), (.106, 1.59, .03, .024), (.096, 1.5, .036, .018)]]), .02); return smax(f - curls(P, 88, .013, 91), -seg(P, (.02, 1.81, .11), (.02, 1.82, 0), .007), .01)
def lowbun(P): q = P - np.float32([0, 1.612, -.128]); r = np.sqrt(q[..., 0] ** 2 + (q[..., 1] * 1.1) ** 2 + (q[..., 2] * 1.25) ** 2); b = r - .037 - .0032 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 2 + r * 210); Q = mir(P); f = smin(smin(tied(P), ell(P, (0, 1.64, -.098), (.045, .04, .024)), .02), b, .008); f = smin(f, locks(Q, [[(.03, 1.782, .058, .01), (.068, 1.745, .066, .0105), (.084, 1.69, .045, .0095), (.085, 1.62, .03, .003)]]), .01); return smax(f, -seg(P, (0, 1.79, .1), (0, 1.8, -.02), .003), .005)
def plait(P, pts, r, n, k=.005):   # a braid along a line
    f = None; pts = np.float32(pts); d = np.linalg.norm(np.diff(pts, axis=0), axis=1); s = np.r_[0, np.cumsum(d)]; u = np.linspace(0, s[-1], n); C = np.stack([np.interp(u, s, pts[:, i]) for i in range(3)], -1)
    for i, c in enumerate(C): t = i / (n - 1); rr = r * (1 - .45 * ss(.55, 1, t)); sx = (1 if i % 2 else -1) * rr * .5; g = seg(P, c + np.float32([sx * 1.5, rr * .75, 0]), c + np.float32([-sx * .5, -rr * .55, .001]), rr * .85, rr * .6); f = g if f is None else smin(f, g, k)
    return f
def sidebraid(P): f = smin(tied(P, P[..., 0] * 9), locks(P, [[(-.03, 1.782, .055, .012), (.02, 1.782, .07, .014), (.065, 1.745, .062, .013), (.086, 1.68, .03, .012), (.08, 1.62, -.02, .014)], [(-.06, 1.68, -.07, .016), (0, 1.62, -.098, .019), (.06, 1.6, -.05, .018)]]), .014); return smin(f, plait(P, [(.078, 1.61, -.02), (.094, 1.555, .02), (.094, 1.49, .068), (.09, 1.4, .1), (.088, 1.32, .108)], .019, 17), .006)
def highpony(P): f = smin(tied(P), ell(P, (0, 1.8, -.07), (.017, .017, .018)), .012); t = locks(P, [[(0, 1.806, -.076, .014), (0, 1.832, -.116, .023), (0, 1.79, -.166, .028), (0, 1.68, -.182, .028), (0, 1.57, -.168, .022), (0, 1.5, -.158, .006)]]) - strands(P, np.arctan2(P[..., 0], P[..., 2] + .16), 9, .003); f = smin(f, t, .004); return smin(f, bangs(P, 1.712), .008)
def pigtails(P): Q = mir(P); f = smax(tied(P, P[..., 0] * 9), -seg(P, (0, 1.79, .1), (0, 1.8, -.1), .0035), .006); f = smin(f, ell(Q, (.088, 1.735, -.03), (.015, .015, .015)), .01); t = locks(Q, [[(.094, 1.737, -.03, .012), (.122, 1.735, -.028, .02), (.135, 1.675, -.022, .024), (.13, 1.59, -.012, .021), (.122, 1.52, -.002, .005)]]) - strands(Q, np.arctan2(Q[..., 0] - .13, P[..., 2] + .02), 7, .0028); return smin(smin(f, t, .004), bangs(P, 1.71), .008)
def layered(P): Q = mir(P); f = longh(P); f = smin(f, locks(Q, [[(.012, 1.794, .045, .016), (.052, 1.775, .078, .0165), (.086, 1.715, .062, .015), (.1, 1.66, .05, .012), (.112, 1.635, .046, .004)], [(.07, 1.74, .03, .016), (.098, 1.66, .02, .018), (.1, 1.58, .034, .015), (.112, 1.545, .04, .004)], [(.07, 1.7, -.05, .02), (.1, 1.6, -.04, .02), (.106, 1.5, -.03, .015), (.118, 1.455, -.028, .004)]]), .014); return f - strands(P, crownang(P), 22, .002)
B0, B1 = (-.175, 1.27, -.225), (.175, 1.885, .15)
ST = (('fluffy', fluffy, 7600), ('fluffycurtains', fluffycurtains, 7000), ('wolfcut', wolfcut, 7600), ('broccoli', broccoli, 6600), ('edgar', edgar, 3400), ('crop', crop, 4600), ('bowl', bowl, 3600), ('flow', flow, 6200), ('spiky', spiky, 5200), ('slick', slick, 3800), ('undercut', undercut, 4400), ('emo', emo, 5400), ('surfer', surfer, 7000), ('cornrows', cornrows, 5200), ('locs', locs, 8000), ('fauxhawk', fauxhawk, 4600), ('perm', perm, 8000), ('pixie', pixie, 4600),
      ('spacebuns', spacebuns, 5400), ('halfup', halfup, 7000), ('hime', hime, 6600), ('bobbangs', bobbangs, 5600), ('bigcurls', bigcurls, 8000), ('lowbun', lowbun, 5000), ('sidebraid', sidebraid, 5800), ('highpony', highpony, 5600), ('pigtails', pigtails, 6000), ('layered', layered, 7000))
part_, of_ = (int(v) for v in os.environ.get('PART', '0/1').split('/'))   # PART=0/4 … 3/4: build in four processes
for i, (n, fn, tr) in enumerate(ST):
    if i % of_ == part_: out('Hair_' + n, lambda P, fn=fn: fn(P), B0, B1, .0027, tr, smooth=1)
dst = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/hair2.glb')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_attributes=True, export_yup=True, export_materials='NONE', export_normals=False); print(os.path.getsize(dst))
