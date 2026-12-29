# v11: spruces (curved, serrated fronds with snow resting on them), stone fountain bowl, snow drifts. three.js coords.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
reset(); UP = Vector((0, 1, 0))
def spruce(name, H, R0, whorls, per, twigs, seed, vy=.08):
    k = Kit(name, root=name); rd = random.Random(seed); k.cyl('Bark', H * .022, H * .003, H * .97, (0, H * .485, 0), seg=9, bev=0)
    for w in range(whorls):
        t = w / whorls; y = H * (vy + t * (.985 - vy)); rad = R0 * (1 - t) ** .92 + H * .018; n = max(5, round(per * (1 - t * .5)))
        for b in range(n):
            a = b / n * 2 * PI + w * .77 + rd.uniform(-.16, .16); L = rad * rd.uniform(.84, 1.06); d = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-d.z, 0, d.x)); rise = .34 - t * .1 + rd.uniform(-.05, .05); dr = .62 - t * .28
            P = lambda q: Vector((0, y, 0)) + d * (L * q) + UP * (L * (rise * q - dr * q * q))
            m = 'Needles' if rd.random() > .32 else 'NeedlesDark'; T = max(5, round(twigs * (1 - t * .55))); W = L * .3 + H * .006; V = []; F = []; U = []
            # one frond: twigs on both sides, each a folded blade (two triangles) that hangs from the ridge of the branch
            for i in range(T):
                q = i / T; p = P(q); p2 = P(min(1, q + 1.15 / T)); wd = W * (1 - q) ** .6 * (.75 + .5 * q) + H * .006
                for sd in (-1, 1):
                    e = p + s * (sd * wd * rd.uniform(.85, 1.15)) + d * (wd * .75) - UP * (wd * rd.uniform(.22, .42)); o = len(V); mid = p.lerp(e, .5) + UP * (wd * .08)
                    V += [p, p2, e, mid]; F += [(o, o + 3, o + 1), (o + 3, o + 2, o + 1)] if sd > 0 else [(o + 1, o + 3, o), (o + 1, o + 2, o + 3)]; g = lambda v: (v.dot(d) / H * 4, v.dot(s) / H * 4); U += [[g(V[x]) for x in f] for f in F[-2:]]
            o = len(V); tip = P(1.08); V += [P(.93) - s * H * .004, P(.93) + s * H * .004, tip]; F.append((o + 1, o, o + 2)); U.append([(0, 0)] * 3); k._add(m, V, F, U, smooth=False)
            if rd.random() < .5 and t < .96:                                   # snow lying on the outer half of the frond
                q0 = rd.uniform(.25, .45); q1 = rd.uniform(.8, .97); th = L * .035 + H * .0025
                def sn(u, v):
                    q = q0 + (q1 - q0) * u; e = math.sin(u * PI) ** .5 if 0 < u < 1 else 0; x = (v - .5) * 2; ww = W * .5 * (1 - q) ** .5 * e + H * .002; return P(q) + s * (x * ww) + d * (abs(x) * ww * .5) + UP * (th * e * (1 - x * x) + H * .0015 - abs(x) * ww * .3)
                k.surf('Snow', sn, 6, 4)
    for j in range(9):                                                         # dark heart of the crown
        q = j / 9; k.lathe('NeedlesDark', [(R0 * (1 - q) * .6 + H * .008, H * (.075 + q * .88)), (R0 * (1 - q) * .22, H * (.075 + q * .88 + .13))], seg=9)
    k.sph('Snow', H * .012, (0, H * .985, 0), (1, .8, 1), 8)
spruce('BigTree', 13.5, 3.65, 34, 15, 13, 4); spruce('Fir', 1.0, .34, 15, 10, 9, 9, .07)
# ================= fountain (lathed stone with flutes, mouldings, worn edges) =================
k = Kit('Fountain', root='Fountain'); ST, SL, IC, SN = 'Stone', 'StoneLight', 'IceSolid', 'Snow'
wob = lambda r, y, a: (r * (1 + .0025 * math.sin(a * 23 + y * 40) + .002 * math.sin(a * 57)), y + .002 * math.sin(a * 31))
k.lathe(SL, [(3.36, 0), (3.36, .075), (3.33, .1), (3.29, .105), (3.05, .108), (0, .108)], seg=64, fn=wob); k.lathe(SL, [(3.0, .1), (3.0, .26), (2.97, .29), (2.92, .296), (2.6, .298), (0, .298)], seg=64, fn=wob)
oct_ = lambda r, y, a: (r * (1 + .012 * (abs(math.sin(a * 8)) ** 6) * (.4 < y < .62)), y)   # pilasters on the basin wall
k.lathe(ST, [(2.7, .29), (2.7, .35), (2.64, .38), (2.62, .42), (2.6, .62), (2.62, .66), (2.7, .71), (2.77, .76), (2.79, .82), (2.77, .88), (2.72, .91), (2.48, .915), (2.44, .89), (2.42, .82), (2.4, .66)], seg=128, fn=oct_)
k.lathe(IC, [(2.43, .7), (1.8, .705), (.6, .7)], seg=48, fn=lambda r, y, a: (r, y + .006 * math.sin(r * 9 + a * 3) * math.sin(a * 5)))
rd = random.Random(3)
for i in range(11):                                                             # snow on the ice
    a = i * 2.4; r = 1.05 + (i * 5 % 7) * .17; w = rd.uniform(.22, .42); cx, cz = math.cos(a) * r, math.sin(a) * r; f = rd.random() * 6
    k.surf(SN, lambda u, v: (cx + math.cos(u * 2 * PI) * v * w * (1 + .2 * math.sin(u * 2 * PI * 3 + f)), .701 + .045 * (1 - v * v) ** 1.2 * (1 + .3 * math.sin(u * 2 * PI * 2 + f) * v), cz + math.sin(u * 2 * PI) * v * w * (1 + .2 * math.sin(u * 2 * PI * 3 + f)) * .8), 18, 5, flip=True)
def rim(R0, y, h, w, arcs, seg):                                                # snow pillow along a rim, with gaps
    for a0, a1 in arcs:
        def f(u, v):
            a = a0 + (a1 - a0) * u; e = min(1, min(u, 1 - u) * (a1 - a0) * R0 / .12) ** .5; q = (v - .5) * 2; ww = w * (1 + .12 * math.sin(a * 9)) * (.4 + .6 * e); return (math.cos(a) * (R0 + q * ww), y + h * e * (1 + .25 * math.sin(a * 13)) * max(0, 1 - q * q) ** .6, math.sin(a) * (R0 + q * ww))
        k.surf(SN, f, max(6, int((a1 - a0) * R0 * 7)), 7)
rim(2.62, .908, .07, .12, [(.1, 1.7), (1.85, 3.3), (3.5, 4.6), (4.7, 6.2)], 0)
fl = lambda n, d, y0, y1: (lambda r, y, a: (r * (1 - d * (.5 + .5 * math.cos(a * n)) ** 3 * max(0, min(1, (y - y0) * 12, (y1 - y) * 12))), y))
k.lathe(ST, [(1.0, .55), (1.0, .74), (.97, .78), (.86, .8), (.82, .86), (.74, .92)], seg=64); k.lathe(ST, [(.7, .9), (.6, 1.0), (.52, 1.2), (.47, 1.5), (.45, 1.75), (.47, 1.98)], seg=120, fn=fl(20, .07, .98, 1.95)); k.lathe(ST, [(.47, 1.96), (.56, 1.99), (.58, 2.03), (.54, 2.07), (.6, 2.1)], seg=64)
gad = lambda r, y, a: (r * (1 + .022 * abs(math.cos(a * 14)) * max(0, min(1, (y - 2.12) * 9, (2.55 - y) * 9))), y)                                      # gadrooned bowl
k.lathe(ST, [(.6, 2.1), (.85, 2.16), (1.15, 2.28), (1.4, 2.44), (1.52, 2.58), (1.6, 2.62), (1.62, 2.67), (1.6, 2.72), (1.5, 2.73), (1.44, 2.68), (1.3, 2.6), (.9, 2.5)], seg=140, fn=gad); k.lathe(IC, [(1.42, 2.655), (.2, 2.66)], seg=36); rim(1.55, 2.722, .05, .075, [(.3, 2.2), (2.5, 4.1), (4.3, 6.4)], 0)
k.lathe(ST, [(.42, 2.6), (.4, 2.68), (.32, 2.74), (.29, 2.9), (.27, 3.1), (.3, 3.22), (.38, 3.26), (.38, 3.31), (.34, 3.34)], seg=72, fn=fl(12, .08, 2.76, 3.18))
gad2 = lambda r, y, a: (r * (1 + .022 * abs(math.cos(a * 9)) * max(0, min(1, (y - 3.34) * 12, (3.55 - y) * 12))), y)
k.lathe(ST, [(.34, 3.33), (.55, 3.38), (.76, 3.46), (.88, 3.56), (.94, 3.6), (.95, 3.64), (.93, 3.675), (.86, 3.68), (.76, 3.6), (.5, 3.52)], seg=108, fn=gad2); k.lathe(IC, [(.84, 3.615), (.1, 3.62)], seg=28); rim(.9, 3.668, .035, .05, [(.5, 2.9), (3.2, 5.9)], 0)
def rock(r, y, a): return r * (1 + .1 * math.sin(a * 3 + y * 9) + .07 * math.sin(a * 7 - y * 15) + .04 * math.sin(a * 13 + y * 31)), y + .02 * math.sin(a * 5)
k.lathe(ST, [(.66, 3.55), (.62, 3.68), (.55, 3.78), (.52, 3.9), (.44, 3.98), (.42, 4.06), (.36, 4.105), (0, 4.105)], seg=40, fn=rock)
def ice(R0, y, n, l0, l1, r):
    for i in range(n):
        a = i / n * 2 * PI + rd.uniform(-.08, .08); L = rd.uniform(l0, l1); rr = r * rd.uniform(.7, 1.3); x, z = math.cos(a) * R0, math.sin(a) * R0; ph = rd.random() * 6
        k.tube(IC, [(x + .006 * math.sin(q * 9 + ph), y - L * q, z + .006 * math.cos(q * 8 + ph)) for q in [j / 7 for j in range(8)]], lambda q, rr=rr, ph=ph: max(.0012, rr * (1 - q) ** .8 * (1 + .16 * math.sin(q * 24 + ph))), 7)
ice(.915, 3.63, 26, .12, .62, .022); ice(1.575, 2.66, 46, .1, .75, .026); ice(2.76, .8, 60, .03, .16, .011)
# ================= four baroque dolphins, heads down on the plinth, tails wound up against the shaft =================
k = Kit('Dolphins', root='Dolphins'); BZ = 'Bronze'
spine = [(1.1, 1.06), (1.0, 1.04), (.88, 1.06), (.76, 1.13), (.66, 1.28), (.6, 1.45), (.6, 1.62), (.67, 1.77), (.78, 1.86)]; wid = [.03, .07, .125, .14, .125, .098, .07, .045, .03]
def cr(L, t):                                                                  # Catmull-Rom through a list of tuples
    n = len(L) - 1; x = min(max(t, 0), 1) * n; i = min(int(x), n - 1); f = x - i; p = [Vector((*q, 0)) if not isinstance(q, float) else Vector((q, 0, 0)) for q in (L[max(i - 1, 0)], L[i], L[i + 1], L[min(i + 2, n)])]; return .5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3)
for i in range(4):
    M = R(0, i * PI / 2 + PI / 4)
    def frame(t): c = cr(spine, t); T = (cr(spine, min(1, t + .01)) - cr(spine, max(0, t - .01))).normalized(); return c, T, Vector((-T.y, T.x, 0))
    def skin(u, v):
        c, T, N = frame(v); r = cr(wid, v).x; a = u * 2 * PI; brow = .16 * math.exp(-((v - .2) / .07) ** 2) * max(0, -math.sin(a)) ; b = r * (1 + brow); sc = 1 + .018 * math.sin(v * 90 + 6 * abs(math.cos(a))) * (.3 < v < .92)
        e = 0 if v in (0, 1) else 1; return c + (N * math.sin(a) * b * 1.05 + Vector((0, 0, 1)) * math.cos(a) * b * .92) * sc * e
    k.surf(BZ, skin, 22, 56, M=M)
    c, T, N = frame(.2); up = -N if N.y < 0 else N
    for s in (-1, 1):
        k.sph('Gold', .02, c + up * .062 + Vector((.02, 0, s * .098)), (1, 1, .7), 10, M=M); k.sph(BZ, .034, c + up * .078 + Vector((.0, 0, s * .088)), (1.3, .6, .8), 10, M=M)
        cb, _, _ = frame(.4); root_ = cb + Vector((0, -.02, s * .1))          # pectoral fins
        k.surf(BZ, lambda u, v: root_ + Vector((.05 - .2 * u - .02 * v, (v - .5) * .13 * (1 - u * .75) - .08 * u, s * (.17 * u ** .8 + .012 * math.sin(v * 12) * u))), 6, 8, M=M); k.surf(BZ, lambda u, v: root_ + Vector((.05 - .2 * u - .02 * v, (v - .5) * .13 * (1 - u * .75) - .08 * u, s * (.17 * u ** .8 + .012 * math.sin(v * 12) * u) - .004)), 6, 8, M=M, flip=True)
        k.surf(BZ, lambda u, v: Vector((.755 + .13 * u + .05 * v * u, 1.84 + .17 * u ** 1.2 * (1 - .4 * v) + .012 * math.sin(v * 14) * u, s * (.01 + (.05 + .2 * v) * u))), 7, 9, M=M); k.surf(BZ, lambda u, v: Vector((.757 + .13 * u + .05 * v * u, 1.835 + .17 * u ** 1.2 * (1 - .4 * v) + .012 * math.sin(v * 14) * u, s * (.01 + (.05 + .2 * v) * u))), 7, 9, M=M, flip=True)
    for s in (0, 1): k.surf(BZ, lambda u, v: (lambda f: f[0] + f[2] * (cr(wid, .3 + .4 * u).x * .9 + v * .085 * math.sin(u * PI) ** .7 * (1 + .12 * math.sin(u * 40))) + Vector((0, 0, .004 * (1 - 2 * s) * (1 - v))))(frame(.3 + .4 * u)), 20, 4, M=M, flip=bool(s))
    k.surf(BZ, lambda u, v: (.98 + .07 * math.cos(u * 2 * PI) * (1.1 - v * .25), .9 + .1 * v, .09 * math.sin(u * 2 * PI) * (1.1 - v * .25)), 14, 3, M=M, flip=True)       # wave the snout rests on
    k.box('Stone', (.62, .14, .3), (.86, .86, 0), bev=.025, M=M)
# ================= snow drift (radius 1, height ~.3) =================
for i in range(2):
    k = Kit('Drift%d' % i, root='Drift%d' % i); f = i * 3.1
    def h(u, v, f=f): a = u * 2 * PI; r = v * (1 + .16 * math.sin(a * 2 + f) + .1 * math.sin(a * 5 + f * 2)); x, z = math.cos(a) * r, math.sin(a) * r * .62; e = max(0, 1 - v * v) ** .8; return (x, -.02 + e * (.27 + .07 * math.sin(x * 3.2 + f) + .05 * math.sin(z * 7 + x * 4) + .02 * math.sin(x * 13 + z * 9)), z)
    k.surf('Snow', h, 34, 10, uv=lambda u, v: (math.cos(u * 2 * PI) * v, math.sin(u * 2 * PI) * v), flip=True)
if 'time' in sys.argv: print('built')
build(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/nature.glb'), dist=.7, rays=20, ground=False)
