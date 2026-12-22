# hair styles, hats and plush heads → assets/models/hair.glb
from hairlib import *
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
