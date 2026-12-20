# spruces: trunk + whorls of drooping branches made of needle cards with side twigs and snow on top
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
reset()
needle = mat('Needles', '#2a5236', 0, .9); needle2 = mat('NeedlesDark', '#1c3a26', 0, .95); bark = mat('Bark', '#4a3020', 0, .95); snow = mat('Snow', '#f2f6fb', 0, .95)

def branch(B, base, ang, length, width, droop, tilt, m, snowy, rnd):
    # a strip of quads curving down, plus side twigs; returns nothing
    seg = 5; d = Vector((math.cos(ang), 0, math.sin(ang))); side = Vector((-d.z, 0, d.x))
    def P(t):
        return base + d * (length * t) + Vector((0, tilt * length * t - droop * length * t * t, 0))
    pts = [P(i / seg) for i in range(seg + 1)]
    for i in range(seg):
        w0 = width * (1 - i / seg * .7); w1 = width * (1 - (i + 1) / seg * .7)
        a, b = pts[i], pts[i + 1]
        q = [a - side * w0, a + side * w0, b + side * w1, b - side * w1]
        B._face([q[0], q[3], q[2], q[1]], m)
        if snowy and i < seg - 1:
            up = Vector((0, .012 + width * .05, 0)); s0 = w0 * .55; s1 = w1 * .55
            B._face([a - side * s0 + up, b - side * s1 + up, b + side * s1 + up, a + side * s0 + up], snow)
    for k in range(int(seg * 2.4)):                                    # side twigs, alternating
        t = .1 + k / (seg * 2.4) * .85; p = P(t); sd = 1 if k % 2 else -1
        tw = d.lerp(side * sd, .7).normalized(); L2 = length * (1 - t) * .55 + width * 1.5
        e = p + tw * L2 + Vector((0, -droop * L2 * .6, 0)); s2 = Vector((-tw.z, 0, tw.x)) * width * .8
        B._face([p - s2, e - s2 * .3, e + s2 * .3, p + s2], m if rnd.random() > .3 else needle2)

def spruce(name, H, R0, whorls, per, wid, snowy=True, seed=1):
    rnd = random.Random(seed); root = empty(name, 0, 0, 0)
    B = MB(name + 'Mesh', uv_scale=.6)
    B.cyl(bark, H * .025, H * .006, H * .96, Matrix.Translation((0, H * .48, 0)), seg=10)
    for w in range(whorls):
        t = w / whorls; y = H * (.08 + t * .86)
        rad = R0 * (1 - t) ** 1.05 + H * .02
        n = max(4, int(per * (1 - t * .5)))
        for k in range(n):
            ang = k / n * 2 * math.pi + rnd.uniform(-.3, .3) + w * .7
            branch(B, Vector((0, y, 0)), ang, rad * rnd.uniform(.85, 1.08), wid * (1 - t * .45),
                   droop=.45 + rnd.uniform(-.08, .08), tilt=.18 - t * .1, m=needle if rnd.random() > .35 else needle2, snowy=snowy, rnd=rnd)
    # dense inner volume so no sky shows through the crown
    for j in range(10):
        y0 = H * (.08 + j / 10 * .86); r0 = R0 * (1 - j / 10) ** 1.05 * .72 + H * .01
        B.cyl(needle2, r0, r0 * .35, H * .14, Matrix.Translation((0, y0 + H * .03, 0)), seg=12, caps=False)
    # leader tip
    B.cyl(needle, H * .02, 0, H * .07, Matrix.Translation((0, H * .965, 0)), seg=6)
    B.done(root)
    return root

big = spruce('BigTree', 13.5, 3.65, 40, 12, .62, seed=4)
fir = spruce('Fir', 1.0, .36, 15, 9, .06, seed=9)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/trees.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/trees.glb')
if '--preview' in sys.argv:
    import bpy
    bpy.data.objects['Fir'].location = (6, 0, 0); bpy.data.objects['Fir'].scale = (3, 3, 3)
    preview('/tmp/blend/tree.png', eye=(3, 7, 22), at=(3, 6, 0), size=(900, 900), lens=40)
