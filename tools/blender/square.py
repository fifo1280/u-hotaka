# v11 square: Christmas pyramid, goods for the huts, awnings, Herrnhut star, tree decorations, wreath, town-hall tower, dormer, chimney
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
reset(); color('Glass', '#e6f2f4', 0, .05, .2)
OAK, TM, TD, RED, GR, GO, IR, CH, CR = 'PyrWood', 'Timber', 'TimberDark', 'PaintRed', 'PaintGreen', 'Gold', 'Iron', 'Chrome', 'Cream'; ZX = R(PI / 2, 0, 0); XX = R(0, 0, PI / 2)
O8 = [i / 8 * 2 * PI + PI / 8 for i in range(8)]
def octo(k, m, r, y, h, bev=.01, M=None): k.prism(m, [(r * math.cos(a), r * math.sin(a)) for a in O8], h, (M or Matrix.Identity(4)) @ Tr(0, y, 0) @ R(PI / 2), bev=bev)
def ring(n, r, f0=0): return [(math.cos(i / n * 2 * PI + f0) * r, math.sin(i / n * 2 * PI + f0) * r, i / n * 2 * PI + f0) for i in range(n)]
def turned(k, m, x, z, y0, y1, r=.035):                                        # turned column
    h = y1 - y0; p = [(r * 1.7, 0), (r * 1.7, .05), (r * 1.1, .07), (r * 1.5, .1), (r * .9, .14), (r * 1.15, h * .5), (r * .8, h - .16), (r * 1.4, h - .11), (r, h - .07), (r * 1.7, h - .045), (r * 1.7, h)]; k.lathe(m, p, (x, y0, z), seg=14); k.lathe(GO, [(r * 1.18, h * .5 - .02), (r * 1.4, h * .5), (r * 1.18, h * .5 + .02)], (x, y0, z), seg=14)
def candle(k, x, y, z, h=.12, r=.016): k.lathe('Brass', [(r * 2, 0), (r * 2.1, .008), (r * 1.2, .012), (r * 1.25, .03)], (x, y, z), seg=12); k.lathe('Wax', [(r, .01), (r, h), (r * .7, h + .004), (0, h)], (x, y, z), seg=10); k.lathe('Flame', [(0, 0), (.009, .012), (.0085, .022), (0, .05)], (x, y + h + .006, z), seg=8)
Y = [.62, 1.78, 2.8]; P = [1.36, 1.12, .9, .7]; TOPY = 3.68
k = Kit('Pyramid', root='Pyramid')
octo(k, TD, 1.45, .05, .1); octo(k, TM, 1.36, .32, .46); octo(k, TD, 1.42, .575, .08); octo(k, RED, 1.3, .585, .075)
for i in range(8):                                                             # base panels: frame, arch, painted star
    a = i / 8 * 2 * PI; M = R(0, a) @ Tr(0, 0, 1.36 * math.cos(PI / 8) + .002)
    for y in (.13, .51): k.box(TD, (1.0, .05, .03), (0, y, .012), bev=.005, M=M)
    for x in (-.47, .47): k.box(TD, (.055, .42, .03), (x, .32, .012), bev=.005, M=M)
    k.prism(GO, [(.1 * (1 if j % 2 == 0 else .42) * math.sin(j / 10 * 2 * PI), .1 * (1 if j % 2 == 0 else .42) * math.cos(j / 10 * 2 * PI)) for j in range(10)][::-1], .014, M @ Tr(0, .32, .008), bev=.002)
    for x in (-.3, .3): k.prism(GR, [(0, -.1), (.07, 0), (0, .1), (-.07, 0)], .012, M @ Tr(x, .32, .007), bev=.002)
for lv in range(3):
    y0 = Y[lv]; y1 = Y[lv + 1] if lv < 2 else TOPY; r = P[lv + 1] - .075
    for a in O8: turned(k, OAK, math.cos(a) * r, math.sin(a) * r, y0, y1 - .055, .032 - lv * .004)
    if lv: 
        octo(k, OAK, P[lv], y0 - .028, .055, .008); octo(k, RED, P[lv] + .012, y0 - .012, .018, .003)
        for i in range(8):
            a = i / 8 * 2 * PI; w = 2 * P[lv] * math.sin(PI / 8); M = R(0, a) @ Tr(0, y0 - .06, P[lv] * math.cos(PI / 8) - .008); n = 5
            k.prism(OAK, [(w / 2, 0), (-w / 2, 0)] + [(-w / 2 + j / (n * 6) * w, -.035 - .045 * math.sin((j % 6) / 6 * PI)) for j in range(n * 6 + 1)], .014, M, bev=0)
    ap = r * math.cos(PI / 8); w = 2 * r * math.sin(PI / 8)                    # low picket fence and arches between the columns
    for i in range(8):
        a = i / 8 * 2 * PI; M = R(0, a) @ Tr(0, 0, ap); k.box(GR, (w - .06, .014, .014), (0, y0 + .115, 0), bev=.003, M=M); k.box(GR, (w - .06, .012, .012), (0, y0 + .04, 0), bev=.003, M=M)
        m_ = 7
        for j in range(m_): k.box(CR, (.02, .13, .009), (-w / 2 + (j + 1) / (m_ + 1) * w, y0 + .067, .004), bev=.003, M=M)
        ah = .16; k.prism(RED, [(w / 2 - .02, 0), (-w / 2 + .02, 0), (-w / 2 + .02, -ah)] + [(-(w / 2 - .05) * math.cos(j / 10 * PI), -ah + (ah - .035) * math.sin(j / 10 * PI)) for j in range(11)] + [(w / 2 - .02, -ah)], .012, M @ Tr(0, y1 - .056, 0), bev=0)
        a = O8[i]; e = P[lv] - .07; candle(k, math.cos(a) * e, y0 + (.0 if lv else .003), math.sin(a) * e, .13)
k.cyl('Brass', .022, .022, 4.05, (0, 2.6, 0), seg=14)
octo(k, OAK, .84, TOPY - .02, .05, .008); octo(k, TD, .88, TOPY + .012, .025, .004)
def rf(r0, y0, r1, y1, m, th=.0, n=8):
    for i in range(n):
        a, b = O8[i], O8[(i + 1) % n]; q = [(r0 * math.cos(a), y0, r0 * math.sin(a)), (r0 * math.cos(b), y0, r0 * math.sin(b)), (r1 * math.cos(b), y1, r1 * math.sin(b)), (r1 * math.cos(a), y1, r1 * math.sin(a))]; w = 2 * r0 * math.sin(PI / 8); k._add(m, q, [(3, 2, 1, 0)], [[(-w * r1 / r0 / 2, 1), (w * r1 / r0 / 2, 1), (w / 2, 0), (-w / 2, 0)]], smooth=False)
rf(.9, TOPY + .01, .62, TOPY + .2, 'ShingleRed'); rf(.66, TOPY + .17, .3, TOPY + .44, 'ShingleRed'); rf(.34, TOPY + .41, .1, TOPY + .72, 'ShingleRed'); k.lathe('Brass', [(.12, TOPY + .7), (.13, TOPY + .72), (.06, TOPY + .76), (.03, TOPY + .84)], seg=20); k.lathe(TD, [(0, TOPY + .02), (.9, TOPY + .02)], seg=8)
for (r0, y0, r1, y1) in ((.885, .035, .66, .185), (.64, .215, .34, .43)):          # snow on the roof steps
    def sn(u, v): a = u * 2 * PI + PI / 8; c = math.cos(PI / 8) / math.cos((a + PI / 8) % (PI / 4) - PI / 8) if 0 else 1; f = (.86 + .1 * math.sin(a * 5) + .05 * math.sin(a * 11)); v2 = 1 - (1 - v) * f; q = (a - PI / 8) % (PI / 4) - PI / 8; oc = math.cos(PI / 8) / math.cos(q); r = (r0 + (r1 - r0) * v2) * oc; return (math.cos(a) * r, TOPY + y0 + (y1 - y0) * v2 + .035 * min(1, v * 6) ** .5, math.sin(a) * r)
    k.surf('Snow', sn, 64, 7, flip=False)
# figures on the turning plates
def fig(k, x, z, a, y, kind, c, s=1):
    M = Tr(x, y, z) @ R(0, -a + PI / 2) @ Matrix.Scale(s, 4); L = lambda m, p, **q: k.lathe(m, p, M=M, seg=16, **q)
    L(GR if kind != 'tree' else OAK, [(0, 0), (.075, 0), (.075, .012), (.07, .018), (0, .018)])
    if kind == 'tree':
        L(OAK, [(.014, .015), (.014, .1)]); 
        for j in range(4): L('PaintPine', [(.02, .07 + j * .075), (.1 - j * .021, .07 + j * .075), (.02, .165 + j * .075), (0, .17 + j * .075)])
        k.sph(GO, .014, (0, .405, 0), seg=10, M=M); return
    if kind == 'deer':
        k.sph('PyrWood', .055, (0, .165, 0), (1, .75, 1.7), 14, M=M); k.tube('PyrWood', [(0, .185, .07), (0, .24, .105), (0, .275, .115)], lambda t: .026 - t * .008, 10, M=M); k.sph('PyrWood', .024, (0, .285, .135), (.9, .9, 1.7), 12, M=M)
        for sx in (-1, 1):
            for sz in (-.06, .065): k.cyl('PyrWood', .007, .012, .13, (sx * .028, .08, sz), seg=8, M=M)
            k.tube('PyrWood', [(sx * .01, .3, .12), (sx * .03, .34, .105), (sx * .045, .385, .11)], .0045, 6, sub=2, M=M); k.tube('PyrWood', [(sx * .03, .34, .105), (sx * .055, .355, .13)], .004, 6, M=M)
        return
    L(c, [(.062, .016), (.066, .03), (.05, .12), (.042, .19), (.048, .225), (.036, .255), (.018, .265)]); L(GO, [(.0665, .028), (.069, .036), (.064, .044)]); k.sph('Skin', .034, (0, .292, 0), seg=14, M=M)
    for sx in (-1, 1): k.tube(c, [(sx * .042, .235, 0), (sx * .068, .19, .02), (sx * .045, .165, .06)], .013, 8, sub=3, M=M); k.sph('Skin', .012, (sx * .043, .164, .062), seg=8, M=M); k.sph('Black', .0045, (sx * .012, .297, .031), seg=6, M=M)
    if kind == 'miner': L('Black', [(.036, .3), (.037, .31), (.034, .35), (.038, .354), (0, .36)]); k.sph('PaintRed', .012, (0, .372, 0), seg=8, M=M); k.lathe('Lamp', [(0, 0), (.016, .002), (.016, .035), (0, .042)], (.043, .13, .072), seg=10, M=M); k.box(OAK, (.012, .01, .006), (0, .24, .037), bev=0, M=M)
    elif kind == 'angel':
        L('Hair', [(.035, .285), (.037, .3), (.03, .325), (0, .334)]); k.tube(GO, [(.03 * math.cos(t), .328, .03 * math.sin(t)) for t in [i / 12 * 2 * PI for i in range(12)]], .003, 6, closed=True, M=M)
        for sx in (-1, 1): k.prism(GO, [(0, 0), (.05, .06), (.1, .075), (.115, .04), (.09, -.01), (.07, -.05), (.03, -.05)][:: 1], .006, M @ Tr(0, .21, -.045) @ R(0, sx * .25, 0) @ Matrix.Diagonal((sx, 1, 1, 1)), bev=.001)
        candle(k, *(M @ Vector((.045, .172, .068))), .05, .006); candle(k, *(M @ Vector((-.045, .172, .068))), .05, .006)
    elif kind == 'smith': L(OAK, [(.05, .3), (.052, .305), (.03, .312), (.026, .345), (0, .35)]); k.lathe('Hair', [(0, -.03), (.02, -.02), (.026, 0), (0, .006)], (0, .283, .02), seg=10, M=M); k.tube(OAK, [(.045, .02, .075), (.045, .34, .06)], .005, 8, M=M)
    else: L('Black', [(.05, .312), (.052, .318), (.03, .322), (.029, .37), (.031, .374), (0, .374)]); k.prism(OAK, rrect(.05, .03, .004), .02, M @ Tr(0, .16, .085), bev=.002)
rd = random.Random(2)
for lv in range(3):
    r = P[lv + 1] - .15; q = Kit('Tier%d' % lv, (0, Y[lv], 0), k, True); q.lathe(OAK, [(0, Y[lv] + .012), (r - .01, Y[lv] + .012), (r, Y[lv] + .018), (r, Y[lv] + .034), (r - .01, Y[lv] + .04), (0, Y[lv] + .04)], seg=40); q.lathe(RED, [(r * .6, Y[lv] + .0405), (r * .6, Y[lv] + .044), (r * .56, Y[lv] + .044), (r * .56, Y[lv] + .0405)][::-1], seg=36)
    n = [10, 8, 6][lv]; kinds = [['miner', 'angel'], ['deer', 'tree'], ['smith', 'man']][lv]; cols = [['PaintBlack2', 'CreamP'], ['PaintRed', 'PaintGreen'], ['PaintBlue', 'PaintRed']][lv]
    for i, (x, z, a) in enumerate(ring(n, r - .12)): fig(q, x, z, a, Y[lv] + .04, kinds[i % 2], cols[i % 2], [1.35, 1.2, 1.1][lv])
q = Kit('Rotor', (0, 4.62, 0), k, True); q.lathe(OAK, [(0, 4.56), (.07, 4.56), (.1, 4.59), (.1, 4.65), (.07, 4.68), (0, 4.68)], seg=20); q.lathe(GO, [(.05, 4.68), (.02, 4.7), (.045, 4.75), (.03, 4.79), (0, 4.84)], seg=16)
for i in range(10):
    M = Tr(0, 4.62, 0) @ R(0, i / 10 * 2 * PI) @ Tr(0, 0, .09) @ R(0, 0, .55); q.cyl(OAK, .009, .009, .2, (0, 0, .06), ZX, 8, M=M); q.prism(OAK, [(-.02, 0), (.02, 0), (.075, .22), (.09, .78), (.06, .84), (-.06, .84), (-.09, .78), (-.075, .22)], .008, M @ Tr(0, 0, .1) @ R(PI / 2) @ Matrix.Diagonal((1, 1, 1, 1)), bev=.002, grain=1)
# ================= awning for a 3.6 m hut: striped cloth with a scalloped hem on two iron arms =================
k = Kit('Awning', root='Awning'); N = 16; WW = 3.7; A0 = Vector((0, 2.215, 1.27)); A1 = Vector((0, 1.99, 2.02))
def cl(x, v, o=0): p = A0.lerp(A1, v); return (x, p.y - .035 * math.sin(v * PI) + .008 * math.sin(x * 5) * v + o, p.z)
for i in range(N):
    m = 'AwnA' if i % 2 else 'AwnB'; x0 = -WW / 2 + i / N * WW; x1 = x0 + WW / N
    for o, fl in ((0, True), (-.006, False)): k.surf(m, lambda u, v: cl(x0 + (x1 - x0) * u, v, o), 3, 7, flip=fl, uv=lambda u, v: (u * .23, v * .8))
    e = lambda u, v: (x0 + (x1 - x0) * u, A1.y + .008 * math.sin((x0 + (x1 - x0) * u) * 5) - v * (.09 + .05 * math.sin(u * PI)), A1.z + .003 + .008 * math.sin((x0 + (x1 - x0) * u) * 7) * v)
    k.surf(m, e, 8, 2, flip=True, uv=lambda u, v: (u * .23, v * .14)); k.surf(m, lambda u, v: (e(u, v)[0], e(u, v)[1], e(u, v)[2] - .004), 8, 2, uv=lambda u, v: (u * .23, v * .14))
k.cyl(IR, .014, .014, WW, (0, A1.y - .008, A1.z - .012), XX, 10); k.cyl(IR, .014, .014, WW, (0, A0.y - .008, A0.z + .002), XX, 10)
for x in (-1.78, 1.78): k.tube(IR, [(x, 1.62, 1.26), (x, 1.7, 1.45), (x, 1.88, 1.86), (x, A1.y - .01, A1.z - .012)], .011, 10, sub=4); k.box(IR, (.03, .14, .012), (x, 1.62, 1.262), bev=.003)
# ================= goods on the hut counters (counter top y = 1.137, front edge z = 1.52) =================
CY = 1.137
def mug(k, x, z, m='MugRed', y=CY, ry=0, fill='Wine'): M = Tr(x, y, z) @ R(0, ry); k.lathe(m, [(0, .002), (.026, 0), (.03, .006), (.034, .05), (.037, .09), (.034, .091), (.031, .06), (.03, .05)], M=M, seg=20); k.tube(m, [(.033, .07, 0), (.058, .068, 0), (.06, .035, 0), (.031, .024, 0)], .0055, 8, sub=3, M=M); k.lathe(fill, [(.034, .075), (0, .075)], M=M, seg=16)
def bowl(k, x, z, r, h, m, fill, y=CY): k.lathe(m, [(0, 0), (r * .6, 0), (r, h), (r * .96, h + .003), (r * .9, h - .01)], (x, y, z), seg=24); k.lathe(fill, [(r * .92, h - .02), (r * .5, h + .015), (0, h + .025)], (x, y, z), seg=20)
def basket(k, x, z, w, d, h=.09, y=CY):
    for j in range(5): f = 1 + j * .025; k.tube('Wicker', [(x + math.copysign(abs(math.cos(a)) ** .55, math.cos(a)) * w / 2 * f + .003 * math.sin(a * 22 + j * PI), y + .012 + j * h / 5, z + math.copysign(abs(math.sin(a)) ** .55, math.sin(a)) * d / 2 * f) for a in [i / 40 * 2 * PI for i in range(40)]], .011, 6, closed=True)
    k.box('Wicker', (w * .92, .012, d * .92), (x, y + .008, z), bev=.003)
def crate(k, x, z, w, d, h=.12, y=CY):
    for s in (-1, 1):
        for j in range(2): k.box(OAK, (w, h * .42, .01), (x, y + h * .24 + j * h * .5, z + s * (d / 2)), bev=.002, grain='x'); k.box(OAK, (.01, h * .42, d - .01), (x + s * (w / 2 - .005), y + h * .24 + j * h * .5, z), bev=.002, grain='z')
    k.box(OAK, (w - .02, .008, d - .01), (x, y + .004, z), bev=.001)
def jarg(k, x, z, fill, r=.05, h=.15, y=CY): k.lathe(fill, [(0, .004), (r * .93, .006), (r * .93, h * .74), (0, h * .8)], (x, y, z), seg=16); k.lathe('Glass', [(r * .9, 0), (r, .008), (r, h * .84), (r * .84, h * .94)], (x, y, z), seg=18); k.lathe(OAK, [(r * .88, h * .93), (r * .88, h * 1.06), (0, h * 1.07)], (x, y, z), seg=18)
def tag(k, x, z, y=CY): k.prism('Chalk', rrect(.13, .08, .008), .006, Tr(x, y + .04, z) @ R(-.22), bev=.001); k.box(CR, (.08, .008, .001), (x, y + .05, z + .0045), R(-.22), bev=0); k.box(CR, (.05, .006, .001), (x, y + .03, z + .009), R(-.22), bev=0)
k = Kit('GDrink', root='GDrink')
for x in (-1.0, .78):
    k.lathe('Copper', [(0, .03), (.15, .03), (.18, .06), (.185, .2), (.17, .28), (.18, .295), (.172, .3), (.165, .28), (.17, .22)], (x, CY, 1.28), seg=40); k.lathe('Wine', [(.17, .24), (0, .245)], (x, CY, 1.28), seg=28); k.lathe(IR, [(.12, 0), (.14, .0), (.14, .03), (.1, .03)], (x, CY, 1.28), seg=28)
    for s in (-1, 1): k.tube('Brass', [(x + s * .18, CY + .22, 1.24), (x + s * .225, CY + .23, 1.25), (x + s * .225, CY + .23, 1.31), (x + s * .18, CY + .22, 1.32)], .007, 8, sub=3)
    k.tube(CH, [(x + .06, CY + .22, 1.28), (x + .1, CY + .36, 1.24), (x + .115, CY + .45, 1.2)], .006, 8, sub=3)
    for j in range(3): a = j * 2.2; k.lathe('Orange', [(0, 0), (.035, 0), (.036, .006), (0, .008)], (x + math.cos(a) * .09, CY + .243, 1.28 + math.sin(a) * .08), seg=14)
for i in range(9): mug(k, -.62 + (i % 5) * .1, 1.2 + (i // 5) * .12 + .05 * (i % 2), ['MugRed', 'MugBlue', 'MugGreen'][i % 3], ry=i * 1.3)
for i in range(4): mug(k, 1.14 + (i % 2) * .11, 1.2 + (i // 2) * .13, ['MugBlue', 'MugRed'][i % 2], ry=i)
bowl(k, .22, 1.36, .1, .06, OAK, 'Orange'); bowl(k, .44, 1.33, .07, .05, CR, 'Nuts'); candle(k, .33, CY, 1.18, .16, .024); tag(k, 0, 1.45); tag(k, 1.42, 1.42)
k = Kit('GGrill', root='GGrill')
k.box(IR, (1.15, .1, .4), (-.75, CY + .06, 1.24), bev=.01); k.box('Coal', (1.07, .016, .33), (-.75, CY + .1155, 1.24), bev=0)
for i in range(29): k.cyl(CH, .004, .004, .36, (-1.29 + i * .0385, CY + .14, 1.24), ZX, 6, bev=0)
for z in (1.075, 1.405): k.box(IR, (1.12, .036, .015), (-.75, CY + .123, z), bev=.003)
for i in range(11):
    x = -1.22 + i * .094; z = 1.24 + (i % 3 - 1) * .02; k.tube('Sausage' if i % 4 else 'Bread', [(x, CY + .158, z - .1), (x + .008, CY + .161, z - .05), (x + .012, CY + .161, z), (x + .006, CY + .161, z + .05), (x, CY + .158, z + .1)], lambda t: .0165 * max(.35, min(1, min(t, 1 - t) * 14)) ** .5, 10, sub=2)
basket(k, .22, 1.27, .42, .3)
for i in range(12): k.sph('Bread', .052, (.09 + (i % 4) * .088, CY + .055 + (i // 8) * .045, 1.19 + (i // 4 % 2) * .13 + (i // 8) * .05), (1.15, .7, .85), 14)
for i, c in enumerate([RED, 'Mustard', RED]): k.lathe(c, [(0, 0), (.03, 0), (.032, .006), (.032, .13), (.024, .15), (.008, .165), (.005, .2), (0, .2)], (.62 + i * .085, CY, 1.3), seg=18)
for i in range(3): k.box('Paper', (.17, .02, .13), (1.06, CY + .012 + i * .021, 1.27), R(0, .1 * i), bev=.002)
bowl(k, 1.36, 1.27, .11, .07, CH, 'Mustard'); tag(k, .5, 1.46); tag(k, -.75, 1.48)
k = Kit('GSweet', root='GSweet')
def heart(s): return [(s * .95 * math.sin(t) ** 3, s * (.8125 * math.cos(t) - .3125 * math.cos(2 * t) - .125 * math.cos(3 * t) - .0625 * math.cos(4 * t))) for t in [-i / 22 * 2 * PI for i in range(22)]]
k.cyl(OAK, .014, .014, 3.35, (0, 2.12, 1.16), XX, 12)
for x in (-1.66, 1.66): k.box(IR, (.012, .1, .03), (x, 2.17, 1.16), bev=.002)
for i in range(13):                                                            # gingerbread hearts on ribbons
    x = -1.5 + i * .25; s = .085 + (i * 5 % 3) * .014; y = 1.86 - (i % 2) * .07; M = Tr(x, y, 1.16) @ R(0, .15 * math.sin(i * 3)); k.prism('Ginger', heart(s), .018, M, bev=.004); k.prism([RED, CR, GR][i % 3], [(a * .9, b * .9) for a, b in heart(s)], .0195, M, bev=0); k.prism('Ginger', [(a * .82, b * .82) for a, b in heart(s)], .021, M, bev=0); k.box(CR, (s * .9, .009, .001), (0, .015, .0115), bev=0, M=M); k.box(CR, (s * .55, .008, .001), (0, -.012, .0115), bev=0, M=M)
    k.tube(RED, [(x - .03, y + s * .62, 1.16), (x, 2.134, 1.16), (x + .03, y + s * .62, 1.16)], .0025, 5)
for j, (x, c) in enumerate([(-1.3, 'Ginger'), (-.92, 'Choco'), (.96, 'Ginger'), (1.34, 'Choco')]):
    crate(k, x, 1.28, .33, .32, .09)
    for i in range(12): k.lathe(c, [(0, 0), (.042, 0), (.046, .006), (.044, .016), (0, .02)], (x - .1 + (i % 3) * .1, CY + .015 + (i // 6) * .021, 1.2 + (i // 3 % 2) * .13), R(.06 * math.sin(i), 0, .06 * math.cos(i * 2)), 14)
for i in range(3): k.lathe('Bread', [(0, 0), (.06, 0), (.07, .02), (.055, .06), (0, .075)], (-.52 + i * .02, CY, 1.24), R(0, 0, 0), 16, M=Tr(0, 0, 0)) if i == 0 else None
k.box(OAK, (.42, .02, .2), (-.42, CY + .01, 1.3), bev=.004); k.surf('Bread', lambda u, v: (-.6 + u * .36, CY + .02 + .07 * math.sin(v * PI) * math.sin(min(1, min(u, 1 - u) * 6 + .1) * PI / 2), 1.3 - math.cos(v * PI) * .06), 16, 10, flip=True); k.surf('Snow', lambda u, v: (-.59 + u * .34, CY + .0225 + .07 * math.sin((.2 + v * .6) * PI) * math.sin(min(1, min(u, 1 - u) * 6 + .1) * PI / 2), 1.3 - math.cos((.2 + v * .6) * PI) * .061), 16, 8, flip=True)
for i, f in enumerate(['Nuts', 'Choco', 'Nuts', 'Jam', 'Caramel']): jarg(k, .1 + i * .125, 1.26, f)
tag(k, .35, 1.42); tag(k, -1.1, 1.47); tag(k, 1.15, 1.47)
k = Kit('GFlat', root='GFlat')
for x in (-.95, -.3): k.lathe(IR, [(.19, 0), (.22, .01), (.225, .07), (.24, .075), (.24, .1), (.235, .105), (0, .106)], (x, CY, 1.26), seg=44); k.lathe(CH, [(.226, .03), (.23, .035), (.23, .055), (.226, .06)], (x, CY, 1.26), seg=44); k.cyl('Black', .018, .015, .02, (x, CY + .035, 1.49), ZX, 14)
k.lathe('Crepe', [(.2, .1065), (.198, .11), (.1, .1115), (0, .111)], (-.95, CY, 1.26), seg=40, fn=lambda r, y, a: (r * (1 + .02 * math.sin(a * 5)), y)); k.tube(OAK, [(-.42, CY + .115, 1.3), (-.22, CY + .13, 1.2), (-.08, CY + .16, 1.14)], .007, 8); k.box(OAK, (.18, .012, .012), (-.42, CY + .114, 1.3), R(0, 1.0), bev=.003)
k.box(OAK, (.4, .02, .3), (.25, CY + .01, 1.27), bev=.005)
for i in range(6): k.lathe('Crepe', [(0, 0), (.125, 0), (.13, .006), (.12, .013), (0, .015)], (.25 + .006 * math.sin(i * 2), CY + .02 + i * .0135, 1.27 + .005 * math.cos(i * 3)), seg=30, fn=lambda r, y, a, i=i: (r * (1 + .03 * math.sin(a * 4 + i)), y + .003 * math.sin(a * 6 + i)))
for i, f in enumerate(['Nougat', 'Jam', 'Vanilla', 'Sugar', 'Caramel']): jarg(k, .62 + i * .125, 1.26, f, .052, .16)
bowl(k, 1.37, 1.3, .1, .06, CR, 'Cheese'); tag(k, .25, 1.48); tag(k, 1.0, 1.45)
k = Kit('GCheese', root='GCheese')
def wedge(x, z, r, h, a0, a1, y=CY, c='Cheese', rind='Rind'):
    n = 12; k.surf(rind, lambda u, v: (x + math.sin(a0 + (a1 - a0) * u) * r, y + v * h, z + math.cos(a0 + (a1 - a0) * u) * r), n, 1); k.surf(c, lambda u, v: (x + math.sin(a0 + (a1 - a0) * u) * r * v, y + h, z + math.cos(a0 + (a1 - a0) * u) * r * v), n, 2, flip=False); k.surf(c, lambda u, v: (x + math.sin(a0 + (a1 - a0) * u) * r * v, y, z + math.cos(a0 + (a1 - a0) * u) * r * v), n, 2, flip=True)
    if a1 - a0 < 6.2:
        for a, f in ((a0, True), (a1, False)): k.surf(c, lambda u, v: (x + math.sin(a) * r * u, y + v * h, z + math.cos(a) * r * u), 3, 1, flip=f)
k.box(OAK, (.95, .02, .36), (-1.0, CY + .01, 1.26), bev=.005); wedge(-1.25, 1.26, .15, .1, 0, 2 * PI, CY + .02); wedge(-1.25, 1.26, .13, .08, .4, 2 * PI - .4, CY + .12, 'Cheese2', 'RindDark'); wedge(-.86, 1.22, .15, .1, .5, 4.4, CY + .02, 'Cheese2', 'RindRed'); wedge(-.62, 1.32, .12, .07, 2.2, 3.4, CY + .02)
basket(k, -.1, 1.27, .4, .3)
for i in range(9): wedge(-.24 + (i % 3) * .11, 1.16 + (i // 3) * .09, .095, .045, .2 + i, 1.0 + i, CY + .02 + (i % 2) * .046, ['Cheese', 'Cheese2'][i % 2], ['RindRed', 'Rind'][i % 2])
for i in range(3): wedge(.45, 1.26, .12, .075, 0, 2 * PI, CY + i * .078, 'Cheese', ['Rind', 'RindRed', 'RindDark'][i])
wedge(.74, 1.26, .13, .09, .9, 5.6); 
for i, f in enumerate(['Jam', 'Caramel', 'Nuts']): jarg(k, 1.0 + i * .125, 1.26, f)
bowl(k, 1.42, 1.28, .1, .06, OAK, 'Grapes'); tag(k, -.85, 1.48); tag(k, .45, 1.45); tag(k, 1.1, 1.42)
k = Kit('GCraft', root='GCraft')                                               # smoking men, candle arch, stars, nutcrackers
for i in range(6): fig(k, -1.45 + i * .19, 1.24 + (i % 2) * .1, PI / 2, CY, ['miner', 'angel', 'smith', 'man'][i % 4], ['PaintBlack2', 'CreamP', 'PaintGreen', 'PaintBlue'][i % 4], .8)
for j in range(2): fig(k, .98 + j * .16, 1.24, PI / 2, CY, 'tree', GR, .8)
fig(k, 1.32, 1.28, PI / 2, CY, 'deer', GR, .85); fig(k, 1.48, 1.2, PI / 2, CY, 'man', RED, .8)
cx = .3; n = 18; arc = [(-.4 * math.cos(i / n * PI), .34 * math.sin(i / n * PI)) for i in range(n + 1)]; k.prism(OAK, [(a * 1.08, b * 1.08) for a, b in arc] [::-1] + [(a * .95, b * .95) for a, b in arc], .02, Tr(cx, CY + .035, 1.26), bev=.002); k.box(OAK, (.92, .035, .1), (cx, CY + .0175, 1.26), bev=.004)
for i in range(7): t = (i + .5) / 7 * PI; candle(k, cx - .425 * math.cos(t), CY + .035 + .36 * math.sin(t), 1.26, .05, .008)
for i, kd in enumerate(['tree', 'angel', 'miner', 'tree']): fig(k, cx - .24 + i * .16, 1.26, PI / 2, CY + .035, kd, ['', 'CreamP', 'PaintBlack2', ''][i] or GR, .52)
k.cyl(OAK, .012, .012, 3.3, (0, 2.1, 1.16), XX, 12)
for x in (-1.6, 1.6): k.cyl(OAK, .013, .016, 2.12 - CY, (x, (2.12 + CY) / 2, 1.16), seg=12); k.lathe(OAK, [(.05, 0), (.05, .014), (.025, .03), (0, .03)], (x, CY, 1.16), seg=16)
for i in range(12):
    x = -1.45 + i * .264; y = 1.88 - (i % 3) * .05; k.tube('Twine', [(x, y, 1.16), (x, 2.11, 1.16)], .0018, 5)
    if i % 2: k.sph(['BaubleRed', 'BaubleGold', 'BaubleWine'][i % 3], .04, (x, y - .038, 1.16), seg=18); k.lathe('Brass', [(.01, 0), (.01, .012), (0, .013)], (x, y - .002, 1.16), seg=8)
    else: k.prism(OAK, [(.07 * (1 if j % 2 == 0 else .45) * math.sin(j / 12 * 2 * PI), -.066 + .07 * (1 if j % 2 == 0 else .45) * math.cos(j / 12 * 2 * PI)) for j in range(12)][::-1], .008, Tr(x, y, 1.16), bev=.001)
tag(k, -1.0, 1.47); tag(k, 1.15, 1.45)
# ================= Herrnhut star (26 points) =================
k = Kit('Star', root='Star'); A = .15; c = math.sqrt(2) - 1; core = .34
dirs = [Vector(d) for d in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]] + [Vector(d).normalized() for a in (-1, 1) for b in (-1, 1) for d in ((a, b, 0), (a, 0, b), (0, a, b))] + [Vector((a, b, c_)).normalized() for a in (-1, 1) for b in (-1, 1) for c_ in (-1, 1)]
for i, d in enumerate(dirs):
    n = 4 if i < 18 else 3; L = .62 if n == 4 else .5; up = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)); x = d.cross(up).normalized(); y = x.cross(d).normalized(); r = A * (1 if n == 4 else .82); off = PI / 4 if n == 4 else (PI / 2 if d.y < 0 else -PI / 2)
    b = [d * (core * .8) + (x * math.cos(off + j / n * 2 * PI) + y * math.sin(off + j / n * 2 * PI)) * r for j in range(n)]; V = b + [d * (core * .8 + L)]; F = [(j, (j + 1) % n, n) for j in range(n)]; k._add('StarGlow', V, F, [[(0, 0), (.2, 0), (.1, .5)]] * n, smooth=False)
k.sph('StarGlow', core * .93, seg=20); k.lathe('Brass', [(0, .855), (.03, .865), (.03, .93), (0, .94)], seg=10); k.tube('Black', [(0, .93, 0), (0, 1.35, 0)], .006, 6)
# ================= tree decorations =================
k = Kit('Gift', root='Gift'); k.box('Gift', (.3, .3, .3), bev=.006); k.box('Ribbon', (.304, .304, .05), bev=.004); k.box('Ribbon', (.05, .304, .304), bev=.004)
for s in (-1, 1): k.tube('Ribbon', [(0, .155, 0), (s * .07, .22, .01), (s * .12, .2, .015), (s * .1, .16, .01), (0, .155, 0)], .014, 6, sub=3)
k.tube('Brass', [(0, .15, 0), (0, .3, 0)], .004, 5)
k = Kit('Topper', root='Topper'); n = 8
for sgn in (1, -1):
    V = [(0, 0, sgn * .13)] + [((.62 if i % 2 == 0 else .25) * math.sin(i / 16 * 2 * PI) * (1 if i % 4 != 2 else .8), (.62 if i % 2 == 0 else .25) * math.cos(i / 16 * 2 * PI) * (1 if i % 4 != 2 else .8), 0) for i in range(16)]; k._add('StarGlow', V, [((0, 1 + (i + 1) % 16, 1 + i) if sgn > 0 else (0, 1 + i, 1 + (i + 1) % 16)) for i in range(16)], [[(0, 0)] * 3] * 16, smooth=False)
k.lathe('Gold', [(.1, -.95), (.06, -.7), (.035, -.4)], seg=12)
k = Kit('Wreath', root='Wreath'); rd = random.Random(4)                       # around a lamp post
k.tube('Pine', [(.2 * math.cos(a), 0, .2 * math.sin(a)) for a in [i / 24 * 2 * PI for i in range(24)]], .035, 8, closed=True)
for i in range(420):
    a = rd.random() * 2 * PI; b = rd.random() * 2 * PI; c_ = Vector((.2 * math.cos(a), 0, .2 * math.sin(a))); d = Vector((math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b))) + Vector((-math.sin(a), 0, math.cos(a))) * rd.uniform(-.7, .7); d.normalize(); s_ = d.cross(Vector((rd.random(), rd.random(), .3))).normalized() * .006; e = c_ + d * rd.uniform(.06, .1); k._add('Pine' if i % 3 else 'PineLight', [c_ - s_, c_ + s_, e], [(0, 1, 2)], [[(0, 0)] * 3], smooth=False)
for i in range(9): a = i / 9 * 2 * PI; k.sph(['BaubleRed', 'BaubleGold'][i % 2], .03, (.25 * math.cos(a), .02, .25 * math.sin(a)), seg=12)
for s in (-1, 1): k.tube(RED, [(0, .02, .25), (s * .06, .08, .27), (s * .12, .05, .27), (s * .06, .0, .27), (0, .02, .25)], .016, 7, sub=3); k.tube(RED, [(0, .02, .26), (s * .04, -.1, .27), (s * .07, -.2, .26)], .014, 7, sub=2)
for i in range(4): a = i * PI / 2 + .4; k.tube(IR, [(.05 * math.cos(a), 0, .05 * math.sin(a)), (.18 * math.cos(a), 0, .18 * math.sin(a))], .006, 6)
# ================= town-hall tower =================
k = Kit('Tower', root='Tower'); ST, SL = 'Stone', 'StoneLight'
k.box(ST, (4, 21.4, 4), (0, 10.9, 0), bev=.0); k.box(SL, (4.5, .9, 4.5), (0, .45, 0), bev=.08); k.box(SL, (4.35, .18, 4.35), (0, .98, 0), bev=.05)
for sx in (-1, 1):
    for sz in (-1, 1):
        for i in range(33): w = .62 if i % 2 else .42; k.box(SL, (w, .56, 1.04 - w), (sx * (2.04 - w / 2), 1.4 + i * .62, sz * (2.04 - (1.04 - w) / 2)), bev=.025, seg=1)
for y in (5.2, 9.6, 14.0): k.box(SL, (4.3, .16, 4.3), (0, y, 0), bev=.04); k.box(SL, (4.42, .1, 4.42), (0, y + .13, 0), bev=.03)
for f in range(4):
    M = R(0, f * PI / 2) @ Tr(0, 0, 2.0)
    for y in (3.0, 7.3, 11.7):
        w, h = .8, 1.7; k.box('WindowDark' if (f + int(y)) % 3 else 'WindowLit', (w, h, .02), (0, y, .015), bev=0, M=M)
        for sx in (-1, 1): k.box(SL, (.17, h + .1, .16), (sx * (w / 2 + .07), y, .06), bev=.02, M=M)
        k.box(SL, (w + .5, .16, .28), (0, y - h / 2 - .06, .1), bev=.03, M=M); k.prism(SL, [(-(w / 2 + .18), 0), (w / 2 + .18, 0), (w / 2 + .18, .16)] + [((w / 2 + .1) * math.cos(j / 8 * PI), .16 + .34 * math.sin(j / 8 * PI)) for j in range(1, 8)] + [(-(w / 2 + .18), .16)], .22, M @ Tr(0, y + h / 2, .06), bev=.015); k.box(SL, (.045, h, .05), (0, y, .04), bev=.005, M=M); k.box(SL, (w, .045, .05), (0, y + .25, .04), bev=.005, M=M)
    k.lathe(SL, [(1.34, 0), (1.52, 0), (1.55, .05), (1.5, .11), (1.38, .12), (1.34, .06)], rot=ZX, M=M @ Tr(0, 18.0, 0), seg=48); k.lathe('Gold', [(1.32, 0), (1.37, 0), (1.37, .09), (1.32, .09)], rot=ZX, M=M @ Tr(0, 18.0, 0), seg=48)
k.box(SL, (4.4, .22, 4.4), (0, 21.2, 0), bev=.06); k.box(SL, (4.8, .22, 4.8), (0, 21.6, 0), bev=.07)
for f in range(4):
    for j in range(9): k.box(SL, (.16, .24, .3), ((j - 4) * .5, 21.4, 2.2), bev=.03, seg=1, M=R(0, f * PI / 2))
    for j in range(13): k.lathe(SL, [(.05, 0), (.05, .06), (.035, .1), (.075, .28), (.04, .5), (.05, .6), (.05, .7)], ((j - 6) * .36, 21.7, 2.18), seg=10, M=R(0, f * PI / 2))
    k.box(SL, (4.62, .12, .22), (0, 22.45, 2.18), bev=.03, M=R(0, f * PI / 2))
def oc(m, r, y, h, bev=.02): octo(k, m, r, y, h, bev)
oc(ST, 1.7, 23.3, 3.2); oc(SL, 1.85, 21.95, .5)
for i in range(8):
    a = O8[i]; k.cyl(SL, .13, .11, 2.6, (1.72 * math.cos(a), 23.4, 1.72 * math.sin(a)), seg=12); M = R(0, i / 8 * 2 * PI) @ Tr(0, 0, 1.7 * math.cos(PI / 8)); k.prism('WindowLit', [(-.24, -.7), (.24, -.7), (.24, .45)] + [(.24 * math.cos(j / 8 * PI), .45 + .24 * math.sin(j / 8 * PI)) for j in range(1, 8)] + [(-.24, .45)], .03, M @ Tr(0, 23.5, .01), bev=0)
    for sx in (-1, 1): k.box(SL, (.08, 1.25, .1), (sx * .28, 23.38, .03), bev=.012, M=M)
    k.box(SL, (.74, .09, .16), (0, 22.74, .05), bev=.015, M=M); k.box(SL, (.05, 1.4, .04), (0, 23.5, .03), bev=0, M=M)
oc(SL, 1.98, 24.95, .16); oc(SL, 2.08, 25.1, .14)
prof = [(2.02, 25.17), (2.0, 25.3), (1.86, 25.7), (1.74, 26.1), (1.78, 26.4), (1.72, 26.8), (1.4, 27.3), (.95, 27.65), (.66, 27.85), (.62, 27.95)]
q8 = lambda r, y, a: (r * (math.cos(PI / 8) / math.cos((a) % (PI / 4) - PI / 8)), y); k.lathe('CopperGreen', prof, seg=64, fn=q8)
for a in [i / 8 * 2 * PI for i in range(8)]: k.tube('CopperGreen', [(math.sin(a) * r * 1.005, y, math.cos(a) * r * 1.005) for r, y in prof], .035, 6)
k.lathe(SL, [(.62, 27.9), (.66, 27.98), (.5, 28.02), (0, 28.02)], seg=24)
for i in range(8): a = i / 8 * 2 * PI; k.cyl(SL, .06, .05, .95, (.46 * math.cos(a), 28.45, .46 * math.sin(a)), seg=10)
k.lathe('WindowLit', [(.3, 28.0), (.3, 28.9)], seg=12); k.lathe('CopperGreen', [(0, 28.88), (.6, 28.88), (.62, 28.95), (.5, 29.1), (.34, 29.3), (.3, 29.5), (.18, 29.75), (.06, 30.3), (.04, 31.2), (0, 31.2)], seg=24); k.sph('Gold', .2, (0, 30.6, 0), seg=18); k.box('Gold', (.7, .3, .02), (.32, 31.15, 0), bev=.004); k.cyl('Gold', .03, .02, .7, (0, 31.3, 0), seg=8)
# ================= dormer (front +z, 1.1 m wide) and chimney =================
k = Kit('Dormer', root='Dormer'); k.box('Trim', (1.1, 1.3, 1.4), (0, .55, 0), bev=.0); k.box('RoofTile', (.0, .0, .0), (0, 0, 0), bev=0) if 0 else None
for sx in (-1, 1): k.box('Trim', (.12, 1.1, .08), (sx * .43, .55, .73), bev=.012); k.box('RoofTile', (.1, .05, 1.75), (0, 0, 0), bev=0) if 0 else None
k.box('Trim', (1.0, .1, .18), (0, .05, .76), bev=.015); k.box('Trim', (1.24, .12, .16), (0, 1.17, .74), bev=.02); k.prism('Trim', [(-.66, 0), (.66, 0), (0, .55)], .1, Tr(0, 1.22, .7), bev=.015); k.box('Window', (.7, .9, .02), (0, .58, .705), bev=0); k.box('Trim', (.05, .92, .04), (0, .58, .725), bev=.005); k.box('Trim', (.72, .05, .04), (0, .74, .725), bev=.005)
for sx in (-1, 1): L = math.hypot(.78, .62); k.box('RoofTile', (L, .06, 1.75), (sx * .39, 1.503, -.02), R(0, 0, -sx * math.atan2(.62, .78)), bev=.01, grain='z'); k.box('Snow', (L * .8, .05, 1.6), (sx * .36, 1.566, -.04), R(0, 0, -sx * math.atan2(.62, .78)), bev=.024, seg=2)
k = Kit('Chimney', root='Chimney'); k.box('Brick', (.62, 1.9, .62), (0, -.1, 0), bev=.01); k.box('Brick', (.74, .12, .74), (0, .72, 0), bev=.012); k.box('Brick', (.68, .1, .68), (0, .88, 0), bev=.012); k.box('StoneLight', (.8, .07, .8), (0, .97, 0), bev=.015)
for sx in (-1, 1): k.lathe('Brick', [(.11, 1.0), (.1, 1.3), (.13, 1.33), (.12, 1.38), (.08, 1.38), (.08, 1.2)], (sx * .17, 0, 0), seg=16)
k.box('Snow', (.72, .05, .3), (0, 1.02, -.2), bev=.022)
# ================= bench: bent slats bolted to cast-iron sides =================
k = Kit('Bench', root='Bench'); WD, CI = 'SlatWood', 'CastIron'
for i in range(5):
    z = -.17 + i * .087; y = .455 - .006 * math.cos((i - 2) * .9) + (.0 if i < 4 else -.008); k.box(WD, (1.62, .032, .076), (0, y, z), R(.10 if i == 4 else -.06 if i == 0 else 0), bev=.008, grain='x')
    for sx in (-.68, .68): k.lathe('Steel', [(.009, 0), (.008, .003), (0, .004)], (sx, y + .015, z), seg=8)
for i in range(4): q = i * .105; k.box(WD, (1.62, .084, .028), (0, .57 + q, -.226 - q * .27), R(-.26), bev=.008, grain='x')
for sx in (-.68, .68):
    k.tube(CI, [(sx, .012, .235), (sx, .1, .2), (sx, .25, .165), (sx, .36, .19), (sx, .43, .2)], .017, 8, sub=4); k.tube(CI, [(sx, .012, -.25), (sx, .15, -.215), (sx, .32, -.2), (sx, .44, -.21), (sx, .6, -.252), (sx, .93, -.342), (sx, .955, -.37)], .017, 8, sub=4)
    k.box(CI, (.034, .03, .43), (sx, .424, -.005), bev=.008); k.tube(CI, [(sx, .43, .19), (sx, .55, .2), (sx, .645, .19), (sx, .665, .1), (sx, .655, -.1), (sx, .66, -.262)], .014, 8, sub=4); k.tube(CI, [(sx, .15, -.215), (sx, .22, -.1), (sx, .19, .05), (sx, .25, .165)], .011, 7, sub=4)
    k.tube(CI, [(sx + .0, .3 + .055 * math.cos(a) * (1 - a / 14), .0 + .055 * math.sin(a) * (1 - a / 14)) for a in [j * .5 for j in range(20)]], .008, 6); k.tube(CI, [(sx, .35, 0), (sx, .42, 0)], .009, 6); k.tube(CI, [(sx, .205, .0), (sx, .26, 0)], .009, 6)
    for z in (-.25, .235): k.lathe(CI, [(.036, 0), (.036, .008), (.022, .018), (0, .02)], (sx, 0, z), seg=14)
k.cyl(CI, .009, .009, 1.36, (0, .2, .02), XX, 8)
# ================= standing table =================
k = Kit('Table', root='Table')
for i in range(4): M = R(0, i * PI / 2 + PI / 4); k.tube(CI, [(.03, .11, 0), (.12, .075, 0), (.25, .035, 0), (.33, .022, 0)], lambda q: .026 - .008 * q, 9, sub=4, M=M); k.lathe(CI, [(.036, 0), (.036, .012), (.02, .024), (0, .026)], (.335, 0, 0), seg=14, M=M)
k.lathe(CI, [(0, .045), (.07, .05), (.085, .08), (.06, .13), (.043, .17), (.04, .3), (.052, .32), (.058, .345), (.052, .37), (.038, .39), (.034, .66), (.045, .68), (.05, .7), (.045, .72), (.034, .74), (.034, .98), (.055, 1.02), (.1, 1.055), (.17, 1.07), (.17, 1.078), (0, 1.078)], seg=24)
for i in range(3): M = R(0, i * 2 * PI / 3 + .3); k.box(CI, (.34, .02, .03), (.19, 1.072, 0), bev=.004, M=M)
for i in range(7): x0 = -.43 + i * .1229; x1 = x0 + .1205; cl = lambda x: math.sqrt(max(0, .43 ** 2 - x * x)); pts = [(x0 + (x1 - x0) * j / 6, -cl(x0 + (x1 - x0) * j / 6)) for j in range(7)] + [(x1 - (x1 - x0) * j / 6, cl(x1 - (x1 - x0) * j / 6)) for j in range(7)]; k.prism('TableWood', pts, .034, Tr(0, 1.098, 0) @ R(-PI / 2), bev=.004, grain=1)
k.lathe(CI, [(.428, 1.083), (.4345, 1.083), (.4345, 1.112), (.428, 1.112)], seg=48)
# ================= fire drum on bricks =================
k = Kit('Barrel', root='Barrel')
rib = lambda r, y, a: (r * (1 + .004 * math.sin(a * 5 + y * 9) + .003 * math.sin(a * 11)), y)
k.lathe('Drum', [(0, .085), (.31, .085), (.325, .08), (.33, .09), (.325, .11), (.325, .3), (.337, .315), (.337, .335), (.325, .35), (.325, .55), (.337, .565), (.337, .585), (.325, .6), (.325, .83), (.334, .84), (.334, .855), (.322, .86), (.312, .85), (.31, .7), (.31, .6)], seg=48, fn=rib)
for i in range(3): M = R(0, i * 2 * PI / 3 + .4); k.box('Brick', (.2, .085, .1), (.22, .0425, 0), bev=.006, M=M)
for row, y in ((0, .22), (1, .45)):
    for i in range(9): M = R(0, (i + row * .5) / 9 * 2 * PI); k.lathe('Ember', [(.03, 0), (.028, .003), (0, .004)], (0, y, .3255), ZX, 12, M=M); k.lathe('Rust', [(.028, 0), (.037, 0), (.036, .005), (.029, .006)], (0, y, .3245), ZX, 14, M=M)
k.surf('Ember', lambda u, v: (math.cos(u * 2 * PI) * v * .315, .7 + .03 * math.sin(u * 14 + v * 9) * (1 - v) + .02 * (1 - v), math.sin(u * 2 * PI) * v * .315), 28, 6, flip=False)
rb = random.Random(8)
for i in range(9): a = i * 2.4; r = .05 + .16 * rb.random(); k.cyl('Charred', .032, .026, .3 + .1 * rb.random(), (math.cos(a) * r * .6, .76 + .02 * (i % 3), math.sin(a) * r * .6), R(rb.uniform(-.5, .5), rb.random() * 6, PI / 2 - rb.uniform(.1, .5)), 9)
for i in range(16): a = rb.random() * 6.28; r = rb.random() * .27; k.box('Charred', (.05, .035, .04), (math.cos(a) * r, .725, math.sin(a) * r), R(rb.random() * 3, rb.random() * 3, 0), bev=.006, seg=1)
build(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/square.glb'), dist=.35, rays=24, ground=False)
