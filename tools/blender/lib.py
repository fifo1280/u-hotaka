# tiny helper layer: build in three.js coordinates (y up, +z towards the player), export glTF
import bpy, bmesh, math
from mathutils import Vector, Matrix
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def T(x, y, z): return Vector((x, -z, y))   # three → blender
MATS = {}
def mat(name, color, metal=0.0, rough=0.5, alpha=1.0, emit=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = color.lstrip('#'); rgb = [int(c[i:i+2], 16) / 255 for i in (0, 2, 4)]
    lin = [(v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1
    MATS[name] = m; return m
def _fin(o, m, bevel=0, seg=2, parent=None, smooth=False):
    if m: o.data.materials.append(m)
    if bevel:
        bm = o.modifiers.new('bev', 'BEVEL'); bm.width = bevel; bm.segments = seg; bm.limit_method = 'ANGLE'; bm.harden_normals = False
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if parent: bpy.context.view_layer.update(); o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def box(name, sx, sy, sz, x, y, z, m=None, bevel=0, seg=2, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=T(x, y, z)); o = bpy.context.object; o.name = name
    o.scale = (sx, sz, sy); o.rotation_euler = (rot[0], -rot[2], rot[1]); bpy.ops.object.transform_apply(scale=True)
    return _fin(o, m, bevel, seg, parent)
def cyl(name, r1, r2, h, x, y, z, m=None, seg=24, axis='y', bevel=0, parent=None, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=h, location=T(x, y, z)); o = bpy.context.object; o.name = name
    if axis == 'y': pass                       # blender z = three y
    elif axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)   # along three z (towards player)
    elif axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)
    bpy.ops.object.transform_apply(rotation=True)
    return _fin(o, m, bevel, 2, parent, smooth)
def lathe(name, pts, x, y, z, m=None, seg=32, parent=None):
    # pts: [(r, h)] in three units, revolved around three y
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for (r, h) in pts:
        ring = [bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in [i / seg * 2 * math.pi for i in range(seg)]]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = T(x, y, z)
    return _fin(o, m, 0, 2, parent, True)
def sphere(name, r, x, y, z, m=None, seg=16, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=T(x, y, z)); o = bpy.context.object; o.name = name
    o.scale = (scale[0], scale[2], scale[1]); bpy.ops.object.transform_apply(scale=True)
    return _fin(o, m, 0, 2, parent, True)
def torus(name, R, r, x, y, z, m=None, arc=1.0, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=24, minor_segments=8, location=T(x, y, z)); o = bpy.context.object; o.name = name
    o.rotation_euler = rot; bpy.ops.object.transform_apply(rotation=True)
    return _fin(o, m, 0, 2, parent, True)
def boolean(target, cutter, op='DIFFERENCE'):
    md = target.modifiers.new('bool', 'BOOLEAN'); md.object = cutter; md.operation = op; md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target; bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
def empty(name, x, y, z, parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = T(x, y, z)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def origin_to(o, x, y, z):
    # move the object's origin (pivot) to a three-space point, keeping the geometry where it is
    p = T(x, y, z); w = o.matrix_world.copy(); d = w.inverted() @ p
    o.data.transform(Matrix.Translation(-d)); o.location = w @ d
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_draco_mesh_compression_enable=False)
def tray(name, w, d, h, flare, x, y, z, m=None, thick=.002, parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    b = [bm.verts.new(v) for v in [(-w/2, -d/2, 0), (w/2, -d/2, 0), (w/2, d/2, 0), (-w/2, d/2, 0)]]
    W, D = w/2 + flare, d/2 + flare
    t = [bm.verts.new(v) for v in [(-W, -D, h), (W, -D, h), (W, D, h), (-W, D, h)]]
    bm.faces.new(b[::-1])
    for i in range(4):
        j = (i + 1) % 4; bm.faces.new((b[i], b[j], t[j], t[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = T(x, y, z)
    s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = thick; s.offset = 1
    return _fin(o, m, 0, 2, parent)

def parent_to(o, p):
    o.parent = p; o.matrix_parent_inverse = p.matrix_world.inverted()
def preview(path, eye=(0, .6, .9), at=(0, .1, 0), size=(800, 560), lens=45):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = path
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.location = T(*eye); cam.data.lens = lens
    d = T(*at) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
    for (loc, e, sz) in [((1.2, 1.6, 1.4), 300, 1.2), ((-1.4, 1.0, .6), 120, 1.5)]:
        l = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA')); l.data.energy = e; l.data.size = sz; bpy.context.collection.objects.link(l); l.location = T(*loc)
        dd = T(*at) - l.location; l.rotation_euler = dd.to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.render.render(write_still=True)
