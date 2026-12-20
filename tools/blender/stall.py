# U Hoťáka stall – roof, snow, icicles, carved gables/valance, brackets, lanterns (stall-local three.js coords)
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, T
from mb import MB, R
from mathutils import Vector, Matrix
random.seed(7)
reset()
W, D, EAVE = 6.4, 3.0, 2.62
Y0, RISE, RUN = EAVE + .2, .7, D / 2 + .5            # eave height, roof rise, half span (as the old JS roof)
SL = math.hypot(RUN, RISE); ANG = math.atan2(RISE, RUN)
XW = (W + .6) / 2                                    # half roof length

shingle = mat('Shingle', '#6b4a36', 0, .85); shingle2 = mat('ShingleDark', '#4e3426', 0, .9)
wood = mat('Wood', '#8e6248', 0, .75); woodD = mat('WoodDark', '#5a3826', 0, .8)
snow = mat('Snow', '#f4f7fc', 0, .95); ice = mat('Ice', '#cfe6f5', 0, .08, .78)
iron = mat('Iron', '#1c1d21', .7, .45); gold = mat('Gold', '#d9a84a', .9, .3)
glow = mat('LanternGlow', '#ffd9a0', 0, .4, 1, emit=(1, .72, .38))

def slope_pt(s, x, d, h=0):
    # point on slope s (+1 front, -1 back): x along ridge, d = distance down from the ridge, h = offset along the roof normal
    z = s * d * math.cos(ANG); y = Y0 + RISE - d * math.sin(ANG)
    nz, ny = s * math.sin(ANG), math.cos(ANG)
    return Vector((x, y + h * ny, z + h * nz))

# ---------- shingles (wood shakes, 14 overlapping rows per slope, random widths and tilt) ----------
S = MB('RoofShingles', uv_scale=.95)
for s in (1, -1):
    rows = 14; step = (SL + .06) / rows
    for r in range(rows):
        d = .04 + r * step + step * .5; x = -XW - random.random() * .1
        while x < XW:
            w = random.uniform(.13, .24); w = min(w, XW - x)
            if w > .03:
                L = step * 1.55; c = slope_pt(s, x + w / 2, d, .012 + r * .0)
                rot = R(s * ANG + s * random.uniform(.03, .07), random.uniform(-.03, .03), random.uniform(-.02, .02))
                S.box(shingle if random.random() > .18 else shingle2, (w - .008, .016, L), c, rot)
            x += w
# roof deck under the shakes (closes gaps, also the ceiling seen from inside)
for s in (1, -1):
    c = slope_pt(s, 0, SL / 2 + .03, -.02); S.box(woodD, (XW * 2, .04, SL + .06), c, R(s * ANG))
S.done()

# ---------- snow: soft layer on both slopes with a rounded, drooping eave edge and a ridge cap ----------
N = MB('RoofSnow')
def noise(x, z): return .012 * math.sin(x * 3.1 + z * 1.7) + .008 * math.sin(x * 7.3 - z * 5.1) + .005 * math.sin(x * 13.7 + z * 9.4)
for s in (1, -1):
    def P(u, v, s=s):
        x = -XW + .06 + u * (XW * 2 - .12)
        edge = .62 + .1 * math.sin(x * 2.3) + .06 * math.sin(x * 5.7 + 1) + .03 * math.sin(x * 13.1)   # ragged lower edge
        d = .05 + v * (SL * edge)
        thick = .05 + noise(x, d)
        p = slope_pt(s, x, d, .035 + thick)
        if v > .85:   # soft rounded lower edge
            k = (v - .85) / .15; p = slope_pt(s, x, d, .035 + thick * math.cos(k * math.pi / 2))
        return p
    if s == 1: N.grid(snow, lambda u, v: P(u, 1 - v), 70, 18)
    else: N.grid(snow, lambda u, v: P(1 - u, 1 - v), 70, 18)
# ridge cap
seg = 70
for i in range(seg):
    x0 = -XW + .04 + i / seg * (XW * 2 - .08); x1 = -XW + .04 + (i + 1) / seg * (XW * 2 - .08)
    for a0, a1 in [(j / 10 * math.pi, (j + 1) / 10 * math.pi) for j in range(10)]:
        def q(x, a): rr = .11 + noise(x, a) * 1.5; return Vector((x, Y0 + RISE + .03 + math.sin(a) * rr * .7, math.cos(a) * rr))
        N._face([q(x0, a0), q(x1, a0), q(x1, a1), q(x0, a1)], snow, True)
N.done()

# ---------- icicles along both eaves ----------
I = MB('Icicles')
for s in (1, -1):
    x = -XW + .1
    while x < XW - .1:
        L = random.choice([.04, .06, .08, .1, .14, .2, .26]) * random.uniform(.8, 1.1); r = random.uniform(.008, .016)
        p = slope_pt(s, x, SL + .01, .02) + Vector((0, -.01, 0))
        I.cyl(ice, 0, r, L, Matrix.Translation(p + Vector((0, -L / 2, 0))), seg=6)
        x += random.uniform(.06, .2)
I.done()

# ---------- gables: vertical boards, carved barge boards, finials ----------
G = MB('Gables', uv_scale=.95)
for sx in (1, -1):
    X = sx * (W / 2 + .03)
    z = -RUN + .1
    while z < RUN - .1:
        w = .14; h = RISE * (1 - abs(z) / RUN) - .02
        if h > .03: G.box(wood, (.04, h, w - .012), (X, Y0 + h / 2, z))
        z += w
    # barge boards following both slopes, with scalloped lower edge
    for s in (1, -1):
        L = SL + .06; pts = [(-L / 2, .09)]
        n = 16
        for i in range(n + 1):
            t = -L / 2 + i / n * L; pts.append((t, .09))
        pts = [(L / 2, .09)]
        pts += [(-L / 2 + (n - i) / n * L, .09) for i in range(n + 1)]
        for i in range(n * 4 + 1):
            t = -L / 2 + i / (n * 4) * L; k = (i % 4) / 4
            pts.append((t, -.07 + .035 * math.sin(k * math.pi)))
        pts = pts[1:]
        c = slope_pt(s, sx * (XW + .02), SL / 2, -.02)
        M = Matrix.Translation(c) @ R(s * ANG, 0, 0) @ R(0, -math.pi / 2, 0)
        G.prism(woodD, pts, .045, M)
    # finial at the apex: turned post with a gold ball
    a = Vector((sx * (XW + .02), Y0 + RISE + .02, 0))
    G.cyl(woodD, .035, .028, .34, Matrix.Translation(a + Vector((0, .1, 0))), seg=10)
    G.cyl(woodD, .05, .05, .04, Matrix.Translation(a + Vector((0, .26, 0))), seg=12)
    G.cyl(gold, .03, 0, .14, Matrix.Translation(a + Vector((0, .35, 0))), seg=10)
# ridge beam
G.box(woodD, (XW * 2 + .1, .1, .12), (0, Y0 + RISE - .02, 0))
G.done()

# ---------- carved valance under the front fascia + knee brackets on the front posts ----------
V = MB('Valance', uv_scale=.95)
FZ = D / 2 + .33
pts = [(W / 2 + .2, 0), (-W / 2 - .2, 0)]
n = 32; L = W + .4
for i in range(n * 6 + 1):
    t = -L / 2 + i / (n * 6) * L; k = (i % 6) / 6
    pts.append((t, -.07 - .06 * math.sin(k * math.pi)))
V.prism(wood, pts, .03, Matrix.Translation((0, EAVE - .08, FZ + .02)))
# small drilled-look dots (gold studs) along the valance
for i in range(n):
    x = -L / 2 + (i + .5) / n * L
    V.cyl(gold, .012, .012, .012, Matrix.Translation((x, EAVE - .13, FZ + .04)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), seg=8)
# knee brackets (curved braces) from the front posts to the fascia
for px in (-W / 2 + .06, -.45, W / 2 - .06):
    for sd in (1, -1):
        if (px < -3 and sd < 0) or (px > 3 and sd > 0): continue
        prof = [(0, 0), (.05, 0)]
        for i in range(9):
            a = i / 8 * math.pi / 2; prof.append((.05 + .33 * (1 - math.cos(a)), .33 * math.sin(a) * 0 + (.33 - .33 * math.cos(math.pi / 2 - a))))
        prof += [(.42, .4), (0, .4)]
        # simpler sturdy shape: quarter-circle cut-out bracket
        prof = [(0, 0), (.06, 0)] + [(.06 + .3 * (1 - math.cos(a)), .3 * math.sin(a)) for a in [j / 10 * math.pi / 2 for j in range(1, 11)]] + [(.38, .36), (0, .36)]
        M = Matrix.Translation((px + sd * .065, EAVE - .5, D / 2 + .08)) @ Matrix.Scale(1, 4) @ (R(0, 0, 0) if sd > 0 else R(0, math.pi, 0))
        V.prism(woodD, prof, .05, M)
# post bases and capitals
for px in (-W / 2 + .06, -.45, W / 2 - .06):
    V.box(woodD, (.19, .08, .19), (px, .22, D / 2 + .08)); V.box(woodD, (.17, .03, .17), (px, .27, D / 2 + .08))
    V.box(woodD, (.19, .07, .19), (px, EAVE - .52, D / 2 + .08))
V.done()

# ---------- two iron lanterns on brackets at the front corners ----------
Lt = MB('Lanterns')
for sx in (1, -1):
    base = Vector((sx * (W / 2 + .2), 2.05, D / 2 + .1))
    Lt.box(iron, (.3, .025, .025), base + Vector((-sx * .12, .25, 0)))           # wall arm
    Lt.box(iron, (.02, .1, .02), base + Vector((0, .2, 0)))
    Lt.cyl(iron, .085, .02, .09, Matrix.Translation(base + Vector((0, .13, 0))), seg=4, smooth=False)   # pyramid roof
    Lt.cyl(iron, .03, .03, .03, Matrix.Translation(base + Vector((0, .19, 0))), seg=8)
    for cx in (-1, 1):
        for cz in (-1, 1): Lt.box(iron, (.012, .2, .012), base + Vector((cx * .055, 0, cz * .055)))
    Lt.box(iron, (.13, .02, .13), base + Vector((0, -.1, 0)))
    Lt.cyl(iron, .03, .0, .06, Matrix.Translation(base + Vector((0, -.14, 0))) @ Matrix.Rotation(math.pi, 4, 'X'), seg=4, smooth=False)
    Lt.box(glow, (.1, .18, .1), base)                                               # glowing glass
    Lt.cyl(mat('Candle', '#f4ead2', 0, .6), .018, .018, .07, Matrix.Translation(base + Vector((0, -.05, 0))), seg=10)
Lt.done()

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/stall.glb') if 'tools' in __file__ else '/home/user/u-hotaka/assets/models/stall.glb'
export(out)
if '--preview' in sys.argv: preview('/tmp/blend/stall.png', eye=(5.5, 4.2, 8.5), at=(0, 2.4, 0), size=(1000, 620), lens=32)
