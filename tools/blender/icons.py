# The till's own pictures: every product with its topping, plus cash / card / phone, rendered with Cycles.
# usage: OUT=folder PART=i/n python icons.py [names]
import bpy, math, os, sys, random
from mathutils import Vector
OUT = os.environ.get('OUT', '/tmp/blend/ic'); RES = int(os.environ.get('RES', 224)); SPP = int(os.environ.get('SPP', 48))
S = lambda h: tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)

def mat(name, col, rough=.5, coat=0, sss=0, bump=0, bscale=30, col2=None, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = S(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.12, .06, .03); b.inputs['Subsurface Scale'].default_value = .5
    if bump or col2:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 4; co = n.new('ShaderNodeTexCoord'); l.new(co.outputs['Object'], t.inputs['Vector'])
        if bump: bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03; l.new(t.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
        if col2: r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = S(col); r.color_ramp.elements[1].color = S(col2); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    return m

def mesh(name, v, f, m, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0), sub=0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    o.location = loc; o.rotation_euler = rot
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def tube(rings, m, name='t', **k):   # rings: lists of equal length; closed at both ends
    n = len(rings[0]); v = [p for r in rings for p in r]; f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]
    a, b = len(v), len(v) + 1; v += [tuple(sum(p[q] for p in rings[e]) / n for q in range(3)) for e in (0, -1)]
    f += [(a, (j + 1) % n, j) for j in range(n)] + [(b, (len(rings) - 1) * n + j, (len(rings) - 1) * n + (j + 1) % n) for j in range(n)]
    return mesh(name, v, f, m, **k)
def ball(r, loc, m, scale=(1, 1, 1), rot=(0, 0, 0), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc, rotation=rot); o = bpy.context.object; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def box(size, loc, m, rot=(0, 0, 0), bev=.03, seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; bpy.ops.object.shade_smooth(); return o

SAUCE = {'cokolada': ('#3b1a0c', .16), 'bila': ('#f6e7c4', .2), 'nutella': ('#5b2c12', .22), 'oreo': ('#efe9df', .25), 'karamel': ('#d07a17', .1), 'jahody': ('#c4142c', .12)}

def cone():
    red = mat('red', '#b3202c', .55); cream = mat('cream', '#fbf1dd', .6); N = 96; v = []; f = []; H = 12
    for i in range(H + 1):
        k = i / H; r = .1 + .72 * k
        for j in range(N): a = j / N * math.tau; v.append((r * math.cos(a), r * math.sin(a), -1.15 + 1.4 * k + (.05 * math.sin(a * 9) if i == H else 0)))
    for i in range(H):
        for j in range(N): f.append((i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j))
    o = mesh('cone', v, f, red); o.data.materials.append(cream)
    for q, p in enumerate(o.data.polygons): p.material_index = ((q % N) // 6) % 2
    s = o.modifiers.new('w', 'SOLIDIFY'); s.thickness = .035; return o

def churro(base, d, L, bend, m, sauce=None, seed=0):
    d = Vector(d).normalized(); up = Vector((0, -1, 0)); x = d.cross(up).normalized(); y = x.cross(d); R = .3; N = 72; rnd = random.Random(seed)
    P = lambda t: Vector(base) + d * L * t + x * bend * math.sin(t * math.pi * .9)
    prof = lambda a, tw, dep: 1 + dep * (abs(math.cos((a + tw) * 4)) * 2 - 1.25)
    def rings(t0, t1, off, dep, n=60, start=None):
        out = []
        for i in range(n + 1):
            k = i / n; ring = []
            for j in range(N):
                a = j / N * math.tau; s = start(a) if start else t0; t = s + (t1 - s) * k; tip = (1 - t) * L; r = R * min(1, math.sqrt(max(0, 1 - max(0, 1 - tip / .16) ** 2)) * .92 + .08 if tip < .16 else 1); r = r * prof(a, t * .9, dep)
                o = off * min(1, k * 9) ** .5; c = P(t); ring.append(tuple(c + (x * math.cos(a) + y * math.sin(a)) * (r + o) + d * (off * (1 if i == n else 0))))
            out.append(ring)
        return out
    tube(rings(0, 1, 0, .17), m)
    if sauce:
        ph = [rnd.random() * 6 for _ in range(3)]; st = lambda a: .56 + .05 * math.sin(a * 2 + ph[0]) + .055 * math.sin(a * 3 + ph[1]) + .02 * math.sin(a * 5 + ph[2]); tube(rings(0, 1, .045, .1, 50, st), sauce)
    return P, x, y, d, R

def churros(v):
    dough = mat('dough', '#c9842f', .62, bump=.35, bscale=22, col2='#dda04a', sss=.08); cone()
    sc = mat('sauce', *SAUCE[v][:2], coat=1, sss=.05) if v != 'none' else None; rnd = random.Random(4); sug = mat('sug', '#ffffff', .4, sss=.3); crumb = mat('crumb', '#1d1715', .8)
    for i, (b, d, L, bd) in enumerate([((-.28, .12, -.5), (-.4, 0, 1), 2.25, -.1), ((.3, .1, -.5), (.46, .02, 1), 2.1, .12), ((.02, -.2, -.5), (.03, -.06, 1), 2.45, .06)]):
        P, x, y, D, R = churro(b, d, L, bd, dough, sc, i + 3)
        for _ in range(130 if v == 'none' else 34 if v == 'oreo' else 0):
            t = rnd.uniform(.3, .97) if v == 'none' else rnd.uniform(.62, .96); a = rnd.random() * math.tau; o = R * (1.02 if v == 'none' else 1.13)
            p = P(t) + (x * math.cos(a) + y * math.sin(a)) * o; s = rnd.uniform(.02, .032) if v == 'none' else rnd.uniform(.03, .06); box((s * 2, s * 2, s * 2), p, sug if v == 'none' else crumb, (rnd.random() * 3, rnd.random() * 3, 0), .006, 1)
    return dict(c=(0, 0, .45), h=3.35)

def tray(w=1.55, d=1.15):
    m = mat('paper', '#b3202c', .6); m2 = mat('paper2', '#fbf1dd', .65); N = 80; v = []; f = []
    for i, (k, z) in enumerate([(0, -.02), (.74, -.02), (.8, .02), (1, .44)]):
        for j in range(N):
            a = j / N * math.tau; ca, sa = math.cos(a), math.sin(a); e = .55; v.append((w * k * math.copysign(abs(ca) ** e, ca), d * k * math.copysign(abs(sa) ** e, sa), z))
    for i in range(3):
        for j in range(N): f.append((i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j))
    o = mesh('tray', v, f, m); o.data.materials.append(m2)
    for q, p in enumerate(o.data.polygons): p.material_index = 1 if q < N * 2 else (((q % N) // 5) % 2)
    s = o.modifiers.new('w', 'SOLIDIFY'); s.thickness = .04
def pancake(p, r, m, rot, edge):
    prof = [(0.02, -.5), (.6, -.5), (.88, -.36), (1, -.05), (.97, .16), (.84, .37), (.55, .5), (.02, .54)]; N = 48; rg = [[(r * a * math.cos(j / N * math.tau), r * a * math.sin(j / N * math.tau), r * .62 * z) for j in range(N)] for a, z in prof]
    return tube(rg, m, loc=p, rot=rot, sub=2)
def drip(center, r, m, seed, hang=.32, lobes=7, z=0):   # a glossy puddle that runs over the edge
    rnd = random.Random(seed); ph = [rnd.random() * 6 for _ in range(4)]; N = 96; rg = []
    rad = lambda a: 1 + .16 * math.sin(a * 3 + ph[0]) + .12 * math.sin(a * 5 + ph[1]) + .06 * math.sin(a * 8 + ph[2])
    for k, zz in [(.02, .1), (.35, .1), (.7, .06), (.92, -.03), (1.04, -.14), (1.04, -.24), (.94, -.26), (.6, -.16), (.02, -.1)]:
        rg.append([(center[0] + r * k * rad(a) * math.cos(a), center[1] + r * k * rad(a) * math.sin(a), center[2] + zz * (1 if zz > 0 else 1 + hang * 3 * (rad(a) - .8))) for a in (j / N * math.tau for j in range(N))])
    return tube(rg[::-1], m, sub=1)
def poffertjes(v):
    tray(); pm = mat('pan', '#d98f36', .6, bump=.12, bscale=9, col2='#efc071', sss=.1); rnd = random.Random(2); P = []
    for x, y, z, r in [(-.85, .3, .32, .44), (0, .42, .34, .46), (.85, .3, .32, .44), (-.62, -.42, .36, .46), (.35, -.5, .36, .47), (1.02, -.4, .33, .42), (-.4, .05, .78, .47), (.5, .0, .78, .48), (.05, -.12, 1.16, .46)]:
        P.append((x, y, z, r)); pancake((x, y, z), r, pm, (rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 0), None)
    if v == 'cukr':
        sg = mat('sugar', '#ffffff', .75, bump=.6, bscale=26, sss=.2); drip((.05, -.12, 1.32), .36, sg, 3, .15); drip((-.45, .02, .95), .3, sg, 5, .1); drip((.6, -.05, .96), .32, sg, 6, .1); drip((-.65, -.45, .55), .28, sg, 8, .1); drip((.38, -.55, .56), .28, sg, 9, .1)
        box((.42, .38, .2), (.06, -.16, 1.52), mat('butter', '#ffd84d', .3, coat=.6, sss=.3), (.08, -.1, .5), .05)
        for _ in range(140): a = rnd.random() * math.tau; q = rnd.random() ** .5; ball(rnd.uniform(.012, .022), (1.3 * q * math.cos(a), .95 * q * math.sin(a) - .05, 1.15 - .75 * q + rnd.uniform(-.05, .1)), sg, seg=8)
    else:
        s = mat('sauce', *SAUCE[v][:2], coat=1, sss=.04); drip((.05, -.14, 1.36), .5, s, 11, .6); drip((-.5, .0, .98), .36, s, 12, .5); drip((.62, -.08, .98), .38, s, 14, .5)
        if v == 'jahody':
            st = mat('straw', '#dd1f33', .3, coat=.8, sss=.1); seed = mat('seed', '#f5cf6a', .5); leaf = mat('leaf', '#3f8f3a', .5)
            for x, y, z, r, tl in [(.02, -.2, 1.68, .33, .25), (-.62, -.22, 1.2, .26, -.5), (.72, -.25, 1.2, .26, .55)]:
                N = 40; rg = [[(r * a * math.cos(j / N * math.tau), r * a * math.sin(j / N * math.tau), r * zz) for j in range(N)] for a, zz in [(.03, 1.25), (.35, 1.05), (.7, .55), (.95, 0), (1, -.35), (.8, -.7), (.3, -.85), (.02, -.86)]]; o = tube(rg[::-1], st, loc=(x, y, z), rot=(.25, tl, 0), sub=2)
                M = o.matrix_basis.copy()
                for i in range(26):
                    zz = rnd.uniform(-.55, 1.0); a = i * 2.4; rr = max(.05, 1.0 * (1 - max(0, zz + .2) / 1.55) ** .75); p = M @ Vector((r * rr * math.cos(a), r * rr * math.sin(a), r * zz)); ball(.021, p, seed, seg=8)
    return dict(c=(0, 0, .8), h=3.35, el=30)
def krapfen():
    tray(1.5, 1.1); m = mat('kr', '#a85a1c', .7, bump=.4, bscale=7, col2='#cb7c2e', sss=.06); rnd = random.Random(5); sg = mat('cs', '#f1d3a4', .5, sss=.2); s2 = mat('cs2', '#8a4a1c', .7)
    for x, y, z, r in [(-.68, .12, .56, .62), (.7, .1, .56, .62), (.0, -.12, 1.18, .66)]:
        o = ball(r, (x, y, z), m, (1, 1, .88), (rnd.random(), rnd.random(), 0)); t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .5; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .14
        for i in range(330):
            a = rnd.random() * math.tau; u = rnd.uniform(-.5, 1); w = math.sqrt(1 - u * u); s = rnd.uniform(.012, .024); q = r * 1.01; box((s * 2,) * 3, (x + q * w * math.cos(a), y + q * w * math.sin(a), z + q * .88 * u), sg if rnd.random() < .75 else s2, (rnd.random() * 3, rnd.random() * 3, 0), .005, 1)
    return dict(c=(0, 0, .8), h=3.2, el=26)
def kakao():
    red = mat('mug', '#b3202c', .25, coat=.8); wh = mat('in', '#fbf1dd', .35, coat=.5); N = 72
    prof = [(.02, -1), (.7, -1), (.78, -.94), (.82, -.6), (.86, .1), (.9, .8), (.88, .86), (.83, .8), (.79, .1), (.7, -.7), (.02, -.72)]; tube([[(a * math.cos(j / N * math.tau), a * math.sin(j / N * math.tau), z) for j in range(N)] for a, z in prof], red, sub=1)
    bpy.ops.mesh.primitive_torus_add(major_radius=.42, minor_radius=.1, major_segments=48, minor_segments=20, location=(1.0, -.05, -.05), rotation=(math.pi / 2, 0, 0)); h = bpy.context.object; h.scale = (.9, 1.12, 1); h.data.materials.append(red); bpy.ops.object.shade_smooth()
    # snowflake band
    for i in range(3):
        a = i * math.pi / 3; box((.05, .03, .62), (0, -.875, -.1), wh, (0, a, 0), .012, 2)
    bpy.ops.mesh.primitive_cylinder_add(radius=.82, depth=.06, vertices=72, location=(0, 0, .66)); bpy.context.object.data.materials.append(mat('choc', '#4a2110', .15, coat=1)); bpy.ops.object.shade_smooth()
    cr = mat('cream', '#fff8ec', .45, sss=.35, coat=.2); rg = []
    for i in range(90):
        k = i / 89; a0 = k * math.tau * 3.1; R = .47 * (1 - k) ** .8; c = (R * math.cos(a0), R * math.sin(a0), .78 + k * .78); q = .27 * (1 - k * .72); rg.append([(c[0] + q * math.cos(b) * math.cos(a0), c[1] + q * math.cos(b) * math.sin(a0), c[2] + q * math.sin(b)) for b in (j / 24 * math.tau for j in range(24))])
    tube(rg, cr); sh = mat('sh', '#3b1a0c', .5); rnd = random.Random(1)
    for _ in range(46): a = rnd.random() * math.tau; k = rnd.random(); R = .68 * (1 - k) + .05; box((.09, .03, .03), (R * math.cos(a), R * math.sin(a), .98 + k * .6), sh, (rnd.random(), rnd.random(), rnd.random() * 3), .008, 1)
    return dict(c=(.12, 0, .2), h=3.05, el=22)

def euro_sign(m, loc, s, rot=(math.pi / 2, 0, 0), d=.03):
    c = bpy.data.curves.new('e', 'FONT'); c.body = '€'; c.size = s; c.extrude = d; c.bevel_depth = .008; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('e', c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; c.materials.append(m); return o
def cash():
    g = mat('n1', '#7fae86', .7); g2 = mat('n2', '#f0ead6', .7); g3 = mat('n3', '#e09a52', .7); ink = mat('ink', '#3f6b49', .6); gold = mat('gold', '#e5b23c', .25, metal=.9); gd = mat('gold2', '#b9811f', .3, metal=.9)
    for i, (rz, m, dx) in enumerate([(.34, g3, .12), (.12, g, 0), (-.12, g, -.1)]):
        R = (math.pi / 2 - .12, rz, 0); box((2.6, 1.35, .05), (dx, .25 - i * .13, .35 + .12 * (2 - i)), m, R, .02, 2)
        if i == 2:
            box((2.34, 1.1, .02), (dx, .25 - i * .13 - .03, .35), g2, R, .02, 2); box((2.26, 1.02, .02), (dx, .25 - i * .13 - .04, .35), g, R, .02, 2); euro_sign(ink, (dx - .35, -.06, .42), .85, (math.pi / 2 - .12, rz, 0))
    for i, (x, z, r) in enumerate([(.55, -.52, .52), (-.35, -.7, .4)]):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=.14, vertices=72, location=(x, -.5 - i * .12, z), rotation=(math.pi / 2 - .1, 0, .15)); o = bpy.context.object; o.data.materials.append(gd); b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 4; bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_torus_add(major_radius=r * .84, minor_radius=.03, location=(x + .01, -.575 - i * .12, z), rotation=(math.pi / 2 - .1, 0, .15), major_segments=64); bpy.context.object.data.materials.append(gold); bpy.ops.object.shade_smooth()
        euro_sign(gold, (x + .01, -.585 - i * .12, z), r * 1.35, (math.pi / 2 - .1, 0, .15))
    return dict(c=(0, 0, .02), h=3.0, el=8)
def waves(m, x, y, z, s, rz=0):
    for i in range(3):
        c = bpy.data.curves.new('w', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .055 * s; c.use_fill_caps = True; sp = c.splines.new('POLY'); n = 16; sp.points.add(n - 1); R = (.24 + i * .22) * s
        for k in range(n): a = -.8 + 1.6 * k / (n - 1); sp.points[k].co = (x + R * math.cos(a + rz), y, z + R * math.sin(a + rz), 1)
        o = bpy.data.objects.new('w', c); bpy.context.collection.objects.link(o); c.materials.append(m)
def card():
    b = mat('cb', '#2f5bd8', .3, coat=.8); b2 = mat('cb2', '#f0a04a', .35, coat=.6); chip = mat('chip', '#f1cb6a', .3, metal=.7); w = mat('w', '#ffffff', .4)
    R = (math.pi / 2 - .1, -.2, 0); box((2.5, 1.58, .07), (.12, .3, .3), b2, (math.pi / 2 - .1, .16, 0), .03, 3); o = box((2.5, 1.58, .07), (0, 0, 0), b, R, .03, 3); M = o.matrix_basis.copy()
    def on(sz, x, y, m, bv=.02): q = box(sz, (0, 0, 0), m, (0, 0, 0), bv, 3); q.matrix_basis = M @ __import__('mathutils').Matrix.Translation((x, y, .045))
    on((.46, .36, .03), -.8, .12, chip, .012)
    for i in range(4): on((.34, .07, .02), -.85 + i * .44, -.32, w, .008)
    on((.7, .1, .02), -.67, .53, w, .008)
    return dict(c=(.05, 0, .12), h=2.9, el=8)
def phone():
    b = mat('pb', '#20262b', .3, coat=.6, metal=.4); s = mat('ps', '#10362a', .2, coat=1); w = mat('w', '#ffb067', .4); R = (math.pi / 2 - .1, .16, .1); o = box((1.3, 2.5, .16), (-.35, 0, 0), b, R, .06, 4); M = o.matrix_basis.copy(); T = __import__('mathutils').Matrix.Translation
    def on(sz, x, y, m, bv=.02, z=.09): q = box(sz, (0, 0, 0), m, (0, 0, 0), bv, 3); q.matrix_basis = M @ T((x, y, z))
    on((1.16, 2.34, .03), 0, 0, s, .014); on((.92, .58, .04), 0, .55, mat('pc', '#f0a04a', .35, coat=.5), .015, .11); g = mat('ok', '#6fe0a2', .4); 
    bpy.ops.mesh.primitive_cylinder_add(radius=.32, depth=.05, vertices=64); q = bpy.context.object; q.data.materials.append(g); q.matrix_basis = M @ T((0, -.4, .11)); bpy.ops.object.shade_smooth()
    dk = mat('dk', '#0d2a1f', .4); 
    for sz, x, y, a in [((.17, .07, .04), -.085, -.44, -.8), ((.32, .07, .04), .045, -.385, .85)]: q = box(sz, (0, 0, 0), dk, bev=.012, seg=2); q.matrix_basis = M @ T((x, y, .145)) @ __import__('mathutils').Matrix.Rotation(a, 4, 'Z')
    waves(w, .55, -.1, .25, 1.0); return dict(c=(.12, 0, 0), h=2.95, el=6)

JOBS = {**{f'churros-{v}': (lambda v=v: churros(v)) for v in ('none', 'cokolada', 'bila', 'nutella', 'oreo', 'karamel')}, **{f'poffertjes-{v}': (lambda v=v: poffertjes(v)) for v in ('cukr', 'nutella', 'jahody')}, 'apfelkrapfen-skorice': krapfen, 'kakao-none': kakao, 'cash': cash, 'card': card, 'phone': phone}
names = sys.argv[1:] or list(JOBS); i, n = map(int, os.environ.get('PART', '0/1').split('/'))
for name in names[i::n]:
    bpy.ops.wm.read_factory_settings(use_empty=True); fr = JOBS[name](); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SPP; cy.device = 'CPU'; cy.max_bounces = 6; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1
    try: cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: print('no denoise', e)
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = RES; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .93, .84, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    c = Vector(fr['c']); el = math.radians(fr.get('el', 12)); D = 12
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = c + Vector((0, -math.cos(el), math.sin(el))) * D; co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens_unit = 'FOV'; cam.angle = 2 * math.atan(fr['h'] / 2 / D)
    for loc, e, s, col in [((-4, -6, 7), 620, 3, (1, .95, .88)), ((6, -4, 2), 160, 4, (.85, .92, 1)), ((2, 6, 6), 520, 3, (1, .85, .65))]:
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.size = s; L.color = col; o = bpy.data.objects.new('l', L); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (c - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('done', name, flush=True)
