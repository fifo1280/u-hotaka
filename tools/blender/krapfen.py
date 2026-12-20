# heated bakery display – steel base and top, curved glass door hinged at the top, wire shelf, warm lamp bar (station-local three.js coords)
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
reset()
steel = mat('Brushed', '#c9cdd3', .85, .3); chromeM = mat('Chrome', '#eef1f4', 1, .14); black = mat('BlackPlastic', '#141416', 0, .4)
glass = mat('DisplayGlass', '#e4f0fa', 0, .04, .2); wire = mat('Wire', '#a8adb3', .9, .28); perf = mat('Perforated', '#7d838a', .8, .45)
lamp = mat('LampBar', '#ffb070', 0, .3, 1, emit=(1, .55, .25)); wood = mat('Beech', '#b07a48', 0, .6)
root = empty('Krapfen', 0, 0, 0)
B = MB('Body')
B.box(steel, (.64, .065, .46), (0, .0325, 0)); B.box(wood, (.645, .022, .03), (0, .045, .23))           # base with a beech front strip
B.box(perf, (.58, .006, .4), (0, .068, 0))
for x in (-.28, .28):
    for z in (-.19, .19): B.cyl(black, .016, .018, .014, Matrix.Translation((x, -.005, z)), seg=10)
# top with a rounded front edge and the warm lamp bar under it
B.box(steel, (.64, .045, .46), (0, .55, 0)); B.cyl(steel, .0225, .0225, .64, Matrix.Translation((0, .55, .23)) @ R(0, 0, math.pi / 2), seg=12)
B.box(lamp, (.54, .012, .03), (0, .522, -.05)); B.box(lamp, (.54, .012, .03), (0, .522, .08))
# chrome posts, side glass and the back glass
for x in (-.305, .305):
    for z in (-.215, .2): B.box(chromeM, (.016, .465, .016), (x, .3, z))
    B.box(glass, (.006, .46, .41), (x, .3, -.007))
B.box(glass, (.6, .46, .006), (0, .3, -.215))
# wire shelf on two rails
B.box(chromeM, (.58, .008, .012), (0, .275, -.18)); B.box(chromeM, (.58, .008, .012), (0, .275, .17))
for i in range(15): B.cyl(wire, .0022, .0022, .36, Matrix.Translation((-.28 + i * .04, .28, -.005)) @ R(math.pi / 2, 0, 0), seg=5)
for z in (-.17, .16): B.cyl(wire, .003, .003, .58, Matrix.Translation((0, .28, z)) @ R(0, 0, math.pi / 2), seg=6)
B.done(root)
# curved front glass door (pivot on the top hinge, like the JS flap)
dr = empty('Door', 0, .525, .215, parent=root)
Dm = MB('DoorMesh')
def prof(t):   # t 0 = hinge, 1 = bottom
    y = .525 - t * .44; z = .215 + math.sin(t * math.pi) * .045
    return y, z
Dm.grid(glass, lambda u, v: Vector((.3 - u * .6, prof(v)[0], prof(v)[1])), 1, 14, smooth=True)
y1, z1 = prof(1)
Dm.cyl(chromeM, .007, .007, .6, Matrix.Translation((0, y1, z1)) @ R(0, 0, math.pi / 2), seg=10)
Dm.cyl(chromeM, .006, .006, .6, Matrix.Translation((0, .525, .215)) @ R(0, 0, math.pi / 2), seg=10)
for x in (-.05, .05): Dm.box(chromeM, (.012, .012, .03), (x, y1 + .01, z1 + .018))
Dm.cyl(black, .009, .009, .12, Matrix.Translation((0, y1 + .01, z1 + .034)) @ R(0, 0, math.pi / 2), seg=10)
o = Dm.done(dr); bpy.context.view_layer.update(); o.matrix_parent_inverse = dr.matrix_world.inverted()
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/krapfen.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/krapfen.glb')
if '--preview' in sys.argv: preview('/tmp/blend/krapfen.png', eye=(.6, .7, 1.0), at=(0, .28, 0))
