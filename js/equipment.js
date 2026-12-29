// Stall equipment. v11: every machine comes from Blender (assets/models/kitchen.glb, tools/blender/kitchen.py); this file dresses it
// in the shared materials and adds the live parts (screens, oil, flames, liquids). Moving parts are exposed in userData.anim.
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, cyl, mergeLocal } from './world.js';
import { modelPart } from './models.js';
import { dress, PM, sauceMat, contact, ENV } from './mats.js';
import { Stream, Sprinkle, SAUCE, paperCone, pfGeo, krapfenGeo, stickGeo, doughMat, fryCol } from './food.js';
export { mergeLocal, paperCone };

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const plate = (g, text, w, h, x, y, z, ry = 0, bg = '#1a1a1a', fg = '#eee') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: T.labelTexture(text, bg, fg, 256, Math.max(16, Math.round(256 * h / w)), `800 ${Math.max(12, Math.round(Math.min(40, 256 * h / w * .62)))}px Arial`), roughness: .6 })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
// one station out of kitchen.glb: { g: group, get(name) }
function station(name){ const g = new THREE.Group(), r = modelPart('kitchen', name); if (r) g.add(dress(r)); else console.warn('kitchen model missing', name); return { g, get: n => r?.getObjectByName(n) || g.add(new THREE.Group()).children.at(-1) }; }
const PUFF = () => canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });

// star-shaped (ridged) churros profile along the y axis
export function starGeo(r = .013, len = 1, hs = 1){
  const g = new THREE.CylinderGeometry(r, r, len, 32, hs); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z); if (l < 1e-5) continue; const k = .72 + .3 * Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 4)), .8); p.setX(i, x * k); p.setZ(i, z * k); }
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
// kitchen scissors: blades point to -z, the halves open in the y-z plane
export function scissors(){ const { g, get } = station('Scissors'); g.userData.anim = { a: get('ScisA'), b: get('ScisB') }; return g; }

// ---------- churros press ----------
export function churrosPress(){ const { g, get } = station('Press'); contact(g, 0, 0, .01, .34, .3); g.userData.anim = { rack: get('Rack'), crank: get('Crank'), lever: new THREE.Group() }; return g; }

// ---------- deep fryer ----------
export function fryer(){
  const { g, get } = station('Fryer'), K = PM('BlackPlastic'); contact(g, 0, 0, 0, .66, .52);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(.584, .444, 24, 18), new THREE.MeshStandardMaterial({ color: '#b5761a', roughness: .05, envMap: ENV.inside, envMapIntensity: 1.1, emissive: '#5a3404', emissiveIntensity: .35 }));
  oil.material.userData.envI = 1.1; oil.rotation.x = -Math.PI / 2; oil.position.y = .24; g.add(oil);
  plate(g, '⚠ HEISS · 180 °C', .24, .026, 0, .415, -.2525, 0, '#a81c28', '#fff');
  const scr = canvasTex(128, 64, () => {});
  const setTemp = (t, on) => { const c = scr.image.getContext('2d'); c.fillStyle = '#0c0606'; c.fillRect(0, 0, 128, 64); c.textAlign = 'center'; c.font = 'bold 42px monospace'; c.fillStyle = on ? (t >= 175 ? '#5aff7a' : '#ff6a2a') : '#3a1a14'; c.fillText(on ? Math.round(t) + '°' : '---', 64, 47); scr.needsUpdate = true; };
  setTemp(20, false);
  const F = .2566, sm = new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); sm.position.set(.02, .165, F + .0008); g.add(sm);
  const box = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  box(.044, .056, .006, K, -.16, .167, F + .002, g);
  const sw = new THREE.Group(); sw.position.set(-.16, .167, F + .005); g.add(sw); const swM = new THREE.MeshStandardMaterial({ color: '#c01c26', emissive: '#ff3020', emissiveIntensity: 0, roughness: .35 }); box(.03, .042, .012, swM, 0, 0, .002, sw); box(.014, .0035, .001, PM('White'), 0, .012, .0085, sw);
  plate(g, 'POWER', .05, .012, -.16, .131, F + .0006, 0, '#1d1f24', '#ddd');
  const lampM = new THREE.MeshBasicMaterial({ color: '#2a0a08', toneMapped: false }), lamp = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), lampM); lamp.position.set(-.085, .167, F); g.add(lamp);
  const knob = new THREE.Group(); knob.position.set(.16, .167, F); g.add(knob); const k1 = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .02, 28), K); k1.rotation.x = Math.PI / 2; k1.position.z = .01; knob.add(k1); box(.004, .016, .0015, PM('White'), 0, .012, .0205, knob);
  for (let i = 0; i < 7; i++){ const a = -2.2 + i * (4.4 / 6); box(.002, .007, .001, PM('White'), .16 + Math.sin(a) * .036, .167 + Math.cos(a) * .036, F + .0005, g).rotation.z = -a; }
  plate(g, 'TEMP', .04, .011, .16, .1215, F + .0006, 0, '#1d1f24', '#ddd');
  const basket = get('Basket'), spiral = new THREE.Group(); spiral.position.set(0, -.042, .02); basket.add(spiral);
  const dough = doughMat('#f4dca0', false);
  for (let i = 0; i < 6; i++){ const s = new THREE.Mesh(stickGeo(.24, i % 3), dough); s.position.set((i % 2 - .5) * .02, 0, (i - 2.5) * .036); s.rotation.y = Math.sin(i * 5) * .08; s.castShadow = true; spiral.add(s); }
  spiral.visible = false;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(.0055, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffe9b0', roughness: .08, envMap: ENV.inside, transparent: true, opacity: .55, depthWrite: false }), 90); bub.frustumCulled = false; g.add(bub); bub.visible = false;
  g.userData.anim = { spiral, dough, bub, oil, basket, sw, swM, knob, lampM, setTemp }; return g;
}

// ---------- sugar tray ----------
export const KR_SPOT = new THREE.Vector3(0, 0, .222);   // where the fritters stand while they are dusted
export function sugarTray(){
  const { g, get } = station('Sugar'); contact(g, 0, 0, 0, .43, .31); contact(g, -.29, 0, .06, .07, .07); contact(g, .12, .072, -.06, .12, .05);
  const roller = new THREE.Group(); roller.position.set(0, .083, 0); roller.visible = false; g.add(roller); const rm = doughMat('#f0b064', true);   // 3 portions of 3 sticks lying in the sugar
  for (let i = 0; i < 9; i++){ const s = new THREE.Mesh(stickGeo(.22, i % 3), rm); s.position.set((i % 2 - .5) * .02, 0, -.1 + i * .025); roller.add(s); }
  const sprinkle = new Sprinkle(g, 90, .0011); sprinkle.mesh.material.color.set('#f6dcb4'); const dust = sprinkle.mesh;
  g.userData.anim = { shaker: get('Shaker'), scoop: get('Scoop'), roller, dust }; g.userData.sprinkle = sprinkle; return g;
}

// a jug with its liquid inside; userData.spout = where it pours from
function fillJug(j, c, r = .0335){ const m = sauceMat(c), b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .97, .056, 28, 1, true), m); b.position.y = .034; const top = new THREE.Mesh(new THREE.CircleGeometry(r, 28), m); top.rotation.x = -Math.PI / 2; top.position.y = .0625; j.add(b, top); j.userData.rest = j.position.clone(); j.userData.spout = new THREE.Vector3(-.05, .0905, 0); return j; }

// ---------- cones + dips ----------
export const CONE_SPOT = new THREE.Vector3(-.05, .009, .13), BOAT_SPOT = new THREE.Vector3(0, .0165, .11);
export function coneDipStation(){
  const { g, get } = station('Cone'); contact(g, -.185, 0, -.07, .34, .11); contact(g, .135, 0, -.045, .34, .25); contact(g, -.05, 0, .13, .1, .1);
  const cones = new THREE.Group(); g.add(cones);
  for (let i = 0; i < 9; i++){ const c = paperCone(); c.position.set(-.29 + Math.floor(i / 3) * .105, .012 + (i % 3) * .021, -.07); c.rotation.y = i * 2.1; cones.add(c); }
  const N = ['SCHOKO', 'WEISS', 'NUTELLA', 'OREO', 'KARAMELL'], jugs = ['cokolada', 'bila', 'nutella', 'oreo', 'karamel'].map((k, i) => { const j = fillJug(get('Dip' + i), SAUCE[k]); contact(g, j.position.x, .006, j.position.z, .08, .075);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(.0379, .0377, .0165, 20, 1, true, -.62, 1.24), new THREE.MeshStandardMaterial({ map: T.labelTexture(N[i], '#a81c28', '#fff4e0', 192, 68, '900 34px Nunito, Arial'), roughness: .5 })); l.position.y = .0265; j.add(l); return j; });
  g.userData.anim = { cones, jugs, spoons: new THREE.Group() }; g.userData.stream = new Stream(g, '#3a190b'); g.userData.sprinkle = new Sprinkle(g, 70, .0022); return g;
}

// ---------- poffertjes pan ----------
// hole layout shared with the game (pour / flip sweeps): [x, z, portion]
export const PAN_HOLES = (() => { const a = []; for (let s = 0; s < 3; s++) for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) a.push([(s - 1) * .165 + (c - 1) * .041, -.105 + r * .07, s]); return a; })();
export const BOAT_POS = [[-.43, -.12], [-.43, 0], [-.43, .12]];
export function poffertjesPan(){
  const { g, get } = station('Pan'); contact(g, 0, 0, 0, .61, .45); contact(g, -.43, 0, 0, .13, .4); contact(g, .36, 0, .13, .1, .1); contact(g, .05, 0, .28, .2, .03);
  const knobs = { children: [0, 1, 2].map(i => get('Knob' + i)) }, bottle = get('Jug'), fork = get('Fork'), m = new THREE.Matrix4(), tint = new THREE.Color();
  const flames = new THREE.Group(); flames.position.y = .114; flames.visible = false; g.add(flames);
  const fm = new THREE.InstancedMesh(new THREE.ConeGeometry(.0065, .024, 7, 1, true), new THREE.MeshBasicMaterial({ color: '#4aa0ff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 34);
  { let k = 0; for (const z of [-.205, .205]) for (let i = 0; i < 14; i++){ m.makeTranslation(-.26 + i * .04, .012, z); fm.setMatrixAt(k++, m); } for (const x of [-.283, .283]) for (const z of [-.1, 0, .1]){ m.makeTranslation(x, .012, z); fm.setMatrixAt(k++, m); } } flames.add(fm);
  const N = PAN_HOLES.length, balls = new THREE.InstancedMesh(pfGeo(.019, .0125), new THREE.MeshStandardMaterial({ color: '#f6e2b0', roughness: .5, vertexColors: true, map: T.photo('dough', [1, 1]) }), N);
  PAN_HOLES.forEach(([x, z], k) => { m.makeScale(1, .6, 1).setPosition(x, .167, z); balls.setMatrixAt(k, m); tint.setHSL(.09 + Math.random() * .02, .25, .88 + Math.random() * .12); balls.setColorAt(k, tint); }); balls.instanceColor.needsUpdate = true; balls.frustumCulled = false; g.add(balls); balls.visible = false;
  const steam = new THREE.Group(), puff = PUFF(); g.add(steam); steam.visible = false;
  for (let i = 0; i < 9; i++){ const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false })); w.scale.set(.09, .09, 1); w.userData = { x: -.22 + (i % 5) * .11, z: (i % 3 - 1) * .09, ph: i / 9 }; steam.add(w); }
  const stream = new Stream(g, '#f0d594', { r: .0046, coil: .0025 }), boatBalls = new THREE.InstancedMesh(pfGeo(), new THREE.MeshStandardMaterial({ color: '#f0b868', roughness: .6, vertexColors: true, map: T.photo('dough', [1, 1]) }), 36);
  { let k = 0; BOAT_POS.forEach(([bx, bz]) => { for (let i = 0; i < 12; i++){ const l = i < 6 ? 0 : i < 10 ? 1 : 2, x = l === 0 ? (i % 3 - 1) * .0255 : l === 1 ? ((i - 6) % 2 - .5) * .029 : (i - 10.5) * .026, z = l === 0 ? (i < 3 ? -1 : 1) * .0125 : l === 1 ? (i < 8 ? -1 : 1) * .012 : 0;
    m.makeScale(.86, .95, .86).setPosition(bx + x, .036 + l * .011, bz + z); boatBalls.setMatrixAt(k, m); tint.setHSL(.08, .3, .85 + Math.random() * .15); boatBalls.setColorAt(k++, tint); } }); }
  boatBalls.instanceColor.needsUpdate = true; boatBalls.count = 0; boatBalls.frustumCulled = false; g.add(boatBalls);
  g.userData.anim = { balls, flames, knobs, bottle, pstream: stream.mesh, fork, steam, boatBalls, holes: PAN_HOLES }; g.userData.stream = stream; return g;
}

// ---------- toppings for the poffertjes ----------
export function toppingStation(){
  const { g, get } = station('Topping'); contact(g, .03, 0, -.08, .36, .12); contact(g, 0, 0, .11, .17, .13);
  const jugs = [fillJug(get('Top0'), SAUCE.nutella), fillJug(get('Top1'), SAUCE.jahody), get('Top2')]; jugs[2].userData.rest = jugs[2].position.clone();
  ['NUTELLA', 'ERDBEER', 'ZUCKER'].forEach((n, i) => { contact(g, jugs[i].position.x, .006, jugs[i].position.z, .08, .075); const l = new THREE.Mesh(new THREE.CylinderGeometry(i < 2 ? .0379 : .0371, i < 2 ? .0377 : .0371, .0165, 20, 1, true, -.62, 1.24), new THREE.MeshStandardMaterial({ map: T.labelTexture(n, i < 2 ? '#a81c28' : '#f0e6d0', i < 2 ? '#fff4e0' : '#7a1f14', 192, 68, '900 34px Nunito, Arial'), roughness: .5 })); l.position.y = i < 2 ? .0265 : .028; jugs[i].add(l); });
  g.userData.anim = { jugs, spoons: new THREE.Group() }; g.userData.stream = new Stream(g, '#5a2c12', { r: .0036 }); g.userData.sprinkle = new Sprinkle(g, 130, .00075); return g;
}

// ---------- apfelkrapfen display ----------
export function krapfenDisplay(){
  const { g, get } = station('Display'); contact(g, 0, 0, 0, .62, .42);
  plate(g, 'APFELKRAPFEN', .31, .052, 0, .595, .1078, 0, '#8a1822', '#ffe9b0');
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(.56, .36), new THREE.MeshBasicMaterial({ color: '#ff9040', transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false })); heat.rotation.x = Math.PI / 2; heat.position.y = .5; g.add(heat);
  const kr = new THREE.InstancedMesh(krapfenGeo(), doughMat('#f6b878', false), 16), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < 16; i++){ const s = 1.02 + (i * 7 % 5) * .02; m.makeRotationY(i * 2.3).scale(new THREE.Vector3(s, s, s)).setPosition(-.21 + (i % 4) * .14, (i < 8 ? .054 : .2967) + .0245 * s, (Math.floor(i / 4) % 2 ? .08 : -.08) + (i % 2) * .012); kr.setMatrixAt(i, m); kr.setColorAt(i, c.setHSL(.08, .15, .86 + (i * 3 % 7) * .02)); }
  kr.frustumCulled = false; g.add(kr); g.userData.anim = { kr, door: get('Door') }; return g;
}

// ---------- hot chocolate ----------
export function cocoaPot(){
  const { g, get } = station('Kakao'); contact(g, 0, 0, -.015, .25, .27); contact(g, 0, 0, .185, .15, .13); contact(g, -.25, 0, 0, .2, .2);
  plate(g, 'HEISSE SCHOKOLADE', .155, .024, 0, .1, .1252, 0, '#1d1f24', '#ffd9a0');
  const cup = new THREE.Group(); cup.position.set(0, .0196, .152); cup.visible = false; g.add(cup); const cm = modelPart('kitchen', 'Mug'); if (cm){ cm.rotation.y = -.6; cup.add(dress(cm)); }
  const lg = new THREE.CircleGeometry(.0355, 40); { const ring = new THREE.RingGeometry(.0001, .0355, 36, 9); lg.copy(ring); }
  const liq = new THREE.Mesh(lg, sauceMat('#4a2210')); liq.rotation.x = -Math.PI / 2; liq.position.y = .01; cup.add(liq);
  const stream = new Stream(g, '#4a2210', { r: .0048, coil: .003, push: .5 });
  g.userData.anim = { lever: get('Lever'), cup, liq, stream: stream.mesh, paddle: get('Paddle') }; g.userData.stream = stream; return g;
}

// ---------- till: cash drawer, touchscreen, customer display, card terminal, receipt printer ----------
export function register(){
  const { g, get } = station('Till'); contact(g, 0, 0, 0, .46, .42); const drawer = get('Drawer'), chrome = PM('Chrome');
  drawer.userData.closed = drawer.position.z; drawer.userData.open = drawer.position.z + .24;
  const NOTE = { 5: '#9aa39f', 10: '#d1665a', 20: '#5f86c9', 50: '#e39a45' }, oz = -drawer.position.z, oy = -drawer.position.y, put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y + oy, z + oz); drawer.add(o); return o; };
  [5, 10, 20, 50].forEach((v, i) => { const x = -.1545 + i * .103, ng = new THREE.BoxGeometry(.082, .0016, .145); for (let k = 0; k < 5; k++) put(ng, mat(NOTE[v], { roughness: .85 }), x + (k % 2) * .001, .0196 + k * .0017, -.07 + (k % 3) * .001); const clip = put(new THREE.BoxGeometry(.06, .002, .05), chrome, x, .0288, -.1); clip.rotation.x = .02; });
  [['#b8703c', .0095], ['#b8703c', .0105], ['#d0a83c', .0115], ['#d0a83c', .012], ['#d0a83c', .013], ['#d0a83c', .014], ['#cfd2d6', .0125], ['#cfd2d6', .0135]].forEach(([c, r], i) => { const x = -.1785 + i * .051, cg = new THREE.CylinderGeometry(r, r, .0022, 20), cmt = mat(c, { metalness: .9, roughness: .28, envMap: ENV.inside });
    for (let k = 0; k < 9; k++) put(cg, cmt, x + (k % 2 - .5) * .012, .0196 + (k >> 1) * .0023, .1 + (k % 3) * .02); });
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
  const stand = new THREE.Group(); stand.position.set(-.02, .235, -.075); stand.rotation.x = -.38; g.add(stand);
  const glow = (w, h, map, z, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false })); m.position.z = z; p.add(m); return m; };
  glow(.306, .197, screenTex, .0086, stand);
  const cd = new THREE.Group(); cd.position.set(-.02, .385, -.155); cd.rotation.set(-.12, Math.PI, 0); g.add(cd); glow(.214, .08, cdTex, .0117, cd); draw('');
  const ct = new THREE.Group(); ct.position.set(.19, .157, .1); ct.rotation.x = -1.186; g.add(ct);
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
  glow(.064, .05, ctTex, .0106, ct).position.y = .036;
  const kb = new THREE.BoxGeometry(.0145, .0095, .003); for (let i = 0; i < 12; i++){ const b = new THREE.Mesh(kb, mat(i === 9 ? '#b82a2a' : i === 11 ? '#2a8a46' : '#c8ccd2', { roughness: .5 })); b.position.set(-.02 + (i % 3) * .02, -.005 - Math.floor(i / 3) * .0145, .0108); ct.add(b); }
  const ctLed = new THREE.Mesh(new THREE.PlaneGeometry(.012, .004), new THREE.MeshBasicMaterial({ color: '#3cff8a', toneMapped: false })); ctLed.position.set(0, .067, .0106); ctLed.visible = false; ct.add(ctLed);
  const rcTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#333'; c.font = '700 9px monospace'; c.fillText('U HOTAKA', 8, 14); for (let i = 0; i < 7; i++) c.fillRect(6, 24 + i * 12, 20 + Math.random() * 30, 3); c.fillRect(6, 112, 52, 4); });
  const paper = new THREE.Group(); paper.position.set(-.17, .1795, .085); paper.rotation.x = -.2; g.add(paper);
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(.06, .1), new THREE.MeshStandardMaterial({ map: rcTex, roughness: .9, side: THREE.DoubleSide })); pm.position.y = .05; paper.add(pm); paper.scale.y = .15;
  g.userData.anim = { setText: draw, drawer, paper, setCard: st => { ctDraw(st); ctLed.visible = st === 'ok'; } };
  return g;
}
