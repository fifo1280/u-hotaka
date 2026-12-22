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
HAS_LO = {f'{a}_{s}' for a in ('Top_fit', 'Top_puff', 'Top_long', 'Pants', 'Head') for s in 'MF'} | {'Skirt', 'HandL', 'HandR', 'MittenL', 'MittenR'}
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
