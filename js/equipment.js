// Stall equipment – detailed models (v4). Each returns a Group; animated parts are exposed in userData.anim
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, mergeLocal } from './world.js';
import { model } from './models.js';
export { mergeLocal };

let _stm = null; const steelMap = () => (_stm ??= T.steelPhoto([2, 2]));
const steel = () => { const m = mat('#e6eaee', { metalness: .55, roughness: .38 }); if (steelMap()) m.map = steelMap(); return m; };
const brushed = () => { const m = mat('#d8dce2', { metalness: .5, roughness: .45 }); if (steelMap()) m.map = steelMap(); return m; };
const chrome = () => mat('#eef1f4', { metalness: .6, roughness: .28 });
let _plm; const plMap = () => (_plm ??= T.plasticPhoto([1.5, 1.5]));
const black = () => { const m = mat('#141416', { roughness: .45 }); if (plMap()){ m.map = plMap(); m.color.set('#c8c8cc'); } return m; };
const _cer = {}; const ceramicMat = c => _cer[c] ??= (() => { const m = mat(c, { roughness: .3 }).clone(); const t = T.photo('ceramic', [1, 1]); if (t) m.map = t; return m; })();
const rubber = () => mat('#0c0c0d', { roughness: .9 });
const red = () => mat('#c8202f', { roughness: .5 });
const lathe = (pts, mt, seg = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mt);
const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const disc = (r, mt, x, y, z, g) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mt); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const plate = (g, text, w, h, x, y, z, ry = 0, bg = '#1a1a1a', fg = '#eee') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.labelTexture(text, bg, fg, 256, Math.round(256 * h / w), '700 30px Arial') })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

// star-shaped (ridged) churros profile along the y axis
export function starGeo(r = .013, len = 1, hs = 1){
  const g = new THREE.CylinderGeometry(r, r, len, 12, hs); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z); if (l < 1e-5) continue; const k = Math.round(Math.atan2(z, x) / (Math.PI / 6)); if (((k % 2) + 2) % 2){ p.setX(i, x * .7); p.setZ(i, z * .7); } }
  g.computeVertexNormals(); return g;
}
// dough strand that grows out of the press nozzle (along +x, droops while it gets longer)
// v8.0: the strand is a bendable tube – it grows with the cranking and flows down under its own weight
export function doughStrand(){
  const g = new THREE.Group(), N = 28, geo = starGeo(.014, 1, N);
  const p = geo.attributes.position, base = Float32Array.from(p.array);   // base: y = -.5..5 along the strand, x/z = cross-section
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#f6dfae', emissive: '#4a3010', emissiveIntensity: .35, roughness: .7 })); m.castShadow = true; m.frustumCulled = false; g.add(m); g.visible = false; g.userData.dynamic = true;   // never merged into static batches
  const cx = new Float32Array(N + 1), cy = new Float32Array(N + 1), th = new Float32Array(N + 1);
  // len in metres; t = time (for the little wobble of the hanging end)
  g.userData.shape = (len, t = 0) => {
    const ds = len / N; let x = 0, y = 0;
    for (let j = 0; j <= N; j++){
      const s = j * ds, a = Math.min(1.5, 1.6 * Math.pow(s / .32, 1.7)) + (s > .12 ? Math.sin(t * 3.1 + s * 9) * .03 * (s / len) : 0);   // droops more the further from the nozzle
      const lie = y <= -.135;   // reached the counter: the dough lies down and keeps flowing along it
      th[j] = lie ? 0 : a; cx[j] = x; cy[j] = y; x += Math.cos(th[j]) * ds; y = Math.max(-.135, y - Math.sin(th[j]) * ds);
    }
    for (let i = 0; i < p.count; i++){
      const by = base[i * 3 + 1], bx = base[i * 3], bz = base[i * 3 + 2];
      const u = (by + .5) * N, j = Math.min(N, Math.max(0, Math.round(u))), a = th[j];
      const taper = j === N ? .85 : 1;   // rounded-ish tip
      p.setXYZ(i, cx[j] + Math.sin(a) * bx * taper, cy[j] + Math.cos(a) * bx * taper, bz * taper);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  g.userData.shape(.1); return g;
}
// kitchen scissors – built in the cutting pose: blades point to -z and open/close in the y-z plane
export function scissors(){
  const g = new THREE.Group(), C = chrome(), H = mat('#c8202f', { roughness: .45 });
  const bs = new THREE.Shape(); bs.moveTo(0, -.004); bs.lineTo(.118, -.001); bs.quadraticCurveTo(.1, .006, .03, .008); bs.lineTo(0, .006); bs.lineTo(0, -.004);
  const half = sgn => {
    const p = new THREE.Group(); g.add(p);
    const bg = new THREE.ExtrudeGeometry(bs, { depth: .0025, bevelEnabled: false }); bg.rotateY(Math.PI / 2); if (sgn < 0) bg.scale(1, -1, 1);
    const b = new THREE.Mesh(bg, C); b.position.x = sgn * .0016; b.castShadow = true; p.add(b);
    const sh = box(.004, .006, .04, C, sgn * .0016, sgn * .006, .022, p); sh.rotation.x = sgn * .25;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.017, .005, 8, 18), H); ring.rotation.y = Math.PI / 2; ring.scale.set(1, .8, 1.2); ring.position.set(sgn * .0016, sgn * .016, .058); ring.castShadow = true; p.add(ring);
    return p;
  };
  const a = half(1), b = half(-1);
  cyl(.005, .005, .009, mat('#6a6e74', { metalness: .8, roughness: .3 }), 10, 0, 0, 0, g).rotation.z = Math.PI / 2;
  g.userData.anim = { a, b };
  return g;
}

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
  const g = new THREE.Group(), S = steel(), K = black();
  const FM = model('fryer');   // v10.9: Blender body + wire basket, the live parts (oil, display, switch, knob) stay in JS
  if (FM) g.add(FM.root); else {
    rbox(.64, .25, .52, .025, brushed(), 0, .125, 0, g);
    for (const [w, d, x, z] of [[.66, .05, 0, -.245], [.66, .05, 0, .245], [.05, .54, -.305, 0], [.05, .54, .305, 0]]) rbox(w, .03, d, .01, S, x, .265, z, g);   // rim frame – the oil vat stays open
    for (const x of [-.27, .27]) for (const z of [-.2, .2]) cyl(.02, .025, .03, rubber(), 8, x, .01, z, g);
    for (const x of [-.25, .25]) box(.08, .012, .02, chrome(), x, .17, .262, g);                  // carry handles
  }
  const oilMap = T.oilPhoto([1, 1]);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(.58, .46), new THREE.MeshStandardMaterial({ map: oilMap, color: oilMap ? '#ffffff' : '#c88a1a', roughness: .08, metalness: .2, emissive: '#5a3a08', emissiveMap: oilMap, emissiveIntensity: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = .252; g.add(oil);
  if (!FM){
    box(.66, .14, .06, S, 0, .34, -.25, g);                           // splash guard
    for (const x of [-.22, .22]){ cyl(.008, .008, .12, chrome(), 8, x, .47, -.25, g); }   // basket hanger posts
    cyl(.007, .007, .46, chrome(), 8, 0, .53, -.25, g).rotation.z = Math.PI / 2;
    box(.2, .03, .004, mat('#c8202f'), 0, .37, -.218, g);
  }
  plate(g, '⚠ HEISS · 180°C', .18, .024, 0, .37, FM ? -.243 : -.215, 0, '#c8202f', '#fff');
  // front control panel: power rocker, digital thermostat, ready lamp, temperature knob
  if (!FM) box(.5, .09, .012, mat('#1d1f24', { roughness: .4, metalness: .4 }), 0, .2, .258, g);
  const scr = canvasTex(128, 64, () => {});
  const setTemp = (t, on) => { const c = scr.image.getContext('2d'); c.fillStyle = '#120404'; c.fillRect(0, 0, 128, 64); if (on){ c.fillStyle = t >= 175 ? '#5aff7a' : '#ff5a2a'; c.font = 'bold 40px monospace'; c.textAlign = 'center'; c.fillText(Math.round(t) + '°', 64, 46); } else { c.fillStyle = '#3a1a14'; c.font = 'bold 40px monospace'; c.textAlign = 'center'; c.fillText('---', 64, 46); } scr.needsUpdate = true; };
  setTemp(20, false);
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); sm.position.set(.02, .2, .266); g.add(sm);
  const sw = new THREE.Group(); sw.position.set(-.16, .2, .266); g.add(sw);
  const swM = new THREE.MeshStandardMaterial({ color: '#d8202a', emissive: '#ff3020', emissiveIntensity: 0, roughness: .35 });
  box(.044, .056, .01, K, 0, 0, -.004, g).position.set(-.16, .2, .264);
  box(.032, .044, .014, swM, 0, 0, .006, sw);
  box(.026, .004, .003, mat('#fff'), 0, .012, .014, sw);
  plate(g, 'POWER', .05, .012, -.16, .163, .2655, 0, '#1d1f24', '#ddd');
  const lampM = new THREE.MeshBasicMaterial({ color: '#2a0a08', toneMapped: false });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.009, 10, 8), lampM); lamp.position.set(-.085, .2, .266); g.add(lamp);
  const knob = new THREE.Group(); knob.position.set(.16, .2, .266); g.add(knob);
  cyl(.026, .028, .022, K, 18, 0, 0, .006, knob).rotation.x = Math.PI / 2;
  box(.005, .024, .004, mat('#fff'), 0, .01, .019, knob);
  for (let i = 0; i < 7; i++){ const a = -2.2 + i * (4.4 / 6); box(.002, .007, .002, mat('#aaa'), .16 + Math.sin(a) * .038, .2 + Math.cos(a) * .038, .2655, g).rotation.z = -a; }
  plate(g, 'TEMP', .04, .012, .16, .157, .2655, 0, '#1d1f24', '#ddd');
  // frying basket (wire mesh) – lowered into the oil while churros fry
  let basket;
  if (FM) basket = FM.get('Basket'); else {
    basket = new THREE.Group(); basket.position.set(0, .38, .02); g.add(basket);
    const wire = mat('#9a9ea4', { metalness: .9, roughness: .3 });
    for (let i = 0; i < 9; i++) box(.003, .003, .28, wire, -.16 + i * .04, -.06, 0, basket);
    for (let i = 0; i < 7; i++) box(.34, .003, .003, wire, 0, -.06, -.135 + i * .045, basket);
    for (const z of [-.14, .14]){ box(.34, .005, .005, wire, 0, 0, z, basket); for (let i = 0; i < 9; i++) box(.003, .06, .003, wire, -.16 + i * .04, -.03, z, basket); }
    for (const x of [-.17, .17]){ box(.005, .005, .28, wire, x, 0, 0, basket); for (let i = 0; i < 7; i++) box(.003, .06, .003, wire, x, -.03, -.135 + i * .045, basket); }
    const hd = cyl(.006, .006, .2, wire, 8, 0, .03, .23, basket); hd.rotation.x = Math.PI / 2 - .3;
    cyl(.014, .014, .11, K, 10, 0, .075, .36, basket).rotation.x = Math.PI / 2 - .3;
    box(.02, .03, .006, wire, 0, .02, -.145, basket);                                       // hook
  }
  const spiral = new THREE.Group(); spiral.position.y = -.035; basket.add(spiral);
  const pts = []; for (let i = 0; i < 60; i++){ const a = i * .32, r = .02 + i * .0022; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const chm = T.churrosPhoto([14, 1]); const dough = new THREE.MeshStandardMaterial({ map: chm, color: chm ? '#fff0cc' : '#f4dca0', roughness: .6 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .013, 8), dough); tube.castShadow = true; spiral.add(tube);
  spiral.visible = false;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(.006, 6, 4), new THREE.MeshStandardMaterial({ color: '#fff0c0', roughness: .1, transparent: true, opacity: .7 }), 40);
  g.add(bub); bub.visible = false;
  g.userData.anim = { spiral, dough, bub, oil, basket, sw, swM, knob, lampM, setTemp };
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
  // shaker (animated: sprinkles cinnamon sugar on Apfelkrapfen)
  const shaker = new THREE.Group(); shaker.position.set(-.17, .07, .11); g.add(shaker);
  const sh = lathe([[.0, 0], [.03, 0], [.034, .02], [.034, .1], [.026, .12], [.0, .12]], mat('#e8ecf0', { metalness: .6, roughness: .2, transparent: true, opacity: .9 }), 18); shaker.add(sh);
  cyl(.028, .028, .02, chrome(), 16, 0, .125, 0, shaker);
  plate(shaker, 'ZUCKER', .05, .03, 0, .05, .035, 0, '#c8202f', '#fff');
  box(.1, .006, .02, steel(), .12, .09, -.09, g).rotation.y = .5;
  // churros stick that rolls through the sugar while coating
  const roller = new THREE.Group(); roller.position.set(0, .1, 0); roller.visible = false; g.add(roller);
  const rm = new THREE.MeshStandardMaterial({ map: T.churrosPhoto([5, 1]), color: '#f0c888', roughness: .75 });
  for (let i = 0; i < 3; i++){ const st = new THREE.Mesh(starGeo(.012, .24), rm); st.rotation.z = Math.PI / 2; st.position.set(0, i === 2 ? .02 : 0, (i - 1) * .028); roller.add(st); }
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .004, .004), mat('#fff8ee', { roughness: 1 }), 30); dust.visible = false; g.add(dust);
  g.userData.anim = { shaker, roller, dust };
  return g;
}

export function paperCone(){
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(.05, .18, 20, 1, true); geo.rotateX(Math.PI);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: T.kraftLabel('U HOŤÁKA') || T.labelTexture('U HOŤÁKA', '#f7f1e3', '#c8202f', 256, 64, '700 30px Nunito, Arial'), side: THREE.DoubleSide, roughness: .9 }));
  m.position.y = .09; g.add(m); return g;
}

// ---------- cones + dips ----------
export function coneDipStation(){
  const g = new THREE.Group();
  // metal cone rack with 5 holes
  rbox(.3, .03, .17, .008, brushed(), -.19, .015, 0, g);
  const cones = new THREE.Group(); g.add(cones);
  for (let i = 0; i < 5; i++){ const c = paperCone(); c.position.set(-.29 + i * .05, .03, 0); c.rotation.x = .08; cones.add(c); }
  const pm = T.potPhoto([3, 1]);   // brushed stainless bain-marie pots
  const potMat = pm ? new THREE.MeshStandardMaterial({ map: pm, color: '#d8dce0', metalness: .55, roughness: .38 }) : chrome();
  const dips = [['#3a1a0a', 'SCHOKO'], ['#f2e6c8', 'WEISS'], ['#5a2e12', 'NUTELLA'], ['#2a2a2a', 'OREO'], ['#c87a20', 'KARAMELL']];
  rbox(.34, .02, .22, .006, brushed(), .13, .01, .0, g);
  const spoons = new THREE.Group(); g.add(spoons);
  dips.forEach(([c, n], i) => {
    const x = .0 + (i % 3) * .105 + (i < 3 ? 0 : .05), z = i < 3 ? -.05 : .06;
    const pot = lathe([[.0, 0], [.034, 0], [.04, .02], [.042, .075], [.044, .08], [.038, .078], [.0, .07]], potMat, 20); pot.position.set(x + .03, .02, z); pot.castShadow = true; g.add(pot);
    const dm = T.dipPhoto(n.toLowerCase());
    disc(.0395, new THREE.MeshStandardMaterial({ color: dm ? '#ffffff' : c, map: dm, roughness: .22, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x + .03, .0995, z, g);
    const sp = new THREE.Group(); sp.position.set(x + .06, .1, z); sp.rotation.z = .35; spoons.add(sp);   // ladle resting on the rim
    box(.005, .09, .005, steel(), 0, .02, 0, sp); const bowl = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel()); bowl.position.y = -.025; sp.add(bowl);
    if (i === 3 && !dm) for (let k = 0; k < 8; k++){ const cr = new THREE.Mesh(new THREE.BoxGeometry(.008, .004, .008), mat('#f4f4f4')); cr.position.set(x + .03 + (Math.random() - .5) * .05, .1, z + (Math.random() - .5) * .05); g.add(cr); }
  });
  g.userData.anim = { cones, spoons };
  return g;
}

// ---------- poffertjes pan ----------
// v10.9 poffertjes station: cast-iron plate with 3 portions × 12 dimples, batter jug, flipping fork, heated tray with 3 paper boats
// hole layout shared with the game (pour / flip sweeps): [x, z, portion]
export const PAN_HOLES = (() => { const a = []; for (let s = 0; s < 3; s++) for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) a.push([(s - 1) * .165 + (c - 1) * .041, -.105 + r * .07, s]); return a; })();
export const BOAT_POS = [[-.43, -.12], [-.43, 0], [-.43, .12]];
export function poffertjesPan(){
  const M = model('pan'); if (M) return poffertjesPanGLB(M);
  const g = new THREE.Group();
  // stainless burner cabinet with vents and a gas front panel
  rbox(.6, .13, .46, .02, brushed(), 0, .065, 0, g);
  for (let i = 0; i < 9; i++) box(.004, .05, .004, mat('#2a2c30'), -.2 + i * .05, .06, .231, g);
  box(.52, .045, .006, mat('#1d1f24', { roughness: .35 }), 0, .1, .232, g);
  const knobs = new THREE.Group(); g.add(knobs);
  for (const x of [-.165, 0, .165]){ const k = new THREE.Group(); k.position.set(x, .1, .238); knobs.add(k);
    cyl(.022, .024, .014, mat('#d8dce2', { metalness: .6, roughness: .3 }), 18, 0, 0, 0, k).rotation.x = Math.PI / 2;
    cyl(.017, .019, .02, black(), 16, 0, 0, .012, k).rotation.x = Math.PI / 2; box(.005, .026, .004, mat('#f2a03a'), 0, .006, .023, k); }
  plate(g, 'GAS', .05, .016, .25, .1, .2355, 0, '#1d1f24', '#f2a03a');
  // cast iron plate: thick slab with a raised rim and ridges between the three portions
  const iron = new THREE.MeshStandardMaterial({ color: '#202022', roughness: .55, metalness: .55 });
  rbox(.54, .034, .4, .012, iron, 0, .147, 0, g);
  for (const z of [-.2, .2]) box(.54, .014, .012, iron, 0, .17, z, g);
  for (const x of [-.27, .27]) box(.012, .014, .4, iron, x, .17, 0, g);
  for (const x of [-.0825, .0825]) box(.008, .01, .36, iron, x, .168, 0, g);
  // handles
  for (const sx of [-1, 1]){ cyl(.011, .011, .1, black(), 10, sx * .33, .155, 0, g).rotation.z = Math.PI / 2; box(.03, .012, .05, iron, sx * .285, .155, 0, g); }
  // blue gas flames under the plate
  const flames = new THREE.Group(); flames.position.y = .131; flames.visible = false; g.add(flames);
  const fm = new THREE.InstancedMesh(new THREE.ConeGeometry(.01, .035, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#5ab0ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 34);
  { const m = new THREE.Matrix4(); let k = 0; for (const z of [-.2, .2]) for (let i = 0; i < 14; i++){ m.makeTranslation(-.26 + i * .04, .017, z); fm.setMatrixAt(k++, m); } for (const x of [-.275, .275]) for (const z of [-.1, 0, .1]){ m.makeTranslation(x, .017, z); fm.setMatrixAt(k++, m); } }
  flames.add(fm);
  // dimples and batter balls (per-ball tint for an uneven, homemade look)
  const N = PAN_HOLES.length;
  const holes = new THREE.InstancedMesh(new THREE.SphereGeometry(.019, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#0b0b0c', { roughness: .35, metalness: .55 }), N);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.0185, 14, 10), new THREE.MeshStandardMaterial({ map: T.foodPhoto('poff', [1, 1]), color: '#f6e2b0', roughness: .65 }), N);
  const m = new THREE.Matrix4(), tint = new THREE.Color();
  PAN_HOLES.forEach(([x, z], k) => { m.makeTranslation(x, .165, z); holes.setMatrixAt(k, m); m.makeScale(1, .6, 1).setPosition(x, .167, z); balls.setMatrixAt(k, m); tint.setHSL(.09 + Math.random() * .02, .3, .82 + Math.random() * .18); balls.setColorAt(k, tint); });
  balls.instanceColor.needsUpdate = true; g.add(holes); g.add(balls); balls.visible = false;
  // steam wisps over the plate while it bakes
  const steam = new THREE.Group(); g.add(steam); steam.visible = false;
  const puff = canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  for (let i = 0; i < 9; i++){ const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: .0, depthWrite: false })); w.scale.set(.09, .09, 1); w.userData = { x: -.22 + (i % 5) * .11, z: (i % 3 - 1) * .09, ph: i / 9 }; steam.add(w); }
  // batter jug (pours from the spout)
  const bottle = new THREE.Group(); bottle.position.set(.36, 0, .12); g.add(bottle);
  const jugM = mat('#eef2f4', { roughness: .25, metalness: .2, transparent: true, opacity: .9 });
  const bt = lathe([[0, 0], [.045, 0], [.05, .03], [.048, .13], [.04, .16], [0, .16]], jugM, 22); bottle.add(bt);
  const spout = cyl(.008, .014, .06, jugM, 10, -.045, .15, 0, bottle); spout.rotation.z = Math.PI / 2.6;
  const hdl = new THREE.Mesh(new THREE.TorusGeometry(.035, .007, 8, 16, Math.PI), mat('#2a2c30')); hdl.position.set(.05, .09, 0); hdl.rotation.z = -Math.PI / 2; bottle.add(hdl);
  const batter = cyl(.043, .043, .1, mat('#f2d690', { roughness: .6 }), 18, 0, .055, 0, bottle);
  const pstream = cyl(.004, .004, 1, mat('#f2d690', { roughness: .5 }), 6, 0, 0, 0); pstream.visible = false; g.add(pstream);
  // flipping fork
  const fork = new THREE.Group(); fork.position.set(.05, .006, .3); fork.rotation.y = .15; g.add(fork);
  cyl(.007, .008, .11, mat('#5a3420', { roughness: .6 }), 8, .07, 0, 0, fork).rotation.z = Math.PI / 2;
  cyl(.003, .003, .06, steel(), 6, -.01, 0, 0, fork).rotation.z = Math.PI / 2;
  for (const z of [-.006, .006]) cyl(.0018, .0012, .035, steel(), 5, -.055, 0, z, fork).rotation.z = Math.PI / 2;
  // heated holding tray with three paper boats (= ready portions)
  rbox(.13, .03, .4, .008, brushed(), -.43, .015, 0, g); box(.11, .004, .38, mat('#9aa0a8', { metalness: .6, roughness: .3 }), -.43, .032, 0, g);
  const boats = new THREE.Group(); g.add(boats);
  const paper = mat('#f7f3ea', { roughness: .85 }), stripe = mat('#c8202f', { roughness: .7 });
  for (const [x, z] of BOAT_POS){ const b = new THREE.Group(); b.position.set(x, .034, z); boats.add(b);
    box(.09, .003, .055, paper, 0, .0015, 0, b);
    for (const sz of [-1, 1]){ const w = box(.09, .022, .002, paper, 0, .011, sz * .029, b); w.rotation.x = sz * .35; }
    for (const sx of [-1, 1]){ const w = box(.002, .022, .055, paper, sx * .047, .011, 0, b); w.rotation.z = -sx * .35; }
    box(.094, .004, .002, stripe, 0, .02, .034, b); }
  const boatBalls = new THREE.InstancedMesh(new THREE.SphereGeometry(.013, 10, 8), new THREE.MeshStandardMaterial({ map: T.foodPhoto('poff', [1, 1]), color: '#c98a3a', roughness: .65 }), 36);
  { let k = 0; BOAT_POS.forEach(([bx, bz]) => { for (let i = 0; i < 12; i++){ const lay = i < 8 ? 0 : 1, a = (i % 8) / 8 * Math.PI * 2;
      const x = bx + (lay ? (i - 9.5) * .016 : (i % 4 - 1.5) * .019), z = bz + (lay ? 0 : (i < 4 ? -.011 : .011)), y = .045 + lay * .014;
      m.makeScale(1, .7, 1).setPosition(x, y, z); boatBalls.setMatrixAt(k, m); tint.setHSL(.08, .5, .75 + Math.random() * .25); boatBalls.setColorAt(k++, tint); } }); }
  boatBalls.instanceColor.needsUpdate = true; boatBalls.count = 0; boatBalls.frustumCulled = false; g.add(boatBalls);
  g.userData.anim = { balls, flames, knobs, bottle, pstream, fork, steam, boatBalls, holes: PAN_HOLES };
  return g;
}

function poffertjesPanGLB(M){
  const g = new THREE.Group(); g.add(M.root);
  const knobs = { children: [0, 1, 2].map(i => M.get('Knob' + i)) }, bottle = M.get('Jug'), fork = M.get('Fork');
  bottle.traverse(o => { if (o.isMesh && o.material.transparent){ o.material = o.material.clone(); o.material.side = THREE.DoubleSide; o.material.opacity = .72; o.material.depthWrite = false; o.renderOrder = 2; } });
  const flames = new THREE.Group(); flames.position.y = .131; flames.visible = false; g.add(flames);
  const fm = new THREE.InstancedMesh(new THREE.ConeGeometry(.007, .022, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#5ab0ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 34);
  { const m = new THREE.Matrix4(); let k = 0; for (const z of [-.2, .2]) for (let i = 0; i < 14; i++){ m.makeTranslation(-.26 + i * .04, .009, z * 1.02); fm.setMatrixAt(k++, m); } for (const x of [-.275, .275]) for (const z of [-.1, 0, .1]){ m.makeTranslation(x, .017, z); fm.setMatrixAt(k++, m); } }
  flames.add(fm);
  const N = PAN_HOLES.length, m = new THREE.Matrix4(), tint = new THREE.Color();
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.0185, 14, 10), new THREE.MeshStandardMaterial({ map: T.foodPhoto('poff', [1, 1]), color: '#f6e2b0', roughness: .65 }), N);
  PAN_HOLES.forEach(([x, z], k) => { m.makeScale(1, .6, 1).setPosition(x, .167, z); balls.setMatrixAt(k, m); tint.setHSL(.09 + Math.random() * .02, .3, .82 + Math.random() * .18); balls.setColorAt(k, tint); });
  balls.instanceColor.needsUpdate = true; g.add(balls); balls.visible = false;
  const steam = new THREE.Group(); g.add(steam); steam.visible = false;
  const puff = canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  for (let i = 0; i < 9; i++){ const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false })); w.scale.set(.09, .09, 1); w.userData = { x: -.22 + (i % 5) * .11, z: (i % 3 - 1) * .09, ph: i / 9 }; steam.add(w); }
  const pstream = cyl(.004, .004, 1, mat('#f2d690', { roughness: .5 }), 6, 0, 0, 0); pstream.visible = false; g.add(pstream);
  const boatBalls = new THREE.InstancedMesh(new THREE.SphereGeometry(.013, 10, 8), new THREE.MeshStandardMaterial({ map: T.foodPhoto('poff', [1, 1]), color: '#c98a3a', roughness: .65 }), 36);
  { let k = 0; BOAT_POS.forEach(([bx, bz]) => { for (let i = 0; i < 12; i++){ const lay = i < 8 ? 0 : 1;
      const x = bx + (lay ? (i - 9.5) * .016 : (i % 4 - 1.5) * .019), z = bz + (lay ? 0 : (i < 4 ? -.011 : .011)), y = .047 + lay * .014;
      m.makeScale(1, .7, 1).setPosition(x, y, z); boatBalls.setMatrixAt(k, m); tint.setHSL(.08, .5, .75 + Math.random() * .25); boatBalls.setColorAt(k++, tint); } }); }
  boatBalls.instanceColor.needsUpdate = true; boatBalls.count = 0; boatBalls.frustumCulled = false; g.add(boatBalls);
  g.userData.anim = { balls, flames, knobs, bottle, pstream, fork, steam, boatBalls, holes: PAN_HOLES };
  return g;
}

export function toppingStation(){
  const t = new THREE.Group();
  rbox(.36, .05, .24, .01, brushed(), 0, .025, 0, t);
  const spoons = new THREE.Group(); t.add(spoons);
  [['#5a2e12', 'NUTELLA'], ['#d82a3a', 'ERDBEER'], ['#fffdf6', 'ZUCKER']].forEach(([c, n], i) => {
    const x = -.115 + i * .115;
    const potM = chrome(); potM.side = THREE.DoubleSide;
    const pot = lathe([[0, 0], [.04, 0], [.046, .02], [.046, .08]], potM, 18); pot.position.set(x, .05, 0); t.add(pot);   // open top (no coplanar cap → no flicker)
    const fm = i === 0 ? T.foodPhoto('choco', [1, 1]) : i === 2 ? T.foodPhoto('sugar', [1, 1]) : null;
    const dm = new THREE.MeshStandardMaterial({ color: fm ? (i === 0 ? '#b08a78' : '#fff') : c, map: fm, roughness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    disc(.042, dm, x, .12, 0, t);
    if (i === 1) for (let k = 0; k < 5; k++){ const b = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), mat('#d8283a', { roughness: .3 })); b.position.set(x + (Math.random() - .5) * .05, .13, (Math.random() - .5) * .05); t.add(b); }
    plate(t, n, .06, .018, x, .06, .12, 0, '#2a2a2a', '#fff');
    const sp = new THREE.Group(); sp.position.set(x + .03, .14, -.02); sp.rotation.z = .4; spoons.add(sp);
    box(.005, .1, .005, steel(), 0, .02, 0, sp); const bowl = new THREE.Mesh(new THREE.SphereGeometry(.013, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel()); bowl.position.y = -.03; sp.add(bowl);
  });
  t.userData.anim = { spoons };
  return t;
}

// ---------- apfelkrapfen display ----------
export function krapfenDisplay(){
  const g = new THREE.Group(), DM = model('krapfen');   // v10.10: Blender warmer – curved glass door, wire shelf, lamp bars
  let door;
  if (DM){ g.add(DM.root); door = DM.get('Door');
    DM.root.traverse(o => { if (!o.isMesh) return; if (o.material.name === 'DisplayGlass'){ o.material.side = THREE.DoubleSide; o.material.depthWrite = false; o.material.opacity = .14; o.material.metalness = .3; o.renderOrder = 2; }
      if (o.material.name === 'LampBar'){ o.material.emissiveIntensity = 2.4; o.material.toneMapped = false; } });
  } else {
    rbox(.62, .06, .44, .01, brushed(), 0, .03, 0, g);
    const glass = new THREE.MeshStandardMaterial({ color: '#dfefff', roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false });
    door = new THREE.Group(); door.position.set(0, .525, .215); g.add(door);   // front glass flap, hinged at the top
    box(.6, .45, .01, glass, 0, -.225, 0, door); box(.12, .014, .02, chrome(), 0, -.43, .012, door);
    box(.01, .45, .42, glass, -.3, .3, 0, g); box(.01, .45, .42, glass, .3, .3, 0, g);
    for (const x of [-.3, .3]) for (const z of [-.21, .21]) box(.014, .45, .014, chrome(), x, .3, z, g);
    rbox(.62, .05, .44, .01, brushed(), 0, .55, 0, g);
    box(.56, .012, .38, chrome(), 0, .28, 0, g);
  }
  plate(g, 'APFELKRAPFEN', .26, .05, 0, .6, .15, 0, '#7a1f14', '#ffe9b0');
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: '#ff9040', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false }));
  heat.rotation.x = Math.PI / 2; heat.position.y = .52; g.add(heat);
  const kg = new THREE.SphereGeometry(.045, 14, 10); kg.scale(1, .62, 1);
  const kmap = T.foodPhoto('krapfen', [1, 1]); const km = new THREE.MeshStandardMaterial({ map: kmap, color: kmap ? '#f0d0a0' : '#d09038', roughness: .55 });
  const kr = new THREE.InstancedMesh(kg, km, 16); const m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++){ m.makeRotationY(Math.random() * 3).setPosition(-.21 + (i % 8) * .06, i < 8 ? .09 : .31, -.06 + (i % 2) * .1); kr.setMatrixAt(i, m); }
  g.add(kr); g.userData.anim = { kr, door };
  return g;
}

// ---------- hot chocolate urn ----------
export function cocoaPot(){
  const g = new THREE.Group(), KM = model('kakao');   // v10.9: Blender dispenser – glass bowl with chocolate and a turning paddle
  let paddle = null;
  if (KM){ g.add(KM.root); paddle = KM.get('Paddle');
    KM.root.traverse(o => { if (o.isMesh && o.material.name === 'BowlGlass'){ o.material.side = THREE.DoubleSide; o.material.depthWrite = false; o.material.opacity = .1; o.material.roughness = .05; o.material.metalness = .3; o.renderOrder = 2; }
      if (o.isMesh && /^Lamp/.test(o.material.name)){ o.material.emissiveIntensity = 2.5; o.material.toneMapped = false; } });
    plate(g, 'Heiße Schoko', .16, .028, 0, .135, .1305, 0, '#3a1a0a', '#fff');
  } else {
    const body = lathe([[0, 0], [.12, 0], [.135, .02], [.135, .34], [.125, .36], [.0, .36]], brushed(), 32); body.position.y = .02; body.castShadow = true; g.add(body);
    const lid = lathe([[0, 0], [.14, 0], [.14, .012], [.1, .03], [.02, .045], [.02, .06], [.0, .06]], chrome(), 32); lid.position.y = .38; g.add(lid);
    cyl(.014, .014, .03, black(), 10, 0, .45, 0, g);
    cyl(.136, .136, .012, black(), 32, 0, .3, 0, g); cyl(.136, .136, .012, black(), 32, 0, .1, 0, g);
    for (const s of [-1, 1]){ const h = new THREE.Mesh(new THREE.TorusGeometry(.03, .007, 6, 12, Math.PI), black()); h.position.set(s * .14, .3, 0); h.rotation.z = s * -Math.PI / 2; g.add(h); }
    // gauge glass (shows the chocolate level)
    box(.016, .2, .008, mat('#e8f0f8', { transparent: true, opacity: .45, roughness: .1 }), -.08, .2, .118, g).rotation.y = -.55;
    box(.01, .13, .009, mat('#3a1a0a', { roughness: .3 }), -.08, .17, .117, g).rotation.y = -.55;
    const tap = cyl(.014, .014, .1, chrome(), 10, 0, .12, .16, g); tap.rotation.x = Math.PI / 2;
    cyl(.01, .008, .03, chrome(), 10, 0, .1, .205, g);
  }
  const lever = new THREE.Group(); lever.position.set(0, .135, .2); g.add(lever);       // tap lever – pulled while pouring
  box(.014, .075, .014, black(), 0, .04, 0, lever); const kn = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), red()); kn.position.y = .08; lever.add(kn);
  if (!KM){ rbox(.14, .015, .1, .004, brushed(), 0, .03, .2, g);
    for (let i = 0; i < 5; i++) box(.12, .003, .004, mat('#555'), 0, .039, .165 + i * .018, g);   // drip grate
    plate(g, 'Heiße Schoko', .2, .06, 0, .22, .137, 0, '#3a1a0a', '#fff'); }
  // cup that fills under the tap
  const cup = new THREE.Group(); cup.position.set(0, .04, .205); cup.visible = false; g.add(cup);
  const cm = lathe([[0, 0], [.034, 0], [.038, .085], [.033, .085], [.03, .006], [0, .006]], mat('#c8202f', { roughness: .4, side: THREE.DoubleSide }), 16); cup.add(cm);
  const liq = new THREE.Mesh(new THREE.CircleGeometry(.032, 16), new THREE.MeshStandardMaterial({ color: '#4a2210', roughness: .2 })); liq.rotation.x = -Math.PI / 2; liq.position.y = .01; cup.add(liq);
  const stream = cyl(.004, .004, 1, mat('#4a2210', { roughness: .2 }), 6, 0, 0, 0); stream.visible = false; g.add(stream);
  const mug = new THREE.Group();
  for (let i = 0; i < 4; i++){ const m = lathe([[0, 0], [.036, 0], [.04, .1], [.034, .1], [.0, .008]], ceramicMat(['#c8202f', '#f7f1e3'][i % 2]), 14); m.position.set(-.26 + (i % 2) * .09, 0, i > 1 ? .08 : -.04); mug.add(m); }
  g.add(mug);
  g.userData.anim = { lever, cup, liq, stream, paddle };
  return g;
}

// ---------- POS terminal + cash drawer ----------
export function register(){
  // v7.4 – proper till: cash drawer with note + coin compartments, operator touchscreen on a swivel stand,
  // customer display on the back, card terminal in a cradle, receipt printer, change mat, tip jar
  const g = new THREE.Group();
  const body = mat('#23252b', { roughness: .45, metalness: .25 }).clone(), dark = black(), trim = mat('#3a3d45', { roughness: .4, metalness: .3 });
  if (plMap()){ body.map = plMap(); body.color.set('#e6e8f0'); }
  rbox(.46, .1, .42, .018, body, 0, .05, 0, g);                                                // drawer housing
  box(.44, .006, .4, trim, 0, .102, 0, g);
  box(.06, .012, .006, chrome(), .17, .06, .212, g);                                             // key lock plate
  cyl(.007, .007, .008, chrome(), 10, .17, .06, .214, g).rotation.x = Math.PI / 2;
  // drawer (closed z .16 → open .40), insides slide out with it
  const drawer = new THREE.Group(); drawer.position.set(0, .048, .16); drawer.userData.closed = .16; drawer.userData.open = .40; g.add(drawer);
  box(.43, .07, .018, trim, 0, 0, .05, drawer); box(.16, .014, .012, chrome(), 0, .012, .062, drawer);   // front + handle
  box(.42, .006, .3, mat('#0e0f12', { roughness: .8 }), 0, -.03, -.1, drawer);                            // tray floor
  for (const x of [-.21, .21]) box(.006, .05, .3, trim, x, -.006, -.1, drawer);
  const NOTE = { 5: '#9aa39f', 10: '#d1665a', 20: '#5f86c9', 50: '#e39a45' };
  [5, 10, 20, 50].forEach((v, i) => { const x = -.155 + i * .103;                                        // note compartments (back row)
    box(.004, .045, .15, trim, x + .05, -.008, -.17, drawer);
    for (let k = 0; k < 4; k++){ const n = box(.09, .003, .13, mat(NOTE[v], { roughness: .85 }), x, -.024 + k * .005, -.17 + k * .003, drawer); n.rotation.x = -.05; }
    const clip = box(.08, .006, .02, chrome(), x, .012, -.13, drawer); clip.rotation.x = .5; });
  const COIN = [['#c8783e', .0095], ['#c8783e', .011], ['#d8b040', .0115], ['#d8b040', .012], ['#d8b040', .013], ['#d8b040', .014], ['#cfd2d6', .0125], ['#cfd2d6', .0135]];
  COIN.forEach(([c, r], i) => { const x = -.18 + i * .051;                                              // coin cups (front row)
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.022, .02, .03, 14, 1, true), dark); cup.position.set(x, -.012, -.04); drawer.add(cup);
    for (let k = 0; k < 5; k++) cyl(r, r, .0025, mat(c, { metalness: .75, roughness: .3 }), 12, x + (Math.random() - .5) * .006, -.024 + k * .0028, -.04 + (Math.random() - .5) * .006, drawer); });
  // operator touchscreen on a swivel stand (faces +z = the person behind the till)
  cyl(.035, .045, .012, trim, 16, -.02, .11, -.08, g); cyl(.012, .012, .1, chrome(), 10, -.02, .16, -.08, g);
  const stand = new THREE.Group(); stand.position.set(-.02, .21, -.08); stand.rotation.x = -.38; g.add(stand);
  rbox(.32, .21, .022, .012, dark, 0, 0, 0, stand);
  const screenTex = canvasTex(384, 240, () => {}), cdTex = canvasTex(256, 96, () => {});
  const draw = (txt, sub) => {
    const c = screenTex.image.getContext('2d'); const idle = !txt || txt === '0,00 €';
    const gr = c.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#0b2a3a'); gr.addColorStop(1, '#05141c'); c.fillStyle = gr; c.fillRect(0, 0, 384, 240);
    c.fillStyle = '#e9b04a'; c.fillRect(0, 0, 384, 34); c.fillStyle = '#1a1206'; c.font = '800 19px Arial'; c.textAlign = 'left'; c.fillText('U HOŤÁKA · POKLADNA', 12, 24);
    c.textAlign = 'right'; c.font = '700 15px Arial'; const d = new Date(); c.fillText(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), 372, 23);
    c.textAlign = 'center';
    if (idle){ c.fillStyle = '#7fd8f5'; c.font = '700 30px Arial'; c.fillText('Dobrý den!', 192, 110); c.font = '600 18px Arial'; c.fillStyle = '#9fc6d4'; c.fillText('Guten Tag · Dzień dobry · Hello', 192, 145); }
    else { c.fillStyle = '#9fc6d4'; c.font = '700 16px Arial'; c.fillText(sub || 'K ZAPLACENÍ', 192, 82); c.fillStyle = '#8af0ff'; c.font = 'bold 62px monospace'; c.fillText(txt, 192, 150); }
    // touch buttons row
    [['HOTOVOST', '#3a9a5a'], ['KARTA', '#2b6fb0'], ['STORNO', '#8a2a2a']].forEach(([l, col], i) => { c.fillStyle = col; c.fillRect(12 + i * 124, 190, 114, 38); c.fillStyle = '#fff'; c.font = '800 15px Arial'; c.fillText(l, 69 + i * 124, 215); });
    screenTex.needsUpdate = true;
    const d2 = cdTex.image.getContext('2d'); d2.fillStyle = '#031006'; d2.fillRect(0, 0, 256, 96); d2.fillStyle = idle ? '#3cd87a' : '#7dffa8'; d2.textAlign = 'center';
    if (idle){ d2.font = '700 26px monospace'; d2.fillText('U HOTAKA', 128, 42); d2.font = '600 18px monospace'; d2.fillText('CHURROS · KAKAO', 128, 74); }
    else { d2.font = '600 16px monospace'; d2.fillText('ZU ZAHLEN / CELKEM', 128, 28); d2.font = 'bold 40px monospace'; d2.fillText(txt, 128, 76); }
    cdTex.needsUpdate = true;
  };
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.295, .185), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); scr.position.set(0, 0, .0115); stand.add(scr);
  // customer display on the back of the stand (faces −z = the customer)
  cyl(.008, .008, .2, chrome(), 8, -.02, .25, -.15, g);
  const cd = new THREE.Group(); cd.position.set(-.02, .37, -.155); cd.rotation.set(-.12, Math.PI, 0); g.add(cd);
  rbox(.23, .095, .024, .01, dark, 0, 0, 0, cd);
  const cdm = new THREE.Mesh(new THREE.PlaneGeometry(.21, .079), new THREE.MeshBasicMaterial({ map: cdTex, toneMapped: false })); cdm.position.z = .0125; cd.add(cdm);
  draw('');
  // card terminal in its cradle (right front)
  const ct = new THREE.Group(); ct.position.set(.19, .12, .12); ct.rotation.x = -.5; g.add(ct);
  rbox(.075, .14, .03, .01, dark, 0, 0, 0, ct); box(.085, .02, .04, trim, 0, -.07, -.004, ct);
  const ctTex = canvasTex(128, 96, () => {});
  const ctDraw = st => { const c = ctTex.image.getContext('2d'); c.fillStyle = st === 'ok' ? '#0b3a1c' : '#0a1e2c'; c.fillRect(0, 0, 128, 96); c.textAlign = 'center'; c.fillStyle = '#fff';
    if (st === 'ok'){ c.fillStyle = '#5cf08a'; c.font = 'bold 44px Arial'; c.fillText('✓', 64, 52); c.font = '700 15px Arial'; c.fillText('SCHVÁLENO', 64, 82); }
    else if (st === 'read' || st === 'proc'){ c.fillStyle = '#7fd8f5'; c.font = '700 14px Arial'; c.fillText(st === 'read' ? 'ČTENÍ KARTY' : 'ZPRACOVÁNÍ…', 64, 84); c.lineWidth = 6;
      if (st === 'read'){ c.fillStyle = '#3cff8a'; for (let i = 0; i < 4; i++){ c.beginPath(); c.arc(31 + i * 22, 40, 7, 0, 7); c.fill(); } }
      else { c.strokeStyle = 'rgba(127,216,245,.25)'; c.beginPath(); c.arc(64, 42, 20, 0, 7); c.stroke(); c.strokeStyle = '#7fd8f5'; c.beginPath(); c.arc(64, 42, 20, -1.6, 0); c.stroke(); } }
    else if (st && st !== 'idle'){ c.font = '700 14px Arial'; c.fillText('PŘILOŽTE KARTU', 64, 22); c.strokeStyle = '#7fd8f5'; c.lineWidth = 4; for (let i = 0; i < 3; i++){ c.beginPath(); c.arc(50, 60, 10 + i * 9, -.8, .8); c.stroke(); } c.font = 'bold 18px monospace'; c.fillText(st, 64, 92); }
    else { c.fillStyle = '#7fd8f5'; c.font = '700 16px Arial'; c.fillText('KARTY · NFC', 64, 40); c.font = '600 12px Arial'; c.fillText('Visa · Mastercard', 64, 64); }
    ctTex.needsUpdate = true; };
  ctDraw('idle');
  const cts = new THREE.Mesh(new THREE.PlaneGeometry(.06, .045), new THREE.MeshBasicMaterial({ map: ctTex, toneMapped: false })); cts.position.set(0, .035, .0155); ct.add(cts);
  for (let i = 0; i < 12; i++) box(.014, .009, .004, mat(i === 9 ? '#c83030' : i === 11 ? '#30a050' : '#c8ccd2'), -.02 + (i % 3) * .02, -.005 - Math.floor(i / 3) * .014, .016, ct);
  const ctLed = new THREE.Mesh(new THREE.PlaneGeometry(.012, .004), new THREE.MeshBasicMaterial({ color: '#3cff8a', toneMapped: false })); ctLed.position.set(0, .066, .0155); ctLed.visible = false; ct.add(ctLed);
  // receipt printer with a paper roll
  rbox(.11, .075, .12, .012, mat('#d8d8dc', { roughness: .5 }), -.2, .1 + .0375, .1, g);
  box(.08, .004, .012, black(), -.2, .177, .07, g);
  const roll = cyl(.03, .03, .07, mat('#fbfbf7', { roughness: .9 }), 14, -.2, .145, .12, g); roll.rotation.z = Math.PI / 2;
  const paper = new THREE.Group(); paper.position.set(-.2, .176, .07); paper.rotation.x = -.2; g.add(paper);
  const rcTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#333'; c.font = '700 9px monospace'; c.fillText('U HOTAKA', 8, 14); for (let i = 0; i < 7; i++) c.fillRect(6, 24 + i * 12, 20 + Math.random() * 30, 3); c.fillRect(6, 112, 52, 4); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(.06, .1), new THREE.MeshStandardMaterial({ map: rcTex, roughness: .9, side: THREE.DoubleSide })); pm.position.y = .05; paper.add(pm); paper.scale.y = .15;
  // rubber change mat in front of the customer + tip jar
  const cm = new THREE.Mesh(new THREE.CircleGeometry(.07, 24), mat('#2a5a3a', { roughness: .95 })); cm.rotation.x = -Math.PI / 2; cm.position.set(.12, .002, -.27); g.add(cm);
  plate(g, '€', .03, .03, .12, .003, -.27, 0, '#2a5a3a', '#e8f0e0').rotation.x = -Math.PI / 2;
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .046, .13, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .3, roughness: .05, depthWrite: false, side: THREE.DoubleSide }));
  jar.position.set(-.2, .065, -.2); g.add(jar);
  for (let i = 0; i < 12; i++) cyl(.012, .012, .003, mat(i % 3 ? '#d8b040' : '#cfd2d6', { metalness: .8, roughness: .3 }), 8, -.2 + (Math.random() - .5) * .06, .005 + i * .004, -.2 + (Math.random() - .5) * .05, g);
  const tipNote = box(.05, .003, .08, mat(NOTE[5], { roughness: .85 }), -.2, .05, -.2, g); tipNote.rotation.set(.3, .4, 1.2);
  plate(g, 'TRINKGELD ♥', .1, .03, -.2, .07, -.248, Math.PI, '#c8202f', '#fff');
  g.userData.anim = { setText: draw, drawer, paper, setCard: st => { ctDraw(st); ctLed.visible = st === 'ok'; } };
  return g;
}
