# hot chocolate dispenser – steel base, glass bowl with chocolate and a turning paddle, chrome tap, drip tray (station-local three.js coords)
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from lib import reset, mat, export, preview, box, cyl, empty, lathe
from mb import MB, R
from mathutils import Vector, Matrix
reset()
steel = mat('Brushed', '#c9cdd3', .85, .3); chromeM = mat('Chrome', '#eef1f4', 1, .14); black = mat('BlackPlastic', '#141416', 0, .4)
glass = mat('BowlGlass', '#e8f2f8', 0, .05, .3); choco = mat('Chocolate', '#3d1a0b', 0, .18); red = mat('Red', '#c8202f', 0, .4)
grate = mat('Grate', '#555a60', .8, .4); lampG = mat('LampGreen', '#2aff6a', 0, .3, 1, emit=(.1, 1, .3)); lampR = mat('LampRed', '#ff3a2a', 0, .3, 1, emit=(1, .2, .1))
root = empty('Kakao', 0, 0, 0)
B = MB('Base')
B.box(steel, (.27, .15, .27), (0, .075, -.01))
B.box(chromeM, (.275, .012, .275), (0, .152, -.01))
B.box(black, (.2, .045, .01), (0, .095, .128))                               # control strip
for x, m in ((-.07, lampG), (-.045, lampR)): B.cyl(m, .006, .006, .006, Matrix.Translation((x, .095, .134)) @ R(math.pi / 2, 0, 0), seg=10)
for x in (.05, .08): B.box(red if x > .06 else black, (.018, .026, .01), (x, .095, .135))
for i in range(4): B.box(grate, (.008, .05, .004), (-.1 + i * .016, .045, .126))   # side vents
# tap: chrome block, spout and nozzle (lever stays in JS)
B.cyl(chromeM, .016, .016, .05, Matrix.Translation((0, .135, .15)) @ R(math.pi / 2, 0, 0), seg=14)
B.box(chromeM, (.04, .04, .04), (0, .135, .18))
B.cyl(chromeM, .011, .008, .035, Matrix.Translation((0, .1, .19)), seg=12)
# drip tray with grate bars
B.box(steel, (.15, .018, .11), (0, .009, .2))
for i in range(6): B.box(grate, (.13, .004, .005), (0, .02, .158 + i * .017))
# feet
for x in (-.11, .11):
    for z in (-.12, .1): B.cyl(black, .014, .016, .012, Matrix.Translation((x, -.004, z)), seg=10)
B.done(root)
# glass bowl, chocolate, lid
lathe('Bowl', [(.1, 0), (.112, .01), (.13, .2), (.136, .24), (.14, .25), (.134, .25), (.13, .24), (.124, .2), (.106, .012), (.0, .012)], 0, .155, -.01, glass, seg=40, parent=root)
lathe('Choco', [(0, 0), (.104, 0), (.12, .16), (.0, .16)], 0, .168, -.01, choco, seg=40, parent=root)
lathe('Lid', [(0, 0), (.142, 0), (.142, .012), (.12, .03), (.05, .05), (.02, .052), (0, .052)], 0, .405, -.01, chromeM, seg=40, parent=root)
cyl('LidKnob', .018, .014, .03, 0, .47, -.01, black, seg=14, parent=root)
# turning paddle (pivot on the bowl axis)
pd = empty('Paddle', 0, .17, -.01, parent=root)
P = MB('PaddleMesh')
P.cyl(chromeM, .006, .006, .24, Matrix.Translation((0, .29, -.01)), seg=8)
for k in range(1):
    a = k * math.pi
    for j in range(6):
        y = .19 + j * .03; tw = a + j * .18
        P.box(chromeM, (.2, .022, .004), (0, y, -.01), R(0, tw, 0))
o = P.done(pd); bpy.context.view_layer.update(); o.matrix_parent_inverse = pd.matrix_world.inverted()
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/kakao.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/kakao.glb')
if '--preview' in sys.argv: preview('/tmp/blend/kakao.png', eye=(.45, .6, .7), at=(0, .22, 0))
