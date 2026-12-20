# historic cast-iron street lamp (Görlitz style): fluted base, column with rings, ladder bar, hexagonal lantern with crown
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
reset()
iron = mat('Iron', '#1b1d22', .6, .5); glass = mat('LampGlass', '#ffe2a8', 0, .3, 1, emit=(1, .75, .45)); gold = mat('Gold', '#c9a050', .9, .3)
root = empty('Lamp', 0, 0, 0)
L = MB('LampMesh')
def lathe(m, prof, seg=16, y0=0):
    # prof: [(r, y)] revolved around y, built as quads
    pts = [[Vector((r * math.cos(a), y0 + y, r * math.sin(a))) for a in [i / seg * 2 * math.pi for i in range(seg)]] for r, y in prof]
    for a, b in zip(pts, pts[1:]):
        for i in range(seg):
            j = (i + 1) % seg; L._face([a[i], b[i], b[j], a[j]], m, True)
# base: stepped plinth, bell and fluting
lathe(iron, [(0, 0), (.24, 0), (.24, .06), (.2, .08), (.2, .14), (.17, .16), (.15, .3), (.12, .42), (.1, .5), (.13, .53), (.13, .57), (.07, .6), (0, .6)], 24)
for i in range(12):
    a = i / 12 * 2 * math.pi
    L.box(iron, (.025, .3, .02), (math.cos(a) * .145, .3, math.sin(a) * .145), R(0, -a, 0) @ R(0, 0, .12), taper=.3)
# column: tapered shaft with decorative rings
L.cyl(iron, .07, .05, 3.0, Matrix.Translation((0, 2.1, 0)), seg=16)
for y, r in ((.75, .085), (1.4, .075), (2.6, .07), (3.4, .065)):
    L.cyl(iron, r, r, .04, Matrix.Translation((0, y, 0)), seg=16); L.cyl(iron, r * .9, r * .9, .02, Matrix.Translation((0, y + .035, 0)), seg=16)
# ladder rest bar under the lantern + scroll brackets
L.cyl(iron, .016, .016, .7, Matrix.Translation((0, 3.55, 0)) @ R(0, 0, math.pi / 2), seg=8)
for sx in (-1, 1): L.cyl(gold, .03, .03, .03, Matrix.Translation((sx * .35, 3.55, 0)) @ R(0, 0, math.pi / 2), seg=10)
for k in range(4):
    a = k * math.pi / 2
    for j in range(8):
        t0, t1 = j / 8, (j + 1) / 8
        p = lambda t: Vector((math.cos(a) * (.05 + .17 * t), 3.6 + .14 * math.sin(t * math.pi * .9), math.sin(a) * (.05 + .17 * t)))
        L.cyl(iron, .011, .011, (p(t1) - p(t0)).length, Matrix.Translation((p(t0) + p(t1)) / 2) @ (p(t1) - p(t0)).to_track_quat('Y', 'Z').to_matrix().to_4x4(), seg=6)
# lantern: hexagonal, glass panes widening upward, frame bars, crown and finial
y0 = 3.72
L.cyl(iron, .12, .17, .06, Matrix.Translation((0, y0, 0)), seg=6, smooth=False)
L.cyl(glass, .17, .25, .5, Matrix.Translation((0, y0 + .28, 0)), seg=6, smooth=False, caps=False)
for i in range(6):
    a = i / 6 * 2 * math.pi
    b0 = Vector((math.cos(a) * .175, y0 + .03, math.sin(a) * .175)); b1 = Vector((math.cos(a) * .255, y0 + .53, math.sin(a) * .255))
    L.cyl(iron, .012, .012, (b1 - b0).length, Matrix.Translation((b0 + b1) / 2) @ (b1 - b0).to_track_quat('Y', 'Z').to_matrix().to_4x4(), seg=6)
L.cyl(iron, .27, .27, .04, Matrix.Translation((0, y0 + .55, 0)), seg=6, smooth=False)
L.cyl(iron, .3, .05, .22, Matrix.Translation((0, y0 + .68, 0)), seg=6, smooth=False)
for i in range(6):
    a = i / 6 * 2 * math.pi + math.pi / 6
    L.cyl(iron, .02, 0, .1, Matrix.Translation((math.cos(a) * .27, y0 + .62, math.sin(a) * .27)), seg=4, smooth=False)
L.cyl(iron, .04, .04, .05, Matrix.Translation((0, y0 + .82, 0)), seg=10)
L.cyl(gold, .035, .0, .14, Matrix.Translation((0, y0 + .91, 0)), seg=10)
L.done(root)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/lamp.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/lamp.glb')
if '--preview' in sys.argv: preview('/tmp/blend/lamp.png', eye=(1.6, 2.6, 3.2), at=(0, 2.4, 0), size=(500, 800), lens=35)
