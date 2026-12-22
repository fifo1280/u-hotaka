# the hair functions (used by hair.py and hair2.py): styles sculpted on the head from forms.py – every style is one closed surface with combed strands
from forms import *
D = np.float32([.0835, .087, .1])
def skull(P): return smin(ell(P, (0, 1.7, -.014), D), ell(P, (0, 1.638, .012), (.074, .095, .08)), .03)
def line(P, hi=0):   # height of the hairline around the head: forehead → temple → over the ear → nape
    z = P[..., 2]; x = np.abs(P[..., 0]); xs = np.float32([-.12, -.07, -.045, -.03, -.012, .008, .022, .04, .062, .085, .11]); ys = np.float32([1.585, 1.585, 1.62, 1.668, 1.692, 1.678, 1.672, 1.708, 1.722, 1.728, 1.728])
    return smooth_interp(z, xs, ys) - .006 * np.cos(x * 60) * (z > .05) + hi
def crownang(P, x0=0, z0=-.03): return np.arctan2(P[..., 0] - x0, P[..., 2] - z0)
def strands(P, a, n=30, amp=.0022, seed=1, tw=0): w = noise(P, 34, seed) * 1.4; return amp * (np.sin(a * n + w + tw) + .6 * np.sin(a * n * 2.3 + w * 1.7 + 1) + .35 * np.sin(a * n * 4.1 + 2 * w))
def capf(P, T, hi=0, edge=.03, lo=.002):
    y = P[..., 1]; d = y - line(P, hi); t = lo + T * ss(-.002, edge, d); return smax(skull(P) - t, -d, .005)
top = lambda P: ss(1.70, 1.77, P[..., 1])
def curls(P, f, amp, seed): return amp * (np.abs(noise(P, f, seed)) * 1.6 - .5 + .5 * noise(P, f * 1.7, seed + 3))
def short(P): a = crownang(P); return smin(capf(P, .007 + .013 * top(P)), ell(P, (.012, 1.768, .05), (.055, .022, .038)), .02) - strands(P, a + P[..., 1] * 4, 26, .002)
def buzz(P): return capf(P, .003, edge=.02, lo=.001)
def fade(P): y = P[..., 1]; m = ss(1.712, 1.768, y - .25 * (P[..., 2] - .03)); return smax(skull(P) - .0025 - m * (.019 + curls(P, 130, .0035, 5)), line(P) - y, .005)
def quiff(P): return smin(capf(P, .006 + .01 * top(P)), chain(P, [(.035, 1.765, .03, .024), (.0, 1.79, .058, .027), (-.035, 1.775, .05, .024)], .02), .025) - strands(P, P[..., 0] * 24 + P[..., 1] * 6, 2.2, .0028)
def sidepart(P):
    f = smin(capf(P, .008 + .013 * top(P)), chain(P, [(.03, 1.782, .035, .015), (-.02, 1.779, .062, .021), (-.066, 1.742, .05, .016)], .02), .022); f = f - strands(P, P[..., 2] * 22 - P[..., 1] * 5, 2.2, .0026)
    return smax(f, -seg(P, (.042, 1.79, .09), (.046, 1.792, -.02), .0045), .006)
def curtains(P):
    Q = mir(P); f = smin(capf(P, .009 + .01 * top(P)), chain(Q, [(.008, 1.785, .05, .016), (.036, 1.765, .078, .0165), (.066, 1.728, .066, .0145), (.079, 1.693, .042, .01)], .015), .018)
    return smax(f - strands(P, Q[..., 0] * 20 - P[..., 1] * 14, 2.4, .0026), -seg(P, (0, 1.8, .1), (0, 1.806, -.01), .005), .006)
def curly(P): f = smin(capf(P, .012 + .02 * top(P), edge=.05), chain(P, [(-.06, 1.746, .06, .017), (0, 1.757, .086, .017), (.06, 1.746, .06, .017)], .02), .02); return f - curls(P, 150, .0085, 21)
def messy(P): f = smin(capf(P, .01 + .017 * top(P), lo=.005), chain(P, [(-.055, 1.742, .066, .013), (0, 1.748, .09, .014), (.055, 1.742, .066, .013)], .02), .02); return f - strands(P, crownang(P), 15, .0055, 23, P[..., 1] * 60)
def curlymullet(P): f = smin(smin(capf(P, .004 + .026 * top(P), edge=.05), chain(P, [(-.055, 1.746, .062, .016), (0, 1.755, .088, .016), (.055, 1.746, .062, .016)], .02), .02), smin(chain(P, [(-.042, 1.57, -.074, .022), (0, 1.545, -.084, .027), (.042, 1.57, -.074, .022)], .02), chain(P, [(-.03, 1.62, -.09, .02), (.03, 1.62, -.09, .02)], .02), .03), .04); f = smin(f, ell(P, (0, 1.61, -.088), (.056, .06, .024)), .03); return f - curls(P, 150, .008, 25)
def mullet(P): f = smin(capf(P, .007 + .012 * top(P)), smax(loft(P, [(1.47, .04, .012, -.082), (1.53, .058, .018, -.08), (1.6, .07, .028, -.07), (1.7, .07, .04, -.05)], 2.2), np.maximum(1.485 - P[..., 1], P[..., 1] - 1.7), .01), .03); return f - strands(P, crownang(P), 24, .0024)
def afro(P): f = ell(P, (0, 1.735, -.028), (.142, .128, .132)); m = line(P) - .016 - P[..., 1]; f = smax(f, m * ss(-.05, .02, P[..., 2]) - .05 * ss(.0, -.05, P[..., 2]), .02); f = smin(f, capf(P, .01), .01); return f - curls(P, 120, .0075, 27)
def curtain(P, y1, wid, back, wave=0):   # hair falling behind the shoulders, open at the face
    y = P[..., 1]; X = P * 1; X[..., 0] = P[..., 0] + wave * .006 * np.sin(y * 75 + P[..., 2] * 20); X[..., 2] = P[..., 2] + wave * .005 * np.sin(y * 75 + 1.5)
    f = loft(X, [(1.38, wid * .8, .02, back - .02), (1.45, wid * .92, .025, back - .012), (1.53, wid, .034, back + .004), (1.62, wid * 1.02, .062, back + .034), (1.7, .098, .1, -.014), (1.78, .075, .09, -.014)], 2.4)
    f = smax(smax(f, y - 1.765, .02), y1 + .008 * np.sin(P[..., 0] * 90) - y, .012); hole = np.maximum(np.abs(P[..., 0]) - .074, .0 - P[..., 2] - .018); return smax(f, -smax(-(-ell(P, (0, 1.62, .06), (.079, .125, .078))), 0 * y - 9, .01), .01)
def longh(P, wave=0): Q = mir(P); f = smin(capf(P, .013), curtain(P, 1.4, .1, -.066, wave), .02); f = smin(f, chain(Q, [(.02, 1.776, .052, .012), (.062, 1.745, .056, .0125), (.083, 1.69, .034, .012), (.088, 1.62, .016, .0125), (.086, 1.55, .008, .012), (.08, 1.49, .012, .008)], .015), .015); return smax(f - strands(P, crownang(P) + (0 if not wave else .1 * np.sin(P[..., 1] * 70)), 34, .0024), -seg(P, (0, 1.8, .1), (0, 1.803, -.02), .004), .006)
def wavy(P): return longh(P, 1) - .003 * noise(P, 60, 31)
def bob(P): Q = mir(P); f = smin(capf(P, .014), curtain(P, 1.553, .099, -.045), .02); f = smin(f, chain(Q, [(.0, 1.772, .066, .013), (.05, 1.752, .066, .013), (.08, 1.7, .038, .0135), (.088, 1.63, .026, .015), (.082, 1.572, .026, .013)], .015), .015); return f - strands(P, crownang(P), 36, .002)
def tied(P, a=None): return capf(P, .0075, edge=.02) - strands(P, crownang(P, 0, .11) if a is None else a, 40, .0017)
def ponytail(P): f = smin(tied(P), ell(P, (0, 1.735, -.122), (.016, .016, .018)), .012); t = chain(P, [(0, 1.735, -.13, .015), (0, 1.715, -.165, .024), (0, 1.64, -.176, .027), (0, 1.55, -.162, .021), (0, 1.47, -.15, .006)], .015) - strands(P, np.arctan2(P[..., 0], P[..., 2] + .165), 9, .0026); return smin(f, t, .004)
def bun(P): q = P - np.float32([0, 1.79, -.075]); r = np.linalg.norm(q, axis=-1); f = (r - .038) - .0032 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 3 + r * 30 + q[..., 2] * 170); return smin(tied(P, crownang(P, 0, .11)), f, .006)
def braids(P):
    f = smax(tied(P, P[..., 0] * 9), -seg(P, (0, 1.79, .1), (0, 1.8, -.03), .0035), .006); Q = mir(P); f = smin(f, chain(Q, [(.082, 1.68, -.018, .012), (.092, 1.63, -.006, .013)], .01), .012)
    y = Q[..., 1]; t = 1.635 - y; w = t * 92; cx, cz = .093 + t * .08, -.002 + t * .22 - t * t * .1; rr = .0095 * ss(.235, .14, t) + .003
    for k in range(3): p = w + k * 2.0944; g = np.sqrt((Q[..., 0] - cx - .0105 * np.sin(p) * ss(.23, .19, t)) ** 2 + (Q[..., 2] - cz - .006 * np.sin(2 * p)) ** 2) - rr; f = smin(f, smax(g * .75, np.maximum(-t, t - .225), .006), .002)
    return f
def bald(P): y = P[..., 1]; f = skull(P) - .001 - .0045 * ss(1.71, 1.67, y); f = smax(f, line(P) - y, .004); return smax(f, y - 1.695 + 1.5 * np.maximum(0, P[..., 2] + .03), .008) - .0008 * noise(P, 200, 33)
