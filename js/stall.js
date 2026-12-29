// The "U Hoťáka" churros stall – modelled after the reference photo
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, banner } from './world.js';

const steel = () => mat('#cfd3d8', { metalness: .85, roughness: .28 });
const chrome = () => mat('#e8ecf0', { metalness: 1, roughness: .12 });
const black = () => mat('#151515', { roughness: .5 });

import { mergeLocal, churrosPress, fryer, sugarTray, paperCone, coneDipStation, poffertjesPan, toppingStation, krapfenDisplay, cocoaPot, register, scissors, doughStrand } from './equipment.js';
export { paperCone };
import { model } from './models.js';

export function buildStall(scene, ctx){
  const g = new THREE.Group(); scene.add(g);
  const W = 6.4, D = 3, EAVE = 2.62;
  const BACK_Y = .95, BACK_Z = -1.17, FRONT_Y = 1.06;
  const dark = new THREE.MeshStandardMaterial({ map: ctx.woodLight || ctx.woodDark, color: '#b8805c', roughness: .8, emissive: '#5a3a26', emissiveIntensity: .35 }); dark.emissiveMap = dark.map;   // v7.9: lighter, it read as black at night
  const darker = new THREE.MeshStandardMaterial({ map: ctx.woodLight || ctx.woodDark, color: '#8e6248', roughness: .75, emissive: '#4a2e1e', emissiveIntensity: .35 }); darker.emissiveMap = darker.map;
  const maroon = mat('#6e4038', { roughness: .8 }); maroon.emissive = new THREE.Color('#3a1e18'); maroon.emissiveIntensity = .4;
  const PL = .95, wallH = EAVE - .2;   // the plank photo covers ~0.95 m (7 planks of ~13 cm)
  const orangeMap = T.paintedPlanks('#f6a24a', [3, 1], [(W - .2) / PL, wallH / PL]);
  const orange = new THREE.MeshStandardMaterial({ map: orangeMap, color: '#ffffff', emissive: '#e8742a', emissiveMap: orangeMap, emissiveIntensity: .3, roughness: .85 });
  const orangeSide = orange.clone(); orangeSide.map = orangeSide.emissiveMap = T.paintedPlanks('#f6a24a', [1.5, 1], [(D - .2) / PL, wallH / PL]);
  const orangeNarrow = orange.clone(); orangeNarrow.map = orangeNarrow.emissiveMap = T.paintedPlanks('#f6a24a', [.4, 1], [.7 / PL, wallH / PL]);
  const tread = new THREE.MeshStandardMaterial({ map: T.treadTexture([6, 3]), metalness: .55, roughness: .42 });
  const stainless = mat('#d4d8de', { metalness: .55, roughness: .35 }); { const sm = T.steelPhoto([3, 1]); if (sm) stainless.map = sm; }
  const counterTop = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#7a4a30', roughness: .55 });

  // floor + skirt
  box(W, .18, D, darker, 0, .09, 0, g);
  box(W - .14, .006, D - .1, tread, 0, .183, 0, g).castShadow = false;   // aluminium tread plate on the floor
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
  box(.02, EAVE - .2, D - .2, orangeSide, W / 2 - .06, EAVE / 2 + .05, 0, g).castShadow = false;
  box(.02, EAVE - .2, .7, orangeNarrow, -W / 2 + .06, EAVE / 2 + .05, -D / 2 + .45, g).castShadow = false;
  box(.02, EAVE - .2, .7, orangeNarrow, -W / 2 + .06, EAVE / 2 + .05, D / 2 - .45, g).castShadow = false;
  box(W - .1, .05, D, mat('#3a2418'), 0, EAVE - .05, 0, g);
  // ---------- BACK work counter (stainless) ----------
  const CM = model('counter');   // v10.11: Blender cabinets – framed doors, bar handles, toe kick, rolled worktop lip, upstand
  if (CM){ CM.root.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(m => m.name === 'Brushed' ? stainless : m); o.material = Array.isArray(o.material) ? nm : nm[0]; o.castShadow = o.receiveShadow = true; }); g.add(CM.root); }
  else {
    box(W - .2, BACK_Y - .05, .62, stainless, 0, (BACK_Y - .05) / 2 + .1, BACK_Z, g);
    box(W - .16, .05, .66, mat('#d8dce0', { metalness: .7, roughness: .25 }), 0, BACK_Y + .02, BACK_Z, g);
    for (let i = 0; i < 6; i++) box(.02, .5, .01, mat('#8a8e94', { metalness: .7 }), -2.6 + i * 1.04, .55, BACK_Z + .315, g); // cabinet seams
  }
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
  const SM = model('stall');
  if (SM){   // v10.9: Blender roof – wood shakes, snow, icicles, carved gables + valance, knee brackets, lanterns
    const shake = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#9a6a4e', roughness: .85, emissive: '#3a2418', emissiveMap: ctx.woodDark, emissiveIntensity: .25 }), shake2 = shake.clone(); shake2.color.set('#74503c');
    const swap = { Shingle: shake, ShingleDark: shake2, Wood: dark, WoodDark: darker };
    SM.root.traverse(o => { if (!o.isMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
      const nm = mats.map(m => { if (swap[m.name]) return swap[m.name]; if (m.name === 'LanternGlow'){ m.emissiveIntensity = 2.2; m.toneMapped = false; } if (m.name === 'Snow'){ m.emissive = new THREE.Color('#2a3448'); } return m; });
      o.material = Array.isArray(o.material) ? nm : nm[0]; o.castShadow = o.name !== 'Icicles'; });
    g.add(SM.root);
  } else {
    const roofG = new THREE.Group(); roofG.position.y = EAVE + .2; g.add(roofG);
    const slopeL = Math.hypot(D / 2 + .5, .7);
    for (const s of [1, -1]){
      const r = new THREE.Mesh(new THREE.BoxGeometry(W + .6, .06, slopeL), ctx.slate);
      r.position.set(0, .35, s * (D / 2 + .5) / 2); r.rotation.x = s * Math.atan2(.7, D / 2 + .5); r.castShadow = r.receiveShadow = true; roofG.add(r);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(W + .6, .015, slopeL * .9), mat('#eef2f8', { roughness: 1 })); sn.position.copy(r.position).add(new THREE.Vector3(0, .04, 0)); sn.rotation.copy(r.rotation); roofG.add(sn);
    }
    box(W + .6, .08, .12, darker, 0, .72, 0, roofG);
    for (const x of [-W / 2 - .02, W / 2 + .02]){ const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(0, .7); tri.lineTo(D / 2, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: .06, bevelEnabled: false }), dark); m.rotation.y = Math.PI / 2; m.position.set(x - .03, 0, 0); roofG.add(m); }
  }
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
  const l1 = new THREE.PointLight('#ffb26a', 13, 11, 1.7); l1.position.set(0, EAVE - .45, .1); g.add(l1); ctx.stallLight = l1;
  // fake light spill on the pavement in front of the counter (cheap, no real light)
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.4), new THREE.MeshBasicMaterial({ map: ctx.glowTex, color: '#ff9a48', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, .03, D / 2 + 1.9); g.add(spill); ctx.glowSprites?.push({ s: spill, night: .45, day: .06 });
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
  const mb = (t, x, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.0, .04), [darker, darker, darker, darker, new THREE.MeshStandardMaterial({ map: t.map, emissive: '#fff7e6', emissiveMap: t.map, emissiveIntensity: .35 }), darker]); m.position.set(x, 1.72, D / 2 + .28); m.rotation.y = ry; g.add(m);
    // v8.3.5: wooden stand under the board (two legs + feet + a cross brace) so it no longer floats
    for (const sx of [-.31, .31]){ box(.05, 1.9, .05, darker, sx, -.77, -.045, m); box(.07, .04, .34, darker, sx, -1.7, -.045, m); }
    box(.6, .05, .03, darker, 0, -.95, -.045, m); };
  mb(menuL, -W / 2 - .58, .12); mb(menuR, W / 2 + .58, -.12);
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
  const dsign = new THREE.Mesh(new THREE.PlaneGeometry(.5, .14), new THREE.MeshBasicMaterial({ map: T.labelTexture('PERSONAL · ZAMĚSTNANCI', '#2a1a12', '#f2d28a', 512, 96, '700 34px Nunito, Arial') })); dsign.rotation.y = -Math.PI / 2; dsign.position.set(-.032, 1.35, -.7); leaf.add(dsign);
  cyl(.018, .018, .16, chrome(), 10, -.05, 1.0, -1.25, leaf).rotation.x = Math.PI / 2; cyl(.014, .014, .06, chrome(), 8, -.03, 1.0, -1.18, leaf).rotation.z = Math.PI / 2;
  cyl(.014, .014, .06, chrome(), 8, .03, 1.0, -1.18, leaf).rotation.z = Math.PI / 2;
  const door = { pivot: doorPivot, open: false, t: 0, solid: { box: [-W / 2 - .06, -W / 2 + .06, -.7, .7], off: false } };

  // ---------- STATIONS on the back counter (spaced so nothing overlaps) ----------
  const stations = {}; let posObj = null;
  const place = (key, obj, x, y, z, ry = 0, label) => {
    mergeLocal(obj); obj.position.set(x, y, z); obj.rotation.y = ry; g.add(obj);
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
  place('topping', toppingStation(), 1.12, BACK_Y + .045, BACK_Z + .05);
  place('krapfen', krapfenDisplay(), 1.82, BACK_Y + .045, BACK_Z - .04);
  place('kakao', cocoaPot(), 2.68, BACK_Y + .045, BACK_Z - .02);
  // ---------- work-area details (v6.7) ----------
  const det = new THREE.Group(); g.add(det);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(W - .4, .56), new THREE.MeshStandardMaterial({ map: T.tilePhoto([(W - .4) / .9, .56 / .9]) || T.tileTexture([15, 1.4]), roughness: .35, metalness: .05 }));
  tiles.position.set(0, BACK_Y + .33, -D / 2 + .078); det.add(tiles);
  box(W - .38, .025, .02, mat('#c8ccd2', { metalness: .7, roughness: .3 }), 0, BACK_Y + .62, -D / 2 + .08, det);
  // under-counter fridge doors: handles, vent grille, thermometer
  if (!CM){
    for (const x of [-2.08, -1.04, 0, 1.04, 2.08]){ box(.34, .02, .02, chrome(), x, .84, BACK_Z + .33, det); for (const sx of [-.16, .16]) box(.02, .02, .03, chrome(), x + sx, .84, BACK_Z + .322, det); }
    for (let i = 0; i < 4; i++) box(W - .4, .012, .01, mat('#2a2c30'), 0, .16 + i * .025, BACK_Z + .316, det);
  }
  const thermo = new THREE.Mesh(new THREE.PlaneGeometry(.1, .045), new THREE.MeshBasicMaterial({ map: T.labelTexture('❄ 4°C', '#0c1a14', '#5aff8a', 128, 56, '700 30px monospace'), toneMapped: false })); thermo.position.set(1.4, .72, BACK_Z + (CM ? .336 : .316)); det.add(thermo);
  // utensil rail with hanging tools
  cyl(.008, .008, 2.3, chrome(), 8, -.45, BACK_Y + .74, -D / 2 + .1, det).rotation.z = Math.PI / 2;
  for (const x of [-1.6, .7]) box(.02, .04, .05, chrome(), x, BACK_Y + .74, -D / 2 + .085, det);
  const st2 = mat('#c8ccd2', { metalness: .75, roughness: .3 }), wd = mat('#6a3e22', { roughness: .6 });
  const hangs = [], hang = (x, build) => { const h = new THREE.Group(); h.position.set(x, BACK_Y + .74, -D / 2 + .12); h.userData.dynamic = true; h.userData.sw = { a: 0, v: 0 }; hangs.push(h); det.add(h); const hk = new THREE.Mesh(new THREE.TorusGeometry(.012, .002, 5, 10, Math.PI * 1.4), st2); hk.rotation.y = Math.PI / 2; h.add(hk); build(h); };
  hang(-1.45, h => { cyl(.004, .004, .3, st2, 6, 0, -.16, 0, h); const b = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), st2); b.position.y = -.31; h.add(b); });            // ladle
  hang(-1.2, h => { box(.016, .2, .008, wd, 0, -.11, 0, h); box(.07, .09, .004, st2, 0, -.26, 0, h); });                                       // spatula
  hang(-.95, h => { for (const s of [-1, 1]){ const a = box(.008, .26, .004, st2, s * .012, -.14, 0, h); a.rotation.z = s * .05; } });            // tongs
  hang(-.7, h => { cyl(.007, .007, .12, wd, 8, 0, -.07, 0, h); for (let i = 0; i < 4; i++){ const w = new THREE.Mesh(new THREE.TorusGeometry(.03, .0015, 4, 14), st2); w.scale.y = 2; w.position.y = -.2; w.rotation.y = i * Math.PI / 4; h.add(w); } });   // whisk
  hang(-.45, h => { box(.02, .16, .006, wd, 0, -.09, 0, h); const sk = cyl(.06, .06, .004, st2, 16, 0, -.22, 0, h); sk.rotation.x = Math.PI / 2; });   // skimmer
  hang(-.15, h => { box(.18, .26, .004, mat('#e8e2d2', { roughness: 1 }), 0, -.14, 0, h); for (let i = 0; i < 3; i++) box(.18, .012, .005, mat('#c8202f', { roughness: 1 }), 0, -.06 - i * .03, 0, h); });   // tea towel
  // paper towel roll on the left wall
  { const pr = new THREE.Group(); pr.position.set(-W / 2 + .14, 1.5, -1.05); det.add(pr); for (const z of [-.14, .14]) box(.06, .03, .01, chrome(), -.03, 0, z, pr); const roll = cyl(.055, .055, .26, mat('#f8f6f0', { roughness: 1 }), 18, 0, 0, 0, pr); roll.rotation.x = Math.PI / 2; box(.002, .16, .22, mat('#f8f6f0', { roughness: 1 }), .055, -.08, 0, pr); }
  // fire extinguisher (rules are rules)
  { const fe = new THREE.Group(); fe.position.set(W / 2 - .2, .18, -.7); det.add(fe); cyl(.06, .06, .38, mat('#c41818', { roughness: .35 }), 16, 0, .19, 0, fe); cyl(.03, .04, .05, black(), 10, 0, .41, 0, fe); box(.08, .012, .02, black(), .03, .44, 0, fe); const hs = cyl(.008, .008, .2, black(), 6, .07, .3, 0, fe); hs.rotation.z = .3;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(.08, .1), new THREE.MeshBasicMaterial({ map: T.labelTexture('FEUER', '#fff', '#c41818', 128, 160, '700 30px Arial') })); fl.position.set(0, .2, .061); fe.add(fl); }
  mergeLocal(det);
  // scissors for cutting the dough strand + cutting board
  { const bm = mat('#f2f2ee', { roughness: .7 }); const bt = T.boardPhoto([1, .55]); if (bt) bm.map = bt; else bm.color.set('#e8dcc0'); box(.22, .014, .12, bm, -2.36, BACK_Y + .052, -.95, g); }
  const scis = scissors(); const scRest = { p: new THREE.Vector3(-2.36, BACK_Y + .066, -.95), r: new THREE.Euler(0, .5, Math.PI / 2) };
  scis.scale.setScalar(1.3); scis.position.copy(scRest.p); scis.rotation.copy(scRest.r); g.add(scis); scis.traverse(o => { o.userData.station = 'press'; });
  const strand = doughStrand(); strand.position.set(-2.594, BACK_Y + .045 + .15, BACK_Z); g.add(strand);
  // front counter: pass (serving tray area) and register
  const pass = new THREE.Group();   // unmarked: the whole front counter is the pickup area
  place('pass', pass, -1.2, FRONT_Y + .03, D / 2 - .3);
  posObj = place('register', register(), 2.55, FRONT_Y + .03, D / 2 - .3, Math.PI);
  const slotPos = [-1.25, -.65, -1.85, -.05, .55, -2.45, 1.6].map(x => [x, FRONT_Y + .04, D / 2 - .27]);
  rbox(.14, .1, .1, .01, mat('#f4f1ea', { roughness: .9 }), 1.0, FRONT_Y + .08, D / 2 - .15, g); // napkins

  place('door', (() => { const d = new THREE.Group(); return d; })(), -W / 2 - .35, 1.2, 0);
  stations.door.stand = new THREE.Vector3(-2.75, 0, 0); stations.door.isDoor = true;
  // invisible hit boxes for clicking/tapping
  for (const [k, s] of Object.entries(stations)){
    const hb = new THREE.Mesh(new THREE.BoxGeometry(.55, .6, .55), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(s.x, (s.z < 0 ? BACK_Y : FRONT_Y) + .3, s.z); hb.userData.station = k; g.add(hb); s.hit = hb;
    // v7.4: the tap box follows the real size of the machine (tall press lever, krapfen display, cocoa pot…)
    if (k !== 'pass' && k !== 'door'){ g.updateMatrixWorld(true); const bb = new THREE.Box3(); s.obj.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh) bb.expandByObject(o, false); }); bb.applyMatrix4(g.matrixWorld.clone().invert());
      if (!bb.isEmpty()){ bb.expandByScalar(.03); const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); sz.x = Math.max(sz.x, .3); sz.y = Math.max(sz.y, .35); sz.z = Math.max(sz.z, .3);
        hb.geometry = new THREE.BoxGeometry(sz.x, sz.y, sz.z); hb.position.copy(c); } }
    if (k === 'door'){ hb.geometry = new THREE.BoxGeometry(.4, 2, 1.4); hb.position.set(-W / 2, 1, 0); }
  }
  { const ph = stations.pass.hit; ph.geometry = new THREE.BoxGeometry(4.5, .3, .5); ph.position.x = -.35; ph.position.y = FRONT_Y + .15; }   // tap anywhere on the counter
  // world colliders: NPCs see one box, the player sees walls/counters
  ctx.colliders.push({ x: 0, z: 0, box: [-W / 2 - .4, W / 2 + .4, -D / 2 - .3, D / 2 + .5] });
  ctx.solids.push({ npc: true, box: [-W / 2 - .45, W / 2 + .45, -D / 2 - .35, D / 2 + .3] });   // whole stall footprint: passers-by never enter (player ignores this one)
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
    const want = door.open ? 1.62 : 0; door.v = ((door.v || 0) + (want - door.t) * 34 * dt) * Math.exp(-dt * 7.5); door.t = Math.max(0, door.t + door.v * dt); if (!door.t) door.v = 0;   // swings on its hinges and settles
    door.pivot.rotation.y = door.t;
    door.solid.off = door.t > .6;
  };
  // v7.3: lift every station's static (already merged) meshes up to the stall, so mergeStatic can batch them with the rest
  // of the scene by material – clicks use the invisible hit boxes, animated parts stay where they are
  g.updateMatrix();
  for (const s of Object.values(stations)){ s.obj.updateMatrix(); for (const m of [...s.obj.children]) if (m.isMesh && m.userData.ml){ m.geometry.applyMatrix4(s.obj.matrix); s.obj.remove(m); m.userData.station = undefined; g.add(m); } }
  const glows = []; g.traverse(o => { if (o.isMesh && o.material?.name === 'LanternGlow') glows.push(o.material); });
  return { group: g, hangs, glows, stations, slotPos, tools: { scis, scRest, strand, nozzle: strand.position.clone() }, setPosText: (t, sub) => posObj.userData.anim.setText(t, sub), setCard: st => posObj.userData.anim.setCard?.(st), W, D, sign, door, updateDoor, inside: { x0: -W / 2 + .1, x1: W / 2 - .1, z0: -D / 2 + .1, z1: D / 2 - .1 } };
}
