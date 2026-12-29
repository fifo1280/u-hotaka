// v11: food, glossy sauces that really flow over it, and the liquid streams used by every pour in the stall
import * as THREE from 'three';
import * as T from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENV, PM, dress, sauceMat } from './mats.js';
import { modelPart } from './models.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3, ss = THREE.MathUtils.smoothstep;
const rngOf = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const SAUCE = { cokolada: '#3a190b', bila: '#efdcb4', nutella: '#5a2c12', oreo: '#e9e2d6', karamel: '#bf6a14', jahody: '#b81226' };

// grid helper: f(i, j) → { p, n, c?, d?, h? }
function grid(nu, nv, f){
  const N = (nu + 1) * (nv + 1), P = new Float32Array(N * 3), Q = new Float32Array(N * 3), U = new Float32Array(N * 2), C = new Float32Array(N * 3), D = new Float32Array(N * 2), I = [];
  for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++){ const o = f(i / nu, j / nv); o.p.toArray(P, k * 3); o.n.toArray(Q, k * 3); U[k * 2] = o.u ?? i / nu; U[k * 2 + 1] = o.v ?? j / nv; const c = o.c ?? 1; C[k * 3] = c; C[k * 3 + 1] = c * (o.cg ?? 1); C[k * 3 + 2] = c * (o.cb ?? 1); D[k * 2] = o.d ?? 0; D[k * 2 + 1] = o.h ?? 0; }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++){ const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 2)); g.setIndex(I); return g;
}
const fixNormals = g => { const a = g.attributes.normal.array.slice(); g.computeVertexNormals(); const n = g.attributes.normal; let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * n.array[i]; if (s < 0){ const x = g.index.array; for (let i = 0; i < x.length; i += 3){ const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); }
  // a vertex that only touches collapsed triangles gets a zero normal → NaN pixels that bloom spreads over the whole picture
  const w = g.attributes.normal, f = s < 0 ? -1 : 1; for (let i = 0; i < w.count; i++) if (w.getX(i) ** 2 + w.getY(i) ** 2 + w.getZ(i) ** 2 < .5) w.setXYZ(i, a[i * 3] * f || 0, a[i * 3 + 1] * f || 1e-3, a[i * 3 + 2] * f || 0);
  return g; };

// ---------- one churro as a function: s = 0 (tip) … 1 (foot), a = angle ----------
function churroFn(st){
  const d = new V3(...st.d).normalize(), x = new V3(d.z, 0, -d.x); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = new V3().crossVectors(d, x), tip = new V3(...st.b).addScaledVector(d, st.L), r = st.r;
  return (s, a, off = 0) => { const l = s * st.L, e = Math.min(l, st.L - l) / (r * .8), cap = e < 1 ? Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)) : 1;
    const ridge = Math.pow(Math.abs(Math.cos((a + st.tw + s * .5) * 4)), .8), rr = (r * (.74 + .3 * ridge * (1 - off * 60)) + off) * Math.max(cap, 0) , b = Math.sin(s * Math.PI) * st.bend;
    const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)), p = tip.clone().addScaledVector(d, -l).addScaledVector(x, b).addScaledVector(n, rr);
    if (e < 1) n.multiplyScalar(cap).addScaledVector(d, (1 - cap) * (l < st.L / 2 ? 1 : -1)).normalize(); return { p, n, ridge }; };
}
const churroGeo = (st, nu = 16, nv = 40) => { const F = churroFn(st), bow = k => k < .12 ? k * .5 : k > .88 ? 1 - (1 - k) * .5 : .06 + (k - .12) * (.88 / .76);
  return fixNormals(grid(nu, nv, (i, j) => { const s = bow(i), a = j * TAU, q = F(s, a); return { p: q.p, n: q.n, u: s * st.L * 9, v: j * .8 + st.tw, c: .56 + .44 * q.ridge, cg: .84 + .16 * q.ridge, cb: .7 + .3 * q.ridge }; })); };
// sauce shell over the tip of a churro: aD.x = when the liquid front arrives (0…1), aD.y = its thickness
function coatGeo(st, order, seed, len = .62, slot = .5){
  const F = churroFn(st), R = rngOf(seed * 977 + 5), k = Array.from({ length: 5 }, () => [R() * TAU, .05 + R() * .11, .55 + R() * .45]);
  const L = a => { let l = .5; for (const [c, w, h] of k){ const d = Math.atan2(Math.sin(a - c), Math.cos(a - c)); l = Math.max(l, .5 + .5 * h * Math.exp(-((d / (w + .16)) ** 2))); } return l * len; };
  return fixNormals(grid(26, 40, (i, j) => { const a = j * TAU, l = L(a), s = i * len * 1.02, q = F(s, a, 0), t = s / l;
    const h = .0013 + .0014 * ss(t, .55, .95) + .0012 * (1 - q.ridge);   // fills the grooves, gathers into drops at the lower edge
    return { p: q.p, n: q.n, d: order * (1 - slot) + slot * t, h: t > 1 ? -.002 : h }; }));
}
// material whose liquid front moves with uP (0 = dry, 1 = fully covered)
export function flowMat(color, o = {}){
  const m = new THREE.MeshStandardMaterial({ color, roughness: .15, envMap: ENV.inside, envMapIntensity: 1.1, ...o }), u = { value: 1 }; m.userData = { envI: 1.1, uP: u, noBake: true };
  m.onBeforeCompile = sh => { sh.uniforms.uP = u; sh.vertexShader = 'uniform float uP; attribute vec2 aD;\n' + sh.vertexShader.replace('#include <begin_vertex>', `float f_ = (uP * 1.12 - aD.x) / .07; float w_ = clamp(f_, 0., 1.); w_ = w_ * w_ * (3. - 2. * w_);
      float lip_ = exp(-(f_ - 1.2) * (f_ - 1.2) * .9) * step(uP, .999);
      vec3 transformed = position + normal * (aD.y <= 0. ? -.0022 : mix(-.0022, aD.y * (1. + .7 * lip_), w_));`); };
  m.customProgramCacheKey = () => 'flow11'; return m;
}

// ---------- layouts (shared by the game items and the pouring animation) ----------
const CONE = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * TAU + .3, o = i < 5 ? 1 : 0; return { b: [Math.cos(a) * .011 * o, .052 + (i % 2) * .004, Math.sin(a) * .011 * o], d: [Math.cos(a) * .135 * o, 1, Math.sin(a) * .135 * o], L: [.205, .19, .2, .185, .198, .215][i], r: .0112, tw: i * 1.3, bend: i % 2 ? .004 : -.003 }; });
const PILE = Array.from({ length: 6 }, (_, i) => { const lay = i < 4 ? 0 : 1, z = lay ? (i - 4.5) * .025 : (i - 1.5) * .0245; return { b: [-.1 + (i % 2) * .006, .0125 + lay * .0195, z], d: [1, 0, (i % 3 - 1) * .015], L: .2, r: .0112, tw: i, bend: .002 }; });
const PF = (() => { const a = []; for (let i = 0; i < 12; i++){ const l = i < 6 ? 0 : i < 10 ? 1 : 2; const x = l === 0 ? (i % 3 - 1) * .0285 : l === 1 ? ((i - 6) % 2 - .5) * .031 : (i - 10.5) * .029, z = l === 0 ? (i < 3 ? -1 : 1) * .0142 : l === 1 ? (i < 8 ? -1 : 1) * .0138 : 0; a.push([x, .0085 + l * .0118, z, (i * 7 % 5 - 2) * .05, (i * 3 % 5 - 2) * .05]); } return a; })();
export const coneTips = () => CONE.map(s => { const d = new V3(...s.d).normalize(); return new V3(s.b[0] + d.x * s.L, 0, s.b[2] + d.z * s.L); });
const once = {}, G = (k, f) => once[k] ??= f();
const strip = g => { g.deleteAttribute('aD'); return g; };
export const coneSticks = () => G('cs', () => strip(mergeGeometries(CONE.map(s => churroGeo(s)))));
export const pileSticks = () => G('ps', () => strip(mergeGeometries(PILE.map(s => churroGeo(s)))));
export const stickGeo = (L = .22, i = 0) => G('st' + L + i, () => strip(churroGeo({ b: [-L / 2, 0, 0], d: [1, 0, 0], L, r: .0115, tw: i * 2, bend: .003 })));
const coneCoat = () => G('cc', () => mergeGeometries(CONE.map((s, i) => coatGeo(s, [.1, .55, .9, .75, .3, 1][i], i + 2))));
// poffertje: little pillow, golden top and bottom, pale waist
const pfProf = [[0, -1], [.45, -.98], [.8, -.8], [.97, -.35], [1, .05], [.93, .5], [.72, .84], [.4, .98], [0, 1]];
export const pfGeo = (r = .0165, h = .0062) => G('pf' + r, () => strip(fixNormals(grid(16, 22, (i, j) => { const x = i * 8, k = Math.min(7, Math.floor(x)), f = x - k, R = pfProf[k][0] + (pfProf[k + 1][0] - pfProf[k][0]) * f, y = pfProf[k][1] + (pfProf[k + 1][1] - pfProf[k][1]) * f, a = j * TAU, w = 1 + .035 * Math.sin(a * 3 + 1) + .02 * Math.sin(a * 5);
  const waist = 1 - Math.exp(-((y / .42) ** 2)), top = Math.exp(-((R - .35) ** 2) * 9); return { p: new V3(R * r * w * Math.cos(a), y * h, R * r * w * Math.sin(a)), n: new V3(R * Math.cos(a), y, R * Math.sin(a)).normalize(), u: R * Math.cos(a) * .5, v: R * Math.sin(a) * .5 + y * .1, c: 1.12 - .3 * waist - .1 * top, cg: 1 - .2 * waist, cb: 1 - .42 * waist }; }))));
const place = (g, [x, y, z, rx, rz]) => g.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, x * 90, rz)).setPosition(x, y, z));
const pfPile = () => G('pp', () => mergeGeometries(PF.map(p => place(pfGeo(), p))));
function capGeo(r, h, seed, order, slot, edge = .8, thick = 1){   // sauce cap over a pancake / fritter, running over the edge in drips
  const R = rngOf(seed * 131 + 7), ph = [R() * TAU, R() * TAU, R() * TAU];
  return fixNormals(grid(14, 30, (i, j) => { const a = j * TAU, l = edge * (1 + .16 * Math.sin(a * 3 + ph[0]) + .14 * Math.sin(a * 5 + ph[1]) + .08 * Math.sin(a * 8 + ph[2])), s = i * 1.32, q = Math.min(1.32, s), th = q * 1.15, x = Math.sin(Math.min(th, 1.57)) * 1.02, y = th < 1.57 ? Math.pow(Math.cos(th), .55) : -(th - 1.57) * 1.5, t = s / (l * 1.12);
    return { p: new V3(x * r * Math.cos(a), y * h, x * r * Math.sin(a)), n: new V3(x * Math.cos(a), Math.max(.12, y + .25), x * Math.sin(a)).normalize(), d: order * (1 - slot) + slot * t, h: t > 1 ? -.002 : (.0011 + .0012 * ss(t, .6, .95)) * thick }; })); }
const pfCoat = (seed, thick, edge) => G('pc' + seed + thick, () => mergeGeometries(PF.map((p, i) => i < 3 ? null : place(capGeo(.0165, .0062, i + seed, ((p[0] + .03) / .06) * .8 + (i % 3) * .08, .45, edge, thick), p)).filter(Boolean)));
export const krapfenGeo = () => G('kr', () => strip(fixNormals(grid(26, 34, (i, j) => { const th = i * Math.PI, a = j * TAU, d = new V3(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a));
  const f = Math.sin(d.x * 5 + 1) * Math.cos(d.z * 6 + 2) * .06 + Math.sin(d.x * 11 + d.y * 7) * Math.sin(d.z * 12 + 1) * .045 + Math.sin(d.x * 21 - d.z * 17 + d.y * 13) * .016, r = 1 + f, sq = d.y < 0 ? .62 : .72;
  return { p: new V3(d.x * r * .041, d.y * r * .041 * sq, d.z * r * .041), n: d, u: d.x * .8 + d.y * .3, v: d.z * .8, c: .74 + f * 3.2, cg: .92 + f * 1.6, cb: .85 + f * 2 }; }))));

// ---------- textures + materials ----------
let _su = null;
function sugarSkin(){ if (_su) return _su; const im = T.PH.dough, c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); if (im) g.drawImage(im, 0, 0, 256, 256); else { g.fillStyle = '#e0c090'; g.fillRect(0, 0, 256, 256); }
  const R = rngOf(77); for (let i = 0; i < 5200; i++){ const b = R(); g.fillStyle = b < .16 ? `rgba(120,62,24,${.35 + R() * .4})` : `rgba(255,${246 + R() * 9 | 0},${228 + R() * 24 | 0},${.45 + R() * .55})`; const s = .8 + R() * 1.7; g.fillRect(R() * 256, R() * 256, s, s); }
  _su = new THREE.CanvasTexture(c); _su.colorSpace = THREE.SRGBColorSpace; _su.wrapS = _su.wrapT = THREE.RepeatWrapping; return T.fr(_su); }
export const doughMat = (color, sugar) => new THREE.MeshStandardMaterial({ map: sugar ? sugarSkin() : T.photo('dough', [1, 1]), color, vertexColors: true, roughness: sugar ? .85 : .62 });
const fryCol = q => { const c = new THREE.Color('#f7e3ae'), g = new THREE.Color('#d98a34'), b = new THREE.Color('#2b1206'); return q <= 1 ? c.lerp(g, Math.max(0, q) ** .8) : g.lerp(b, Math.min(1, (q - 1) / .55)); };
export { fryCol };
let _cg = null, _cm = null;
export function paperCone(){
  const g = new THREE.Group();
  _cg ??= (() => { const H = .185, outer = grid(6, 40, (i, j) => { const a = j * TAU * 1.12 - .6, r = .0025 + i * (.0475 - .0012 * j), y = i * H * (1 + .03 * Math.sin(a * 1 + .5) * i); return { p: new V3(Math.sin(a) * r, y, Math.cos(a) * r), n: new V3(Math.sin(a), -.25, Math.cos(a)).normalize(), u: j * 1.12 - .09, v: i }; });
    outer.deleteAttribute('aD'); outer.deleteAttribute('color'); return fixNormals(outer); })();
  _cm ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), k = T.PH.cardboard; if (k) x.drawImage(k, 0, 0, 1024, 512); else { x.fillStyle = '#c9a064'; x.fillRect(0, 0, 1024, 512); }
    x.fillStyle = 'rgba(158,26,38,.92)'; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 36, 1024, 7); x.textAlign = 'center';
    for (const cx of [170, 512, 854]){ x.font = '900 46px Nunito, Arial'; x.fillText('U HOŤÁKA', cx, 122); x.font = '700 24px Nunito, Arial'; x.fillText('★ CHURROS ★', cx, 160); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: T.fr(t), side: THREE.DoubleSide, roughness: .88 }); })();
  g.add(new THREE.Mesh(_cg, _cm)); return g;
}
const boat = big => { const b = modelPart('kitchen', big ? 'BoatBig' : 'Boat'); const g = new THREE.Group(); if (b){ dress(b); g.add(b); } return g; };
let _butter = null;
const crumbMesh = (n, col, spots, s0) => { const im = new THREE.InstancedMesh(G('crumb', () => new THREE.IcosahedronGeometry(1, 0)), new THREE.MeshStandardMaterial({ color: col, roughness: .85, flatShading: true }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), R = rngOf(9 + n);
  for (let i = 0; i < n; i++){ q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)); const s = s0 * (.6 + R() * .8); m.compose(spots(i, R), q, new V3(s, s * .8, s)); im.setMatrixAt(i, m); } return im; };

// ---------- the thing you hold / that lies on the counter ----------
export function itemMesh(it){
  const g = new THREE.Group(), flow = [], sauce = (geo, c, o) => { const m = new THREE.Mesh(geo, flowMat(c, o)); g.add(m); flow.push(m.material.userData.uP); return m; };
  const extras = []; g.userData = { flow, extras, char: true };
  if (it.type === 'churros'){
    const m = doughMat(fryCol(it.q ?? 1).multiplyScalar(1.12), it.sugar);
    if (it.cone){ g.add(paperCone()); g.add(new THREE.Mesh(coneSticks(), m));
      if (it.v && it.v !== 'none'){ sauce(coneCoat(), SAUCE[it.v]);
        if (it.v === 'oreo'){ const F = CONE.map(churroFn), c = crumbMesh(54, '#211815', (i, R) => F[i % 6](.03 + R() * .34, R() * TAU, .0022).p, .0022); g.add(c); extras.push(c); } } }
    else { const n = it.batch || 1, b = boat(true); g.add(b); const s = new THREE.Mesh(pileSticks(), m); s.position.y = .003; g.add(s); if (n > 1){ const s2 = new THREE.Mesh(pileSticks(), m); s2.position.set(.004, .043, .0); s2.scale.set(.94, 1, .8); g.add(s2); } }
  } else if (it.type === 'poffertjes'){
    g.add(boat(false)); const p = new THREE.Mesh(pfPile(), doughMat(it.q > 1.35 ? '#6a3a18' : '#f0b868')); p.position.y = .002; g.add(p);
    if (it.v){ const w = it.v === 'cukr', s = sauce(pfCoat(w ? 40 : 11, w ? .55 : 1.25, w ? .82 : .95), w ? '#ffffff' : SAUCE[it.v], w ? { roughness: .95, envMapIntensity: .1 } : {}); s.position.y = .002;
      if (w){ _butter ??= new THREE.BoxGeometry(.015, .007, .013); const b = new THREE.Mesh(_butter, sauceMat('#f2c23c')); b.position.set(.002, .0435, .001); b.rotation.set(.05, .5, .08); g.add(b); extras.push(b); }
      if (it.v === 'jahody') [[-.021, .0445, .004, .5], [.004, .0465, -.006, -.4], [.026, .0435, .005, 1.1]].forEach(([x, y, z, r]) => { const b = berry(); b.position.set(x, y, z); b.rotation.set(1.2, r, r * .5); g.add(b); extras.push(b); });
      if (it.v === 'nutella'){ const c = crumbMesh(26, '#c98a4a', (i, R) => { const p = PF[4 + i % 8], a = R() * TAU, r = R() * .011; return new V3(p[0] + Math.cos(a) * r, p[1] + .0102, p[2] + Math.sin(a) * r); }, .0016); g.add(c); extras.push(c); } }
  } else if (it.type === 'apfelkrapfen'){
    g.add(boat(true)); const m = doughMat(it.sugar ? '#f0b26c' : '#dc9048', it.sugar); [[-.052, .031, .004, .4], [.052, .031, -.004, 2], [0, .072, 0, 1.1]].forEach(([x, y, z, r]) => { const k = new THREE.Mesh(krapfenGeo(), m); k.position.set(x, y, z); k.rotation.y = r; k.scale.setScalar(.98); g.add(k); });
    g.userData.dust = q => { if (q <= 0) return; if (!g.userData.sg){ g.userData.sg = doughMat('#eaa45c', true); m.userData.c0 = m.color.clone(); } m.color.lerpColors(m.userData.c0, g.userData.sg.color, q); if (q > .45 && m.map !== g.userData.sg.map){ m.map = g.userData.sg.map; m.roughness = .85; m.needsUpdate = true; } };
  } else {
    const b = modelPart('kitchen', 'Mug'); if (b){ dress(b); g.add(b); }
    const l = new THREE.Mesh(new THREE.CircleGeometry(.0355, 28), sauceMat('#4a2210')); l.rotation.x = -Math.PI / 2; l.position.y = .082; g.add(l);
    const cream = new THREE.Mesh(creamGeo(), new THREE.MeshStandardMaterial({ color: '#fff6e6', roughness: .55 })); cream.position.y = .081; g.add(cream); extras.push(cream);
    const c = crumbMesh(30, '#4a2210', (i, R) => { const a = R() * TAU, r = .006 + R() * .02; return new V3(Math.cos(a) * r, .081 + .031 * (1 - r / .03) + .0035, Math.sin(a) * r); }, .0013); g.add(c); extras.push(c);
  }
  g.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; o.userData.dynamic = true; } });
  return g;
}
const creamGeo = () => G('cream', () => strip(fixNormals(grid(30, 40, (i, j) => { const a = j * TAU, y = i * .032, r = .0305 * Math.pow(1 - i, .62) * (1 + .12 * Math.cos((a - i * 7) * 6)) * (1 + .1 * Math.sin(i * 19)); return { p: new V3(Math.cos(a) * r, y, Math.sin(a) * r), n: new V3(Math.cos(a), .5, Math.sin(a)).normalize() }; }))));
const berryM = () => once.bm ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c4122a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f0c860'; for (let i = 0; i < 40; i++) x.fillRect((i % 8) * 8 + (i >> 3) % 2 * 4, (i >> 3) * 12 + 4, 1.6, 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = sauceMat('#ffffff').clone(); m.map = t; m.roughness = .25; return m; })();
const berry = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(G('berry', () => new THREE.LatheGeometry([[0, -.011], [.0035, -.0095], [.0068, -.004], [.0082, .001], [.0072, .0055], [.003, .0075], [0, .0072]].map(p => new THREE.Vector2(...p)), 16)), berryM())); const l = new THREE.Mesh(G('leaf', () => new THREE.ConeGeometry(.0062, .0022, 5)), PM('Green')); l.position.y = .0078; g.add(l); return g; };
export const setFlow = (item, k) => { for (const u of item.userData.flow) u.value = k; for (const e of item.userData.extras) e.visible = k > .6; };

// ---------- liquid stream: accelerates and thins as it falls, coils a little where it lands ----------
export class Stream {
  constructor(parent, color, o = {}){
    this.nu = 26; this.nv = 10; const n = (this.nu + 1) * (this.nv + 1), I = []; for (let i = 0; i < this.nu; i++) for (let j = 0; j < this.nv; j++){ const a = i * (this.nv + 1) + j, b = a + this.nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setIndex(I);
    this.mesh = new THREE.Mesh(this.geo, o.mat || new THREE.MeshStandardMaterial({ color, roughness: .14, envMap: ENV.inside, envMapIntensity: 1.1 })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.dynamic = true; this.r = o.r || .0042; this.coil = o.coil ?? .004; this.push = o.push ?? .35;
    // where it lands: a little moving puddle ring
    this.pool = new THREE.Mesh(G('pool', () => new THREE.SphereGeometry(1, 18, 10)), this.mesh.material); this.pool.visible = false; this.pool.userData.dynamic = true; parent.add(this.mesh, this.pool);
  }
  color(c){ this.mesh.material.color.set(c); }
  hide(){ this.mesh.visible = this.pool.visible = false; }
  // a → b, head = how far it has fallen (0…1), tail = how much of the top has already run out (0…1)
  set(a, b, t, head = 1, tail = 0, width = 1){
    const on = head > .02 && tail < .98 && width > .02; this.mesh.visible = on; this.pool.visible = on && head > .97; if (!on) return;
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    for (let i = 0, k = 0; i <= this.nu; i++){
      const f = i / this.nu, u = tail + (head - tail) * f, fall = u * u * (1 - this.push) + u * this.push, h = 1 - (1 - u) ** 2.2, w = this.coil * u ** 5, ph = t * 21 - u * 9;
      const x = a.x + dx * h + Math.cos(ph) * w, y = a.y + dy * fall, z = a.z + dz * h + Math.sin(ph) * w;
      let r = this.r * width * (1.25 - .62 * Math.sqrt(u) + .07 * Math.sin(u * 26 - t * 17)); if (head < 1 && f > .86) r *= 1.35 * Math.sqrt(Math.max(0, 1 - ((f - .9) / .1) ** 2)) || .02; if (tail > 0 && f < .15) r *= f / .15;
      for (let j = 0; j <= this.nv; j++, k++){ const q = j / this.nv * TAU, c = Math.cos(q), s = Math.sin(q); P.setXYZ(k, x + c * r, y, z + s * r); N.setXYZ(k, c, .12, s); }
    }
    P.needsUpdate = N.needsUpdate = true;
    if (this.pool.visible){ const s = this.r * width * (2.1 + .25 * Math.sin(t * 15)); this.pool.position.set(b.x, b.y, b.z); this.pool.scale.set(s, s * .42, s); }
  }
}
// ---------- falling crumbs / sugar ----------
export class Sprinkle {
  constructor(parent, n = 90, s = .0012){ this.n = n; this.s = s; this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 }), n); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.dynamic = true; this.m = new THREE.Matrix4(); this.rnd = Array.from({ length: n }, (_, i) => { const R = rngOf(i * 71 + 3); R(); return [R(), R(), R(), R()]; }); parent.add(this.mesh); }
  hide(){ this.mesh.visible = false; }
  set(a, y, spread, t, amount = 1, size = 1, rate = 2.1){ this.mesh.visible = amount > .01; if (!this.mesh.visible) return;
    this.rnd.forEach(([p, q, r, s], i) => { const f = (t * rate * (.8 + s * .4) + p) % 1, h = f * f, k = i < this.n * amount ? this.s * size * (.6 + s * .8) : 0, an = q * TAU, R = Math.sqrt(r) * spread * (.45 + .55 * f); this.m.makeScale(k, k, k).setPosition(a.x + Math.cos(an) * R, a.y + (y - a.y) * h, a.z + Math.sin(an) * R); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; }
}
