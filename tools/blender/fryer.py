# churros fryer – rounded stainless body, open vat with drain, splash guard + hanger rail, wire basket (station-local three.js coords)
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, box, cyl, empty, torus
from mb import MB, R
from mathutils import Vector, Matrix
reset()
steel = mat('Brushed', '#c9cdd3', .85, .32); steelD = mat('SteelDark', '#8d939b', .85, .38); chromeM = mat('Chrome', '#eef1f4', 1, .16)
black = mat('BlackPlastic', '#141416', 0, .4); rubber = mat('Rubber', '#1a1a1a', 0, .9); panel = mat('Panel', '#1d1f24', .4, .4)
vat = mat('VatInside', '#2a2a2c', .7, .35); wire = mat('Wire', '#a8adb3', .9, .28); red = mat('Red', '#c8202f', 0, .5)
root = empty('Fryer', 0, 0, 0)
# body with soft bevels, recessed lower band and vents
box('Body', .64, .24, .52, 0, .12, 0, steel, bevel=.02, seg=3, parent=root)
box('Band', .645, .03, .525, 0, .04, 0, steelD, bevel=.006, parent=root)
for i in range(7): box(f'Vent{i}', .045, .006, .004, -.2 + i * .066, .07, .262, black, bevel=.002, parent=root)
for x in (-.27, .27):
    for z in (-.2, .2): cyl(f'Foot{x}{z}', .022, .026, .03, x, .008, z, rubber, seg=12, parent=root)
# rim frame around the open vat (thick rolled edges)
M = MB('Rim')
for (w, d, x, z) in [(.66, .05, 0, -.245), (.66, .05, 0, .245), (.05, .54, -.305, 0), (.05, .54, .305, 0)]:
    M.box(steel, (w, .03, d), (x, .265, z))
for (L, x, z, ry) in [(.66, 0, -.27, 0), (.66, 0, .27, 0), (.54, -.33, 0, math.pi / 2), (.54, .33, 0, math.pi / 2)]:
    M.cyl(chromeM, .012, .012, L, Matrix.Translation((x, .278, z)) @ (R(math.pi / 2, 0, 0) if ry else R(0, 0, math.pi / 2)), seg=10)
# vat walls (visible through the oil edge) and the heating element coil lying in the oil
for (w, d, x, z) in [(.58, .01, 0, -.225), (.58, .01, 0, .225), (.01, .46, -.285, 0), (.01, .46, .285, 0)]:
    M.box(vat, (w, .12, d), (x, .2, z))
for i in range(4):
    z = -.15 + i * .1; M.cyl(steelD, .007, .007, .46, Matrix.Translation((0, .225, z)) @ R(0, 0, math.pi / 2), seg=8)
M.cyl(steelD, .007, .007, .3, Matrix.Translation((.23, .225, 0)) @ R(math.pi / 2, 0, 0), seg=8)
# carry handles on the sides (U shape)
for sx in (-1, 1):
    M.box(chromeM, (.02, .014, .12), (sx * .335, .17, 0))
    for z in (-.05, .05): M.box(chromeM, (.03, .014, .014), (sx * .322, .17, z))
# drain valve with a red lever at the front right
M.cyl(chromeM, .014, .014, .05, Matrix.Translation((.24, .085, .28)) @ R(math.pi / 2, 0, 0), seg=12)
M.box(red, (.07, .012, .014), (.27, .085, .305))
# splash guard with rounded top, hanger rail on two posts, warning plate backing
M.box(steel, (.66, .14, .02), (0, .34, -.255)); M.cyl(chromeM, .012, .012, .66, Matrix.Translation((0, .41, -.255)) @ R(0, 0, math.pi / 2), seg=10)
for x in (-.22, .22): M.cyl(chromeM, .008, .008, .12, Matrix.Translation((x, .47, -.25)), seg=8)
M.cyl(chromeM, .008, .008, .46, Matrix.Translation((0, .53, -.25)) @ R(0, 0, math.pi / 2), seg=8)
# front control panel (black) with a chrome frame
M.box(panel, (.52, .095, .012), (0, .2, .258)); M.box(chromeM, (.54, .006, .014), (0, .25, .258)); M.box(chromeM, (.54, .006, .014), (0, .15, .258))
M.done(root)
# wire basket (pivot = the old JS basket origin)
bk = empty('Basket', 0, .38, .02, parent=root)
B = MB('BasketWire')
def P(x, y, z): return (x, .38 + y, .02 + z)
for i in range(13): B.cyl(wire, .0018, .0018, .28, Matrix.Translation(P(-.165 + i * .0275, -.06, 0)) @ R(math.pi / 2, 0, 0), seg=5)
for i in range(11): B.cyl(wire, .0018, .0018, .34, Matrix.Translation(P(0, -.062, -.135 + i * .027)) @ R(0, 0, math.pi / 2), seg=5)
for y in (-.04, -.02, 0):
    for z in (-.14, .14): B.cyl(wire, .0025 if y else .004, .0025 if y else .004, .34, Matrix.Translation(P(0, y, z)) @ R(0, 0, math.pi / 2), seg=6)
    for x in (-.17, .17): B.cyl(wire, .0025 if y else .004, .0025 if y else .004, .28, Matrix.Translation(P(x, y, 0)) @ R(math.pi / 2, 0, 0), seg=6)
for x in [-.17 + i * .0425 for i in range(9)]:
    for z in (-.14, .14): B.cyl(wire, .0018, .0018, .062, Matrix.Translation(P(x, -.031, z)), seg=5)
for z in [-.14 + i * .04 for i in range(8)]:
    for x in (-.17, .17): B.cyl(wire, .0018, .0018, .062, Matrix.Translation(P(x, -.031, z)), seg=5)
# handle: two rods joining into a black grip, a hook at the back
for x in (-.03, .03): B.cyl(wire, .0045, .0045, .21, Matrix.Translation(P(x * .6, .03, .23)) @ R(math.pi / 2 - .3, 0, 0), seg=8)
B.cyl(black, .015, .015, .12, Matrix.Translation(P(0, .075, .37)) @ R(math.pi / 2 - .3, 0, 0), seg=12)
B.cyl(chromeM, .016, .016, .01, Matrix.Translation(P(0, .058, .31)) @ R(math.pi / 2 - .3, 0, 0), seg=12)
B.box(wire, (.03, .035, .006), P(0, .02, -.145))
o = B.done(bk)
import bpy; bpy.context.view_layer.update(); o.matrix_parent_inverse = bk.matrix_world.inverted()
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/fryer.glb'))
if '--preview' in sys.argv: preview('/tmp/blend/fryer.png', eye=(.55, .75, .9), at=(0, .25, 0))
