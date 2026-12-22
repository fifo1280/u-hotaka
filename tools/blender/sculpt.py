# implicit-surface sculpting for Blender: shapes are distance fields that blend smoothly into each other, so a body or a
# garment is ONE connected surface. The field is meshed (marching cubes), then smoothed and reduced in Blender.
# needs: numpy, scikit-image  ·  all coordinates are the game's (x right, y up, z forward, metres)
import numpy as np, bpy
from skimage import measure

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(P, c, r):
    c, r = np.float32(c), np.float32(r); q = P - c; k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / r ** 2) ** 2).sum(-1)) + 1e-9; return k0 * (k0 - 1) / k1
def seg(P, a, b, r0, r1=None):   # round cone (approx.)
    a, b = np.float32(a), np.float32(b); r1 = r0 if r1 is None else r1; d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)
def chain(P, pts, k=.01):   # [(x, y, z, r), ...] → smooth tube
    f = None
    for a, b in zip(pts, pts[1:]): g = seg(P, a[:3], b[:3], a[3], b[3]); f = g if f is None else smin(f, g, k)
    return f
def loft(P, rows, p=2.3):   # rows [(y, half width, half depth, z centre)] → body section that varies with height
    r = np.array(rows, np.float32); r = r[np.argsort(r[:, 0])]; y = P[..., 1]
    from numpy import interp
    a, b, c = (smooth_interp(y, r[:, 0], r[:, i]) for i in (1, 2, 3))
    q = (np.abs(P[..., 0] / a) ** p + np.abs((P[..., 2] - c) / b) ** p) ** (1 / p); return (q - 1) * np.minimum(a, b)
def smooth_interp(x, xs, ys):   # monotone-ish cubic through the rows
    m = np.gradient(ys, xs); i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); h = xs[i + 1] - xs[i]; t = np.clip((x - xs[i]) / h, 0, 1)
    return ((2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * h * m[i] + (-2 * t**3 + 3 * t**2) * ys[i + 1] + (t**3 - t**2) * h * m[i + 1]).astype(np.float32)
def grid(lo, hi, h):
    ax = [np.arange(l, u + h, h, dtype=np.float32) for l, u in zip(lo, hi)]; return np.stack(np.meshgrid(*ax, indexing='ij'), -1)
def noise(P, f, seed=0):   # cheap smooth noise −1..1 from a few rotated waves
    r = np.random.default_rng(seed); out = 0
    for _ in range(5): d = r.normal(size=3); d *= f / np.linalg.norm(d) * r.uniform(.7, 1.3); out = out + np.sin(P @ np.float32(d) + r.uniform(0, 6.28))
    return (out / 5).astype(np.float32)

def mesh(name, fn, lo, hi, h, tris, smooth=2, post=None, attrs=None):
    """fn(P) → field; post(v) moves the finished vertices (e.g. lowers the arms); attrs {name: fn(v)} → vertex attributes"""
    v, f = surface(fn, lo, hi, h)
    me = bpy.data.meshes.new(name); me.from_pydata([(a, -c, b) for a, b, c in v.tolist()], [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    for ob in bpy.context.view_layer.objects: ob.select_set(ob == o)
    if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; bpy.ops.object.modifier_apply(modifier='s')
    if len(f) > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); bpy.ops.object.modifier_apply(modifier='d')
    me.validate()
    w = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', w); w = w.reshape(-1, 3); w = np.stack([w[:, 0], w[:, 2], -w[:, 1]], -1)
    for k, a in (attrs or {}).items(): at = me.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.float32(a(w)))
    if post: w = post(w); me.vertices.foreach_set('co', np.stack([w[:, 0], -w[:, 2], w[:, 1]], -1).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update(); return o
def surface(fn, lo, hi, h):
    P = grid(lo, hi, h); F = fn(P); F = np.pad(F, 1, constant_values=1)
    v, f, _, _ = measure.marching_cubes(F, 0); v = (v - 1) * h + np.float32(lo); return v.astype(np.float32), f[:, ::-1] if _outward(v, f) < 0 else f
def _outward(v, f): a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; return np.einsum('ij,ij->i', a, np.cross(b, c)).sum()
