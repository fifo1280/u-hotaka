# the people of the market: one smooth connected surface per garment / body part (see sculpt.py)
# the arms are sculpted raised by 40° (clean armpits) and lowered into the game's bind pose afterwards
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from lib import reset, mat, export
from sculpt import *
ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
reset(); M0 = mat('Cloth', '#8a8f98', 0, .8)
TH = np.radians(40); JY = 1.42
SH = {'M': .178, 'F': .158}
def want(n): return not ONLY or any(n.startswith(o) for o in ONLY)
def out(name, fn, lo, hi, h, tris, **k):   # every part also gets a light far-distance copy <name>_lo
    if want(name): o = mesh(name, fn, lo, hi, h, tris, **k); o.data.materials.append(M0); print(name, len(o.data.polygons), flush=True)
    if want(name) and not name.endswith('_lo') and name not in HAS_LO: o = mesh(name + '_lo', fn, lo, hi, h * 1.8, max(120, tris // 6), **k); o.data.materials.append(M0)
HAS_LO = {f'{a}_{s}' for a in ('Top_fit', 'Top_puff', 'Top_long', 'Top_lpuff', 'Pants', 'Head') for s in 'MF'} | {'Skirt', 'HandL', 'HandR', 'MittenL', 'MittenR'}
mir = lambda P: np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1)

# ---------- upper garments ----------
def torso_rows(s, cut):
    e = {'fit': 0, 'puff': .022, 'long': .012}[cut]
    if s == 'M': R = [(.4, .2, .15, 0), (.7, .185, .135, 0), (.88, .17, .122, .002), (1.0, .164, .118, .004), (1.1, .156, .112, .006), (1.2, .162, .116, .006), (1.3, .172, .122, .004), (1.38, .162, .11, -.002), (1.43, .125, .088, -.008), (1.5, .062, .058, -.012)]
    else: R = [(.4, .205, .16, 0), (.7, .188, .14, 0), (.88, .172, .124, 0), (.98, .163, .115, 0), (1.1, .138, .1, .004), (1.2, .144, .104, .006), (1.29, .152, .118, .012), (1.38, .142, .1, 0), (1.43, .108, .08, -.008), (1.5, .056, .052, -.012)]
    return [(y, a + e, b + e, c) for y, a, b, c in R]
def arm_axis(s): J = np.float32([SH[s], JY, 0]); d = np.float32([np.sin(TH), -np.cos(TH), 0]); return J, d
def baffle(u, per): return np.sqrt(np.abs(np.sin(u / per * np.pi)) + .02)
def parts(P, s, cut):
    Q = mir(P); J, d = arm_axis(s); t = (Q - J) @ d; e = {'fit': 0, 'puff': .014, 'long': .005}[cut]; q = .92 if s == 'F' else 1
    arm = chain(Q, [(*(J + np.float32([-.002, -.014, 0])), .0535 * q + e), (*(J + d * .13), .0505 * q + e), (*(J + d * .275), .0465 * q + e), (*(J + d * .52), .043 * q + e)], .02)
    tor = loft(P, torso_rows(s, cut))
    trap = smin(seg(Q, (.03, 1.452, -.014), (SH[s] - .03, 1.398, -.004), .052 * q + e * .4, .052 * q + e), seg(P, (0, 1.42, -.01), (0, 1.505, -.014), .075 * q, .0585 * q), .04)
    if cut == 'puff': tor = tor - .013 * (baffle(P[..., 1] - .03, .085) - .55); arm = arm - .011 * (baffle(t + .02, .078) - .55)
    else:   # soft folds: diagonal drag lines at the armpit, compression at elbow and waist
        n = noise(P * np.float32([1, 2.2, 1]), 26, 3); tor = tor - .0018 * n * (.5 + ss(1.2, 1.05, P[..., 1]) * .8)
        arm = arm - .0026 * noise(P, 75, 5) * np.exp(-((t - .27) / .06) ** 2) - .0008 * noise(P, 42, 6) - .002 * np.sin(t * 190 + Q[..., 2] * 60 + 1.5 * noise(P, 30, 8)) * np.exp(-((t - .45) / .04) ** 2)
    return smin(tor, trap, .035), arm, t
def shell(s, cut, hem, off=0):
    def f(P):
        a, b, t = parts(P, s, cut); y = P[..., 1]; b = smax(b, t - .505, .012); a = smax(smax(a, hem - y, .014), y - 1.515, .01)
        return smin(a, b, .032 if cut != 'puff' else .024) - off
    return f
def armw(s, cut):
    def f(v):
        a, b, t = parts(v, s, cut); w = ss(-.03, .035, a - b); return w * ss(-.075, .045, t + np.maximum(0, .0))
    return f
def lower(s, cut):
    W = armw(s, cut)
    def f(v):
        w = W(v); sg = np.sign(v[:, 0]) + (v[:, 0] == 0); x = np.abs(v[:, 0]) - SH[s]; y = v[:, 1] - JY; a = -TH * w; c, n = np.cos(a), np.sin(a)
        return np.stack([sg * (SH[s] + x * c - y * n), JY + x * n + y * c, v[:, 2]], -1)
    return f
BOX = ((-.66, .3, -.25), (.66, 1.56, .25))
for s in 'MF':
    for name, cut, hem in (('fit', 'fit', .88), ('puff', 'puff', .86), ('long', 'long', .45), ('lpuff', 'puff', .52)):
        A = {'_ARMW': armw(s, cut)}; lo = (BOX[0][0], hem - .03, BOX[0][2]); n = f'Top_{name}_{s}'; F = shell(s, cut, hem)
        kw = dict(post=lower(s, cut), attrs=A)
        out(n, F, lo, BOX[1], .005, {'fit': 5000, 'puff': 7200, 'long': 6000, 'lpuff': 8600}[name], **kw)
        out(n + '_lo', F, lo, BOX[1], .009, 1300, **kw)
        if name == 'lpuff': continue
        def cuff(P, s=s, cut=cut): a, b, t = parts(P, s, cut); return smax(np.abs(t - .492) - .021, b - .002, .005)
        out(f'Cuff_{cut}_{s}', cuff, (BOX[0][0], .9, -.09), (BOX[1][0], 1.16, .09), .0035, 1100, smooth=1, **kw)

# ---------- trousers ----------
def pants(s):
    hx = .088 if s == 'M' else .0924
    def f(P):
        Q = mir(P); y = P[..., 1]
        R = [(.78, .13, .1, -.004), (.86, .152, .108, -.006), (.93, .158, .11, -.006), (1.0, .15, .104, 0), (1.05, .146, .102, .002)] if s == 'M' else [(.78, .13, .104, -.006), (.86, .158, .114, -.01), (.93, .16, .114, -.01), (1.0, .144, .1, 0), (1.05, .132, .095, .002)]
        hip = smax(smax(loft(P, R, 2.2), .8 - y, .05), y - 1.03, .01)
        leg = chain(Q, [(hx, .9, -.002, .083), (hx, .72, 0, .0735), (hx, .53, .002, .0635), (hx, .38, -.004, .0605), (hx, .22, -.006, .0565), (hx, .05, -.008, .0555)], .03)
        leg = leg - .0017 * noise(P * np.float32([1, 1.7, 1]), 70, 9) * (np.exp(-((y - .54) / .07) ** 2) + np.exp(-((y - .8) / .06) ** 2) * .6) - .0022 * np.sin(y * 150 + P[..., 2] * 45 + P[..., 0] * 30 + 1.5 * noise(P, 30, 4)) * ss(.2, .1, y)
        leg = smax(leg, .078 - y, .01); leg = smax(leg, .004 - Q[..., 0], .008)   # a gap between the legs, joined at the crotch
        return smin(hip, leg, .03)
    return f
for s in 'MF':
    out(f'Pants_{s}', pants(s), (-.21, .06, -.16), (.21, 1.05, .16), .005, 4200); out(f'Pants_{s}_lo', pants(s), (-.21, .06, -.16), (.21, 1.05, .16), .009, 900)
def skirt(P):
    y = P[..., 1]; a = np.arctan2(P[..., 2], P[..., 0]); f = loft(P, [(.55, .245, .2, 0), (.7, .215, .17, 0), (.86, .176, .135, -.004), (.95, .165, .12, -.004), (1.03, .142, .102, 0)], 2.1)
    f = f - .007 * np.cos(a * 22) * ss(.96, .66, y); return smax(np.maximum(f, -(f + .012) * (y < .9) - 1 * (y >= .9)), np.maximum(.6 - y, y - 1.03), .004)
out('Skirt', skirt, (-.27, .58, -.23), (.27, 1.05, .23), .0045, 3600); out('Skirt_lo', skirt, (-.27, .58, -.23), (.27, 1.05, .23), .009, 900)

# ---------- head + neck ----------
EY = 1.665
def head(s):
    f_ = s == 'F'
    def f(P):
        Q = mir(P); y = P[..., 1]
        sk = ell(P, (0, 1.7, -.014), (.0835, .087, .1)); fc = ell(P, (0, 1.638, .012), (.074, .095, .08)); h = smin(sk, fc, .03)
        jaw = smin(seg(Q, (.052, 1.61, .0), (.022, 1.565, .062), .024 if f_ else .027, .02 if f_ else .024), seg(P, (-.012, 1.562, .068), (.012, 1.562, .068), .0165 if f_ else .021), .02); h = smin(h, jaw, .03)
        h = smin(h, seg(Q, (.05, 1.632, .052), (.058, 1.64, .03), .016), .035)                                     # cheekbones
        if not f_: h = smin(h, seg(Q, (.012, 1.688, .084), (.045, 1.69, .068), .007), .025)                      # brow ridge
        h = smax(h, -ell(Q, (.034, EY + .001, .105), (.021, .0115, .013)), .018)                                       # eye sockets
        h = smin(h, ell(Q, (.034, EY - .001, .071), (.0165, .0115, .0125)), .01)                                      # closed eye volume under the photo
        k = .88 if f_ else 1.0
        nose = smin(seg(P, (0, 1.672, .086), (0, 1.627, .102), .0065 * k, .0095 * k), smin(ell(P, (0, 1.6225, .1045), (.0105 * k, .009, .0105)), ell(Q, (.0105 * k, 1.619, .095), (.0075 * k, .0068, .0095)), .007), .008); h = smin(h, nose, .012)
        lips = smin(ell(P, (0, 1.5925, .088), (.022, .0058, .009)), ell(P, (0, 1.583, .0865), (.0185, .0062, .009)), .003); h = smin(h, lips, .008)
        ear = smax(ell(Q, (.087, 1.65, -.01), (.0085, .03, .019)), -ell(Q, (.097, 1.653, -.006), (.0075, .02, .0115)), .004); h = smin(h, ear, .007)
        nr = .047 if f_ else .055
        neck = smin(seg(P, (0, 1.6, -.024), (0, 1.5, -.014), nr, nr * 1.04), seg(Q, (.0, 1.468, -.02), (.09, 1.45, -.018), nr, .03), .035)
        if not f_: neck = smin(neck, ell(P, (0, 1.545, .036), (.009, .012, .008)), .012)
        return smax(smin(h, neck, .022), 1.45 - y, .004)
    return f
for s in 'MF': out(f'Head_{s}', head(s), (-.13, 1.44, -.14), (.13, 1.8, .135), .0028, 6800, smooth=1); out(f'Head_{s}_lo', head(s), (-.13, 1.44, -.14), (.13, 1.8, .135), .005, 1500, smooth=1)

# ---------- hands (origin = wrist, fingers down, thumb forward; the forearm stub disappears in the sleeve) ----------
def hand(sd, mitten):
    def f(P):
        P = P * np.float32([sd, 1, 1]); f = chain(P, [(0, .075, -.002, .025), (0, .01, 0, .0235)], .01); f = np.minimum(f, 9)
        palm = ell(P, (0, -.045, .001), (.0165, .046, .037)); f = smin(f, palm, .022)
        if mitten: f = smin(f, chain(P, [(0, -.05, 0, .025), (-.004, -.1, 0, .027), (-.01, -.13, 0, .02)], .02) , .03); f = smin(f, chain(P, [(-.006, -.03, .03, .014), (-.014, -.075, .05, .013)], .01), .014); return smin(f, ell(P, (0, .012, 0), (.031, .02, .034)), .01)
        for z, L, r in ((-.0275, .05, .0078), (-.0098, .064, .0088), (.0088, .068, .009), (.0268, .06, .0086)):
            f = smin(f, chain(P, [(0, -.07, z * .96, r * 1.08), (-.002, -.078 - L * .45, z * 1.04, r), (-.0085, -.078 - L * .78, z * 1.04, r * .94), (-.016, -.078 - L, z * 1.0, r * .82)], .004), .006)
        return smin(f, chain(P, [(-.004, -.018, .024, .0135), (-.011, -.048, .043, .0108), (-.017, -.076, .052, .009)], .006), .012)
    return f
for sd, n in ((1, 'L'), (-1, 'R')):
    out(f'Hand{n}', hand(sd, 0), (-.05, -.17, -.055), (.05, .085, .08), .0025, 1700, smooth=1); out(f'Hand{n}_lo', hand(sd, 0), (-.05, -.17, -.055), (.05, .085, .08), .0035, 380, smooth=0)
    out(f'Mitten{n}', hand(sd, 1), (-.05, -.17, -.055), (.05, .085, .08), .003, 1100, smooth=1); out(f'Mitten{n}_lo', hand(sd, 1), (-.05, -.17, -.055), (.05, .085, .08), .005, 260, smooth=0)


# ---------- worn around the neck ----------
def oval(P, ax, az, z0=-.012): q = np.sqrt((P[..., 0] / ax) ** 2 + ((P[..., 2] - z0) / az) ** 2); return (q - 1) * min(ax, az)
def stand(P):   # jacket collar: a tube that opens a little in front
    y = P[..., 1] - .12 * (P[..., 2] < 0) * -P[..., 2] * 1.5; r = .069 + (y - 1.46) * .16; f = np.abs((np.sqrt((P[..., 0]) ** 2 + ((P[..., 2] + .012) / .97) ** 2) - r)) - .0055
    f = smax(f, np.maximum(1.455 - y, y - 1.542), .006); return smax(f, .003 - np.abs(P[..., 0]) - ss(.04, .0, P[..., 2]) * .1, .004)
out('CollarStand', stand, (-.11, 1.44, -.12), (.11, 1.58, .1), .0032, 1500, smooth=1)
def ribc(P): y = P[..., 1] - 1.503 + .1 * P[..., 2]; return np.sqrt((np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .012) ** 2) - .0635) ** 2 + (y * .62) ** 2) - .009
out('CollarRib', ribc, (-.09, 1.45, -.1), (.09, 1.54, .08), .003, 1000, smooth=1)
def turtle(P):
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + ((P[..., 2] + .016 - (y - 1.5) * .1)) ** 2); f = np.abs(r - .0605) - .005; f = smax(f, np.maximum(1.47 - y, y - 1.552), .004)
    return smin(f, smax(np.abs(r - .0665 - (1.55 - y) * .06) - .0055, np.maximum(1.507 - y, y - 1.553), .005), .003)
out('CollarTurtle', turtle, (-.09, 1.46, -.11), (.09, 1.565, .075), .003, 1500, smooth=1)
def fold(P):   # shirt / jacket collar folded over, with two points in front
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .012) ** 2); a = np.abs(np.arctan2(P[..., 0], P[..., 2] + .012)); top = 1.528 - .018 * np.cos(a); drop = .038 + .03 * np.exp(-((a - .5) / .3) ** 2)
    leaf = smax(np.abs(r - (.064 + (top - y) * .62)) - .0045, np.maximum(top - drop - y, y - top), .005); inn = smax(np.abs(r - .062) - .004, np.maximum(1.47 - y, y - top), .004)
    f = smin(leaf, inn, .004); return smax(f, (.16 + (top - y) * 5.5 - a) * .06, .004)
out('CollarFold', fold, (-.125, 1.44, -.14), (.125, 1.56, .12), .0032, 1700, smooth=1)
for s in 'MF':
    def lapel(P, s=s):
        a, b, t = parts(P, s, 'long'); T = smin(a, b, .032); Q = mir(P); x, y = Q[..., 0], Q[..., 1]; u = y - 1.2
        inner = .004 + u * .2 - x; notch = np.where(y > 1.385, .035 + (y - 1.385) * .1, 0); outer = x - (.012 + np.minimum(u, .185) * .4 + ss(1.392, 1.386, y) * 0 - ss(1.388, 1.4, y) * .012 + ss(1.4, 1.44, y) * .02)
        f = np.maximum(np.abs(T - .0045) - .0045, np.maximum(np.maximum(inner, outer), 1.2 - y) * .8); f = np.maximum(f, y - 1.5); return np.maximum(f, .0 - P[..., 2])
    out(f'Lapel_{s}', lapel, (-.13, 1.18, 0), (.13, 1.5, .16), .0024, 1600, smooth=4)
def hood(P):
    Q = mir(P); f = chain(Q, [(.024, 1.446, .068, .011), (.05, 1.458, .054, .013), (.076, 1.478, .012, .017), (.09, 1.482, -.045, .023), (.066, 1.465, -.105, .032), (0, 1.452, -.125, .036)], .02)
    f = smin(f, ell(P, (0, 1.4, -.128), (.088, .085, .042)), .035); f = smax(f, -ell(P, (0, 1.53, -.055), (.07, .06, .07)), .015); return f - .0025 * noise(P, 55, 12)
out('Hood', hood, (-.15, 1.28, -.2), (.15, 1.56, .1), .004, 2400)
def hoodfur(P): Q = mir(P); return chain(Q, [(.04, 1.452, .072, .012), (.08, 1.5, .022, .018), (.1, 1.512, -.045, .02), (.072, 1.5, -.115, .021), (0, 1.492, -.14, .021)], .015) - .005 * noise(P, 170, 13) - .003 * noise(P, 320, 14)
out('HoodFur', hoodfur, (-.15, 1.42, -.19), (.15, 1.56, .11), .0035, 2600, smooth=1)
def scarf(P):
    Q = P; th = np.arctan2(P[..., 0], P[..., 2] + .012); r = np.sqrt(P[..., 0] ** 2 + ((P[..., 2] + .012) / .96) ** 2)
    def wrap(R, y0, tilt, h, w, sd): yy = P[..., 1] - y0 - tilt * np.cos(th - sd); q = np.sqrt(((r - R) / w) ** 2 + (yy / h) ** 2); return (q - 1) * w - .0022 * np.sin(yy * 330 + 2 * np.sin(th * 2 + sd))
    f = smin(wrap(.085, 1.5, -.012, .031, .021, .3), wrap(.079, 1.528, -.01, .026, .02, -.6), .006); return smin(f, ell(P, (.04, 1.478, .083), (.03, .026, .02)), .012) - .0015 * noise(P, 70, 15)
out('Scarf', scarf, (-.13, 1.43, -.14), (.13, 1.58, .13), .0035, 3400, smooth=1)

# ---------- bags ----------
def rbox(P, c, b, r): q = np.abs(P - np.float32(c)) - np.float32(b) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def pack(P):   # origin: middle of the back panel, bag towards -z
    f = rbox(P, (0, 0, -.065), (.135, .2, .062), .05); f = smin(f, rbox(P, (0, -.075, -.125), (.105, .095, .03), .026), .012); f = smin(f, chain(P, [(-.03, .19, -.03, .006), (-.02, .225, -.03, .006), (.02, .225, -.03, .006), (.03, .19, -.03, .006)], .004), .004)
    return smax(f, -(np.abs(f + .001) + 9 * np.abs(P[..., 1] - .1 + .4 * (np.abs(P[..., 0]) > .12)) - .004), .003) - .0012 * noise(P, 45, 51)
out('Backpack', pack, (-.16, -.23, -.18), (.16, .25, .02), .0045, 2200)
def pouch(P): f = rbox(P, (0, 0, .025), (.075, .052, .026), .016); return smin(f, smax(rbox(P, (0, .014, .03), (.077, .04, .0285), .016), .004 - P[..., 2], .003), .002)
out('Pouch', pouch, (-.09, -.07, -.02), (.09, .07, .08), .003, 900, smooth=1)
dst = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/people.glb')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_attributes=True, export_yup=True, export_materials='NONE', export_normals=False); print(os.path.getsize(dst))
