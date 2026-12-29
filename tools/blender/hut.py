# market hut (3.6 m wide, scaled in x for other widths) – plank walls with battens, corner posts, counter, propped shutter,
# shake roof with snow and icicles, carved valance and gable boards. Hut-local three.js coords (front = +z)
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
random.seed(11)
reset()
W, D, H = 3.6, 2.4, 2.4
RISE, OV = .9, .35
RUN = D / 2 + OV; SL = math.hypot(RUN, RISE); ANG = math.atan2(RISE, RUN); XW = W / 2 + OV
wood = mat('Wood', '#8e6248', 0, .8); woodD = mat('WoodDark', '#5a3826', 0, .85)
shingle = mat('Shingle', '#6b4a36', 0, .85); shingle2 = mat('ShingleDark', '#4e3426', 0, .9)
snow = mat('Snow', '#f4f7fc', 0, .95); ice = mat('Ice', '#cfe6f5', 0, .08, .78); iron = mat('Iron', '#1c1d21', .7, .45)
pine = mat('Pine', '#1f4a2a', 0, 1); berry = mat('Berry', '#b5121b', .3, .4)
root = empty('Hut', 0, 0, 0)
def sp(s, x, d, h=0):
    z = s * d * math.cos(ANG); y = H + RISE - d * math.sin(ANG)
    return Vector((x, y + h * math.cos(ANG), z + h * s * math.sin(ANG)))

# ---------- shell: floor, plank walls with vertical battens, corner posts ----------
S = MB('Shell', uv_scale=.95)
S.box(woodD, (W + .1, .16, D + .1), (0, .08, 0))
for (x, z, w, d) in [(0, -D / 2, W, .06), (-W / 2, 0, .06, D), (W / 2, 0, .06, D)]:
    S.box(wood, (w, H, d), (x, H / 2, z))
for i in range(int(W / .3) + 1):                                   # battens on the back
    S.box(woodD, (.04, H - .05, .03), (-W / 2 + .15 + i * .3, H / 2, -D / 2 - .045))
for sx in (-1, 1):
    for i in range(int(D / .3)): S.box(woodD, (.03, H - .05, .04), (sx * (W / 2 + .045), H / 2, -D / 2 + .2 + i * .3))
for x in (-W / 2, W / 2):
    for z in (-D / 2, D / 2): S.box(woodD, (.14, H + .05, .14), (x, (H + .05) / 2, z))
# front: lower wall of horizontal boards, counter with a front lip, upper header beam
for i in range(7): S.box(wood, (W, .14, .05), (0, .22 + i * .135, D / 2), R(.04, 0, 0))
S.box(woodD, (W + .16, .07, .55), (0, 1.1, D / 2 + .04)); S.box(woodD, (W + .16, .05, .03), (0, 1.07, D / 2 + .31))
for x in (-W / 2 + .4, 0, W / 2 - .4): S.box(woodD, (.05, .3, .05), (x, .92, D / 2 + .2), R(-.6, 0, 0))       # counter brackets
S.box(woodD, (W + .1, .18, .08), (0, H - .09, D / 2 + .02))
# shutter flap propped open above the counter (awning), with two iron struts
fl = sp(1, 0, 0)
S.done(root)

# ---------- roof: deck, shakes, ridge, gable boards with a scalloped edge, finials ----------
Rf = MB('Roof', uv_scale=.95)
for s in (1, -1):
    Rf.box(woodD, (XW * 2, .04, SL + .02), sp(s, 0, SL / 2, -.02), R(s * ANG))
    rows = 9; step = (SL + .04) / rows
    for r in range(rows):
        d = .03 + r * step + step * .5; x = -XW - random.random() * .1
        while x < XW:
            w = min(random.uniform(.14, .24), XW - x)
            if w > .03:
                Rf.box(shingle if random.random() > .2 else shingle2, (w - .008, .016, step * 1.5), sp(s, x + w / 2, d, .012),
                       R(s * ANG + s * random.uniform(.03, .07), random.uniform(-.03, .03), random.uniform(-.02, .02)))
            x += w
Rf.box(woodD, (XW * 2 + .1, .09, .11), (0, H + RISE - .01, 0))
for sx in (-1, 1):
    X = sx * (W / 2 + .04)
    z = -D / 2 + .07
    while z < D / 2 - .05:                                           # gable triangle boards
        h = RISE * (1 - abs(z) / RUN) - .01
        if h > .03: Rf.box(wood, (.04, h, .13), (X, H + h / 2, z))
        z += .14
    for s in (1, -1):
        L = SL + .04; n = 12
        pts = [(L / 2 - i / n * L, .07) for i in range(n + 1)] + [(-L / 2 + i / (n * 4) * L, -.06 + .03 * math.sin((i % 4) / 4 * math.pi)) for i in range(n * 4 + 1)]
        M = Matrix.Translation(sp(s, sx * (XW + .02), SL / 2, -.02)) @ R(s * ANG, 0, 0) @ R(0, -math.pi / 2, 0)
        Rf.prism(woodD, pts, .04, M)
    a = Vector((sx * (XW + .02), H + RISE + .02, 0))
    Rf.cyl(woodD, .03, .024, .3, Matrix.Translation(a + Vector((0, .1, 0))), seg=10)
    Rf.cyl(berry, .035, .035, .05, Matrix.Translation(a + Vector((0, .27, 0))), seg=12)
# scalloped valance on the front eave
L = XW * 2; n = 20
pts = [(L / 2, 0), (-L / 2, 0)] + [(-L / 2 + i / (n * 6) * L, -.06 - .05 * math.sin((i % 6) / 6 * math.pi)) for i in range(n * 6 + 1)]
Rf.prism(wood, pts, .03, Matrix.Translation(sp(1, 0, SL, -.03) + Vector((0, 0, .01))))
Rf.done(root)

# ---------- snow, ridge cap, icicles ----------
N = MB('Snow')
def noise(x, z): return .012 * math.sin(x * 3.1 + z * 1.7) + .008 * math.sin(x * 7.3 - z * 5.1) + .005 * math.sin(x * 13.7 + z * 9.4)
for s in (1, -1):
    def P(u, v, s=s):
        x = -XW + .05 + u * (XW * 2 - .1)
        edge = .6 + .12 * math.sin(x * 2.1 + s) + .06 * math.sin(x * 5.3 + 1) + .03 * math.sin(x * 12.7)
        d = .04 + v * SL * edge; th = .05 + noise(x, d)
        k = max(0, (v - .85) / .15)
        return sp(s, x, d, .03 + th * math.cos(k * math.pi / 2))
    N.grid(snow, (lambda u, v: P(u, 1 - v)) if s == 1 else (lambda u, v: P(1 - u, 1 - v)), 40, 12)
seg = 40
for i in range(seg):
    x0 = -XW + .04 + i / seg * (XW * 2 - .08); x1 = -XW + .04 + (i + 1) / seg * (XW * 2 - .08)
    for j in range(8):
        a0, a1 = j / 8 * math.pi, (j + 1) / 8 * math.pi
        q = lambda x, a: Vector((x, H + RISE + .03 + math.sin(a) * (.09 + noise(x, a)) * .7, math.cos(a) * (.09 + noise(x, a))))
        N._face([q(x0, a0), q(x1, a0), q(x1, a1), q(x0, a1)], snow, True)
for s in (1, -1):
    x = -XW + .1
    while x < XW - .1:
        Lc = random.choice([.04, .06, .08, .12, .18, .24]) * random.uniform(.8, 1.1)
        p = sp(s, x, SL + .01, .02) + Vector((0, -.01, 0))
        N.cyl(ice, 0, random.uniform(.008, .015), Lc, Matrix.Translation(p + Vector((0, -Lc / 2, 0))), seg=6)
        x += random.uniform(.07, .22)
N.done(root)

# ---------- pine garland with red berries along the counter header ----------
G = MB('Garland')
for i in range(70):
    t = i / 69; x = -W / 2 + t * W; y = H - .22 - abs(math.sin(t * math.pi * 3)) * .1
    for k in range(3):
        G.cyl(pine, .035, 0, .1, Matrix.Translation((x + random.uniform(-.03, .03), y + random.uniform(-.03, .03), D / 2 + .1)) @ R(random.uniform(-2, 2), 0, random.uniform(-2, 2)), seg=4, smooth=False)
    if i % 6 == 3: G.cyl(berry, .02, .02, .03, Matrix.Translation((x, y - .036, D / 2 + .14)), seg=8)
G.done(root)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/hut.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/hut.glb')
if '--preview' in sys.argv: preview('/tmp/blend/hut.png', eye=(3.5, 3.0, 5.5), at=(0, 1.6, 0), size=(900, 620), lens=35)
