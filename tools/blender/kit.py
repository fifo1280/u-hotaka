# v11 modelling kit: real bevels, grain-aligned UVs in metres, smooth weighted normals and per-vertex ambient occlusion.
# Everything is written in three.js coordinates (x right, y up, +z towards the player); JS picks the materials by name.
import bpy, bmesh, math, random, os, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
PI = math.pi
def R(rx=0, ry=0, rz=0): return Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
def Tr(x, y=None, z=None): return Matrix.Translation(Vector(x if y is None else (x, y, z)))
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))          # three → blender
COL = {}
def color(name, c, metal=0, rough=.5, alpha=1): COL[name] = (c, metal, rough, alpha)
def _mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; c, me, ro, al = COL.get(name, ('#999999', 0, .6, 1))
    lin = [(v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]]
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro
    if al < 1: b.inputs['Alpha'].default_value = al; m.surface_render_method = 'BLENDED'
    return m
KITS = []
class Kit:
    """one exported object; pivot = its origin; dyn=True for parts the game moves (they do not darken the static ones)"""
    def __init__(s, name, pivot=(0, 0, 0), parent=None, dyn=False, root=None, seed=1):
        s.name = name; s.p = Vector(pivot); s.parent = parent; s.dyn = dyn; s.root = root or (parent.root if parent else name)
        s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UVMap'); s.mats = []; s.rnd = random.Random(seed); KITS.append(s)
    def _mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def _add(s, m, verts, faces, uvf, M=None, smooth=True):
        # uvf: list of per-face uv lists
        M = M or Matrix.Identity(4); vs = [s.bm.verts.new(M @ Vector(v)) for v in verts]; mi = s._mi(m); fl = M.determinant() < 0
        for f, u in zip(faces, uvf):
            if len(set(f)) < 3: continue
            idx = list(f); uu = list(u)
            if len(set(idx)) < len(idx):
                k = [i for i in range(len(idx)) if idx[i] != idx[i - 1]]; idx = [idx[i] for i in k]; uu = [uu[i] for i in k]
            if fl: idx.reverse(); uu.reverse()
            try: fc = s.bm.faces.new([vs[i] for i in idx])
            except ValueError: continue
            fc.material_index = mi; fc.smooth = smooth
            for l, w in zip(fc.loops, uu): l[s.uv].uv = w
    def box(s, m, size, pos=(0, 0, 0), rot=None, bev=.003, seg=2, grain=None, taper=0, M=None):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1)
        for v in t.verts:
            k = 1 - taper if v.co.y > 0 else 1; v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1], v.co.z * size[2] * k))
        bev = min(bev, min(size) * .45)
        if bev > 0: bmesh.ops.bevel(t, geom=t.edges[:], offset=bev, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        t.normal_update(); g = 'xyz'.index(grain) if grain else max(range(3), key=lambda i: size[i])
        ou, ov = s.rnd.random() * 7, s.rnd.random() * 7; V = [v.co.copy() for v in t.verts]; t.verts.index_update(); F = []; U = []
        for f in t.faces:
            n = f.normal; ax = max(range(3), key=lambda i: abs(n[i])); o = [i for i in range(3) if i != ax]
            if g in o: a = g; b = o[0] if o[1] == g else o[1]
            else: a, b = o
            F.append([v.index for v in f.verts]); U.append([(v.co[a] + ou, v.co[b] + ov + ax * .37) for v in f.verts])
        t.free(); X = Tr(pos) @ (rot or Matrix.Identity(4))
        s._add(m, V, F, U, (M or Matrix.Identity(4)) @ X)
    def lathe(s, m, prof, pos=(0, 0, 0), rot=None, seg=24, arc=1, M=None, fn=None):
        # prof [(r, y)…] from the bottom outside upwards = outward normals; closed fan ends when r == 0
        n = seg + 1 if arc < 1 else seg; V = []; idx = []; L = [0]; mr = max(r for r, _ in prof) or .01
        for a, b in zip(prof, prof[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        for r, y in prof:
            if r < 1e-6: V.append((0, y, 0)); idx.append([len(V) - 1] * (n + 1)); continue
            row = []
            for i in range(n):
                a = i / seg * 2 * PI * arc; rr, yy = (fn(r, y, a) if fn else (r, y)); V.append((rr * math.sin(a), yy, rr * math.cos(a))); row.append(len(V) - 1)
            idx.append(row + [row[0]] if arc == 1 else row)
        F = []; U = []; w = 2 * PI * arc * mr / seg
        for j in range(len(prof) - 1):
            for i in range(seg):
                F.append([idx[j][i], idx[j][i + 1], idx[j + 1][i + 1], idx[j + 1][i]]); U.append([(i * w, L[j]), ((i + 1) * w, L[j]), ((i + 1) * w, L[j + 1]), (i * w, L[j + 1])])
        s._add(m, V, F, U, (M or Matrix.Identity(4)) @ Tr(pos) @ (rot or Matrix.Identity(4)))
    def cyl(s, m, r1, r2, h, pos=(0, 0, 0), rot=None, seg=20, bev=None, M=None):   # centred, along local y
        b = min(r1, r2, h / 2) * .18 if bev is None else bev; b = min(b, .006)
        if r2 < 1e-6: p = [(0, -h / 2), (r1 - b, -h / 2), (r1, -h / 2 + b), (0, h / 2)]
        else: p = [(0, -h / 2), (max(r1 - b, 0), -h / 2), (r1, -h / 2 + b), (r2, h / 2 - b), (max(r2 - b, 0), h / 2), (0, h / 2)]
        s.lathe(m, p, pos, rot, seg, M=M)
    def sph(s, m, r, pos=(0, 0, 0), scale=(1, 1, 1), seg=16, rot=None, M=None):
        n = max(4, seg // 2); s.lathe(m, [(r * math.sin(i / n * PI) if 0 < i < n else 0, -r * math.cos(i / n * PI)) for i in range(n + 1)], seg=seg, M=(M or Matrix.Identity(4)) @ Tr(pos) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((*scale, 1)))
    def tube(s, m, pts, r, seg=10, sub=0, closed=False, cap=True, M=None):
        P = [Vector(p) for p in pts]; n = len(P)
        if sub:                                                        # Catmull-Rom smoothing
            Q = []; g = lambda i: P[i % n] if closed else P[max(0, min(n - 1, i))]
            for i in range(n if closed else n - 1):
                a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
                for k in range(sub): t = k / sub; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
            if not closed: Q.append(P[-1])
            P = Q; n = len(P)
        rf = r if callable(r) else (lambda t: r); V = []; F = []; U = []; up = None; ln = 0; Ls = [0]
        for i in range(n):
            t = ((P[(i + 1) % n] - P[i - 1]) if closed else (P[min(n - 1, i + 1)] - P[max(0, i - 1)])).normalized()
            if up is None: up = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
            x = t.cross(up).normalized(); up = x.cross(t).normalized(); q = rf(i / max(1, n - 1))
            for j in range(seg): a = j / seg * 2 * PI; V.append(P[i] + (x * math.cos(a) + up * math.sin(a)) * q)
            if i: ln += (P[i] - P[i - 1]).length; Ls.append(ln)
        Ls.append(ln + (P[0] - P[-1]).length); w = 2 * PI * rf(.5) / seg
        for i in range(n if closed else n - 1):
            for j in range(seg):
                a, b = i * seg, ((i + 1) % n) * seg; k = (j + 1) % seg; F.append([a + j, a + k, b + k, b + j][::-1]); U.append([(Ls[i], j * w), (Ls[i], (j + 1) * w), (Ls[i + 1], (j + 1) * w), (Ls[i + 1], j * w)][::-1])
        if cap and not closed:
            F += [list(range(seg)), [(n - 1) * seg + j for j in range(seg)][::-1]]; U += [[(0, 0)] * seg] * 2
        s._add(m, V, F, U, M)
    def prism(s, m, pts, depth, M=None, bev=.002, grain=0):          # outline (x, y) counter-clockwise, extruded along z (centred)
        t = bmesh.new(); vs = [t.verts.new((x, y, -depth / 2)) for x, y in pts]; f = t.faces.new(vs[::-1]); r = bmesh.ops.extrude_face_region(t, geom=[f])
        for v in r['geom']:
            if isinstance(v, bmesh.types.BMVert): v.co.z += depth
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        if bev: 
            t.normal_update(); e = [x for x in t.edges if len(x.link_faces) == 2 and x.calc_face_angle() > .9]; bmesh.ops.bevel(t, geom=e, offset=bev, segments=1, affect='EDGES', clamp_overlap=True)
        t.normal_update(); t.verts.index_update(); ou, ov = s.rnd.random() * 7, s.rnd.random() * 7; F = []; U = []
        for f in t.faces:
            F.append([v.index for v in f.verts]); z = abs(f.normal.z) > .5; h = abs(f.normal.y) > abs(f.normal.x)
            uv = [((v.co.x, v.co.y) if z else (v.co.x, v.co.z) if h else (v.co.y, v.co.z)) for v in f.verts]; U.append([((b if grain else a) + ou, (a if grain else b) + ov) for a, b in uv])
        V = [v.co.copy() for v in t.verts]; t.free(); s._add(m, V, F, U, M)
    def surf(s, m, fn, nu, nv, uv=None, M=None, flip=False):              # fn(u, v) → point
        V = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; F = []; U = []; uvf = uv or (lambda u, v: (u, v)); I = lambda i, j: i * (nv + 1) + j
        for i in range(nu):
            for j in range(nv):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; q = q[::-1] if flip else q; F.append([I(*x) for x in q]); U.append([uvf(a / nu, b / nv) for a, b in q])
        s._add(m, V, F, U, M)
    def finish(s):
        bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts[:], dist=1e-6); s.bm.normal_update()
        me = bpy.data.meshes.new(s.name)
        for v in s.bm.verts: v.co = (C @ (v.co - s.p))
        s.bm.normal_update(); bmesh.ops.triangulate(s.bm, faces=[f for f in s.bm.faces if len(f.verts) > 4]); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(_mat(m))
        me.set_sharp_from_angle(angle=math.radians(38)); o = bpy.data.objects.new(s.name, me); bpy.context.collection.objects.link(o)
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        s.o = o; q = s.p - (s.parent.p if s.parent else Vector((0, 0, 0)))
        if s.parent: o.parent = s.parent.o
        o.location = C @ q; return o

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); KITS.clear(); COL.clear()
def _tris(k, solid=True):
    me = k.o.data; me.calc_loop_triangles(); W = C @ Tr(k.p); vs = [C @ Tr(k.p) @ (C.inverted() @ v.co) for v in me.vertices]
    skip = {i for i, m in enumerate(k.mats) if COL.get(m, (0, 0, 0, 1))[3] < 1}
    return vs, [tuple(t.vertices) for t in me.loop_triangles if t.material_index not in skip]
def ao(ground=True, dist=.18, rays=40, floor=0.0, strength=.9, per_root=True, extra=None):
    rnd = np.random.default_rng(3); u, v = rnd.random(rays), rnd.random(rays); ph = 2 * PI * u; r = np.sqrt(v); D = [Vector((a, b, c)) for a, b, c in zip(r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - v))]
    trees = {}
    def tree(ks, g=True):
        V = []; F = []
        for k in ks:
            v, f = _tris(k); b = len(V); V += v; F += [tuple(i + b for i in t) for t in f]
        if g and ground: b = len(V); V += [C @ Vector(p) for p in [(-50, floor, -50), (50, floor, -50), (50, floor, 50), (-50, floor, 50)]]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
        for e in (extra or []) if g else []: b = len(V); V += [C @ Vector(p) for p in e]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
        return BVHTree.FromPolygons(V, F)
    for k in KITS:
        key = k.name if k.dyn else (k.root if per_root else '*')
        if key not in trees: trees[key] = tree([k], False) if k.dyn else tree([q for q in KITS if not q.dyn and (not per_root or q.root == k.root)])
        bvh = trees[key]; me = k.o.data; col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = col; off = C @ k.p
        for i, vt in enumerate(me.vertices):
            n = vt.normal; p = vt.co + off + n * 4e-4 * (dist / .18); q = n.to_track_quat('Z', 'Y'); h = 0
            for d in D:
                hit = bvh.ray_cast(p, q @ d, dist)
                if hit[0] is not None: h += 1 - (hit[3] / dist) * .75
            a = 1 - strength * h / rays; a = max(.12, a); col.data[i].color = (a, a, a, 1)
def build(path=None, prev=None, **k):
    for x in KITS: x.finish()
    bpy.context.view_layer.update(); ao(**k)
    if path: bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_attributes=False, export_animations=False)
    print('TRIS', {x.name: sum(len(p.vertices) - 2 for p in x.o.data.polygons) for x in KITS})
def rrect(w, h, r, n=5):                                              # rounded rectangle outline, counter-clockwise
    o = []
    for cx, cy, a0 in [(w / 2 - r, -h / 2 + r, -PI / 2), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, PI / 2), (-w / 2 + r, -h / 2 + r, PI)]:
        o += [(cx + r * math.cos(a0 + i / n * PI / 2), cy + r * math.sin(a0 + i / n * PI / 2)) for i in range(n + 1)]
    return o
