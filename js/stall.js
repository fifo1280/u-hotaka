// The "U Hoťáka" churros stall – modelled after the reference photo
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, banner } from './world.js';


import { mergeLocal, churrosPress, fryer, sugarTray, paperCone, coneDipStation, poffertjesPan, toppingStation, krapfenDisplay, cocoaPot, register, scissors, doughStrand } from './equipment.js';
export { paperCone };
import { model, modelPart } from './models.js';
import { dress, contact, PM, addMats, ENV } from './mats.js';

export function buildStall(scene, ctx){
  const g = new THREE.Group(); scene.add(g);
  const W = 6.4, D = 3, EAVE = 2.62;
  const BACK_Y = .95, BACK_Z = -1.17, FRONT_Y = 1.06;
  const dark = PM('Timber'), darker = PM('TimberDark');
  // one named piece of assets/models/shop.glb (tools/blender/shop.py), dressed in the shared materials
  const shop = (name, x = 0, y = 0, z = 0, ry = 0, parent = g) => { const m = modelPart('shop', name); if (!m){ console.warn('shop model missing', name); return new THREE.Group(); } dress(m); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const PL = .95, wallH = EAVE - .2;   // the plank photo covers ~0.95 m (7 planks of ~13 cm)
  const orangeMap = T.paintedPlanks('#dfb584', [3, 1], [(W - .2) / PL, wallH / PL]);
  const orange = new THREE.MeshStandardMaterial({ map: orangeMap, color: '#cfc4b8', emissive: '#c8742a', emissiveMap: orangeMap, emissiveIntensity: .1, roughness: .7, envMap: ENV.inside, envMapIntensity: .35 });
  const orangeSide = orange.clone(); orangeSide.map = orangeSide.emissiveMap = T.paintedPlanks('#dfb584', [1.5, 1], [(D - .2) / PL, wallH / PL]);
  const orangeNarrow = orange.clone(); orangeNarrow.map = orangeNarrow.emissiveMap = T.paintedPlanks('#dfb584', [.4, 1], [.7 / PL, wallH / PL]);
  const tread = new THREE.MeshStandardMaterial({ map: T.treadTexture([6, 3]), color: '#8d9095', metalness: .6, roughness: .55, envMap: ENV.inside, envMapIntensity: .8 });
  // floor + skirt
  box(W, .18, D, darker, 0, .09, 0, g);
  box(W - .14, .006, D - .1, tread, 0, .183, 0, g).castShadow = false;   // aluminium tread plate on the floor
  shop('Front');
  [['churros', 'CHURROS'], ['poffertjes', 'POFFERTJES'], ['apfelkrapfen', 'APFELKRAPFEN'], ['kakao', 'HEISSE SCHOKO']].forEach(([t, l], i) => {
    const tx = T.panelTexture(t, l), p = new THREE.Mesh(new THREE.PlaneGeometry(.79, .63), new THREE.MeshStandardMaterial({ map: tx, roughness: .45, envMap: ENV.square, envMapIntensity: .5, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .1 }));
    p.position.set(-1.38 + i * .92, .6, D / 2 + .066); g.add(p); });
  // ---------- posts, walls (door in the left wall) ----------
  shop('Walls');
  box(W - .2, EAVE - .2, .02, orange, 0, EAVE / 2 + .05, -D / 2 + .06, g).castShadow = false;
  box(.02, EAVE - .2, D - .2, orangeSide, W / 2 - .06, EAVE / 2 + .05, 0, g).castShadow = false;
  box(.02, EAVE - .2, .7, orangeNarrow, -W / 2 + .06, EAVE / 2 + .05, -D / 2 + .45, g).castShadow = false;
  box(.02, EAVE - .2, .7, orangeNarrow, -W / 2 + .06, EAVE / 2 + .05, D / 2 - .45, g).castShadow = false;
  shop('Back'); shop('Shelf'); shop('Small');
  // poster on the right inside wall
  const pt = T.posterTexture();
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.0), new THREE.MeshStandardMaterial({ map: pt, roughness: .8, emissive: '#ffffff', emissiveMap: pt, emissiveIntensity: .15 }));
  poster.position.set(W / 2 - .0735, 1.65, .2); poster.rotation.y = -Math.PI / 2; g.add(poster);
  const SM = model('stall');
  if (SM){   // v10.9: Blender roof – wood shakes, snow, icicles, carved gables + valance, knee brackets, lanterns
    const shake = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#a88468', roughness: .8, envMap: ENV.square, envMapIntensity: .8 }), shake2 = shake.clone(); shake2.color.set('#74503c');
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
  for (const sx of [-1, 1]) for (let i = 0; i <= 14; i++){ const z = 1.86 - i * .266; ctx.bulbs.add(new THREE.Vector3(sx * (W / 2 + .345), EAVE + .2 + .7 * (1 - Math.abs(z) / 2) - .05, z), .032, '#ffc870', .12); }   // on the barge boards
  shop('Garland');
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdfb0').multiplyScalar(2.6), toneMapped: false }); ctx.lampBulb = bulbM;
  for (const x of [-2.1, -.7, .7, 2.1]){ shop('Pendant', x, EAVE - .055, -.1); const b = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), bulbM); b.scale.y = 1.2; b.position.set(x, EAVE - .411, -.1); g.add(b); }
  const l1 = new THREE.PointLight('#ffd2a2', 13, 11, 1.7); l1.position.set(0, EAVE - .5, .1); g.add(l1); ctx.stallLight = l1;
  // fake light spill on the pavement in front of the counter (cheap, no real light)
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.4), new THREE.MeshBasicMaterial({ map: ctx.glowTex, color: '#ff9a48', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, .03, D / 2 + 1.9); g.add(spill); ctx.glowSprites?.push({ s: spill, night: .45, day: .06 });
  // SIGN + name board
  const st = T.churrosSignTexture();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshStandardMaterial({ map: st.map, emissive: '#ffffff', emissiveMap: st.emissive, emissiveIntensity: 1.4, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }));
  sign.position.set(-.1, EAVE + 1.4, D / 2 - .165); g.add(sign); shop('SignRig', 0, -.012);
  const nb = T.nameBoardTexture('U HOŤÁKA');
  const name = new THREE.Mesh(new THREE.PlaneGeometry(2.08, .3), new THREE.MeshStandardMaterial({ map: nb.map, emissive: '#ffffff', emissiveMap: nb.emissive, emissiveIntensity: 1.2, roughness: .6 }));
  name.position.set(-.1, 3.2, 1.4115); g.add(name);
  // menu boards
  const menuL = T.menuBoardTexture('SÜSSES MENÜ', [{ name: 'CHURROS', img: 'churros', rows: [['mit Zucker', '5,00 €'], ['+ Dip (Schoko, Nutella…)', '+1,00 €']] }, { name: 'TRINKEN', img: 'kakao', rows: [['Heiße Schokolade', '3,50 €']] }]);
  const menuR = T.menuBoardTexture('SÜSSES MENÜ', [{ name: 'POFFERTJES', img: 'poffertjes', rows: [['Puderzucker & Butter', '5,00 €'], ['Nutella / Erdbeeren', '5,50 €']] }, { name: 'APFELKRAPFEN', img: 'apfelkrapfen', rows: [['3 Stück, Zimtzucker', '4,50 €']] }]);
  const mb = (t, x, ry) => { const b = shop('Board', x, 0, D / 2 + .3, ry), m = new THREE.Mesh(new THREE.PlaneGeometry(.715, .985), new THREE.MeshStandardMaterial({ map: t.map, roughness: .7, emissive: '#fff7e6', emissiveMap: t.map, emissiveIntensity: .3 })); m.position.set(0, 1.72, .0035); b.add(m); contact(g, x, .003, D / 2 + .27, .9, .5, ry); };
  mb(menuL, -W / 2 - .74, .12); mb(menuR, W / 2 + .74, -.12);
  // flags on their own masts, clear of the roof
  const mast = (x, z, tex, w, h) => { shop('Mast', x, 0, z); contact(g, x, .003, z, .5, .5); const f = banner(ctx, tex, w, h); f.position.set(x + .03 + w / 2, 4.54 - h / 2, z); g.add(f); };
  mast(W / 2 + 1.15, 1.25, T.bannerTexture('POFFERTJES', '#e04a1a', 'poffertjes'), .8, 1.3); mast(-W / 2 - 1.2, 1.35, T.bannerTexture('CHURROS', '#c8202f', 'churros'), .62, 1.3);

  // ---------- DOOR (hinged at the front post, swings outwards) ----------
  const doorPivot = new THREE.Group(); doorPivot.position.set(-W / 2 - .02, 0, .7); doorPivot.userData.dynamic = true; g.add(doorPivot);
  const leaf = new THREE.Group(); doorPivot.add(leaf); shop('Door', 0, 0, 0, 0, leaf);
  const dsign = new THREE.Mesh(new THREE.PlaneGeometry(.46, .1), new THREE.MeshStandardMaterial({ map: T.labelTexture('PERSONAL · ZAMĚSTNANCI', '#2a1a12', '#f2d28a', 512, 112, '700 34px Nunito, Arial'), roughness: .5 })); dsign.rotation.y = -Math.PI / 2; dsign.position.set(-.0375, 1.18, -.95); leaf.add(dsign);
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
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(W - .4, .56), new THREE.MeshStandardMaterial({ map: T.tilePhoto([(W - .4) / .9, .56 / .9]) || T.tileTexture([15, 1.4]), color: '#d6d2ca', roughness: .3, metalness: .05, envMap: ENV.inside, envMapIntensity: .5 }));
  tiles.position.set(0, BACK_Y + .33, -D / 2 + .078); det.add(tiles);
  const thermo = new THREE.Mesh(new THREE.PlaneGeometry(.09, .04), new THREE.MeshBasicMaterial({ map: T.labelTexture('❄ 4°C', '#0c1a14', '#5aff8a', 128, 56, '700 30px monospace'), toneMapped: false })); thermo.position.set(1.18, .86, -.8515); det.add(thermo);
  // tools hanging on the rail
  const hangs = []; [-1.45, -1.2, -.95, -.7, -.45, -.15].forEach((x, i) => { const h = new THREE.Group(); h.position.set(x, 1.69, -1.4); h.userData.dynamic = true; h.userData.sw = { a: 0, v: 0 }; hangs.push(h); det.add(h); shop('Tool' + i, 0, 0, 0, 0, h); });
  // scissors for cutting the dough strand + cutting board
  const scis = scissors(); const scRest = { p: new THREE.Vector3(-2.33, BACK_Y + .0645, -.9), r: new THREE.Euler(0, .75, Math.PI / 2) };
  scis.scale.setScalar(1.15); scis.position.copy(scRest.p); scis.rotation.copy(scRest.r); g.add(scis); scis.traverse(o => { o.userData.station = 'press'; });
  const strand = doughStrand(); strand.position.set(-2.594, BACK_Y + .045 + .15, BACK_Z); g.add(strand);
  // front counter: pass (serving tray area) and register
  const pass = new THREE.Group();   // unmarked: the whole front counter is the pickup area
  place('pass', pass, -1.2, FRONT_Y + .03, D / 2 - .3);
  posObj = place('register', register(), 2.55, FRONT_Y + .03, D / 2 - .3, Math.PI);
  const slotPos = [-1.25, -.65, -1.85, -.05, .55, -2.45, 1.6].map(x => [x, FRONT_Y + .04, D / 2 - .27]);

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
    { x: -W / 2 - .74, z: D / 2 + .3, r: .42 }, { x: W / 2 + .74, z: D / 2 + .3, r: .42 }, { x: -W / 2 - 1.2, z: 1.35, r: .24 }, { x: W / 2 + 1.15, z: 1.25, r: .24 },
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
