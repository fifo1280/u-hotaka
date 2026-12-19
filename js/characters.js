// Characters v3 – detailed procedural people, rendered as ONE skinned mesh each (1 draw call per person).
// Smooth limbs (elbows / knees bend without gaps), faces with eyelids, brows, lips, real hair volumes,
// branded winter clothing (fictional brands drawn into a shared logo atlas).
import * as THREE from 'three';
import { PH } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const clamp01 = x => Math.max(0, Math.min(1, x));
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const lum = c => { const k = new THREE.Color(c); return k.r * .3 + k.g * .59 + k.b * .11; };

// ---------- logo atlas (fictional brands) ----------
const TILE = 8; // 8x8 tiles, 128px each
function makeAtlas(){
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const at = (i, f) => { const x = (i % TILE) * 128, y = Math.floor(i / TILE) * 128; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(g); g.restore(); };
  at(0, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); });
  const tick = col => g => { g.fillStyle = col; g.beginPath(); g.moveTo(8, 70); g.quadraticCurveTo(22, 96, 44, 92); g.quadraticCurveTo(80, 84, 122, 38); g.quadraticCurveTo(78, 70, 46, 76); g.quadraticCurveTo(28, 80, 8, 70); g.fill(); };
  at(1, tick('#ffffff')); at(2, tick('#111111'));
  at(3, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 78); g.lineTo(46, 30); g.lineTo(64, 52); g.lineTo(80, 36); g.lineTo(118, 78); g.lineTo(100, 78); g.lineTo(80, 54); g.lineTo(64, 72); g.lineTo(46, 50); g.lineTo(28, 78); g.fill(); g.font = '700 22px Arial'; g.textAlign = 'center'; g.fillText('NORTH PEAK', 64, 104); });
  at(4, g => { g.fillStyle = '#c8202f'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.font = '800 26px Arial'; g.textAlign = 'center'; g.fillText('ARKTIS', 64, 74); });
  at(5, g => { g.fillStyle = '#d0121b'; g.fillRect(4, 36, 120, 54); g.fillStyle = '#fff'; g.font = 'italic 900 44px Arial'; g.textAlign = 'center'; g.fillText('DRIP', 64, 80); });
  at(6, g => { g.fillStyle = '#fff'; g.font = '900 30px Georgia'; g.textAlign = 'center'; g.fillText('GÖRLITZ', 64, 58); g.font = '700 20px Georgia'; g.fillText('EST. 1071', 64, 86); });
  at(7, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 46, 40, 14, -.35, 0, 7); g.fill(); g.fillStyle = '#f2b24a'; g.beginPath(); g.ellipse(64, 46, 34, 9, -.35, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 23px Arial'; g.textAlign = 'center'; g.fillText('U HOŤÁKA', 64, 96); });
  at(8, g => { g.fillStyle = '#fff'; g.fillRect(4, 30, 120, 34); g.fillStyle = '#dc143c'; g.fillRect(4, 64, 120, 34); g.fillStyle = '#111'; g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('POLSKA', 64, 58); });
  at(9, g => { g.fillStyle = '#fff'; g.font = '800 italic 26px Arial'; g.textAlign = 'center'; g.fillText('SNOWLINE', 64, 60); g.fillRect(14, 70, 100, 5); });
  at(10, g => { g.fillStyle = '#111'; g.font = '800 italic 26px Arial'; g.textAlign = 'center'; g.fillText('SNOWLINE', 64, 60); g.fillRect(14, 70, 100, 5); });
  at(11, g => { g.fillStyle = '#fff'; for (let i = 0; i < 3; i++){ g.save(); g.translate(30 + i * 30, 90); g.rotate(-.5); g.fillRect(-6, -60, 14, 64); g.restore(); } });
  at(12, g => { g.fillStyle = '#111'; for (let i = 0; i < 3; i++){ g.save(); g.translate(30 + i * 30, 90); g.rotate(-.5); g.fillRect(-6, -60, 14, 64); g.restore(); } });
  for (const [i, n] of [[13, 'hairg'], [14, 'linenG'], [15, 'leatherG'], [16, 'knitG'], [17, 'denimG'], [18, 'nylonG'], [19, 'furG'], [20, 'woolG'], [21, 'cottonG'], [22, 'fleeceG'], [23, 'corduroyG'], [24, 'rubberG']]) at(i, g => { if (PH[n]) g.drawImage(PH[n], 0, 0, 128, 128); else { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 128, 128); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
let ATLAS = null;
export const LOGOS = { wool: 20, cotton: 21, fleece: 22, cord: 23, rubber: 24, denim: 17, nylon: 18, fur: 19, knit: 16, hair: 13, linen: 14, leather: 15, white: 0, tick: 1, tickB: 2, peak: 3, arktis: 4, drip: 5, gorlitz: 6, hotak: 7, polska: 8, snow: 9, snowB: 10, bars: 11, barsB: 12 };
const tileUV = i => { const c = i % TILE, r = Math.floor(i / TILE); return [c / TILE, 1 - (r + 1) / TILE, (c + 1) / TILE, 1 - r / TILE]; };
const WHITE_UV = (() => { const [u0, v0, u1, v1] = tileUV(0); return [(u0 + u1) / 2, (v0 + v1) / 2]; })();

let BLOB = null;
function blobMat(){
  if (!BLOB){ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    BLOB = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  return BLOB;
}
// ---------- photo faces (assets/tex/faces.webp, 91 real faces) ----------
export const FACE = { data: null, tex: null, mat: null };
export async function loadFaces(){
  try {
    const [data, img] = await Promise.all([fetch('assets/tex/faces.json').then(r => r.json()), new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/tex/faces.webp?v=2'; })]);
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; FACE.tex = t; FACE.data = data; FROWS = Math.round(img.height / 160);
    FACE.mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .72, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  } catch (e){ console.warn('faces unavailable', e); }
}
const FCOLS = 10; let FROWS = 11;
function faceGeo(k, HC, HR, headDeform){
  const NX = 16, NY = 14, A = .9, y0 = 1.553, y1 = 1.745, pos = [], uv = [], idx = [], v = new THREE.Vector3();
  const c = k % FCOLS, r = Math.floor(k / FCOLS);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++){
    const az = -A + 2 * A * i / NX, t = j / NY, yy = y1 - t * (y1 - y0);
    const uy = THREE.MathUtils.clamp((yy - HC.y) / (HR * 1.16), -.985, .985), rho = Math.sqrt(1 - uy * uy);
    v.set(rho * Math.sin(az), uy, rho * Math.cos(az)); headDeform(v);
    pos.push(HC.x + v.x * HR * 1.12, HC.y + v.y * HR * 1.16, HC.z + v.z * HR * 1.06 * 1.12);
    uv.push((c + i / NX) / FCOLS, 1 - (r + t) / FROWS);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let q = 0; q < n; q++){ si[q * 4] = BI.head; sw[q * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5;
  return g;
}
// faces that belong to exactly one character and never appear on a random person:
// 0 = Dawid, 83 = Hoťák, 91 Bryce, 92 Ace, 93 Ben, 94 Calin (faces.json entries may also carry x:1)
export const RESERVED_FACES = new Set([0, 83, 91, 92, 93, 94]);
// give a random look the identity (face, skin, hair, jacket colour) of a real photographed person
export function applyPhoto(L, k = null){
  if (!FACE.data) return L;
  const ageOk = f => L.age === 'child' ? f.a === 'c' : L.age === 'teen' ? f.a === 't' : L.age === 'senior' ? f.a === 's' : f.a === 'a';
  let f = k != null ? FACE.data[k] : null;
  if (!f){ const free = FACE.data.filter(x => !x.x && !RESERVED_FACES.has(x.k)); let pool = free.filter(x => !!x.f === L.female && ageOk(x)); if (!pool.length) pool = free.filter(x => !!x.f === L.female && (L.age === 'child' ? x.a === 't' : true)); if (!pool.length) pool = free; f = pick(pool); }
  L.photo = f.k; L.skin = f.s; L.beard = null; L.mustache = false; L.glasses = null; L.lipstick = null; L.freckles = false;
  if (f.h) L.hair.color = f.h; else L.hair.color = pick(['#14100d', '#2a1c13', '#3d2818']);
  if (f.t) L.hat = { type: 'beanie', color: f.t, color2: shade(f.t, .85), brand: null }; else if (['beanie', 'pompom', 'cap', 'bucket', 'headband', 'ushanka', 'flatcap', 'earmuffs'].includes(L.hat.type)) L.hat = { type: 'none' };
  if (f.c && L.top.type !== 'coat'){ const c = new THREE.Color(f.c); const l = lum(f.c); if (l > .08 && l < .9){ L.top.color = f.c; L.top.color2 = shade(f.c, .75); } }
  return L;
}

let SHARED_MAT = null;
export function charMaterial(){
  if (!SHARED_MAT){ ATLAS = ATLAS || makeAtlas(); SHARED_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, map: ATLAS, alphaTest: .5, roughness: .82, metalness: 0 }); }
  return SHARED_MAT;
}

// ---------- geometry ----------
const _fg = new Map();   // rounded finger segments of exact length (caps stay round), cached by size
function fingerGeo(r, len){ const k = Math.round(r * 1e4) + ':' + Math.round(len * 1e4); let g = _fg.get(k); if (!g){ g = new THREE.CapsuleGeometry(r, Math.max(.001, len - 2 * r), 2, 7); _fg.set(k, g); } return g; }
const G = {
  sph: new THREE.SphereGeometry(1, 20, 14), sphHi: new THREE.SphereGeometry(1, 32, 24), sphLo: new THREE.SphereGeometry(1, 9, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16), cap: new THREE.CapsuleGeometry(1, 1, 4, 10), tor: new THREE.TorusGeometry(1, .3, 8, 24),
  box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 14), plane: new THREE.PlaneGeometry(1, 1), circ: new THREE.CircleGeometry(1, 18),
};
// v7.3: size-based geometry LOD – tiny parts (eyes, fingers, buttons…) don't need 500+ triangles each
const LO = {
  s5: new THREE.SphereGeometry(1, 6, 4), s8: new THREE.SphereGeometry(1, 8, 6), s12: new THREE.SphereGeometry(1, 12, 8), s16: new THREE.SphereGeometry(1, 16, 12),
  cap: new THREE.CapsuleGeometry(1, 1, 2, 6), cap8: new THREE.CapsuleGeometry(1, 1, 3, 8), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cyl12: new THREE.CylinderGeometry(1, 1, 1, 12),
  tor: new THREE.TorusGeometry(1, .3, 5, 12), tor16: new THREE.TorusGeometry(1, .3, 6, 16), cone: new THREE.ConeGeometry(1, 1, 6), circ: new THREE.CircleGeometry(1, 10),
};
const LOD_SWAP = new Map([
  [G.sphHi, [[.03, LO.s8], [.06, LO.s12], [.115, G.sph]]], [G.sph, [[.012, LO.s5], [.03, LO.s8], [.06, LO.s12], [.1, LO.s16]]], [G.sphLo, [[.012, LO.s5]]],
  [G.cap, [[.015, LO.cap], [.04, LO.cap8]]], [G.cyl, [[.035, LO.cyl8], [.07, LO.cyl12]]], [G.tor, [[.04, LO.tor], [.08, LO.tor16]]], [G.cone, [[.015, LO.cone]]], [G.circ, [[.012, LO.circ]]],
]);
const _sv = new THREE.Vector3();
const lodGeo = (geo, m, k = 1) => { const t = LOD_SWAP.get(geo); if (!t || !m) return geo; _sv.setFromMatrixScale(m); const sc = (geo === G.cap || geo === G.cyl ? Math.max(_sv.x, _sv.z) : Math.max(_sv.x, _sv.y, _sv.z))  * k;   /* capsules/cylinders by radius */ for (const [lim, g] of t) if (sc < lim) return g; return geo; };
export const LOD_CAM = new THREE.Vector3(0, 1.6, 10);
export const LOD_CFG = { near: 64, out: 49, half: 576 };   // squared distances; the 'Minimální' quality pulls them in
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
const TF = (p = V(), r = [0, 0, 0], s = V(1, 1, 1)) => new THREE.Matrix4().compose(p, tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])), s);

class Builder {
  constructor(){ this.list = []; }
  // bone: index or fn(x,y,z) → [[bone, w], ...]; o: { tile, jit, deform(v) }
  add(geo, color, bone, m, o = {}){
    if (this.lo && !o.near){ const sc = m ? m.getMaxScaleOnAxis() : 1;   // far-LOD copy: drop sub-5mm details, coarser primitives
      if (!(LOD_SWAP.has(geo) && sc < .0055)) this.lo.push(this._geo(LOD_SWAP.has(geo) ? lodGeo(geo, m, .35) : geo, color, bone, m, o)); }
    this.list.push(this._geo(lodGeo(geo, m), color, bone, m, o)); return this;
  }
  _geo(geo, color, bone, m, o){
    const g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.index){ const n = g.attributes.position.count, idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); }
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const uv = g.attributes.uv;
    const tile = o.tile ?? this.defTile;
    if (tile != null){ const [u0, v0, u1, v1] = tileUV(tile); for (let i = 0; i < n; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); }
    else for (let i = 0; i < n; i++) uv.setXY(i, WHITE_UV[0], WHITE_UV[1]);
    if (o.deform){ const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < n; i++){ v.fromBufferAttribute(p, i); o.deform(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    if (m) g.applyMatrix4(m);
    const col = new THREE.Color(color), ca = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = g.attributes.position;
    for (let i = 0; i < n; i++){
      const j = o.jit ? 1 + (Math.random() - .5) * o.jit : 1;
      ca[i * 3] = col.r * j; ca[i * 3 + 1] = col.g * j; ca[i * 3 + 2] = col.b * j;
      if (typeof bone === 'number'){ si[i * 4] = bone; sw[i * 4] = 1; }
      else {
        const ws = bone(p.getX(i), p.getY(i), p.getZ(i)).filter(w => w[1] > 1e-4).slice(0, 4); let tot = 0; for (const w of ws) tot += w[1];
        ws.forEach((w, k) => { si[i * 4 + k] = w[0]; sw[i * 4 + k] = w[1] / (tot || 1); });
        if (!ws.length) sw[i * 4] = 1;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    return g;
  }
  merge(){ return mergeGeometries(this.list); }
}
// lathe from [[r, y], ...], elliptical cross-section
function lathe(pts, sx = 1, sz = 1, seg = 18){ const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, .0001), y)), seg); g.scale(sx, 1, sz); return g; }

// resample a lathe profile and add horizontal quilting ridges (puffer jackets)
function quilt(prof, amp, period){
  const out = [];
  for (let i = 1; i < prof.length; i++){
    const [r0, y0] = prof[i - 1], [r1, y1] = prof[i], n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / (period / 4)));
    for (let k = 0; k < n; k++){ const t = k / n, y = y0 + (y1 - y0) * t, r = r0 + (r1 - r0) * t; out.push([r * (1 + amp / Math.max(.05, r) * (Math.abs(Math.sin(y / period * Math.PI)) - .5) * 2.2), y]); }
  }
  out.push(prof[prof.length - 1]); return out;
}

// ---------- palettes ----------
export const SKIN = ['#f6d9c4', '#efc7a8', '#e7b892', '#d9a47c', '#c48a62', '#a46e4a', '#7f5236', '#5e3b26', '#fbe3d2'];
export const HAIRC = ['#14100d', '#2a1c13', '#3d2818', '#5a3a20', '#7a5230', '#9c6e3e', '#c49a62', '#e0c48a', '#8e3a22', '#b5562e', '#2b2b33'];
const JACKET = ['#18181b', '#1f2a40', '#2f3b2c', '#4a4f55', '#c2b49a', '#a87a4a', '#6a1f26', '#e9e6df', '#3c4a5c', '#5b4a3a', '#20343a', '#7b6a58', '#d9a13b', '#8a2d2d', '#2d5a87', '#c4566a', '#e2dcd0', '#344d3e'];
const KNIT = ['#c8202f', '#efe6d4', '#22355e', '#2f5a3c', '#d4952a', '#5a3a6e', '#e88aa6', '#1a1a1a', '#8fb7cf', '#d35a2a', '#7a7a7a', '#a8323e'];
const PANTS = ['#1c2433', '#283548', '#3d4f6a', '#16161a', '#2c2c30', '#4a4038', '#5a5f66', '#3a2f2a', '#6b5d4f', '#1f2b24'];
const BRANDS = ['tick', 'tick', 'peak', 'peak', 'arktis', 'drip', 'snow', 'gorlitz', 'bars', null, null];
export const HAIR_STYLES = ['short', 'fade', 'curly', 'curtains', 'quiff', 'sidepart', 'buzz', 'long', 'wavy', 'ponytail', 'bun', 'bob', 'afro', 'braids', 'mullet', 'bald'];

export function randomLook(o = {}){
  // Avaturn / TRELLIS people mix with the photo people in proportion, so a few new 3D people don't clone themselves across the whole crowd
  const nA = AV.data ? AV.data.length : 0, nP = PEOPLE.data ? PEOPLE.data.filter(p => !p.crew).length : 0;
  const L = applyPhoto(randomLook0(o)), a = nA && Math.random() < nA / (nA + nP) ? pickAvatar(o) : null;
  if (a != null){ const p = AV.data[a]; L.avatar = a; L.female = !!p.f; L.age = p.a; return L; }   // v10: Avaturn 3D people come first
  const i = pickPerson(o);
  if (i != null){ const p = PEOPLE.data[i]; L.decal = i; L.female = !!p.f; L.age = p.a; L.mirror = !NO_MIRROR.has(p.k) && chance(.5); }
  return L;
}
export function baseLook(o = {}){ return randomLook0(o); }
function randomLook0(o = {}){
  const age = o.age ?? pick(['child', 'teen', 'teen', 'adult', 'adult', 'adult', 'adult', 'senior', 'senior']);
  const female = o.female ?? chance(.5);
  let style = pick(HAIR_STYLES);
  if (!female && ['bun', 'ponytail', 'braids', 'long', 'bob', 'wavy'].includes(style) && chance(.85)) style = pick(['short', 'fade', 'curly', 'curtains', 'quiff', 'sidepart', 'buzz']);
  if (female && ['bald', 'buzz', 'fade', 'mullet'].includes(style)) style = pick(['long', 'bob', 'ponytail', 'bun', 'wavy', 'curly', 'braids']);
  if (age === 'senior' && !female && chance(.45)) style = pick(['bald', 'short', 'sidepart']);
  const top = pick(age === 'senior' ? ['coat', 'coat', 'parka', 'puffer', 'wool'] : age === 'child' ? ['puffer', 'puffer', 'ski', 'parka'] : ['puffer', 'puffer', 'parka', 'coat', 'hoodie', 'track', 'ski', 'vest', 'wool', 'bomber']);
  const c1 = pick(JACKET), c2 = chance(.5) ? pick(JACKET) : shade(c1, .7);
  const brand = top === 'coat' || top === 'wool' ? null : pick(BRANDS);
  const hatT = pick(age === 'child' ? ['pompom', 'pompom', 'beanie', 'none'] : ['none', 'none', 'none', 'beanie', 'beanie', 'pompom', 'cap', 'earmuffs', 'ushanka', 'santa', 'flatcap', 'bucket', 'headband']);
  return {
    female, age, skin: pick(SKIN),
    height: (age === 'child' ? .64 : age === 'teen' ? .95 : 1) * (female ? .94 : 1) * (.96 + Math.random() * .08),
    girth: (age === 'senior' ? 1.06 : 1) * (.92 + Math.random() * .22),
    hair: { style, color: age === 'senior' ? pick(['#d8d4cc', '#a8a4a0', '#7a7470', '#eeeae4']) : pick(HAIRC) },
    eyes: pick(['#4a78a8', '#5a3a1e', '#4a7a3a', '#2a1a10', '#6a8aa8', '#7a6a3a']),
    top: { type: top, color: c1, color2: c2, brand, hood: chance(.5), fur: chance(.35) },
    pants: { type: female && chance(.2) && age !== 'child' ? 'skirt' : pick(['jeans', 'jeans', 'joggers', 'trousers']), color: pick(PANTS), stripe: chance(.25), cord: chance(.35) },
    shoes: { type: pick(age === 'senior' ? ['boots', 'boots', 'sneakers'] : ['sneakers', 'sneakers', 'sneakers', 'boots', 'winter']), color: pick(['#f2f2f2', '#f2f2f2', '#18181a', '#3a2416', '#6a4a2a', '#8a8a8a', '#c8b89a']), brand: chance(.7) },
    hat: { type: hatT, color: pick(KNIT), color2: pick(KNIT), brand: chance(.4) ? pick(['tick', 'peak', 'arktis', 'drip']) : null },
    scarf: chance(.45) ? pick(KNIT) : null,
    gloves: chance(.35) ? pick(KNIT) : null,
    glasses: chance(age === 'senior' ? .55 : .18) ? pick(['#1a1a1a', '#6a4a2a', '#b8b8c0']) : null,
    beard: !female && (age === 'adult' || age === 'senior') && chance(.4) ? pick(['full', 'goatee', 'stubble', 'stubble']) : null,
    mustache: !female && (age === 'adult' || age === 'senior') && chance(.2),
    bag: chance(.35) ? pick(['paper', 'backpack', 'tote', 'cross']) : null,
    headphones: (age === 'teen' || age === 'adult') && chance(.15),
    lipstick: female && age !== 'child' && chance(.45) ? pick(['#b02838', '#c4566a', '#8a2a3a']) : null,
    freckles: chance(.15),
  };
}

// ---------- the skeleton (bind pose, metres, character faces +z) ----------
const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'mouth', 'lidL', 'lidR', 'browL', 'browR',
  'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));
const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', mouth: 'head', lidL: 'head', lidR: 'head', browL: 'head', browR: 'head',
  armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };

// ---------- the person builder ----------
function buildPerson(L, o = {}){
  const B = new Builder(); if (!o.noLod) B.lo = [];
  const F = L.female, W = L.girth, child = L.age === 'child';
  const SH = (F ? .15 : .168) * Math.max(.95, W * .98) + (['puffer', 'ski', 'parka'].includes(L.top.type) ? .02 : 0);
  const HX = .088 * (F ? 1.05 : 1);
  const HR = .104;               // head radius
  const HC = V(0, 1.655, .005);  // head centre
  const P = {
    root: V(), hips: V(0, .96, 0), spine: V(0, 1.08, 0), chest: V(0, 1.28, 0), neck: V(0, 1.47, 0), head: V(0, 1.555, 0),
    mouth: V(0, 1.597, HR * .9), lidL: V(.035, 1.672, .093), lidR: V(-.035, 1.672, .093), browL: V(.037, 1.708, .102), browR: V(-.037, 1.708, .102),
    armL: V(SH, 1.42, 0), foreL: V(SH + .012, 1.145, -.005), handL: V(SH + .018, .885, .005),
    armR: V(-SH, 1.42, 0), foreR: V(-SH - .012, 1.145, -.005), handR: V(-SH - .018, .885, .005),
    thighL: V(HX, .93, 0), shinL: V(HX, .52, .005), footL: V(HX, .085, -.01), thighR: V(-HX, .93, 0), shinR: V(-HX, .52, .005), footR: V(-HX, .085, -.01),
  };
  const top = L.top, tc = top.color, tc2 = top.color2, puffy = ['puffer', 'ski'].includes(top.type), skin = L.skin;
  const hem = { coat: .5, wool: .66, parka: .76, puffer: .9, ski: .9, hoodie: .9, track: .92, vest: .9, bomber: .95 }[top.type] ?? .9;
  const darkTop = lum(tc) < .45;
  const logo = (name, dark) => name == null ? null : (name === 'tick' ? (dark ? LOGOS.tick : LOGOS.tickB) : name === 'snow' ? (dark ? LOGOS.snow : LOGOS.snowB) : name === 'bars' ? (dark ? LOGOS.bars : LOGOS.barsB) : LOGOS[name]);

  // ----- legs -----
  const legW = side => (x, y) => {
    const th = BI['thigh' + side], sh = BI['shin' + side];
    const s = ss(.57, .47, y), h = ss(.86, .97, y) * .45;
    return [[th, (1 - s) * (1 - h)], [sh, s * (1 - h)], [BI.hips, h]];
  };
  const pc = L.pants.color, skirt = L.pants.type === 'skirt';
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const x = sx * HX;
    const legCol = skirt ? (L.pants.legs || '#1c1c22') : pc;
    const jog = L.pants.type === 'joggers';
    const prof = [[.0, 1.0], [.092, .985], [.088, .9], [.076, .7], [.062, .54], [.06, .48], [.062, .38], [jog ? .046 : .054, .16], [jog ? .05 : .056, .1], [jog ? .05 : .056, .08], [.0, .079]];
    const g = lathe(prof.map(([r, y]) => [r * Math.min(1.15, W), y]), 1, 1, 16); g.translate(x, 0, 0);
    B.add(g, legCol, legW(side), null, { jit: .04, tile: L.pants.type === 'jeans' ? LOGOS.denim : L.pants.type === 'trousers' && L.pants.cord ? LOGOS.cord : undefined });
    if (L.femboy && skirt){ const sw = Math.min(1.15, W); B.add(lathe([[.0, .565], [.067 * sw, .565], [.071 * sw, .62], [.0, .62]], 1, 1, 14).translate(x, 0, 0), skin, legW(side)); for (const y of [.53, .55]) B.add(G.tor, L.femboy.stripe || '#f28ab0', legW(side), TF(V(x, y, 0), [Math.PI / 2, 0, 0], V(.066 * sw, .066 * sw, .03))); }
    if (L.pants.stripe && !skirt) B.add(G.box, '#f2f2f2', legW(side), TF(V(x + sx * .07 * Math.min(1.15, W), .55, 0), [0, 0, 0], V(.006, .8, .02)));
  }
  // pelvis
  B.add(lathe([[.0, .8], [.12, .84], [.155, .9], [.16, 1.0], [.155, 1.04], [.0, 1.05]], 1.02 * W * (F ? 1.06 : 1), .72 * W), pc, (x, y) => [[BI.hips, 1 - ss(1.0, 1.08, y) * .4], [BI.spine, ss(1.0, 1.08, y) * .4]], null, { tile: L.pants.type === 'jeans' ? LOGOS.denim : undefined });
  if (skirt) B.add(lathe([[.0, 1.0], [.17, .98], [.2, .82], [.22, .62], [.0, .615]], W, .8 * W), pc, BI.hips, null, { jit: .05 });

  // ----- shoes -----
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const b = BI['foot' + side], x = sx * HX, sc = L.shoes.color, st = L.shoes.type;
    if (st === 'sneakers'){
      B.add(G.sph, sc, b, TF(V(x, .055, .045), [0, 0, 0], V(.05, .04, .12)));
      B.add(G.box, sc === '#f2f2f2' ? '#e4e4e4' : '#f4f4f4', b, TF(V(x, .018, .045), [0, 0, 0], V(.1, .032, .25)), { tile: LOGOS.rubber });
      B.add(G.box, shade(sc, .85), b, TF(V(x, .075, .09), [-.35, 0, 0], V(.05, .01, .08)));
      if (L.shoes.brand) B.add(G.plane, '#ffffff', b, TF(V(x + sx * .051, .05, .04), [0, sx * Math.PI / 2, 0], V(.09, .09, 1)), { tile: logo('tick', lum(sc) < .5) });
    } else {
      B.defTile = LOGOS.leather;
      const bc = st === 'winter' ? '#2a2420' : sc;
      B.add(G.sph, bc, b, TF(V(x, .055, .04), [0, 0, 0], V(.055, .05, .12)));
      B.add(G.cyl, bc, b, TF(V(x, .12, -.005), [0, 0, 0], V(.055, .14, .06)));
      B.add(G.box, '#1a1614', b, TF(V(x, .015, .04), [0, 0, 0], V(.105, .03, .25)));
      if (st === 'winter') B.add(G.tor, '#e8e0d0', b, TF(V(x, .19, -.005), [Math.PI / 2, 0, 0], V(.058, .062, .12)), { jit: .15 });
    }
  }

  B.defTile = null;
  // ----- torso / upper garment -----
  const tw = (x, y) => {
    if (y < .96){ // coat skirt follows the thighs a little
      const t = clamp01((.96 - y) / .45), s = Math.min(1, Math.abs(x) / .05) * .55 * t;
      return [[BI.hips, 1 - s], [x > 0 ? BI.thighL : BI.thighR, s]];
    }
    const h = ss(1.1, 1.0, y), c = ss(1.18, 1.32, y), n = ss(1.45, 1.52, y);
    return [[BI.hips, h], [BI.spine, Math.max(0, 1 - h - c)], [BI.chest, c * (1 - n)], [BI.neck, c * n]];
  };
  const clothTile = puffy || top.type === 'parka' || top.type === 'ski' ? LOGOS.nylon : top.type === 'bomber' && top.color === '#1c2638' ? LOGOS.denim : top.type === 'coat' || top.type === 'wool' ? LOGOS.wool : top.type === 'hoodie' ? LOGOS.cotton : top.type === 'track' ? LOGOS.fleece : undefined;
  const bulk = puffy ? .028 : top.type === 'parka' || top.type === 'coat' || top.type === 'wool' ? .012 : 0;
  const waist = F ? .138 : .152, chest = F ? .168 : .18;
  const prof = [[0, hem - .005], [.168 + bulk + (hem < .9 ? .02 : 0), hem]];
  if (hem < .9) prof.push([.172 + bulk + (hem < .7 ? .015 : 0), .9]);
  prof.push([.16 + bulk, 1.0], [waist + bulk, 1.1], [chest - .005 + bulk, 1.22], [chest + bulk, 1.32], [chest - .004 + bulk, 1.39], [.165 + bulk * .5, 1.43], [.12, 1.47], [.07, 1.5], [.055, 1.51], [0, 1.512]);
  B.add(lathe(puffy ? quilt(prof, .014, .1) : prof, 1.0 * W, .66 * W, 28), tc, tw, null, { jit: .03, tile: clothTile });
  const fz = y => { // approx. front surface z of the torso at height y
    let r = .16; for (let i = 1; i < prof.length; i++){ const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1){ r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); break; } } return r * .66 * W;
  };
  if (top.type === 'ski') B.add(lathe([[0, 1.24], [chest + bulk + .002, 1.24], [chest + bulk + .002, 1.34], [0, 1.34]], 1.0 * W, .665 * W, 24), tc2, tw);
  if (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type)) B.add(G.box, shade(tc, .55), tw, TF(V(0, (hem + 1.46) / 2, fz(1.2) + .004), [0, 0, 0], V(.008, 1.46 - hem, .006)));
  if (top.type === 'coat' || top.type === 'wool'){
    for (let i = 0; i < 4; i++) for (const x of [-.045, .045]) B.add(G.sph, '#1a1410', tw, TF(V(x, 1.02 + i * .1, fz(1.02 + i * .1) + .004), [0, 0, 0], V(.012, .012, .006)));
    for (const s of [-1, 1]) B.add(G.box, shade(tc, .82), tw, TF(V(s * .06, 1.38, fz(1.38) + .006), [0, 0, s * .45], V(.05, .16, .01)));
    if (top.type === 'coat') B.add(lathe([[0, 1.06], [waist + bulk + .006, 1.06], [waist + bulk + .006, 1.1], [0, 1.1]], 1.0 * W, .665 * W, 20), shade(tc, .7), tw);
  }
  if (top.type === 'bomber') B.add(lathe([[0, hem], [.168, hem], [.168, hem + .05], [0, hem + .05]], 1.0 * W, .665 * W, 20), '#1a1a1a', tw);
  if (['puffer', 'ski', 'parka', 'track', 'vest'].includes(top.type)) B.add(lathe([[.0, 1.44], [.085, 1.445], [.09, 1.53], [.0, 1.53]], 1.1, 1.0, 18), shade(tc, .92), () => [[BI.chest, .5], [BI.neck, .5]]);
  const hooded = top.type === 'hoodie' || (top.hood && ['puffer', 'parka', 'vest'].includes(top.type));
  if (hooded){
    B.add(G.sph, shade(top.type === 'vest' ? tc2 : tc, .9), () => [[BI.chest, .6], [BI.neck, .4]], TF(V(0, 1.47, -.1), [.3, 0, 0], V(.15, .1, .09)), { jit: .05 });
    if (top.type === 'parka' && top.fur) B.add(G.tor, '#d8ccb4', () => [[BI.chest, .5], [BI.neck, .5]], TF(V(0, 1.5, -.05), [1.3, 0, 0], V(.12, .1, .2)), { jit: .25 });
  }
  if (top.type === 'hoodie'){
    B.add(G.box, shade(tc, .9), tw, TF(V(0, 1.06, fz(1.06) + .006), [0, 0, 0], V(.2, .1, .012)));
    for (const s of [-1, 1]) B.add(G.cyl, '#f0f0f0', tw, TF(V(s * .035, 1.36, fz(1.36) + .01), [0, 0, 0], V(.004, .12, .004)));
  }
  // stitched quilting, zipper pull, pockets, drawstring tips
  const ringAt = (y, col, h = .005) => { const r = fz(y) / (.66 * W) + .003; B.add(lathe([[0, y], [r, y], [r, y + h], [0, y + h]], 1.0 * W, .665 * W, 24), col, tw); };
  if (top.type === 'puffer' || top.type === 'ski') for (const y of [1.05, 1.15, 1.25, 1.35]) if (y > hem + .03) ringAt(y, shade(tc, .74));
  if (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type)) B.add(G.box, '#c8ccd2', tw, TF(V(.006, 1.42, fz(1.42) + .01), [0, 0, 0], V(.008, .022, .004)));
  if (['puffer', 'parka', 'coat', 'bomber', 'ski', 'wool'].includes(top.type)) for (const sd of [-1, 1]){ const y = Math.max(hem + .07, 1.1); B.add(G.box, shade(tc, .8), tw, TF(V(sd * .085, y, fz(y) + .006), [0, sd * .35, 0], V(.07, .008, .012))); B.add(G.box, shade(tc, .62), tw, TF(V(sd * .085, y - .035, fz(y - .035) + .004), [0, sd * .35, 0], V(.004, .06, .006))); }
  if (top.type === 'hoodie') for (const sd of [-1, 1]) B.add(G.cyl, '#d8d8d8', tw, TF(V(sd * .035, 1.297, fz(1.3) + .012), [0, 0, 0], V(.006, .014, .006)));
  if (top.type === 'track') for (const s of [-1, 1]) B.add(G.box, tc2, tw, TF(V(s * .1, 1.2, fz(1.2) + .003), [0, 0, 0], V(.012, .5, .006)));
  if (o.apron){
    B.defTile = LOGOS.linen;
    B.add(G.box, o.apron, tw, TF(V(0, .98, fz(1.05) + .012), [-.02, 0, 0], V(.3 * W, .48, .008)));
    B.add(G.box, o.apron, tw, TF(V(0, 1.3, fz(1.3) + .01), [0, 0, 0], V(.17, .2, .008)));
    B.add(G.plane, '#ffffff', tw, TF(V(0, 1.02, fz(1.05) + .02), [0, 0, 0], V(.16, .16, 1)), { tile: LOGOS.hotak });
    for (const s of [-1, 1]) B.add(G.box, o.apron, tw, TF(V(s * .085, 1.42, fz(1.4) - .01), [0, 0, 0], V(.018, .1, .01)));
  }
  if (top.brand && !o.apron){
    const big = top.type === 'hoodie' || (top.type === 'track' && chance(.5));
    const y = big ? 1.3 : 1.36, x = big ? 0 : .075;
    B.add(G.plane, '#ffffff', tw, TF(V(x, y, fz(y) + .012), [0, x ? .25 : 0, 0], V(big ? .13 : .065, big ? .13 : .065, 1)), { tile: logo(top.brand, darkTop) });
  }
  if (o.chestLogo != null) B.add(G.plane, '#ffffff', tw, TF(V(.075, 1.37, fz(1.37) + .014), [0, .25, 0], V(.07, .07, 1)), { tile: o.chestLogo });
  if (o.sleeveLogo != null) B.add(G.plane, '#ffffff', tw, TF(V(-.075, 1.37, fz(1.37) + .014), [0, -.25, 0], V(.06, .06, 1)), { tile: o.sleeveLogo });
  if (L.scarf){
    B.defTile = LOGOS.knit;
    B.add(G.tor, L.scarf, () => [[BI.chest, .5], [BI.neck, .5]], TF(V(0, 1.48, .0), [Math.PI / 2 - .1, 0, 0], V(.085, .075, .22)), { jit: .12 });
    B.add(G.box, L.scarf, BI.chest, TF(V(.05, 1.32, fz(1.32) + .02), [.05, 0, .1], V(.06, .24, .022)), { jit: .12 });
    B.add(G.box, shade(L.scarf, .75), BI.chest, TF(V(.062, 1.2, fz(1.2) + .025), [.05, 0, .1], V(.062, .02, .024)));
    B.defTile = null;
  }
  if (L.headphones) B.add(G.tor, '#1a1a1a', BI.chest, TF(V(0, 1.47, .03), [Math.PI / 2 - .3, 0, 0], V(.09, .08, .1)));
  if (L.bag === 'backpack'){ B.add(G.cap, tc2 === tc ? '#2a2a2a' : tc2, BI.chest, TF(V(0, 1.22, -fz(1.22) - .07), [0, 0, 0], V(.12, .08, .06)), { jit: .05 }); for (const s of [-1, 1]) B.add(G.box, '#1a1a1a', BI.chest, TF(V(s * .09, 1.3, 0), [0, 0, 0], V(.025, .02, fz(1.3) * 2 + .02))); }
  if (L.bag === 'cross'){ B.add(G.box, '#1a1a1a', tw, TF(V(0, 1.24, fz(1.24) + .01), [0, 0, .75], V(.02, .48, .006))); B.add(G.box, pick(['#1a1a1a', '#5a3a2a', '#c8c0b0']), BI.hips, TF(V(-.12, 1.02, fz(1.0) + .03), [0, 0, 0], V(.13, .09, .05))); }

  // ----- arms -----
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const a = BI['arm' + side], f = BI['fore' + side], h = BI['hand' + side], x = sx * SH;
    const aw = (px, y) => { const s = ss(1.2, 1.09, y), c = ss(1.37, 1.47, y) * .45; return [[a, (1 - s) * (1 - c)], [f, s * (1 - c)], [BI.chest, c]]; };
    const sl = top.type === 'vest' ? shade(tc2, .9) : tc;
    const pb = puffy ? .018 : top.type === 'parka' ? .01 : 0;
    const ap = [[0, 1.45], [.04 + pb, 1.448], [.056 + pb, 1.432], [.062 + pb, 1.395], [.056 + pb, 1.3], [.05 + pb, 1.15], [.047 + pb, 1.1], [.043 + pb, .98], [.043 + pb, .935], [.0, .93]];
    const g = lathe(puffy ? quilt(ap, .009, .1) : ap, 1, .95, 14);
    g.translate(x, 0, 0); B.add(g, sl, aw, null, { jit: .03, tile: top.type === 'vest' ? undefined : clothTile });
    if (top.type === 'track' || top.brand === 'bars') B.add(G.box, tc2 === tc ? '#f2f2f2' : tc2, aw, TF(V(x + sx * (.062 + pb), 1.18, 0), [0, 0, sx * -.04], V(.006, .5, .025)));
    B.add(G.cyl, shade(tc, top.type === 'coat' || top.type === 'wool' ? .85 : .7), f, TF(V(x, .94, 0), [0, 0, 0], V(.047 + pb, .03, .045 + pb)));
    if (top.type === 'parka' && top.fur) B.add(G.tor, '#d8ccb4', f, TF(V(x, .94, 0), [Math.PI / 2, 0, 0], V(.05, .05, .1)), { jit: .2 });
    const hc = L.gloves || skin, hx = x + sx * .004;
    if (L.gloves && L.mittens){
      B.add(G.sph, hc, h, TF(V(hx, .845, .005), [0, 0, 0], V(.032, .062, .042)), { jit: .08 });
      B.add(G.sph, hc, h, TF(V(hx - sx * .005, .86, .04), [.4, 0, 0], V(.016, .03, .016)));
    } else {
      const NEAR = { near: true };   // finger detail only on the near LOD
      // v8.4 anatomical hand: flat palm, knuckles, 4 two-segment fingers curling towards the palm, 2-segment thumb, nails
      const hs = F ? .92 : L.age === 'child' ? .8 : 1;
      B.add(G.sph, hc, h, TF(V(hx, .862, .004), [0, 0, sx * .05], V(.016 * hs, .048 * hs, .041 * hs)));                        // palm
      B.add(G.sph, hc, h, TF(V(hx - sx * .005, .856, .024 * hs), [0, 0, 0], V(.012 * hs, .032 * hs, .015 * hs)), NEAR);       // thenar pad
      const FL = [[.026, .066], [.009, .074], [-.008, .069], [-.024, .056]];                                                    // [z, length] index→pinky
      for (const [fz0, fl0] of FL){
        const z = fz0 * hs, fl = fl0 * hs, r = .0075 * hs, l1 = fl * .55, l2 = fl * .5, top = .826;
        B.add(fingerGeo(r, l1), hc, h, TF(V(hx - sx * .001, top - l1 / 2, z), [0, 0, sx * .1], V(1, 1, 1)), NEAR);               // proximal
        const y2 = top - l1 + r - l2 / 2 * Math.cos(.35);
        B.add(fingerGeo(r * .88, l2), hc, h, TF(V(hx - sx * (.004 + l2 / 2 * Math.sin(.35)), y2, z), [0, 0, sx * .35], V(1, 1, 1)), NEAR);   // middle + tip, gently curled
      }
      B.add(fingerGeo(.0085 * hs, .036 * hs), hc, h, TF(V(hx - sx * .008, .838, .036 * hs), [.5, 0, sx * .3], V(1, 1, 1)), NEAR);   // thumb base
      B.add(fingerGeo(.0076 * hs, .03 * hs), hc, h, TF(V(hx - sx * .016, .812, .046 * hs), [.2, 0, sx * .5], V(1, 1, 1)), NEAR);    // thumb tip
    }
  }
  if (L.bag === 'paper' || L.bag === 'tote') B.add(G.box, L.bag === 'paper' ? '#c8a070' : pick(KNIT), BI.handL, TF(V(SH + .03, .7, .0), [0, 0, 0], V(.06, .22, .2)), { jit: .06 });

  // ----- neck + head -----
  B.add(G.cyl, skin, (x, y) => [[BI.neck, 1 - ss(1.53, 1.58, y)], [BI.head, ss(1.53, 1.58, y)]], TF(V(0, 1.525, -.005), [0, 0, 0], V(.046, .12, .046)));
  const headDeform = v => {
    const y = v.y; if (y < 0){ const t = -y; v.x *= 1 - t * .32; v.z *= 1 - t * .12; if (v.z > 0) v.z += t * .08 * v.z; }
    v.x *= .93; if (y > .2) v.z *= 1.03;
  };
  const head = BI.head;
  B.add(G.sphHi, skin, head, TF(HC, [0, 0, 0], V(HR, HR * 1.16, HR * 1.06)), { deform: headDeform });
  for (const s of [-1, 1]){ B.add(G.sph, skin, head, TF(V(s * HR * .9, 1.65, -.005), [0, s * .35, 0], V(.012, .028, .02))); B.add(G.sph, shade(skin, .82), head, TF(V(s * HR * .92, 1.65, .0), [0, s * .35, 0], V(.007, .018, .011))); }
  const nz = HR * 1.1, ns = F ? .88 : L.age === 'senior' ? 1.12 : 1;
  B.add(G.sph, skin, head, TF(V(0, 1.634, nz - .004), [-.4, 0, 0], V(.009 * ns, .02 * ns, .012 * ns)));
  B.add(G.sph, skin, head, TF(V(0, 1.618, nz + .002), [0, 0, 0], V(.012 * ns, .009 * ns, .01 * ns)));
  for (const s of [-1, 1]) B.add(G.sph, shade(skin, .9), head, TF(V(s * .011 * ns, 1.608, nz + .001), [0, 0, 0], V(.007, .006, .008)));
  for (const s of [-1, 1]) B.add(G.sph, shade(skin, .68), head, TF(V(s * .006 * ns, 1.604, nz + .007), [0, 0, 0], V(.0028, .0018, .003)));
  for (const s of [-1, 1]) B.add(G.sph, mix(skin, '#e07a7a', F || child ? .13 : .05), head, TF(V(s * .054, 1.622, .074), [0, s * .5, 0], V(.02, .015, .01)));   // soft cheeks
  if (L.freckles) for (let i = 0; i < 14; i++){ const s = i % 2 ? 1 : -1; B.add(G.sphLo, shade(skin, .72), head, TF(V(s * (.018 + Math.random() * .04), 1.628 + Math.random() * .016, .086 + Math.random() * .006), [0, 0, 0], V(.0022, .0022, .0015))); }
  // eyes v7.1: bigger, open, readable from a distance – white, iris with a dark rim, pupil, two catch-lights,
  // a thin upper lash line (arc, not a ring), a light lid that only covers the top edge, crease + lower lid shadow
  const lg = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .24);
  const arc = new THREE.TorusGeometry(1, .1, 4, 16, Math.PI * .9); arc.rotateZ(Math.PI * .05);
  const lowArc = new THREE.TorusGeometry(1, .07, 4, 12, Math.PI * .7); lowArc.rotateZ(Math.PI * 1.15);
  const eyeK = child ? 1.12 : F ? 1.06 : 1;
  for (const [s, lid, brow] of [[1, 'lidL', 'browL'], [-1, 'lidR', 'browR']]){
    const ex = s * .036, ey = 1.672, ez = .094, k = eyeK;
    B.add(G.sph, shade(skin, .93), head, TF(V(ex, ey + .003, ez - .007), [0, 0, 0], V(.021 * k, .016 * k, .01)));          // socket
    B.add(G.sph, '#fbf8f3', head, TF(V(ex, ey, ez), [0, 0, 0], V(.0165 * k, .0138 * k, .0125)));                           // eyeball
    B.add(G.circ, shade(L.eyes, .45), head, TF(V(ex, ey - .0006, ez + .0123), [0, 0, 0], V(.0104 * k, .0104 * k, 1)));     // iris rim
    B.add(G.circ, L.eyes, head, TF(V(ex, ey - .0006, ez + .0125), [0, 0, 0], V(.0091 * k, .0091 * k, 1)));                // iris
    B.add(G.circ, shade(L.eyes, 1.35), head, TF(V(ex - s * .001, ey - .003, ez + .0126), [0, 0, 0], V(.0045 * k, .0035 * k, 1)));   // lighter lower iris
    B.add(G.circ, '#080606', head, TF(V(ex, ey - .0006, ez + .0128), [0, 0, 0], V(.0044 * k, .0044 * k, 1)));             // pupil
    B.add(G.circ, '#ffffff', head, TF(V(ex + .0035, ey + .0035, ez + .013), [0, 0, 0], V(.0023, .0023, 1)));              // catch-lights
    B.add(G.circ, '#ffffff', head, TF(V(ex - .003, ey - .0035, ez + .013), [0, 0, 0], V(.001, .001, 1)));
    B.add(lg, shade(skin, .96), BI[lid], TF(V(ex, ey, ez), [0, 0, 0], V(.0172 * k, .0152 * k, .0148)));                     // upper lid (covers just the top)
    B.add(arc, F && !child ? '#0d0907' : '#2a1d18', BI[lid], TF(V(ex, ey + .0006, ez + .0108), [0, 0, 0], V(.0158 * k, .0128 * k, .012)));   // lash line
    B.add(lowArc, shade(skin, .78), head, TF(V(ex, ey + .001, ez + .0098), [0, 0, 0], V(.015 * k, .0125 * k, .01)));       // lower lid shadow
    B.add(arc, shade(skin, .82), head, TF(V(ex, ey + .007, ez + .0085), [0, 0, 0], V(.018 * k, .015 * k, .01)));          // crease
    if (F && !child) for (let q = 0; q < 3; q++) B.add(G.cone, '#0d0907', BI[lid], TF(V(ex + s * (.008 + q * .0035), ey + .0115 - q * .002, ez + .011), [-.4, 0, -s * (.7 + q * .35)], V(.0011, .0055, .0011)));
    const bc = L.age === 'senior' ? '#b8b2a8' : shade(L.hair.color, .8);
    for (let q = 0; q < 3; q++) B.add(G.cap, bc, BI[brow], TF(V(s * (.024 + q * .011), 1.705 + (q === 1 ? .0035 : 0) - (q === 2 ? .001 : 0), .103 - q * .004), [0, s * .2, Math.PI / 2 + s * (q === 2 ? -.25 : .08)], V((F ? .0042 : .0058) * (q === 2 ? .8 : 1), .009, .0045)));   // shaped brow: head, arch, tail
  }
  if (L.glasses){ for (const s of [-1, 1]) B.add(G.tor, L.glasses, head, TF(V(s * .036, 1.672, .112), [0, 0, 0], V(.019, .017, .03))); B.add(G.box, L.glasses, head, TF(V(0, 1.676, .113), [0, 0, 0], V(.016, .003, .003))); for (const s of [-1, 1]) B.add(G.box, L.glasses, head, TF(V(s * .092, 1.676, .045), [0, s * .1, 0], V(.003, .003, .1))); }
  const lip = L.lipstick || mix(skin, '#b05050', .3);
  B.add(G.sph, '#3a1414', BI.mouth, TF(P.mouth, [0, 0, 0], V(.017, .004, .006)));
  B.add(G.sph, '#efe9e0', BI.mouth, TF(V(0, P.mouth.y + .002, P.mouth.z + .001), [0, 0, 0], V(.013, .0025, .004)));
  B.add(G.cap, lip, head, TF(V(0, P.mouth.y + .0045, P.mouth.z + .003), [0, 0, Math.PI / 2], V(.0042, .016, .004)));
  B.add(G.cap, lip, BI.mouth, TF(V(0, P.mouth.y - .005, P.mouth.z + .002), [0, 0, Math.PI / 2], V(.005, .013, .0045)));
  for (const s of [-1, 1]) B.add(G.cap, shade(lip, .62), head, TF(V(s * .0175, P.mouth.y + .0022, P.mouth.z - .001), [0, 0, -s * (Math.PI / 2 - .5)], V(.0016, .0045, .0025)));   // smile corners
  B.add(G.cap, shade(skin, .9), head, TF(V(0, P.mouth.y + .0115, P.mouth.z + .002), [0, 0, 0], V(.003, .0055, .002)));   // philtrum
  const fh = L.age === 'senior' ? '#cfcac2' : L.hair.color;
  if (L.beard === 'short'){   // trimmed short beard: dark shell over jaw + cheeks, fuller on the chin
    B.add(G.sphHi, mix(skin, fh, .92), head, TF(HC.clone().add(V(0, -.002, .004)), [0, 0, 0], V(HR * 1.02, HR * 1.17, HR * 1.075)), { deform: v => { headDeform(v); if (v.y > -.28 - .32 * Math.max(0, v.z) || v.z < -.25) v.multiplyScalar(.9); } });
    B.add(G.sph, fh, head, TF(V(0, 1.567, .078), [.25, 0, 0], V(.034, .024, .024)), { jit: .25 });
  }
  if (L.beard === 'stubble') B.add(G.sphHi, mix(skin, fh, .35), head, TF(HC.clone().add(V(0, -.002, .003)), [0, 0, 0], V(HR * 1.008, HR * 1.16, HR * 1.06)), { deform: v => { headDeform(v); if (v.y > -.1 || v.z < -.2) v.multiplyScalar(.9); } });
  if (L.beard === 'full') B.add(G.sph, fh, head, TF(V(0, 1.585, .045), [0, 0, 0], V(.075, .06, .065)), { jit: .2, deform: v => { if (v.y > .3) v.y = .3 + (v.y - .3) * .3; } });
  if (L.beard === 'goatee') B.add(G.sph, fh, head, TF(V(0, 1.565, .085), [0, 0, 0], V(.018, .022, .015)), { jit: .2 });
  if (L.beard === 'chin'){ B.add(G.sph, fh, head, TF(V(0, 1.562, .08), [.2, 0, 0], V(.03, .026, .02)), { jit: .25 }); B.add(G.sph, fh, head, TF(V(0, 1.585, .1), [0, 0, 0], V(.006, .01, .004))); }   // soul patch + chin beard
  if (L.beard === 'patch') B.add(G.sph, fh, head, TF(V(0, 1.578, .098), [0, 0, 0], V(.008, .012, .005)));
  if (L.mustache === 'thin') for (const s of [-1, 1]) B.add(G.cap, fh, head, TF(V(s * .011, 1.606, .107), [0, 0, Math.PI / 2 + s * .2], V(.0028, .012, .003)));   // pencil moustache
  else if (L.mustache || L.beard === 'full') for (const s of [-1, 1]) B.add(G.cap, fh, head, TF(V(s * .012, 1.605, .106), [0, 0, Math.PI / 2 + s * .35], V(.006, .012, .006)), { jit: .2 });
  if (L.septum) B.add(G.tor, L.septum, head, TF(V(0, 1.6045, nz + .004), [.35, 0, 0], V(.0055, .0055, .006)));
  if (L.earring) B.add(G.sph, L.earring, head, TF(V(HR * .95, 1.628, .002), [0, 0, 0], V(.0045, .0045, .0045)));   // stud in the left ear lobe
  for (const [i, ch] of (L.chains || []).entries()){   // chains worn over the jacket
    const r = .085 + i * .012, dy = i * .035;
    B.add(G.tor, ch.color, () => [[BI.chest, .7], [BI.neck, .3]], TF(V(0, 1.44 - dy, .04 + i * .008), [Math.PI / 2 + .55, 0, 0], V(r, r * 1.15, ch.w || .03)), {});
    if (ch.pendant) B.add(G.box, ch.color, BI.chest, TF(V(0, 1.36 - dy, .12 + i * .01), [.2, 0, 0], V(.014, .022, .004)));
  }

  // ----- special looks: fursuit heads, femboy accessories, celebrity bling -----
  if (L.furry){ B.defTile = LOGOS.fur; furry(B, L, HC, HR, P); B.defTile = null; }
  if (L.femboy){
    const hb = L.femboy.band || '#1a1a1a', ear = L.femboy.ears || '#f6c6d8';
    B.add(G.tor, hb, head, TF(V(0, HC.y + .055, -.005), [-.25, 0, 0], V(HR * 1.13, HR * 1.13, .05)));
    for (const s of [-1, 1]){
      B.add(G.cone, hb, head, TF(V(s * .062, HC.y + .14, -.0), [0, 0, -s * .38], V(.034, .07, .016)));
      B.add(G.cone, ear, head, TF(V(s * .061, HC.y + .135, .009), [0, 0, -s * .38], V(.022, .05, .008)));
    }
    for (const s of [-1, 1]) B.add(G.sph, '#f2a2b8', head, TF(V(s * .05, 1.62, .078), [0, s * .5, 0], V(.022, .014, .01)));
  }
  if (L.celeb){
    for (const s of [-1, 1]) B.add(G.sph, '#0d0d10', head, TF(V(s * .036, 1.672, .114), [0, 0, 0], V(.022, .016, .006)));
    B.add(G.box, '#c8a040', head, TF(V(0, 1.68, .116), [0, 0, 0], V(.02, .004, .004)));
    B.add(G.tor, '#e6bd58', BI.chest, TF(V(0, 1.38, .06), [1.25, 0, 0], V(.08, .07, .25)));
    B.add(G.sph, '#f0d070', BI.chest, TF(V(0, 1.3, .13), [0, 0, 0], V(.018, .022, .008)));
  }
  B.defTile = LOGOS.hair; if (!L.furry) hair(B, L, HC, HR, headDeform); B.defTile = null;
  B.defTile = ['beanie', 'pompom', 'earmuffs', 'headband'].includes(L.hat.type) ? LOGOS.knit : null; hat(B, L, HC, HR, logo); B.defTile = null;

  // ----- skeleton -----
  const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
  bones.forEach((b, i) => { const n = BONES[i], par = PARENT[n]; if (par){ b.position.copy(P[n]).sub(P[par]); bones[BI[par]].add(b); } else b.position.copy(P[n]); });
  const geo = B.merge(); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.5;
  const mesh = new THREE.SkinnedMesh(geo, charMaterial());
  mesh.add(bones[0]); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.boundingSphere = geo.boundingSphere.clone();   // skip the costly skinned bounds pass
  let lo = null;
  if (B.lo){ const lg = mergeGeometries(B.lo); lo = new THREE.SkinnedMesh(lg, charMaterial()); lo.bind(mesh.skeleton, mesh.bindMatrix); lo.boundingSphere = geo.boundingSphere.clone(); lo.castShadow = true; lo.visible = false; }
  if (L.photo != null && FACE.mat){ const fm = new THREE.SkinnedMesh(faceGeo(L.photo, HC, HR, headDeform), FACE.mat); fm.bind(mesh.skeleton, mesh.bindMatrix); fm.boundingSphere = new THREE.Sphere(V(0, 1.65, 0), .5); fm.renderOrder = 3; mesh.add(fm); mesh.userData.face = fm; }
  return { mesh, bones, child, lo };
}

// fursuit: big plush head with muzzle, cartoon eyes, ears, cheek fluff + a tail
function furry(B, L, HC, HR, P){
  const f = L.furry, c = f.fur, c2 = f.fur2, head = BI.head, k = 1.34, fz = HC.z + HR * k;
  B.add(G.sphHi, c, head, TF(V(0, HC.y + .008, HC.z - .004), [0, 0, 0], V(HR * k, HR * k * 1.02, HR * k)), { jit: .06 });
  const long = f.species === 'fox' || f.species === 'wolf' || f.species === 'husky' || f.species === 'dragon';
  B.add(G.sph, c2, head, TF(V(0, HC.y - .04, fz - .02 + (long ? .02 : 0)), [.15, 0, 0], V(.062, .046, long ? .085 : .055)), { jit: .05 });
  B.add(G.sph, '#141012', head, TF(V(0, HC.y - .018, fz + (long ? .07 : .035)), [0, 0, 0], V(.02, .015, .014)));
  B.add(G.box, '#3a2a2a', head, TF(V(0, HC.y - .062, fz + (long ? .045 : .02)), [0, 0, 0], V(.04, .004, .006)));
  if (f.species !== 'dragon') B.add(G.sph, '#e86a8a', head, TF(V(0, HC.y - .07, fz + (long ? .04 : .016)), [.3, 0, 0], V(.016, .01, .012)));
  for (const s of [-1, 1]){
    const ex = s * .05, ey = HC.y + .028, ez = fz - .022;
    B.add(G.sph, '#ffffff', head, TF(V(ex, ey, ez), [0, s * .3, 0], V(.033, .037, .018)));
    B.add(G.sph, f.eyes || '#3aa0e0', head, TF(V(ex + s * .002, ey - .003, ez + .012), [0, s * .3, 0], V(.021, .025, .01)));
    B.add(G.sph, '#0a0a0c', head, TF(V(ex + s * .003, ey - .004, ez + .017), [0, s * .3, 0], V(.011, .014, .006)));
    B.add(G.sph, '#ffffff', head, TF(V(ex + s * .007 + .004, ey + .009, ez + .022), [0, 0, 0], V(.005, .005, .003)));
    B.add(G.cap, shade(c, .5), head, TF(V(ex, ey + .046, ez - .004), [0, 0, Math.PI / 2 - s * .25], V(.007, .02, .006)));
    B.add(G.sph, c2, head, TF(V(s * .1, HC.y - .045, HC.z + .07), [0, s * .6, 0], V(.05, .036, .04)), { jit: .1 });
    for (let i = 0; i < 3; i++) B.add(G.cone, c2, head, TF(V(s * (.13 + i * .006), HC.y - .045 - i * .018, HC.z + .05), [0, 0, s * (1.9 + i * .3)], V(.016, .045, .016)));
    if (f.species === 'dragon'){
      B.add(G.cone, '#efe6c8', head, TF(V(s * .06, HC.y + .14, HC.z - .05), [-.6, 0, -s * .3], V(.02, .1, .02)));
    } else {
      const big = f.species === 'fox' ? 1.25 : f.species === 'cat' ? .85 : 1;
      B.add(G.cone, c, head, TF(V(s * .085, HC.y + .145 * (big > 1 ? 1.03 : 1), HC.z - .01), [0, 0, -s * .32], V(.045 * big, .1 * big, .03)));
      B.add(G.cone, f.inner || c2, head, TF(V(s * .083, HC.y + .14, HC.z + .012), [0, 0, -s * .32], V(.03 * big, .07 * big, .01)));
      if (f.tips) B.add(G.cone, f.tips, head, TF(V(s * (.085 + .03 * big), HC.y + .145 + .06 * big, HC.z - .01), [0, 0, -s * .32], V(.02 * big, .04 * big, .03)));
    }
  }
  // tail
  const tl = f.species === 'cat' ? 7 : 6;
  for (let i = 0; i < tl; i++){
    const t = i / (tl - 1), r = (f.species === 'cat' ? .035 : f.species === 'dragon' ? .07 * (1 - t) + .015 : .05 + Math.sin(t * Math.PI) * .045);
    const tip = t > .78 && f.species !== 'cat';
    B.add(G.sph, tip ? (f.tailTip || c2) : c, BI.hips, TF(V(Math.sin(t * 2) * .04, .9 - t * (f.species === 'cat' ? -.2 : .24), -.15 - t * .26), [0, 0, 0], V(r, r, r * 1.3)), { jit: .08 });
  }
  if (f.species === 'dragon') for (let i = 0; i < 5; i++) B.add(G.cone, '#efe6c8', BI.chest, TF(V(0, 1.45 - i * .1, -.14 - (i > 2 ? .02 : 0)), [-.6, 0, 0], V(.02, .05, .02)));
}

function hair(B, L, HC, HR, headDeform){
  const s = L.hair.style, c = L.hair.color, dk = shade(c, .72), lt = shade(c, 1.3), head = BI.head;
  if (s === 'bald'){ B.add(G.tor, c, head, TF(V(0, HC.y - .01, -.035), [Math.PI / 2 - .2, 0, 0], V(HR * .92, HR * .85, .06)), { jit: .2 }); return; }
  const cap = (k, low, jit = .25, noise = .03) => B.add(G.sphHi, c, head, TF(HC, [0, 0, 0], V(HR * k, HR * k * 1.15, HR * k * 1.07)), { jit, deform: v => {
    const front = v.z > 0 ? v.z : 0; const lim = low + front * front * .75;
    if (v.y < lim) v.y = lim + (v.y - lim) * .05;
    const n = Math.sin(v.x * 23) * Math.cos(v.z * 19) * Math.sin(v.y * 17); v.multiplyScalar(1 + n * noise);
    headDeform(v); } });
  // keeps every hair piece off the eyes/brows (face window in front of the head)
  const offFace = (x, y, z, r) => !(Math.abs(x) < .085 && z + r > .04 && y - r < 1.718);
  const clump = (d, r, col, out) => { const x = HC.x + d.x * HR * out * .93, y = HC.y + d.y * HR * out * 1.12, z = HC.z + d.z * HR * out * 1.05; if (!offFace(x, y, z, r)) return; B.add(G.sphLo, col, head, TF(V(x, y, z), [Math.random(), Math.random(), 0], V(r, r * (.8 + Math.random() * .4), r)), { jit: .25 }); };
  const tufts = (n, col) => { for (let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, y = .35 + Math.random() * .6, r = Math.sqrt(1 - y * y); const d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .2 && d.y < .8) d.z = -Math.abs(d.z); clump(d, .012 + Math.random() * .008, chance(.5) ? dk : lt, 1.02); } };
  const sideburns = () => { if (L.female) return; for (const sd of [-1, 1]) B.add(G.box, dk, head, TF(V(sd * HR * .94, 1.655, .03), [0, sd * .3, 0], V(.008, .04, .016)), { jit: .1 }); };
  switch (s){
    case 'buzz': cap(1.015, .2, .3, .005); break;
    case 'short': cap(1.04, .1); tufts(10, c); sideburns(); B.add(G.sph, c, head, TF(V(0, HC.y + .075, .05), [-.4, 0, 0], V(.07, .03, .05)), { jit: .3 }); break;
    case 'fade': cap(1.012, .05, .3, .004); sideburns(); B.add(G.sph, c, head, TF(V(0, HC.y + .07, .0), [-.15, 0, 0], V(.085, .05, .1)), { jit: .3, deform: v => { v.multiplyScalar(1 + Math.sin(v.x * 30) * .05); } }); break;
    case 'quiff': cap(1.03, .1); sideburns(); B.add(G.sph, c, head, TF(V(0, HC.y + .1, .06), [-.8, 0, 0], V(.055, .035, .05)), { jit: .3 }); B.add(G.sph, lt, head, TF(V(0, HC.y + .09, .02), [0, 0, 0], V(.07, .04, .07)), { jit: .3 }); break;
    case 'sidepart': cap(1.045, .08); B.add(G.sph, c, head, TF(V(-.025, HC.y + .085, .05), [-.3, 0, .25], V(.075, .026, .05)), { jit: .3 }); B.add(G.box, shade(c, .55), head, TF(V(.03, HC.y + .1, .02), [-.5, 0, 0], V(.003, .004, .07))); tufts(8, c); sideburns(); break;
    case 'curtains': cap(1.05, .05); for (const sd of [-1, 1]) B.add(G.sph, c, head, TF(V(sd * .052, HC.y + .078, .078), [-.6, 0, sd * .45], V(.048, .016, .034)), { jit: .3 }); tufts(10, c); sideburns(); break;
    case 'curly': {
      cap(1.06, .02, .3, .06);
      const n = 76;
      for (let i = 0; i < n; i++){
        const y = 1 - (i / (n - 1)) * 1.3, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
        const d = V(Math.cos(a) * r, y, Math.sin(a) * r);
        if (d.y < -.15 && d.z > -.3) continue;
        if (d.y < .62 && d.z > .35) continue;
        clump(d, .019 + Math.random() * .014, chance(.3) ? lt : chance(.4) ? dk : c, 1.13 + Math.random() * .12);
      }
      for (let i = 0; i < 9; i++){ const x = -.06 + i * .015; B.add(G.sphLo, chance(.5) ? c : lt, head, TF(V(x, HC.y + .088 - Math.abs(x) * .2 - Math.random() * .008, .088 - Math.abs(x) * .25), [0, 0, 0], V(.014, .016, .013)), { jit: .2 }); }   // fringe sits on the forehead, above the brows
      break;
    }
    case 'afro': cap(1.05, .0); B.add(G.sph, c, head, TF(V(0, HC.y + .035, -.015), [0, 0, 0], V(.165, .16, .16)), { jit: .3, deform: v => v.multiplyScalar(1 + Math.sin(v.x * 40) * Math.sin(v.y * 37) * .04) }); break;
    case 'messy': {   // short faded sides, messy textured top, fringe pushed down onto the forehead
      cap(1.02, .07, .3, .01); sideburns();
      for (let i = 0; i < 46; i++){
        const y = 1 - (i / 45) * .55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const d = V(Math.cos(a) * r * .9, y, Math.sin(a) * r);
        if (d.y < .62 && d.z > .35) continue;
        clump(d, .016 + Math.random() * .01, chance(.25) ? lt : chance(.4) ? dk : c, 1.06 + Math.random() * .08);
      }
      for (let i = 0; i < 8; i++){ const x = -.055 + i * .016 + (Math.random() - .5) * .008; B.add(G.cap, chance(.5) ? c : dk, head, TF(V(x, HC.y + .083 - Math.abs(x) * .15, .09 - Math.abs(x) * .28), [-.5 + Math.random() * .3, 0, (Math.random() - .5) * .9], V(.009, .016, .008)), { jit: .2 }); }   // strands on the forehead, above the brows
      break;
    }
    case 'curlymullet': {   // faded sides, dense curls on top, curly mullet down the neck
      cap(1.005, .12, .15, .01);
      for (let i = 0; i < 70; i++){
        const y = 1 - (i / 69) * .75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const d = V(Math.cos(a) * r * .85, y, Math.sin(a) * r);
        if (y < .45 && Math.abs(d.x) > .55) continue; if (d.y < .62 && d.z > .35) continue;
        clump(d, .018 + Math.random() * .013, chance(.3) ? lt : chance(.4) ? dk : c, 1.12 + Math.random() * .12);
      }
      for (let i = 0; i < 22; i++){ const x = (Math.random() - .5) * .14, y = HC.y - .02 - Math.random() * .1; B.add(G.sphLo, chance(.4) ? dk : c, head, TF(V(x, y, -.095 - Math.random() * .02), [Math.random(), Math.random(), 0], V(.019, .02, .017)), { jit: .25 }); }
      for (let i = 0; i < 7; i++){ const x = -.05 + i * .017; B.add(G.sphLo, chance(.5) ? c : lt, head, TF(V(x, HC.y + .092 - Math.abs(x) * .2, .085 - Math.abs(x) * .25), [0, 0, 0], V(.014, .016, .013)), { jit: .2 }); }
      break;
    }
    case 'mullet': cap(1.04, .05); B.add(G.cap, c, head, TF(V(0, HC.y - .08, -.075), [.2, 0, 0], V(.06, .06, .035)), { jit: .3 }); break;
    default: {
      cap(1.06, -.05, .25, s === 'wavy' ? .06 : .025); tufts(8, c);
      if (s === 'long' || s === 'wavy'){
        B.add(G.sph, c, head, TF(V(0, HC.y - .08, -.05), [0, 0, 0], V(.11, .17, .075)), { jit: .3, deform: v => { if (v.z > .4) v.z = .4; v.x *= 1 + Math.sin(v.y * (s === 'wavy' ? 14 : 6)) * .08; } });
        for (const sd of [-1, 1]) B.add(G.cap, s === 'wavy' ? lt : c, head, TF(V(sd * .085, HC.y - .07, .01), [.05, 0, sd * .05], V(.025, .09, .03)), { jit: .3 });
      } else if (s === 'bob'){
        B.add(G.sph, c, head, TF(V(0, HC.y - .015, -.01), [0, 0, 0], V(.118, .125, .118)), { jit: .3, deform: v => { if (v.y < -.55) v.y = -.55; if (v.z > .3 && v.y < .35) v.z = .3; } });
      } else if (s === 'ponytail'){
        B.add(G.cap, c, head, TF(V(0, HC.y - .08, -.15), [.5, 0, 0], V(.025, .09, .025)), { jit: .3 });
        B.add(G.tor, '#c8202f', head, TF(V(0, HC.y - .005, -.12), [1.1, 0, 0], V(.016, .016, .04)));
      } else if (s === 'bun'){
        B.add(G.sph, c, head, TF(V(0, HC.y + .115, -.06), [0, 0, 0], V(.045, .04, .045)), { jit: .3 });
      } else {
        for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) B.add(G.sphLo, i % 2 ? c : dk, head, TF(V(sd * .085, HC.y - .04 - i * .032, -.02), [0, 0, 0], V(.02, .02, .02)));
      }
    }
  }
}

function hat(B, L, HC, HR, logo){
  const t = L.hat.type; if (!t || t === 'none') return;
  const c = L.hat.color, c2 = L.hat.color2, head = BI.head, y0 = HC.y + .062;   // sits on the forehead, never over the eyes
  const dome = (sx, sy, sz, col, low = .25, jit = .06) => B.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * (.5 + low)), col, head, TF(V(0, y0 + .012, -.004), [-.12, 0, 0], V(sx, sy, sz)), { jit });
  if (t === 'beanie' || t === 'pompom'){
    dome(HR * 1.12, HR * 1.32, HR * 1.18, c, .12, .1);
    B.add(G.tor, c2 === c ? shade(c, .8) : c2, head, TF(V(0, y0 + .02, -.004), [Math.PI / 2 - .12, 0, 0], V(HR * 1.08, HR * 1.13, .11)), { jit: .1 });
    if (t === 'pompom') B.add(G.sph, c2, head, TF(V(0, y0 + HR * 1.38, -.03), [0, 0, 0], V(.036, .036, .036)), { jit: .35 });
    if (L.hat.brand) B.add(G.plane, '#ffffff', head, TF(V(0, y0 + .022, HR * 1.13 + .008), [-.1, 0, 0], V(.045, .045, 1)), { tile: logo(L.hat.brand, lum(c2) < .45) });
  } else if (t === 'santa'){
    B.add(G.cyl, '#c8101e', head, TF(V(.02, y0 + .12, -.03), [-.4, 0, -.5], V(.09, .2, .09)), { deform: v => { const k = .5 - v.y; v.x *= k; v.z *= k; } });
    B.add(G.tor, '#ffffff', head, TF(V(0, y0 + .035, -.004), [Math.PI / 2 - .12, 0, 0], V(HR * 1.08, HR * 1.13, .14)), { jit: .2 });
    B.add(G.sph, '#ffffff', head, TF(V(.1, y0 + .14, -.11), [0, 0, 0], V(.025, .025, .025)), { jit: .2 });
  } else if (t === 'ushanka'){
    dome(HR * 1.18, HR * 1.3, HR * 1.18, '#4a3222', 0, .05);
    B.add(G.tor, '#d8c8a8', head, TF(V(0, y0 + .03, 0), [Math.PI / 2, 0, 0], V(HR * 1.12, HR * 1.12, .16)), { jit: .25 });
    for (const s of [-1, 1]) B.add(G.sph, '#d8c8a8', head, TF(V(s * HR * 1.08, y0 - .035, 0), [0, 0, 0], V(.028, .06, .05)), { jit: .25 });
  } else if (t === 'cap' && L.hat.back){   // worn backwards: brim over the neck, strap opening on the forehead
    dome(HR * 1.08, HR * 1.12, HR * 1.12, c, 0, .04);
    B.add(G.cyl, c2, head, TF(V(0, y0 + .03, -HR * 1.12), [-.2, 0, 0], V(.07, .006, .06)));
    B.add(G.box, shade(c, .7), head, TF(V(0, y0 + .02, HR * 1.07), [-.2, 0, 0], V(.045, .018, .006)));
    if (L.hat.text) B.add(G.box, L.hat.text, head, TF(V(0, y0 + .09, -HR * .98), [.55, 0, 0], V(.05, .008, .003)));
  } else if (t === 'cap'){
    dome(HR * 1.08, HR * 1.12, HR * 1.12, c, 0, .04);
    B.add(G.cyl, c2, head, TF(V(0, y0 + .04, HR * 1.12), [.15, 0, 0], V(.07, .006, .06)));
    if (L.hat.brand) B.add(G.plane, '#ffffff', head, TF(V(0, y0 + .07, HR * 1.07), [-.3, 0, 0], V(.04, .04, 1)), { tile: logo(L.hat.brand, lum(c) < .45) });
  } else if (t === 'bucket'){
    dome(HR * 1.1, HR * 1.18, HR * 1.12, c, .05, .05);
    B.add(G.cyl, c, head, TF(V(0, y0 + .01, 0), [-.06, 0, 0], V(HR * 1.5, .012, HR * 1.5)));
  } else if (t === 'flatcap'){
    B.add(G.sph, '#6a5a4a', head, TF(V(0, y0 + .055, .012), [-.15, 0, 0], V(HR * 1.13, HR * .55, HR * 1.22)), { jit: .08 });
    B.add(G.cyl, '#5a4a3a', head, TF(V(0, y0 + .045, HR * 1.12), [.25, 0, 0], V(.075, .006, .05)));
  } else if (t === 'earmuffs'){
    B.add(G.tor, c2, head, TF(V(0, y0 + .02, 0), [0, 0, 0], V(HR * 1.06, HR * 1.12, .05)));
    for (const s of [-1, 1]) B.add(G.sph, c, head, TF(V(s * HR * 1.0, y0 - .005, 0), [0, 0, 0], V(.03, .038, .036)), { jit: .3 });
  } else if (t === 'headband'){
    B.add(G.tor, c, head, TF(V(0, y0 + .045, -.005), [Math.PI / 2 - .25, 0, 0], V(HR * 1.04, HR * 1.1, .1)), { jit: .1 });
  }
}

// ---------- runtime character ----------
const tv = new THREE.Vector3();
export class Character {
  constructor(L, opts = {}){
    if (L.avatar != null && AV.data) return new AvatarPerson(L, opts);   // Avaturn 3D people (v10)
    if (L.decal != null && PEOPLE.data) return new PhotoPerson(L, opts);   // photo people replace the 3D crowd
    this.look = L; this.name = opts.name || '';
    if (L.gloves && L.mittens == null) L.mittens = chance(.5);
    const { mesh, bones, child, lo } = buildPerson(L, opts);
    this.mesh = mesh; this.b = Object.fromEntries(BONES.map((n, i) => [n, bones[i]]));
    this.rest = Object.fromEntries(BONES.map((n, i) => [n, bones[i].position.clone()]));
    const g = this.group = new THREE.Group(); const root = this.root = new THREE.Group(); g.add(root); root.add(mesh);
    this.lo = lo; this.far = false; this._acc = 0; this._odd = Math.random() < .5; if (lo) root.add(lo);
    if (mesh.userData.face) root.add(mesh.userData.face);   // the photo face stays on the far LOD too
    root.scale.setScalar(L.height);
    if (child) this.b.head.scale.setScalar(1.18);
    this.t = Math.random() * 10; this.ph = Math.random() * 6; this.walk = 0; this.speaking = 0; this.emote = null; this.emoteT = 0; this.blink = 2 + Math.random() * 3;
    this.hand = new THREE.Group(); this.hand.position.set(0, -.07, .02); this.b.handR.add(this.hand);
    this.handL = new THREE.Group(); this.handL.position.set(0, -.07, .02); this.b.handL.add(this.handL);
    this.lookTarget = null; this.eatT = 4 + Math.random() * 4;
    if (!opts.noBlob){ const bl = new THREE.Mesh(G.plane, blobMat()); bl.rotation.x = -Math.PI / 2; bl.position.y = .012; bl.scale.set(.62, .5, 1); bl.renderOrder = 2; bl.userData.blob = true; g.add(bl); this.blob = bl; }
    g.traverse(o => { o.userData.char = this; });
  }
  shadows(on){ this.mesh.castShadow = on; if (this.lo) this.lo.castShadow = on; }
  say(d = 2){ this.speaking = Math.max(this.speaking, d); }
  setEmote(e, d = 2.5){ this.emote = e; this.emoteT = d; }
  update(dt){
    // distance LOD (camera position from the last frame): low-poly mesh past ~8 m, half-rate animation past ~24 m
    if (this.lo){ const e = this.group.matrixWorld.elements, dx = e[12] - LOD_CAM.x, dz = e[14] - LOD_CAM.z, d2 = dx * dx + dz * dz;
      const far = this.far ? d2 > LOD_CFG.out : d2 > LOD_CFG.near; if (far !== this.far){ this.far = far; this.mesh.visible = !far; this.lo.visible = far; }
      if (d2 > LOD_CFG.half){ this._acc += dt; this._odd = !this._odd; if (this._odd) return; dt = this._acc; this._acc = 0; } else this._acc = 0; }
    this.t += dt; const t = this.t, w = Math.min(1.3, this.walk), b = this.b;
    if (w > .02) this.ph += dt * (2.2 + w * 6.2);
    const p = this.ph, s = Math.sin(p);
    const swing = .5 * w;
    b.thighL.rotation.x = -s * swing; b.thighR.rotation.x = s * swing;
    b.shinL.rotation.x = w * (.1 + .75 * Math.max(0, Math.sin(p - .9))); b.shinR.rotation.x = w * (.1 + .75 * Math.max(0, Math.sin(p + Math.PI - .9)));
    b.footL.rotation.x = -b.thighL.rotation.x * .4 - b.shinL.rotation.x * .5; b.footR.rotation.x = -b.thighR.rotation.x * .4 - b.shinR.rotation.x * .5;
    b.hips.position.y = this.rest.hips.y - Math.abs(Math.cos(p)) * .03 * w + .012 * w;
    b.hips.rotation.y = s * .12 * w; b.chest.rotation.y = -s * .16 * w; b.spine.rotation.x = .04 * w;
    const br = Math.sin(t * 1.7) * .012 * (1 - Math.min(1, w)); b.chest.rotation.x = -br;
    b.hips.rotation.z = Math.sin(t * .5) * .015 * (1 - Math.min(1, w)); b.spine.rotation.z = -b.hips.rotation.z;
    const puff = this.look.top.type === 'puffer' || this.look.top.type === 'ski' ? .08 : 0;
    let aL = [s * .35 * w + .02, 0, .1 + puff], aR = [-s * .35 * w + .02, 0, -.1 - puff];
    let fL = -.12 - .2 * w, fR = -.12 - .2 * w;
    if (this.working){ const k = Math.sin(t * 8); aR = [-.75 + k * .12, .1, -.15]; aL = [-.65 - k * .1, -.1, .15]; fR = -.9; fL = -.95; }
    else if (this.holding){ aR = [-.25 - (w > .3 ? s * .1 : 0), 0, -.12]; fR = -1.15; }
    let mo = .25 + Math.sin(t * 1.3) * .05;
    if (this.speaking > 0){ this.speaking -= dt; mo = .8 + Math.abs(Math.sin(t * 14)) * 2.2 * (.6 + .4 * Math.sin(t * 3.1)); b.head.rotation.x = Math.sin(t * 4.5) * .05; b.head.rotation.z = Math.sin(t * 2.3) * .03; }
    else { b.head.rotation.x *= .92; b.head.rotation.z *= .92; }
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.8 + Math.random() * 4;
    const lid = this.blink < 0 ? 1.25 : 0;
    let brow = 0, browY = 0, mw = 1;
    if (this.emoteT > 0){
      this.emoteT -= dt; const e = this.emote;
      if (e === 'angry'){ brow = -.45; browY = -.004; aR = [-1.3 + Math.sin(t * 15) * .25, 0, -.35]; fR = -1.4; mo = Math.max(mo, .9); mw = .8; }
      else if (e === 'happy'){ brow = .3; browY = .004; b.hips.position.y += Math.abs(Math.sin(t * 9)) * .025; mw = 1.35; mo = Math.max(mo, 1.2); aL = [-.3, 0, .9 + Math.abs(Math.sin(t * 8)) * .3]; }
      else if (e === 'wave'){ aR = [-.2, 0, -2.7]; fR = -.4 + Math.sin(t * 11) * .45; brow = .2; browY = .003; mw = 1.2; }
      else if (e === 'think'){ aR = [-1.4, .3, -.3]; fR = -2.2; b.head.rotation.z = .1; brow = .25; }
      else if (e === 'shock'){ brow = .35; browY = .006; mo = 2.8; mw = .7; aL = [-.6, 0, .4]; aR = [-.6, 0, -.4]; fL = fR = -1.4; }
      else if (e === 'eat'){ aR = [-1.1, .35, -.2]; fR = -2.3; mo = 1.4; }
      if (this.emoteT <= 0) this.emote = null;
    }
    if (this.holding && !this.working && this.isCustomer && this.emote == null){ this.eatT -= dt; if (this.eatT < 0){ this.eatT = 5 + Math.random() * 6; this.setEmote('eat', 1.1); } }
    const k = Math.min(1, dt * 10);
    const lerpR = (bn, x, y, z) => { bn.rotation.x += (x - bn.rotation.x) * k; bn.rotation.y += (y - bn.rotation.y) * k; bn.rotation.z += (z - bn.rotation.z) * k; };
    lerpR(b.armL, ...aL); lerpR(b.armR, ...aR);
    b.foreL.rotation.x += (fL - b.foreL.rotation.x) * k; b.foreR.rotation.x += (fR - b.foreR.rotation.x) * k;
    b.mouth.scale.set(mw, 1 + (mo - .25) * 1.6, 1);
    b.lidL.rotation.x = b.lidR.rotation.x = lid;
    b.browL.rotation.z = brow; b.browR.rotation.z = -brow; b.browL.position.y = this.rest.browL.y + browY; b.browR.position.y = this.rest.browR.y + browY;
    if (this.lookTarget){
      b.head.getWorldPosition(tv); const yaw = Math.atan2(this.lookTarget.x - tv.x, this.lookTarget.z - tv.z) - this.group.rotation.y;
      const want = THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1, 1);
      b.neck.rotation.y += (want * .4 - b.neck.rotation.y) * .1; b.head.rotation.y += (want * .6 - b.head.rotation.y) * .1;
      const dy = this.lookTarget.y - tv.y, dh = Math.hypot(this.lookTarget.x - tv.x, this.lookTarget.z - tv.z);
      b.neck.rotation.x += (THREE.MathUtils.clamp(-Math.atan2(dy, dh), -.4, .4) * .7 - b.neck.rotation.x) * .1;
    } else { b.neck.rotation.y *= .94; b.head.rotation.y *= .94; b.neck.rotation.x *= .94; }
  }
}

// Hoťák – curly brown hair, black hoodie with a white tick, joggers, white sneakers
export const HOTAK_LOOK = { female: false, age: 'teen', skin: '#d3a198', height: 1.0, girth: .95,
  hair: { style: 'curly', color: '#6b4426' }, eyes: '#6f8fa8',
  top: { type: 'hoodie', color: '#141416', color2: '#141416', brand: 'tick', hood: true },
  pants: { type: 'joggers', color: '#2a2a2e', stripe: false }, shoes: { type: 'sneakers', color: '#f2f2f2', brand: true },
  hat: { type: 'none' }, scarf: null, gloves: null, glasses: null, beard: null, mustache: false, bag: null, headphones: false, lipstick: null, freckles: true };
export function makeHotak(){ const L = { ...HOTAK_LOOK, hair: { ...HOTAK_LOOK.hair }, top: { ...HOTAK_LOOK.top } }; if (FACE.data){ applyPhoto(L, 83); L.top = { ...HOTAK_LOOK.top }; L.hair = { style: 'curly', color: '#5a3d2a' }; L.hat = { type: 'none' }; } return new Character(L, { name: 'Hoťák', apron: '#9a1a22' }); }
export function makeDawid(){
  const look = { female: false, age: 'senior', skin: '#e6b693', height: 1.0, girth: 1.18,
    hair: { style: 'short', color: '#8a8480' }, eyes: '#4a78a8',
    top: { type: 'puffer', color: '#22314a', color2: '#1a2538', brand: null },
    pants: { type: 'trousers', color: '#2a2a2a' }, shoes: { type: 'boots', color: '#3a2416' },
    hat: { type: 'flatcap' }, scarf: null, gloves: null, glasses: '#6a4a2a', beard: 'stubble', mustache: true, bag: null, headphones: false, lipstick: null };
  if (FACE.data){ applyPhoto(look, 0); look.top = { type: 'puffer', color: '#22314a', color2: '#1a2538', brand: null }; look.hat = { type: 'flatcap' }; look.hair = { style: 'short', color: '#9a9690' }; }
  return new Character(look, { name: 'Dawid Kazimierski', apron: '#9a1a22', chestLogo: LOGOS.arktis, sleeveLogo: LOGOS.polska });
}

// First-person arms (plain meshes attached to the camera; the right grip holds items)
export function makeFPArms(look){
  // photo-like first-person hands: hoodie sleeve pushed up, bare forearm, back of the hand towards the camera,
  // three-segment fingers with knuckles + nails, wide thumb (reaching pose)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: 0 });
  const Y = new THREE.Vector3(0, 1, 0), Zp = new THREE.Vector3(0, 0, 1);
  const seg = (B, col, a, dir, len, r, back, nail) => {    // capsule from a along dir; returns the end point
    const g = new THREE.CapsuleGeometry(r, Math.max(.001, len - r), 5, 14);
    const yv = dir.clone().normalize(), zv = back.clone().sub(yv.clone().multiplyScalar(back.dot(yv))).normalize(), xv = new THREE.Vector3().crossVectors(yv, zv);
    const m = new THREE.Matrix4().makeBasis(xv, yv, zv).setPosition(a.clone().addScaledVector(yv, len / 2));
    B.add(g, col, 0, m);
    if (nail){ const nm = new THREE.Matrix4().makeBasis(xv, yv, zv).setPosition(a.clone().addScaledVector(yv, len * .72).addScaledVector(zv, r * .78)); nm.scale(new THREE.Vector3(r * .82, len * .3, r * .22)); B.add(G.sphHi, nail, 0, nm); }
    return a.clone().addScaledVector(yv, len - r * .35);
  };
  const mk = sx => {
    const B = new Builder(), sl = look.top.color, skin = look.skin, m = sx < 0 ? 1 : -1;   // m mirrors the canonical right hand
    const skinD = shade(skin, .9), knuck = mix(skin, '#d87870', .16), nailC = mix(skin, '#ffe4dc', .55);
    // pushed-up hoodie sleeve with bunched folds + ribbed cuff
    B.add(lathe([[0, .06], [.056, .05], [.058, -.06], [.054, -.17], [.05, -.205], [0, -.21]], 1, .92, 18), sl, 0, null, { jit: .04 });
    for (const [y, r] of [[-.12, .058], [-.155, .056], [-.185, .053]]) B.add(G.tor, shade(sl, .86), 0, TF(V(0, y, 0), [Math.PI / 2, 0, 0], V(r, r * .92, .1)));
    B.add(G.cyl, shade(sl, .7), 0, TF(V(0, -.205, 0), [0, 0, 0], V(.05, .02, .046)));
    // bare forearm (slightly flattened, tapering to the wrist)
    B.add(lathe([[0, -.19], [.042, -.2], [.043, -.25], [.038, -.32], [.031, -.39], [.027, -.43], [.0275, -.445], [0, -.452]], 1, .8, 22), skin, 0, null, { jit: .015 });
    B.add(G.sph, skinD, 0, TF(V(m * .024, -.43, -.004), [0, 0, 0], V(.007, .009, .007)));                    // wrist bone
    // hand: back of the hand faces -z (towards the camera), palm +z
    B.add(G.sphHi, skin, 0, TF(V(0, -.495, .002), [0, 0, 0], V(.04, .056, .017)), { deform: v => { v.z -= (v.x * v.x) * .5; } });
    B.add(G.sphHi, skin, 0, TF(V(-m * .02, -.482, .012), [0, 0, m * .3], V(.018, .03, .016)));                 // thenar (thumb muscle)
    for (let i = 0; i < 4; i++){ const x = m * (-.026 + i * .0175); B.add(G.cap, skinD, 0, TF(V(x * .8, -.505, -.014), [0, 0, -m * (i - 1.5) * .05], V(.0028, .022, .0028))); }   // tendons
    const F = [[-.026, [.041, .026, .02], .0088, -.1], [-.0085, [.046, .03, .021], .0091, -.01], [.009, [.043, .028, .02], .0086, .08], [.026, [.033, .021, .018], .0075, .19]];
    const curl = [.2, .32, .22];
    F.forEach(([x0, L, r, spread], i) => {
      let a = new THREE.Vector3(m * x0, -.548, -.004), dir = new THREE.Vector3(m * Math.sin(spread), -Math.cos(spread), 0), back = new THREE.Vector3(0, 0, -1);
      B.add(G.sph, knuck, 0, TF(a.clone().add(V(0, .002, -.008)), [0, 0, 0], V(r * 1.05, r * .9, r * .8)));
      let ang = 0;
      for (let k = 0; k < 3; k++){
        ang += curl[k] + (i === 3 ? .06 : 0);
        const d = dir.clone().multiplyScalar(Math.cos(ang)).add(new THREE.Vector3(0, 0, Math.sin(ang))).normalize();
        const bk = back.clone().multiplyScalar(Math.cos(ang)).add(dir.clone().multiplyScalar(Math.sin(ang))).normalize();
        a = seg(B, k === 0 ? skin : k === 1 ? mix(skin, knuck, .25) : skin, a, d, L[k], r * (1 - k * .1), bk, k === 2 ? nailC : null);
        if (k < 2) B.add(G.sph, knuck, 0, TF(a.clone().addScaledVector(bk, r * .25), [0, 0, 0], V(r * .95, r * .95, r * .9)));
      }
    });
    // thumb: out to the side, slightly forward (wide reaching grip like the photo)
    let ta = new THREE.Vector3(-m * .03, -.475, .008);
    const tdir = new THREE.Vector3(-m * .78, -.55, .28).normalize(), tback = new THREE.Vector3(m * .3, 0, -1);
    ta = seg(B, skin, ta, tdir, .036, .0118, tback, null);
    B.add(G.sph, knuck, 0, TF(ta, [0, 0, 0], V(.011, .011, .01)));
    ta = seg(B, skin, ta, tdir.clone().add(V(0, -.25, .15)).normalize(), .03, .0105, tback, nailC);
    if (sx > 0){ B.add(G.cyl, '#1e1e24', 0, TF(V(0, -.425, 0), [0, 0, 0], V(.031, .011, .027))); B.add(G.cyl, '#c8ccd4', 0, TF(V(m * 0, -.425, -.028), [Math.PI / 2, 0, 0], V(.014, .006, .014))); B.add(G.circ, '#0e1a2a', 0, TF(V(0, -.425, -.0315), [Math.PI, 0, 0], V(.011, .011, 1))); }
    const geo = B.merge(); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
    const mesh = new THREE.Mesh(geo, mat);
    const pivot = new THREE.Group(); pivot.add(mesh);
    const grip = new THREE.Group(); grip.position.set(0, -.56, .045); pivot.add(grip);
    return { pivot, grip, mesh };
  };
  const R = mk(-1), L = mk(1);
  const g = new THREE.Group(); g.add(R.pivot); g.add(L.pivot);
  return { group: g, R, L };
}

// ---------- photo people (v9): cut-out photos of real-looking people, inflated into a body-shaped slab ----------
// One mesh per person (front + back surface of a "puffed" silhouette, so it has depth from the side), animated in
// the vertex shader: leg/arm swing when walking, breathing, head nod/tilt, lean and sway. Same API as Character.
export const PEOPLE = { data: null, tex: [], btex: {}, geo: [], used: [] };
const NO_MIRROR = new Set(['man_puffer_black', 'man_northface_style', 'woman_ski_jacket', 'woman_senior_coat']);
export async function loadPeople(){
  try {
    const data = await fetch('assets/people/people.json?v=4').then(r => r.json());
    const ld = new THREE.TextureLoader();
    PEOPLE.tex = await Promise.all(data.map(p => new Promise(res => ld.load(`assets/people/${p.k}.webp?v=2`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null)))));
    if (PEOPLE.tex.some(t => !t)) throw new Error('missing photo');
    // real back photos (where we have them); the rest get a back made from the front photo
    const bks = [...new Set(data.filter(p => p.bk).map(p => p.bk))];
    const bt = await Promise.all(bks.map(k => new Promise(res => ld.load(`assets/people/${k}.webp?v=1`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null)))));
    PEOPLE.btex = Object.fromEntries(bks.map((k, i) => [k, bt[i]]).filter(e => e[1]));
    PEOPLE.data = data; PEOPLE.used = data.map(() => 0);
  } catch (e){ console.warn('people photos unavailable', e); PEOPLE.data = null; }
}
export function crewDecal(id){ const i = PEOPLE.data ? PEOPLE.data.findIndex(p => p.crew === id) : -1; return i < 0 ? null : i; }
// pick a photo person that fits the wanted age / sex; the least used ones first so duplicates stay rare
export function pickPerson(o = {}){
  const D = PEOPLE.data; if (!D) return null;
  const all = D.map((p, i) => i).filter(i => !D[i].crew);   // the crew's photos belong to them only
  let c = all.filter(i => (o.female == null || !!D[i].f === !!o.female) && (o.age == null || D[i].a === o.age));
  if (!c.length) c = all.filter(i => o.female == null || !!D[i].f === !!o.female);
  if (!c.length) c = all;
  const m = Math.min(...c.map(i => PEOPLE.used[i])); c = c.filter(i => PEOPLE.used[i] <= m + 1);
  const i = pick(c); PEOPLE.used[i]++; return i;
}
function personGeo(i){
  if (PEOPLE.geo[i]) return PEOPLE.geo[i];
  const p = PEOPLE.data[i], { gx, gy, w, h } = p, cell = h / gy, cap = .115 * Math.min(1.1, h / 1.75 + .15);
  const pos = [], uv = [], back = [], idx = [];
  for (const side of [1, -1]){
    const o = pos.length / 3;
    for (let j = 0; j <= gy; j++) for (let k = 0; k <= gx; k++){
      const d = p.d[j * (gx + 1) + k], u = k / gx, v = 1 - j / gy;
      // rounded profile: depth grows with the distance from the outline, capped like a real torso
      const dd = Math.max(0, d - cell * .75);
      let z = cap * Math.sin(Math.min(1, dd / cap) * Math.PI / 2);
      const hy = v; if (hy > .86) z *= .8;                      // the head is a bit flatter than the body
      pos.push((u - .5) * w, v * h, side * z * (side > 0 ? 1 : .8)); uv.push(u, v); back.push(side < 0 ? 1 : 0);
    }
    for (let j = 0; j < gy; j++) for (let k = 0; k < gx; k++){
      const a = o + j * (gx + 1) + k, b = a + 1, c = a + gx + 1, e = c + 1;
      if (side > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aBack', new THREE.Float32BufferAttribute(back, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  return PEOPLE.geo[i] = g;
}
const PERSON_VS = `
  float hy = position.y / uH, hw = uW * .5;
  float sx = clamp(position.x / (uW * .16), -1., 1.);                       // left / right leg
  float st = sin(uPh);
  transformed.z += uWalk * st * sx * max(0., .5 - hy) * .75;                 // legs swing forward / back
  transformed.y += uWalk * max(0., -st * sx) * max(0., .16 - hy) * .35;      // the stepping foot lifts a little
  float arm = smoothstep(.5, .78, abs(position.x) / hw) * clamp((.8 - hy) / .36, 0., 1.) * step(.36, hy);
  transformed.z -= uWalk * st * sign(position.x) * arm * .09;               // arms swing against the legs
  float chest = smoothstep(.5, .64, hy) * (1. - smoothstep(.74, .84, hy));
  transformed.x *= 1. + chest * uBreath * .012; transformed.z *= 1. + chest * uBreath * .05;
  float head = smoothstep(.79, .87, hy);
  vec3 pv = vec3(0., .835 * uH, 0.), q = transformed - pv;
  float cn = cos(uNod), sn = sin(uNod); q.yz = vec2(cn * q.y - sn * q.z, sn * q.y + cn * q.z);
  float ct = cos(uTilt), stt = sin(uTilt); q.xy = vec2(ct * q.x - stt * q.y, stt * q.x + ct * q.y);
  transformed = mix(transformed, pv + q, head);
  transformed.x += uSway * hy * uH; transformed.z += uLean * hy * uH;      // lean / sway with planted feet
`;
function personMats(tex, U){
  const hook = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uH, uW, uPh, uWalk, uBreath, uNod, uTilt, uSway, uLean;\nattribute float aBack;\nvarying float vBack;\nvarying float vHy;\nvarying float vX;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PERSON_VS + 'vBack = aBack; vHy = hy; vX = position.x;');
    sh.fragmentShader = 'uniform float uNeck, uLong, uW2, uHasBack;\nuniform sampler2D uBackMap;\nuniform vec3 uHair;\nvarying float vBack;\nvarying float vHy;\nvarying float vX;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      `vec4 sampledDiffuseColor = texture2D( map, vMapUv );
      if (vBack > .5){
        // from behind: the clothes without their front details (zips, logos, hands), the head covered by hair / hat
        if (uHasBack > .5){ sampledDiffuseColor.rgb = texture2D( uBackMap, vec2(1. - vMapUv.x, vMapUv.y) ).rgb; }
        else {
        sampledDiffuseColor.rgb = texture2D( map, vMapUv, 3.2 ).rgb * .8;
        float hd = smoothstep(uNeck - .012, uNeck + .01, vHy);
        float lng = uLong > 0. ? smoothstep(uNeck - uLong, uNeck - uLong + .03, vHy) * (1. - smoothstep(.13, .19, abs(vX) / uW2)) : 0.;
        float n = .9 + .1 * sin(vMapUv.x * 230.) * sin(vMapUv.y * 410. + vMapUv.x * 50.);
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, uHair * n, max(hd, lng));
      } }
      diffuseColor *= sampledDiffuseColor;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (vBack > .5) totalEmissiveRadiance *= .25;');
  };
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .88, metalness: 0, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .12 });
  m.onBeforeCompile = hook; m.customProgramCacheKey = () => 'person';
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
  dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform float uH, uW, uPh, uWalk, uBreath, uNod, uTilt, uSway, uLean;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PERSON_VS); };
  dm.customProgramCacheKey = () => 'person-depth';
  return [m, dm];
}
class PhotoPerson {
  constructor(L, opts = {}){
    const p = PEOPLE.data[L.decal];
    this.look = L; this.name = opts.name || ''; this.photo = true;
    L.female = !!p.f; L.age = p.a;
    const sc = L.pscale || (.96 + Math.random() * .08);
    this.U = { uH: { value: p.h }, uW: { value: p.w }, uPh: { value: 0 }, uWalk: { value: 0 }, uBreath: { value: 0 }, uNod: { value: 0 }, uTilt: { value: 0 }, uSway: { value: 0 }, uLean: { value: 0 }, uNeck: { value: p.nk || .87 }, uLong: { value: p.lh || 0 }, uW2: { value: p.w }, uHair: { value: new THREE.Color(p.hc || '#2a2420') }, uBackMap: { value: PEOPLE.btex[p.bk] || null }, uHasBack: { value: PEOPLE.btex[p.bk] ? 1 : 0 } };
    const [m, dm] = personMats(PEOPLE.tex[L.decal], this.U);
    const mesh = this.mesh = new THREE.Mesh(personGeo(L.decal), m); mesh.customDepthMaterial = dm; mesh.frustumCulled = true;
    if (L.mirror) mesh.scale.x = -1;
    const g = this.group = new THREE.Group(); const root = this.root = new THREE.Group(); g.add(root);
    const body = this.body = new THREE.Group(); root.add(body); body.add(mesh); body.scale.setScalar(sc);
    this.h = p.h; this.w = p.w; this.lo = null; this.far = false;
    this.t = Math.random() * 10; this.ph = Math.random() * 6; this.walk = 0; this.speaking = 0; this.emote = null; this.emoteT = 0; this.turn = 0;
    // hands: the item a customer gets is held in front of the belly (the photo's right hand is on the image's left)
    this.hand = new THREE.Group(); this.hand.position.set(-p.w * .2, p.h * .5, .16); body.add(this.hand);
    this.handL = new THREE.Group(); this.handL.position.set(p.w * .3, p.h * .44, .1); body.add(this.handL);
    this.lookTarget = null; this.eatT = 4 + Math.random() * 4;
    if (!opts.noBlob){ const bl = new THREE.Mesh(G.plane, blobMat()); bl.rotation.x = -Math.PI / 2; bl.position.y = .012; bl.scale.set(Math.max(.5, p.w * .95), .42, 1); bl.renderOrder = 2; bl.userData.blob = true; g.add(bl); this.blob = bl; }
    g.traverse(o => { o.userData.char = this; });
  }
  shadows(on){ this.mesh.castShadow = on; }
  say(d = 2){ this.speaking = Math.max(this.speaking, d); }
  setEmote(e, d = 2.5){ this.emote = e; this.emoteT = d; }
  update(dt){
    this.t += dt; const t = this.t, w = Math.min(1.3, this.walk), U = this.U, idle = 1 - Math.min(1, w);
    if (w > .02) this.ph += dt * (2.2 + w * 6.2);
    let bob = Math.abs(Math.cos(this.ph)) * .028 * w, nod = 0, tilt = Math.sin(t * .6 + this.ph) * .02 * idle, sway = Math.sin(this.ph) * .012 * w + Math.sin(t * .45) * .006 * idle, lean = .03 * w;
    let hand = null;
    if (this.speaking > 0){ this.speaking -= dt; nod = Math.sin(t * 4.5) * .07; tilt += Math.sin(t * 2.3) * .04; }
    if (this.emoteT > 0){
      this.emoteT -= dt; const e = this.emote;
      if (e === 'angry'){ sway += Math.sin(t * 22) * .012; lean += .04; nod += -.08; }
      else if (e === 'happy'){ bob += Math.abs(Math.sin(t * 9)) * .045; tilt += Math.sin(t * 5) * .06; }
      else if (e === 'wave'){ bob += Math.abs(Math.sin(t * 7)) * .02; tilt += Math.sin(t * 8) * .08; }
      else if (e === 'think'){ tilt += .14; nod += .06; }
      else if (e === 'shock'){ lean -= .06; bob += .03 * Math.max(0, this.emoteT - .8); }
      else if (e === 'eat'){ nod += .16; hand = 'mouth'; }
      if (this.emoteT <= 0) this.emote = null;
    }
    if (this.holding && !this.working && this.isCustomer && this.emote == null){ this.eatT -= dt; if (this.eatT < 0){ this.eatT = 5 + Math.random() * 6; this.setEmote('eat', 1.1); } }
    if (this.working){ bob += Math.abs(Math.sin(t * 8)) * .01; lean += .05; }
    const k = Math.min(1, dt * 10);
    U.uPh.value = this.ph; U.uWalk.value += (w - U.uWalk.value) * k; U.uBreath.value = Math.sin(t * 1.7);
    U.uNod.value += (nod - U.uNod.value) * k; U.uTilt.value += (tilt - U.uTilt.value) * k; U.uSway.value += (sway - U.uSway.value) * k; U.uLean.value += (lean - U.uLean.value) * k;
    this.root.position.y += (bob - this.root.position.y) * Math.min(1, dt * 14);
    const hp = this.hand.position, ty = hand === 'mouth' ? this.h * .84 : this.h * .5, tx = hand === 'mouth' ? -this.w * .05 : -this.w * .2;
    hp.y += (ty - hp.y) * k; hp.x += (tx - hp.x) * k;
    // turn the body towards the camera (or whoever it looks at) – a photo looks best from the front
    const e = this.group.matrixWorld.elements, tgt = this.lookTarget || LOD_CAM;
    let a = Math.atan2(tgt.x - e[12], tgt.z - e[14]) - this.group.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
    const want = THREE.MathUtils.clamp(a, -1.05, 1.05) * (1 - ss(2.2, 3.0, Math.abs(a)));
    this.turn += (want - this.turn) * Math.min(1, dt * 5); this.body.rotation.y = this.turn;
  }
}

// ---------- Avaturn people (v10): real rigged 3D people made in uhotaka.avaturn.dev ----------
// assets/avatars/avatars.json lists them ([{ k: 'file name without .glb', f: 1 for women, a: 'child'|'teen'|'adult'|'senior' }]).
// Each GLB has a Mixamo skeleton in a T-pose facing +Z; we animate the bones in code (walk, idle, talk, emotes),
// so no animation files are needed. If the list is empty or a file is missing, the photo people are used as before.
export const AV = { data: null, tpl: [], used: [] };
const AV_BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot'];
export async function loadAvatars(){
  try {
    const list = await fetch('assets/avatars/avatars.json?v=1').then(r => r.ok ? r.json() : []);
    if (!Array.isArray(list) || !list.length) return;
    const ld = new GLTFLoader();
    const res = await Promise.all(list.map(p => ld.loadAsync(`assets/avatars/${p.k}.glb`).then(g => g.scene, e => { console.warn('avatar missing', p.k, e); return null; })));
    const data = [], tpl = [];
    res.forEach((sc, i) => { if (!sc) return; const p = list[i]; let hasRig = false; sc.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) hasRig = true; });
      const s2 = (p.rig === 'auto' || !hasRig) ? autoRig(sc, p) : sc; if (!s2) return; prepAvatar(s2); data.push(p); tpl.push(s2); });
    if (!data.length) return;
    AV.data = data; AV.tpl = tpl; AV.used = data.map(() => 0);
  } catch (e){ console.warn('avatars unavailable', e); AV.data = null; }
}
function prepAvatar(sc){
  sc.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sc); sc.userData.h = box.max.y - box.min.y;
  sc.traverse(o => {
    if (o.isMesh){
      o.castShadow = true; o.receiveShadow = false;
      const m = o.material; if (m){ m.envMapIntensity = .5; if (m.metalness != null) m.metalness = Math.min(m.metalness, .1); }
    }
  });
}
// ---------- auto-rig (v10.1): a static model in a T-pose (TRELLIS, Meshy, any 3D scan) gets a Mixamo-named skeleton ----------
// The model is normalised (feet on the ground, centred, `p.h` metres tall, turned by `p.rot` degrees so it faces +Z),
// the joints are placed from the body's measured proportions and every vertex is weighted to the nearest bones.
export function autoRig(src, p = {}){
  src.updateMatrixWorld(true);
  const meshes = []; src.traverse(o => { if (o.isMesh && o.geometry?.attributes.position) meshes.push(o); });
  if (!meshes.length) return null;
  // geometry in one frame: baked world transform, turned to face +Z
  const rot = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(p.rot || 0));
  const geos = meshes.map(m => { const g = (m.isSkinnedMesh ? m.geometry.clone() : m.geometry.clone()); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.applyMatrix4(m.matrixWorld); g.applyMatrix4(rot); return g; });
  let box = new THREE.Box3(); for (const g of geos){ g.computeBoundingBox(); box.union(g.boundingBox); }
  // a T-pose is wider than deep: if the arms point along Z, the model was turned sideways – turn it by 90°
  if (box.max.z - box.min.z > (box.max.x - box.min.x) * 1.15){ const r90 = new THREE.Matrix4().makeRotationY(Math.PI / 2); box = new THREE.Box3(); for (const g of geos){ g.applyMatrix4(r90); g.computeBoundingBox(); box.union(g.boundingBox); } }
  const k = (p.h || 1.75) / (box.max.y - box.min.y), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  for (const g of geos){ g.translate(-cx, -box.min.y, -cz); g.scale(k, k, k); }
  const H = p.h || 1.75;
  // measure: torso half-width at the belly, arm height + span, leg spread
  let tw = 0, span = 0, armY = 0, armN = 0, legX = 0, legN = 0;
  for (const g of geos){ const a = g.attributes.position; for (let i = 0; i < a.count; i++){ const x = Math.abs(a.getX(i)), y = a.getY(i);
    if (y > .55 * H && y < .62 * H) tw = Math.max(tw, x);
    if (y > .55 * H) span = Math.max(span, x);
    if (y < .25 * H){ legX += x; legN++; } } }
  tw = Math.min(tw || .17 * H, .16 * H);
  for (const g of geos){ const a = g.attributes.position; for (let i = 0; i < a.count; i++){ const x = Math.abs(a.getX(i)); if (x > tw + (span - tw) * .5){ armY += a.getY(i); armN++; } } }
  armY = armN ? armY / armN : .8 * H; legX = legN ? Math.max(.05 * H, Math.min(.08 * H, legX / legN)) : .06 * H;
  const tPose = span > tw * 2.2;   // arms really stretched out sideways
  // joints (world == local rest frame: every bone starts unrotated)
  const J = { Hips: [0, .53 * H, 0], Spine: [0, .6 * H, 0], Spine1: [0, .66 * H, 0], Spine2: [0, .72 * H, 0], Neck: [0, .83 * H, 0], Head: [0, .88 * H, 0], HeadTop: [0, H, 0] };
  for (const [s, sg] of [['Left', 1], ['Right', -1]]){
    const sy = tPose ? armY : .8 * H, len = span - tw;
    J[s + 'Shoulder'] = [sg * .03 * H, sy, 0];
    J[s + 'Arm'] = [sg * Math.max(tw * .85, .1 * H), sy, 0];
    J[s + 'ForeArm'] = tPose ? [sg * (tw + len * .42), sy, 0] : [sg * tw * 1.1, .62 * H, 0];
    J[s + 'Hand'] = tPose ? [sg * (tw + len * .82), sy, 0] : [sg * tw * 1.1, .47 * H, 0];
    J[s + 'HandEnd'] = tPose ? [sg * span, sy, 0] : [sg * tw * 1.1, .4 * H, 0];
    J[s + 'UpLeg'] = [sg * legX, .5 * H, 0]; J[s + 'Leg'] = [sg * legX, .28 * H, 0];
    J[s + 'Foot'] = [sg * legX, .055 * H, 0]; J[s + 'Toe'] = [sg * legX, .01 * H, .12 * H];
  }
  const PARENT = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck',
    LeftShoulder: 'Spine2', RightShoulder: 'Spine2', LeftArm: 'LeftShoulder', RightArm: 'RightShoulder', LeftForeArm: 'LeftArm', RightForeArm: 'RightArm', LeftHand: 'LeftForeArm', RightHand: 'RightForeArm',
    LeftUpLeg: 'Hips', RightUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', RightLeg: 'RightUpLeg', LeftFoot: 'LeftLeg', RightFoot: 'RightLeg' };
  const END = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Head: 'HeadTop' };
  for (const s of ['Left', 'Right']) Object.assign(END, { [s + 'Shoulder']: s + 'Arm', [s + 'Arm']: s + 'ForeArm', [s + 'ForeArm']: s + 'Hand', [s + 'Hand']: s + 'HandEnd', [s + 'UpLeg']: s + 'Leg', [s + 'Leg']: s + 'Foot', [s + 'Foot']: s + 'Toe' });
  const names = Object.keys(END), bones = names.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = Object.fromEntries(names.map((n, i) => [n, bones[i]]));
  for (const n of names){ const pa = PARENT[n], v = J[n]; if (pa){ const q = J[pa]; B[n].position.set(v[0] - q[0], v[1] - q[1], v[2] - q[2]); B[pa].add(B[n]); } else B[n].position.set(...v); }
  const seg = names.map(n => [new THREE.Vector3(...J[n]), new THREE.Vector3(...J[END[n]])]), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const torso = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder'].map(n => idx[n]);
  const side = s => ({ arm: ['Arm', 'ForeArm', 'Hand'].map(n => idx[s + n]).concat([idx[s + 'Shoulder'], idx.Spine2]), leg: ['UpLeg', 'Leg', 'Foot'].map(n => idx[s + n]).concat([idx.Hips]) });
  const SL = side('Left'), SR = side('Right'), crotch = .47 * H;
  const P = new THREE.Vector3(), tmp = new THREE.Vector3(), line = new THREE.Line3();
  const dist = (i) => { line.set(seg[i][0], seg[i][1]); line.closestPointToPoint(P, true, tmp); return tmp.distanceTo(P); };
  const root = new THREE.Group(); root.name = 'AutoRig'; root.add(B.Hips);
  const skeleton = new THREE.Skeleton(bones);
  geos.forEach((g, gi) => {
    const a = g.attributes.position, n = a.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++){
      P.fromBufferAttribute(a, i); const ax = Math.abs(P.x), S = P.x >= 0 ? SL : SR;
      let cand;
      if (tPose && ax > tw * 1.05 && P.y > .62 * H) cand = S.arm;
      else if (P.y < crotch && ax > .012 * H) cand = S.leg;
      else if (P.y < crotch) cand = [idx.Hips, SL.leg[0], SR.leg[0]];
      else cand = !tPose && ax > tw * .95 && P.y < .8 * H ? S.arm : torso;
      const w = cand.map(c => [c, 1 / Math.pow(dist(c) + .01, 4)]).sort((x, y) => y[1] - x[1]).slice(0, 3);
      const t = w.reduce((s, e) => s + e[1], 0);
      for (let j = 0; j < 4; j++){ si[i * 4 + j] = w[j] ? w[j][0] : 0; sw[i * 4 + j] = w[j] ? w[j][1] / t : 0; }
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.computeBoundingSphere();
    const sm = new THREE.SkinnedMesh(g, meshes[gi].material); sm.name = meshes[gi].name; root.add(sm);
  });
  root.updateMatrixWorld(true); skeleton.calculateInverses();   // the rest pose is the bind pose
  root.traverse(o => { if (o.isSkinnedMesh) o.bind(skeleton, new THREE.Matrix4()); });
  return root;
}
// pick an avatar that fits the wanted age / sex; the least used ones first so duplicates stay rare
export function pickAvatar(o = {}){
  const D = AV.data; if (!D) return null;
  const all = D.map((p, i) => i);
  let c = all.filter(i => (o.female == null || !!D[i].f === !!o.female) && (o.age == null || D[i].a === o.age));
  if (!c.length) c = all.filter(i => o.female == null || !!D[i].f === !!o.female);
  if (!c.length) c = all;
  const m = Math.min(...c.map(i => AV.used[i])); c = c.filter(i => AV.used[i] <= m + 1);
  const i = pick(c); AV.used[i]++; return i;
}
// bone poses are rotations in the model's rest frame (+Z forward, +X = the person's left), applied parent-first
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const AX = { L: V(1, 0, 0), R: V(-1, 0, 0) };
class AvatarPerson {
  constructor(L, opts = {}){
    const p = AV.data[L.avatar], tpl = AV.tpl[L.avatar];
    this.look = L; this.name = opts.name || ''; this.avatar = true;
    L.female = !!p.f; L.age = p.a;
    const model = this.mesh = cloneSkinned(tpl);
    const g = this.group = new THREE.Group(); const root = this.root = new THREE.Group(); g.add(root);
    const body = this.body = new THREE.Group(); root.add(body); body.add(model);
    const sc = (L.pscale || (.97 + Math.random() * .06)) * (p.s || 1); body.scale.setScalar(sc);
    this.h = tpl.userData.h * sc; this.w = .5; this.lo = null; this.far = false; this._acc = 0; this._odd = Math.random() < .5;
    // bones + their rest pose (local quaternion and the parent's rest rotation in model space)
    model.updateMatrixWorld(true);
    const inv = _q.copy(model.getWorldQuaternion(new THREE.Quaternion())).invert().clone();
    this.b = {}; this.rest = {};
    model.traverse(o => { if (o.isBone && AV_BONES.includes(o.name) && !this.b[o.name]){
      const P = o.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv);
      this.b[o.name] = o; this.rest[o.name] = { q: o.quaternion.clone(), P, Pi: P.clone().invert() };
    } });
    this.ok = AV_BONES.every(n => this.b[n]);
    if (!this.ok) console.warn('avatar skeleton incomplete', p.k);
    // the arms' rest direction (T-pose ≈ ±X, but measured so A-poses work too)
    this.armDir = {};
    for (const s of ['Left', 'Right']){
      const a = this.b[s + 'Arm'], f = this.b[s + 'ForeArm'];
      if (a && f){ a.getWorldPosition(_v1); f.getWorldPosition(_v2); this.armDir[s] = _v2.sub(_v1).applyQuaternion(inv).normalize().clone(); }
      else this.armDir[s] = s === 'Left' ? AX.L.clone() : AX.R.clone();
    }
    this.t = Math.random() * 10; this.ph = Math.random() * 6; this.walk = 0; this.speaking = 0; this.emote = null; this.emoteT = 0;
    // the held item sits in front of the belly (the person's right hand is on -X)
    this.h0 = tpl.userData.h; this.hand = new THREE.Group(); this.hand.position.set(-.12, this.h0 * .56, .2); body.add(this.hand);
    this.handL = new THREE.Group(); this.handL.position.set(.15, this.h0 * .5, .14); body.add(this.handL);
    this.pose = {}; this.lookTarget = null; this.eatT = 4 + Math.random() * 4;
    if (!opts.noBlob){ const bl = new THREE.Mesh(G.plane, blobMat()); bl.rotation.x = -Math.PI / 2; bl.position.y = .012; bl.scale.set(.6, .45, 1); bl.renderOrder = 2; bl.userData.blob = true; g.add(bl); this.blob = bl; }
    g.traverse(o => { o.userData.char = this; });
  }
  shadows(on){ this.mesh.traverse(o => { if (o.isMesh) o.castShadow = on; }); }
  say(d = 2){ this.speaking = Math.max(this.speaking, d); }
  setEmote(e, d = 2.5){ this.emote = e; this.emoteT = d; }
  // set a bone to: rest, then the model-space rotation q (given in the rest frame)
  _set(n, q, k){
    const b = this.b[n], r = this.rest[n]; if (!b) return;
    _q2.copy(r.Pi).multiply(q).multiply(r.P).multiply(r.q);
    if (k >= 1) b.quaternion.copy(_q2); else b.quaternion.slerp(_q2, k);
  }
  _eul(x, y, z){ return new THREE.Quaternion().setFromEuler(_e.set(x, y, z, 'YXZ')); }
  // arm pointing in model-space direction d, elbow bent by `bend` (forward)
  _arm(s, d, bend, k){
    const q = new THREE.Quaternion().setFromUnitVectors(this.armDir[s], _v1.copy(d).normalize());
    this._set(s + 'Arm', q, k);
    this._set(s + 'ForeArm', this._eul(0, s === 'Left' ? -bend : bend, 0), k);
  }
  update(dt){
    if (!this.ok) return;
    // half-rate animation far away (like the other people)
    const e = this.group.matrixWorld.elements, dx = e[12] - LOD_CAM.x, dz = e[14] - LOD_CAM.z, d2 = dx * dx + dz * dz;
    if (d2 > LOD_CFG.half){ this._acc += dt; this._odd = !this._odd; if (this._odd) return; dt = this._acc; this._acc = 0; } else this._acc = 0;
    this.t += dt; const t = this.t, w = Math.min(1.3, this.walk), idle = 1 - Math.min(1, w);
    if (w > .02) this.ph += dt * (2.2 + w * 6.2);
    const p = this.ph, s = Math.sin(p), k = Math.min(1, dt * 10);
    // legs
    const sw = .45 * w;
    this._set('LeftUpLeg', this._eul(s * sw, 0, 0), 1); this._set('RightUpLeg', this._eul(-s * sw, 0, 0), 1);
    const kL = w * (.1 + .8 * Math.max(0, Math.sin(p - .9))), kR = w * (.1 + .8 * Math.max(0, Math.sin(p + Math.PI - .9)));
    this._set('LeftLeg', this._eul(kL, 0, 0), 1); this._set('RightLeg', this._eul(kR, 0, 0), 1);
    this._set('LeftFoot', this._eul(-s * sw * .3 - kL * .4, 0, 0), 1); this._set('RightFoot', this._eul(s * sw * .3 - kR * .4, 0, 0), 1);
    // body
    const br = Math.sin(t * 1.7) * .015 * idle, sway = Math.sin(t * .5) * .02 * idle;
    this._set('Hips', this._eul(0, s * .1 * w, sway), 1);
    this._set('Spine', this._eul(.04 * w, -s * .06 * w, -sway * .6), 1);
    this._set('Spine1', this._eul(-br, -s * .05 * w, 0), 1);
    this._set('Spine2', this._eul(-br, 0, -sway * .4), 1);
    let bob = Math.abs(Math.cos(p)) * .025 * w;
    // arms: down at the sides, swinging against the legs
    const down = .2, as = .32 * w;
    let aL = [V(Math.sin(down), -Math.cos(down), 0).applyAxisAngle(AX.L, -s * as), .15 + .25 * w];
    let aR = [V(-Math.sin(down), -Math.cos(down), 0).applyAxisAngle(AX.L, s * as), .15 + .25 * w];
    let nod = 0, tilt = Math.sin(t * .6 + p) * .03 * idle, yaw = 0;
    if (this.working){ const q = Math.sin(t * 8); aR = [V(-.15, -.9, .3 + q * .08), 1.35]; aL = [V(.15, -.9, .3 - q * .08), 1.35]; nod = .25; }
    else if (this.holding){ aR = [V(-.12, -.95, .18), 1.45]; }
    if (this.speaking > 0){ this.speaking -= dt; nod += Math.sin(t * 4.5) * .07; tilt += Math.sin(t * 2.3) * .05; }
    if (this.emoteT > 0){
      this.emoteT -= dt; const em = this.emote;
      if (em === 'angry'){ aR = [V(-.3, -.55 + Math.sin(t * 15) * .2, .55), 2.0]; nod -= .1; }
      else if (em === 'happy'){ bob += Math.abs(Math.sin(t * 9)) * .04; aL = [V(.75, .45 + Math.abs(Math.sin(t * 8)) * .3, .2), .5]; tilt += Math.sin(t * 5) * .08; }
      else if (em === 'wave'){ aR = [V(-.45, .9, .1), .6 + Math.sin(t * 11) * .4]; tilt += .08; }
      else if (em === 'think'){ aR = [V(-.12, -.85, .4), 2.45]; tilt += .15; nod += .08; }
      else if (em === 'shock'){ aL = [V(.35, -.8, .4), 1.7]; aR = [V(-.35, -.8, .4), 1.7]; nod -= .12; }
      else if (em === 'eat'){ aR = [V(-.1, -.8, .45), 2.55]; nod += .18; }
      if (this.emoteT <= 0) this.emote = null;
    }
    if (this.holding && !this.working && this.isCustomer && this.emote == null){ this.eatT -= dt; if (this.eatT < 0){ this.eatT = 5 + Math.random() * 6; this.setEmote('eat', 1.1); } }
    this._arm('Left', aL[0], aL[1], k); this._arm('Right', aR[0], aR[1], k);
    // head: looks at whoever it talks to
    if (this.lookTarget){
      this.b.Head.getWorldPosition(_v1);
      const a = Math.atan2(this.lookTarget.x - _v1.x, this.lookTarget.z - _v1.z) - this.group.rotation.y;
      yaw = THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
      const dy = this.lookTarget.y - _v1.y, dh = Math.hypot(this.lookTarget.x - _v1.x, this.lookTarget.z - _v1.z);
      nod += THREE.MathUtils.clamp(-Math.atan2(dy, dh), -.4, .4) * .7;
    }
    const P = this.pose; for (const [n, v] of [['nod', nod], ['tilt', tilt], ['yaw', yaw]]) P[n] = (P[n] || 0) + (v - (P[n] || 0)) * Math.min(1, dt * 6);
    this._set('Neck', this._eul(P.nod * .4, P.yaw * .4, P.tilt * .4), 1);
    this._set('Head', this._eul(P.nod * .6, P.yaw * .6, P.tilt * .6), 1);
    this.root.position.y += (bob - this.root.position.y) * Math.min(1, dt * 14);
    const hp = this.hand.position, eat = this.emote === 'eat', ty = eat ? this.h0 * .84 : this.h0 * .56;
    hp.y += (ty - hp.y) * k; hp.z += ((eat ? .14 : .2) - hp.z) * k;
  }
}
