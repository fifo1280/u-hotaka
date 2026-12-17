// World extension: arcaded houses, lane + Obermarkt with Dreifaltigkeitskirche, ice rink, corndog stall, shop goods
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, building, marketHut, lampPost, boxAround, smallFir } from './world.js';
import { RINK } from './regions.js';
import { TOWN } from './town.js';
let C = null;                                      // ctx of the current build
const SOL = (...a) => { for (const s of a) C.solids.push(s); };
const BCV = (a, b, ...r) => C.bulbs.addCurve(a, b, ...r);
const BAD = (v, ...r) => C.bulbs.add(v, ...r);

export const GOODS = {
  'Glühwein': [['🍷', 'Glühwein', 3.5], ['🧃', 'Kinderpunsch', 3], ['☕', 'Heißer Apfelwein', 3.5]],
  'Bratwurst': [['🌭', 'Bratwurst v housce', 4], ['🌭', 'Currywurst', 5.5], ['🍟', 'Pommes', 3.5]],
  'Lebkuchen': [['🍪', 'Lebkuchenherz', 4], ['🥮', 'Christstollen', 4.5], ['🥜', 'Gebrannte Mandeln', 4]],
  'Langos': [['🫓', 'Langoš se sýrem', 6], ['🫓', 'Langoš s česnekem', 6.5]],
  'Crêpes': [['🥞', 'Crêpe s Nutellou', 5], ['🥞', 'Crêpe s cukrem', 4], ['🍓', 'Crêpe s jahodami', 5.5]],
  'Kunsthandwerk': [['🕯', 'Vánoční svíčka', 6], ['⭐', 'Dřevěná hvězda', 8], ['🎄', 'Skleněná ozdoba', 5]],
  'Pulsnitzer': [['🍪', 'Pulsnitzer Pfefferkuchen', 4.5], ['🍫', 'Pfefferkuchen v čokoládě', 5]],
  'Feuerzangenbowle': [['🔥', 'Feuerzangenbowle', 5.5], ['🍷', 'Glühwein s rumem', 4.5]],
  'Oberlausitzer Käse': [['🧀', 'Oberlausitzer Käse', 6], ['🧀', 'Grillovaný sýr', 5]],
  'Pyramide & Räuchermann': [['🪵', 'Räuchermann (kuřák)', 18], ['🎠', 'Mini pyramida', 24]],
  'Maronen': [['🌰', 'Pečené kaštany', 4], ['🥜', 'Gebrannte Mandeln', 4]],
  'Waffeln': [['🧇', 'Belgická vafle', 4.5], ['🍓', 'Vafle s jahodami', 5.5]],
  'Quarkkeulchen': [['🥞', 'Quarkkeulchen', 5], ['🍎', 'Quarkkeulchen s jablky', 5.5]],
  'Corndogs': [['🌭', 'Corndog klasik', 5], ['🧀', 'Cheese corndog', 6], ['🌶', 'Corndog s hořčicí a chilli', 5.5], ['🥤', 'Limonáda', 3]],
  'Brusle': [['⛸', 'Půjčit brusle (zdarma, jen jeď!)', 0], ['☕', 'Horká čokoláda s rumem', 4.5], ['🍷', 'Glühwein', 3.5]],
};

const front = (x, z, ry, d = 1.4) => new THREE.Vector3(x + Math.sin(ry) * d, 0, z + Math.cos(ry) * d);
export function shopSpots(ctx){ return (ctx.huts || []).map(h => ({ label: h.label, x: h.x, z: h.z, ry: h.ry, f: front(h.x, h.z, h.ry, 1.6) })); }

function rink(ctx, scene){
  const { x, z, w, d } = RINK, g = new THREE.Group(); g.position.set(x, 0, z);
  // ice with scratches
  const c = document.createElement('canvas'); c.width = c.height = 512; const k = c.getContext('2d');
  k.fillStyle = '#cfe6f4'; k.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++){ k.strokeStyle = `rgba(255,255,255,${.12 + Math.random() * .35})`; k.lineWidth = Math.random() * 1.4 + .3; k.beginPath(); const sx = Math.random() * 512, sy = Math.random() * 512; k.moveTo(sx, sy); k.bezierCurveTo(sx + 90 * Math.random(), sy + 60 * Math.random(), sx + 150 * Math.random() - 60, sy + 120 * Math.random(), sx + 260 * Math.random() - 100, sy + 200 * Math.random() - 80); k.stroke(); }
  for (let i = 0; i < 40; i++){ k.fillStyle = `rgba(150,190,220,${Math.random() * .12})`; k.beginPath(); k.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 6 + Math.random() * 20, Math.random() * 3, 0, 7); k.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1); tex.anisotropy = 4;
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, color: '#e4f2fb', roughness: .08, metalness: .25 }));
  ice.rotation.x = -Math.PI / 2; ice.position.y = .07; ice.receiveShadow = true; g.add(ice);
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + .6, .07, d + .6), mat('#7a7f88', { roughness: .8 })); base.position.y = .035; g.add(base);
  // boards (white with red ads) + glass
  const wb = mat('#f2f4f8', { roughness: .55 }), red = mat('#c8202f', { roughness: .6 });
  const rim = (sx, sz, len, rot) => { const b = new THREE.Group(); b.position.set(sx, 0, sz); b.rotation.y = rot; rbox(len, 1.05, .12, .03, wb, 0, .55, 0, b); box(len, .1, .16, red, 0, 1.12, 0, b);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(len, .6), new THREE.MeshStandardMaterial({ color: '#cfe6f6', transparent: true, opacity: .16, roughness: .05, side: THREE.DoubleSide })); gl.position.y = 1.45; b.add(gl); g.add(b); };
  rim(0, -d / 2, w, 0); rim(0, d / 2, w, 0); rim(-w / 2, 0, d, Math.PI / 2); rim(w / 2, 0, d, Math.PI / 2);
  for (const [sx, sz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) cyl(.1, .1, 1.1, red, 8, sx, .55, sz, g);
  // centre marking + goal-ish circles
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.28, 40), new THREE.MeshBasicMaterial({ color: '#d84a5a', transparent: true, opacity: .55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .075; g.add(ring);
  // sign
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(6, .8), new THREE.MeshStandardMaterial({ map: T.labelTexture('⛸ EISBAHN GÖRLITZ ⛸', '#16406e', '#ffffff', 768, 96, '700 52px Fredoka, Georgia'), emissive: '#ffffff', emissiveMap: T.labelTexture('⛸ EISBAHN GÖRLITZ ⛸', '#000', '#7ab8ff', 768, 96, '700 52px Fredoka, Georgia'), emissiveIntensity: .8 }));
  sgn.position.set(0, 2.6, d / 2 + .1); g.add(sgn); cyl(.06, .06, 2.4, mat('#2a2f38'), 6, -3, 1.3, d / 2 + .1, g); cyl(.06, .06, 2.4, mat('#2a2f38'), 6, 3, 1.3, d / 2 + .1, g);
  // floodlights
  for (const [sx, sz] of [[-w / 2 - .6, -d / 2 - .6], [w / 2 + .6, -d / 2 - .6], [-w / 2 - .6, d / 2 + .6], [w / 2 + .6, d / 2 + .6]]){ cyl(.08, .1, 5, mat('#2a2f38'), 6, sx, 2.5, sz, g); const lm = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffe6a8', emissiveIntensity: 3, toneMapped: false }); ctx.glow?.push({ m: lm, night: 3, day: .3 }); box(.5, .25, .3, lm, sx, 5.1, sz, g);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); gl.scale.set(4, 4, 1); gl.position.set(sx, 5.1, sz); g.add(gl); ctx.glowSprites?.push({ s: gl, night: .5, day: 0 }); }
  scene.add(g);
  // fairy lights around the rink
  BCV(new THREE.Vector3(x - w / 2, 1.3, z - d / 2 - .1), new THREE.Vector3(x + w / 2, 1.3, z - d / 2 - .1), .1, 30, .04, '#bfe0ff', .3);
  BCV(new THREE.Vector3(x - w / 2, 1.3, z + d / 2 + .1), new THREE.Vector3(x + w / 2, 1.3, z + d / 2 + .1), .1, 30, .04, '#bfe0ff', .3);
  // solid boards (the entrance is at the south-west corner, 3 m wide)
  SOL({ box: [x - w / 2 - .3, x + w / 2 + .3, z - d / 2 - .3, z - d / 2 + .1], npc: true }, { box: [x - w / 2 - .3, x + w / 2 + .3, z + d / 2 - .1, z + d / 2 + .3], npc: true }, { box: [x - w / 2 - .3, x - w / 2 + .1, z - d / 2, z + d / 2], npc: true }, { box: [x + w / 2 - .1, x + w / 2 + .3, z - d / 2, z + d / 2], npc: true });
  ctx.rinkOpen = true;
}

function tentStall(ctx, o){   // pointed-canopy stall like the ones in the Görlitz lane photos
  const g = new THREE.Group(), w = o.w || 3.4, d = 2.6, col = o.tent || '#c8452a';
  const wood = new THREE.MeshStandardMaterial({ map: ctx.woodDark, roughness: .85 });
  box(w, .12, d, wood, 0, .06, 0, g);
  box(w, 2.2, .08, wood, 0, 1.1, -d / 2, g); box(.08, 2.2, d, wood, -w / 2, 1.1, 0, g); box(.08, 2.2, d, wood, w / 2, 1.1, 0, g);
  rbox(w, 1, .5, .03, wood, 0, .55, d / 2 - .1, g); box(w + .1, .07, .6, mat('#d8c8a8'), 0, 1.07, d / 2 - .1, g);
  const glow = new THREE.MeshStandardMaterial({ color: o.inner || '#f0a050', emissive: o.inner || '#f0a050', emissiveIntensity: .55 }); box(w - .2, 1.7, .02, glow, 0, 1.25, -d / 2 + .06, g);
  const poles = [[-w / 2, d / 2 - .05], [w / 2, d / 2 - .05]]; for (const [px, pz] of poles) cyl(.04, .04, 2.6, wood, 6, px, 1.3, pz, g);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * .82, 1.35, 4, 1, true), new THREE.MeshStandardMaterial({ color: col, roughness: .85, side: THREE.DoubleSide })); roof.rotation.y = Math.PI / 4; roof.scale.z = d / w * 1.05; roof.position.set(0, 2.55 + .67, 0); g.add(roof);
  const valance = new THREE.Mesh(new THREE.BoxGeometry(w + .2, .28, .04), new THREE.MeshStandardMaterial({ color: o.tent === '#f2f0e8' ? '#c8202f' : '#f2f0e8', roughness: .85 })); valance.position.set(0, 2.5, d / 2 + .02); g.add(valance);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(w * .7, .4), new THREE.MeshStandardMaterial({ map: T.labelTexture(o.label, '#3a1a0e', '#ffd27a', 512, 64, '700 40px Fredoka, Georgia'), emissive: '#ffffff', emissiveMap: T.labelTexture(o.label, '#000', '#b08040', 512, 64, '700 40px Fredoka, Georgia'), emissiveIntensity: 1 })); lbl.position.set(0, 2.15, d / 2 + .06); g.add(lbl);
  for (let i = 0; i < 6; i++) cyl(.07, .06, .14, mat(['#c8202f', '#f0c040', '#2a6fb3', '#8a3a1a'][i % 4]), 8, -w / 2 + .45 + i * (w - .9) / 5, 1.17, d / 2 - .12, g);
  g.userData.dynamic = true; return g;
}

function corndogSign(){
  const g = new THREE.Group();
  const bun = mat('#e0a040', { roughness: .7 }), stick = mat('#e8d4a0', { roughness: .8 }), ket = mat('#c8202f', { roughness: .6 }), mus = mat('#f0c020', { roughness: .6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .75, 6, 14), bun); body.rotation.z = Math.PI / 2 - .35; body.position.set(0, .35, 0); g.add(body);
  cyl(.03, .03, .55, stick, 8, -.5, .1, 0, g).rotation.z = Math.PI / 2 - .35;
  for (let i = 0; i < 6; i++){ const s = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 6, 14, Math.PI), i % 2 ? ket : mus); s.position.set(-.34 + i * .16, .35 + (-.34 + i * .16) * -.36 * -1, .02); s.rotation.set(0, 0, 0); s.scale.set(.25, 1, 1); s.position.x = -.28 + i * .13; s.position.y = .35 + (i - 2.5) * .045; s.rotation.y = Math.PI / 2; g.add(s); }
  g.scale.setScalar(1.6); return g;
}


// ---------------------------------------------------------------- placement helpers (work on the real-town walk mask)
let SEED = 1;
const rnd = () => ((SEED = (SEED * 16807) % 2147483647) / 2147483647);
// distance to the nearest building + direction towards it
export function wallInfo(x, z, max = 9){
  let best = max, dir = null;
  for (let a = 0; a < 24; a++){
    const c = Math.cos(a * Math.PI / 12), s = Math.sin(a * Math.PI / 12);
    for (let r = .5; r < best; r += .5){ if (TOWN.blocked(x + c * r, z + s * r)){ best = r; dir = [c, s]; break; } }
  }
  return { d: best, dir };
}
// pick spots hugging the facades (back to the wall, front facing the open space)
export function placeAlong({ rect, dmin = 3.2, dmax = 4.4, sep = 8, count = 6, avoid = [], ped = true, seed = 1, step = 1.5 }){
  SEED = seed * 7919 + 13; const cand = [];
  for (let x = rect[0]; x <= rect[1]; x += step) for (let z = rect[2]; z <= rect[3]; z += step) cand.push([x + rnd(), z + rnd()]);
  for (let i = cand.length - 1; i > 0; i--){ const j = (rnd() * (i + 1)) | 0; [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const out = [];
  for (const [x, z] of cand){
    if (out.length >= count) break;
    if (ped && !TOWN.isPed(x, z)) continue; if (!TOWN.clear(x, z, 1.4)) continue;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    if (out.some(o => Math.hypot(x - o.x, z - o.z) < sep)) continue;
    const w = wallInfo(x, z); if (!w.dir || w.d < dmin || w.d > dmax) continue;
    out.push({ x, z, ry: Math.atan2(-w.dir[0], -w.dir[1]), wall: w.d });
  }
  return out;
}
// a light chain from facade to facade through (x,z) heading dir (radians)
export function chainAcross(ctx, x, z, ang, y = 7.6, maxL = 46){
  const ends = [];
  for (const sg of [1, -1]){ const c = Math.cos(ang) * sg, s = Math.sin(ang) * sg; let r = 0; while (r < maxL && !TOWN.blocked(x + c * r, z + s * r)) r += .5; if (r >= maxL) return null; ends.push([x + c * (r - .35), z + s * (r - .35), r]); }
  const a = new THREE.Vector3(ends[0][0], y, ends[0][1]), b = new THREE.Vector3(ends[1][0], y, ends[1][1]), L = a.distanceTo(b);
  ctx.bulbs.addCurve(a, b, Math.min(3, .8 + L * .05), Math.min(110, Math.ceil(L * 1.6)), .06, i => i % 3 ? '#ffd890' : '#fff4e0', .3);
  return { a, b, mid: a.clone().lerp(b, .5), L };
}

// build + register a market hut (tent stalls have their own canopy)
export function addHut(scene, ctx, h){
  const m = h.tent ? tentStall(ctx, h) : marketHut(ctx, h); m.position.set(h.x, 0, h.z); m.rotation.y = h.ry; scene.add(m);
  ctx.colliders.push({ x: h.x, z: h.z, r: 2.4 }); ctx.solids.push({ x: h.x, z: h.z, r: (h.w || 3.6) / 2 + .2 });
  const w = h.w || 3.6, yA = new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3(-w / 2 - .1, 2.42, 1.55).applyAxisAngle(yA, h.ry).add(m.position), b = new THREE.Vector3(w / 2 + .1, 2.42, 1.55).applyAxisAngle(yA, h.ry).add(m.position);
  ctx.bulbs.addCurve(a, b, .12, 14, .035, '#ffd890', .2);
  if (h.corndog){
    const s = corndogSign(); s.position.set(0, 3.7, .2); m.add(s); s.userData.dynamic = true; ctx.animated.push(t => { s.rotation.y = Math.sin(t * .9) * .5; });
  }
  m.traverse(o => { if (o.isMesh) o.castShadow = false; });
  ctx.huts.push(h); return m;
}

const HUT_COL = ['#e06a40', '#f0a050', '#e89850', '#f0b060', '#f0c070', '#d8a060', '#f09850', '#e07040', '#f0b868', '#e8a060'];
const TENT = ['#c8452a', '#e8903a', '#f2f0e8', '#b0282f', '#2f6a4a', '#8a3a2a'];

export function buildExtras(scene, ctx){
  C = ctx;
  // ---------- Brüderstraße: "Trhy" along the lane (Untermarkt -> Obermarkt) ----------
  const lane = placeAlong({ rect: [14, 90, 28, 150], dmin: 3.1, dmax: 4.3, sep: 8.5, count: 10, seed: 5 });
  // Corndog stall next to the Schlesisches Museum / Schönhof at the mouth of the lane (51°09'21.5"N 14°59'24.8"E)
  let cd = null, bd = 1e9; for (const p of lane){ const d = Math.hypot(p.x - 28, p.z - 36); if (d < bd){ bd = d; cd = p; } }
  const names = ['Glühwein', 'Maronen', 'Waffeln', 'Quarkkeulchen', 'Bratwurst', 'Crêpes', 'Lebkuchen', 'Langos', 'Pulsnitzer', 'Kunsthandwerk'];
  let n = 0;
  for (const p of lane){
    if (p === cd) addHut(scene, ctx, { ...p, label: 'Corndogs', inner: '#ffc83a', w: 3.8, corndog: true, tent: '#f2f0e8' });
    else { const label = names[n % names.length]; addHut(scene, ctx, { ...p, label, inner: HUT_COL[n % HUT_COL.length], tent: TENT[n % TENT.length] }); n++; }
  }
  // ---------- Obermarkt ----------
  const ober = placeAlong({ rect: [45, 108, 135, 195], dmin: 3.1, dmax: 4.6, sep: 8.5, count: 7, seed: 9, avoid: [[75.3, 164.5, 8], [RINK.x, RINK.z, 17]] });
  ober.forEach((p, i) => addHut(scene, ctx, { ...p, label: ['Glühwein', 'Bratwurst', 'Crêpes', 'Lebkuchen', 'Langos', 'Kunsthandwerk', 'Maronen'][i % 7], inner: HUT_COL[i + 2], tent: i % 2 ? TENT[i % 6] : undefined }));
  // skate rental next to the rink entrance
  addHut(scene, ctx, { label: 'Brusle', x: RINK.x - RINK.w / 2 - 3.2, z: RINK.z + 1, ry: -Math.PI / 2 + 0, inner: '#6aa8f0' });
  rink(ctx, scene);
  // Georgsbrunnen
  const gf = ctx.makeFountain(); gf.scale.setScalar(.62); gf.position.set(75.3, 0, 164.5); scene.add(gf);
  ctx.solids.push({ x: 75.3, z: 164.5, r: 2.4 }); ctx.colliders.push({ x: 75.3, z: 164.5, r: 3 });

  // ---------- lamps, firs, light chains along the real streets ----------
  const lamps = placeAlong({ rect: [14, 110, 28, 195], dmin: 1.6, dmax: 2.6, sep: 15, count: 16, seed: 3, avoid: [[RINK.x, RINK.z, 16]] });
  for (const p of lamps){ const l = lampPost(ctx); l.position.set(p.x, 0, p.z); scene.add(l); ctx.colliders.push({ x: p.x, z: p.z, r: .4 }); ctx.solids.push({ x: p.x, z: p.z, r: .25 }); }
  const firs = placeAlong({ rect: [14, 110, 28, 195], dmin: 2.2, dmax: 3.2, sep: 17, count: 12, seed: 11, avoid: [[RINK.x, RINK.z, 16]] });
  for (const p of firs){ const h = 2.6 + rnd() * 1.4, f = smallFir(h); f.position.set(p.x, 0, p.z); scene.add(f); ctx.firs?.push(f); ctx.solids.push({ x: p.x, z: p.z, r: h * .22 });
    for (let i = 0; i < 20; i++){ const y = .5 + i / 20 * (h - .8), r = (1 - y / h) * h * .17 + .08, a = i * 2.4; ctx.bulbs.add(new THREE.Vector3(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r), .032, ['#ffd890', '#ff6a5a', '#8ad0ff', '#ffe9a0'][i % 4], .35); } }
  // chains across the lane (perpendicular to its direction, ~ SSE) and the Obermarkt
  const stars = [];
  const laneAng = Math.atan2(150 - 30, 70 - 20);   // direction of the lane in (x,z)
  for (let t = 40; t < 150; t += 13){ const cx = 22 + (t - 30) * (50 / 120), r = chainAcross(ctx, cx, t, laneAng + Math.PI / 2, 7.4, 22); if (r) stars.push(r.mid); }
  for (const [x, z, a] of [[75, 150, 0], [75, 172, 0], [62, 165, Math.PI / 2], [90, 165, Math.PI / 2]]){ const r = chainAcross(ctx, x, z, a, 7.4, 40); if (r) stars.push(r.mid); }
  return stars;
}
