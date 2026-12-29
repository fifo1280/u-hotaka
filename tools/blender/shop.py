# v11 stall fittings: counters, shelf with goods, door, lamps, menu boards, flag masts, sign rig, garland, small stuff.
# Stall-local three.js coordinates (floor of the stall y = .18, square y = 0, +z = customers).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
reset(); random.seed(5)
for n, a in {'Glass': ('#e6f2f4', 0, .05, .2)}.items(): color(n, *a)
S, SD, CH, BP, IR, RED, WH = 'Steel', 'SteelDark', 'Chrome', 'BlackPlastic', 'Iron', 'Red', 'White'; TM, TD, OAK, TOP = 'Timber', 'TimberDark', 'Wood', 'CounterWood'
ZX = R(PI / 2, 0, 0); XX = R(0, 0, PI / 2)
W, D, EAVE = 6.4, 3.0, 2.62
# ================= back counter: steel cabinets, drawers and fridge doors =================
k = Kit('Back', root='Back'); X0, X1 = -3.1, 3.12
k.box(BP, (X1 - X0, .1, .48), ((X0 + X1) / 2, .235, -1.18), bev=.002)                                  # toe kick
k.box(SD, (X1 - X0, .68, .55), ((X0 + X1) / 2, .615, -1.15), bev=.003)
n = 8; w = (X1 - X0) / n
def handle(x, y, z, L=.3, vert=False):
    a = (0, L / 2, 0) if vert else (L / 2, 0, 0); p = lambda s, d: (x + s * a[0], y + s * a[1], z + d); k.tube(CH, [p(-1, 0), p(-1, .03), p(1, .03), p(1, 0)], .0065, 10)
for i in range(n):
    cx = X0 + (i + .5) * w
    if i in (0, 2, 4, 6):
        for y, h in ((.86, .16), (.67, .2), (.43, .26)): k.box(S, (w - .012, h - .012, .022), (cx, y, -.866), bev=.004, seg=2, grain='x'); handle(cx, y + h * .22, -.856, .34)
    else:
        k.box(S, (w - .012, .63, .022), (cx, .62, -.866), bev=.004, grain='x'); k.box(SD, (w - .13, .5, .004), (cx, .6, -.8545), bev=.0015, grain='x'); handle(cx + (w / 2 - .035) * (1 if i % 4 == 1 else -1), .68, -.856, .36, True)
        for j in range(5): k.box(BP, (.3, .006, .003), (cx, .375 + j * .014, -.8515), bev=0)
# worktop: 4 cm steel with a rolled front edge and an upstand
pr = [(-1.438, .957), (-.846, .957), (-.836, .962), (-.832, .97), (-.832, .982), (-.837, .991), (-.848, .995), (-1.41, .995), (-1.424, .999), (-1.428, 1.01), (-1.428, 1.05), (-1.438, 1.05)]
k.prism('SteelTop', [(-z, y) for z, y in pr][::-1], X1 - X0 + .02, Tr((X0 + X1) / 2, 0, 0) @ R(0, PI / 2, 0), bev=0, grain=1)
# wall rail for the tools, tile trim
k.cyl(CH, .008, .008, 2.36, (-.45, 1.69, -1.4), XX, 14)
for x in (-1.6, .7): k.cyl(CH, .012, .012, .036, (x, 1.69, -1.417), ZX, 14); k.lathe(CH, [(.022, 0), (.022, .004), (.012, .009), (0, .009)], (x, 1.69, -1.43), ZX, 16)
k.box(CH, (W - .3, .022, .014), (0, 1.572, -1.422), bev=.003)
# ================= front counter =================
k = Kit('Front', root='Front')
k.prism(TOP, [(-.89, 1.032), (-1.672, 1.032), (-1.684, 1.038), (-1.69, 1.05), (-1.69, 1.074), (-1.684, 1.085), (-1.672, 1.09), (-.89, 1.09), (-.878, 1.085), (-.872, 1.074), (-.872, 1.05), (-.878, 1.038)][::1], W + .06, Tr(0, 0, 0) @ R(0, PI / 2, 0), bev=0, grain=1)
k.box(TD, (W - .1, .08, .5), (0, .22, 1.27), bev=.004)
k.box(TM, (W - .14, .78, .5), (0, .645, 1.27), bev=.004)
for i in range(8):                                                                                    # inside: framed doors with knobs
    cx = -2.74 + i * .783; k.box(TM, (.76, .72, .02), (cx, .65, 1.012), bev=.004, grain='y')
    for s in (-1, 1): k.box(TD, (.07, .72, .014), (cx + s * .345, .65, 1.0), bev=.003); k.box(TD, (.62, .07, .014), (cx, .65 + s * .325, 1.0), bev=.003)
    k.sph('Brass', .016, (cx + (.3 if i % 2 == 0 else -.3), .78, .982), seg=14); k.cyl('Brass', .008, .012, .016, (cx + (.3 if i % 2 == 0 else -.3), .78, .99), ZX, 12)
# outside: vertical boards, plinth, posts between the fields, X braces, picture frames
i = 0; x = -W / 2 + .01
while x < W / 2 - .02:
    k.box(TM if i % 5 else TD, (.128, .86, .03), (x + .064, .6, 1.545 + (i * 7 % 3) * .0016), bev=.004, grain='y'); x += .1329; i += 1
k.box(TD, (W + .1, .2, .1), (0, .1, 1.58), bev=.008); k.box(TD, (W + .06, .035, .13), (0, .215, 1.578), R(.12), bev=.006)
k.box(TD, (W + .02, .075, .07), (0, .995, 1.585), bev=.008)
for x in (-3.1, -1.86, 1.86, 3.1): k.box(TD, (.09, .72, .055), (x, .6, 1.58), bev=.006, grain='y')
for sx in (-1, 1):
    c = sx * 2.48; L = math.hypot(1.14, .7); a = math.atan2(.7, 1.14)
    k.box(TD, (L, .07, .036), (c, .605, 1.572), R(0, 0, a), bev=.005, grain='x'); k.box(TD, (L, .07, .03), (c, .605, 1.569), R(0, 0, -a), bev=.005, grain='x'); k.lathe('Brass', [(.03, 0), (.03, .006), (.018, .014), (0, .016)], (c, .605, 1.59), ZX, 18)
for i in range(4):
    c = -1.38 + i * .92
    for s in (-1, 1): k.box(TD, (.88, .05, .045), (c, .6 + s * .335, 1.58), bev=.006, grain='x'); k.box(TD, (.05, .72, .045), (c + s * .415, .6, 1.58), bev=.006, grain='y')
# ================= walls: plank cladding, corner posts, headers =================
k = Kit('Walls', root='Walls'); rw = random.Random(3)
def clad(axis, fixed, a0, a1, y0, y1, out):                               # horizontal boards on a wall; out = ±1 outward side
    k.box(TD, (a1 - a0, y1 - y0, .03) if axis == 'x' else (.03, y1 - y0, a1 - a0), ((a0 + a1) / 2, (y0 + y1) / 2, fixed) if axis == 'x' else (fixed, (y0 + y1) / 2, (a0 + a1) / 2), bev=0)
    y = y0; i = 0
    while y < y1 - .02:
        h = min(.155, y1 - y); a = a0
        while a < a1 - .01:
            L = min(rw.uniform(1.5, 2.6), a1 - a); L = a1 - a if a1 - a - L < .5 else L; o = fixed + out * (.026 + rw.uniform(0, .0025)); c = (a + L / 2, y + h / 2)
            k.box(TM if rw.random() > .22 else TD, (L - .004, h - .003, .024) if axis == 'x' else (.024, h - .003, L - .004), (c[0], c[1], o) if axis == 'x' else (o, c[1], c[0]), R(-.035 * out, 0, 0) if axis == 'x' else R(0, 0, .035 * out), bev=.004, seg=1, grain=axis); a += L
        y += h; i += 1
B = D / 2
clad('x', -B, -3.2, 3.2, .18, 2.6, -1); clad('z', 3.2, -1.5, 1.5, .18, 2.6, 1); clad('z', -3.2, -1.5, -.75, .18, 2.6, -1); clad('z', -3.2, .75, 1.5, .18, 2.6, -1); clad('z', -3.2, -.75, .75, 2.11, 2.6, -1)
for x in (-3.2, 3.2):
    for z in (-1.5, 1.5): k.box(TD, (.15, 2.6, .15), (x * .992, 1.3, z * .995 + (.07 if z > 0 else 0)), bev=.012, grain='y')
k.box(TD, (.14, 1.62, .14), (-.45, 1.83, 1.575), bev=.02, grain='y')
for s in (-1, 1): k.box(TD, (.13, 2.0, .06), (-3.205, 1.12, s * .745), bev=.008, grain='y'); k.box(TD, (.02, 2.0, .03), (-3.16, 1.12, s * .705), bev=.003, grain='y')
k.box(TD, (.14, .09, 1.62), (-3.205, 2.11, 0), bev=.01, grain='z'); k.box(TM, (.16, .03, 1.38), (-3.2, .19, 0), bev=.006, grain='z')
for i in range(11): k.box(TM, (.58, .02, 3.0), (-2.9 + i * .58, 2.575, 0), bev=.003, grain='z')            # ceiling boards
for x in (-2.8, -1.4, 0, 1.4, 2.8): k.box(TD, (.08, .05, 2.9), (x, 2.545, 0), bev=.006, grain='z')
k.box(TD, (W + .5, .32, .09), (0, EAVE + .08, B + .32), bev=.012, grain='x'); k.box(TD, (W + .5, .045, .45), (0, EAVE - .06, B + .13), bev=.006, grain='x')
# ================= shelf with goods =================
k = Kit('Shelf', root='Shelf'); SY = 2.135
k.box(TD, (4.62, .032, .27), (.77, 2.119, -1.302), bev=.005, grain='x'); k.box(TD, (4.62, .02, .012), (.77, 2.15, -1.173), bev=.003, grain='x')
for x in (-1.3, -.02, 1.26, 2.8):
    k.box(IR, (.026, .2, .006), (x, 2.01, -1.427), bev=.002); k.box(IR, (.026, .006, .22), (x, 2.1, -1.318), bev=.002); k.tube(IR, [(x, 1.92, -1.426), (x, 1.95, -1.39), (x, 2.0, -1.31), (x, 2.05, -1.245), (x, 2.099, -1.215)], .0075, 10, sub=4)
z0 = -1.3
def jar(x, fill, r=.052, h=.15, lid=RED, z=z0):
    k.lathe(fill, [(0, .006), (r * .93, .006), (r * .95, .012), (r * .95, h * .74), (r * .9, h * .78), (0, h * .79)], (x, SY, z), seg=22)
    k.lathe('Glass', [(0, 0), (r * .9, 0), (r, .008), (r, h * .82), (r * .8, h * .93), (r * .8, h * .96)], (x, SY, z), seg=22); k.lathe(lid, [(r * .84, h * .93), (r * .86, h * .94), (r * .86, h * 1.07), (r * .8, h * 1.1), (0, h * 1.1)], (x, SY, z), seg=22)
    k.lathe('Cream', [(r * 1.012, h * .25), (r * 1.012, h * .6)], (x, SY, z), seg=16, arc=.45, M=Tr(x, 0, z) @ R(0, -.8) @ Tr(-x, 0, -z))
def tin(x, c, r=.06, h=.17, z=z0):
    k.lathe(c, [(0, 0), (r - .003, 0), (r, .003), (r, h - .02)], (x, SY, z), seg=28); k.lathe('Cream', [(r * 1.006, h * .28), (r * 1.006, h * .62)], (x, SY, z), seg=28); k.lathe('Brass', [(r * 1.005, h * .24), (r * 1.018, h * .255), (r * 1.005, h * .27)], (x, SY, z), seg=28)
    k.lathe('Brass', [(r, h - .022), (r + .003, h - .02), (r + .003, h - .002), (r - .004, h + .002), (r * .5, h + .006), (0, h + .006)], (x, SY, z), seg=28)
def sack(x, w, h, d, c='Linen', z=z0):                                                                 # soft filled sack with a tied neck
    def f(u, v):
        a = u * 2 * PI; t = v; e = 1 if t < .72 else (1 - ((t - .72) / .16)) * .72 + .28 if t < .88 else .28 + (t - .88) / .12 * .3
        b = math.sin(min(1, t / .1) * PI / 2) * .2 + .8; q = 4 if t < .6 else 2.4; ca, sa = math.cos(a), math.sin(a); r = (abs(ca) ** q + abs(sa) ** q) ** (-1 / q)
        return (x + ca * r * w / 2 * e * b * (1 + .04 * math.sin(a * 5 + t * 9)), SY + t * h, z + sa * r * d / 2 * e * b * (1 + .05 * math.sin(a * 4 - t * 11)))
    k.surf(c, f, 28, 18, uv=lambda u, v: (u * 2 * (w + d) * 2, v * h * 2), flip=True); k.surf(c, lambda u, v: (x + math.cos(u * 2 * PI) * v * w * .4, SY + .002, z + math.sin(u * 2 * PI) * v * d * .4), 14, 1); k.surf(c, lambda u, v: (x + math.cos(u * 2 * PI) * v * w * .28, SY + h * (.97 + .03 * v), z + math.sin(u * 2 * PI) * v * d * .28), 14, 1, flip=True)
    k.tube('Twine', [(x + math.cos(a) * w * .155, SY + h * .87, z + math.sin(a) * d * .155) for a in [i / 14 * 2 * PI for i in range(14)]], .005, 6, closed=True)
def bottle(x, c, h=.26, r=.032, z=z0):
    k.lathe(c, [(0, 0), (r - .004, 0), (r, .005), (r, h * .58), (r * .8, h * .68), (r * .4, h * .78), (r * .38, h * .93)], (x, SY, z), seg=20); k.lathe(BP, [(r * .44, h * .92), (r * .44, h), (0, h)], (x, SY, z), seg=14); k.lathe('Cream', [(r * 1.015, h * .16), (r * 1.015, h * .46)], (x, SY, z), seg=20)
def carton(x, w, h, d, y=0, z=z0, ry=0):
    M = Tr(x, SY + y + h / 2, z) @ R(0, ry); k.box('Kraft', (w, h, d), bev=.003, M=M); k.box('Tape', (.045, h + .0015, d + .0015), bev=.003, M=M); k.box(RED, (w * .55, h * .3, .001), (0, -.01, d / 2 + .0006), bev=0, M=M)
def cups(x, z=z0, n=8):
    for i in range(n): k.lathe(WH if i % 2 else 'Cream', [(.027, .0 + i * .014), (.038, .1 + i * .014), (.0405, .102 + i * .014), (.0405, .105 + i * .014), (.037, .105 + i * .014)] , (x, SY, z), seg=20)
    k.lathe(WH, [(0, .002), (.027, 0)], (x, SY, z), seg=20)
sack(-1.38, .2, .26, .17); sack(-1.17, .19, .22, .17); tin(-.98, RED); tin(-.84, 'GreenTin'); tin(-.7, RED, .05, .13); jar(-.56, 'Choco'); jar(-.44, 'Nougat'); jar(-.32, 'Choco')
carton(-.1, .24, .17, .19); carton(-.12, .2, .12, .17, .17, ry=.12); carton(.16, .2, .22, .18)
for i, c in enumerate(['Caramel', 'Jam', 'Caramel', 'Vanilla']): bottle(.34 + i * .075, c)
cups(.72); cups(.82, n=11); cups(.92, n=6); sack(1.12, .21, .25, .18, 'Paper'); sack(1.35, .2, .23, .17, 'Paper')
jar(1.54, 'Jam', lid=WH); jar(1.66, 'Jam', lid=WH); jar(1.78, 'Sugar', .056, .17, 'Wood'); jar(1.91, 'Nuts', .056, .17, 'Wood'); jar(2.04, 'Nougat', .056, .17, 'Wood')
carton(2.27, .26, .2, .2); tin(2.5, 'GreenTin', .055, .15); tin(2.63, RED); tin(2.77, 'Brass', .05, .19); sack(2.95, .18, .2, .16)
# ================= hanging tools (origin = the hook over the rail) =================
def hook(q): q.tube(CH, [(0, -.03, 0), (0, -.012, -.011), (0, .004, -.0125), (0, .0125, -.004), (0, .009, .008), (0, .0, .012)], .0022, 8, sub=3)
q = Kit('Tool0', root='Tool0'); hook(q); q.tube(CH, [(0, -.028, 0), (0, -.18, .004), (0, -.29, .012), (0, -.31, .02)], .0036, 10, sub=3); q.lathe(S, [(0, -.044), (.022, -.041), (.037, -.028), (.0445, 0), (.0455, .001), (.043, .001), (.036, -.025), (.02, -.038), (0, -.041)], (0, -.31, .055), R(.12), 28)
q = Kit('Tool1', root='Tool1'); hook(q); q.lathe(OAK, [(0, -.03), (.007, -.034), (.0095, -.06), (.008, -.11), (.0098, -.145), (.005, -.155)][::-1], seg=16); q.box(CH, (.012, .06, .002), (0, -.18, 0), bev=.0008); q.prism(S, rrect(.074, .1, .012), .0018, Tr(0, -.255, 0), bev=.0005)
for i in range(4): q.box(BP, (.005, .055, .0022), (-.021 + i * .014, -.255, 0), bev=.0005)
q = Kit('Tool2', root='Tool2'); hook(q); q.tube(CH, [(-.012, -.05, 0), (-.006, -.032, 0), (.006, -.032, 0), (.012, -.05, 0)], .003, 8, sub=3)
for s in (-1, 1): q.box(S, (.0022, .2, .015), (s * .0165, -.145, 0), R(0, 0, s * .045), bev=.0008); q.prism(S, rrect(.024, .06, .01), .002, Tr(s * .0225, -.268, 0) @ R(0, PI / 2), bev=.0006)
q = Kit('Tool3', root='Tool3'); hook(q); q.lathe(OAK, [(.005, -.15), (.0085, -.14), (.0075, -.09), (.009, -.05), (.006, -.034), (0, -.03)], seg=16); q.lathe(CH, [(.0065, -.17), (.0065, -.148)], seg=14)
for i in range(6):
    a = i / 6 * PI; q.tube(CH, [(math.cos(a) * r, y, math.sin(a) * r) for r, y in [(.005, -.165), (.014, -.2), (.03, -.25), (.028, -.285), (0, -.302), (-.028, -.285), (-.03, -.25), (-.014, -.2), (-.005, -.165)]], .0012, 6, sub=3)
q = Kit('Tool4', root='Tool4'); hook(q); q.lathe(OAK, [(.005, -.14), (.0085, -.13), (.0075, -.09), (.009, -.05), (.006, -.034), (0, -.03)], seg=16); q.tube(CH, [(0, -.138, 0), (0, -.175, 0)], .003, 8); q.tube(CH, [(.056 * math.cos(a), -.23 + .056 * math.sin(a), 0) for a in [i / 28 * 2 * PI for i in range(28)]], .0032, 8, closed=True)
for i in range(-5, 6):
    c = i * .0098; h = math.sqrt(max(0, .055 ** 2 - c * c)); b = .012 * (1 - (c / .056) ** 2); q.tube(CH, [(c, -.23 + h, 0), (c, -.23, -b), (c, -.23 - h, 0)], .0009, 5, sub=3); q.tube(CH, [(-h, -.23 + c, 0), (0, -.23 + c, -b), (h, -.23 + c, 0)], .0009, 5, sub=3)
q = Kit('Tool5', root='Tool5')                                                                          # tea towel folded over the rail
def tw(front, y0, y1, red=False):
    L = lambda u, v: ((u - .5) * .2, y0 + (y1 - y0) * v, (.013 if front else -.013) + (.006 * math.sin(u * 14 + 1) + .004 * math.sin(u * 27)) * min(1, (1 - (y0 + (y1 - y0) * v + .28) / .28) + .15) * (1 if front else .5) + (.0008 if red else 0)); return L
q.surf('Linen2', tw(True, .002, -.28), 28, 10, flip=True); q.surf('Linen2', tw(False, .002, -.23), 28, 8); q.surf('Linen2', lambda u, v: ((u - .5) * .2, .002 + .012 * math.sin(v * PI), -.013 + .026 * v), 10, 6, flip=True)
for i in range(3): q.surf(RED, tw(True, -.2 - i * .022, -.21 - i * .022, True), 28, 1, flip=True)
# ================= door (origin = hinge, the leaf runs towards −z) =================
q = Kit('Door', root='Door')
for i in range(9): q.box(TM, (.034, 2.0, .1545), (0, 1.02, -.09 - i * .1525), bev=.005, grain='y')
for s in (-1, 1):
    for y in (.3, 1.18): q.box(TD, (.02, .13, 1.32), (s * .026, y, -.7), bev=.005, grain='z')
    q.box(TD, (.018, .13, 1.4), (s * .0255, .74, -.7), R(.565 if s > 0 else -.565), bev=.004, grain='z')
    for z in (-.46, -.94): q.box(TD, (.02, .62, .05), (s * .026, 1.62, z), bev=.004, grain='y')
    for y in (1.335, 1.905): q.box(TD, (.02, .05, .53), (s * .026, y, -.7), bev=.004, grain='z')
    q.box(TD, (.012, .53, .024), (s * .024, 1.62, -.7), bev=.003); q.box(TD, (.012, .024, .44), (s * .024, 1.62, -.7), bev=.003)
    q.lathe('Brass', [(.024, 0), (.024, .004), (.016, .01), (0, .01)], (s * .017, 1.0, -1.31), XX if s < 0 else R(0, 0, -PI / 2), 18); q.tube('Brass', [(s * .02, 1.0, -1.31), (s * .055, 1.0, -1.31), (s * .058, 1.0, -1.295), (s * .058, .998, -1.2)], .0085, 12, sub=2)
    for y in (.3, 1.18): q.prism(IR, [(-.02, -.024), (.02, -.03), (.5, -.012), (.54, -.024), (.58, 0), (.54, .024), (.5, .012), (.02, .03), (-.02, .024)], .005, Tr(s * .0385, y, -.02) @ R(0, PI / 2, 0), bev=.001)
q.box('WarmGlass', (.036, .52, .43), (0, 1.62, -.7), bev=0)
for y in (.3, 1.18): q.cyl(IR, .012, .012, .09, (-.036, y, 0), seg=14)
# ================= pendant lamp (origin = ceiling) =================
q = Kit('Pendant', root='Pendant'); q.lathe(BP, [(.04, 0), (.038, -.018), (.012, -.026), (0, -.026)][::-1], seg=22); q.cyl(BP, .0032, .0032, .24, (0, -.145, 0), seg=8, bev=0)
q.lathe('Brass', [(.02, -.32), (.02, -.275), (.012, -.262), (0, -.262)], seg=20); q.lathe('GreenEnamel', [(.12, -.395), (.118, -.388), (.095, -.35), (.05, -.318), (.022, -.31), (.018, -.296), (0, -.296)], seg=36); q.lathe(WH, [(.022, -.313), (.049, -.321), (.093, -.353), (.1165, -.39), (.12, -.395)], seg=36)
# ================= menu board on its own stand (origin = ground, face +z) =================
q = Kit('Board', root='Board')
for s in (-1, 1):
    q.box(TD, (.055, 2.26, .055), (s * .385, 1.17, 0), bev=.007, grain='y'); q.box(TD, (.075, .06, .46), (s * .385, .03, -.03), bev=.008, grain='z'); q.box(TD, (.04, .5, .04), (s * .385, .26, -.13), R(.5), bev=.005, grain='y'); q.sph('Brass', .03, (s * .385, 2.325, 0), seg=16)
q.box(TD, (.72, .05, .035), (0, .42, 0), bev=.006); q.box(TM, (.72, 1.0, .02), (0, 1.72, -.008), bev=.003, grain='y')
for y in (1.2, 2.24): q.box(TD, (.72, .05, .05), (0, y, 0), bev=.006)
q.prism(TD, [(-.44, 0), (.44, 0), (.44, .03), (0, .16), (-.44, .03)], .05, Tr(0, 2.262, 0), bev=.005); q.tube('Snow', [(-.44, 2.302, 0), (-.2, 2.372, 0), (0, 2.432, 0), (.2, 2.372, 0), (.44, 2.302, 0)], lambda t: .034, 12, sub=3)
# ================= flag mast (origin = ground) =================
q = Kit('Mast', root='Mast'); q.lathe(IR, [(.24, 0), (.24, .03), (.22, .05), (.07, .075), (.055, .12), (.034, .16)], seg=28); q.lathe('SteelDark', [(.03, .1), (.028, 2.5), (.024, 4.62)], seg=18); q.sph('Brass', .045, (0, 4.655, 0), seg=20)
for y in (4.54, 3.24, 3.9): q.lathe('Brass', [(.026, y - .012), (.031, y - .008), (.031, y + .008), (.026, y + .012)], seg=18)
# ================= steel frame that carries the neon sign and the name board =================
q = Kit('SignRig', root='SignRig')
for x in (-.95, .75):
    q.box(SD, (.05, 1.5, .05), (x, 3.72, 1.27), bev=.005); q.box(SD, (.04, .04, 1.02), (x, 3.86, .82), R(.62), bev=.004); q.box(IR, (.14, .012, .14), (x, 3.075, 1.27), R(.34), bev=.002); q.box(IR, (.12, .012, .12), (x, 3.43, .38), R(.34), bev=.002)
for y in (3.62, 4.3): q.box(SD, (2.5, .035, .035), (-.1, y, 1.31), bev=.004)
q.prism(TD, rrect(2.2, .4, .05), .05, Tr(-.1, 3.2, 1.385), bev=.008); q.box(SD, (1.75, .04, .03), (-.1, 3.2, 1.345), bev=.003)
# ================= garland along the fascia with baubles =================
q = Kit('Garland', root='Garland'); P = lambda t: Vector((-3.3 + t * 6.6, 2.5 - abs(math.sin(t * PI * 4)) * .12, 1.905)); rd = random.Random(8)
q.tube('Pine', [P(i / 80) for i in range(81)], .035, 8)
for i in range(2100):
    c = P(rd.random()); a = rd.random() * 2 * PI; l = rd.uniform(.07, .13); d = Vector((rd.uniform(-.7, .7), math.cos(a), math.sin(a) * .8 + .1)).normalized(); s_ = d.cross(Vector((rd.random(), rd.random(), rd.random()))).normalized() * .0065; e = c + d * l
    if e.z < 1.872: continue
    q._add('Pine' if i % 3 else 'PineLight', [c - s_, c + s_, e + s_ * .3, e - s_ * .3], [(0, 1, 2, 3)], [[(0, 0), (.02, 0), (.02, .1), (0, .1)]], smooth=False)
for i in range(34):
    c = P((i + .5) / 34); r = .036 + (i * 7 % 3) * .008; y = -.075 - (i * 5 % 3) * .018; o = c + Vector((0, y - r, .045)); m = ['BaubleRed', 'BaubleGold', 'BaubleWine', 'BaubleGold2'][i % 4]
    q.sph(m, r, o, seg=20); q.lathe('Brass', [(.011, r - .003), (.011, r + .009), (0, r + .011)], o, seg=10); q.tube('Brass', [o + Vector((0, r + .008, 0)), c + Vector((0, -.02, .02))], .0016, 5)
for x in (-3.3, -.05, 3.3):                                                                              # bows
    c = Vector((x, 2.47, 1.95))
    for s in (-1, 1): q.tube(RED, [c, c + Vector((s * .05, .045, .012)), c + Vector((s * .105, .03, .01)), c + Vector((s * .1, -.022, .012)), c + Vector((s * .04, -.018, .012)), c], .013, 8, sub=3); q.tube(RED, [c, c + Vector((s * .03, -.07, .016)), c + Vector((s * .055, -.15, .012))], lambda t: .013 - .004 * t, 8, sub=3)
    q.sph(RED, .022, c + Vector((0, 0, .012)), seg=12)
# ================= small stuff =================
q = Kit('Small', root='Small')
# paper towel holder on the left wall
for z in (-1.2, -.9): q.box(CH, (.1, .03, .008), (-3.075, 1.5, z), bev=.002)
q.cyl(CH, .008, .008, .31, (-3.04, 1.5, -1.05), ZX, 12); q.lathe('Paper', [(.0075, -.13), (.06, -.13), (.06, .13), (.0075, .13), (.0075, -.13)], (-3.04, 1.5, -1.05), ZX, 36); q.surf('Paper', lambda u, v: (-2.98 + .003 * math.sin(v * 7) - .002 * v, 1.5 - v * .2, -1.05 + (u - .5) * .255), 8, 10); q.surf('Paper', lambda u, v: (-2.981 + .003 * math.sin(v * 7) - .002 * v, 1.5 - v * .2, -1.05 + (u - .5) * .255), 8, 10, flip=True)
for z in (-1.2, -.9): q.box(CH, (.006, .07, .03), (-3.122, 1.5, z), bev=.001)
# fire extinguisher standing in a floor bracket
ex, ez = 3.0, -.68; q.lathe('Red', [(0, .19), (.055, .19), (.062, .198), (.062, .5), (.056, .54), (.036, .57), (.02, .578), (.02, .595)], (ex, 0, ez), seg=32); q.lathe(BP, [(.066, .18), (.066, .205), (.063, .207)], (ex, 0, ez), seg=28); q.lathe('Brass', [(.022, .59), (.022, .615), (.014, .62), (.014, .64), (0, .64)], (ex, 0, ez), seg=16)
q.box(BP, (.02, .012, .1), (ex, .642, ez + .03), R(-.12), bev=.003); q.box(BP, (.02, .01, .11), (ex, .668, ez + .035), R(-.3), bev=.003); q.tube(BP, [(ex, .625, ez), (ex - .04, .62, ez + .01), (ex - .075, .55, ez + .02), (ex - .078, .42, ez + .02), (ex - .07, .34, ez + .015)], .008, 10, sub=4); q.lathe(BP, [(.008, 0), (.012, .004), (.018, .06), (0, .06)], (ex - .07, .345, ez + .015), R(PI, 0, 0), 14); q.lathe(WH, [(.0625, .32), (.0625, .44)], (ex, 0, ez), seg=16, arc=.3, M=Tr(ex, 0, ez) @ R(0, -.9) @ Tr(-ex, 0, -ez))
# cutting board for the scissors
q.prism(OAK, rrect(.24, .13, .018), .014, Tr(-2.36, 1.002, -.925) @ R(PI / 2), bev=.003)
# napkin dispenser + tip jar on the front counter
nx, nz = 1.06, 1.42; q.box(SD, (.15, .012, .11), (nx, 1.096, nz), bev=.003)
for s in (-1, 1): q.box(S, (.15, .1, .003), (nx, 1.15, nz + s * .045), bev=.001)
q.box(S, (.003, .1, .09), (nx - .073, 1.15, nz), bev=.001)
for i in range(16): q.box('Paper', (.13, .108 + (i * 3 % 4) * .0015, .0036), (nx + .002, 1.157, nz - .036 + i * .0048), bev=.0008, seg=1)
tx, tz = 1.29, 1.4; q.lathe('Glass', [(0, 1.09), (.042, 1.09), (.046, 1.096), (.046, 1.19), (.04, 1.2), (.042, 1.208)], (tx, 0, tz), seg=28)
for i in range(26): a = i * 2.4; r = .032 * math.sqrt((i % 9) / 9); q.cyl(['Brass', 'CoinCopper', CH][i % 3], .0115, .0115, .0022, (tx + math.cos(a) * r, 1.0975 + (i // 9) * .0045 + (i % 9) * .0004, tz + math.sin(a) * r), R(.12 * math.sin(i), 0, .1 * math.cos(i * 2)), 12, bev=0)
q.box('NoteBlue', (.05, .001, .06), (tx, 1.145, tz), R(1.2, .4, .3), bev=0)
# poster frame on the right wall
for y in (1.13, 2.17): q.box(TD, (.02, .04, .64), (3.123, y, .2), bev=.004, grain='z')
for z in (-.1, .5): q.box(TD, (.02, 1.08, .04), (3.123, 1.65, z), bev=.004, grain='y')
build(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/shop.glb'), dist=.3, ground=False)
