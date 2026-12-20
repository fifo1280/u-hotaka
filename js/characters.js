// Characters v3 – detailed procedural people, rendered as ONE skinned mesh each (1 draw call per person).
// Smooth limbs (elbows / knees bend without gaps), faces with eyelids, brows, lips, real hair volumes,
// branded winter clothing (fictional brands drawn into a shared logo atlas).
import * as THREE from 'three';
import { PH } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODELS } from './models.js';
// v10.19: Blender body parts (hands with fingers, mittens, sneakers, winter boots) – [geometry, material name] lists
const _bp = {}; const BP = name => { if (_bp[name] !== undefined) return _bp[name]; const o = MODELS.body?.getObjectByName(name); if (!o) return null; const out = []; o.traverse(m => { if (m.isMesh) out.push([m.geometry, m.material.name]); }); return (_bp[name] = out.length ? out : null); };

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
  // v10.20: more fictional outdoor/street brands (each drawn like a real label, none copies an existing logo)
  const T = (txt, y, sz, w = 800, f = 'Arial', col = '#fff', it = '') => { g.fillStyle = col; g.font = `${it} ${w} ${sz}px ${f}`; g.textAlign = 'center'; g.fillText(txt, 64, y); };
  at(25, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, 22); g.lineTo(46, 44); g.lineTo(82, 44); g.lineTo(98, 22); g.lineTo(96, 58); g.lineTo(64, 84); g.lineTo(32, 58); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(48, 54); g.lineTo(60, 58); g.lineTo(50, 62); g.fill(); g.beginPath(); g.moveTo(80, 54); g.lineTo(68, 58); g.lineTo(78, 62); g.fill(); g.globalCompositeOperation = 'source-over'; T('ALPENWOLF', 110, 19, 900); });
  at(26, g => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 56, 44, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(28, 76); g.lineTo(56, 34); g.lineTo(68, 52); g.lineTo(78, 40); g.lineTo(100, 76); g.fill(); T('SUMMIT 8848', 122, 17, 800); });
  at(27, g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4, r = i % 2 ? 12 : 40; g.lineTo(64 + Math.sin(a) * r, 50 - Math.cos(a) * r); } g.closePath(); g.fill(); T('NORDKAPP', 114, 22, 900); });
  at(28, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 52, 24, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(64, 52, 50, 14, -.3, 0, 7); g.stroke(); T('ORBIT', 112, 28, 900, 'Arial', '#fff', 'italic'); });
  at(29, g => { T('KRAKEN', 70, 34, 900, 'Impact, Arial'); g.fillStyle = '#fff'; g.beginPath(); for (let x = 8; x <= 120; x += 2) g.lineTo(x, 88 + Math.sin(x / 9) * 6); g.lineTo(120, 98); g.lineTo(8, 98); g.fill(); });
  at(30, g => { g.fillStyle = '#1e7a46'; g.fillRect(6, 34, 116, 58); g.fillStyle = '#fff'; g.font = '900 40px Arial'; g.textAlign = 'center'; g.fillText('FJELL', 64, 78); g.beginPath(); g.moveTo(98, 34); g.lineTo(122, 34); g.lineTo(122, 52); g.fill(); });
  at(31, g => { g.fillStyle = '#f07a1a'; g.beginPath(); g.moveTo(14, 70); g.lineTo(44, 24); g.lineTo(62, 50); g.lineTo(78, 30); g.lineTo(114, 70); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(36, 36); g.lineTo(44, 24); g.lineTo(52, 36); g.fill(); T('TATRA', 100, 30, 900, 'Arial', '#f07a1a'); T('OUTDOOR', 121, 16, 700, 'Arial', '#f07a1a'); });
  at(32, g => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 6; i++){ const a = i * Math.PI / 3, c = Math.cos(a), s2 = Math.sin(a); g.beginPath(); g.moveTo(64, 48); g.lineTo(64 + c * 34, 48 + s2 * 34); g.moveTo(64 + c * 20 - s2 * 10, 48 + s2 * 20 + c * 10); g.lineTo(64 + c * 28, 48 + s2 * 28); g.lineTo(64 + c * 20 + s2 * 10, 48 + s2 * 20 - c * 10); g.stroke(); } T('BOREAL', 114, 24, 800); });
  at(33, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(112, 92); g.lineTo(16, 92); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(64, 46); g.lineTo(88, 84); g.lineTo(40, 84); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; T('VERTEX', 120, 20, 900); });
  at(34, g => { g.fillStyle = '#2050c8'; g.beginPath(); g.arc(64, 60, 52, 0, 7); g.fill(); T('BLAU', 58, 30, 900); T('BERG', 88, 30, 900); });
  at(35, g => { T('STREET', 54, 30, 900, 'Arial', '#fff', 'italic'); T('LAB', 92, 40, 900, 'Arial', '#fff', 'italic'); g.fillStyle = '#fff'; g.fillRect(10, 100, 108, 6); });
  at(36, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 64); g.quadraticCurveTo(64, 8, 118, 64); g.quadraticCurveTo(64, 34, 10, 64); g.fill(); g.beginPath(); g.moveTo(26, 72); g.quadraticCurveTo(64, 30, 102, 72); g.quadraticCurveTo(64, 52, 26, 72); g.fill(); T('AURORA', 106, 24, 800); });
  for (const [i, n] of [[13, 'hairg'], [14, 'linenG'], [15, 'leatherG'], [16, 'knitG'], [17, 'denimG'], [18, 'nylonG'], [19, 'furG'], [20, 'woolG'], [21, 'cottonG'], [22, 'fleeceG'], [23, 'corduroyG'], [24, 'rubberG']]) at(i, g => { if (PH[n]) g.drawImage(PH[n], 0, 0, 128, 128); else { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 128, 128); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
let ATLAS = null;
// v10.2 patterns (drawn in the shader from metric fabric UVs): id → name
export const PATS = ['none', 'stripes', 'breton', 'pinstripe', 'tartan', 'gingham', 'buffalo', 'nordic', 'chevron', 'colorblock', 'camo', 'argyle', 'houndstooth', 'windowpane', 'diagonal', 'raglan',
  'dots', 'zigzag', 'harlequin', 'leopard', 'snowflake', 'waves', 'ombre', 'tiedye', 'checker', 'xmas', 'zebra', 'madras'];   // v10.20: 16–27
// every upper-garment kind: the base shape it is built from, its fabric and which patterns make sense on it
const TOPS = {
  puffer: ['puffer', 18, 'none colorblock camo chevron raglan stripes ombre checker zigzag harlequin waves leopard'], ski: ['ski', 18, 'none colorblock stripes nordic chevron raglan zigzag snowflake ombre'],
  parka: ['parka', 18, 'none camo colorblock chevron raglan ombre checker zigzag stripes'], coat: ['coat', 20, 'none tartan houndstooth windowpane pinstripe madras leopard'],
  wool: ['wool', 20, 'none tartan gingham houndstooth madras checker'], hoodie: ['hoodie', 21, 'none stripes breton colorblock camo raglan diagonal tartan tiedye ombre checker dots zebra'],
  track: ['track', 22, 'none colorblock raglan chevron stripes zigzag waves ombre'], vest: ['vest', 104, 'none camo colorblock chevron checker zigzag ombre'],
  bomber: ['bomber', 111, 'none camo colorblock raglan chevron leopard zebra checker tiedye stripes'], denimjacket: ['bomber', 17, 'none ombre'], leather: ['bomber', 15, 'none'],
  cordjacket: ['bomber', 23, 'none'], flannel: ['bomber', 20, 'buffalo tartan gingham windowpane houndstooth madras'],
  sweater: ['hoodie', 16, 'none nordic stripes breton argyle chevron colorblock diagonal raglan snowflake zigzag harlequin dots waves'], cardigan: ['hoodie', 16, 'none stripes argyle nordic breton colorblock snowflake dots harlequin'],
  turtleneck: ['hoodie', 112, 'none stripes breton nordic argyle chevron waves snowflake dots'], sweatshirt: ['hoodie', 21, 'none stripes colorblock raglan breton diagonal argyle tiedye checker ombre zebra dots'],
  ziphoodie: ['hoodie', 21, 'none stripes colorblock camo raglan tiedye checker'], fleece: ['track', 22, 'none colorblock buffalo raglan chevron zigzag snowflake checker tartan'],
  fleecevest: ['vest', 22, 'none colorblock checker zigzag buffalo'], windbreaker: ['track', 104, 'none colorblock chevron raglan zigzag waves ombre'],
  anorak: ['parka', 104, 'none colorblock camo raglan chevron zigzag ombre checker'], raincoat: ['parka', 111, 'none colorblock raglan dots checker waves stripes harlequin'],
  trench: ['coat', 14, 'none houndstooth madras'], peacoat: ['wool', 20, 'none pinstripe'], duffle: ['coat', 20, 'none tartan madras'],
  blazer: ['wool', 110, 'none houndstooth pinstripe windowpane tartan madras'], varsity: ['bomber', 20, 'raglan colorblock'],
  shearling: ['bomber', 15, 'none'], quilted: ['puffer', 104, 'none colorblock chevron camo harlequin checker ombre'],
  // v10.20 new kinds
  softshell: ['track', 104, 'none colorblock raglan chevron zigzag ombre camo'], gilet: ['vest', 18, 'none colorblock camo chevron checker ombre zigzag'],
  overshirt: ['bomber', 20, 'none buffalo tartan madras gingham checker'], harrington: ['bomber', 111, 'none tartan colorblock checker madras'],
  coach: ['bomber', 104, 'none colorblock checker zebra'], halfzip: ['hoodie', 22, 'none colorblock stripes raglan nordic snowflake'],
  teddy: ['bomber', 22, 'none colorblock checker leopard'], longpuffer: ['parka', 18, 'none colorblock chevron ombre'],
  rugby: ['hoodie', 21, 'stripes breton colorblock checker'], xmasjumper: ['hoodie', 16, 'xmas snowflake nordic argyle'],
  sherpa: ['track', 22, 'none colorblock checker leopard'], cropped: ['puffer', 18, 'none colorblock ombre checker harlequin dots'],
  workjacket: ['bomber', 104, 'none camo buffalo checker'], chore: ['bomber', 14, 'none madras gingham windowpane'],
  hunting: ['bomber', 20, 'buffalo tartan camo checker'], quarterzip: ['hoodie', 21, 'none stripes colorblock raglan breton snowflake'],
  shacket: ['bomber', 20, 'buffalo tartan madras gingham windowpane houndstooth checker'], snowsuit: ['ski', 18, 'none colorblock stripes zigzag snowflake chevron'],
};
const BOTTOMS = { jeans: 'none ombre tiedye', cord: 'none', trousers: 'none pinstripe tartan houndstooth windowpane madras checker', joggers: 'none camo colorblock tiedye checker zebra', cargo: 'none camo checker zebra', chinos: 'none', leggings: 'none camo leopard zebra dots waves tiedye', skirt: 'none tartan gingham houndstooth pinstripe dots leopard checker madras harlequin' };
const HATS = { beanie: 'none stripes breton nordic chevron argyle diagonal houndstooth gingham dots zigzag snowflake checker harlequin xmas', pompom: 'none stripes breton nordic chevron argyle diagonal houndstooth gingham dots zigzag snowflake checker xmas', cap: 'none camo colorblock checker tiedye', bucket: 'none camo tartan leopard checker tiedye', flatcap: 'none tartan houndstooth herringbone madras', ushanka: 'none', santa: 'none', earmuffs: 'none leopard', headband: 'none nordic snowflake zigzag' };
const SCARVES = 'none stripes breton tartan gingham nordic chevron argyle buffalo diagonal houndstooth windowpane dots zigzag harlequin snowflake waves checker madras xmas leopard';
const GLOVES = 'none stripes nordic argyle chevron breton dots zigzag snowflake checker xmas';
const nPat = l => l.split(' ').length;
// v10.20: kinds × patterns of every garment (tops, bottoms, hats, scarves, gloves) – colours multiply this further
export const GARMENT_COUNT = Object.values(TOPS).reduce((n, t) => n + nPat(t[2]), 0) + Object.values(BOTTOMS).reduce((n, t) => n + nPat(t), 0) + Object.values(HATS).reduce((n, t) => n + nPat(t), 0) + nPat(SCARVES) + nPat(GLOVES);
const pat = (list, c2) => { const n = pick(list.split(' ')); return n === 'none' || n === 'herringbone' ? null : [PATS.indexOf(n), c2]; };
export const FAB = { suiting: 110, fleece: 102, rib: 112, knitRib: 112, ripstop: 104, satin: 111, herring: 114, jersey: 106, canvas: 109 };
export const LOGOS = { wool: 20, cotton: 21, fleece: 22, cord: 23, rubber: 24, denim: 17, nylon: 18, fur: 19, knit: 16, hair: 13, linen: 14, leather: 15, white: 0, tick: 1, tickB: 2, peak: 3, arktis: 4, drip: 5, gorlitz: 6, hotak: 7, polska: 8, snow: 9, snowB: 10, bars: 11, barsB: 12, wolf: 25, summit: 26, nordkapp: 27, orbit: 28, kraken: 29, fjell: 30, tatra: 31, boreal: 32, vertex: 33, blauberg: 34, streetlab: 35, aurora: 36 };
// logos drawn in white only: on a light garment they are printed dark (the plane colour multiplies the atlas)
const WHITE_LOGOS = new Set(['peak', 'gorlitz', 'wolf', 'summit', 'nordkapp', 'orbit', 'kraken', 'boreal', 'vertex', 'streetlab', 'aurora']);
const tileUV = i => { const c = i % TILE, r = Math.floor(i / TILE); return [c / TILE, 1 - (r + 1) / TILE, (c + 1) / TILE, 1 - r / TILE]; };
const WHITE_UV = (() => { const [u0, v0, u1, v1] = tileUV(0); return [(u0 + u1) / 2, (v0 + v1) / 2]; })();

let BLOB = null;
function blobMat(){
  if (!BLOB){ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    BLOB = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  return BLOB;
}
// ---------- photo faces (assets/tex/faces.webp, 189 faces: 104 photos + 85 generated) ----------
export const FACE = { data: null, tex: null, mat: null };
// ---------- v10.1 fabric detail: 16 tileable 256px fabrics (R = weave/albedo, G = height) as one texture array ----------
// every clothing piece gets its own metric UVs (repeats around the body instead of one stretched 128px tile)
export const FABRIC = { tex: { value: null } };
// id: denim, cord, fleece, melton, ripstop, knit, jersey, leather, fur, canvas, suiting, satin, rib, rubber, herringbone, hair
const FAB_T = [.2, .25, .3, .3, .07, .12, .15, .15, .22, .15, .2, .4, .1, .1, .2, .05];   // metres covered by one tile
const FAB_K = [.6, .55, .45, .5, .4, .65, .35, .4, .7, .45, .35, .25, .6, .25, .6, .8];    // how strongly the weave shows
const TILE_FAB = { 13: 15, 14: 9, 15: 7, 16: 5, 17: 0, 18: 4, 19: 8, 20: 3, 21: 6, 22: 2, 23: 1, 24: 13 };
async function loadFabrics(){
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/tex/fabrics.webp?v=2'; });
    const S = img.width, n = Math.round(img.height / S), c = document.createElement('canvas'); c.width = S; c.height = S * n;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, S, S * n).data.buffer), S, S, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    FABRIC.tex.value = t;
  } catch (e){ console.warn('fabrics unavailable', e); }
}
export async function loadFaces(){
  loadFabrics();
  try {
    const [data, img] = await Promise.all([fetch('assets/tex/faces.json?v=3').then(r => r.json()), new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/tex/faces.webp?v=3'; })]);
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
// give a random look the identity (face, skin, hair, jacket colour) of a real photographed person
// faces that belong to one specific person only (Bryce 91, Ace 92, Ben 93, Calin 94, Hoťák 83, táta 0) – never on random people
const RESERVED = new Set([0, 83, 91, 92, 93, 94]);
export function applyPhoto(L, k = null){
  if (!FACE.data) return L;
  const ageOk = f => L.age === 'child' ? f.a === 'c' : L.age === 'teen' ? f.a === 't' : L.age === 'senior' ? f.a === 's' : f.a === 'a';
  let f = k != null ? FACE.data[k] : null;
  if (!f){ const free = FACE.data.filter(x => !RESERVED.has(x.k)); let pool = free.filter(x => !!x.f === L.female && ageOk(x)); if (!pool.length) pool = free.filter(x => !!x.f === L.female && (L.age === 'child' ? x.a === 't' : true)); f = pick(pool); }
  L.photo = f.k; L.skin = f.s; L.beard = null; L.mustache = false; L.glasses = null; L.lipstick = null; L.freckles = false;
  if (f.h) L.hair.color = f.h; else L.hair.color = pick(['#14100d', '#2a1c13', '#3d2818']);
  if (f.t) L.hat = { type: 'beanie', color: f.t, color2: shade(f.t, .85), brand: null }; else if (['beanie', 'pompom', 'cap', 'bucket', 'headband', 'ushanka', 'flatcap', 'earmuffs'].includes(L.hat.type)) L.hat = { type: 'none' };
  if (f.c && L.top.type !== 'coat'){ const c = new THREE.Color(f.c); const l = lum(f.c); if (l > .08 && l < .9){ L.top.color = f.c; L.top.color2 = shade(f.c, .75); } }
  return L;
}

let SHARED_MAT = null;
export function charMaterial(){
  if (!SHARED_MAT){ ATLAS = ATLAS || makeAtlas(); SHARED_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, map: ATLAS, alphaTest: .5, roughness: .82, metalness: 0 });
    const arr = a => `float[16](${a.map(v => v.toFixed(3)).join(',')})`;
    SHARED_MAT.onBeforeCompile = sh => {
      sh.uniforms.fabTex = FABRIC.tex;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fabUV; attribute vec4 fabP;\nvarying vec3 vFab; varying vec4 vPat;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvFab = fabUV; vPat = fabP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler2DArray fabTex; varying vec3 vFab; varying vec4 vPat; vec2 fabDH = vec2(0.); float fabW = 1., fabG = .5;
const float FAB_K[16] = ${arr(FAB_K)}; const float FAB_TS[16] = ${arr(FAB_T)};
float pOn(float x, float duty){ float t = abs(fract(x) - .5) * 2.; float w = fwidth(t) * .9 + 1e-4; return 1. - smoothstep(duty - w, duty + w, t); }
float pAA(float x, float e){ float w = fwidth(x) * .9 + 1e-4; return smoothstep(e - w, e + w, x); }
float patMask(int id, vec2 p, float y){
  if (id == 1) return pOn(p.y / .07, .45);
  if (id == 2) return pOn(p.y / .024, .38);
  if (id == 3) return pOn(p.x / .022, .09);
  if (id == 4){ float a = pOn(p.x / .09, .32), b = pOn(p.y / .09, .32); float l = max(pOn(p.x / .09 + .5, .05), pOn(p.y / .09 + .5, .05)); return max(max(a, b) * .5 + a * b * .45, l * .85); }
  if (id == 5 || id == 6){ float s = id == 5 ? .02 : .07; float a = pOn(p.x / s, .5), b = pOn(p.y / s, .5); return (a + b) * .5; }
  if (id == 7){ float band = pAA(y, 1.215) * (1. - pAA(y, 1.365)); float z = abs(fract(p.x / .035) - .5) * .035; float zz = pOn((y - 1.29 + z) / .03, .35);
    float edge = pOn((y - 1.235) / .5, .02) + pOn((y - 1.345) / .5, .02); return clamp(band * zz + edge, 0., 1.); }
  if (id == 8) return pOn((p.y + abs(fract(p.x / .08) - .5) * .08) / .05, .45);
  if (id == 9) return pAA(y, 1.28);
  if (id == 11){ float dx = abs(fract(p.x / .08) - .5), dy = abs(fract(p.y / .12) - .5); float d = dx + dy; float m = 1. - pAA(d, .48);
    float l = max(pOn((p.x / .08 + p.y / .12) * .5, .04), pOn((p.x / .08 - p.y / .12) * .5, .04)); return max(m * .8, l); }
  if (id == 12){ float a = pOn(p.x / .014, .5), b = pOn(p.y / .014, .5), d = pOn((p.x + p.y) / .014, .5); return a * b + (a + b - 2. * a * b) * d; }
  if (id == 13) return max(pOn(p.x / .1, .05), pOn(p.y / .1, .05));
  if (id == 14) return pOn((p.x + p.y) / .06, .4);
  if (id == 16){ vec2 q = fract(p / .045) - .5; float d = length(q); float w = fwidth(d) + 1e-4; return 1. - smoothstep(.2 - w, .2 + w, d); }
  if (id == 17) return pOn((p.y + abs(fract(p.x / .03) - .5) * .05) / .028, .32);
  if (id == 18){ float u = p.x / .07 + p.y / .1, v = p.x / .07 - p.y / .1; float a = pOn(u * .5, .5), b = pOn(v * .5, .5); return a * b + (1. - a) * (1. - b); }
  if (id == 20){ vec2 q = fract(p / .065) - .5; float r = length(q); if (r > .4) return 0.; float l = min(min(abs(q.x), abs(q.y)), min(abs(q.x - q.y), abs(q.x + q.y)) * .7071); float w = fwidth(l) + 1e-4; return (1. - smoothstep(.035 - w, .035 + w, l)) * (1. - smoothstep(.34, .4, r)); }
  if (id == 21) return pOn((p.y + sin(p.x / .05 * 6.2832) * .011) / .035, .42);
  if (id == 22) return clamp((y - 1.) / .42, 0., 1.);
  if (id == 23){ float n = texture(fabTex, vec3(p * .7, 0.)).b; return .5 + .5 * sin(n * 26. + length(p) * 40.); }
  if (id == 24){ float a = pOn(p.x / .11, .5), b = pOn(p.y / .11, .5); return a * b + (1. - a) * (1. - b); }
  if (id == 25){ float row = fract(p.y / .17); float qx = abs(fract(p.x / .06) - .5); float t = (row - .25) / .45;
    float tree = step(0., t) * step(t, 1.) * (1. - pAA(qx, (1. - t) * .42 + .02)); float trunk = step(-.12, t) * step(t, 0.) * (1. - pAA(qx, .07));
    vec2 sq = fract(p / vec2(.06, .17) + vec2(.5, .0)) - vec2(.5, .86); float snow = 1. - pAA(length(sq * vec2(1., 2.83)), .1);
    float band = max(pOn(p.y / .17 + .05, .04), pOn(p.y / .17 - .38, .04)); return max(max(tree, trunk), max(snow, band)); }
  if (id == 26){ float n = texture(fabTex, vec3(p * .9, 0.)).b; float n2 = texture(fabTex, vec3(p * 2.1 + .31, 0.)).b; return pOn((p.x + (n - .5) * .22 + (n2 - .5) * .06) / .045, .34 + (n2 - .5) * .3); }
  if (id == 27){ float a = pOn(p.x / .05, .22), b = pOn(p.y / .05, .22), c = pOn(p.x / .13 + .3, .1), d = pOn(p.y / .13 + .3, .1); return clamp(max(a, b) * .55 + a * b * .3 + max(c, d) * .9, 0., 1.); }
  return 0.;
}`).replace('#include <map_fragment>', `#include <map_fragment>
if (vFab.z > .5){
  float fid = vFab.z - 1.; int ii = int(fid + .5); vec2 fu = vFab.xy;
  vec4 ft = texture(fabTex, vec3(fu, fid)); float k = FAB_K[ii];
  fabW = clamp(1. + (ft.r - .5) * 2. * k, 0., 2.); fabG = ft.g;
  vec2 ddx = dFdx(fu), ddy = dFdy(fu);
  float fall = 1. - smoothstep(.15, .5, max(length(ddx), length(ddy)) * 16.);   // fade the bump out where the weave is sub-pixel
  fabDH = vec2(texture(fabTex, vec3(fu + ddx, fid)).g - ft.g, texture(fabTex, vec3(fu + ddy, fid)).g - ft.g) * k * 2.2 * fall;
}`).replace('#include <color_fragment>', `#include <color_fragment>
if (vFab.z > .5){
  int pid = int(vPat.w + .5);
  if (pid > 0){
    float T = FAB_TS[int(vFab.z - .5)]; vec2 pm = vFab.xy * T; float y = vFab.y * T;
    if (pid == 10){ float n1 = texture(fabTex, vec3(pm * 1.6, 0.)).b, n2 = texture(fabTex, vec3(pm * 1.6 + .37, 0.)).b;
      diffuseColor.rgb = mix(diffuseColor.rgb, vPat.rgb, pAA(n1, .52)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45, pAA(n2, .6)); }
    else if (pid == 19){ float n = texture(fabTex, vec3(pm * 2.4, 0.)).b, n2 = texture(fabTex, vec3(pm * 2.4 + .53, 0.)).b;   // leopard: tinted spots with dark broken rims
      float spot = pAA(n, .6), rim = pAA(n, .54) * (1. - pAA(n, .62)) * pAA(n2, .42); diffuseColor.rgb = mix(diffuseColor.rgb, vPat.rgb, spot); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .18, rim); }
    else diffuseColor.rgb = mix(diffuseColor.rgb, vPat.rgb, patMask(pid, pm, y));
  }
  diffuseColor.rgb *= fabW;
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vFab.z > .5){
  vec3 vSigmaX = normalize(dFdx(-vViewPosition)), vSigmaY = normalize(dFdy(-vViewPosition)), vN = normal;
  vec3 R1 = cross(vSigmaY, vN), R2 = cross(vN, vSigmaX); float fDet = dot(vSigmaX, R1) * faceDirection;
  vec3 vGrad = sign(fDet) * (fabDH.x * R1 + fabDH.y * R2);
  normal = normalize(abs(fDet) * vN - vGrad);
}`).replace('#include <opaque_fragment>', `if (vFab.z > 15.5){   // hair: anisotropic sheen along the strands (Kajiya-Kay style), broken up by the strand texture
  vec3 Vv = normalize(vViewPosition), Tn = normalize((viewMatrix * vec4(0., -1., 0., 0.)).xyz); Tn = normalize(Tn - normal * dot(normal, Tn));
  vec3 Ld = normalize((viewMatrix * vec4(.3, 1., .5, 0.)).xyz), Hh = normalize(Ld + Vv);
  float th = dot(Tn, Hh) + (fabG - .5) * .45, sp = pow(max(0., sqrt(max(0., 1. - th * th))), 70.);
  float th2 = th - .12, sp2 = pow(max(0., sqrt(max(0., 1. - th2 * th2))), 18.);
  outgoingLight += (sp * .28 + sp2 * .06) * mix(diffuseColor.rgb, vec3(1.), .45) * (.4 + fabW * .6);
}
#include <opaque_fragment>`);
    };
    SHARED_MAT.customProgramCacheKey = () => 'fab4';
  }
  return SHARED_MAT;
}

// ---------- geometry ----------
const G = {
  sph: new THREE.SphereGeometry(1, 20, 14), sphHi: new THREE.SphereGeometry(1, 32, 24), sphXL: new THREE.SphereGeometry(1, 64, 48), sphLo: new THREE.SphereGeometry(1, 9, 7),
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
export const LOD_CFG = { near: 64, out: 49, half: 576 };
// v10.20: character detail by graphics quality – on Vysoká and up the hair gets ~4× the strand geometry (set by main.js)
export const CHAR_Q = { hairHi: true };   // squared distances; the 'Minimální' quality pulls them in
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
const TF = (p = V(), r = [0, 0, 0], s = V(1, 1, 1)) => new THREE.Matrix4().compose(p, tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])), s);

// metric fabric UVs in tile units: wrapped shapes repeat a whole number of times around (no seam),
// along their height by real metres; flat pieces get a box projection by their normal
const WRAP = new Set(['LatheGeometry', 'SphereGeometry', 'CylinderGeometry', 'CapsuleGeometry', 'TorusGeometry', 'ConeGeometry']);
function fabUVs(g, uv0, fab, fa){
  const p = g.attributes.position, nr = g.attributes.normal, n = p.count, T = FAB_T[fab];
  if (WRAP.has(g.type)){
    let cx = 0, cz = 0, y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (let i = 0; i < n; i++){ cx += p.getX(i); cz += p.getZ(i); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); }
    cx /= n; cz /= n; let R = 0; for (let i = 0; i < n; i++) R += Math.hypot(p.getX(i) - cx, p.getZ(i) - cz); R /= n;
    const reps = Math.max(1, Math.round(2 * Math.PI * R / T)), tall = y1 - y0 > (x1 - x0) * .5;
    for (let i = 0; i < n; i++){ fa[i * 3] = uv0[i * 2] * reps; fa[i * 3 + 1] = tall ? p.getY(i) / T : uv0[i * 2 + 1] * Math.PI * R / T; fa[i * 3 + 2] = fab + 1; }
  } else for (let i = 0; i < n; i++){
    const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y];
    fa[i * 3] = u / T; fa[i * 3 + 1] = v / T; fa[i * 3 + 2] = fab + 1;
  }
}
class Builder {
  constructor(){ this.list = []; }
  // bone: index or fn(x,y,z) → [[bone, w], ...]; o: { tile, jit, deform(v) }
  add(geo, color, bone, m, o = {}){
    if (this.lo){ const sc = m ? m.getMaxScaleOnAxis() : 1;   // far-LOD copy: drop sub-5mm details, coarser primitives
      if (!o.noLo && !(LOD_SWAP.has(geo) && sc < .0055)) this.lo.push(this._geo(geo === G.sphXL ? G.sph : LOD_SWAP.has(geo) ? lodGeo(geo, m, .35) : latheLo(geo), color, bone, m, o)); }   // noLo: high-detail extras stay out of the far copy
    this.list.push(this._geo(lodGeo(geo, m), color, bone, m, o)); return this;
  }
  _geo(geo, color, bone, m, o){
    const g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.index){ const n = g.attributes.position.count, idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); }
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const uv = g.attributes.uv;
    let tile = o.tile ?? this.defTile;
    const fab = tile == null ? -1 : tile >= 100 ? tile - 100 : TILE_FAB[tile] ?? -1;
    const fa = new Float32Array(n * 3), uv0 = fab >= 0 ? uv.array.slice() : null, pa = new Float32Array(n * 4), pt = o.pat !== undefined ? o.pat : this.defPat;
    if (fab >= 0 && pt){ const pc = new THREE.Color(pt[1]); for (let i = 0; i < n; i++){ pa[i * 4] = pc.r; pa[i * 4 + 1] = pc.g; pa[i * 4 + 2] = pc.b; pa[i * 4 + 3] = pt[0]; } }
    if (fab >= 0) tile = null;
    if (tile != null){ const [u0, v0, u1, v1] = tileUV(tile); for (let i = 0; i < n; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); }
    else for (let i = 0; i < n; i++) uv.setXY(i, WHITE_UV[0], WHITE_UV[1]);
    if (o.deform){ const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < n; i++){ v.fromBufferAttribute(p, i); o.deform(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    if (m) g.applyMatrix4(m);
    if (fab >= 0) fabUVs(g, uv0, fab, fa);
    g.setAttribute('fabUV', new THREE.BufferAttribute(fa, 3)); g.setAttribute('fabP', new THREE.BufferAttribute(pa, 4));
    const col = new THREE.Color(color), ca = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = g.attributes.position;
    for (let i = 0; i < n; i++){
      const j = 1;   // v10.2: no per-vertex colour noise – it showed up as random dots; fabric textures give the variation now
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
function lathe(pts, sx = 1, sz = 1, seg = 18){
  if (pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse();   // v10.2: a profile drawn top→down made inside-out faces (skirts were see-through, legs/arms lit from inside)
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, .0001), y)), seg); g.scale(sx, 1, sz);
  const L = g.userData.lathe = [pts, sx, sz, seg, 0, 0, 0];   // remembered (incl. later .translate) for the far-LOD rebuild
  g.translate = (x, y, z) => { L[4] += x; L[5] += y; L[6] += z; return THREE.BufferGeometry.prototype.translate.call(g, x, y, z); };
  return g; }
// v10 perf: the far-LOD copy of a lathe (coats, trousers, hair…) gets ~half the segments around – 1/3 of all far-LOD triangles were lathes
const latheLo = geo => { const L = geo.userData.lathe; if (!L) return geo; return geo.userData.lo ||= lathe(L[0], L[1], L[2], Math.max(8, Math.round(L[3] * .55))).translate(L[4], L[5], L[6]); };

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
const JACKET = ['#18181b', '#1f2a40', '#2f3b2c', '#4a4f55', '#c2b49a', '#a87a4a', '#6a1f26', '#e9e6df', '#3c4a5c', '#5b4a3a', '#20343a', '#7b6a58', '#d9a13b', '#8a2d2d', '#2d5a87', '#c4566a', '#e2dcd0', '#344d3e',
  // v10.20
  '#0f3d3e', '#5c2a4a', '#b8442e', '#e0b84a', '#7a8a3a', '#3a6ea5', '#9fb8cc', '#f2efe6', '#2b2440', '#8c6b9e', '#d97a3a', '#4d6b57', '#c9c2b4', '#121a2a', '#7d2f3a', '#a3a89b', '#e86f5a', '#1d5c4a', '#6b4a2e', '#f0c8a0', '#5a6b7c', '#b02838', '#2f2f35', '#cfe0d8'];
const KNIT = ['#c8202f', '#efe6d4', '#22355e', '#2f5a3c', '#d4952a', '#5a3a6e', '#e88aa6', '#1a1a1a', '#8fb7cf', '#d35a2a', '#7a7a7a', '#a8323e',
  '#f2c230', '#3a8a8a', '#9a4a7a', '#c8d8e8', '#6a8a3a', '#e8a8b8', '#4a2a1a', '#f08a4a', '#2a6ab0', '#d8c8a8', '#7a1a2a', '#b8e0c8', '#ffffff', '#5a5a8a'];
const PANTS = ['#1c2433', '#283548', '#3d4f6a', '#16161a', '#2c2c30', '#4a4038', '#5a5f66', '#3a2f2a', '#6b5d4f', '#1f2b24',
  '#5a7aa0', '#8aa4c0', '#2a2a40', '#4a3a5a', '#6a2a2a', '#c8c0b0', '#3a4a3a', '#7a6a4a', '#9a9a9a', '#1a3a4a'];
const BRANDS = ['tick', 'tick', 'peak', 'peak', 'arktis', 'drip', 'snow', 'gorlitz', 'bars', 'wolf', 'summit', 'nordkapp', 'orbit', 'kraken', 'fjell', 'tatra', 'boreal', 'vertex', 'blauberg', 'streetlab', 'aurora', null, null, null];
export const HAIR_STYLES = ['short', 'fade', 'curly', 'curtains', 'quiff', 'sidepart', 'buzz', 'long', 'wavy', 'ponytail', 'bun', 'bob', 'afro', 'braids', 'mullet', 'bald'];

export function randomLook(o = {}){ return applyPhoto(randomLook0(o)); }
export function baseLook(o = {}){ return randomLook0(o); }
function randomLook0(o = {}){
  const age = o.age ?? pick(['child', 'teen', 'teen', 'adult', 'adult', 'adult', 'adult', 'senior', 'senior']);
  const female = o.female ?? chance(.5);
  let style = pick(HAIR_STYLES);
  if (!female && ['bun', 'ponytail', 'braids', 'long', 'bob', 'wavy'].includes(style) && chance(.85)) style = pick(['short', 'fade', 'curly', 'curtains', 'quiff', 'sidepart', 'buzz']);
  if (female && ['bald', 'buzz', 'fade', 'mullet'].includes(style)) style = pick(['long', 'bob', 'ponytail', 'bun', 'wavy', 'curly', 'braids']);
  if (age === 'senior' && !female && chance(.45)) style = pick(['bald', 'short', 'sidepart']);
  const top = pick(age === 'senior' ? ['coat', 'coat', 'parka', 'puffer', 'wool', 'peacoat', 'duffle', 'cardigan', 'trench', 'blazer', 'quilted', 'shearling', 'turtleneck', 'longpuffer', 'gilet', 'xmasjumper', 'quarterzip', 'harrington']
    : age === 'child' ? ['puffer', 'puffer', 'ski', 'parka', 'anorak', 'raincoat', 'fleece', 'sweater', 'ziphoodie', 'quilted', 'snowsuit', 'snowsuit', 'xmasjumper', 'sherpa', 'longpuffer']
    : ['puffer', 'puffer', 'parka', 'coat', 'hoodie', 'track', 'ski', 'vest', 'wool', 'bomber', 'denimjacket', 'leather', 'cordjacket', 'flannel', 'sweater', 'cardigan', 'turtleneck', 'sweatshirt',
       'ziphoodie', 'fleece', 'fleecevest', 'windbreaker', 'anorak', 'raincoat', 'trench', 'peacoat', 'duffle', 'blazer', 'varsity', 'shearling', 'quilted',
       'softshell', 'gilet', 'overshirt', 'harrington', 'coach', 'halfzip', 'teddy', 'longpuffer', 'rugby', 'xmasjumper', 'sherpa', 'cropped', 'workjacket', 'chore', 'hunting', 'quarterzip', 'shacket']);
  let c1 = pick(JACKET), c2 = chance(.5) ? pick(JACKET) : shade(c1, .7);
  if (top === 'leather' || top === 'shearling') c1 = pick(['#1a1414', '#2a1c16', '#3a2418', '#5a3a24', '#6a4a30']);
  if (top === 'denimjacket') c1 = pick(['#3a5a82', '#2a4466', '#5a7aa0', '#1e2c40', '#8aa4c0']);
  if (top === 'cordjacket') c1 = pick(['#6a4a2a', '#5a5a3a', '#8a5a30', '#3a3a2a', '#a87a4a']);
  if (top === 'trench') c1 = pick(['#c2b08a', '#b8a078', '#5a4a3a', '#2a2a2a']);
  if (top === 'peacoat') c1 = pick(['#1c2433', '#1a1a1e', '#3a2a2a']);
  if (top === 'raincoat') c1 = pick(['#e8c020', '#d83030', '#2a7ac0', '#1e8a5a', '#f08030']);
  if (top === 'varsity'){ c1 = pick(['#6a1f26', '#1f2a40', '#2f3b2c', '#18181b']); c2 = '#efe9dc'; }
  if (top === 'xmasjumper'){ c1 = pick(['#b01c2a', '#1e5a3a', '#1c2a4a', '#8a1a2a', '#efe6d4']); c2 = c1 === '#efe6d4' ? '#b01c2a' : '#f2efe6'; }
  if (top === 'teddy' || top === 'sherpa') c1 = pick(['#e8dcc4', '#d8c8a8', '#c2a882', '#f2efe6', '#6a5a4a', '#3a3a3a']);
  if (top === 'chore' || top === 'workjacket') c1 = pick(['#2a3a5a', '#5a4a2a', '#3a4a2a', '#b88a4a', '#1a1a1a']);
  const topPat = pat(TOPS[top][2], top === 'xmasjumper' ? c2 : chance(.6) ? pick(JACKET.concat(KNIT)) : shade(c1, .55));
  const brand = top === 'coat' || top === 'wool' ? null : pick(BRANDS);
  const hatT = pick(age === 'child' ? ['pompom', 'pompom', 'beanie', 'none'] : ['none', 'none', 'none', 'beanie', 'beanie', 'pompom', 'cap', 'earmuffs', 'ushanka', 'santa', 'flatcap', 'bucket', 'headband']);
  return {
    female, age, skin: pick(SKIN),
    height: (age === 'child' ? .64 : age === 'teen' ? .95 : 1) * (female ? .94 : 1) * (.96 + Math.random() * .08),
    girth: (age === 'senior' ? 1.06 : 1) * (.92 + Math.random() * .22),
    hair: { style, color: age === 'senior' ? pick(['#d8d4cc', '#a8a4a0', '#7a7470', '#eeeae4']) : pick(HAIRC) },
    eyes: pick(['#4a78a8', '#5a3a1e', '#4a7a3a', '#2a1a10', '#6a8aa8', '#7a6a3a']),
    top: { type: top, color: c1, color2: c2, brand: ['coat', 'wool', 'denimjacket', 'leather', 'cordjacket', 'flannel', 'cardigan', 'trench', 'peacoat', 'duffle', 'blazer', 'shearling', 'turtleneck', 'overshirt', 'chore', 'hunting', 'shacket', 'xmasjumper'].includes(top) ? null : brand, sleeveLogo: chance(.45), backLogo: chance(.35), hood: chance(.5), fur: chance(.35), pat: topPat },
    pants: (() => { const t = female && chance(.2) && age !== 'child' ? 'skirt' : female && chance(.12) ? 'leggings' : pick(['jeans', 'jeans', 'joggers', 'trousers', 'trousers', 'cargo', 'chinos']); const cord = t === 'trousers' && chance(.35);
      return { type: t, color: t === 'chinos' ? pick(['#c2b08a', '#8a7a5a', '#4a4a3a', '#2a3040']) : t === 'cargo' ? pick(['#4a4a3a', '#2a2a2a', '#5a5040', '#3a4030']) : pick(PANTS), stripe: t === 'joggers' && chance(.4), cord, pat: cord ? null : pat(BOTTOMS[t], pick(PANTS.concat(['#c8c0b0', '#6a1f26', '#2f5a3c']))) }; })(),
    shoes: { type: pick(age === 'senior' ? ['boots', 'boots', 'sneakers'] : ['sneakers', 'sneakers', 'sneakers', 'boots', 'winter']), color: pick(['#f2f2f2', '#f2f2f2', '#18181a', '#3a2416', '#6a4a2a', '#8a8a8a', '#c8b89a', '#2d5a87', '#c8202f', '#1e5a3a', '#e8c020', '#5a3a6e', '#e88aa6']), brand: chance(.7) },
    hat: { type: hatT, color: pick(KNIT), color2: pick(KNIT), brand: chance(.4) ? pick(['tick', 'peak', 'arktis', 'drip', 'wolf', 'nordkapp', 'fjell', 'tatra', 'boreal', 'blauberg', 'kraken']) : null, pat: pat(HATS[hatT] || 'none', pick(KNIT)), herring: chance(.33) },
    scarf: chance(.45) ? pick(KNIT) : null,
    gloves: chance(.35) ? pick(KNIT) : null,
    glasses: chance(age === 'senior' ? .55 : .18) ? pick(['#1a1a1a', '#6a4a2a', '#b8b8c0']) : null,
    beard: !female && (age === 'adult' || age === 'senior') && chance(.4) ? pick(['full', 'goatee', 'stubble', 'stubble']) : null,
    mustache: !female && (age === 'adult' || age === 'senior') && chance(.2),
    bag: chance(.35) ? pick(['paper', 'backpack', 'tote', 'cross']) : null,
    headphones: (age === 'teen' || age === 'adult') && chance(.15),
    lipstick: female && age !== 'child' && chance(.45) ? pick(['#b02838', '#c4566a', '#8a2a3a']) : null,
    freckles: chance(.15),
    herring: chance(.4),
    scarfPat: pat(SCARVES, pick(KNIT)), glovesPat: pat(GLOVES, pick(KNIT)),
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
  const SH = (F ? .15 : .168) * Math.max(.95, W * .98) + (['puffer', 'ski', 'parka'].includes((TOPS[L.top.type] || [L.top.type])[0]) ? .02 : 0);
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
  const top = { ...L.top, kind: L.top.type, type: (TOPS[L.top.type] || [L.top.type])[0] }, kind = top.kind, tc = top.color, tc2 = top.color2, puffy = ['puffer', 'ski'].includes(top.type), skin = L.skin;
  const hem = { blazer: .86, peacoat: .78, trench: .45, raincoat: .66, anorak: .84, sweater: .88, turtleneck: .88, cardigan: .84, sweatshirt: .9, quilted: .82, longpuffer: .56, cropped: .98, chore: .86, shacket: .84, overshirt: .87, teddy: .92, coach: .93, harrington: .95, xmasjumper: .88, rugby: .9 }[kind] ?? { coat: .5, wool: .66, parka: .76, puffer: .9, ski: .9, hoodie: .9, track: .92, vest: .9, bomber: .95 }[top.type] ?? .9;
  const darkTop = lum(tc) < .45;
  const logo = (name, dark) => name == null ? null : (name === 'tick' ? (dark ? LOGOS.tick : LOGOS.tickB) : name === 'snow' ? (dark ? LOGOS.snow : LOGOS.snowB) : name === 'bars' ? (dark ? LOGOS.bars : LOGOS.barsB) : LOGOS[name]);
  const logoC = (name, dark) => WHITE_LOGOS.has(name) && !dark ? '#161618' : '#ffffff';   // white-only logos print dark on light cloth

  // ----- legs -----
  const legW = side => (x, y) => {
    const th = BI['thigh' + side], sh = BI['shin' + side];
    const s = ss(.57, .47, y), h = ss(.86, .97, y) * .45;
    return [[th, (1 - s) * (1 - h)], [sh, s * (1 - h)], [BI.hips, h]];
  };
  const pc = L.pants.color, skirt = L.pants.type === 'skirt', ptp = L.pants.type;
  const PANT_TILE = ptp === 'jeans' ? LOGOS.denim : ptp === 'trousers' ? (L.pants.cord ? LOGOS.cord : FAB.suiting) : ptp === 'joggers' ? FAB.fleece : ptp === 'leggings' ? FAB.jersey : ptp === 'cargo' ? FAB.ripstop : ptp === 'chinos' ? FAB.canvas : FAB.suiting;
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const x = sx * HX;
    const legCol = skirt ? (L.pants.legs || '#1c1c22') : pc;
    const pt = L.pants.type, jog = pt === 'joggers' || pt === 'leggings', lg = pt === 'leggings';
    const lk = lg ? .9 : pt === 'cargo' ? 1.06 : 1;
    const prof = [[.0, 1.0], [.092, .985], [.088 * lk, .9], [.076 * lk, .7], [.062 * lk, .54], [.06 * lk, .48], [.062 * lk, .38], [jog ? .046 : .054, .16], [jog ? .05 : .056, .1], [jog ? .05 : .056, .08], [.0, .079]];
    const g = lathe(prof.map(([r, y]) => [r * Math.min(1.15, W), y]), 1, 1, 16); g.translate(x, 0, 0);
    const legTile = pt === 'jeans' ? LOGOS.denim : pt === 'trousers' ? (L.pants.cord ? LOGOS.cord : FAB.suiting) : pt === 'joggers' ? FAB.fleece : pt === 'leggings' ? FAB.jersey : pt === 'cargo' ? FAB.ripstop : pt === 'chinos' ? FAB.canvas : skirt ? FAB.rib : undefined;
    B.add(g, legCol, legW(side), null, { tile: legTile, pat: skirt ? null : L.pants.pat });
    if (pt === 'cargo') B.add(G.box, shade(pc, .85), legW(side), TF(V(x + sx * .068 * Math.min(1.15, W) * lk, .66, .005), [0, 0, 0], V(.016, .1, .07)), { tile: FAB.ripstop, pat: L.pants.pat });   // side pockets
    if (L.femboy && skirt){ const sw = Math.min(1.15, W); B.add(lathe([[.0, .565], [.067 * sw, .565], [.071 * sw, .62], [.0, .62]], 1, 1, 14).translate(x, 0, 0), skin, legW(side)); for (const y of [.53, .55]) B.add(G.tor, L.femboy.stripe || '#f28ab0', legW(side), TF(V(x, y, 0), [Math.PI / 2, 0, 0], V(.066 * sw, .066 * sw, .03))); }
    if (L.pants.stripe && !skirt) B.add(G.box, '#f2f2f2', legW(side), TF(V(x + sx * .07 * Math.min(1.15, W), .55, 0), [0, 0, 0], V(.006, .8, .02)));
  }
  // pelvis
  B.add(lathe([[.0, .8], [.12, .84], [.155, .9], [.158, .97], [.15, .995], [.0, 1.0]], .98 * W, .64 * W), pc, (x, y) => [[BI.hips, 1 - ss(1.0, 1.08, y) * .4], [BI.spine, ss(1.0, 1.08, y) * .4]], null, { pat: skirt ? null : L.pants.pat, tile: PANT_TILE });
  if (skirt) B.add(lathe([[.0, 1.0], [.17, .98], [.2, .82], [.22, .62], [.0, .615]], W, .8 * W), pc, BI.hips, null, { tile: FAB.suiting, pat: L.pants.pat });

  // ----- shoes -----
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const b = BI['foot' + side], x = sx * HX, sc = L.shoes.color, st = L.shoes.type;
    const bpU = BP(st === 'sneakers' ? 'SneakerUpper' : 'BootUpper'), bpS = BP(st === 'sneakers' ? 'SneakerSole' : 'BootSole');
    if (bpU && bpS){ const bc = st === 'sneakers' ? sc : st === 'winter' ? '#2a2420' : sc, wm = st === 'sneakers' && sc === '#f2f2f2' ? '#e4e4e4' : '#f4f4f4';
      const tf = TF(V(x, 0, .02), [0, 0, 0], V(1, st === 'sneakers' ? 1 : .92, 1));
      for (const [g] of bpU) B.add(g, bc, b, tf, { tile: st === 'sneakers' ? null : LOGOS.leather });
      for (const [g, mn] of bpS){ if (mn === 'Fur' && st !== 'winter') continue; B.add(g, mn === 'Fur' ? '#e8e0d0' : mn === 'Lace' ? (st === 'sneakers' ? '#f4f4f4' : shade(bc, .6)) : (st === 'sneakers' ? wm : '#1a1614'), b, tf, { tile: mn === 'Sole' ? LOGOS.rubber : null }); }
      if (st === 'sneakers' && L.shoes.brand) B.add(G.plane, '#ffffff', b, TF(V(x + sx * .047, .05, .03), [0, sx * Math.PI / 2, 0], V(.08, .08, 1)), { tile: logo('tick', lum(sc) < .5) });
      continue; }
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
  const kt = TOPS[kind] ? TOPS[kind][1] : null, tp = top.pat || null, raglan = tp && tp[0] === 15;
  const clothTile = kind === 'coat' && L.herring ? FAB.herring : kind === 'bomber' && top.color === '#1c2638' ? LOGOS.denim : kt ?? LOGOS.nylon;
  const bodyPat = raglan ? null : tp, sleeveCol = raglan ? tp[1] : (kind === 'varsity' ? top.color2 : null);
  const bulk = puffy ? .028 : top.type === 'parka' || top.type === 'coat' || top.type === 'wool' ? .012 : 0;
  const waist = F ? .138 : .152, chest = F ? .168 : .18;
  const prof = [[0, hem - .005], [.168 + bulk + (hem < .9 ? .02 : 0), hem]];
  if (hem < .9) prof.push([.172 + bulk + (hem < .7 ? .015 : 0), .9]);
  prof.push([.16 + bulk, 1.0], [waist + bulk, 1.1], [chest - .005 + bulk, 1.22], [chest + bulk, 1.32], [chest - .004 + bulk, 1.39], [.165 + bulk * .5, 1.43], [.12, 1.47], [.07, 1.5], [.055, 1.51], [0, 1.512]);
  B.add(lathe(puffy ? quilt(prof, kind === 'quilted' ? .007 : .014, kind === 'quilted' ? .06 : .1) : prof, 1.0 * W, .66 * W, 28), tc, tw, null, { tile: clothTile, pat: bodyPat });
  const qa0 = puffy ? .015 : 0;
  const fz = y => { // approx. front surface z of the torso at height y
    let r = .16; for (let i = 1; i < prof.length; i++){ const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1){ r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); break; } } return r * .66 * W;
  };
  if (top.type === 'ski') B.add(lathe([[0, 1.24], [chest + bulk + .002, 1.24], [chest + bulk + .002, 1.34], [0, 1.34]], 1.0 * W, .665 * W, 24), tc2, tw);
  if (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type) && !['denimjacket', 'flannel', 'cardigan', 'overshirt', 'shacket', 'chore', 'hunting'].includes(kind)) B.add(G.box, shade(tc, .55), tw, TF(V(0, (hem + 1.46) / 2, fz(1.2) + .004), [0, 0, 0], V(.008, 1.46 - hem, .006)));
  if (top.type === 'coat' || top.type === 'wool'){
    for (let i = 0; i < 4; i++) for (const x of [-.045, .045]) B.add(G.sph, '#1a1410', tw, TF(V(x, 1.02 + i * .1, fz(1.02 + i * .1) + .004), [0, 0, 0], V(.012, .012, .006)));
    for (const s of [-1, 1]) B.add(G.box, shade(tc, .82), tw, TF(V(s * .06, 1.38, fz(1.38) + .006), [0, 0, s * .45], V(.05, .16, .01)));
    if (top.type === 'coat') B.add(lathe([[0, 1.06], [waist + bulk + .006, 1.06], [waist + bulk + .006, 1.1], [0, 1.1]], 1.0 * W, .665 * W, 20), shade(tc, .7), tw);
  }
  if (top.type === 'bomber') B.add(lathe([[0, hem], [.168 + qa0, hem], [.168 + qa0, hem + .05], [0, hem + .05]], 1.0 * W, .665 * W, 20), kind === 'bomber' ? '#1a1a1a' : kind === 'varsity' ? top.color2 : shade(tc, .8), tw, null, { tile: kind === 'denimjacket' ? LOGOS.denim : FAB.rib });
  if (['puffer', 'ski', 'parka', 'track', 'vest'].includes(top.type)) B.add(lathe([[.0, 1.44], [.085, 1.445], [.09, 1.53], [.0, 1.53]], 1.1, 1.0, 18), shade(tc, .92), () => [[BI.chest, .5], [BI.neck, .5]]);
  const hooded = ['hoodie', 'ziphoodie'].includes(kind) || ['raincoat', 'anorak', 'duffle'].includes(kind) || (top.hood && ['puffer', 'parka', 'vest'].includes(kind));
  if (hooded){
    B.add(G.sph, shade(top.type === 'vest' ? tc2 : tc, .9), () => [[BI.chest, .6], [BI.neck, .4]], TF(V(0, 1.47, -.1 - qa0), [.3, 0, 0], V(.15, .1, .09)), { tile: clothTile, pat: bodyPat });
    if (top.type === 'parka' && top.fur) B.add(G.tor, '#d8ccb4', () => [[BI.chest, .5], [BI.neck, .5]], TF(V(0, 1.5, -.05), [1.3, 0, 0], V(.12, .1, .2)), { jit: .25 });
  }
  if (kind === 'hoodie' || kind === 'ziphoodie'){
    B.add(G.box, shade(tc, .9), tw, TF(V(0, 1.06, fz(1.06) + .006), [0, 0, 0], V(.2, .1, .012)));
    for (const s of [-1, 1]) B.add(G.cyl, '#f0f0f0', tw, TF(V(s * .035, 1.36, fz(1.36) + .01), [0, 0, 0], V(.004, .12, .004)));
  }
  // v10.2 details of the new kinds
  const zipK = ['ziphoodie', 'fleece', 'windbreaker', 'anorak', 'raincoat', 'denimjacket', 'leather', 'cordjacket', 'varsity', 'shearling', 'fleecevest', 'quilted', 'softshell', 'gilet', 'harrington', 'coach', 'halfzip', 'quarterzip', 'teddy', 'sherpa', 'workjacket'];
  if (zipK.includes(kind) && !['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type)) B.add(G.box, shade(tc, .55), tw, TF(V(0, (hem + 1.46) / 2, fz(1.2) + .004), [0, 0, 0], V(.008, 1.46 - hem, .006)));
  if (['cardigan', 'denimjacket', 'flannel', 'overshirt', 'shacket', 'chore', 'hunting'].includes(kind)) for (let i = 0; i < 5; i++){ const y = hem + .06 + i * (1.38 - hem - .06) / 4; B.add(G.cyl, kind === 'denimjacket' ? '#b88a3a' : '#e8e0d0', tw, TF(V(.006, y, fz(y) + .005), [Math.PI / 2, 0, 0], V(.007, .004, .007))); }
  if (kind === 'turtleneck') B.add(lathe([[0, 1.45], [.062, 1.45], [.066, 1.5], [.062, 1.575], [0, 1.575]], 1, 1, 20), tc, (x, y) => [[BI.chest, 1 - ss(1.46, 1.54, y)], [BI.neck, ss(1.46, 1.54, y)]], null, { tile: clothTile, pat: bodyPat });
  if (kind === 'shearling'){ B.add(G.tor, '#e8dcc4', () => [[BI.chest, .6], [BI.neck, .4]], TF(V(0, 1.46, 0), [Math.PI / 2 - .15, 0, 0], V(.12, .1, .22)), { tile: LOGOS.fur }); }
  if (['varsity', 'sweatshirt', 'sweater', 'fleece', 'xmasjumper', 'rugby', 'quarterzip', 'halfzip', 'sherpa'].includes(kind)) B.add(lathe([[0, hem], [fz(hem + .02) / (.66 * W) + .004, hem], [fz(hem + .04) / (.66 * W) + .004, hem + .04], [0, hem + .04]], 1.0 * W, .665 * W, 24), kind === 'varsity' ? top.color2 : shade(tc, .85), tw, null, { tile: FAB.rib });
  if (kind === 'trench' || kind === 'duffle' || kind === 'peacoat'){ for (let i = 0; i < 3; i++) for (const x of [-.05, .05]) B.add(kind === 'duffle' ? G.cap : G.sph, kind === 'duffle' ? '#d8c8a0' : '#2a2018', tw, TF(V(x, 1.12 + i * .1, fz(1.12 + i * .1) + .005), [0, 0, kind === 'duffle' ? Math.PI / 2 : 0], V(.008, kind === 'duffle' ? .014 : .009, .006))); }
  if (kind === 'trench') B.add(lathe([[0, 1.04], [waist + bulk + .008, 1.04], [waist + bulk + .008, 1.08], [0, 1.08]], 1.0 * W, .665 * W, 20), shade(tc, .85), tw, null, { tile: FAB.canvas });
  if (kind === 'blazer' || kind === 'peacoat') for (const s of [-1, 1]) B.add(G.box, shade(tc, .8), tw, TF(V(s * .06, 1.36, fz(1.36) + .006), [0, 0, s * .45], V(.05, .16, .01)), { tile: clothTile });
  // stitched quilting, zipper pull, pockets, drawstring tips
  const ringAt = (y, col, h = .005) => { const r = fz(y) / (.66 * W) + .003; B.add(lathe([[0, y], [r, y], [r, y + h], [0, y + h]], 1.0 * W, .665 * W, 24), col, tw); };
  if (top.type === 'puffer' || top.type === 'ski') for (const y of [1.05, 1.15, 1.25, 1.35]) if (y > hem + .03) ringAt(y, shade(tc, .74));
  if (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type)) B.add(G.box, '#c8ccd2', tw, TF(V(.006, 1.42, fz(1.42) + .01), [0, 0, 0], V(.008, .022, .004)));
  if (['puffer', 'parka', 'coat', 'bomber', 'ski', 'wool'].includes(top.type)) for (const sd of [-1, 1]){ const y = Math.max(hem + .07, 1.1); B.add(G.box, shade(tc, .8), tw, TF(V(sd * .085, y, fz(y) + .006), [0, sd * .35, 0], V(.07, .008, .012))); B.add(G.box, shade(tc, .62), tw, TF(V(sd * .085, y - .035, fz(y - .035) + .004), [0, sd * .35, 0], V(.004, .06, .006))); }
  if (kind === 'hoodie' || kind === 'ziphoodie') for (const sd of [-1, 1]) B.add(G.cyl, '#d8d8d8', tw, TF(V(sd * .035, 1.297, fz(1.3) + .012), [0, 0, 0], V(.006, .014, .006)));
  if (kind === 'track') for (const s of [-1, 1]) B.add(G.box, tc2, tw, TF(V(s * .1, 1.2, fz(1.2) + .003), [0, 0, 0], V(.012, .5, .006)));
  if (o.apron){
    B.defTile = LOGOS.linen;
    B.add(G.box, o.apron, tw, TF(V(0, .98, fz(1.05) + .012), [-.02, 0, 0], V(.3 * W, .48, .008)));
    B.add(G.box, o.apron, tw, TF(V(0, 1.3, fz(1.3) + .01), [0, 0, 0], V(.17, .2, .008)));
    B.add(G.plane, '#ffffff', tw, TF(V(0, 1.02, fz(1.05) + .02), [0, 0, 0], V(.16, .16, 1)), { tile: LOGOS.hotak });
    for (const s of [-1, 1]) B.add(G.box, o.apron, tw, TF(V(s * .085, 1.42, fz(1.4) - .01), [0, 0, 0], V(.018, .1, .01)));
  }
  if (o.chestLogo != null) B.add(G.plane, '#ffffff', tw, TF(V(.075, 1.37, fz(1.37) + .014), [0, .25, 0], V(.07, .07, 1)), { tile: o.chestLogo });
  if (o.sleeveLogo != null) B.add(G.plane, '#ffffff', tw, TF(V(-.075, 1.37, fz(1.37) + .014), [0, -.25, 0], V(.06, .06, 1)), { tile: o.sleeveLogo });
  // v10.2: everything worn around the neck is fitted to what is under it, so nothing pokes through
  const qa = puffy ? .015 : 0, hasCollar = ['puffer', 'ski', 'parka', 'track', 'vest'].includes(top.type);
  const torsoR = y => { let r = 0; for (let i = 1; i < prof.length; i++){ const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1){ r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); break; } } return [r * W + qa, r * .66 * W + qa]; };
  const neckNeed = y => { const [tx, tz] = torsoR(y); let nx = Math.max(tx, .05), nz = Math.max(tz, .05);
    if (hasCollar && y > 1.44 && y < 1.535){ nx = Math.max(nx, .09 * 1.1 + .004); nz = Math.max(nz, .09 + .004); }
    if (top.kind === 'turtleneck' && y < 1.57){ nx = Math.max(nx, .066); nz = Math.max(nz, .066); }
    return [nx, nz]; };
  // v10.20 brand prints: every candidate spot is tested against what else sits on the chest (zip, pull, pockets, drawstrings,
  // track stripes, scarf ends, cross-bag strap, collar, hem) and the first free one wins – logos never overlap anything
  if (top.brand && !o.apron){
    const ob = [[-1, 1, 1.415, 3], [-1, 1, -1, hem + .035]];
    const zipped = (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type) && !['denimjacket', 'flannel', 'cardigan', 'overshirt', 'shacket', 'chore', 'hunting'].includes(kind)) || zipK.includes(kind);
    if (zipped) ob.push([-.013, .013, hem, 1.47]);
    if (['puffer', 'ski', 'parka', 'track', 'vest', 'bomber'].includes(top.type)) ob.push([-.006, .02, 1.39, 1.46]);
    if (['puffer', 'parka', 'coat', 'bomber', 'ski', 'wool'].includes(top.type)){ const y = Math.max(hem + .07, 1.1); for (const sd of [-1, 1]) ob.push([sd * .085 - .045, sd * .085 + .045, y - .075, y + .015]); }
    if (kind === 'hoodie' || kind === 'ziphoodie'){ ob.push([-.11, .11, 1.0, 1.12]); for (const sd of [-1, 1]) ob.push([sd * .035 - .009, sd * .035 + .009, 1.29, 1.43]); }
    if (kind === 'track' || kind === 'softshell') for (const sd of [-1, 1]) ob.push([sd * .1 - .011, sd * .1 + .011, .9, 1.47]);
    if (['cardigan', 'denimjacket', 'flannel', 'overshirt', 'shacket', 'chore', 'hunting'].includes(kind)) ob.push([-.006, .018, hem, 1.4]);
    if (L.scarf){ ob.push([.018, .118, 1.185, 1.52]); ob.push([-.006, .066, 1.26, 1.52]); }
    if (L.bag === 'cross') for (let t = -.24; t <= .24; t += .02){ const x = -.68 * t, y = 1.24 + .73 * t; ob.push([x - .018, x + .018, y - .018, y + .018]); }
    if (L.headphones && !L.scarf) ob.push([-.11, .11, 1.4, 1.6]);
    const free = (x, y, sz) => { const h = sz / 2 + .004, rx = torsoR(y)[0];
      return Math.abs(x) + sz / 2 < rx * .74 && ob.every(([a, b, c, d]) => x + h < a || x - h > b || y + h < c || y - h > d); };
    const wantBig = ['hoodie', 'sweatshirt', 'rugby', 'halfzip'].includes(kind) || (kind === 'track' && top.bigLogo !== false);
    const C = (wantBig ? [[0, 1.27, .13], [0, 1.2, .12], [0, 1.17, .1]] : []).concat([[.078, 1.345, .078], [-.078, 1.345, .078], [.074, 1.29, .072], [-.074, 1.29, .072], [.066, 1.22, .066], [-.066, 1.22, .066], [0, 1.2, .07], [.05, 1.33, .058], [-.05, 1.33, .058], [.05, 1.25, .056], [-.05, 1.25, .056]]);
    const spot = C.find(([x, y, sz]) => free(x, y, sz));
    if (spot){ const [x, y, sz] = spot, dz = puffy ? .02 : .013;
      B.add(G.plane, logoC(top.brand, darkTop), tw, TF(V(x, y, fz(y) + dz), [0, x * 3.2, 0], V(sz, sz, 1)), { tile: logo(top.brand, darkTop) }); }
    // a second, smaller print on the left upper sleeve (turned a bit to the front so it clears a track stripe)
    if (top.sleeveLogo){ const pb = puffy ? .018 : top.type === 'parka' ? .01 : 0, r = .059 + pb + .007, th = .75, sl = top.type === 'vest' ? shade(tc2, .9) : (raglan ? tp[1] : kind === 'varsity' ? tc2 : tc);
      const ax = SH + Math.cos(th) * r, az = Math.sin(th) * r * .95, y = 1.31;
      B.add(G.plane, logoC(top.brand, lum(sl) < .45), (px, py) => [[BI.armL, 1]], TF(V(ax, y, az), [0, Math.PI / 2 - th, 0], V(.05, .05, 1)), { tile: logo(top.brand, lum(sl) < .45) }); }
    // a big back print when nothing hangs over the back (hood, backpack, long hair)
    const longHair = ['long', 'wavy', 'braids', 'ponytail', 'mullet', 'curlymullet'].includes(L.hair.style);
    if (top.backLogo && !hooded && L.bag !== 'backpack' && !longHair){ const y = 1.27, sz = Math.min(.16, torsoR(y)[0] * 1.05);
      B.add(G.plane, logoC(top.brand, darkTop), tw, TF(V(0, y, -fz(y) - (puffy ? .02 : .013)), [0, Math.PI, 0], V(sz, sz, 1)), { tile: logo(top.brand, darkTop) }); }
  }
  let neckOuter = .07;
  if (L.scarf){
    B.defTile = LOGOS.knit; B.defPat = L.scarfPat;
    const ys = [], t = .013; for (let y = 1.462; y <= 1.562; y += .0125) ys.push(y);
    const need = ys.map(neckNeed); const sz = Math.max(...need.map(([nx, nz]) => (nz + t) / (nx + t)));
    const outer = ys.map((y, i) => Math.max(need[i][0] + t, (need[i][1] + t) / sz) + Math.sin(i / (ys.length - 1) * Math.PI) * .007);
    const inner = ys.map((y, i) => Math.max(.035, Math.min(need[i][0], need[i][1] / sz) - .004));
    // closed loop: outside going up, inside coming down → a tube around the neck, open at the top
    const pr = ys.map((y, i) => [outer[i], y]).concat(ys.slice().reverse().map((y, i) => [inner[ys.length - 1 - i], y]));
    pr.push([outer[0], ys[0]]);
    neckOuter = Math.max(...outer);
    const sg = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 24); sg.scale(1, 1, sz);
    B.add(sg, L.scarf, (x, y) => [[BI.chest, 1 - ss(1.42, 1.53, y) * .6], [BI.neck, ss(1.42, 1.53, y) * .6]]);
    // the two ends: a strip that hugs the front of the jacket (+ quilting) from under the roll down to the chest
    const strip = (x0, x1, y0, y1, d) => {
      const NX = 4, NY = 10, pos = [], idx = [], [rx0] = torsoR(1.3);
      const surf = (x, y) => { const [rx, rz] = torsoR(y); const k = Math.min(.98, Math.abs(x) / Math.max(rx, .05)); return rz * Math.sqrt(1 - k * k); };
      for (const side of [0, 1]) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++){
        const y = y1 + (y0 - y1) * j / NY, x = x0 + (x1 - x0) * i / NX + (y1 - y) * .08;
        pos.push(x, y, surf(x, y) + .004 + side * d);
      }
      const row = NX + 1, half = row * (NY + 1);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const a0 = j * row + i, b0 = a0 + 1, c0 = a0 + row, d0 = c0 + 1;
        idx.push(half + a0, half + c0, half + b0, half + b0, half + c0, half + d0, a0, b0, c0, b0, d0, c0); }
      for (let j = 0; j < NY; j++) for (const [p, q] of [[0, 0], [NX, NX]]){ const a0 = j * row + p, c0 = a0 + row; if (p === 0) idx.push(a0, c0, half + a0, half + a0, c0, half + c0); else idx.push(a0, half + a0, c0, half + a0, half + c0, c0); }
      for (let i = 0; i < NX; i++){ const a0 = NY * row + i, b0 = a0 + 1; idx.push(a0, half + a0, b0, b0, half + a0, half + b0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const uvs = []; for (let k = 0; k < pos.length / 3; k++) uvs.push((pos[k * 3] - x0) / (x1 - x0), (pos[k * 3 + 1] - y0) / (y1 - y0)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      return g;
    };
    B.add(strip(.025, .085, 1.2, 1.5, .016), L.scarf, BI.chest);
    B.add(strip(.0, .055, 1.27, 1.5, .016), shade(L.scarf, .9), BI.chest);
    B.defTile = null; B.defPat = null;
  }
  if (L.headphones && !L.scarf){ const k = hasCollar ? (.099 + .02) / .09 : 1; B.add(G.tor, '#1a1a1a', BI.chest, TF(V(0, 1.47, .03), [Math.PI / 2 - .3, 0, 0], V(.09 * k, .08 * k, .1))); }
  if (L.bag === 'backpack'){ B.add(G.cap, tc2 === tc ? '#2a2a2a' : tc2, BI.chest, TF(V(0, 1.22, -fz(1.22) - .07), [0, 0, 0], V(.12, .08, .06)), { jit: .05 }); for (const s of [-1, 1]) B.add(G.box, '#1a1a1a', BI.chest, TF(V(s * .09, 1.3, 0), [0, 0, 0], V(.025, .02, fz(1.3) * 2 + .02))); }
  if (L.bag === 'cross'){ B.add(G.box, '#1a1a1a', tw, TF(V(0, 1.24, fz(1.24) + .01), [0, 0, .75], V(.02, .48, .006))); B.add(G.box, pick(['#1a1a1a', '#5a3a2a', '#c8c0b0']), BI.hips, TF(V(-.12, 1.02, fz(1.0) + .03), [0, 0, 0], V(.13, .09, .05))); }

  // ----- arms -----
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const a = BI['arm' + side], f = BI['fore' + side], h = BI['hand' + side], x = sx * SH;
    const aw = (px, y) => { const s = ss(1.2, 1.09, y), c = ss(1.37, 1.47, y) * .45; return [[a, (1 - s) * (1 - c)], [f, s * (1 - c)], [BI.chest, c]]; };
    const sl = top.type === 'vest' ? shade(tc2, .9) : sleeveCol || tc;
    const pb = puffy ? .018 : top.type === 'parka' ? .01 : 0;
    const ap = [[0, 1.45], [.04 + pb, 1.448], [.056 + pb, 1.432], [.062 + pb, 1.395], [.056 + pb, 1.3], [.05 + pb, 1.15], [.047 + pb, 1.1], [.043 + pb, .98], [.043 + pb, .935], [.0, .93]];
    const g = lathe(puffy ? quilt(ap, .009, .1) : ap, 1, .95, 14);
    g.translate(x, 0, 0); B.add(g, sl, aw, null, { tile: top.type === 'vest' ? FAB.knitRib : kind === 'varsity' ? LOGOS.leather : clothTile, pat: top.type === 'vest' || raglan ? null : bodyPat });
    if (top.type === 'track' || top.brand === 'bars') B.add(G.box, tc2 === tc ? '#f2f2f2' : tc2, aw, TF(V(x + sx * (.062 + pb), 1.18, 0), [0, 0, sx * -.04], V(.006, .5, .025)));
    B.add(G.cyl, shade(tc, top.type === 'coat' || top.type === 'wool' ? .85 : .7), f, TF(V(x, .94, 0), [0, 0, 0], V(.047 + pb, .03, .045 + pb)));

    if (top.type === 'parka' && top.fur) B.add(G.tor, '#d8ccb4', f, TF(V(x, .94, 0), [Math.PI / 2, 0, 0], V(.05, .05, .1)), { jit: .2 });
    const hc = L.gloves || skin, hx = x + sx * .004;
    if (L.gloves){ B.defTile = LOGOS.knit; B.defPat = L.glovesPat; }
    const bpH = BP((L.gloves && L.mittens ? 'Mitten' : 'Hand') + side);
    if (bpH){ for (const [g] of bpH) B.add(g, hc, h, TF(V(hx, .885, .004), [0, 0, 0], V(.92, .92, .92))); }
    else if (L.gloves && L.mittens){
      B.add(G.sph, hc, h, TF(V(hx, .845, .005), [0, 0, 0], V(.032, .062, .042)), { jit: .08 });
      B.add(G.sph, hc, h, TF(V(hx - sx * .005, .86, .04), [.4, 0, 0], V(.016, .03, .016)));
    } else {
      B.add(G.sph, hc, h, TF(V(hx, .86, .003), [0, 0, 0], V(.024, .042, .04)));
      for (let i = 0; i < 4; i++){ const z = -.022 + i * .015, len = [.024, .03, .028, .022][i]; B.add(G.cap, hc, h, TF(V(hx - sx * .004, .81 - len * .3, z + .002), [.15, 0, -sx * .12], V(.0075, len, .0075))); }
      B.add(G.cap, hc, h, TF(V(hx - sx * .01, .845, .04), [.6, 0, sx * .3], V(.009, .022, .009)));
    }
    B.defTile = null; B.defPat = null;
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
  if (L.photo == null){   // v10.2: a photo face already has eyes, nose and mouth – the modelled ones poked through it as dots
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
  }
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
  B.defTile = ['beanie', 'pompom', 'earmuffs', 'headband'].includes(L.hat.type) ? LOGOS.knit : L.hat.type === 'flatcap' ? (L.hat.herring ? FAB.herring : LOGOS.wool) : ['cap', 'bucket'].includes(L.hat.type) ? FAB.canvas : null;
  B.defPat = L.hat.pat || null; hat(B, L, HC, HR, logo); B.defTile = null; B.defPat = null;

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
  const s = L.hair.style, c = L.hair.color, dk = shade(c, .72), lt = shade(c, 1.3), head = BI.head, HI = CHAR_Q.hairHi;
  if (s === 'bald'){ B.add(G.tor, c, head, TF(V(0, HC.y - .01, -.035), [Math.PI / 2 - .2, 0, 0], V(HR * .92, HR * .85, .06)), { jit: .2 }); return; }
  const cap = (k, low, jit = .25, noise = .03) => B.add(HI ? G.sphXL : G.sphHi, c, head, TF(HC, [0, 0, 0], V(HR * k, HR * k * 1.15, HR * k * 1.07)), { jit, deform: v => {
    const front = v.z > 0 ? v.z : 0; const lim = low + front * front * .75;
    if (v.y < lim) v.y = lim + (v.y - lim) * .05;
    const n = Math.sin(v.x * 23) * Math.cos(v.z * 19) * Math.sin(v.y * 17); v.multiplyScalar(1 + n * noise);
    if (HI){ const az = Math.atan2(v.x, v.z), k = Math.max(0, 1 - v.y) * .8 + .2; v.multiplyScalar(1 + (Math.sin(az * 28 + v.y * 6) * .007 + Math.sin(az * 61 - v.y * 11) * .0035) * k); }   // fine combed ridges running down from the crown
    headDeform(v); } });
  // keeps every hair piece off the eyes/brows (face window in front of the head)
  const hatted = L.hat && !['none', 'headband', 'earmuffs'].includes(L.hat.type), hatLine = HC.y + .045;
  // keeps every hair piece off the eyes/brows (face window in front of the head) and under the hat
  const offFace = (x, y, z, r) => !(Math.abs(x) < .085 && z + r > .04 && y - r < 1.718) && !(hatted && y + r > hatLine);
  const clump = (d, r, col, out) => { const x = HC.x + d.x * HR * out * .93, y = HC.y + d.y * HR * out * 1.12, z = HC.z + d.z * HR * out * 1.05; if (!offFace(x, y, z, r)) return; B.add(G.sphLo, col, head, TF(V(x, y, z), [Math.random(), Math.random(), 0], V(r, r * (.8 + Math.random() * .4), r)), { jit: .25 }); };
  const tufts = () => {};   // v10.3: the little bumps looked like dots – strand locks give the texture now
  // v10.3 strand locks: thin flattened strands laid on the hair volume, combed from the crown down (detail + shading)
  const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _M = new THREE.Matrix4();
  const lock = (px, py, pz, tx, ty, tz, nx, ny, nz, len, w, col, lo = true) => {
    if (!offFace(px, py, pz, .006) || !offFace(px + tx * len, py + ty * len, pz + tz * len, .006)) return;
    _Y.set(tx, ty, tz).normalize(); _Z.set(nx, ny, nz); _Z.addScaledVector(_Y, -_Z.dot(_Y)).normalize(); _X.crossVectors(_Y, _Z);
    _M.makeBasis(_X, _Y, _Z).scale(V(w, len, w * .4)).setPosition(px + tx * len * .5, py + ty * len * .5, pz + tz * len * .5);
    B.add(G.cone, col, head, _M.clone(), { tile: LOGOS.hair, noLo: !lo });   // a cone tapers to the tip (a unit capsule would be 3× too long)
  };
  const crown = (n, k, low, len, w = .0075) => {   // over the scalp: meridians from the crown towards the hairline
    for (let i = 0; i < n; i++){
      const az = i * 2.39996 + .3, el = .25 + (i % 7) / 7 * (1.2 - low);   // elevation from the top (rad)
      const d = V(Math.sin(el) * Math.sin(az), Math.cos(el), Math.sin(el) * Math.cos(az));
      const t = V(Math.cos(el) * Math.sin(az), -Math.sin(el), Math.cos(el) * Math.cos(az));
      const px = HC.x + d.x * HR * k * .95, py = HC.y + d.y * HR * k * 1.15, pz = HC.z + d.z * HR * k * 1.07;
      t.addScaledVector(d, -.35 - len * 2).normalize();   // bent in so the strand lies on the curved scalp
      lock(px, py, pz, t.x, t.y * 1.1, t.z, d.x, d.y, d.z, len * (.8 + (i % 3) * .15) * (.6 + .4 * Math.min(1, el / .8)), w, i % 3 === 0 ? lt : i % 2 ? c : shade(c, .88), false);
    }
  };
  const fall = (n, rx, rz, y0, y1, a0, a1, cy = 0, tilt = .08) => {   // hanging hair: strands down the back/sides of a long volume
    const N = HI ? n * 4 : n, w = HI ? .0075 : .011;   // v10.20: 4× the strands (finer) on high graphics
    for (let i = 0; i < N; i++){
      const m = HI ? .08 : 0, a = a0 + m + (a1 - a0 - 2 * m) * (i + .5) / N, sx = Math.sin(a), sz = Math.cos(a), y = y0 - (i % 3) * .012, r = HI ? .97 : 1;   // v10.20: hi strands sit just inside the outline
      lock(sx * rx * r, y, sz * rz * r + cy, sx * tilt, -1, sz * tilt - .05, sx, 0, sz, (y0 - y1) * (.85 + (i % 4) * .05), w, i % 5 === 0 && HI ? lt : i % 2 ? c : shade(c, .9), !HI || i % 4 === 0);
    }
  };
  // v10.20 high graphics: a soft hairline of fine strands along the forehead/temples and combed strands over the scalp
  const hairline = (n, k, len) => {
    for (let i = 0; i < n; i++){
      const az = -1.25 + 2.5 * (i + .5) / n, el = 1.0 + Math.abs(az) * .18;
      const d = V(Math.sin(el) * Math.sin(az), Math.cos(el), Math.sin(el) * Math.cos(az));
      const px = HC.x + d.x * HR * k * .95, py = HC.y + d.y * HR * k * 1.15, pz = HC.z + d.z * HR * k * 1.07;
      lock(px, py + len * .5, pz, d.x * .3, -1, d.z * .3, d.x, d.y, d.z, len * (.8 + (i % 3) * .2), .0045, i % 2 ? c : dk, false);
    }
  };
  const hiDetail = () => {
    if (!HI || hatted) return;
    if (['short', 'sidepart', 'curtains', 'quiff', 'mullet', 'long', 'wavy', 'bob', 'ponytail', 'bun', 'braids'].includes(s)){
      hairline(26, 1.05, .022);
    }
    if (s === 'ponytail') for (let i = 0; i < 28; i++){ const a = i * 2.39996, r = .012 + (i % 4) * .004; lock(Math.sin(a) * r, HC.y - .03, -.13 + Math.cos(a) * r * .8, Math.sin(a) * .05, -1, -.35, Math.sin(a), 0, Math.cos(a), .16 + (i % 3) * .02, .006, i % 2 ? c : lt, false); }
    if (s === 'bun') for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; lock(Math.cos(a) * .04, HC.y + .115 + Math.sin(a * 3) * .01, -.06 + Math.sin(a) * .04, -Math.sin(a), .15, Math.cos(a), Math.cos(a), .3, Math.sin(a), .045, .006, i % 2 ? c : lt, false); }
    if (s === 'curly' || s === 'messy' || s === 'curlymullet'){
      const n = s === 'curly' ? 220 : 150;
      for (let i = 0; i < n; i++){ const y = 1 - (i / (n - 1)) * (s === 'curly' ? 1.25 : .8), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + .7;
        const d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.y < -.15 && d.z > -.3) continue; if (d.y < .62 && d.z > .35) continue;
        const x = HC.x + d.x * HR * 1.2 * .93, yy = HC.y + d.y * HR * 1.2 * 1.12, z = HC.z + d.z * HR * 1.2 * 1.05, rr = .009 + ((i * 37) % 7) * .0012;
        if (offFace(x, yy, z, rr)) B.add(G.sphLo, i % 3 ? c : lt, head, TF(V(x, yy, z), [i, i * .7, 0], V(rr, rr * 1.2, rr)), { jit: .25, noLo: true }); }
    }
    if (s === 'afro') for (let i = 0; i < 340; i++){ const y = 1 - (i / 339) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      const d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .25 && d.y < .45) continue;
      const rr = .017 + ((i * 13) % 5) * .0025; B.add(G.sphLo, i % 4 ? c : (i % 8 ? lt : dk), head, TF(V(d.x * .15, HC.y + .03 + d.y * .154, -.012 + d.z * .142), [i, i * .3, 0], V(rr, rr, rr)), { jit: .3, noLo: true }); }
  };
  const strandLocks = () => {
    if (['bald', 'buzz', 'afro', 'curly', 'curlymullet', 'messy'].includes(s)) return;
    // (strands on the scalp itself looked like flakes – the scalp gets the strand texture + sheen instead)
    if (s === 'long' || s === 'wavy') fall(18, .112, .082, HC.y - .0, HC.y - .23, Math.PI * .5, Math.PI * 1.5, -.05);
    if (s === 'bob' && !HI) fall(16, .12, .114, HC.y + .02, HC.y - .058, Math.PI * .38, Math.PI * 1.62, -.01, -.22);   // tilted in, following the rounded bob
  };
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
        clump(d, (.019 + Math.random() * .014) * (HI ? .8 : 1), c, 1.13 + Math.random() * .12);
      }
      for (let i = 0; i < 9; i++){ const x = -.06 + i * .015; B.add(G.sphLo, c, head, TF(V(x, HC.y + .088 - Math.abs(x) * .2 - Math.random() * .008, .088 - Math.abs(x) * .25), [0, 0, 0], V(.014, .016, .013)), { jit: .2 }); }   // fringe sits on the forehead, above the brows
      break;
    }
    case 'afro': cap(1.05, .0); if (!hatted) B.add(G.sphHi, c, head, TF(V(0, HC.y + .03, -.012), [0, 0, 0], V(.148, .152, .14)), { tile: LOGOS.hair, deform: v => { v.multiplyScalar(1 + Math.sin(v.x * 40) * Math.sin(v.y * 37) * .03); const f = ss(.15, .5, v.z) * (1 - ss(.35, .65, v.y)); v.multiplyScalar(1 - f * .3); } }); break;   // v10.3: the front is cut back behind the face
    case 'messy': {   // short faded sides, messy textured top, fringe pushed down onto the forehead
      cap(1.02, .07, .3, .01); sideburns();
      for (let i = 0; i < 46; i++){
        const y = 1 - (i / 45) * .55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const d = V(Math.cos(a) * r * .9, y, Math.sin(a) * r);
        if (d.y < .62 && d.z > .35) continue;
        clump(d, .016 + Math.random() * .01, c, 1.06 + Math.random() * .08);
      }
      for (let i = 0; i < 8; i++){ const x = -.055 + i * .016 + (Math.random() - .5) * .008; B.add(G.cap, c, head, TF(V(x, HC.y + .083 - Math.abs(x) * .15, .09 - Math.abs(x) * .28), [-.5 + Math.random() * .3, 0, (Math.random() - .5) * .9], V(.009, .016, .008)), { jit: .2 }); }   // strands on the forehead, above the brows
      break;
    }
    case 'curlymullet': {   // faded sides, dense curls on top, curly mullet down the neck
      cap(1.005, .12, .15, .01);
      for (let i = 0; i < 70; i++){
        const y = 1 - (i / 69) * .75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const d = V(Math.cos(a) * r * .85, y, Math.sin(a) * r);
        if (y < .45 && Math.abs(d.x) > .55) continue; if (d.y < .62 && d.z > .35) continue;
        clump(d, .018 + Math.random() * .013, c, 1.12 + Math.random() * .12);
      }
      for (let i = 0; i < 22; i++){ const x = (Math.random() - .5) * .14, y = HC.y - .02 - Math.random() * .1; B.add(G.sphLo, c, head, TF(V(x, y, -.095 - Math.random() * .02), [Math.random(), Math.random(), 0], V(.019, .02, .017)), { jit: .25 }); }
      for (let i = 0; i < 7; i++){ const x = -.05 + i * .017; B.add(G.sphLo, c, head, TF(V(x, HC.y + .092 - Math.abs(x) * .2, .085 - Math.abs(x) * .25), [0, 0, 0], V(.014, .016, .013)), { jit: .2 }); }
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
        if (HI) for (const sd of [-1, 1]) for (let i = 0; i < 24; i++){ const t = i * .008, tw = (i % 2 ? 1 : -1) * .006;   // v10.20: braided plaits – 4× the twisted segments
          B.add(G.sph, i % 2 ? c : dk, head, TF(V(sd * .085 + tw * .8, HC.y - .03 - t * 1.0, -.02 - t * .12), [0, 0, (i % 2 ? .5 : -.5)], V(.0105, .019, .0105)), { noLo: i % 4 !== 0 }); }
        else for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) B.add(G.sphLo, i % 2 ? c : dk, head, TF(V(sd * .085, HC.y - .04 - i * .032, -.02), [0, 0, 0], V(.02, .02, .02)));
      }
    }
  }
  strandLocks(); hiDetail();
}

function hat(B, L, HC, HR, logo){
  const t = L.hat.type; if (!t || t === 'none') return;
  const c = L.hat.color, c2 = L.hat.color2, head = BI.head, y0 = HC.y + .062;   // sits on the forehead, never over the eyes
  const dome = (sx, sy, sz, col, low = .25, jit = .06) => B.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * (.5 + low)), col, head, TF(V(0, y0 + .012, -.004), [-.12, 0, 0], V(sx, sy, sz)), { jit });
  if (t === 'beanie' || t === 'pompom'){
    dome(HR * 1.12, HR * 1.32, HR * 1.18, c, .12, .1);
    B.add(G.tor, c2 === c ? shade(c, .8) : c2, head, TF(V(0, y0 + .02, -.004), [Math.PI / 2 - .12, 0, 0], V(HR * 1.08, HR * 1.13, .11)), { jit: .1 });
    if (t === 'pompom') B.add(G.sph, c2, head, TF(V(0, y0 + HR * 1.38, -.03), [0, 0, 0], V(.036, .036, .036)), { jit: .35 });
    if (L.hat.brand) B.add(G.plane, WHITE_LOGOS.has(L.hat.brand) && !(lum(c2) < .45) ? '#161618' : '#ffffff', head, TF(V(0, y0 + .022, HR * 1.13 + .008), [-.1, 0, 0], V(.045, .045, 1)), { tile: logo(L.hat.brand, lum(c2) < .45) });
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
    if (L.hat.brand) B.add(G.plane, WHITE_LOGOS.has(L.hat.brand) && !(lum(c) < .45) ? '#161618' : '#ffffff', head, TF(V(0, y0 + .07, HR * 1.07), [-.3, 0, 0], V(.04, .04, 1)), { tile: logo(L.hat.brand, lum(c) < .45) });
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
