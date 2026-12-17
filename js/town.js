// Real Görlitz (OpenStreetMap footprints + heights, from gorlitz.glb): buildings, pedestrian areas, walk mask.
// All coordinates are in game space: the stall is at the origin and faces +z (the Neptune fountain is ~17 m in front of it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

const CELL = .5;
export const TOWN = {
  ready: false, meta: null, grid: null, ped: null, x0: 0, z0: 0, W: 0, H: 0, bounds: null,
  blocked(x, z){ const i = ((x - this.x0) / CELL) | 0, k = ((z - this.z0) / CELL) | 0; if (i < 0 || k < 0 || i >= this.W || k >= this.H) return true; return this.grid[k * this.W + i] === 1; },
  clear(x, z, r){ return !this.blocked(x, z) && !this.blocked(x + r, z) && !this.blocked(x - r, z) && !this.blocked(x, z + r) && !this.blocked(x, z - r) && !this.blocked(x + r * .7, z + r * .7) && !this.blocked(x - r * .7, z - r * .7) && !this.blocked(x + r * .7, z - r * .7) && !this.blocked(x - r * .7, z + r * .7); },
  isPed(x, z){ const i = ((x - this.x0) / CELL) | 0, k = ((z - this.z0) / CELL) | 0; if (i < 0 || k < 0 || i >= this.W || k >= this.H) return false; return this.ped[k * this.W + i] === 1; },
  rayFree(x0, z0, x1, z1, r = .4){ const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .6)); for (let i = 1; i <= n; i++){ const t = i / n; if (this.blocked(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) || (r > 0 && !this.clear(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, r))) return false; } return true; },
  // random free spot r0..r1 away from (x,z); optional filter(x,z)
  near(x, z, r0, r1, f, tries = 40){ for (let k = 0; k < tries; k++){ const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.clear(px, pz, .6) && (!f || f(px, pz))) return [px, pz]; } return null; },
  // push a circle out of the buildings
  push(p, R){
    for (let it = 0; it < 6; it++){
      let vx = 0, vz = 0;
      for (let a = 0; a < 8; a++){ const c = Math.cos(a * .7854), s = Math.sin(a * .7854); if (this.blocked(p.x + c * R, p.z + s * R)){ vx -= c; vz -= s; } }
      if (!vx && !vz) return; const l = Math.hypot(vx, vz); p.x += vx / l * .06; p.z += vz / l * .06;
    }
  },
  // steering feelers: returns a direction that doesn't run into a wall (modifies s in place)
  steer(g, s, look = 1.1){
    if (!this.blocked(g.x + s.x * look, g.z + s.z * look) && !this.blocked(g.x + s.x * look * .5, g.z + s.z * look * .5)) return s;
    for (const a of [.5, -.5, 1, -1, 1.5, -1.5, 2.2, -2.2]){ const c = Math.cos(a), sn = Math.sin(a), x = s.x * c - s.z * sn, z = s.x * sn + s.z * c; if (!this.blocked(g.x + x * look, g.z + z * look)){ s.x = x; s.z = z; return s; } }
    return s;
  },
};

export async function loadTown(){
  const [meta, buf] = await Promise.all([fetch('assets/town.json?v=5.8.1').then(r => r.json()), fetch('assets/town.bin?v=5.8.1').then(r => r.arrayBuffer())]);
  const n = meta.ntri;
  const pos = new Float32Array(buf, 0, n * 9), bi = new Uint16Array(buf.slice(n * 36, n * 36 + n * 2)), cls = new Uint8Array(buf, n * 38, n), mat = new Uint8Array(buf, n * 39, n);
  TOWN.meta = meta; TOWN.data = { pos, bi, cls, mat, n };
  // bounds + walk mask
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n * 3; i++){ const x = pos[i * 3], z = pos[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  x0 = Math.floor(x0 - 20); z0 = Math.floor(z0 - 20); x1 = Math.ceil(x1 + 20); z1 = Math.ceil(z1 + 20);
  TOWN.x0 = x0; TOWN.z0 = z0; TOWN.W = Math.ceil((x1 - x0) / CELL); TOWN.H = Math.ceil((z1 - z0) / CELL); TOWN.bounds = [x0, x1, z0, z1];
  const grid = TOWN.grid = new Uint8Array(TOWN.W * TOWN.H), ped = TOWN.ped = new Uint8Array(TOWN.W * TOWN.H);
  const fill = (g, ax, az, bx, bz, cx, cz) => {
    const mnx = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / CELL)), mxx = Math.min(TOWN.W - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / CELL));
    const mnz = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / CELL)), mxz = Math.min(TOWN.H - 1, Math.ceil((Math.max(az, bz, cz) - z0) / CELL));
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) return;
    for (let k = mnz; k <= mxz; k++) for (let i = mnx; i <= mxx; i++){
      const px = x0 + (i + .5) * CELL, pz = z0 + (k + .5) * CELL, l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d, l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d, l3 = 1 - l1 - l2;
      if (l1 >= -.02 && l2 >= -.02 && l3 >= -.02) g[k * TOWN.W + i] = 1;
    }
  };
  for (let t = 0; t < n; t++){ if (cls[t] === 0) continue; const p = t * 9; fill(grid, pos[p], pos[p + 2], pos[p + 3], pos[p + 5], pos[p + 6], pos[p + 8]); }
  for (const a of meta.areas){ if (a.k !== 'areas_pedestrian' && a.k !== 'areas_footway') continue; const v = a.v, ix = a.i; for (let t = 0; t < ix.length; t += 3) fill(ped, v[ix[t] * 2], v[ix[t] * 2 + 1], v[ix[t + 1] * 2], v[ix[t + 1] * 2 + 1], v[ix[t + 2] * 2], v[ix[t + 2] * 2 + 1]); }
  TOWN.ready = true;
}

// ------------------------------------------------------------------ textures
function bayTextures(){
  const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
  const [c0, k0] = mk();
  k0.fillStyle = '#f4efe6'; k0.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++){ k0.fillStyle = `rgba(${90 + Math.random() * 60},${80 + Math.random() * 50},${60 + Math.random() * 40},${Math.random() * .05})`; k0.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 8, 1 + Math.random() * 6); }
  k0.fillStyle = 'rgba(0,0,0,.07)'; k0.fillRect(0, S / 2 - 1, S, 2); k0.fillRect(0, 0, S, 1);                             // floor band
  const win = (k, x, y, lit) => {
    const w = 46, h = 70; k.fillStyle = lit ? '#ffcf7a' : '#e8e1d2'; k.fillRect(x - w / 2 - 7, y - h / 2 - 7, w + 14, h + 14);                          // frame / surround
    if (!lit){ k.fillStyle = 'rgba(70,55,40,.25)'; k.fillRect(x - w / 2 - 7, y - h / 2 - 7, w + 14, 3); }
    const g = k.createLinearGradient(0, y - h / 2, 0, y + h / 2); if (lit){ g.addColorStop(0, '#ffb24a'); g.addColorStop(1, '#ff9a30'); } else { g.addColorStop(0, '#46566e'); g.addColorStop(1, '#1d2432'); }
    k.fillStyle = g; k.fillRect(x - w / 2, y - h / 2, w, h);
    if (!lit){ k.fillStyle = 'rgba(255,255,255,.14)'; k.beginPath(); k.moveTo(x - w / 2, y + h / 2); k.lineTo(x - w / 2 + 16, y - h / 2); k.lineTo(x - w / 2 + 28, y - h / 2); k.lineTo(x - w / 2 + 12, y + h / 2); k.fill(); }
    k.fillStyle = lit ? 'rgba(90,50,10,.5)' : '#d8d0bf'; k.fillRect(x - 2, y - h / 2, 4, h); k.fillRect(x - w / 2, y - 3, w, 5);                                             // mullions
    k.fillStyle = lit ? '#b8883a' : '#cfc6b2'; k.fillRect(x - w / 2 - 10, y + h / 2 + 7, w + 20, 6);                                                                  // sill
  };
  const cells = [[64, 64], [192, 64], [64, 192], [192, 192]];
  const [cm, km] = [c0, k0]; for (const [x, y] of cells) win(km, x, y, false);
  const map = new THREE.CanvasTexture(cm); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const pats = [[1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 1, 0, 0]], ems = [];
  for (const pat of pats){ const [c, k] = mk(); k.fillStyle = '#000'; k.fillRect(0, 0, S, S); cells.forEach(([x, y], i) => { if (pat[i]) win(k, x, y, true); });
    k.globalCompositeOperation = 'multiply'; k.fillStyle = '#000'; /* keep only the lit glass */
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; ems.push(t); }
  return { map, ems };
}
function roofTexture(){
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const k = c.getContext('2d');
  k.fillStyle = '#8a8a8a'; k.fillRect(0, 0, S, S); const rows = 16, rh = S / rows, cw = S / 12;
  for (let r = 0; r < rows; r++) for (let i = -1; i < 13; i++){ const x = i * cw + (r % 2) * cw / 2, v = 150 + Math.random() * 90; k.fillStyle = `rgb(${v},${v - 4},${v - 6})`; k.fillRect(x + 1, r * rh, cw - 2, rh - 1);
    k.fillStyle = 'rgba(0,0,0,.28)'; k.fillRect(x + 1, r * rh + rh - 3, cw - 2, 3); k.fillStyle = 'rgba(255,255,255,.12)'; k.fillRect(x + 2, r * rh, cw - 4, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

const PLASTER = ['#efe6cc', '#e0ae8e', '#bdd4c6', '#f2d88c', '#dcbcb4', '#cbd8e8', '#ead0a4', '#f3eadb', '#adc4d6', '#e6b6a4', '#d6ccb0', '#cfae90', '#f0e0b8', '#c9d8b8'];
const NAMED = { red: '#c8604a', firebrick: '#b8483c', yellow: '#efd27a', ffe0a0: '#f4e0a8', lemonchiffon: '#f6ecc0', bisque: '#f0dcc0', burlywood: '#dcc0a0', salmon: '#f0a898', coral: '#f0a080', lightcyan: '#cfe8ec', sandybrown: '#e6b078', ff9e6b: '#ffae80', orange: '#f0b060', brown: '#b89070', grey: '#b8b8bc', gray: '#b8b8bc', lightgrey: '#d8d8dc', white: '#f6f4ee', blue: '#a8bcd8', green: '#b8d0b0', black: '#8a8480' };
const ROOF = { red: '#b6563c', roof: '#b0583e', brown: '#7e5240', grey: '#7d838c', gray: '#7d838c', black: '#3e4148', orange: '#c46a3c', firebrick: '#9a3a30', yellow: '#b6563c', lightgrey: '#9aa0a8' };
const STONE = new Set(['Reichenbacher Turm', 'Kaisertrutz', 'Rathausturm', 'Dreifaltigkeitskirche']);
const hash = i => { let h = (i + 1) * 2654435761 >>> 0; h ^= h >> 13; h = Math.imul(h, 1274126177) >>> 0; return (h ^ (h >> 16)) >>> 0; };
const col = (hex, o = {}) => new THREE.Color(hex);

export function buildTown(scene, ctx){
  const { pos, bi, cls, mat, n } = TOWN.data, meta = TOWN.meta, mn = meta.mats, B = meta.buildings;
  const tex = bayTextures(), roofTex = roofTexture();
  const stoneMap = T.stonePhoto([1, 1]);
  const groups = { wall0: [], wall1: [], wall2: [], wall3: [], wall4: [], stone: [], roof: [], flat: [] };
  const mk = () => ({ p: [], u: [], c: [], nrm: [] });
  for (const k of Object.keys(groups)) groups[k] = mk();
  const tmp = new THREE.Color(), white = new THREE.Color('#ffffff');
  const chim = [];
  const roofTris = new Map();
  for (let t = 0; t < n; t++){
    const b = bi[t], bd = B[b], p = t * 9, c = cls[t], mname = mn[mat[t]] || 'wall';
    const ax = pos[p], ay = pos[p + 1], az = pos[p + 2], bx = pos[p + 3], by = pos[p + 4], bz = pos[p + 5], cx = pos[p + 6], cy = pos[p + 7], cz = pos[p + 8];
    // face normal
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const stone = STONE.has(bd.n);
    let g, uv;
    if (c === 0){
      g = stone ? groups.stone : groups['wall' + (hash(b) % 5)];
      const dx = -nz, dz = nx, S = stone ? 5 : 6.4, V = stone ? 5 : 6.8;
      uv = [[(ax * dx + az * dz) / S, ay / V], [(bx * dx + bz * dz) / S, by / V], [(cx * dx + cz * dz) / S, cy / V]];
      if (stone) tmp.set('#fff6e6'); else if (mname === 'wall' || mname === 'roof') tmp.set(PLASTER[hash(b) % PLASTER.length]); else tmp.set(NAMED[mname] || PLASTER[hash(b) % PLASTER.length]);
      tmp.offsetHSL(0, 0, ((hash(b * 7) % 100) / 100 - .5) * .05);
    } else {
      g = c === 1 ? groups.flat : groups.roof;
      uv = [[ax / 2.4, az / 2.4], [bx / 2.4, bz / 2.4], [cx / 2.4, cz / 2.4]];
      tmp.set(c === 1 ? '#6b6e74' : (ROOF[mname] || '#a85a40')); tmp.lerp(white, c === 1 ? .6 : .22 + (hash(t) % 10) / 100);
      if (c === 2){ let a = roofTris.get(b); if (!a) roofTris.set(b, a = []); a.push(t); }
    }
    g.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); for (const q of uv) g.u.push(q[0], q[1]); for (let i = 0; i < 3; i++) g.c.push(tmp.r, tmp.g, tmp.b); for (let i = 0; i < 3; i++) g.nrm.push(nx, ny, nz);
  }
  const mesh = (g, m) => { if (!g.p.length) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nrm, 3));
    geo.computeBoundingSphere(); const me = new THREE.Mesh(geo, m); me.receiveShadow = false; me.castShadow = false; me.userData.town = true; me.userData.dynamic = true; me.frustumCulled = false; scene.add(me); return me; };
  tex.ems.forEach((e, i) => { const m = new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: e, emissive: new THREE.Color('#ffb060'), emissiveIntensity: 1.6, vertexColors: true, roughness: .92 }); ctx.glow?.push({ m, night: 1.6, day: .05 }); mesh(groups['wall' + i], m); });
  mesh(groups.stone, new THREE.MeshStandardMaterial({ map: stoneMap, vertexColors: true, roughness: .95 }));
  mesh(groups.roof, new THREE.MeshStandardMaterial({ map: roofTex, vertexColors: true, roughness: .85, side: THREE.DoubleSide }));
  mesh(groups.flat, new THREE.MeshStandardMaterial({ map: T.snowPhoto([1, 1]), vertexColors: true, roughness: .95 }));
  // chimneys on random roof triangles
  const cg = new THREE.BoxGeometry(.8, 2.2, .8), cm = new THREE.MeshStandardMaterial({ color: '#7a5648', roughness: .95 });
  const spots = []; for (const [b, ts] of roofTris){ const r = hash(b * 13); if (r % 10 < 4) continue; const cnt = 1 + (r % 3 === 0 ? 1 : 0); for (let i = 0; i < cnt; i++){ const t = ts[(hash(b * 31 + i) % ts.length)], p = t * 9; spots.push([(pos[p] + pos[p + 3] + pos[p + 6]) / 3, (pos[p + 1] + pos[p + 4] + pos[p + 7]) / 3, (pos[p + 2] + pos[p + 5] + pos[p + 8]) / 3]); } }
  const im = new THREE.InstancedMesh(cg, cm, spots.length), M = new THREE.Matrix4(); spots.forEach((s, i) => { M.makeTranslation(s[0], s[1] + .8, s[2]); im.setMatrixAt(i, M); }); im.userData.dynamic = true; scene.add(im);
  const sc = new THREE.InstancedMesh(new THREE.BoxGeometry(.95, .18, .95), new THREE.MeshStandardMaterial({ color: '#f1f5fb', roughness: 1 }), spots.length); spots.forEach((s, i) => { M.makeTranslation(s[0], s[1] + 1.95, s[2]); sc.setMatrixAt(i, M); }); sc.userData.dynamic = true; scene.add(sc);
  // pedestrian areas (lighter cobbles), lawn (snow)
  const cob = T.cobbleTextures(159), GS = 700, cx = (TOWN.bounds[0] + TOWN.bounds[1]) / 2, cz = (TOWN.bounds[2] + TOWN.bounds[3]) / 2;
  const addArea = (kinds, material, y) => {
    const P = [], I = [];
    for (const a of meta.areas){ if (!kinds.includes(a.k)) continue; const o = P.length / 3; for (let i = 0; i < a.v.length; i += 2) P.push(a.v[i], y, a.v[i + 1]); for (const q of a.i) I.push(q + o); }
    if (!P.length) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const uv = []; for (let i = 0; i < P.length; i += 3) uv.push((P[i] - cx) / GS + .5, .5 - (P[i + 2] - cz) / GS); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(I);
    // triangle winding: make sure normals point up
    geo.computeVertexNormals(); const nrm = geo.attributes.normal; if (nrm.getY(0) < 0){ const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3){ const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } geo.computeVertexNormals(); }
    const me = new THREE.Mesh(geo, material); me.receiveShadow = true; scene.add(me); };
  addArea(['areas_pedestrian', 'areas_footway'], new THREE.MeshStandardMaterial({ map: cob.map, bumpMap: cob.bump, bumpScale: 1.2, color: '#c8bfae', roughness: .7, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .012);
  addArea(['vegetation'], new THREE.MeshStandardMaterial({ map: T.snowPhoto([20, 20]), color: '#eef3fa', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), .02);
  return { centre: [cx, cz], size: GS, cobRep: 159 };
}
