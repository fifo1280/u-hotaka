// Stall equipment – detailed models (v4). Each returns a Group; animated parts are exposed in userData.anim
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, mergeLocal } from './world.js';
export { mergeLocal };

let _stm = null; const steelMap = () => (_stm ??= T.steelPhoto([2, 2]));
const steel = () => { const m = mat('#e6eaee', { metalness: .55, roughness: .38 }); if (steelMap()) m.map = steelMap(); return m; };
const brushed = () => { const m = mat('#d8dce2', { metalness: .5, roughness: .45 }); if (steelMap()) m.map = steelMap(); return m; };
const chrome = () => mat('#eef1f4', { metalness: .6, roughness: .28 });
const black = () => mat('#141416', { roughness: .45 });
const rubber = () => mat('#0c0c0d', { roughness: .9 });
const red = () => mat('#c8202f', { roughness: .5 });
const lathe = (pts, mt, seg = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mt);
const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const disc = (r, mt, x, y, z, g) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mt); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const plate = (g, text, w, h, x, y, z, ry = 0, bg = '#1a1a1a', fg = '#eee') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.labelTexture(text, bg, fg, 256, Math.round(256 * h / w), '700 30px Arial') })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

// ---------- churros press (ggmgastro style) ----------
export function churrosPress(){
  const g = new THREE.Group(), S = steel(), C = chrome(), K = black();
  // drip tray base + rubber feet
  rbox(.34, .03, .3, .012, brushed(), 0, .015, .02, g);
  for (const x of [-.14, .14]) for (const z of [-.1, .14]) cyl(.018, .02, .014, rubber(), 8, x, .005, z, g);
  const base = new THREE.Mesh(new THREE.TorusGeometry(.11, .028, 12, 28, Math.PI), C); base.rotation.x = -Math.PI / 2; base.rotation.z = Math.PI; base.position.set(0, .05, .02); g.add(base);
  for (const x of [-.11, .11]){ const leg = cyl(.028, .028, .14, C, 12, x, .05, .09, g); leg.rotation.x = Math.PI / 2; }
  cyl(.013, .013, .62, C, 10, -.075, .36, -.04, g); cyl(.013, .013, .62, C, 10, .075, .36, -.04, g);
  // tank – polished with beaded rims and two clamps
  const tank = lathe([[.07, 0], [.075, .008], [.072, .02], [.072, .25], [.075, .262], [.078, .27]], S, 32); tank.position.set(0, .22, .02); tank.castShadow = true; g.add(tank);
  for (const y of [.235, .475]) cyl(.078, .078, .012, C, 28, 0, y, .02, g);
  for (const y of [.3, .42]) cyl(.0745, .0745, .006, brushed(), 28, 0, y, .02, g);
  const badge = plate(g, 'ggmgastro', .07, .02, 0, .36, .097, 0, '#101010', '#f0f0f0'); badge.renderOrder = 1;
  box(.22, .026, .05, S, 0, .22, .02, g);
  for (const x of [-.1, .1]) cyl(.007, .007, .03, C, 8, x, .22, .06, g).rotation.x = Math.PI / 2;     // clamp bolts
  const hh = new THREE.Mesh(new THREE.TorusGeometry(.04, .006, 8, 14, Math.PI), C); hh.position.set(.1, .38, .02); hh.rotation.z = -Math.PI / 2; g.add(hh);
  const elbow = new THREE.Mesh(new THREE.TorusGeometry(.04, .025, 10, 16, Math.PI / 2), C); elbow.position.set(0, .19, .06); elbow.rotation.y = Math.PI / 2; g.add(elbow);
  const nozzle = cyl(.034, .03, .04, C, 16, 0, .15, .105, g); nozzle.rotation.x = Math.PI / 2;
  const star = new THREE.Mesh(new THREE.CircleGeometry(.025, 10), K); star.position.set(0, .15, .126); g.add(star);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.026, .034, 10), C); ring.position.set(0, .15, .1265); g.add(ring);
  cyl(.07, .07, .02, mat('#f4efe6', { roughness: .6 }), 28, 0, .52, .02, g);
  rbox(.14, .09, .09, .012, S, 0, .66, -.02, g);
  for (const x of [-.052, .052]) cyl(.006, .006, .01, K, 6, x, .66, .03, g).rotation.x = Math.PI / 2;   // screws
  const rack = new THREE.Group(); rack.position.set(0, .66, -.02); g.add(rack);
  box(.026, .55, .026, C, 0, .22, 0, rack);
  for (let i = 0; i < 20; i++) box(.03, .008, .02, S, 0, -.03 + i * .026, .012, rack);
  const lever = new THREE.Group(); lever.position.set(.07, .66, -.02); g.add(lever);
  const arm = cyl(.009, .009, .32, C, 8, .14, .07, 0, lever); arm.rotation.z = -1.15;
  cyl(.016, .016, .07, K, 10, .29, .135, 0, lever).rotation.z = -1.15;
  cyl(.009, .009, .16, C, 8, -.13, .66, -.02, g).rotation.z = Math.PI / 2;
  cyl(.016, .016, .07, K, 10, -.23, .66, -.02, g).rotation.z = Math.PI / 2;
  cyl(.012, .012, .05, K, 8, -.02, .73, -.08, g).rotation.x = -.6;
  const crank = new THREE.Group(); crank.position.set(-.1, .66, -.02); g.add(crank);
  const dsk = cyl(.085, .085, .018, C, 28, 0, 0, 0, crank); dsk.rotation.z = Math.PI / 2;
  for (let i = 0; i < 3; i++){ const sp = box(.012, .16, .012, S, -.01, 0, 0, crank); sp.rotation.x = i * Math.PI / 3; }
  const hub = cyl(.02, .02, .03, K, 10, -.015, 0, 0, crank); hub.rotation.z = Math.PI / 2;
  box(.02, .02, .17, C, -.03, 0, 0, crank);
  cyl(.018, .018, .09, K, 12, -.075, .085, 0, crank).rotation.z = Math.PI / 2;
  cyl(.01, .01, .1, C, 8, -.04, .085, 0, crank).rotation.z = Math.PI / 2;
  g.userData.anim = { rack, lever, crank };
  return g;
}

// ---------- deep fryer ----------
export function fryer(){
  const g = new THREE.Group(), S = steel();
  rbox(.64, .25, .52, .025, brushed(), 0, .125, 0, g);
  for (const [w, d, x, z] of [[.66, .05, 0, -.245], [.66, .05, 0, .245], [.05, .54, -.305, 0], [.05, .54, .305, 0]]) rbox(w, .03, d, .01, S, x, .265, z, g);   // rim frame – the oil vat stays open
  for (const x of [-.27, .27]) for (const z of [-.2, .2]) cyl(.02, .025, .03, rubber(), 8, x, .01, z, g);
  const oilMap = T.oilPhoto([1, 1]);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(.58, .46), new THREE.MeshStandardMaterial({ map: oilMap, color: oilMap ? '#ffffff' : '#c88a1a', roughness: .08, metalness: .2, emissive: '#5a3a08', emissiveMap: oilMap, emissiveIntensity: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = .252; g.add(oil);
  box(.66, .12, .06, S, 0, .33, -.25, g);                           // splash guard
  // control panel with digital thermostat
  const scr = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#100'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff4a2a'; c.font = 'bold 40px monospace'; c.textAlign = 'center'; c.fillText('180°', w / 2, 46); });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), new THREE.MeshBasicMaterial({ map: scr })); sm.position.set(0, .2, .263); g.add(sm);
  for (const x of [-.2, .2]){ const k = cyl(.026, .026, .025, black(), 16, x, .2, .26, g); k.rotation.x = Math.PI / 2; const mk = box(.004, .02, .004, mat('#fff'), x, .2, .274, g); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.01, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); lamp.position.set(.1, .2, .265); g.add(lamp);
  // frying basket (wire mesh look) hooked on the rim
  const bk = new THREE.Group(); bk.position.set(.19, .29, .1); g.add(bk);
  const wire = mat('#9a9ea4', { metalness: .9, roughness: .3 });
  for (let i = 0; i < 6; i++){ box(.004, .004, .2, wire, -.06 + i * .024, 0, 0, bk); }
  box(.17, .004, .004, wire, 0, 0, -.1, bk); box(.17, .004, .004, wire, 0, 0, .1, bk);
  cyl(.008, .008, .26, black(), 8, 0, .01, .2, bk).rotation.x = 1.45;
  const spiral = new THREE.Group(); spiral.position.y = .27; g.add(spiral);
  const pts = []; for (let i = 0; i < 60; i++){ const a = i * .32, r = .02 + i * .0032; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const chm = T.churrosPhoto([14, 1]); const dough = new THREE.MeshStandardMaterial({ map: chm, color: chm ? '#fff0cc' : '#f4dca0', roughness: .6 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .013, 8), dough); tube.castShadow = true; spiral.add(tube);
  spiral.visible = false;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(.006, 6, 4), new THREE.MeshStandardMaterial({ color: '#fff0c0', roughness: .1, transparent: true, opacity: .7 }), 40);
  g.add(bub); bub.visible = false;
  g.userData.anim = { spiral, dough, bub, oil };
  return g;
}

// ---------- sugar tray ----------
export function sugarTray(){
  const g = new THREE.Group();
  rbox(.44, .07, .32, .012, brushed(), 0, .035, 0, g);
  rbox(.4, .02, .28, .006, mat('#8a8e94', { metalness: .8, roughness: .4 }), 0, .072, 0, g);
  const sugM = T.foodPhoto('sugar', [1, 1]); const sugar = new THREE.Mesh(new THREE.PlaneGeometry(.38, .26, 24, 16), new THREE.MeshStandardMaterial({ map: sugM, color: sugM ? '#fff4e4' : '#f8f0e2', roughness: 1 }));
  const p = sugar.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.random() * .012 + Math.sin(i) * .002);
  sugar.geometry.computeVertexNormals(); sugar.rotation.x = -Math.PI / 2; sugar.position.y = .087; g.add(sugar);
  const cin = new THREE.Mesh(new THREE.CircleGeometry(.055, 16), new THREE.MeshStandardMaterial({ color: '#a8642a', roughness: 1 })); cin.rotation.x = -Math.PI / 2; cin.position.set(.1, .088, .03); g.add(cin);
  // shaker with label and a scoop
  const sh = lathe([[.0, 0], [.03, 0], [.034, .02], [.034, .1], [.026, .12], [.0, .12]], mat('#e8ecf0', { metalness: .6, roughness: .2, transparent: true, opacity: .9 }), 18); sh.position.set(-.17, .07, .11); g.add(sh);
  cyl(.028, .028, .02, chrome(), 16, -.17, .195, .11, g);
  const lb = plate(g, 'ZUCKER', .05, .03, -.17, .12, .145, 0, '#c8202f', '#fff');
  box(.1, .006, .02, steel(), .12, .09, -.09, g).rotation.y = .5;
  return g;
}

export function paperCone(){
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(.05, .18, 20, 1, true); geo.rotateX(Math.PI);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: T.labelTexture('U HOŤÁKA', '#f7f1e3', '#c8202f', 256, 64, '700 30px Fredoka, Arial'), side: THREE.DoubleSide, roughness: .9 }));
  m.position.y = .09; g.add(m); return g;
}

// ---------- cones + dips ----------
export function coneDipStation(){
  const g = new THREE.Group();
  // metal cone rack with 5 holes
  rbox(.3, .03, .17, .008, brushed(), -.19, .015, 0, g);
  for (let i = 0; i < 5; i++){ const c = paperCone(); c.position.set(-.29 + i * .05, .03, 0); c.rotation.x = .08; g.add(c); }
  const dips = [['#3a1a0a', 'SCHOKO'], ['#f2e6c8', 'WEISS'], ['#5a2e12', 'NUTELLA'], ['#2a2a2a', 'OREO'], ['#c87a20', 'KARAMELL']];
  rbox(.34, .02, .22, .006, brushed(), .13, .01, .0, g);
  dips.forEach(([c, n], i) => {
    const x = .0 + (i % 3) * .105 + (i < 3 ? 0 : .05), z = i < 3 ? -.05 : .06;
    const pot = lathe([[.0, 0], [.034, 0], [.04, .02], [.042, .075], [.044, .08], [.038, .078], [.0, .07]], chrome(), 20); pot.position.set(x + .03, .02, z); pot.castShadow = true; g.add(pot);
    disc(.038, new THREE.MeshStandardMaterial({ color: c, roughness: .18, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x + .03, .088, z, g);
    box(.006, .06, .006, steel(), x + .05, .12, z, g).rotation.z = .3;     // spoon
    if (i === 3) for (let k = 0; k < 8; k++){ const cr = new THREE.Mesh(new THREE.BoxGeometry(.008, .004, .008), mat('#f4f4f4')); cr.position.set(x + .03 + (Math.random() - .5) * .05, .087, z + (Math.random() - .5) * .05); g.add(cr); }
  });
  return g;
}

// ---------- poffertjes pan ----------
export function poffertjesPan(){
  const g = new THREE.Group();
  rbox(.58, .13, .44, .025, brushed(), 0, .065, 0, g);
  for (const x of [-.24, -.08, .08, .24]) cyl(.016, .016, .01, black(), 12, x, .09, .222, g).rotation.x = Math.PI / 2;   // gas knobs
  const iron = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: .5, metalness: .6 });
  box(.52, .035, .38, iron, 0, .148, 0, g);
  const holes = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#0a0a0a', { roughness: .4, metalness: .5 }), 35);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.021, 12, 8), new THREE.MeshStandardMaterial({ map: T.foodPhoto('poff', [1, 1]), color: '#f6e2b0', roughness: .7 }), 35);
  const m = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++){ m.makeTranslation(-.18 + c * .06, .166, -.12 + r * .06); holes.setMatrixAt(k, m); m.makeScale(1, .55, 1).setPosition(-.18 + c * .06, .166, -.12 + r * .06); balls.setMatrixAt(k++, m); }
  g.add(holes); g.add(balls); balls.visible = false;
  // pan handles + batter bottle + butter dish + icing sugar shaker
  cyl(.012, .012, .16, black(), 8, .34, .16, 0, g).rotation.z = Math.PI / 2; cyl(.012, .012, .16, black(), 8, -.34, .16, 0, g).rotation.z = Math.PI / 2;
  const bt = lathe([[0, 0], [.04, 0], [.042, .12], [.02, .17], [.012, .19], [0, .19]], mat('#f8f4ea', { roughness: .35, transparent: true, opacity: .88 }), 18); bt.position.set(.36, 0, .12); g.add(bt);
  cyl(.01, .005, .04, red(), 8, .36, .21, .12, g);
  rbox(.08, .03, .06, .006, mat('#f6e8a8', { roughness: .5 }), -.34, .015, .14, g);
  const sh = lathe([[0, 0], [.025, 0], [.028, .08], [.02, .1], [0, .1]], chrome(), 16); sh.position.set(-.34, 0, -.1); g.add(sh);
  g.userData.anim = { balls };
  return g;
}

export function toppingStation(){
  const t = new THREE.Group();
  rbox(.36, .05, .24, .01, brushed(), 0, .025, 0, t);
  [['#5a2e12', 'NUTELLA'], ['#d82a3a', 'ERDBEER'], ['#fffdf6', 'ZUCKER']].forEach(([c, n], i) => {
    const x = -.115 + i * .115;
    const potM = chrome(); potM.side = THREE.DoubleSide;
    const pot = lathe([[0, 0], [.04, 0], [.046, .02], [.046, .08]], potM, 18); pot.position.set(x, .05, 0); t.add(pot);   // open top (no coplanar cap → no flicker)
    const fm = i === 0 ? T.foodPhoto('choco', [1, 1]) : i === 2 ? T.foodPhoto('sugar', [1, 1]) : null;
    const dm = new THREE.MeshStandardMaterial({ color: fm ? (i === 0 ? '#b08a78' : '#fff') : c, map: fm, roughness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    disc(.042, dm, x, .12, 0, t);
    if (i === 1) for (let k = 0; k < 5; k++){ const b = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), mat('#d8283a', { roughness: .3 })); b.position.set(x + (Math.random() - .5) * .05, .13, (Math.random() - .5) * .05); t.add(b); }
    plate(t, n, .06, .018, x, .06, .12, 0, '#2a2a2a', '#fff');
  });
  return t;
}

// ---------- apfelkrapfen display ----------
export function krapfenDisplay(){
  const g = new THREE.Group();
  rbox(.62, .06, .44, .01, brushed(), 0, .03, 0, g);
  const glass = new THREE.MeshStandardMaterial({ color: '#dfefff', roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false });
  box(.6, .45, .01, glass, 0, .3, .21, g); box(.01, .45, .42, glass, -.3, .3, 0, g); box(.01, .45, .42, glass, .3, .3, 0, g);
  for (const x of [-.3, .3]) for (const z of [-.21, .21]) box(.014, .45, .014, chrome(), x, .3, z, g);
  rbox(.62, .05, .44, .01, brushed(), 0, .55, 0, g);
  box(.56, .012, .38, chrome(), 0, .28, 0, g);
  plate(g, 'APFELKRAPFEN', .26, .05, 0, .6, .15, 0, '#7a1f14', '#ffe9b0');
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: '#ff9040', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false }));
  heat.rotation.x = Math.PI / 2; heat.position.y = .52; g.add(heat);
  const kg = new THREE.SphereGeometry(.045, 14, 10); kg.scale(1, .62, 1);
  const kmap = T.foodPhoto('krapfen', [1, 1]); const km = new THREE.MeshStandardMaterial({ map: kmap, color: kmap ? '#f0d0a0' : '#d09038', roughness: .55 });
  const kr = new THREE.InstancedMesh(kg, km, 16); const m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++){ m.makeRotationY(Math.random() * 3).setPosition(-.21 + (i % 8) * .06, i < 8 ? .09 : .31, -.06 + (i % 2) * .1); kr.setMatrixAt(i, m); }
  g.add(kr); g.userData.anim = { kr };
  return g;
}

// ---------- hot chocolate urn ----------
export function cocoaPot(){
  const g = new THREE.Group();
  const body = lathe([[0, 0], [.12, 0], [.135, .02], [.135, .34], [.125, .36], [.0, .36]], brushed(), 32); body.position.y = .02; body.castShadow = true; g.add(body);
  const lid = lathe([[0, 0], [.14, 0], [.14, .012], [.1, .03], [.02, .045], [.02, .06], [.0, .06]], chrome(), 32); lid.position.y = .38; g.add(lid);
  cyl(.014, .014, .03, black(), 10, 0, .45, 0, g);
  cyl(.136, .136, .012, black(), 32, 0, .3, 0, g); cyl(.136, .136, .012, black(), 32, 0, .1, 0, g);
  const tap = cyl(.012, .012, .1, black(), 10, 0, .12, .16, g); tap.rotation.x = Math.PI / 2;
  box(.012, .06, .012, black(), 0, .16, .2, g);
  rbox(.14, .015, .08, .004, brushed(), 0, .03, .2, g);
  plate(g, 'Heiße Schoko', .2, .06, 0, .22, .137, 0, '#3a1a0a', '#fff');
  const mug = new THREE.Group();
  for (let i = 0; i < 4; i++){ const m = lathe([[0, 0], [.036, 0], [.04, .1], [.034, .1], [.0, .008]], mat(['#c8202f', '#f7f1e3'][i % 2], { roughness: .4 }), 14); m.position.set(-.26 + (i % 2) * .09, 0, i > 1 ? .08 : -.04); mug.add(m); }
  g.add(mug);
  return g;
}

// ---------- POS terminal + cash drawer ----------
export function register(){
  const g = new THREE.Group();
  const body = mat('#26282e', { roughness: .4, metalness: .3 });
  rbox(.4, .09, .32, .015, body, 0, .045, 0, g);                                     // cash drawer body
  box(.38, .012, .3, mat('#b8bcc2', { metalness: .8, roughness: .3 }), 0, .096, 0, g);
  const drawer = new THREE.Group(); drawer.position.set(0, .05, .16); g.add(drawer);
  box(.36, .05, .02, mat('#3a3d44'), 0, 0, 0, drawer); box(.1, .012, .01, chrome(), 0, .005, .014, drawer);
  // screen on a hinged stand
  const stand = new THREE.Group(); stand.position.set(0, .1, -.06); stand.rotation.x = -.35; g.add(stand);
  rbox(.3, .2, .025, .012, body, 0, .12, 0, stand);
  const state = { text: '0,00 €' };
  const screenTex = canvasTex(256, 160, () => {});
  const draw = txt => { const c = screenTex.image.getContext('2d'); c.fillStyle = '#06222e'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#2b8fb0'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 152);
    c.fillStyle = '#7fd8f5'; c.font = '600 18px Arial'; c.textAlign = 'left'; c.fillText('U HOŤÁKA · POS', 14, 30); c.fillStyle = '#8af0ff'; c.font = 'bold 46px monospace'; c.textAlign = 'center'; c.fillText(txt, 128, 100);
    c.fillStyle = '#5ac88a'; c.font = '700 16px Arial'; c.fillText('● ONLINE', 128, 140); screenTex.needsUpdate = true; };
  draw('0,00 €');
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.27, .17), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); scr.position.set(0, .12, .014); stand.add(scr);
  box(.04, .1, .03, body, 0, .03, -.02, stand);
  // card reader + keypad
  const rd = new THREE.Group(); rd.position.set(.14, .1, .08); rd.rotation.x = -.35; g.add(rd);
  rbox(.08, .13, .03, .008, body, 0, 0, 0, rd);
  box(.06, .035, .004, mat('#0a2a3a', { emissive: '#2a9ac0', emissiveIntensity: .6 }), 0, .035, .017, rd);
  for (let i = 0; i < 9; i++) box(.014, .012, .004, mat('#c8ccd2'), -.02 + (i % 3) * .02, -.005 - Math.floor(i / 3) * .018, .017, rd);
  // receipt printer with paper
  rbox(.1, .07, .1, .01, mat('#d8d8dc', { roughness: .5 }), -.18, .035 + .09, .06, g);
  box(.06, .1, .003, mat('#ffffff', { roughness: .9 }), -.18, .21, .02, g).rotation.x = -.2;
  // tip jar
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.052, .052, .13, 20), new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .3, roughness: .05, depthWrite: false }));
  jar.position.set(.27, .065, .04); g.add(jar);
  for (let i = 0; i < 9; i++){ const cn = cyl(.012, .012, .003, mat('#d8b040', { metalness: .8, roughness: .3 }), 8, .27 + (Math.random() - .5) * .06, .005 + i * .004, .04 + (Math.random() - .5) * .05, g); }
  plate(g, 'TIPS ♥', .09, .035, .27, .07, .094, 0, '#c8202f', '#fff');
  g.userData.anim = { setText: draw };
  return g;
}
