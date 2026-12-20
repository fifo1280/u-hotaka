# facade kit for the square's houses: window surround, sill, three window heads, storey cornice, main cornice, door portal
# every piece sits on the facade plane z = 0 and projects towards +z; window pieces are built for a 1.25 x 1.9 m opening centred at 0
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import reset, mat, export, preview, empty
from mb import MB, R
from mathutils import Vector, Matrix
reset()
trim = mat('Trim', '#e8dcc4', 0, .85); stone = mat('Stone', '#8a8276', 0, .9); dark = mat('Shutter', '#2f4a3a', 0, .7)
WW, WH = 1.25, 1.9
def piece(name):
    e = empty(name, 0, 0, 0); return e, MB(name + 'Mesh', uv_scale=1)
def prof_x(B, m, pts, length, M):
    # moulding profile (y, z) extruded along x
    B.prism(m, [(z, y) for y, z in pts], length, M @ R(0, -math.pi / 2, 0) if False else M @ R(0, math.pi / 2, 0))

# surround: four mouldings with an inner step
e, B = piece('WinFrame')
fw = .14
for (x, y, w, h) in [(0, WH / 2 + fw / 2, WW + 2 * fw, fw), (0, -WH / 2 - fw / 2, WW + 2 * fw, fw), (-WW / 2 - fw / 2, 0, fw, WH), (WW / 2 + fw / 2, 0, fw, WH)]:
    B.box(trim, (w, h, .07), (x, y, .035)); B.box(trim, (w - (.04 if w > h else 0), h - (.04 if h > w else 0), .03), (x, y, .085))
for (x, y, w, h) in [(0, WH / 2 - .02, WW, .04), (0, -WH / 2 + .02, WW, .04), (-WW / 2 + .02, 0, .04, WH), (WW / 2 - .02, 0, .04, WH)]:
    B.box(stone, (w, h, .04), (x, y, .0))                              # reveal
B.done(e)
# sill with corbels
e, B = piece('WinSill')
B.box(trim, (WW + .44, .07, .2), (0, -WH / 2 - .2, .1)); B.box(trim, (WW + .36, .04, .16), (0, -WH / 2 - .25, .08))
for x in (-WW / 2 - .02, WW / 2 + .02):
    B.prism(trim, [(0, 0), (.13, 0), (.13, -.03), (.04, -.2), (0, -.2)], .1, Matrix.Translation((x, -WH / 2 - .23, 0)) @ R(0, -math.pi / 2, 0))
B.done(e)
# heads: flat cornice, triangular pediment, segmental arch with keystone
e, B = piece('HeadFlat')
B.box(trim, (WW + .5, .1, .22), (0, WH / 2 + .22, .11)); B.box(trim, (WW + .4, .06, .17), (0, WH / 2 + .15, .085)); B.box(trim, (WW + .3, .12, .05), (0, WH / 2 + .32, .025))
B.done(e)
e, B = piece('HeadPed')
hw = WW / 2 + .3; B.box(trim, (WW + .6, .08, .22), (0, WH / 2 + .2, .11))
for s in (-1, 1):
    L = math.hypot(hw, .42); a = math.atan2(.42, hw)
    B.box(trim, (L, .08, .22), (s * hw / 2, WH / 2 + .24 + .21, .11), R(0, 0, -s * a))
B.prism(trim, [(-hw + .1, 0), (hw - .1, 0), (0, .36)], .05, Matrix.Translation((0, WH / 2 + .25, .03)))
B.done(e)
e, B = piece('HeadArch')
n = 14; r0, r1 = WW / 2 + .02, WW / 2 + .18
for i in range(n):
    a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
    q = lambda r, a, z: Vector((math.cos(a) * r, WH / 2 - .05 + math.sin(a) * r * .55, z))
    for z0, z1 in ((0, .09),):
        B._face([q(r0, a0, z1), q(r1, a0, z1), q(r1, a1, z1), q(r0, a1, z1)][::-1], trim)
        B._face([q(r1, a0, z0), q(r1, a1, z0), q(r1, a1, z1), q(r1, a0, z1)][::-1], trim)
        B._face([q(r0, a0, z0), q(r0, a0, z1), q(r0, a1, z1), q(r0, a1, z0)][::-1], trim)
B.prism(trim, [(-.09, 0), (.09, 0), (.12, .26), (-.12, .26)], .12, Matrix.Translation((0, WH / 2 + .22, .06)))
B.done(e)
# storey band (1 m long, scaled in x) and main cornice with dentils
e, B = piece('Band')
prof = [(0, 0), (0, .12), (.06, .12), (.06, .1), (.1, .08), (.1, .03), (.05, 0)]
B.prism(trim, prof, 1.0, R(0, -math.pi / 2, 0))
B.done(e)
e, B = piece('Cornice')
prof = [(0, -.1), (0, .5), (.42, .5), (.42, .42), (.36, .4), (.3, .3), (.2, .22), (.16, .12), (.1, .06), (.06, -.02), (.03, -.1)]
B.prism(trim, prof, 1.0, R(0, -math.pi / 2, 0))
for i in range(10): B.box(trim, (.05, .07, .08), (-.45 + i * .1, .13, .19))
B.done(e)
# door portal: pilasters with bases and capitals, round arch and keystone (for a 1.1 x 2.4 m door)
e, B = piece('Portal')
DW, DH = 1.1, 2.4
for s in (-1, 1):
    x = s * (DW / 2 + .12)
    B.box(stone, (.26, DH, .14), (x, DH / 2, .07)); B.box(stone, (.32, .2, .18), (x, .1, .09)); B.box(trim, (.34, .12, .2), (x, DH + .02, .1))
    for k in range(3): B.box(stone, (.04, DH - .5, .02), (x - .06 + k * .06, DH / 2 + .05, .145))
B.box(trim, (DW + .7, .18, .24), (0, DH + .5, .12)); B.box(trim, (DW + .55, .32, .1), (0, DH + .3, .05))
B.prism(trim, [(-.1, 0), (.1, 0), (.14, .34), (-.14, .34)], .16, Matrix.Translation((0, DH + .14, .1)))
B.done(e)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/facade.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/facade.glb')
if '--preview' in sys.argv:
    import bpy
    pos = {'WinFrame': (0, 0, 3), 'WinSill': (0, 0, 3), 'HeadPed': (0, 0, 3), 'HeadFlat': (2.2, 0, 3), 'HeadArch': (-2.2, 0, 3), 'Band': (0, 0, 1.4), 'Cornice': (0, 0, 5), 'Portal': (2.2, 0, 0)}
    for k, v in pos.items(): bpy.data.objects[k].location = v
    bpy.data.objects['Band'].scale = (6, 1, 1); bpy.data.objects['Cornice'].scale = (6, 1, 1)
    for k in ('HeadFlat', 'HeadArch'):
        for c in ('WinFrame', 'WinSill'):
            o = bpy.data.objects[c].copy(); o.location = pos[k]; bpy.context.collection.objects.link(o)
            for ch in bpy.data.objects[c].children: cc = ch.copy(); cc.parent = o; bpy.context.collection.objects.link(cc)
    preview('/tmp/blend/facade.png', eye=(3, 3.2, 7), at=(0, 3, 0), size=(900, 700), lens=35)
