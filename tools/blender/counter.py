# back work counter – stainless cabinets with framed doors, bar handles, recessed kick plate, worktop with a rolled lip and an upstand (stall-local three.js coords)
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Matrix
reset()
W, BACK_Y, BACK_Z = 6.4, .95, -1.17
steel = mat('Brushed', '#c9cdd3', .85, .32); steelD = mat('SteelDark', '#9aa0a8', .85, .38); chromeM = mat('Chrome', '#eef1f4', 1, .14)
black = mat('Kick', '#18191c', .3, .6); top = mat('Worktop', '#dde1e5', .75, .22); grille = mat('Grille', '#2a2c30', .4, .5)
root = empty('Counter', 0, 0, 0)
FZ = BACK_Z + .31                                                  # cabinet front plane
C = MB('Cabinets', uv_scale=1)
C.box(steel, (W - .2, .78, .6), (0, .57, BACK_Z - .01))           # carcass
C.box(black, (W - .24, .1, .56), (0, .13, BACK_Z - .03))           # recessed toe kick
C.box(steelD, (W - .2, .012, .6), (0, .185, BACK_Z - .01))
# worktop: slab, rolled front lip, back upstand
C.box(top, (W - .14, .04, .66), (0, BACK_Y + .02, BACK_Z))
C.cyl(top, .022, .022, W - .14, Matrix.Translation((0, BACK_Y + .018, BACK_Z + .33)) @ R(0, 0, math.pi / 2), seg=14)
C.box(top, (W - .14, .08, .02), (0, BACK_Y + .08, BACK_Z - .32))
# doors: framed panels with a recessed centre, bar handle on top, vents on the fridge doors
xs = [-2.6 + i * 1.04 for i in range(6)]
bays = [(-W / 2 + .1, xs[0])] + list(zip(xs[:-1], xs[1:])) + [(xs[-1], W / 2 - .1)]
for i, (a, b) in enumerate(bays):
    cx, w = (a + b) / 2, (b - a) - .014
    C.box(steel, (w, .68, .018), (cx, .55, FZ + .009))
    C.box(steelD, (w - .1, .5, .006), (cx, .53, FZ + .02))
    for sy in (-1, 1): C.box(steel, (w - .08, .02, .012), (cx, .53 + sy * .26, FZ + .022))
    for sx in (-1, 1): C.box(steel, (.02, .54, .014), (cx + sx * (w / 2 - .05), .53, FZ + .0225))
    if w > .6:
        C.cyl(chromeM, .011, .011, w * .5, Matrix.Translation((cx, .84, FZ + .055)) @ R(0, 0, math.pi / 2), seg=12)
        for sx in (-1, 1): C.box(chromeM, (.02, .02, .045), (cx + sx * w * .22, .84, FZ + .035))
        if i % 2 == 1:
            for k in range(5): C.box(grille, (.22, .008, .006), (cx, .3 + k * .018, FZ + .026))
for x in xs: C.box(steelD, (.012, .7, .01), (x, .55, FZ + .005))
C.done(root)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/counter.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/counter.glb')
if '--preview' in sys.argv: preview('/tmp/blend/counter.png', eye=(1.2, 1.4, .8), at=(0, .6, -1.0))
