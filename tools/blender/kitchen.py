# v11 kitchen: every machine and tool on the back counter + the till. Station-local three.js coords, y = 0 is the worktop.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
reset()
for n, a in {'Steel': ('#d4d8dc', .9, .34), 'SteelDark': ('#8b9097', .9, .42), 'Chrome': ('#eef1f4', 1, .14), 'BlackPlastic': ('#17181a', 0, .42), 'Rubber': ('#101011', 0, .92), 'Panel': ('#1b1d21', .3, .38), 'Iron': ('#232326', .6, .5),
             'Red': ('#b3202c', 0, .42), 'Cream': ('#f3ead6', 0, .5), 'Wood': ('#a8764a', 0, .6), 'White': ('#f4f2ec', 0, .45), 'Kraft': ('#c79a62', 0, .85), 'Paper': ('#f7f1e3', 0, .8), 'Glass': ('#e6f2f4', 0, .05, .2), 'Choco': ('#3b1a0c', 0, .2),
             'Brass': ('#c79a4a', .95, .28), 'Orange': ('#e88a2c', 0, .5), 'VatInside': ('#3a3b3e', .8, .45), 'Ceramic': ('#b3202c', 0, .22), 'CeramicIn': ('#f7f1e6', 0, .25), 'Glow': ('#ffd9a0', 0, .4), 'Batter': ('#f0d594', 0, .45), 'Sugar': ('#f3e2c8', 0, .9), 'Green': ('#2f7a4a', 0, .5)}.items(): color(n, *a)
S, SD, CH, BP, RB, PN, IR, RED, W, WH = 'Steel', 'SteelDark', 'Chrome', 'BlackPlastic', 'Rubber', 'Panel', 'Iron', 'Red', 'Wood', 'White'
def feet(k, xs, zs, r=.016, h=.014):
    for x in xs:
        for z in zs: k.cyl(RB, r * 1.12, r, h, (x, h / 2, z), seg=14)
ZX = R(PI / 2, 0, 0); XX = R(0, 0, PI / 2)          # local y → z axis / x axis

# ================= churros press =================
k = Kit('Press')
k.prism(S, rrect(.34, .3, .035), .016, Tr(0, .022, .01) @ R(PI / 2), bev=.003); feet(k, (-.14, .14), (-.11, .13))
k.prism(SD, rrect(.3, .26, .028), .004, Tr(0, .031, .01) @ R(PI / 2), bev=.0015)
for x in (-.112, .112):
    k.cyl(CH, .0115, .0115, .66, (x, .36, .02), seg=18); k.lathe(S, [(.026, .03), (.026, .042), (.018, .05), (.0125, .066)], (x, 0, .02), seg=20)
k.lathe(S, [(.012, .165), (.03, .172), (.062, .204), (.072, .218), (.072, .482), (.079, .486), (.08, .497), (.075, .5), (.069, .497), (.067, .488), (.067, .24), (0, .236)], (0, 0, .02), seg=40)
for y in (.236, .468): k.lathe(CH, [(.0725, y - .008), (.0765, y - .006), (.0765, y + .006), (.0725, y + .008)], (0, 0, .02), seg=40)
for y in (.262, .442):                                   # collars that carry the tank on the two columns
    for sx in (-1, 1): k.box(S, (.034, .02, .03), (sx * .091, y, .02), bev=.004); k.cyl(CH, .02, .02, .026, (sx * .112, y, .02), seg=18); k.cyl(BP, .006, .006, .02, (sx * .112, y, .044), ZX, 10)
k.box(RED, (.062, .05, .004), (0, .36, .0925), bev=.0015); k.box('Cream', (.046, .006, .002), (0, .37, .0948), bev=0); k.box('Cream', (.034, .004, .002), (0, .358, .0948), bev=0)
k.tube(CH, [(0, .19, .02), (0, .163, .026), (0, .15, .05), (0, .15, .09)], .024, 18, sub=5); k.lathe(S, [(.024, 0), (.034, .002), (.034, .02), (.029, .026), (.029, .036), (.024, .038), (.019, .03), (0, .03)], (0, .15, .088), ZX, 28)
for i in range(10): a = i / 10 * 2 * PI; k.cyl(CH, .0032, .0032, .02, (.0345 * math.cos(a), .15 + .0345 * math.sin(a), .099), ZX, 6)
st = [(.0145 * (1 if i % 2 == 0 else .62) * math.cos(i / 16 * 2 * PI), .0145 * (1 if i % 2 == 0 else .62) * math.sin(i / 16 * 2 * PI)) for i in range(16)]; k.prism(BP, st, .003, Tr(0, .15, .1205), bev=0)
k.prism(S, rrect(.27, .085, .016), .088, Tr(0, .66, .02), bev=.003); k.prism(RED, rrect(.17, .05, .01), .004, Tr(0, .66, .066), bev=.0015)
for sx in (-1, 1):
    k.lathe(CH, [(.02, .7), (.02, .712), (.013, .722), (0, .724)], (sx * .112, 0, .02), seg=18)
    for y in (.632, .688): k.cyl(CH, .005, .005, .006, (sx * .1, y, .067), ZX, 8)
k.lathe(CH, [(.024, .7), (.024, .71), (.016, .716)], (0, 0, .02), seg=18); k.lathe(CH, [(.016, .604), (.024, .61), (.024, .62)], (0, 0, .02), seg=18)
r = Kit('Rack', (0, .66, .02), k, True)
r.box(CH, (.019, .6, .013), (0, .82, .013), bev=.001)
for i in range(34): r.box(CH, (.019, .0085, .008), (0, .56 + i * .0165, .0225), bev=.0015, seg=1)
r.lathe(S, [(.0, .505), (.064, .505), (.066, .509), (.066, .522), (.03, .526), (.014, .545), (.009, .56), (0, .56)], (0, 0, .02), seg=36); r.cyl(RED, .014, .012, .02, (0, 1.128, .02), seg=16)
c = Kit('Crank', (-.135, .66, .02), k, True)
c.cyl(CH, .013, .013, .05, (-.15, .66, .02), XX, 16); c.cyl(S, .026, .026, .016, (-.172, .66, .02), XX, 24); c.cyl(CH, .008, .006, .008, (-.184, .66, .02), XX, 12)
for a in (0, 2 * PI / 3, 4 * PI / 3):
    M = Tr(-.172, .66, .02) @ R(a, 0, 0); c.cyl(CH, .0068, .0055, .12, (0, .075, 0), seg=12, M=M); c.sph(BP, .0165, (0, .142, 0), seg=16, M=M)

# ================= fryer =================
k = Kit('Fryer')
k.prism(S, rrect(.64, .5, .03), .2, Tr(0, .125, 0) @ R(PI / 2), bev=.004); k.prism(SD, rrect(.625, .485, .028), .02, Tr(0, .022, 0) @ R(PI / 2), bev=.002); feet(k, (-.27, .27), (-.2, .2), .02, .013)
def rim(y, w, d, t, h, m):                                 # square frame with rounded corners, open in the middle
    a, b = rrect(w, d, .03), rrect(w - 2 * t, d - 2 * t, .02); V = [(x, y - h / 2, z) for x, z in a] + [(x, y + h / 2, z) for x, z in a] + [(x, y + h / 2, z) for x, z in b] + [(x, y - h / 2, z) for x, z in b]; n = len(a); F = []; U = []
    for q in range(4):
        for i in range(n): j = (i + 1) % n; p = (q + 1) % 4; F.append([q * n + i, p * n + i, p * n + j, q * n + j]); U.append([(V[t][0] + q, V[t][2] + V[t][1]) for t in F[-1]])
    k._add(m, V, F, U, smooth=False)
rim(.235, .66, .52, .035, .02, S); rim(.255, .67, .53, .042, .022, CH); rim(.238, .592, .452, .006, .06, 'VatInside')
k.surf('VatInside', lambda u, v: (-.292 + u * .584, .224, -.222 + v * .444), 1, 1, flip=True)
for sx in (-1, 1): k.tube(CH, [(sx * .318, .15, -.07), (sx * .345, .15, -.07), (sx * .35, .15, -.055), (sx * .35, .15, .055), (sx * .345, .15, .07), (sx * .318, .15, .07)], .007, 10)
k.prism(PN, rrect(.54, .1, .012), .008, Tr(0, .165, .2525), bev=.0015)
for y in (.113, .217): k.box(CH, (.55, .005, .008), (0, y, .253), bev=.002)
for i in range(12): k.box(BP, (.028, .004, .003), (-.2 + i * .036, .073, .25), bev=.0008)
k.cyl(CH, .012, .012, .04, (.25, .07, .268), ZX, 14); k.cyl(CH, .016, .016, .012, (.25, .07, .25), ZX, 16); k.box(RED, (.055, .011, .009), (.268, .07, .29), bev=.004)
k.prism(S, rrect(.66, .25, .022), .014, Tr(0, .375, -.2625), bev=.003); k.box(SD, (.6, .004, .003), (0, .45, -.2545), bev=0)
for sx in (-1, 1): k.box(CH, (.034, .04, .05), (sx * .1, .345, -.232), bev=.005); k.box(BP, (.02, .012, .006), (sx * .1, .345, -.205), bev=.002)
k.prism(RED, rrect(.26, .034, .006), .003, Tr(0, .415, -.2545), bev=.001)
b = Kit('Basket', (0, .38, .02), k, True); X0, X1, Z0, Z1 = -.17, .17, -.12, .16; Y1, Y0 = .38, .318; wr = CH
b.tube(wr, [(X0, Y1, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X0, Y1, Z1)], .0036, 8, closed=True)
for y in (.359, .338): b.tube(wr, [(X0, y, Z0), (X1, y, Z0), (X1, y, Z1), (X0, y, Z1)], .0016, 5, closed=True)
for i in range(18): x = X0 + .01 + i * (X1 - X0 - .02) / 17; b.tube(wr, [(x, Y1, Z0), (x, Y0, Z0 + .006), (x, Y0, Z1 - .006), (x, Y1, Z1)], .0014, 5)
for i in range(14): z = Z0 + .01 + i * (Z1 - Z0 - .02) / 13; b.tube(wr, [(X0, Y1, z), (X0 + .006, Y0 + .002, z), (X1 - .006, Y0 + .002, z), (X1, Y1, z)], .0014, 5)
for sx in (-1, 1):
    b.tube(wr, [(sx * .1, .378, Z0), (sx * .1, .378, -.19), (sx * .1, .37, -.199), (sx * .1, .27, -.199)], .005, 10); b.tube(wr, [(sx * .1, .378, -.19), (sx * .1, .43, -.199)], .005, 10)
    b.tube(wr, [(sx * .045, Y1, Z1), (sx * .03, .392, .2), (sx * .012, .415, .29)], .0042, 8, sub=3)
b.tube(BP, [(0, .413, .28), (0, .424, .325), (0, .433, .39)], lambda t: .0125 + .003 * math.sin(t * PI), 16, sub=4); b.lathe(CH, [(.015, 0), (.0155, .006), (.014, .01)], (0, .411, .277), R(1.33), 16)

# ================= sugar tray + shaker =================
k = Kit('Sugar')
def pan_tray(k, m, w, d, h, y, t=.003, fl=.012, r=.03):   # gastronorm tray: rolled rim, sloped walls, open top
    A = [(rrect(w - 2 * fl, d - 2 * fl, r), 0), (rrect(w - fl * .5, d - fl * .5, r), h - .004), (rrect(w + .02, d + .02, r + .01), h - .002), (rrect(w + .02, d + .02, r + .01), h), (rrect(w - fl * .5 - t, d - fl * .5 - t, r), h), (rrect(w - 2 * fl - t, d - 2 * fl - t, r), t)]
    n = len(A[0][0]); V = [(x, y + yy, z) for q, yy in A for x, z in q]; F = []; U = []
    for q in range(5):
        for i in range(n): j = (i + 1) % n; F.append([q * n + i, (q + 1) * n + i, (q + 1) * n + j, q * n + j]); U.append([((V[a][0] + V[a][2]), V[a][1] + q * .1) for a in F[-1]])
    F.append(list(range(n))); U.append([(V[a][0], V[a][2]) for a in F[-1]]); F.append([5 * n + i for i in range(n)][::-1]); U.append([(V[a][0], V[a][2]) for a in F[-1]])
    k._add(m, V, F, U)
feet(k, (-.17, .17), (-.11, .11), .014, .01); pan_tray(k, S, .42, .3, .07, .01)
def heap(u, v):
    x, z = -.196 + u * .392, -.136 + v * .272; e = min(1, min(u, 1 - u) * 9, min(v, 1 - v) * 7); return (x, .062 + .010 * e * (1 + .5 * math.sin(x * 23 + 1) * math.cos(z * 31)) + .002 * math.sin(x * 90 + z * 70), z)
k.surf('Sugar', heap, 34, 24, lambda u, v: (u * 1.4, v), flip=True)
s = Kit('Shaker', (-.29, 0, .06), k, True)
s.lathe('Glass', [(0, .003), (.03, .003), (.034, .008), (.034, .084), (.031, .092)], (-.29, 0, .06), seg=28); s.lathe('Sugar', [(0, .006), (.03, .006), (.0315, .01), (.0315, .066), (0, .069)], (-.29, 0, .06), seg=24)
s.lathe(CH, [(.0335, .084), (.0355, .088), (.0355, .112), (.03, .124), (.016, .131), (0, .132)], (-.29, 0, .06), seg=28)
for i in range(9): a = i * 2.4; q = .004 + .0072 * i ** .5 * .7; s.cyl(BP, .0016, .0016, .002, (-.29 + q * math.cos(a), .1315 - q * .18, .06 + q * math.sin(a)), seg=6)
s.lathe(RED, [(.0345, .03), (.0347, .031), (.0347, .062), (.0345, .063)], (-.29, 0, .06), seg=28)
t = Kit('Scoop', (.12, .07, -.06), k, True); M = Tr(.12, .078, -.06) @ R(0, .5, .16)
t.surf(CH, lambda u, v: (-.03 + .055 * u, .013 * (1 - math.cos((v - .5) * 2.4)) * 1.2 - .004, .024 * math.sin((v - .5) * 2.4) * (.55 + .45 * u ** .5)), 8, 10, M=M @ Tr(-.02, .004, 0)); t.surf(CH, lambda u, v: (-.03 + .055 * u, .013 * (1 - math.cos((v - .5) * 2.4)) * 1.2 - .0052, .024 * math.sin((v - .5) * 2.4) * (.55 + .45 * u ** .5)), 8, 10, M=M @ Tr(-.02, .004, 0), flip=True)
t.tube(W, [(-.052, .001, 0), (-.09, .01, 0), (-.13, .016, 0)], lambda q: .0055 + .0015 * q, 12, sub=3, M=M)

# ================= cones + dips =================
def spatula_jug(k, m, x, z, r=.036, h=.085, band=RED, fill='Choco'):
    def fn(rr, y, a):                                      # spout towards −x (a = −90°)
        d = math.atan2(math.sin(a + PI / 2), math.cos(a + PI / 2)); f = math.exp(-(d / .36) ** 2) * max(0, (y - h * .62) / (h * .38)) ** 1.6; return rr + .016 * f, y + .006 * f
    k.lathe(m, [(0, 0), (r * .92, 0), (r, .004), (r * 1.03, h * .35), (r * .93, h * .72), (r * .98, h), (r * .95, h + .0012), (r * .9, h * .98), (r * .87, h * .72), (r * .95, h * .35), (r * .92, .006), (0, .006)], (x, 0, z), seg=36, fn=fn)
    k.tube(m, [(x + r * .95, h * .86, z), (x + r + .02, h * .9, z), (x + r + .03, h * .7, z), (x + r + .025, h * .4, z), (x + r * .99, h * .24, z)], .0042, 10, sub=4)
    k.lathe(band, [(r * 1.03, h * .2), (r * 1.045, h * .22), (r * 1.045, h * .42), (r * 1.025, h * .44)], (x, 0, z), seg=36)
k = Kit('Cone')
k.box(W, (.35, .012, .11), (-.185, .097, -.07), bev=.004)
for x in (-.352, -.018): k.box(W, (.014, .096, .1), (x, .048, -.07), bev=.003, grain='y')
k.box(W, (.32, .01, .1), (-.185, .005, -.07), bev=.003)
for i in range(3): k.lathe(BP, [(.031, .1031), (.034, .1036), (.034, .1042), (.0265, .1042)], (-.29 + i * .105, 0, -.07), seg=28)
k.prism(S, rrect(.34, .25, .02), .006, Tr(.135, .003, -.045) @ R(PI / 2), bev=.0015)
k.lathe(CH, [(.045, .0), (.05, .002), (.05, .006), (.044, .008), (0, .008)], (-.05, 0, .13), seg=32)     # the holder where the cone is dipped and glazed
for a in (.5, .5 + 2 * PI / 3, .5 + 4 * PI / 3): k.tube(CH, [(-.05 + .042 * math.cos(a), .006, .13 + .042 * math.sin(a)), (-.05 + .036 * math.cos(a), .05, .13 + .036 * math.sin(a)), (-.05 + .0315 * math.cos(a), .1, .13 + .0315 * math.sin(a))], .0024, 8, sub=3)
k.tube(CH, [(-.05 + .031 * math.cos(i / 24 * 2 * PI), .1, .13 + .031 * math.sin(i / 24 * 2 * PI)) for i in range(24)], .003, 8, closed=True)
DIPS = [(.045, -.115), (.15, -.115), (.255, -.115), (.095, -.005), (.21, -.005)]
for i, (x, z) in enumerate(DIPS): q = Kit(f'Dip{i}', (x, .006, z), k, True); q._M = 1; spatula_jug(q, S, 0, 0); [setattr(v, 'co', v.co + Vector((x, .006, z))) for v in q.bm.verts]

# ================= poffertjes pan =================
k = Kit('Pan'); HOL = [((s - 1) * .165 + (c - 1) * .041, -.105 + r * .07) for s in range(3) for r in range(4) for c in range(3)]
k.prism(S, rrect(.6, .44, .028), .1, Tr(0, .064, 0) @ R(PI / 2), bev=.004); feet(k, (-.25, .25), (-.17, .17), .018, .014); k.prism(SD, rrect(.56, .4, .02), .014, Tr(0, .12, 0) @ R(PI / 2), bev=.001)
k.prism(PN, rrect(.54, .062, .01), .006, Tr(0, .078, .2215), bev=.0015)
for i in range(11): k.box(BP, (.03, .005, .003), (-.2 + i * .04, .031, .2205), bev=.001)
def plate(u, v):
    x, z = -.268 + u * .536, -.198 + v * .396; y = .164
    for hx, hz in HOL:
        d = math.hypot(x - hx, z - hz)
        if d < .0205: y = min(y, .164 - .0115 * math.sqrt(max(0, 1 - (d / .0205) ** 2)) ** 1.2)
    for rx in (-.0825, .0825): y += .004 * max(0, 1 - abs(x - rx) / .006)
    return (x, y, z)
k.surf(IR, plate, 88, 64, lambda u, v: (u * .54, v * .4), flip=True)
k.box(IR, (.55, .028, .012), (0, .152, -.202), bev=.004); k.box(IR, (.55, .028, .012), (0, .152, .202), bev=.004)
for sx in (-1, 1): k.box(IR, (.012, .028, .404), (sx * .272, .152, 0), bev=.004); k.box(IR, (.026, .014, .05), (sx * .288, .154, 0), bev=.004); k.tube(W, [(sx * .3, .154, 0), (sx * .32, .154, 0), (sx * .375, .154, 0)], lambda t: .009 + .004 * math.sin(t * 2.6), 14, sub=4)
k.surf(IR, lambda u, v: (-.268 + u * .536, .139, -.198 + v * .396), 1, 1)
for x in (-.25, .25):
    for z in (-.18, .18): k.box(IR, (.022, .016, .022), (x, .133, z), bev=.002)      # the plate rests on four lugs above the burners
for i in range(3):
    x = (i - 1) * .165; q = Kit(f'Knob{i}', (x, .078, .2255), k, True); q.cyl(CH, .0215, .0215, .008, (x, .078, .2285), ZX, 28); q.cyl(BP, .0175, .0155, .018, (x, .078, .2405), ZX, 24); q.box('Orange', (.0035, .014, .002), (x, .086, .2498), bev=.0006, seg=1)
q = Kit('Jug', (.36, 0, .13), k, True)                    # batter jug, spout towards −x
def spj(rr, y, a): d = math.atan2(math.sin(a + PI / 2), math.cos(a + PI / 2)); f = math.exp(-(d / .34) ** 2) * max(0, (y - .1) / .05) ** 1.5; return rr + .022 * f, y + .006 * f
q.lathe('Batter', [(0, .006), (.04, .006), (.0435, .012), (.044, .06), (.0405, .1), (0, .102)], (.36, 0, .13), seg=30)
q.lathe('Glass', [(0, 0), (.042, 0), (.047, .005), (.0475, .06), (.0435, .105), (.046, .15), (.044, .151)], (.36, 0, .13), seg=36, fn=spj)
q.tube(BP, [(.402, .132, .13), (.43, .138, .13), (.442, .11, .13), (.436, .07, .13), (.406, .045, .13)], .0062, 12, sub=5)
for i in range(4): q.lathe(RED, [(.0478 - i * .0004, .04 + i * .014), (.0481 - i * .0004, .0415 + i * .014)], (.36, 0, .13), R(0, 1.3), 30, arc=.08)
q = Kit('Fork', (.05, .006, .28), k, True); M = Tr(.05, .006, .28) @ R(0, .15, 0)
q.tube(W, [(.03, .001, 0), (.05, .002, 0), (.13, .002, 0)], lambda t: .0055 + .0022 * math.sin(t * 2.4), 14, sub=4, M=M); q.cyl(CH, .0062, .0062, .008, (.028, .001, 0), XX, 14, M=M)
q.tube(CH, [(.03, .001, 0), (-.02, .001, 0)], .0026, 8, M=M)
for z in (-.007, .007): q.tube(CH, [(-.018, .001, 0), (-.03, .001, z), (-.072, 0, z)], lambda t: .0021 - .0012 * t, 7, sub=3, M=M)
k.prism(S, rrect(.13, .4, .012), .01, Tr(-.43, .023, 0) @ R(PI / 2), bev=.002); k.box(SD, (.118, .018, .384), (-.43, .01, 0), bev=.003)
def boat(k, x, y, z, w=.1, d=.066, h=.026):               # folded paper boat with a striped rim
    for m, y0, y1 in (('Paper', 0, .8), (RED, .8, 1)):
        for dd, fl in ((0, False), (.0012, True)):
            def fn(u, v): p = rrect(1, 1, .16, 4); n = len(p); q = p[int(round(u * n)) % n]; t = y0 + (y1 - y0) * v; g = .8 + .2 * t; return (x + q[0] * (w * g - dd), y + .0006 + h * t + .006 * t * (abs(q[0]) * 2) ** 3, z + q[1] * (d * g - dd))
            k.surf(m, fn, 20, 2, flip=fl)
    k.prism('Paper', rrect(w * .8, d * .8, .02), .0012, Tr(x, y + .0009, z) @ R(PI / 2), bev=0)
for z in (-.12, 0, .12): boat(k, -.43, .028, z)

q = Kit('Boat', (0, 0, 0), None, True, root='Boat'); boat(q, 0, 0, 0, .112, .076, .026)
q = Kit('BoatBig', (0, 0, 0), None, True, root='BoatBig'); boat(q, 0, 0, 0, .25, .13, .034)

# ================= toppings =================
k = Kit('Topping'); k.prism(S, rrect(.36, .12, .016), .006, Tr(.03, .003, -.08) @ R(PI / 2), bev=.0015)
k.box(W, (.17, .016, .13), (.0, .008, .11), bev=.006)
for i, x in enumerate((-.08, .03)): q = Kit(f'Top{i}', (x, .006, -.08), k, True); spatula_jug(q, S, 0, 0); [setattr(v, 'co', v.co + Vector((x, .006, -.08))) for v in q.bm.verts]
q = Kit('Top2', (.15, .006, -.08), k, True); P = (.15, .006, -.08)   # powdered-sugar sieve with a side handle
q.lathe(CH, [(0, 0), (.034, 0), (.036, .003), (.036, .05), (.038, .052), (.038, .056)], P, seg=30); q.lathe(CH, [(.0385, .056), (.0385, .07), (.03, .082), (0, .086)], P, seg=30); q.tube(CH, [(.183, .05, -.08), (.21, .054, -.08), (.215, .03, -.08), (.186, .018, -.08)], .0036, 9, sub=4)
for i in range(16): a = i * 2.4; g = .0072 * i ** .5; q.cyl(BP, .0014, .0014, .002, (.15 + g * math.cos(a), .0915 - g * .1, -.08 + g * math.sin(a)), seg=6)
q.lathe('Cream', [(.0364, .016), (.0368, .017), (.0368, .04), (.0364, .041)], P, seg=30)

# ================= krapfen display =================
k = Kit('Display'); w, d, h = .62, .42, .54
k.prism(W, rrect(w, d, .012), .034, Tr(0, .031, 0) @ R(PI / 2), bev=.004); feet(k, (-.26, .26), (-.17, .17), .018, .014); k.prism(S, rrect(w - .02, d - .02, .01), .006, Tr(0, .051, 0) @ R(PI / 2), bev=.001)
for x in (-.3, .3):
    for z in (-.2, .2): k.box(BP, (.014, .45, .014), (x, .278, z), bev=.003)
    k.box('Glass', (.004, .44, .386), (x, .275, 0), bev=0); k.box(BP, (.01, .01, .386), (x, .284, 0), bev=.002)
k.box('Glass', (.586, .44, .004), (0, .275, -.2), bev=0)
k.prism(S, rrect(w, d, .012), .03, Tr(0, .518, 0) @ R(PI / 2), bev=.004); k.prism(W, rrect(w + .012, .05, .006), .012, Tr(0, .52, d / 2 + .005), bev=.002)
for z in (-.19, .19): k.box(CH, (.592, .006, .008), (0, .29, z), bev=.002)
for i in range(30): k.cyl(CH, .0022, .0022, .384, (-.275 + i * .019, .2945, 0), ZX, 6, bev=0)
for sx in (-1, 1): k.box('Glow', (.2, .006, .02), (sx * .14, .5, 0), bev=.002)
for x in (-.12, .12): k.cyl(CH, .005, .005, .03, (x, .546, .1), seg=10)
k.prism(RED, rrect(.34, .075, .012), .014, Tr(0, .595, .1), bev=.003)
q = Kit('Door', (0, .492, .2085), k, True); q.box('Glass', (.58, .4, .004), (0, .286, .2095), bev=0); q.cyl(CH, .004, .004, .586, (0, .489, .2095), XX, 10)
for y in (.09, .482): q.box(BP, (.584, .012, .008), (0, y, .2095), bev=.002)
for x in (-.286, .286): q.box(BP, (.012, .4, .008), (x, .286, .2095), bev=.002)
q.tube(CH, [(-.06, .12, .212), (-.06, .12, .228), (.06, .12, .228), (.06, .12, .212)], .0045, 10)

# ================= hot chocolate =================
k = Kit('Kakao'); feet(k, (-.1, .1), (-.12, .1), .015, .012)
k.prism(S, rrect(.25, .27, .03), .13, Tr(0, .077, -.015) @ R(PI / 2), bev=.005); k.prism(PN, rrect(.17, .05, .01), .006, Tr(0, .1, .1215), bev=.0015)
k.lathe(BP, [(.122, .142), (.124, .146), (.122, .156), (.112, .16), (0, .16)], (0, 0, -.015), seg=44); k.lathe(CH, [(.114, .16), (.116, .163), (.116, .172), (.108, .176)], (0, 0, -.015), seg=44)
k.lathe('Glass', [(.108, .17), (.114, .176), (.117, .3), (.117, .37)], (0, 0, -.015), seg=44); k.lathe('Choco', [(.1, .165), (.108, .172), (.1115, .22), (.1125, .325), (.108, .327), (0, .325)], (0, 0, -.015), seg=44)
k.lathe(CH, [(.115, .366), (.121, .368), (.121, .378), (.105, .39), (.05, .404), (.02, .408), (.013, .413)], (0, 0, -.015), seg=44); k.lathe(BP, [(.009, .41), (.012, .42), (.019, .428), (.019, .438), (.012, .446), (0, .448)], (0, 0, -.015), seg=24)
k.lathe(CH, [(.026, 0), (.026, .008), (.02, .012), (.0165, .012), (.0165, .05), (0, .05)], (0, .176, .112), ZX, 24); k.lathe(CH, [(.009, .152), (.0105, .155), (.012, .172), (.012, .196), (.007, .2), (0, .2)], (0, 0, .152), seg=20)
k.prism(S, rrect(.15, .13, .014), .012, Tr(0, .012, .185) @ R(PI / 2), bev=.002); feet(k, (-.055, .055), (.225,), .01, .008)
for i in range(9): k.box(BP, (.125, .0022, .0045), (0, .0186, .137 + i * .012), bev=.0006, seg=1)
q = Kit('Lever', (0, .196, .152), k, True); q.cyl(CH, .0055, .0055, .03, (0, .206, .152), seg=12); q.tube(BP, [(0, .216, .152), (0, .235, .152), (0, .268, .158)], lambda t: .0075 + .0035 * t, 14, sub=4); q.sph(RED, .0135, (0, .274, .159), seg=18)
q = Kit('Paddle', (0, .2, -.015), k, True); q.cyl(CH, .006, .006, .17, (0, .27, -.015), seg=12)
for a in (0, PI): M = Tr(0, .24, -.015) @ R(0, a, 0); q.box(WH, (.088, .13, .006), (.052, .0, 0), R(.25), .002, M=M); q.box(WH, (.03, .02, .02), (.02, .098, .0), bev=.004, M=M)
def mug(k, x, y, z, ry, m, mi='CeramicIn'):
    M = Tr(x, y, z) @ R(0, ry, 0); k.lathe(m, [(0, .003), (.026, .003), (.028, 0), (.031, .002), (.0365, .016), (.039, .05), (.039, .09), (.0375, .0925)], seg=36, M=M); k.lathe(mi, [(.0375, .0925), (.0358, .09), (.0355, .05), (.033, .018), (.027, .008), (0, .007)], seg=36, M=M)
    k.tube(m, [(.0375, .076, 0), (.056, .08, 0), (.065, .062, 0), (.06, .036, 0), (.0375, .024, 0)], lambda t: .0055 - .0012 * math.sin(t * PI), 10, sub=5, M=M)
k.box(W, (.2, .012, .2), (-.25, .006, 0), bev=.005)
for i, (x, z) in enumerate([(-.302, -.05), (-.2, -.05), (-.302, .05), (-.2, .05)]): mug(k, x, .012, z, (-2.4, -.7, 2.5, .8)[i], ('Ceramic', 'CeramicIn', 'CeramicIn', 'Ceramic')[i])
q = Kit('Mug', (0, 0, 0), None, True, root='Mug'); mug(q, 0, 0, 0, 0, 'Ceramic')

# ================= scissors (blades point to −z, halves turn around x) =================
k = Kit('Scissors', root='Scissors'); k.cyl(CH, .0048, .0048, .0095, (0, 0, 0), XX, 18)
for g, n in ((1, 'ScisA'), (-1, 'ScisB')):
    q = Kit(n, (0, 0, 0), k, True); X = Matrix.Diagonal((1, g, 1, 1)); M = X @ Tr(g * .0016, 0, 0) @ R(0, PI / 2, 0)
    q.prism(CH, [(-.004, -.0045), (.05, -.0045), (.122, -.0015), (.1, .0045), (.05, .0075), (.0, .0075), (-.012, .006)], .0024, M, bev=.0006)
    q.tube(RED, [(g * .0016, g * -.001, .006), (g * .0016, g * .006, .028), (g * .0016, g * .011, .04)], lambda t: .0042, 10, sub=3)
    q.tube(RED, [(g * .0016, g * (.0185 + .0135 * math.cos(a)), .06 + .021 * math.sin(a)) for a in [i / 22 * 2 * PI for i in range(22)]], .0046, 10, closed=True)

# ================= till =================
k = Kit('Till'); k.prism(BP, rrect(.46, .42, .02), .012, Tr(0, .094, 0) @ R(PI / 2), bev=.003); k.box(BP, (.012, .088, .41), (-.222, .044, 0), bev=.003); k.box(BP, (.012, .088, .41), (.222, .044, 0), bev=.003); k.box(BP, (.44, .088, .012), (0, .044, -.2), bev=.003); k.box(BP, (.44, .006, .4), (0, .005, 0), bev=0)
k.prism(W, rrect(.462, .422, .02), .008, Tr(0, .104, 0) @ R(PI / 2), bev=.003)
k.lathe(PN, [(.07, .108), (.07, .113), (.05, .118), (.016, .124), (.014, .15)], (-.02, 0, -.08), seg=32); k.tube(PN, [(-.02, .13, -.08), (-.02, .18, -.085), (-.02, .225, -.096)], .014, 16, sub=4)
M = Tr(-.02, .235, -.075) @ R(-.38); k.prism(BP, rrect(.33, .222, .016), .016, M, bev=.004); k.prism(PN, rrect(.2, .12, .02), .014, M @ Tr(0, 0, -.014), bev=.004)
k.tube(CH, [(-.02, .26, -.1), (-.02, .33, -.135), (-.02, .37, -.142)], .0075, 12, sub=4); M = Tr(-.02, .385, -.155) @ R(.12); k.prism(BP, rrect(.236, .1, .014), .022, M, bev=.004)
M = Tr(.19, .108, .1); k.prism(PN, [(-.07, 0), (.07, 0), (.07, .012), (-.07, .068)], .086, M @ R(0, PI / 2, 0), bev=.004)
M = Tr(.19, .157, .1) @ R(-1.186); k.prism(BP, rrect(.078, .15, .014), .02, M, bev=.004)
k.prism(WH, rrect(.12, .13, .02), .07, Tr(-.17, .143, .1) @ R(PI / 2), bev=.006); k.box(BP, (.082, .003, .01), (-.17, .179, .085), bev=.001); k.box(SD, (.1, .002, .05), (-.17, .179, .125), bev=.001)
q = Kit('Drawer', (0, .048, .16), k, True); q.box(BP, (.43, .076, .014), (0, .048, .21), bev=.004); q.tube(CH, [(-.075, .058, .215), (-.075, .058, .232), (.075, .058, .232), (.075, .058, .215)], .005, 12); q.cyl(CH, .009, .009, .005, (.18, .06, .2185), ZX, 18)
q.box(PN, (.41, .005, .36), (0, .016, .02), bev=0)
for x in (-.203, .203): q.box(PN, (.006, .05, .36), (x, .038, .02), bev=.001)
for z in (-.158, .02, .06, .198): q.box(PN, (.4, .045, .005), (0, .036, z), bev=.001)
for i in range(4): q.box(PN, (.004, .045, .175), (-.103 + i * .103, .036, -.07), bev=.001)
for i in range(1, 8): q.box(PN, (.003, .03, .136), (-.204 + i * .051, .03, .13), bev=.001)
import sys
build(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/kitchen.glb'), dist=.16)
