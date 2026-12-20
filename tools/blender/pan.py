import sys; sys.path.insert(0, __import__('os').path.dirname(__file__)); from lib import *
reset()
steel = mat('steel', '#d4d8de', .85, .3); steelDark = mat('steelDark', '#8d939b', .85, .35)
iron = mat('castIron', '#1f1f22', .55, .55); plastic = mat('blackPlastic', '#141416', 0, .38)
chromeM = mat('chrome', '#eef1f4', 1, .18); orange = mat('orange', '#f2a03a', 0, .4)
glass = mat('jugGlass', '#dfe9ee', 0, .1, .62); batter = mat('batter', '#f2d690', 0, .55)
paper = mat('paper', '#f7f3ea', 0, .85); redM = mat('stripe', '#c8202f', 0, .6); wood = mat('wood', '#5a3420', 0, .6)
root = empty('PanStation', 0, 0, 0)
# cabinet
box('Cabinet', .6, .13, .46, 0, .065, 0, steel, bevel=.012, seg=3, parent=root)
box('Kick', .58, .012, .44, 0, .006, 0, plastic, parent=root)
for i in range(9): box(f'Vent{i}', .02, .022, .004, -.2 + i * .05, .035, .231, plastic, bevel=.002, parent=root)
box('Panel', .54, .05, .01, 0, .1, .229, plastic, bevel=.004, parent=root)
box('PanelLine', .54, .003, .012, 0, .074, .23, orange, parent=root)
for i, x in enumerate([-.165, 0, .165]):
    k = empty(f'Knob{i}', x, .1, .238, parent=root)
    cyl(f'KnobBase{i}', .024, .024, .008, x, .1, .236, chromeM, axis='z', parent=k, bevel=.002)
    cyl(f'KnobCap{i}', .019, .017, .022, x, .1, .247, plastic, axis='z', parent=k, bevel=.003)
    box(f'KnobMark{i}', .005, .022, .004, x, .106, .259, orange, parent=k)
# cast iron plate with 36 real dimples
plate = box('IronPlate', .54, .034, .4, 0, .147, 0, iron, bevel=.006, seg=2, parent=None)
holes = []
for s in range(3):
    for r in range(4):
        for c in range(3):
            holes.append(sphere('h', .0195, (s - 1) * .165 + (c - 1) * .041, .167, -.105 + r * .07, None, seg=14))
cut = join(holes, 'cut'); boolean(plate, cut)
parent_to(plate, root)
for z in (-.2, .2): box(f'RimZ{z}', .55, .014, .014, 0, .17, z, iron, bevel=.004, parent=root)
for x in (-.27, .27): box(f'RimX{x}', .014, .014, .4, x, .17, 0, iron, bevel=.004, parent=root)
for x in (-.0825, .0825): box(f'Ridge{x}', .008, .009, .37, x, .168, 0, iron, bevel=.003, parent=root)
for sx in (-1, 1):
    box(f'Lug{sx}', .035, .014, .06, sx * .29, .156, 0, iron, bevel=.004, parent=root)
    cyl(f'Grip{sx}', .012, .012, .1, sx * .35, .158, 0, plastic, axis='x', parent=root, bevel=.003)
# batter jug (pivot at its base)
jug = empty('Jug', .36, 0, .12, parent=root)
lathe('JugBody', [(0, 0), (.044, 0), (.05, .02), (.05, .13), (.043, .165), (.046, .17)], .36, 0, .12, glass, parent=jug)
lathe('Batter', [(0, .003), (.046, .003), (.047, .1), (0, .1)], .36, 0, .12, batter, parent=jug)
cyl('Spout', .009, .016, .06, .31, .155, .12, glass, axis='x', parent=jug)
torus('JugHandle', .034, .006, .41, .09, .12, plastic, parent=jug, rot=(math.pi / 2, 0, 0))
for i in range(4): box(f'Mark{i}', .014, .002, .002, .36, .04 + i * .025, .12 + .051, orange, parent=jug)
# flipping fork (pivot at its middle, lies along x)
fork = empty('Fork', .05, .006, .3, parent=root)
cyl('ForkHandle', .007, .0085, .11, .12, .006, .3, wood, axis='x', parent=fork, bevel=.002)
cyl('ForkFerrule', .0075, .0075, .012, .059, .006, .3, chromeM, axis='x', parent=fork)
cyl('ForkShaft', .003, .003, .06, .025, .006, .3, chromeM, axis='x', parent=fork)
for zz in (-.006, .006): cyl(f'Tine{zz}', .0018, .0011, .036, -.023, .006, .3 + zz, chromeM, axis='x', parent=fork)
# heated holding tray with three paper boats
box('HoldTray', .13, .03, .4, -.43, .015, 0, steel, bevel=.006, parent=root)
box('HoldGrid', .112, .004, .38, -.43, .032, 0, steelDark, parent=root)
for i, z in enumerate((-.12, 0, .12)):
    tray(f'Boat{i}', .08, .046, .024, .008, -.43, .034, z, paper, thick=-.002, parent=root)
    box(f'BoatStripe{i}', .098, .004, .0025, -.43, .052, z + .032, redM, parent=root)
export(__import__('os').path.join(__import__('os').path.dirname(__file__), '../../assets/models/pan.glb'))
if '--preview' in sys.argv: preview('/tmp/blend/pan.png', eye=(.25, .75, .85), at=(-.05, .12, 0))
