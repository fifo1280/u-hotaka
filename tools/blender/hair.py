# hair styles and hats sculpted on the head from forms.py – every style is one closed surface with combed strands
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
B0, B1 = (-.16, 1.37, -.215), (.16, 1.885, .135)
for n, fn, tr in (('short', short, 4600), ('buzz', buzz, 2200), ('fade', fade, 4200), ('quiff', quiff, 4600), ('sidepart', sidepart, 4800), ('curtains', curtains, 5200), ('curly', curly, 7500), ('messy', messy, 6500), ('curlymullet', curlymullet, 8000), ('mullet', mullet, 5200), ('afro', afro, 9000), ('long', longh, 7000), ('wavy', wavy, 7500), ('bob', bob, 6200), ('ponytail', ponytail, 6200), ('bun', bun, 5800), ('braids', braids, 8500), ('bald', bald, 1800)):
    f = lambda P, fn=fn: fn(P); out('Hair_' + n, f, B0, B1, .0026, tr, smooth=1)

# ---------- hats ----------
def tilt(P, k=.13): return P[..., 1] - 1.724 - k * P[..., 2]   # height above the brim line
def beanie(P): h = tilt(P); f = smin(skull(P) - .013, ell(P, (0, 1.775, -.03), (.074, .068, .083)), .03); return smax(f - .0014 * np.sin(crownang(P, 0, -.02) * 44), .004 - h, .006)
def brim(P): h = tilt(P); r = skull(P) - .019 - .0012 * np.sin(crownang(P, 0, -.02) * 44); return smax(smax(r, np.abs(h - .012) - .023, .012), -(skull(P) - .006), .004)
def pom(P): c = P - np.float32([0, 1.865, -.045]); return np.linalg.norm(c, axis=-1) - .031 - .006 * noise(P, 210, 41) - .003 * noise(P, 400, 42)
def capd(P): h = tilt(P, .02); return smax(smin(skull(P) - .009, ell(P, (0, 1.748, .01), (.083, .062, .093)), .03), -h - .002, .003)
def visor(P): x, z = P[..., 0], P[..., 2]; y = P[..., 1] - 1.727 + 6.0 * x * x + .3 * (z - .09); r = np.sqrt((x / .076) ** 2 + ((z - .07) / .092) ** 2); return smax(smax(np.abs(y) - .0028, (r - 1) * .076, .003), .07 - z, .003)
def bucket(P): h = tilt(P, .05); r = np.sqrt((P[..., 0] / .92) ** 2 + (P[..., 2] + .012) ** 2); crown = smax(smax(r - .108 + h * .16, h - .074, .02), -h, .004); br = smax(np.abs(h - .003 + (r - .105) * .55) - .003, np.maximum(r - .152, .1 - r), .003); return smin(crown, br, .008)
def flatcap(P): f = ell(P, (0, 1.757, .008), (.1, .042, .125)); f = smin(f, skull(P) - .01, .02); f = smax(f, -(P[..., 1] - 1.722 - .12 * P[..., 2]), .008); pk = smax(np.abs(P[..., 1] - 1.735 + 5 * P[..., 0] ** 2 + .35 * (P[..., 2] - .1)) - .003, (np.sqrt((P[..., 0] / .074) ** 2 + ((P[..., 2] - .07) / .076) ** 2) - 1) * .07, .003); return smin(f, smax(pk, .06 - P[..., 2], .003), .008)
def ush(P): h = tilt(P, .02); return smax(ell(P, (0, 1.745, -.012), (.104, .085, .118)), .0 - h, .006)
def ushfur(P):
    Q = mir(P); h = tilt(P, .02); f = smax(np.abs(skull(P) - .02) - .013, np.abs(h - .02) - .026, .012); f = smin(f, chain(Q, [(.097, 1.72, -.005, .017), (.1, 1.66, -.004, .021), (.092, 1.605, .004, .015)], .015), .02); return f - .0045 * noise(P, 190, 43) - .0025 * noise(P, 380, 44)
def santa(P): return smax(smin(skull(P) - .012, chain(P, [(0, 1.765, -.015, .072), (.02, 1.815, -.035, .046), (.07, 1.832, -.05, .029), (.118, 1.79, -.05, .019), (.133, 1.735, -.045, .012)], .03), .03) - .002 * noise(P, 60, 45), .004 - tilt(P), .006)
def santafur(P): h = tilt(P); f = smax(np.abs(skull(P) - .018) - .012, np.abs(h - .012) - .02, .014); f = np.minimum(f, np.linalg.norm(P - np.float32([.137, 1.715, -.042]), axis=-1) - .022); return f - .004 * noise(P, 190, 46) - .002 * noise(P, 380, 47)
def hband(P): h = tilt(P, .2) + .004; return smax(smax(skull(P) - .011, np.abs(h - .012) - .026, .008), -(skull(P) - .002), .003)
def muffb(P): return smax(np.abs(np.sqrt((P[..., 0] / 1.02) ** 2 + (P[..., 1] - 1.688) ** 2) - .111) - .0035, np.maximum(np.abs(P[..., 2] + .012) - .009, 1.67 - P[..., 1]), .003)
def muffc(P): return ell(mir(P), (.099, 1.655, -.008), (.02, .036, .035)) - .005 * noise(P, 180, 48) - .003 * noise(P, 360, 49)
C0, C1 = (-.18, 1.56, -.19), (.18, 1.92, .2)
for n, fn, tr in (('Beanie', beanie, 2600), ('Brim', brim, 3000), ('Pom', pom, 1600), ('Cap', capd, 2000), ('Visor', visor, 900), ('Bucket', bucket, 2600), ('Flatcap', flatcap, 2600), ('Ushanka', ush, 1200), ('UshankaFur', ushfur, 4200), ('Santa', santa, 2400), ('SantaFur', santafur, 3600), ('Headband', hband, 1800), ('MuffBand', muffb, 900), ('MuffCups', muffc, 2200)):
    f = lambda P, fn=fn: fn(P); out('Hat_' + n, f, C0, C1, .0028, tr, smooth=1)

# ---------- cat-ear headband ----------
def catears(P): Q = mir(P); f = seg(Q, (.052, 1.79, -.012), (.08, 1.862, -.016), .036, .006); f = smax(f, np.abs(P[..., 2] + .012) - .014, .012); return smax(f, -ell(Q, (.064, 1.81, .012), (.02, .034, .014)), .006)
def catin(P): Q = mir(P); return smax(ell(Q, (.064, 1.812, -.004), (.019, .034, .01)), 0 * P[..., 0] - .2, .001) - .001 * noise(P, 300, 60)
for n, fn, tr in (('CatEars', catears, 900), ('CatEarsIn', catin, 400)): out('Hat_' + n, fn, (-.14, 1.74, -.06), (.14, 1.89, .04), .0028, tr, smooth=1)

# ---------- fursuits (big plush heads; colours are set in the game) ----------
def fl(P, a=.004): return a * noise(P, 150, 61) + a * .6 * noise(P, 300, 62)
def fhead(P):
    Q = mir(P); f = smin(ell(P, (0, 1.685, -.008), (.132, .13, .128)), ell(Q, (.088, 1.617, .03), (.058, .046, .06)), .03); f = smin(f, chain(P, [(0, 1.6, -.02, .08), (0, 1.505, -.012, .085)], .03), .04)
    for i in range(3): f = smin(f, seg(Q, (.115, 1.632 - i * .024, .022), (.168 - i * .008, 1.602 - i * .03, .008), .016, .003), .014)   # cheek tufts
    f = smin(f, chain(P, [(0, 1.8, .03, .02), (.012, 1.835, .035, .012), (.02, 1.852, .055, .004)], .01), .02)                      # tuft on the forehead
    f = smax(f, -ell(Q, (.05, 1.688, .128), (.035, .037, .018)), .012); return f - fl(P)
def fmask(P): z = P[..., 2]; w = 1.632 + .012 * np.sin(np.abs(P[..., 0]) * 190) + .055 * ss(.03, .0, np.abs(P[..., 0])) * ss(.06, .1, z); return smax(smax(fhead(P) - .0035, P[..., 1] - w, .006), .012 - z + .3 * np.abs(P[..., 0]) - .02, .006)
def muzzle(L):
    def f(P):
        Q = mir(P); g = smin(chain(P, [(0, 1.642, .1, .05), (0, 1.632, .125 + L * .5, .04), (0, 1.63, .13 + L, .029)], .02), ell(Q, (.02, 1.622, .125 + L * .8), (.026, .022, .032)), .012); g = smin(g, chain(P, [(0, 1.598, .1, .035), (0, 1.602, .12 + L * .75, .022)], .01), .006)
        g = smax(g, -seg(P, (0, 1.6, .16 + L), (0, 1.622, .165 + L), .003), .004); return g - fl(P, .0016)
    return f
def fnose(L): return lambda P: smin(ell(P, (0, 1.65, .155 + L), (.02, .0125, .013)), ell(P, (0, 1.64, .156 + L), (.009, .01, .01)), .008)
def ears(k, rnd=0):
    def f(P):
        Q = mir(P); g = seg(Q, (.075, 1.785, -.02), (.108 * (1 if k > 1 else .98), 1.785 + .115 * k, -.026), .05, .006 + rnd); g = smax(g, np.abs(P[..., 2] + .024) - .021, .02); return smax(g, -ell(Q, (.09, 1.82 + .01 * k, .01), (.028, .05 * k, .026)), .01) - fl(P, .002)
    return f
def earsin(k): return lambda P: smax(ell(mir(P), (.09, 1.82 + .01 * k, -.012), (.027, .047 * k, .014)), P[..., 2] + .004, .004) - fl(P, .002)
def horns(P): return chain(mir(P), [(.055, 1.78, -.02, .024), (.075, 1.86, -.045, .019), (.082, 1.915, -.095, .012), (.078, 1.94, -.14, .003)], .01) - .0016 * np.sin(P[..., 1] * 330 + P[..., 2] * -120)
FA, FB = (-.2, 1.38, -.19), (.2, 1.99, .27)
for n, fn, tr in (('Head', fhead, 6500), ('Mask', fmask, 2600), ('MuzzleL', muzzle(.06), 2200), ('MuzzleS', muzzle(.015), 2000), ('NoseL', fnose(.06), 400), ('NoseS', fnose(.015), 400), ('EarsL', ears(1.25), 1800), ('EarsM', ears(.95), 1600), ('EarsInL', earsin(1.25), 500), ('EarsInM', earsin(.95), 500), ('Horns', horns, 1100)): out('Fur_' + n, fn, FA, FB, .0036, tr, smooth=1)
def tail(bush):
    def f(P):
        pts = [(0, .93, -.1, .035), (.01, .88, -.2, .055), (.03, .8, -.3, .075), (.055, .74, -.38, .07), (.07, .72, -.46, .045), (.08, .73, -.53, .008)] if bush else [(0, .95, -.1, .028), (.01, .9, -.2, .026), (.03, .88, -.29, .025), (.05, .93, -.36, .024), (.06, 1.02, -.39, .023), (.05, 1.1, -.37, .018)]
        return chain(P, pts, .03) - (.006 if bush else .003) * noise(P, 110, 66) - (.003 if bush else .001) * noise(P, 220, 67)
    return f
def dtail(P): return chain(P, [(0, .95, -.08, .07), (.01, .8, -.2, .055), (.03, .62, -.32, .04), (.06, .5, -.45, .024), (.09, .48, -.56, .005)], .03) - .001 * noise(P, 160, 68)
for n, fn, tr in (('Tail', tail(1), 2600), ('TailCat', tail(0), 1500), ('TailDragon', dtail, 1300)): out('Fur_' + n, fn, (-.15, .4, -.6), (.2, 1.2, .02), .006, tr, smooth=1)
def spikes(P):
    f = None
    for i in range(5): y = 1.44 - i * .095; g = seg(P, (0, y, -.115 - .02 * (i < 3)), (0, y + .025, -.205), .022, .002); f = g if f is None else np.minimum(f, g)
    return smax(f, np.abs(P[..., 0]) - .012, .008)
out('Fur_Spikes', spikes, (-.03, 1.0, -.23), (.03, 1.52, -.08), .003, 700, smooth=1)

dst = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/hair.glb')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_attributes=True, export_yup=True, export_materials='NONE', export_normals=False); print(os.path.getsize(dst))
