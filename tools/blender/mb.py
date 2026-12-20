# fast mesh builder: many boxes/prisms in three.js coordinates, one object, several materials, box-projected UVs
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler

def R(rx=0, ry=0, rz=0):
    return Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()

class MB:
    def __init__(self, name, uv_scale=1.0):
        self.name = name; self.bm = bmesh.new(); self.uv = self.bm.loops.layers.uv.new('UVMap'); self.mats = []; self.k = 1 / uv_scale
    def mi(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def _face(self, vs, m, smooth=False):
        bv = [self.bm.verts.new((p.x, -p.z, p.y)) for p in vs]
        f = self.bm.faces.new(bv); f.material_index = self.mi(m); f.smooth = smooth
        # box-projected UVs from the dominant normal axis (three space)
        n = (vs[1] - vs[0]).cross(vs[2] - vs[0]); ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(2, 1), (0, 2), (0, 1)][ax]
        for l, p in zip(f.loops, vs): l[self.uv].uv = (p[a] * self.k, p[b] * self.k)
        return f
    def box(self, m, size, pos, rot=None, taper=0.0, smooth=False):
        sx, sy, sz = [s / 2 for s in size]; M = Matrix.Translation(Vector(pos)) @ (rot or Matrix.Identity(4))
        c = [Vector((x * (1 - taper if y > 0 else 1), y, z * (1 - taper if y > 0 else 1))) for (x, y, z) in
             [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]]
        c = [M @ v for v in c]
        for q in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)]:
            self._face([c[i] for i in q], m, smooth)
    def prism(self, m, pts2d, depth, M, smooth=False):
        # extrude a 2D outline (x, y) along local z by depth, transformed by matrix M
        n = len(pts2d); f = [M @ Vector((x, y, -depth / 2)) for x, y in pts2d]; b = [M @ Vector((x, y, depth / 2)) for x, y in pts2d]
        self._face(f[::-1], m); self._face(b, m)
        for i in range(n):
            j = (i + 1) % n; self._face([f[i], f[j], b[j], b[i]], m, smooth)
    def cyl(self, m, r1, r2, h, M, seg=12, smooth=True, caps=True):
        bot = [M @ Vector((r1 * math.cos(a), -h / 2, r1 * math.sin(a))) for a in [i / seg * 2 * math.pi for i in range(seg)]]
        top = [M @ Vector((r2 * math.cos(a), h / 2, r2 * math.sin(a))) for a in [i / seg * 2 * math.pi for i in range(seg)]]
        for i in range(seg):
            j = (i + 1) % seg; self._face([bot[i], top[i], top[j], bot[j]], m, smooth)
        if caps:
            if r1 > 0: self._face(bot, m)
            if r2 > 0: self._face(top[::-1], m)
    def grid(self, m, P, nu, nv, smooth=True):
        # P(u, v) -> Vector, u,v in [0,1]
        pts = [[P(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                self._face([pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]], m, smooth)
    def done(self, parent=None, merge=0.0):
        if merge: bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=merge)
        me = bpy.data.meshes.new(self.name); self.bm.normal_update(); self.bm.to_mesh(me); self.bm.free()
        for m in self.mats: me.materials.append(m)
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o)
        if parent: o.parent = parent
        return o
