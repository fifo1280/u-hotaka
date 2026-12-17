// The "U Hoťáka" churros stall – modelled after the reference photo
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, banner } from './world.js';

const steel = () => mat('#cfd3d8', { metalness: .85, roughness: .28 });
const chrome = () => mat('#e8ecf0', { metalness: 1, roughness: .12 });
const black = () => mat('#151515', { roughness: .5 });

// ---------- Churrera press (like the ggmgastro machine on the photo) ----------
function churrosPress(){
  const g = new THREE.Group();
  const S = steel(), C = chrome(), K = black();
  // U-shaped polished base
  const base = new THREE.Mesh(new THREE.TorusGeometry(.11, .028, 10, 24, Math.PI), C); base.rotation.x = -Math.PI / 2; base.rotation.z = Math.PI; base.position.set(0, .03, .02); g.add(base);
  for (const x of [-.11, .11]){ const leg = cyl(.028, .028, .14, C, 10, x, .03, .09, g); leg.rotation.x = Math.PI / 2; cyl(.02, .02, .012, K, 8, x, .006, .15, g); }
  // two columns
  cyl(.013, .013, .62, C, 8, -.075, .34, -.04, g); cyl(.013, .013, .62, C, 8, .075, .34, -.04, g);
  // tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(.072, .072, .26, 24, 1, true), S); tank.position.set(0, .34, .02); tank.castShadow = true; g.add(tank);
  cyl(.074, .074, .012, C, 24, 0, .47, .02, g);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.06, .016), new THREE.MeshBasicMaterial({ map: T.labelTexture('ggmgastro', '#1a1a1a', '#e8e8e8', 256, 64, '700 30px Arial') })); label.position.set(0, .4, .093); g.add(label);
  box(.2, .025, .04, S, 0, .21, .02, g); // clamp ring
  // side handle
  const hh = new THREE.Mesh(new THREE.TorusGeometry(.04, .006, 6, 12, Math.PI), C); hh.position.set(.1, .38, .02); hh.rotation.z = -Math.PI / 2; g.add(hh);
  // elbow + star nozzle
  const elbow = new THREE.Mesh(new THREE.TorusGeometry(.04, .025, 10, 16, Math.PI / 2), C); elbow.position.set(0, .19, .06); elbow.rotation.y = Math.PI / 2; g.add(elbow);
  const nozzle = cyl(.032, .032, .035, C, 12, 0, .15, .105, g); nozzle.rotation.x = Math.PI / 2;
  const star = new THREE.Mesh(new THREE.CircleGeometry(.025, 8), K); star.position.set(0, .15, .124); g.add(star);
  // white plunger disc
  cyl(.07, .07, .02, mat('#f4efe6', { roughness: .6 }), 24, 0, .52, .02, g);
  // gear head
  rbox(.13, .08, .08, .01, S, 0, .66, -.02, g);
  // toothed rack (moves with the lever)
  const rack = new THREE.Group(); rack.position.set(0, .66, -.02); g.add(rack);
  box(.026, .55, .026, C, 0, .22, 0, rack);
  for (let i = 0; i < 20; i++) box(.03, .008, .02, S, 0, -.03 + i * .026, .012, rack);
  // levers with black handles
  const lever = new THREE.Group(); lever.position.set(.07, .66, -.02); g.add(lever);
  const arm = cyl(.009, .009, .32, C, 8, .14, .07, 0, lever); arm.rotation.z = -1.15;
  const grip = cyl(.016, .016, .07, K, 10, .29, .135, 0, lever); grip.rotation.z = -1.15;
  const lever2 = cyl(.009, .009, .16, C, 8, -.13, .66, -.02, g); lever2.rotation.z = Math.PI / 2;
  const grip2 = cyl(.016, .016, .07, K, 10, -.23, .66, -.02, g); grip2.rotation.z = Math.PI / 2;
  const grip3 = cyl(.012, .012, .05, K, 8, -.02, .73, -.08, g); grip3.rotation.x = -.6;
  const crank = new THREE.Group(); crank.position.set(-.1, .66, -.02); g.add(crank);
  const disc = cyl(.085, .085, .018, C, 20, 0, 0, 0, crank); disc.rotation.z = Math.PI / 2;
  for (let i = 0; i < 3; i++){ const sp = box(.012, .16, .012, S, -.01, 0, 0, crank); sp.rotation.x = i * Math.PI / 3; }
  const arm2 = box(.02, .02, .17, C, -.03, 0, .0, crank); arm2.position.set(-.03, .0, 0); arm2.rotation.x = 0;
  const knob = cyl(.018, .018, .09, K, 12, -.075, .085, 0, crank); knob.rotation.z = Math.PI / 2;
  const stem = cyl(.01, .01, .1, C, 8, -.04, .085, 0, crank); stem.rotation.z = Math.PI / 2;
  g.userData.anim = { rack, lever, crank };
  return g;
}

function fryer(){
  const g = new THREE.Group(); const S = steel();
  rbox(.62, .26, .5, .02, S, 0, .13, 0, g);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(.52, .38), new THREE.MeshStandardMaterial({ color: '#c88a1a', roughness: .08, metalness: .3, emissive: '#3a2000' }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = .262; g.add(oil);
  box(.62, .08, .06, S, 0, .3, -.24, g); // backsplash
  // control knobs
  for (const x of [-.18, .18]) cyl(.022, .022, .02, black(), 12, x, .2, .255, g).rotation.x = Math.PI / 2;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.01, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); lamp.position.set(0, .2, .256); g.add(lamp);
  // basket handle
  const handle = cyl(.01, .01, .3, chrome(), 6, 0, .33, .25, g); handle.rotation.x = 1.1;
  // churros spiral in oil (hidden until frying)
  const spiral = new THREE.Group(); spiral.position.y = .27; g.add(spiral);
  const pts = []; for (let i = 0; i < 60; i++){ const a = i * .32, r = .02 + i * .0032; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const dough = new THREE.MeshStandardMaterial({ color: '#f4dca0', roughness: .6 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .013, 8), dough); tube.castShadow = true; spiral.add(tube);
  spiral.visible = false;
  // bubbles
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(.006, 6, 4), new THREE.MeshStandardMaterial({ color: '#fff0c0', roughness: .1, transparent: true, opacity: .7 }), 40);
  g.add(bub); bub.visible = false;
  g.userData.anim = { spiral, dough, bub, oil };
  return g;
}

function sugarTray(){
  const g = new THREE.Group();
  rbox(.42, .07, .3, .01, steel(), 0, .035, 0, g);
  const sugar = new THREE.Mesh(new THREE.PlaneGeometry(.38, .26, 16, 12), new THREE.MeshStandardMaterial({ color: '#f6eee0', roughness: 1 }));
  const p = sugar.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.random() * .008);
  sugar.geometry.computeVertexNormals(); sugar.rotation.x = -Math.PI / 2; sugar.position.y = .065; g.add(sugar);
  const cin = new THREE.Mesh(new THREE.CircleGeometry(.05, 12), new THREE.MeshStandardMaterial({ color: '#a8642a', roughness: 1 })); cin.rotation.x = -Math.PI / 2; cin.position.set(.1, .074, .04); g.add(cin);
  // shaker
  cyl(.03, .03, .12, steel(), 12, -.16, .13, .1, g); cyl(.032, .025, .03, chrome(), 12, -.16, .2, .1, g);
  return g;
}

export function paperCone(){
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(.05, .18, 16, 1, true); geo.rotateX(Math.PI);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: T.labelTexture('U HOŤÁKA', '#f7f1e3', '#c8202f', 256, 64, '700 30px Fredoka, Arial'), side: THREE.DoubleSide, roughness: .9 }));
  m.position.y = .09; g.add(m); return g;
}

function coneDipStation(){
  const g = new THREE.Group();
  // cone holder rack with stack of paper cones
  rbox(.28, .04, .16, .01, mat('#3a2418'), -.18, .02, 0, g);
  for (let i = 0; i < 5; i++){ const c = paperCone(); c.position.set(-.28 + i * .05, .02, 0); c.rotation.x = .1; g.add(c); }
  // dip pots
  const dips = [['#3a1a0a', 'čokoláda'], ['#f2e6c8', 'bílá'], ['#5a2e12', 'nutella'], ['#2a2a2a', 'oreo'], ['#c87a20', 'karamel']];
  dips.forEach(([c], i) => {
    const x = .02 + (i % 3) * .1, z = i < 3 ? -.05 : .07, xx = i < 3 ? x : x + .05;
    cyl(.04, .035, .07, chrome(), 16, xx, .035, z, g);
    const top = new THREE.Mesh(new THREE.CircleGeometry(.036, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .25 })); top.rotation.x = -Math.PI / 2; top.position.set(xx, .066, z); g.add(top);
    if (i === 3) for (let k = 0; k < 6; k++){ const cr = new THREE.Mesh(new THREE.BoxGeometry(.008, .004, .008), mat('#f4f4f4')); cr.position.set(xx + (Math.random() - .5) * .05, .07, z + (Math.random() - .5) * .05); g.add(cr); }
  });
  return g;
}

function poffertjesPan(){
  const g = new THREE.Group();
  rbox(.56, .12, .42, .02, steel(), 0, .06, 0, g);
  const iron = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: .45, metalness: .6 });
  box(.5, .03, .36, iron, 0, .135, 0, g);
  const holes = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#0a0a0a', { roughness: .4, metalness: .5 }), 35);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.021, 10, 8), new THREE.MeshStandardMaterial({ color: '#f2d690', roughness: .7 }), 35);
  const m = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++){ m.makeTranslation(-.18 + c * .06, .152, -.12 + r * .06); holes.setMatrixAt(k, m); m.makeScale(1, .55, 1).setPosition(-.18 + c * .06, .152, -.12 + r * .06); balls.setMatrixAt(k++, m); }
  g.add(holes); g.add(balls); balls.visible = false;
  // batter dispenser bottle
  cyl(.04, .04, .18, mat('#f8f4ea', { roughness: .4, transparent: true, opacity: .85 }), 12, .33, .09, .1, g);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.02, .06, 8), mat('#c8202f')); tip.position.set(.33, .21, .1); g.add(tip);
  g.userData.anim = { balls };
  return g;
}

function krapfenDisplay(){
  const g = new THREE.Group();
  box(.6, .06, .42, steel(), 0, .03, 0, g);
  const glass = new THREE.MeshStandardMaterial({ color: '#dfefff', roughness: .05, metalness: .2, transparent: true, opacity: .22, depthWrite: false });
  box(.58, .45, .01, glass, 0, .3, .2, g); box(.01, .45, .4, glass, -.29, .3, 0, g); box(.01, .45, .4, glass, .29, .3, 0, g);
  box(.6, .05, .42, steel(), 0, .55, 0, g);
  box(.56, .01, .38, chrome(), 0, .28, 0, g); // shelf
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: '#ff9040', transparent: true, opacity: .25, blending: THREE.AdditiveBlending }));
  heat.rotation.x = Math.PI / 2; heat.position.y = .52; g.add(heat);
    const kg = new THREE.SphereGeometry(.045, 12, 8); kg.scale(1, .6, 1);
  const km = new THREE.MeshStandardMaterial({ color: '#c8822e', roughness: .6 });
  const kr = new THREE.InstancedMesh(kg, km, 16); const m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++){ m.makeRotationY(Math.random() * 3).setPosition(-.21 + (i % 8) * .06, i < 8 ? .09 : .31, -.06 + (i % 2) * .1); kr.setMatrixAt(i, m); }
  g.add(kr); g.userData.anim = { kr };
  return g;
}

function cocoaPot(){
  const g = new THREE.Group();
  cyl(.13, .13, .36, steel(), 20, 0, .18, 0, g); cyl(.135, .135, .03, chrome(), 20, 0, .37, 0, g);
  const tap = cyl(.012, .012, .08, black(), 8, 0, .06, .15, g); tap.rotation.x = Math.PI / 2;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.18, .05), new THREE.MeshBasicMaterial({ map: T.labelTexture('Heiße Schoko', '#3a1a0a', '#fff', 256, 64, '700 30px Fredoka') })); sign.position.set(0, .26, .133); g.add(sign);
  for (let i = 0; i < 4; i++) cyl(.04, .035, .1, mat(['#c8202f', '#f7f1e3'][i % 2]), 12, -.24 + (i % 2) * .09, .05, (i > 1 ? .08 : -.04), g);
  return g;
}

function register(){
  const g = new THREE.Group();
  rbox(.32, .12, .3, .02, mat('#2a2a2e', { roughness: .4 }), 0, .06, 0, g);
  const screen = box(.2, .12, .01, new THREE.MeshStandardMaterial({ color: '#0a2030', emissive: '#4ad0ff', emissiveIntensity: .6 }), 0, .2, -.05, g); screen.rotation.x = -.3;
  box(.24, .02, .14, mat('#444'), 0, .13, .05, g);
  // tip jar
  cyl(.05, .05, .12, new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .35, roughness: .05, depthWrite: false }), 16, .24, .06, .05, g);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(.08, .03), new THREE.MeshBasicMaterial({ map: T.labelTexture('TIPS ♥', '#fff', '#c8202f', 128, 48, '700 26px Fredoka') })); lbl.position.set(.24, .07, .101); g.add(lbl);
  return g;
}

export function buildStall(scene, ctx){
  const g = new THREE.Group(); scene.add(g);
  const W = 6.4, D = 3, EAVE = 2.62;
  const BACK_Y = .95, BACK_Z = -1.17, FRONT_Y = 1.06;
  const dark = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#8a5a40', roughness: .8 });
  const darker = new THREE.MeshStandardMaterial({ color: '#3b2216', roughness: .75 });
  const maroon = mat('#4a2a26', { roughness: .8 });
  const orange = new THREE.MeshStandardMaterial({ color: '#f39a40', emissive: '#e8742a', emissiveIntensity: .32, roughness: .9 });
  const stainless = mat('#b8bcc2', { metalness: .55, roughness: .35 });
  const counterTop = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#7a4a30', roughness: .55 });

  // floor + skirt
  box(W, .18, D, darker, 0, .09, 0, g);
  box(W + .1, .62, .08, maroon, 0, .31, D / 2 + .1, g);
  // ---------- FRONT: lower panel with X braces and pictures, counter top ----------
  box(W, .84, .08, dark, 0, .62, D / 2 + .05, g);
  const brace = cx => { const bg = new THREE.Group(); bg.position.set(cx, .65, D / 2 + .1);
    const fw = 1.15, fh = .62; box(fw, .06, .05, darker, 0, fh / 2, 0, bg); box(fw, .06, .05, darker, 0, -fh / 2, 0, bg); box(.06, fh, .05, darker, -fw / 2, 0, 0, bg); box(.06, fh, .05, darker, fw / 2, 0, 0, bg);
    const len = Math.hypot(fw, fh), ang = Math.atan2(fh, fw); box(len, .06, .05, darker, 0, 0, 0, bg).rotation.z = ang; box(len, .06, .05, darker, 0, 0, 0, bg).rotation.z = -ang; g.add(bg); };
  brace(-2.55); brace(2.55);
  [['churros', 'CHURROS'], ['poffertjes', 'POFFERTJES'], ['apfelkrapfen', 'APFELKRAPFEN'], ['kakao', 'HEISSE SCHOKO']].forEach(([t, l], i) => {
    const tx = T.panelTexture(t, l);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.78, .64), new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .12 }));
    p.position.set(-1.38 + i * .92, .66, D / 2 + .1); g.add(p); box(.82, .03, .04, darker, -1.38 + i * .92, .99, D / 2 + .1, g); });
  box(W - .1, .84, .55, darker, 0, .6, D / 2 - .23, g); // front counter body (inside)
  box(W + .1, .06, .78, counterTop, 0, FRONT_Y, D / 2 - .22, g);
  // ---------- posts, walls (door in the left wall) ----------
  for (const x of [-W / 2 + .06, -.45, W / 2 - .06]) box(.13, EAVE, .13, dark, x, EAVE / 2, D / 2 + .08, g);
  for (const x of [-W / 2 + .06, W / 2 - .06]) box(.13, EAVE, .13, dark, x, EAVE / 2, -D / 2 + .06, g);
  box(.08, EAVE, D, dark, W / 2, EAVE / 2, 0, g);
  box(.08, EAVE, .8, dark, -W / 2, EAVE / 2, -D / 2 + .4, g);          // left wall – back part
  box(.08, EAVE, .8, dark, -W / 2, EAVE / 2, D / 2 - .4, g);              // left wall – front part
  box(.08, EAVE - 2.1, 1.4, dark, -W / 2, 2.1 + (EAVE - 2.1) / 2, 0, g); // header above the door
  box(.1, .06, 1.4, darker, -W / 2 - .02, 2.08, 0, g);
  box(.1, 2.1, .06, darker, -W / 2 - .01, 1.05, .72, g); box(.1, 2.1, .06, darker, -W / 2 - .01, 1.05, -.72, g); // door frame
  box(W, EAVE, .08, dark, 0, EAVE / 2, -D / 2, g);
  box(W - .2, EAVE - .2, .02, orange, 0, EAVE / 2 + .05, -D / 2 + .06, g).castShadow = false;
  box(.02, EAVE - .2, D - .2, orange, W / 2 - .06, EAVE / 2 + .05, 0, g).castShadow = false;
  box(.02, EAVE - .2, .7, orange, -W / 2 + .06, EAVE / 2 + .05, -D / 2 + .45, g).castShadow = false;
  box(.02, EAVE - .2, .7, orange, -W / 2 + .06, EAVE / 2 + .05, D / 2 - .45, g).castShadow = false;
  box(W - .1, .05, D, mat('#3a2418'), 0, EAVE - .05, 0, g);
  // ---------- BACK work counter (stainless) ----------
  box(W - .2, BACK_Y - .05, .62, stainless, 0, (BACK_Y - .05) / 2 + .1, BACK_Z, g);
  box(W - .16, .05, .66, mat('#d8dce0', { metalness: .7, roughness: .25 }), 0, BACK_Y + .02, BACK_Z, g);
  for (let i = 0; i < 6; i++) box(.02, .5, .01, mat('#8a8e94', { metalness: .7 }), -2.6 + i * 1.04, .55, BACK_Z + .315, g); // cabinet seams
  // shelf with supplies (only above the right part so the press fits)
  box(4.6, .03, .26, dark, .75, 2.12, -D / 2 + .17, g);
  const sup = ['#f2e2b0', '#c8202f', '#f7f1e3', '#2a6fb3', '#7a4a2a'];
  for (let i = 0; i < 12; i++) box(.15, .16 + (i % 3) * .05, .12, mat(sup[i % 5]), -1.3 + i * .37, 2.22 + (i % 3) * .025, -D / 2 + .17, g);
  // poster on the right inside wall
  const pt = T.posterTexture();
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.0), new THREE.MeshStandardMaterial({ map: pt, roughness: .8, emissive: '#ffffff', emissiveMap: pt, emissiveIntensity: .15 }));
  poster.position.set(W / 2 - .08, 1.65, .2); poster.rotation.y = -Math.PI / 2; g.add(poster);
  // fascia + roof
  box(W + .5, .32, .1, darker, 0, EAVE + .08, D / 2 + .32, g);
  box(W + .5, .05, .45, darker, 0, EAVE - .06, D / 2 + .12, g);
  const roofG = new THREE.Group(); roofG.position.y = EAVE + .2; g.add(roofG);
  const slopeL = Math.hypot(D / 2 + .5, .7);
  for (const s of [1, -1]){
    const r = new THREE.Mesh(new THREE.BoxGeometry(W + .6, .06, slopeL), ctx.slate);
    r.position.set(0, .35, s * (D / 2 + .5) / 2); r.rotation.x = s * Math.atan2(.7, D / 2 + .5); r.castShadow = r.receiveShadow = true; roofG.add(r);
    const sn = new THREE.Mesh(new THREE.BoxGeometry(W + .6, .015, slopeL * .9), mat('#eef2f8', { roughness: 1 })); sn.position.copy(r.position).add(new THREE.Vector3(0, .04, 0)); sn.rotation.copy(r.rotation); roofG.add(sn);
  }
  box(W + .6, .08, .12, darker, 0, .72, 0, roofG);
  for (const x of [-W / 2 - .02, W / 2 + .02]){ const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(0, .7); tri.lineTo(D / 2, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: .06, bevelEnabled: false }), dark); m.rotation.y = Math.PI / 2; m.position.set(x - .03, 0, 0); roofG.add(m); }
  // fascia bulbs
  for (let i = 0; i <= 26; i++) ctx.bulbs.add(new THREE.Vector3(-W / 2 - .2 + i * (W + .4) / 26, EAVE + .18, D / 2 + .39), .045, '#ffc870', .12);
  for (let i = 0; i <= 8; i++){ ctx.bulbs.add(new THREE.Vector3(W / 2 + .3, EAVE + .25 + i * .06, D / 2 + .3 - i * .25), .035, '#ffc870', .12); ctx.bulbs.add(new THREE.Vector3(-W / 2 - .3, EAVE + .25 + i * .06, D / 2 + .3 - i * .25), .035, '#ffc870', .12); }
  // garland with baubles
  const garlandPts = []; for (let i = 0; i <= 40; i++){ const t = i / 40; garlandPts.push(new THREE.Vector3(-W / 2 - .1 + t * (W + .2), EAVE - .12 - Math.abs(Math.sin(t * Math.PI * 4)) * .12, D / 2 + .38)); }
  const gc = new THREE.CatmullRomCurve3(garlandPts);
  const gm = new THREE.MeshStandardMaterial({ color: '#1f4a2a', roughness: 1, flatShading: true });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(gc, 120, .085, 7), gm));
  const fz = new THREE.InstancedMesh(new THREE.ConeGeometry(.03, .12, 4), gm, 450); const mm = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 450; i++){ const p = gc.getPoint(Math.random()); const dir = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); mm.compose(p.add(dir.clone().multiplyScalar(.08)), q, new THREE.Vector3(1, 1, 1)); fz.setMatrixAt(i, mm); }
  g.add(fz);
  const baubleMats = ['#b5121b', '#d8a838', '#8a0e16', '#f0d27a'].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .7, roughness: .2 }));
  const bg = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 30; i++){ const p = gc.getPoint((i + .5) / 30); const b = new THREE.Mesh(bg, baubleMats[i % 4]); b.scale.setScalar(.045 + (i % 3) * .012); b.position.copy(p).add(new THREE.Vector3(0, -.12, .05)); g.add(b); }
  // pendant lamps + lights (only 2 point lights + 1 spot for the whole stall)
  for (const x of [-2.1, -.7, .7, 2.1]){
    cyl(.004, .004, .45, black(), 4, x, EAVE - .27, -.1, g);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.09, .11, 16, 1, true), mat('#1b1b1b', { side: THREE.DoubleSide, metalness: .5, roughness: .4 })); shade.position.set(x, EAVE - .52, -.1); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(3), toneMapped: false })); bulb.position.set(x, EAVE - .58, -.1); g.add(bulb);
  }
  const l1 = new THREE.PointLight('#ffb26a', 5, 7, 1.5); l1.position.set(-1.5, EAVE - .4, -.2); g.add(l1);
  const l2 = new THREE.PointLight('#ffb26a', 5, 7, 1.5); l2.position.set(1.5, EAVE - .4, -.2); g.add(l2);
  const spill = new THREE.SpotLight('#ffb070', 30, 10, .9, .7, 1.5); spill.position.set(0, EAVE - .3, .9); spill.target.position.set(0, 0, 4); g.add(spill); g.add(spill.target);
  // SIGN + name board
  const st = T.churrosSignTexture();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshStandardMaterial({ map: st.map, emissive: '#ffffff', emissiveMap: st.emissive, emissiveIntensity: 1.4, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }));
  sign.position.set(-.1, EAVE + 1.3, D / 2 - .15); g.add(sign);
  const nb = T.nameBoardTexture('U HOŤÁKA');
  const name = new THREE.Mesh(new THREE.BoxGeometry(2.1, .32, .06), [darker, darker, darker, darker, new THREE.MeshStandardMaterial({ map: nb.map, emissive: '#ffffff', emissiveMap: nb.emissive, emissiveIntensity: 1.2 }), darker]);
  name.position.set(-.1, EAVE + .52, D / 2 - .1); g.add(name);
  box(.06, .5, .06, darker, -.9, EAVE + .4, D / 2 - .16, g); box(.06, .5, .06, darker, .7, EAVE + .4, D / 2 - .16, g);
  // menu boards
  const menuL = T.menuBoardTexture('SÜSSES MENÜ', [{ name: 'CHURROS', img: 'churros', rows: [['mit Zucker', '5,00 €'], ['+ Dip (Schoko, Nutella…)', '+1,00 €']] }, { name: 'TRINKEN', img: 'kakao', rows: [['Heiße Schokolade', '3,50 €']] }]);
  const menuR = T.menuBoardTexture('SÜSSES MENÜ', [{ name: 'POFFERTJES', img: 'poffertjes', rows: [['Puderzucker & Butter', '5,00 €'], ['Nutella / Erdbeeren', '5,50 €']] }, { name: 'APFELKRAPFEN', img: 'apfelkrapfen', rows: [['3 Stück, Zimtzucker', '4,50 €']] }]);
  const mb = (t, x, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.0, .04), [darker, darker, darker, darker, new THREE.MeshStandardMaterial({ map: t.map, emissive: '#fff7e6', emissiveMap: t.map, emissiveIntensity: .35 }), darker]); m.position.set(x, 1.72, D / 2 + .16); m.rotation.y = ry; g.add(m); };
  mb(menuL, -W / 2 - .3, .12); mb(menuR, W / 2 + .3, -.12);
  // flags
  const pole = cyl(.03, .03, 3.4, mat('#6a6a6a', { metalness: .6 }), 6); pole.rotation.z = -.55; pole.position.set(W / 2 + .9, 3.4, D / 2 + .2); g.add(pole);
  const fl = banner(ctx, T.bannerTexture('POFFERTJES', '#e04a1a', 'poffertjes'), .8, 1.35); fl.position.set(W / 2 + 1.55, 3.6, D / 2 + .2); fl.rotation.z = -.4; g.add(fl);
  const pole2 = cyl(.03, .03, 2.6, mat('#6a6a6a', { metalness: .6 }), 6); pole2.rotation.z = .5; pole2.position.set(-W / 2 - .7, 3.3, D / 2 + .2); g.add(pole2);
  const fl2 = banner(ctx, T.bannerTexture('CHURROS', '#c8202f', 'churros'), .6, 1.2); fl2.position.set(-W / 2 - 1.1, 3.4, D / 2 + .2); fl2.rotation.z = .45; g.add(fl2);

  // ---------- DOOR (hinged at the front post, swings outwards) ----------
  const doorPivot = new THREE.Group(); doorPivot.position.set(-W / 2 - .02, 0, .7); doorPivot.userData.dynamic = true; g.add(doorPivot);
  const leaf = new THREE.Group(); doorPivot.add(leaf);
  const dwood = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#7a4a32', roughness: .7 });
  box(.05, 2.02, 1.38, dwood, 0, 1.01, -.7, leaf);
  for (const z of [-.25, -1.15]) box(.06, 1.3, .6, darker, 0, 1.0, z, leaf);                 // panels
  box(.06, .05, 1.38, darker, 0, 1.55, -.7, leaf); box(.06, .05, 1.38, darker, 0, .5, -.7, leaf);
  const dwin = new THREE.Mesh(new THREE.PlaneGeometry(.5, .6), new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ff9a40', emissiveIntensity: .8 })); dwin.rotation.y = -Math.PI / 2; dwin.position.set(-.032, 1.75, -.7); leaf.add(dwin);
  const dsign = new THREE.Mesh(new THREE.PlaneGeometry(.5, .14), new THREE.MeshBasicMaterial({ map: T.labelTexture('PERSONAL · ZAMĚSTNANCI', '#2a1a12', '#f2d28a', 512, 96, '700 34px Fredoka, Arial') })); dsign.rotation.y = -Math.PI / 2; dsign.position.set(-.032, 1.35, -.7); leaf.add(dsign);
  cyl(.018, .018, .16, chrome(), 10, -.05, 1.0, -1.25, leaf).rotation.x = Math.PI / 2; cyl(.014, .014, .06, chrome(), 8, -.03, 1.0, -1.18, leaf).rotation.z = Math.PI / 2;
  cyl(.014, .014, .06, chrome(), 8, .03, 1.0, -1.18, leaf).rotation.z = Math.PI / 2;
  const door = { pivot: doorPivot, open: false, t: 0, solid: { box: [-W / 2 - .06, -W / 2 + .06, -.7, .7], off: false } };

  // ---------- STATIONS on the back counter (spaced so nothing overlaps) ----------
  const stations = {};
  const place = (key, obj, x, y, z, ry = 0, label) => {
    obj.position.set(x, y, z); obj.rotation.y = ry; g.add(obj);
    obj.traverse(o => { o.userData.station = key; if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
    // where the player stands to use it
    const facing = z < 0 ? -1 : 1;
    stations[key] = { obj, x, z, stand: new THREE.Vector3(x, 0, z < 0 ? -.45 : .5), face: facing, label };
    return obj;
  };
  place('press', churrosPress(), -2.72, BACK_Y + .045, BACK_Z, Math.PI / 2);
  place('fryer', fryer(), -1.92, BACK_Y + .045, BACK_Z);
  place('sugar', sugarTray(), -1.18, BACK_Y + .045, BACK_Z + .04);
  place('cone', coneDipStation(), -.42, BACK_Y + .045, BACK_Z + .02);
  place('pan', poffertjesPan(), .42, BACK_Y + .045, BACK_Z);
  place('topping', (() => { const t = new THREE.Group();
    rbox(.34, .05, .22, .01, steel(), 0, .025, 0, t);
    ['#5a2e12', '#d82a3a', '#fffdf6'].forEach((c, i) => { cyl(.045, .04, .08, chrome(), 12, -.11 + i * .11, .09, 0, t); const top = new THREE.Mesh(new THREE.CircleGeometry(.04, 12), mat(c)); top.rotation.x = -Math.PI / 2; top.position.set(-.11 + i * .11, .131, 0); t.add(top); });
    return t; })(), 1.12, BACK_Y + .045, BACK_Z + .05);
  place('krapfen', krapfenDisplay(), 1.82, BACK_Y + .045, BACK_Z - .04);
  place('kakao', cocoaPot(), 2.68, BACK_Y + .045, BACK_Z - .02);
  // front counter: pass (serving tray area) and register
  const pass = new THREE.Group(); rbox(1.0, .02, .36, .01, mat('#f4efe0', { roughness: .6 }), 0, .01, 0, pass);
  const passLbl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .08), new THREE.MeshBasicMaterial({ map: T.labelTexture('VÝDEJ', '#c8202f', '#ffffff', 256, 48, '700 30px Fredoka, Arial') })); passLbl.rotation.x = -Math.PI / 2; passLbl.position.set(0, .022, -.13); pass.add(passLbl);
  place('pass', pass, -1.2, FRONT_Y + .03, D / 2 - .3);
  place('register', register(), 2.6, FRONT_Y + .03, D / 2 - .3, Math.PI);
  const slotPos = [[-1.52, FRONT_Y + .05, D / 2 - .27], [-1.2, FRONT_Y + .05, D / 2 - .27], [-.88, FRONT_Y + .05, D / 2 - .27]];
  rbox(.14, .1, .1, .01, mat('#f4f1ea', { roughness: .9 }), 1.0, FRONT_Y + .08, D / 2 - .15, g); // napkins

  place('door', (() => { const d = new THREE.Group(); return d; })(), -W / 2 - .35, 1.2, 0);
  stations.door.stand = new THREE.Vector3(-2.75, 0, 0); stations.door.isDoor = true;
  // invisible hit boxes for clicking/tapping
  for (const [k, s] of Object.entries(stations)){
    const hb = new THREE.Mesh(new THREE.BoxGeometry(.55, .6, .55), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(s.x, (s.z < 0 ? BACK_Y : FRONT_Y) + .3, s.z); hb.userData.station = k; g.add(hb); s.hit = hb;
  }
  // world colliders: NPCs see one box, the player sees walls/counters
  ctx.colliders.push({ x: 0, z: 0, box: [-W / 2 - .4, W / 2 + .4, -D / 2 - .3, D / 2 + .5] });
  ctx.solids.push(
    { box: [-W / 2 - .05, W / 2 + .05, -D / 2 - .1, -D / 2 + .05] },          // back wall
    { box: [-W / 2, W / 2, -D / 2, BACK_Z + .33] },                            // back counter
    { box: [-W / 2, W / 2, D / 2 - .62, D / 2 + .15] },                        // front counter
    { box: [W / 2 - .05, W / 2 + .05, -D / 2, D / 2 + .15] },                  // right wall
    { box: [-W / 2 - .05, -W / 2 + .05, -D / 2, -D / 2 + .8] },               // left wall back part
    { box: [-W / 2 - .05, -W / 2 + .05, D / 2 - .8, D / 2 + .15] },            // left wall front part
    door.solid,
    { x: -W / 2 - .3, z: D / 2 + .16, r: .4 }, { x: W / 2 + .3, z: D / 2 + .16, r: .4 },
  );
  const updateDoor = (dt, near) => {
    const want = door.open ? 1.62 : 0; door.t += (want - door.t) * Math.min(1, dt * 5); door.pivot.rotation.y = door.t;
    door.solid.off = door.t > .6;
  };
  return { group: g, stations, slotPos, W, D, sign, door, updateDoor, inside: { x0: -W / 2 + .1, x1: W / 2 - .1, z0: -D / 2 + .1, z1: D / 2 - .1 } };
}
