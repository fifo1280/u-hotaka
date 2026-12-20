# character parts: hands with real fingers (both sides), mittens, sneakers and winter boots – metaball sculpts, decimated for the crowd
# all parts are built at the origin in character space units (metres); the game places them on the bones
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from lib import reset, mat, export, preview, T
from mb import MB, R
from mathutils import Vector, Matrix
reset()
skin = mat('Skin', '#e0b090', 0, .6); sole = mat('Sole', '#f2f2f2', 0, .7); upper = mat('Upper', '#3a3a40', 0, .6)
lace = mat('Lace', '#f4f4f4', 0, .8); boot = mat('Boot', '#2a2420', 0, .7); fur = mat('Fur', '#e8e0d0', 0, 1)

def blob(name, balls, m, res, dec=None, thresh=.6, k=1.6):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = thresh
    o = bpy.data.objects.new(name, mb); bpy.context.collection.objects.link(o)
    for (p, r, *sc) in balls:
        e = mb.elements.new(); e.co = T(*p); e.radius = r * k
        if sc: e.type = 'ELLIPSOID'; sx, sy, sz = sc[0]; e.size_x, e.size_y, e.size_z = sx, sz, sy
    bpy.context.view_layer.objects.active = o
    for ob in bpy.context.view_layer.objects: ob.select_set(ob == o)
    bpy.ops.object.convert(target='MESH'); me = bpy.context.view_layer.objects.active; me.name = name
    if dec:
        d = me.modifiers.new('dec', 'DECIMATE'); d.ratio = dec
        bpy.ops.object.modifier_apply(modifier='dec')
    me.data.materials.append(m)
    for p in me.data.polygons: p.use_smooth = True
    return me

def chain(a, b, r0, r1, n):
    a, b = Vector(a), Vector(b); return [(tuple(a.lerp(b, i / (n - 1))), r0 + (r1 - r0) * i / (n - 1)) for i in range(n)]

def hand(side):
    # right hand (side -1) hangs at x<0: fingers down (-y), palm faces +x (the thigh), thumb forward (+z). origin = wrist
    s = side; B = [((0, -.02, 0), .02, (.55, 1.0, 1.0)), ((0, -.05, 0), .024, (.5, 1.0, 1.15))]   # wrist + palm
    for i, (z, L) in enumerate([(-.024, .055), (-.008, .068), (.009, .072), (.025, .066)]):      # little .. index
        base = Vector((0, -.078, z)); bend = Vector((s * -.004, 0, 0))
        mid = base + Vector((s * .006, -L * .55, 0)); tip = mid + Vector((s * .014, -L * .45, 0))
        B += chain(base, mid, .0115, .0105, 6) + chain(mid, tip, .0105, .0095, 5)
    t0 = Vector((s * .008, -.045, .03)); t1 = t0 + Vector((s * .012, -.025, .02)); t2 = t1 + Vector((s * .014, -.02, .006))
    B += chain(t0, t1, .014, .0125, 5) + chain(t1, t2, .0125, .011, 4)
    return blob('HandR' if s < 0 else 'HandL', B, skin, .0035, dec=.25)

def mitten(side):
    s = side; B = [((0, -.02, 0), .02, (.6, 1, 1)), ((0, -.06, 0), .03, (.6, 1.3, 1.2)), ((s * .004, -.1, 0), .026, (.6, .9, 1.1))]
    B += chain((s * .008, -.045, .032), (s * .02, -.08, .05), .012, .01, 4)
    return blob('MittenR' if s < 0 else 'MittenL', B, skin, .004, dec=.3)

def sneaker():
    # origin on the ground under the ankle, toe towards +z
    B = [((0, .055, -.03), .04, (1.0, 1.0, 1.3)), ((0, .045, .04), .038, (1.0, .85, 1.5)), ((0, .035, .1), .03, (1.05, .8, 1.1)), ((0, .07, -.07), .032, (.95, 1.1, .8))]
    up = blob('SneakerUpper', B, upper, .006, dec=.3)
    S = MB('SneakerSole')
    n = 24; pts = []
    for i in range(n):
        a = i / n * 2 * math.pi; z = .025 + math.sin(a) * .135; w = .046 if math.sin(a) > 0 else .042
        pts.append((math.cos(a) * w * (1 - .25 * max(0, math.sin(a)) ** 4), z))
    S.prism(sole, [(x, z) for x, z in pts], .028, Matrix.Translation((0, .014, 0)) @ R(math.pi / 2, 0, 0))
    for i in range(5): S.box(lace, (.044, .005, .008), (0, .086 - i * .008, -.005 + i * .018), R(-.45, 0, 0))
    return up, S.done()

def winter_boot():
    B = [((0, .06, -.03), .045, (1, 1.1, 1.3)), ((0, .05, .05), .04, (1.0, .85, 1.5)), ((0, .045, .1), .032, (1.05, .85, 1.1))]
    B += chain((0, .08, -.03), (0, .19, -.025), .05, .05, 5)
    up = blob('BootUpper', B, boot, .007, dec=.3)
    S = MB('BootSole')
    n = 24; pts = [(math.cos(i / n * 2 * math.pi) * .05, .025 + math.sin(i / n * 2 * math.pi) * .14) for i in range(n)]
    S.prism(sole, pts, .03, Matrix.Translation((0, .015, 0)) @ R(math.pi / 2, 0, 0))
    for i in range(7): S.box(sole, (.104, .006, .012), (0, .001, -.1 + i * .035))                            # tread lugs
    S.cyl(fur, .056, .056, .03, Matrix.Translation((0, .205, -.025)), seg=16)                                   # fur collar
    for i in range(4): S.box(lace, (.045, .005, .006), (0, .1 + i * .025, .03 + (1 - i) * .006), R(-.15, 0, 0))
    return up, S.done()

hand(-1); hand(1); mitten(-1); mitten(1); sneaker(); winter_boot()
export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/body.glb') if 'tools' in os.path.abspath(__file__) else '/home/user/u-hotaka/assets/models/body.glb')
if '--preview' in sys.argv:
    off = {'HandR': (-.12, 0, .35), 'HandL': (.12, 0, .35), 'MittenR': (-.32, 0, .35), 'MittenL': (.32, 0, .35), 'SneakerUpper': (-.15, 0, 0), 'SneakerSole': (-.15, 0, 0), 'BootUpper': (.15, 0, 0), 'BootSole': (.15, 0, 0)}
    for k, v in off.items(): bpy.data.objects[k].location = v
    for o in bpy.data.objects:
        if o.type == 'MESH': print(o.name, len(o.data.polygons))
    preview('/tmp/blend/body.png', eye=(.5, .45, .9), at=(0, .2, 0), size=(900, 700), lens=45)
