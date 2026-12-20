# Neptune statue + four dolphins for the Neptunbrunnen, modelled with metaballs (organic, smooth) and converted to meshes
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from lib import reset, mat, export, preview, empty, T
from mb import MB, R
from mathutils import Vector, Matrix
random.seed(3)
reset()
bronze = mat('Bronze', '#5d8573', .3, .55); gold = mat('Gold', '#c8a050', .5, .4)

def blob(name, balls, m, res=.018, parent=None, thresh=.6):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = thresh
    o = bpy.data.objects.new(name, mb); bpy.context.collection.objects.link(o)
    for (p, r, *sc) in balls:
        e = mb.elements.new(); e.co = T(*p); e.radius = r * 1.6
        if sc: e.type = 'ELLIPSOID'; sx, sy, sz = sc[0]; e.size_x, e.size_y, e.size_z = sx, sz, sy
    bpy.context.view_layer.objects.active = o
    for ob in bpy.context.view_layer.objects: ob.select_set(ob == o)
    bpy.ops.object.convert(target='MESH')
    me = bpy.context.view_layer.objects.active; me.name = name
    me.data.materials.append(m)
    for p in me.data.polygons: p.use_smooth = True
    if parent: me.parent = parent
    return me

def chain(a, b, r0, r1, n=6):
    a, b = Vector(a), Vector(b)
    return [(tuple(a.lerp(b, i / (n - 1))), r0 + (r1 - r0) * i / (n - 1)) for i in range(n)]

# ---------- Neptune (feet at y = 0, faces +z) ----------
nep = empty('Neptune', 0, 0, 0)
B = []
B += chain((-.1, .05, .08), (-.1, .5, .03), .085, .1) + chain((-.1, .5, .03), (-.1, .9, 0), .1, .14)          # left leg
B += chain((.12, .04, .12), (.13, .48, .06), .085, .1) + chain((.13, .48, .06), (.1, .9, 0), .1, .14)         # right leg (forward)
B += [((-.1, .03, .14), .08, (.7, .45, 1.4)), ((.12, .025, .18), .08, (.7, .45, 1.4))]                       # feet
B += [((0, .96, 0), .2, (1.15, .7, .8)), ((0, 1.13, .01), .19, (1.0, .9, .75)), ((0, 1.36, 0), .23, (1.1, .95, .7))]   # pelvis, belly, chest
B += [((-.1, 1.42, .08), .1), ((.1, 1.42, .08), .1), ((-.27, 1.5, 0), .11), ((.27, 1.52, 0), .11)]            # pecs, shoulders
B += chain((.27, 1.52, 0), (.44, 1.8, 0), .085, .07) + chain((.44, 1.8, 0), (.55, 2.06, 0), .07, .055) + [((.56, 2.1, 0), .06)]   # raised right arm
B += chain((-.27, 1.5, 0), (-.47, 1.3, .08), .085, .07) + chain((-.47, 1.3, .08), (-.66, 1.2, .2), .07, .055) + [((-.69, 1.19, .22), .06)]
B += chain((0, 1.58, 0), (0, 1.7, .01), .07, .065, 3)
B += [((0, 1.8, .01), .12, (.85, 1.05, .95)), ((0, 1.68, .07), .08, (1, 1.3, .8)), ((0, 1.85, -.03), .12, (.95, .9, .9))]   # head, beard, hair
for i in range(9):                                                                                         # curls in the beard and hair
    a = -1 + i * .25; B.append(((math.sin(a) * .1, 1.62 + (i % 3) * .05, .06 + math.cos(a) * .04), .035))
    B.append(((math.sin(a * 1.3) * .12, 1.9 + (i % 2) * .03, -.02 + math.cos(a) * .05), .04))
body = blob('NeptuneBody', B, bronze, parent=nep)
# drapery: a folded cloth around the hips (lathe with radial folds) + a cloak down the back
Dm = MB('Drapery')
def drape(u, v):
    a = u * 2 * math.pi; y = 1.0 - v * .62
    r = (.27 + v * .1) * (1 + .09 * math.sin(a * 9 + v * 2)) * (1 + .15 * max(0, -math.sin(a)))
    return Vector((math.cos(a) * r, y - .08 * max(0, math.sin(a)) * v, math.sin(a) * r * .8))
Dm.grid(bronze, lambda u, v: drape(1 - u, v), 64, 10)
def cloak(u, v):
    x = (u - .5) * .42 * (1 + v * .4); y = 1.58 - v * 1.35
    return Vector((x + .02, y, -.16 - .04 * math.sin(u * math.pi * 6) - v * .08))
Dm.grid(bronze, lambda u, v: cloak(u, v), 30, 14)
# crown and trident (right hand at .56, 2.1)
for i in range(7):
    a = -1.2 + i * .4; Dm.cyl(gold, .022, 0, .12, Matrix.Translation((math.sin(a) * .12, 1.97, math.cos(a) * .11 - .01)), seg=6)
Dm.cyl(gold, .125, .125, .03, Matrix.Translation((0, 1.92, -.01)), seg=20, caps=False)
Dm.cyl(bronze, .022, .022, 2.4, Matrix.Translation((.6, 1.5, 0)), seg=10)
Dm.box(gold, (.42, .045, .045), (.6, 2.7, 0))
for dx in (-.19, 0, .19):
    h = .45 if dx == 0 else .32
    Dm.cyl(gold, .013, .02, h, Matrix.Translation((.6 + dx, 2.7 + h / 2, 0)), seg=8)
    Dm.cyl(gold, .035, 0, .14, Matrix.Translation((.6 + dx, 2.7 + h + .06, 0)), seg=4, smooth=False)
    Dm.box(gold, (.012, .06, .012), (.6 + dx + .02, 2.7 + h - .02, 0), R(0, 0, -.6))
Dm.done(nep)

# ---------- dolphins (fountain-local: four around the lower shaft, heads down, spouting into the basin) ----------
dol = empty('Dolphins', 0, 0, 0)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    c, s = math.cos(a), math.sin(a)
    P = lambda r, y: (c * r, y, s * r)
    balls = []
    for i in range(16):                         # head low and outside, body arching up to the tail at the shaft
        t = i / 15; r = .76 - .32 * t; y = 1.3 + .72 * t + .12 * math.sin(math.pi * t)
        rad = .03 + .075 * math.sin(min(1, .25 + t) * math.pi) ** .8
        balls.append((P(r, y), rad))
    balls.append((P(.84, 1.25), .035, (1.6, .8, .9)))   # snout
    blob(f'Dolphin{k}', balls, bronze, res=.02, parent=dol)
    F = MB(f'Fins{k}')
    M = Matrix.Translation(P(.44, 2.04)) @ R(0, -a, 0)
    F.prism(bronze, [(0, 0), (.16, .05), (.2, .14), (.08, .04)], .02, M @ R(0, 0, .5))
    F.prism(bronze, [(0, 0), (-.16, .05), (-.2, .14), (-.08, .04)], .02, M @ R(0, 0, -.5))
    F.done(dol)
    E = MB(f'Eyes{k}')
    for side in (-1, 1): E.cyl(gold, .014, .014, .012, Matrix.Translation((c * .77 - s * side * .05, 1.36, s * .77 + c * side * .05)), seg=8)
    E.done(dol)
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/neptune.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/neptune.glb')
if '--preview' in sys.argv:
    bpy.data.objects['Neptune'].location = (0, 0, 2.2)
    preview('/tmp/blend/neptune.png', eye=(1.6, 3.4, 4.2), at=(0, 2.9, 0), size=(700, 900), lens=40)
