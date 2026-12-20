# square props: park bench with cast-iron sides, standing table, fire barrel (each its own root, three.js coords)
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
reset()
iron = mat('Iron', '#1b1d22', .6, .5); wood = mat('Wood', '#9a6a44', 0, .8); woodT = mat('TableWood', '#b08060', 0, .7)
drum = mat('Drum', '#4a3a32', .5, .7); rust = mat('Rust', '#6a3a22', .3, .85); ember = mat('Ember', '#ff7a2a', 0, .5, 1, emit=(1, .4, .1)); gold = mat('Gold', '#c9a050', .9, .3)

def lathe(B, m, prof, seg=20, off=(0, 0, 0)):
    o = Vector(off); pts = [[o + Vector((r * math.cos(a), y, r * math.sin(a))) for a in [i / seg * 2 * math.pi for i in range(seg)]] for r, y in prof]
    for a, b in zip(pts, pts[1:]):
        for i in range(seg):
            j = (i + 1) % seg; B._face([a[i], b[i], b[j], a[j]], m, True)

# ---------- bench (1.6 m) ----------
b = empty('Bench', 0, 0, 0)
B = MB('BenchMesh', uv_scale=.9)
for i in range(5): B.box(wood, (1.6, .035, .075), (0, .46 - abs(i - 2) * .004, -.17 + i * .085), R(0, 0, 0))
for i in range(3): B.box(wood, (1.6, .085, .03), (0, .62 + i * .11, -.22 - i * .02), R(-.2, 0, 0))
for sx in (-.68, .68):
    # cast-iron side: curved front leg, back leg rising into the backrest support, arm rest with a scroll
    prof = [(.2, 0), (.24, 0), (.2, .2), (.17, .44), (-.2, .44), (-.2, .4), (.13, .4), (.16, .2), (.14, 0)]
    B.prism(iron, [(z, y) for z, y in prof], .035, Matrix.Translation((sx, 0, 0)) @ R(0, -math.pi / 2, 0))
    back = [(-.24, 0), (-.19, 0), (-.18, .44), (-.26, .95), (-.3, .95), (-.23, .44)]
    B.prism(iron, back, .035, Matrix.Translation((sx, 0, 0)) @ R(0, -math.pi / 2, 0))
    B.box(iron, (.04, .03, .46), (sx, .66, -.0))
    B.cyl(iron, .03, .03, .04, Matrix.Translation((sx, .65, .23)) @ R(0, 0, math.pi / 2), seg=12)
    B.cyl(gold, .012, .012, .045, Matrix.Translation((sx, .65, .23)) @ R(0, 0, math.pi / 2), seg=8)
B.done(b)
# ---------- standing table ----------
t = empty('Table', 0, 0, 0)
Tm = MB('TableMesh', uv_scale=.8)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    Tm.box(iron, (.06, .04, .34), (math.cos(a) * .16, .03, math.sin(a) * .16), R(0, -a + math.pi / 2, 0))
    Tm.cyl(iron, .025, .03, .02, Matrix.Translation((math.cos(a) * .32, .01, math.sin(a) * .32)), seg=10)
lathe(Tm, iron, [(0, .04), (.09, .04), (.07, .1), (.05, .14), (.045, 1.0), (.06, 1.03), (.06, 1.06), (.12, 1.08), (0, 1.08)], 16)
for y in (.35, .7): Tm.cyl(iron, .055, .055, .025, Matrix.Translation((0, y, 0)), seg=16)
lathe(Tm, woodT, [(0, 1.09), (.41, 1.09), (.43, 1.1), (.43, 1.13), (.41, 1.145), (0, 1.145)], 36)
Tm.done(t)
# ---------- fire barrel ----------
f = empty('Barrel', 0, 0, 0)
F = MB('BarrelMesh', uv_scale=.6)
lathe(F, drum, [(0, .02), (.32, .02), (.33, .05), (.35, .2), (.36, .42), (.35, .66), (.33, .8), (.34, .84), (.31, .85), (.3, .8)], 24)
for y in (.2, .42, .65):
    F.cyl(rust, .372, .372, .035, Matrix.Translation((0, y, 0)), seg=24, caps=False)
for i in range(10):
    a = i / 10 * 2 * math.pi; y = .3 if i % 2 else .53
    F.box(ember, (.06, .09, .02), (math.cos(a) * .356, y, math.sin(a) * .356), R(0, -a + math.pi / 2, 0))
for k in range(3):
    a = k * 2 * math.pi / 3
    F.box(iron, (.04, .06, .3), (math.cos(a) * .2, .85, math.sin(a) * .2), R(0, -a + math.pi / 2, 0))
F.cyl(ember, .29, .29, .02, Matrix.Translation((0, .72, 0)), seg=20)
F.done(f)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/props.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/props.glb')
if '--preview' in sys.argv:
    import bpy
    bpy.data.objects['Table'].location = (1.4, 0, 0); bpy.data.objects['Barrel'].location = (-1.4, 0, 0)
    preview('/tmp/blend/props.png', eye=(0, 1.6, 3.6), at=(0, .6, 0), size=(1000, 560), lens=35)
