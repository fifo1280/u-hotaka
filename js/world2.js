// World extension: arcaded houses, lane + Obermarkt with Dreifaltigkeitskirche, ice rink, corndog stall, shop goods
import * as THREE from 'three';
import * as T from './textures.js';
import { mat, box, rbox, cyl, building, marketHut, lampPost, boxAround, smallFir } from './world.js';
import { lw, TH, OFF } from './regions.js';
let C = null;                                      // ctx of the current build
const RL = { x: -10, z: 62, w: 24, d: 13 };       // rink, local coordinates
const SOL = (...a) => { for (const s of a){ if (s.r != null){ const p = lw(s.x, s.z); C.solids.push({ ...s, x: p.x, z: p.z }); } else if (s.box){ const [x0, x1, z0, z1] = s.box, p = lw(x0, z0), q = lW(x1, z1); C.solids.push({ ...s, box: [Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z)] }); } } };
const lW = lw;
const COL = c => { const p = lw(c.x, c.z); C.colliders.push({ ...c, x: p.x, z: p.z }); };
const tv = v => { const p = lw(v.x, v.z); return new THREE.Vector3(p.x, v.y, p.z); };
const BAD = (v, ...r) => C.bulbs.add(tv(v), ...r);
const SOLW = s => C.solids.push(s);
const BCV = (a, b, ...r) => C.bulbs.addCurve(tv(a), tv(b), ...r);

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

// Renaissance arcade in front of a building (round arches on stone pillars)
function arcade(ctx, x, z, ry, w, d = 9, n = 3, isLocal = false){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const sm = new THREE.MeshStandardMaterial({ map: T.stonePhoto([1, 2]), color: '#d8d0bf', roughness: .9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1c1714', roughness: 1 });
  const fz = d / 2, span = w / n, ph = 3.1, pw = .6;
  for (let i = 0; i <= n; i++) box(pw, ph, .9, sm, -w / 2 + i * span, ph / 2, fz + .35, g);
  for (let i = 0; i < n; i++){
    const cx = -w / 2 + (i + .5) * span, r = (span - pw) / 2;
    const sh = new THREE.Shape(); sh.moveTo(-r, 0); sh.lineTo(-r, ph - r); sh.absarc(0, ph - r, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), dark); m.position.set(cx, 0, fz + .06); g.add(m);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(r + .06, .13, 8, 20, Math.PI), sm); arch.position.set(cx, ph - r, fz + .78); g.add(arch);
    box(span, .5, 1, sm, cx, ph + .1, fz + .4, g);
    // warm light inside the arcade
    { const v = new THREE.Vector3(cx, 2.8, fz + .4).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, 0, z)); if (isLocal) BAD(v, .08, '#ffd890', .25); else ctx.bulbs.add(v, .08, '#ffd890', .25); }
  }
  box(w + .3, .3, 1.1, sm, 0, ph + .45, fz + .4, g);
  return g;
}

function church(ctx, scene){
  const g = new THREE.Group(); g.position.set(24, 0, 51);
  const wall = new THREE.MeshStandardMaterial({ map: T.plasterPhoto?.([4, 2]) || null, color: '#d8cfa4', roughness: .95 });
  box(10, 13, 30, wall, 0, 6.5, 0, g);
  // buttresses + tall pointed windows on the west wall
  const stone = new THREE.MeshStandardMaterial({ map: T.stonePhoto([1, 3]), color: '#cfc7b4', roughness: .9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2e3a', roughness: .35, metalness: .2, emissive: '#e8a650', emissiveIntensity: .12 }); ctx.glow?.push({ m: dark, night: .6, day: .02 });
  for (let i = 0; i < 6; i++){
    const z = -12 + i * 4.8;
    box(.6, 13, 1.1, stone, -5.2, 6.5, z - 2.4, g);
    const sh = new THREE.Shape(); sh.moveTo(-.7, 0); sh.lineTo(-.7, 4); sh.quadraticCurveTo(-.7, 6.4, 0, 7.2); sh.quadraticCurveTo(.7, 6.4, .7, 4); sh.lineTo(.7, 0); sh.closePath();
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), dark); w.rotation.y = -Math.PI / 2; w.position.set(-5.04, 3.4, z); g.add(w);
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), stone); fr.rotation.y = -Math.PI / 2; fr.scale.set(1.18, 1.05, 1); fr.position.set(-5.02, 3.3, z); g.add(fr);
  }
  box(.6, 13, 1.1, stone, -5.2, 6.5, 12.6, g);
  // steep roof
  const rs = new THREE.Shape(); rs.moveTo(-5.6, 0); rs.lineTo(0, 9); rs.lineTo(5.6, 0); rs.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 31, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: T.slatePhoto?.([6, 4]) || null, color: '#9a6a52', roughness: .8 }));
  roof.position.set(0, 13, -15.5); roof.castShadow = false; g.add(roof);
  scene.add(g);
  // slender tower with green copper spire (at the south end)
  const tw = new THREE.Group(); tw.position.set(24, 0, 70.5);
  box(4.4, 30, 4.4, wall, 0, 15, 0, tw);
  for (const y of [7, 14, 21]) box(4.7, .3, 4.7, stone, 0, y, 0, tw);
  const cm = new THREE.MeshStandardMaterial({ map: T.clockTexture(), emissive: '#ffffff', emissiveMap: T.clockTexture(), emissiveIntensity: .35 });
  for (const [px, pz, ry] of [[-2.25, 0, -Math.PI / 2], [0, -2.25, Math.PI]]){ const c = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), cm); c.position.set(px, 24, pz); c.rotation.y = ry; tw.add(c); }
  const cu = new THREE.MeshStandardMaterial({ color: '#4f8f7a', roughness: .55, metalness: .25 });
  box(4.8, 1, 4.8, stone, 0, 30.4, 0, tw);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12, 8), cu); sp.position.y = 37; tw.add(sp);
  const sp2 = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 8), mat('#d8b050', { metalness: .6, roughness: .35 })); sp2.position.y = 43.2; tw.add(sp2);
  scene.add(tw);
  SOL({ box: [18.9, 29.1, 35.8, 66.2] }, { box: [21.6, 26.4, 68.2, 72.8] });
  // small crib / Christmas tree in front of the church
  const f = smallFir(5.5); f.position.set(16.5, 0, 46); scene.add(f); ctx.firs?.push(f); SOL({ x: 16.5, z: 46, r: 1.4 });
}

function rink(ctx, scene){
  const { x, z, w, d } = RL, g = new THREE.Group(); g.position.set(x, 0, z);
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

function reichenbach(scene){   // closing vista: Reichenbacher Turm behind the south end of the Obermarkt
  const g = new THREE.Group(); g.position.set(1.2, 0, 104);
  const st = new THREE.MeshStandardMaterial({ map: T.stonePhoto([2, 4]), color: '#d8d0bc', roughness: .95 });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 26, 20), st); sh.position.y = 13; g.add(sh);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 1, 20), st); r.position.y = 26.5; g.add(r);
  const dm = new THREE.Mesh(new THREE.SphereGeometry(5.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f6a5a', roughness: .6, metalness: .25 })); dm.position.y = 27; dm.scale.y = 1.3; g.add(dm);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(.5, 5, 8), mat('#d8b050', { metalness: .6, roughness: .4 })); sp.position.y = 36; g.add(sp);
  for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; box(.9, 2.2, .3, mat('#2a2a30'), Math.cos(a) * 5.9, 24, Math.sin(a) * 5.9, g).rotation.y = -a; }
  // surrounding old houses so the vista is not a lone tower
  [[-14, -7, 14, '#e6d9bc'], [-24, -8, 11, '#d9b8a0'], [16, -7, 15, '#c8d4c0'], [26, -8, 12, '#efd68e']].forEach(([x, z, h, c], i) => { const b = building({ w: 9.5, h, d: 9, floors: Math.round(h / 3.3), cols: 5, color: c, trim: '#fff6e6', windowStyle: ['flat', 'pediment', 'arch'][i % 3], lit: .5, dormers: 2, seed: 300 + i, shop: true }, C); b.position.set(x, 0, z); b.rotation.y = Math.PI; g.add(b); });
  g.position.set(1.2, 0, 104); scene.add(g);
}

function corndogSign(){
  const g = new THREE.Group();
  const bun = mat('#e0a040', { roughness: .7 }), stick = mat('#e8d4a0', { roughness: .8 }), ket = mat('#c8202f', { roughness: .6 }), mus = mat('#f0c020', { roughness: .6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .75, 6, 14), bun); body.rotation.z = Math.PI / 2 - .35; body.position.set(0, .35, 0); g.add(body);
  cyl(.03, .03, .55, stick, 8, -.5, .1, 0, g).rotation.z = Math.PI / 2 - .35;
  for (let i = 0; i < 6; i++){ const s = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 6, 14, Math.PI), i % 2 ? ket : mus); s.position.set(-.34 + i * .16, .35 + (-.34 + i * .16) * -.36 * -1, .02); s.rotation.set(0, 0, 0); s.scale.set(.25, 1, 1); s.position.x = -.28 + i * .13; s.position.y = .35 + (i - 2.5) * .045; s.rotation.y = Math.PI / 2; g.add(s); }
  g.scale.setScalar(1.6); return g;
}

export function buildExtras(world, ctx){
  C = ctx; const scene = new THREE.Group(); scene.position.set(OFF.x, 0, OFF.z); scene.rotation.y = TH; world.add(scene);   // lane + Obermarkt live in this rotated frame
  const B = (o, x, z, ry) => { const b = building(o, ctx); b.position.set(x, 0, z); b.rotation.y = ry; b.traverse(m => { if (m.isMesh) m.castShadow = false; }); scene.add(b); SOL(boxAround(x, z, ry, o.w, o.d || 9)); return b; };
  const cols = ['#e9e1c6', '#d9a98a', '#b9cfc2', '#efd68e', '#d8b8b0', '#c8d4e4', '#e6c9a0', '#f0e6d0', '#a9bfd0', '#e0b2a0'];
  const trims = ['#faf3df', '#fff0e0', '#f2f6f0', '#fff8e0'];
  let n = 0;
  const house = (x, z, ry, w, extra = {}) => { n++; const floors = 4 + (n % 2); B({ w, h: 3.3 * floors, d: 9, floors, cols: Math.max(3, Math.round(w / 1.7)), color: cols[n % cols.length], trim: trims[n % trims.length], windowStyle: ['flat', 'pediment', 'arch'][n % 3], lit: .45 + (n % 3) * .08, dormers: 2 + (n % 2), seed: 100 + n * 7, shop: true, roofH: 4 + (n % 3) * .6, ...extra }, x, z, ry); };

  // arcades on the Untermarkt (west side + part of the south side)
  for (const z of [2, 10, 18]) world.add(arcade(ctx, -19.5, z, Math.PI / 2, 8, 9, 3));
  world.add(arcade(ctx, -11, 24, Math.PI, 9, 9, 3));
  // Rathaustreppe: stone stairs at the foot of the Rathaus tower, at the mouth of Brüderstraße
  { const st = new THREE.MeshStandardMaterial({ map: T.stonePhoto([1, 1]), color: '#d2cabb', roughness: .9 });
    for (let i = 0; i < 4; i++) box(5.4 - i * .3, .18, .55, st, -12, .09 + i * .18, -12.4 - i * .5, world);
    SOLW({ box: [-14.8, -9.3, -13, -11.8] }); }

  // lane (Brüderstraße) walls + north wall of the Obermarkt
  house(-11, 27.2, 0, 8.4); house(-10.7, 33.5, 0, 8.5); house(-19.2, 33.5, 0, 8.5); house(-27.5, 33.5, 0, 8.5);
  house(5.5, 33.5, 0, 8); house(13.8, 33.5, 0, 8.4);
  // west wall, east wall (beyond the church), south wall of the Obermarkt
  for (let i = 0; i < 6; i++) house(-30.5, 42.5 + i * 8.4, Math.PI / 2, 8.2);
  for (const z of [78, 86]) house(30.5, z - 1, -Math.PI / 2, 8.2);
  for (let i = 0; i < 7; i++){ if (i === 3) continue; house(-24 + i * 8.4, 88.8, Math.PI, 8.2); }
  reichenbach(scene);
  scene.add(arcade(ctx, -30.5, 59.3, Math.PI / 2, 8.2, 9, 3, true)); scene.add(arcade(ctx, -30.5, 67.7, Math.PI / 2, 8.2, 9, 3, true));
  scene.add(arcade(ctx, -10.7, 33.5, 0, 8.5, 9, 3, true).rotateY(0));
  church(ctx, scene);
  rink(ctx, scene);

  // lamp posts, firs and light chains on the Obermarkt
  for (const [x, z] of [[-20, 44], [-6, 44], [10, 44], [-20, 76], [-6, 76], [10, 76], [-6, 40], [14, 62], [0, 30], [-3, 24]]){ const l = lampPost(ctx); l.position.set(x, 0, z); scene.add(l); SOL({ x, z, r: .25 }); COL({ x, z, r: .4 }); }
  for (const [x, z, h] of [[-24, 40, 3.4], [16, 40, 3], [-24, 80, 3.6], [16, 80, 3.2], [-12, 50, 2.6], [10, 70, 2.8]]){ const f = smallFir(h); f.position.set(x, 0, z); scene.add(f); ctx.firs?.push(f); SOL({ x, z, r: h * .3 }); }
  for (const zz of [42, 52, 68, 78]) BCV(new THREE.Vector3(-26, 9, zz), new THREE.Vector3(18.5, 9, zz + 1), 2.4, 70, .06, i => i % 3 ? '#ffd890' : '#fff4e0', .3);
  for (const xx of [-16, 4]) BCV(new THREE.Vector3(xx, 9, 40), new THREE.Vector3(xx, 9, 83), 2.4, 70, .06, i => i % 3 ? '#ffd890' : '#fff4e0', .3);
  BCV(new THREE.Vector3(-6, 8, 28), new THREE.Vector3(1, 8, 28), 1, 20, .05, '#ffd890', .3);

  // new market huts: Obermarkt row + rink rental + the Corndog stall near the Neptune fountain
  const more = [
    // Brüderstraße ("Trhy nové" along the lane between Untermarkt and Obermarkt) – box solids keep a walkway free
    { label: 'Corndogs', x: .2, z: 23.5, ry: -Math.PI / 2, inner: '#ffc83a', w: 3.8, corndog: true, lane: true },
    { tent: '#c8452a', label: 'Glühwein', x: -5.1, z: 26, ry: Math.PI / 2, inner: '#e06a40', lane: true },
    { tent: '#e8903a', label: 'Maronen', x: .2, z: 29.5, ry: -Math.PI / 2, inner: '#f0a050', lane: true },
    { tent: '#f2f0e8', label: 'Waffeln', x: -5.1, z: 31.5, ry: Math.PI / 2, inner: '#f0c070', lane: true },
    { tent: '#b0282f', label: 'Quarkkeulchen', x: .2, z: 35, ry: -Math.PI / 2, inner: '#e89850', lane: true, w: 3.4 },
    // Obermarkt
    { label: 'Brusle', x: 5.8, z: 62, ry: -Math.PI / 2, inner: '#6aa8f0' },
    { label: 'Glühwein', x: -16.8, z: 75, ry: Math.PI / 2, inner: '#e06a40' },
    { label: 'Bratwurst', x: 12.5, z: 52, ry: -Math.PI / 2, inner: '#f0a050' },
    { label: 'Crêpes', x: 12.5, z: 70, ry: -Math.PI / 2, inner: '#f0c070' },
    { label: 'Lebkuchen', x: -2, z: 79.5, ry: Math.PI, inner: '#e89850' },
    { label: 'Langos', x: 6, z: 79.5, ry: Math.PI, inner: '#f0b060' },
    { label: 'Kunsthandwerk', x: -10, z: 79.5, ry: Math.PI, inner: '#d8a060', w: 4.2 },
  ];
  for (const h of more){
    { const p = lw(h.x, h.z); ctx.huts.push({ ...h, x: p.x, z: p.z, ry: h.ry + TH }); }
    const m = h.tent ? tentStall(ctx, h) : marketHut(ctx, h); m.position.set(h.x, 0, h.z); m.rotation.y = h.ry; scene.add(m);
    if (h.lane) SOL(boxAround(h.x, h.z, h.ry, h.w || 3.6, 2.6)); else { COL({ x: h.x, z: h.z, r: 2.4 }); SOL({ x: h.x, z: h.z, r: (h.w || 3.6) / 2 + .2 }); }
    const w = h.w || 3.6, yA = new THREE.Vector3(0, 1, 0);
    const a = new THREE.Vector3(-w / 2 - .1, 2.42, 1.55).applyAxisAngle(yA, h.ry).add(m.position), b = new THREE.Vector3(w / 2 + .1, 2.42, 1.55).applyAxisAngle(yA, h.ry).add(m.position);
    BCV(a, b, .12, 14, .035, '#ffd890', .2);
    if (h.corndog){ const s = corndogSign(); s.position.set(0, 3.7, .2); m.add(s); s.userData.dynamic = true; ctx.animated.push(t => { s.rotation.y = Math.sin(t * .9) * .5; });
      const bk = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, .5), new THREE.MeshStandardMaterial({ map: T.labelTexture('CORNDOGS • HOT & CRISPY', '#c8202f', '#ffe14a', 768, 96, '700 52px Fredoka, Arial'), emissive: '#ffffff', emissiveMap: T.labelTexture('CORNDOGS • HOT & CRISPY', '#000', '#ffb020', 768, 96, '700 52px Fredoka, Arial'), emissiveIntensity: .8 })); bk.position.set(0, 2.05, 1.27); m.add(bk); }
    m.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
}
