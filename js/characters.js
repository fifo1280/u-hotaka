// Characters v3 – detailed procedural people, rendered as ONE skinned mesh each (1 draw call per person).
// Smooth limbs (elbows / knees bend without gaps), faces with eyelids, brows, lips, real hair volumes,
// branded winter clothing (fictional brands drawn into a shared logo atlas).
import * as THREE from 'three';
import { PH } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODELS } from './models.js';
import { part, hasPart, warp, clip, clipY, keep, inflate, normals, toGeo, Relief, Tube, onBody, sheet, decal, strap } from './sculpt.js';
import { cutWarp, shapeOf, isLong, isBig, newStyle, fluffyStyle, seniorStyle, NEW_STYLES } from './hairstyles.js';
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
  at(3, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 78); g.lineTo(46, 30); g.lineTo(64, 52); g.lineTo(80, 36); g.lineTo(118, 78); g.lineTo(100, 78); g.lineTo(80, 54); g.lineTo(64, 72); g.lineTo(46, 50); g.lineTo(28, 78); g.fill(); g.font = '700 22px Arial'; g.textAlign = 'center'; g.fillText('NORTH PEAK', 64, 104, 114); });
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
  const T = (txt, y, sz, w = 800, f = 'Arial', col = '#fff', it = '') => { g.fillStyle = col; g.font = `${it} ${w} ${sz}px ${f}`; g.textAlign = 'center'; g.fillText(txt, 64, y, 114); };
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
  shacket: ['bomber', 20, 'buffalo tartan madras gingham windowpane houndstooth checker'], tee: ['hoodie', 21, 'none stripes breton tiedye'], snowsuit: ['ski', 18, 'none colorblock stripes zigzag snowflake chevron'],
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
    const [data, img] = await Promise.all([fetch('assets/tex/faces.json?v=5').then(r => r.json()), new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/tex/faces.webp?v=4'; })]);
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; FACE.tex = t; FACE.data = data; FROWS = Math.round(img.height / 160);
    FACE.mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, vertexColors: true, depthWrite: false, roughness: .72, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  } catch (e){ console.warn('faces unavailable', e); }
}
const FCOLS = 10; let FROWS = 11;
// the photo is projected straight onto the front of the sculpted head; it fades into the skin colour where the head turns away,
// at the hairline and under the chin, so there is no visible edge
// f.l = landmarks of the photo in pixels (eye centre x, y, eye distance, tilt, nose, mouth, chin, face edges): every photo is lined
// up with the sculpted eyes, nose, mouth and chin, however it was taken
const FY = [1.657, 1.6105, 1.5886, 1.544], FEYE = .0642;
function facePx(l, x, y){
  const [ex, ey, ed, tilt, nx, ny, lx, ly, cx, cy] = l, K = [[FY[0], ex, ey], [FY[1], nx, ny], [FY[2], lx, ly], [FY[3], cx, cy]], s = ed / FEYE; let px, py;
  if (y >= FY[0]){ px = ex; py = ey - (y - FY[0]) * s; } else { let i = 0; while (i < 2 && y < K[i + 1][0]) i++; const t = Math.min(1.3, (K[i][0] - y) / (K[i][0] - K[i + 1][0])); px = K[i][1] + (K[i + 1][1] - K[i][1]) * t; py = K[i][2] + (K[i + 1][2] - K[i][2]) * t; }
  const ax = Math.abs(x), h = FEYE / 2, ed2 = x < 0 ? ex - ed / 2 - l[10] : l[11] - ex - ed / 2;   // outside the eyes: stretched to the edge of the face (also right for a head turned a little)
  const jaw = 1 - .4 * ss(1.645, 1.575, y);
  return [px + Math.sign(x) * (ax < h ? ax * s : ed / 2 + (ax - h) / .037 * ed2 * jaw), py + x * s * tilt];
}
const FRINGED = new Set([83, 45, 46, 47, 66, 69, 80]);   // photos with hair over the brows: they fade out below it
function faceGeo(k, S){
  const c = k % FCOLS, r = Math.floor(k / FCOLS), N = S.p.length / 3, al = new Float32Array(N), l = FACE.data[k].l || [64.9, 70.5, 36.9, 0, 64.9, 97.4, 65, 109.9, 64.9, 135.3, 23.8, 105.8];
  for (let i = 0; i < N; i++){ const x = Math.abs(S.p[i * 3]), y = S.p[i * 3 + 1], nz = S.n[i * 3 + 2]; if (S.p[i * 3 + 2] < .02) continue;
    const [, py] = facePx(l, S.p[i * 3], y); al[i] = ss(.3, .72, nz + .1 * ss(1.64, 1.6, y)) * ss(1.541, 1.556, y) * ss(0, .019, .051 + .018 * ss(1.56, 1.63, y) - x) * (FRINGED.has(k) ? ss(-15, -7, py - l[1]) : ss(-23, -14, py - l[1])); }
  const K = keep(S, (a, b, d) => al[a] > .01 || al[b] > .01 || al[d] > .01), m = new Map(); for (let i = 0; i < N; i++) m.set(S.s[i], Math.max(al[i], m.get(S.s[i]) || 0));
  const n = K.p.length / 3, uv = new Float32Array(n * 2), col = new Float32Array(n * 4).fill(1), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = K.p.slice();
  for (let i = 0; i < n; i++){ const q = facePx(l, K.p[i * 3], K.p[i * 3 + 1]), u = clamp01(q[0] / 128), v = clamp01(q[1] / 160); uv[i * 2] = (c + Math.min(.995, Math.max(.005, u))) / FCOLS; uv[i * 2 + 1] = 1 - (r + Math.min(.995, Math.max(.005, v))) / FROWS; col[i * 4 + 3] = m.get(K.s[i]);
    for (let j = 0; j < 3; j++) p[i * 3 + j] += K.n[i * 3 + j] * .0006; const h = ss(1.5, 1.575, K.p[i * 3 + 1]); si[i * 4] = BI.head; sw[i * 4] = h; si[i * 4 + 1] = BI.neck; sw[i * 4 + 1] = 1 - h; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(K.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(new THREE.BufferAttribute(K.t, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5;
  return g;
}
// give a random look the identity (face, skin, hair, jacket colour) of a real photographed person
// faces that belong to one specific person only (Bryce 91, Ace 92, Ben 93, Calin 94, Noah 189, Hoťák 83, táta 0) – never on random people
const RESERVED = new Set([0, 83, 91, 92, 93, 94, 189, 55, 87, 98]);   // 55, 87, 98: unusable crops
const naturalHair = h => { const q = new THREE.Color(h).getHSL({}, THREE.SRGBColorSpace); return q.l < .6 && (q.s < .06 ? q.l < .3 : q.h < .135 || q.h > .96); };   // the sampled colour can also be the sky or a wall behind the head
export function applyPhoto(L, k = null){
  if (!FACE.data) return L;
  const ageOk = f => L.age === 'child' ? f.a === 'c' : L.age === 'teen' ? f.a === 't' : L.age === 'senior' ? f.a === 's' : f.a === 'a';
  let f = k != null ? FACE.data[k] : null;
  if (!f){ const free = FACE.data.filter(x => !RESERVED.has(x.k)); let pool = free.filter(x => !!x.f === L.female && ageOk(x)); if (!pool.length) pool = free.filter(x => !!x.f === L.female && (L.age === 'child' ? x.a === 't' : true)); f = pick(pool); }
  L.photo = f.k; L.skin = f.s; L.beard = null; L.mustache = false; L.glasses = null; L.lipstick = null; L.freckles = false;
  if (f.h && (L.age === 'senior' || k != null || naturalHair(f.h))) L.hair.color = f.h; else if (f.h) L.hair.color = pick(HAIRC); else L.hair.color = pick(['#14100d', '#2a1c13', '#3d2818']);
  if (['cornrows', 'locs'].includes(shapeOf(L.hair.style)) && lum(L.skin) > .3) L.hair.style = L.female ? 'layered' : 'perm';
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
  if (fall * k > 0.){   // v10.28 perf: no extra weave lookups where the bump has faded out anyway (far people, distant cloth)
    fabDH = vec2(textureGrad(fabTex, vec3(fu + ddx, fid), ddx, ddy).g - ft.g, textureGrad(fabTex, vec3(fu + ddy, fid), ddx, ddy).g - ft.g) * k * 2.2 * fall; }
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
if (vFab.z > .5 && (fabDH.x != 0. || fabDH.y != 0.)){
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
    SHARED_MAT.customProgramCacheKey = () => 'fab5';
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
function fabUVs(g, uv0, fab, fa, cuv){
  const p = g.attributes.position, nr = g.attributes.normal, n = p.count, T = FAB_T[fab];
  if (cuv){ const reps = c => Math.max(1, Math.round(c / T)); for (let i = 0; i < n; i++){ fa[i * 3] = cuv.getX(i) * reps(cuv.getY(i)); fa[i * 3 + 1] = (p.getY(i) + cuv.getZ(i)) / T; fa[i * 3 + 2] = fab + 1; } return; }   // sculpted cloth: wrapped around the body, a whole number of repeats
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
  // a sculpted shape (js/sculpt.js) goes straight into the near or the far copy
  shape(S, color, bone, o = {}, far = false){ if (S && S.t.length) (far ? this.lo : this.list).push(this._geo(toGeo(S), color, bone, null, o)); return this; }
  _geo(geo, color, bone, m, o){
    const g = geo.clone(), cuv = g.attributes.cuv;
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
    if (fab >= 0) fabUVs(g, uv0, fab, fa, cuv);
    g.setAttribute('fabUV', new THREE.BufferAttribute(fa, 3)); g.setAttribute('fabP', new THREE.BufferAttribute(pa, 4));
    const col = new THREE.Color(color), ca = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = g.attributes.position;
    for (let i = 0; i < n; i++){
      const j = 1;   // v10.2: no per-vertex colour noise – it showed up as random dots; fabric textures give the variation now
      if (o.tint){ col.set(color); o.tint(p.getX(i), p.getY(i), p.getZ(i), col); }
      ca[i * 3] = col.r * j; ca[i * 3 + 1] = col.g * j; ca[i * 3 + 2] = col.b * j;
      if (typeof bone === 'number'){ si[i * 4] = bone; sw[i * 4] = 1; }
      else {
        const ws = bone(p.getX(i), p.getY(i), p.getZ(i), i).filter(w => w[1] > 1e-4).slice(0, 4); let tot = 0; for (const w of ws) tot += w[1];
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
export const HAIR_COUNT = HAIR_STYLES.length + 2 + NEW_STYLES.length;   // + messy and curlymullet

export function randomLook(o = {}){ return applyPhoto(randomLook0(o)); }
export function baseLook(o = {}){ return randomLook0(o); }
function randomLook0(o = {}){
  if (o.age == null && o.young == null && chance(.2)) o = { ...o, young: 10 + Math.floor(Math.random() * 6) };   // v10.25: kids and teenagers of 10–15
  const age = o.young != null ? 'teen' : o.age ?? pick(['child', 'teen', 'adult', 'adult', 'adult', 'adult', 'senior', 'senior']);
  const female = o.female ?? chance(.5);
  let style = pick(HAIR_STYLES), young = o.young ?? null;
  if (!female && ['bun', 'ponytail', 'braids', 'long', 'bob', 'wavy'].includes(style) && chance(.85)) style = pick(['short', 'fade', 'curly', 'curtains', 'quiff', 'sidepart', 'buzz']);
  if (female && ['bald', 'buzz', 'fade', 'mullet'].includes(style)) style = pick(['long', 'bob', 'ponytail', 'bun', 'wavy', 'curly', 'braids']);
  if (age === 'senior' && !female && chance(.45)) style = pick(['bald', 'short', 'sidepart']);
  if (young != null && !female) style = chance(.85) ? fluffyStyle() : newStyle(false); else if (chance(age === 'senior' ? .3 : .7)) style = age === 'senior' ? seniorStyle(female) : age === 'teen' && !female && chance(.55) ? fluffyStyle() : newStyle(female);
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
    height: (age === 'child' ? .64 : young != null ? .775 + (young - 10) * .03 : age === 'teen' ? .95 : 1) * (female ? .94 : 1) * (.96 + Math.random() * .08),
    young, girth: (age === 'senior' ? 1.06 : young != null ? .95 : 1) * (.92 + Math.random() * .22),
    hair: { style, color: age === 'senior' ? pick(['#d8d4cc', '#a8a4a0', '#7a7470', '#eeeae4']) : pick(HAIRC), dye: age !== 'senior' && chance(young != null ? .16 : .1) ? pick(['tips', 'streaks', 'streaks', 'fringe']) : null, color2: pick(['#d8b070', '#e8cf98', '#b8763a', '#e8cf98', '#c86a86', '#5a78c8']) },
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
    lipstick: female && age !== 'child' && young == null && chance(.45) ? pick(['#b02838', '#c4566a', '#8a2a3a']) : null,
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

// ---------- the person builder (v10.24: dressed from the Blender sculpts, see js/sculpt.js) ----------
const SH0 = { M: .178, F: .158 };
const CUT = { puffer: 'puff', ski: 'puff', parka: 'long', coat: 'long', wool: 'long', vest: 'puff', shearling: 'long', teddy: 'long', sherpa: 'long', fleecevest: 'long', longpuffer: 'lpuff' };
const CUT_HEM = { fit: .88, puff: .86, long: .45, lpuff: .52 };
const HEM = { tee: .85, blazer: .84, peacoat: .78, trench: .47, raincoat: .68, anorak: .84, sweater: .88, turtleneck: .88, cardigan: .84, sweatshirt: .9, quilted: .82, longpuffer: .56, cropped: .97, chore: .86, shacket: .84, overshirt: .87, teddy: .9, coach: .92, harrington: .94, xmasjumper: .88, rugby: .9, shearling: .88, sherpa: .88, fleecevest: .89 };
const HEM_T = { coat: .52, wool: .68, parka: .77, puffer: .89, ski: .88, hoodie: .9, track: .9, vest: .89, bomber: .93 };
const ZIPPED = new Set(['puffer', 'ski', 'parka', 'track', 'vest', 'bomber', 'ziphoodie', 'fleece', 'windbreaker', 'anorak', 'raincoat', 'leather', 'cordjacket', 'varsity', 'shearling', 'fleecevest', 'quilted', 'softshell', 'gilet', 'harrington', 'coach', 'teddy', 'sherpa', 'workjacket', 'longpuffer', 'cropped', 'snowsuit']);
const HALFZIP = new Set(['halfzip', 'quarterzip']), BUTTONED = new Set(['cardigan', 'denimjacket', 'flannel', 'overshirt', 'shacket', 'chore', 'hunting']);
const SHIRTY = new Set(['denimjacket', 'cordjacket', 'flannel', 'overshirt', 'shacket', 'chore', 'hunting', 'coach', 'rugby', 'workjacket', 'leather', 'shearling', 'trench', 'harrington']);
const LAPELS = new Set(['blazer', 'coat', 'wool', 'peacoat', 'trench']), RIBBED = new Set(['bomber', 'varsity', 'sweatshirt', 'sweater', 'fleece', 'xmasjumper', 'rugby', 'quarterzip', 'halfzip', 'sherpa', 'hoodie', 'ziphoodie', 'turtleneck', 'harrington', 'cardigan', 'teddy']);
const CHEST_POCKETS = new Set(['denimjacket', 'overshirt', 'chore', 'hunting', 'shacket']);
let HEADR = {};   // depth of the bare head, for everything worn on the face
const headRelief = s => HEADR[s] ||= new Relief([part('Head_' + s)], .13, 1.44, 1.8);
const headW = (x, y) => { const h = ss(1.5, 1.575, y); return [[BI.neck, 1 - h], [BI.head, h]]; };
const skullD = (x, y, z) => Math.hypot(x / .0835, (y - 1.7) / .087, (z + .014) / .1);
const hatTilt = (y, z) => y - 1.724 - .13 * z;

function buildPerson(L, o = {}){
  const B = new Builder(); if (!o.noLod) B.lo = [];
  const F = L.female, sx0 = F ? 'F' : 'M', W = L.girth, child = L.age === 'child', skin = L.skin;
  const HX = .088 * (F ? 1.05 : 1), SH = SH0[sx0] * (1 + (W - 1) * .75), AK = 1 + (W - 1) * .5;
  const P = {
    root: V(), hips: V(0, .96, 0), spine: V(0, 1.08, 0), chest: V(0, 1.28, 0), neck: V(0, 1.47, 0), head: V(0, 1.555, 0),
    mouth: V(0, 1.588, .0925), lidL: V(.034, 1.6645, .0735), lidR: V(-.034, 1.6645, .0735), browL: V(.036, 1.7, .09), browR: V(-.036, 1.7, .09),
    armL: V(SH, 1.42, 0), foreL: V(SH, 1.145, -.002), handL: V(SH, .885, 0),
    armR: V(-SH, 1.42, 0), foreR: V(-SH, 1.145, -.002), handR: V(-SH, .885, 0),
    thighL: V(HX, .93, 0), shinL: V(HX, .52, .005), footL: V(HX, .085, -.01), thighR: V(-HX, .93, 0), shinR: V(-HX, .52, .005), footR: V(-HX, .085, -.01),
  };
  const top = { ...L.top, kind: L.top.type, type: (TOPS[L.top.type] || [L.top.type])[0] }, kind = top.kind, tc = top.color, tc2 = top.color2;
  const cut = CUT[kind] || CUT[top.type] || 'fit', puffy = cut === 'puff' || cut === 'lpuff', hem = HEM[kind] ?? HEM_T[top.type] ?? .9, vest = top.type === 'vest';
  const darkTop = lum(tc) < .45;
  const logo = (name, dark) => name == null ? null : (name === 'tick' ? (dark ? LOGOS.tick : LOGOS.tickB) : name === 'snow' ? (dark ? LOGOS.snow : LOGOS.snowB) : name === 'bars' ? (dark ? LOGOS.bars : LOGOS.barsB) : LOGOS[name]);
  const logoC = (name, dark) => WHITE_LOGOS.has(name) && !dark ? '#161618' : '#ffffff';   // white-only logos print dark on light cloth
  // every sculpted part is dressed twice: the detailed mesh and its light far-distance copy
  const both = f => { f('', false); if (B.lo) f('_lo', true); };

  // ----- weights -----
  const legW = (x, y) => { const s = x > 0 ? 'L' : 'R', k = ss(.6, .44, y), h = ss(.84, .97, y); return [[BI['thigh' + s], (1 - k) * (1 - h)], [BI['shin' + s], k * (1 - h)], [BI.hips, h]]; };
  const tw = (x, y) => {
    if (y < .97){   // coat tails, long hems and skirts swing with the thighs
      const t = ss(.97, .7, y) * .92, l = ss(-.085, .085, x); return [[BI.hips, 1 - t], [BI.thighL, t * l], [BI.thighR, t * (1 - l)]]; }
    const h = ss(1.1, 1.0, y), c = ss(1.18, 1.32, y), n = ss(1.45, 1.53, y);
    return [[BI.hips, h], [BI.spine, Math.max(0, 1 - h - c)], [BI.chest, c * (1 - n)], [BI.neck, c * n]];
  };
  const garW = S => (x, y, z, i) => {   // one connected garment: the sleeve weight of the sculpt blends the arm into the body
    const w = S.w ? S.w[i] : 0; if (w < .002) return tw(x, y);
    const s = ss(1.215, 1.075, y), a = x > 0 ? 'L' : 'R', arm = [[BI['arm' + a], w * (1 - s)], [BI['fore' + a], w * s]]; if (w > .998) return arm;
    return tw(x, y).map(([b, k]) => [b, k * (1 - w)]).concat(arm).sort((p, q) => q[1] - p[1]);
  };
  // girth + hem: the torso scales with W (not the neck), the sleeves move with the shoulder joint
  const fitY = (y, w) => hem < CUT_HEM[cut] - .001 && y < 1.05 ? y + (1.05 - y) * (1 - (1.05 - hem) / (1.05 - CUT_HEM[cut])) * (1 - w) : y;
  const dress = (v, w) => {
    v.y = fitY(v.y, w); const k = 1 + (W - 1) * (1 - ss(1.36, 1.47, v.y)), s = v.x > 0 ? 1 : -1, xa = s * (SH + (Math.abs(v.x) - SH0[sx0]) * AK);
    v.x = v.x * k * (1 - w) + xa * w; v.z = v.z * (k * (1 - w) + AK * w);
  };

  // ----- trousers / skirt -----
  const pc = L.pants.color, ptp = L.pants.type, skirt = ptp === 'skirt', LW = Math.min(1.16, W), lk = (ptp === 'leggings' ? .86 : ptp === 'cargo' ? 1.06 : skirt ? .84 : 1) * LW;
  const legTile = ptp === 'jeans' ? LOGOS.denim : ptp === 'trousers' ? (L.pants.cord ? LOGOS.cord : FAB.suiting) : ptp === 'joggers' ? FAB.fleece : ptp === 'leggings' ? FAB.jersey : ptp === 'cargo' ? FAB.ripstop : ptp === 'chinos' ? FAB.canvas : skirt ? FAB.rib : FAB.suiting;
  const pantPat = skirt ? null : L.pants.pat, tights = skirt ? (L.pants.legs || '#1c1c22') : pc, taper = ptp === 'joggers' || ptp === 'leggings' || skirt, tuck = L.shoes.type !== 'sneakers';   // boots: the legs go into the shaft
  let legs = null;
  both((lo, far) => {
    const S = warp(part(`Pants_${sx0}${lo}`), v => { const s = v.x > 0 ? 1 : -1, h = ss(.84, .95, v.y), k = lk * (taper ? 1 - .16 * ss(.3, .1, v.y) : 1), hx = F ? .0924 : .088;
      const q = k * (tuck ? 1 - .22 * ss(.24, .17, v.y) : 1), xl = s * Math.max(.002, HX + (Math.abs(v.x) - hx) * q), zl = v.z * q; v.x = xl * (1 - h) + v.x * W * h; v.z = zl * (1 - h) + v.z * W * h; const u = 1 - .13 * ss(hem - .03, hem + .03, v.y); v.x *= u; v.z *= u; });   // under the hem the trousers stay inside the garment
    if (!far) legs = S;
    const put = (Q, c, t = legTile, p = pantPat) => Q && B.shape(Q, c, legW, { tile: t, pat: p }, far);
    if (L.femboy && skirt){   // thigh-highs with stripes and a strip of skin
      const [a, b] = clipY(S, .565), [c, d] = clipY(b, .64), [e, f] = clipY(a, .548), [g, h] = clipY(e, .533), [i, j] = clipY(g, .518), sc = L.femboy.stripe || '#f28ab0'; put(i, tights); put(j, sc); put(h, tights); put(f, sc); put(c, skin, null, null); put(d, tights); }
    else if (ptp === 'joggers'){ const [a, b] = clipY(S, .125); put(a, shade(pc, .82), FAB.rib, null); put(b, pc); }
    else put(S, tights);
    if (skirt){ const K = warp(part('Skirt' + lo), v => { const k = W * (1 - (hem < .84 ? .24 : .15) * ss(hem - (hem < .84 ? .09 : .04), hem - .002, v.y)); v.x *= k; v.z *= k; }), [a, b] = clipY(K, .965); B.shape(a, pc, (x, y) => tw(x, y), { tile: FAB.suiting, pat: L.pants.pat }, far); B.shape(b, shade(pc, .85), tw, { tile: FAB.suiting }, far); }
  });
  const legT = {}; const leg = s => legT[s] ||= new Tube([legs], s * HX, 0, s, .08, .92, (S, i) => S.p[i * 3] * s > 0 && S.p[i * 3 + 1] < .9);
  if (L.pants.stripe && !skirt) for (const s of [1, -1]) B.add(sheet(2, 34, (u, v) => leg(s).at((u - .5) * .3, .13 + v * .74), .002), '#f2f2f2', legW);
  if (ptp === 'cargo') for (const s of [1, -1]){ B.add(sheet(4, 5, (u, v) => leg(s).at((u - .5) * 1.25, .6 + v * .13), .011), shade(pc, .92), legW, null, { tile: FAB.ripstop, pat: L.pants.pat }); B.add(sheet(4, 2, (u, v) => leg(s).at((u - .5) * 1.34, .705 + v * .034), .015), shade(pc, .84), legW, null, { tile: FAB.ripstop }); }

  // ----- shoes -----
  for (const [side, sx] of [['L', 1], ['R', -1]]){
    const b = BI['foot' + side], x = sx * HX, sc = L.shoes.color, st = L.shoes.type;
    const bpU = BP(st === 'sneakers' ? 'SneakerUpper' : 'BootUpper'), bpS = BP(st === 'sneakers' ? 'SneakerSole' : 'BootSole');
    if (!bpU || !bpS){ B.add(G.sph, sc, b, TF(V(x, .055, .045), [0, 0, 0], V(.05, .04, .12))); continue; }
    const bc = st === 'winter' ? '#2a2420' : sc, wm = st === 'sneakers' && sc === '#f2f2f2' ? '#e4e4e4' : '#f4f4f4';
    const tf = TF(V(x, 0, .02), [0, 0, 0], V(1, st === 'sneakers' ? 1 : .92, 1));
    for (const [g] of bpU) B.add(g, bc, b, tf, { tile: st === 'sneakers' ? null : LOGOS.leather });
    for (const [g, mn] of bpS){ if (mn === 'Fur' && st !== 'winter') continue; B.add(g, mn === 'Fur' ? '#e8e0d0' : mn === 'Lace' ? (st === 'sneakers' ? '#f4f4f4' : shade(bc, .6)) : (st === 'sneakers' ? wm : '#1a1614'), b, tf, { tile: mn === 'Sole' ? LOGOS.rubber : null }); }
    if (st === 'sneakers' && L.shoes.brand) B.add(G.plane, '#ffffff', b, TF(V(x + sx * .047, .05, .03), [0, sx * Math.PI / 2, 0], V(.08, .08, 1)), { tile: logo('tick', lum(sc) < .5) });
  }

  // ----- upper garment -----
  const kt = TOPS[kind] ? TOPS[kind][1] : null, tp = top.pat || null, raglan = tp && tp[0] === 15;
  const clothTile = kind === 'coat' && L.herring ? FAB.herring : kind === 'bomber' && tc === '#1c2638' ? LOGOS.denim : kt ?? LOGOS.nylon;
  const bodyPat = raglan ? null : tp, sleeveCol = vest ? shade(tc2, .9) : raglan ? tp[1] : kind === 'varsity' ? tc2 : tc;
  const cloth = { tile: clothTile, pat: bodyPat }, sleeveO = { tile: vest ? FAB.knitRib : kind === 'varsity' ? LOGOS.leather : clothTile, pat: vest || raglan ? null : bodyPat };
  const ribC = kind === 'varsity' ? tc2 : kind === 'bomber' ? '#1a1a1a' : shade(tc, .84), ribH = RIBBED.has(kind) ? hem + .042 : 0;
  const shells = [];
  const wearTop = (name, lo, far, part_, col, zones) => {
    let S = part(name + lo); if (hem > CUT_HEM[cut] + .001 && part_ !== 'under') S = clip(S, i => S.p[i * 3 + 1] + S.w[i] * 9, hem)[1];
    S = warp(S, (v, w) => { dress(v, w); if (part_ !== 'under' && hem > CUT_HEM[cut] && w < .5 && v.y < hem + .016){ const t = (hem + .016 - v.y) / .016; v.x *= 1 - t * t * .05; v.z *= 1 - t * t * .07; } });   // the cut edge rolls in like a real hem
    if (!far && part_ !== 'under') shells.push(S); if (!far && part_ === 'under') shells.under = S;
    if (part_ === 'vest') S = normals(inflate(S, (x, y, z, i) => -.03 * ss(.12, .46, S.w[i])));   // the armhole edge hugs the sleeve
    const [body, arms] = clip(S, i => S.w[i], part_ === 'vest' ? .42 : .5);
    if (kind === 'tee' && arms){   // short, wide sleeves and bare forearms
      const up = clipY(arms, 1.185)[1], low = clipY(arms, 1.25)[0], sc = (Q, k) => warp(Q, v => { const q = k(v.y), c = v.x > 0 ? SH : -SH; v.x = c + (v.x - c) * q; v.z *= q; if (v.y < 1) v.y = 1 - (1 - v.y) * 1.25; });
      if (up) B.shape(sc(up, y => 1 + .3 * ss(1.4, 1.2, y)), sleeveCol, garW(up), sleeveO, far);
      if (low) B.shape(sc(low, y => .8 - .24 * ss(1.1, .93, y)), skin, garW(low), {}, far);
    } else if (part_ !== 'vest' && arms) B.shape(arms, sleeveCol, garW(arms), sleeveO, far);
    if (!body) return; if (kind === 'tee') zones = [[1.494, tc, cloth]];
    if (part_ === 'under'){ B.shape(body, sleeveCol, garW(body), sleeveO, far); return; }
    let rest = body; for (const [y, c, t] of zones){ if (!rest) break; const [a, b] = clipY(rest, y); if (a) B.shape(a, c, garW(a), t, far); rest = b; }
    if (rest && kind !== 'tee') B.shape(rest, col, garW(rest), cloth, far);
  };
  const zones = []; if (ribH) zones.push([ribH, ribC, { tile: kind === 'denimjacket' ? LOGOS.denim : FAB.rib }]);
  if (top.type === 'ski'){ zones.push([1.235, tc, cloth], [1.335, tc2, cloth]); }
  both((lo, far) => { if (vest) wearTop(`Top_fit_${sx0}`, lo, far, 'under'); wearTop(`Top_${cut}_${sx0}`, lo, far, vest ? 'vest' : '', tc, zones); });
  const main = shells[0], R = new Relief([main, legs], .3, .4, 1.6, (S, i) => S === legs ? S.p[i * 3 + 1] < hem + .03 : S.w[i] < .62);
  const sleeve = {}; const arm = s => sleeve[s] ||= new Tube([vest ? shells.under : main], s * SH, 0, s, .9, 1.44, (S, i) => S.p[i * 3] * s > 0 && S.w[i] > .6);
  const aw = (x, y) => { const s = ss(1.215, 1.075, y), a = x > 0 ? 'L' : 'R'; return [[BI['arm' + a], 1 - s], [BI['fore' + a], s]]; };
  const front = (x, y) => onBody(R, x, y), fz = (y, x = 0) => R.front(x, y);
  const patch = (x0, x1, y0, y1, c, th = .004, opt = {}, side = 1, off = 0) => B.add(sheet(Math.max(2, Math.ceil(Math.abs(x1 - x0) / .02)), Math.max(1, Math.ceil((y1 - y0) / .025)), (u, v) => onBody(R, x0 + (x1 - x0) * u + (opt.lean || 0) * v, y0 + (y1 - y0) * v, side, opt.smooth || 0), th, off), c, tw, null, opt);
  const line = (path, w, c, th = .003, opt = {}) => B.add(strap(R, path, w, th, opt.off || 0, opt.step, opt.smooth || 0), c, opt.bone || tw, null, opt);
  const button = (x, y, c, r = .008, geo = G.sph) => { const [a, b, z, nx, ny, nz] = front(x, y); B.add(geo, c, tw, TF(V(a + nx * .003, b + ny * .003, z + nz * .003), [0, Math.atan2(nx, nz), 0], V(r, r, r * .55))); };
  const belt = (y0, y1, c, th, opt) => both((lo, far) => { let S = far ? warp(part(`Top_${cut}_${sx0}_lo`), dress) : main; S = clip(S, i => S.w[i], .3)[0]; S = clipY(clipY(S, y1)[0], y0)[1]; if (S) B.shape(inflate(S, th), c, garW(S), opt, far); });

  const zipped = !BUTTONED.has(kind) && (ZIPPED.has(kind) || HALFZIP.has(kind)), stand = ['puffer', 'ski', 'parka', 'track', 'vest'].includes(top.type) && !['raincoat', 'anorak'].includes(kind);
  const hooded = ['hoodie', 'ziphoodie', 'raincoat', 'anorak', 'duffle'].includes(kind) || (top.hood && ['puffer', 'parka', 'vest', 'longpuffer'].includes(kind));
  if (zipped){ const y0 = HALFZIP.has(kind) ? 1.27 : hem + .004; line([[0, y0], [0, 1.462]], .009, shade(tc, .5), .0022); line([[0, 1.415], [0, 1.44]], .009, '#c8ccd2', .006, { noLo: true }); }
  if (LAPELS.has(kind) || kind === 'duffle'){
    const dbl = kind !== 'duffle' ? .042 : 0, by = kind === 'blazer' ? [1.05, 1.13] : [1.0, 1.09, 1.18];
    if (kind === 'blazer') for (const y of by) button(.012, y, '#1a1410', .009);
    else for (const y of by.concat(kind === 'duffle' ? [1.27] : [])) if (y > hem + .05){ if (kind === 'duffle'){ line([[-.045, y], [.045, y]], .007, '#3a2a1a', .003); const [a, b, z] = front(0, y); B.add(G.cap, '#d8c8a0', tw, TF(V(a, b, z + .009), [0, 0, Math.PI / 2], V(.006, .016, .006))); } else for (const s of [-1, 1]) button(s * dbl, y, kind === 'trench' ? '#4a3a28' : '#1a1410', .0105); }
    if (kind !== 'duffle' && kind !== 'blazer') line([[.062, hem + .01], [.062, 1.19]], .004, shade(tc, .72), .0012);
  }
  if (kind === 'coat' || kind === 'trench') belt(1.035, 1.075, shade(tc, .72), .005, { tile: clothTile });
  if (kind === 'coat' || kind === 'trench') patch(-.022, .022, 1.031, 1.079, kind === 'trench' ? '#5a4a30' : '#2a2018', .004, { noLo: true }, 1, .005);
  if (BUTTONED.has(kind)){ line([[0, hem + .004], [0, 1.45]], .026, shade(tc, .93), .0018, cloth); for (let i = 0; i < 6; i++) button(0, hem + .05 + i * (1.42 - hem - .05) / 5, kind === 'denimjacket' ? '#b88a3a' : kind === 'cardigan' ? shade(tc, .5) : '#e8e0d0', .0062); }
  if (CHEST_POCKETS.has(kind)) for (const s of [-1, 1]){ patch(s * .077 - .034, s * .077 + .034, 1.235, 1.315, shade(tc, .96), .003, cloth); patch(s * .077 - .036, s * .077 + .036, 1.296, 1.325, shade(tc, .86), .005, { tile: clothTile }); button(s * .077, 1.304, kind === 'denimjacket' ? '#b88a3a' : '#e8e0d0', .0045); }
  if (kind === 'hoodie' || kind === 'ziphoodie'){
    for (const s of kind === 'hoodie' ? [0] : [-1, 1]){ const a = s ? .008 : .105, b = s ? .105 : .105, y0 = hem + .05, h = .115;
      B.add(sheet(8, 5, (u, v) => { const k = 1 - .32 * ss(.25, 1, v); const x = s ? s * (a + (b * k - a) * u) : (u - .5) * 2 * b * k; return onBody(R, x, y0 + v * h); }, .006), shade(tc, .93), tw, null, cloth); }
    for (const s of [-1, 1]){ line([[s * .026, 1.452], [s * .034, 1.4], [s * .034, 1.31]], .0055, lum(tc) > .7 ? '#8a8a8a' : '#f0f0f0', .005, { noLo: true }); const p = front(s * .034, 1.3); B.add(G.cap, '#c8c8cc', tw, TF(V(p[0], p[1], p[2] + .004), [0, 0, 0], V(.0034, .007, .0034)), { noLo: true }); }
  }
  if (['puffer', 'parka', 'coat', 'wool', 'track', 'bomber', 'ski', 'longpuffer', 'vest'].includes(top.type) && !CHEST_POCKETS.has(kind)){ const y = Math.max(hem + .09, 1.0); for (const s of [-1, 1]) line([[s * .098, y - .05], [s * .078, y + .04]], .013, shade(tc, .72), .0035, { smooth: puffy ? .02 : 0 }); }
  if (kind === 'track') for (const s of [-1, 1]) line([[s * .108 * W, hem + .01], [s * .108 * W, 1.4]], .012, tc2, .0016);

  // ----- collar -----
  const nW = () => [[BI.chest, .55], [BI.neck, .45]], ck = puffy ? .006 : cut === 'long' ? .003 : 0;
  const piece = (name, c, opt, bone = nW, f = null, inf = 0) => both((lo, far) => { let S = warp(part(name + lo), f); if (inf) S = inflate(S, inf); B.shape(S, c, bone, opt, far); });
  const collarOut = v => { v.x *= 1.03; if (v.z > -.012) v.z = (v.z + .012) * 1.13 - .012; };
  const back0 = R.back(0, 1.38) + .112;   // how much thicker than a plain shirt the back is
  const hoodF = v => { v.z += back0 * ss(1.52, 1.43, v.y) * ss(.05, -.05, v.z); };
  if (hooded){ piece('Hood', shade(vest ? tc : tc, .92), cloth, nW, hoodF, ck * .5); if (top.fur && ['parka', 'puffer', 'longpuffer'].includes(kind)) piece('HoodFur', '#d8ccb4', { tile: LOGOS.fur }, nW, hoodF); }
  if (kind === 'tee') piece('CollarRib', ribC, { tile: FAB.rib }, nW, v => { v.y = 1.488 + (v.y - 1.495) * .42; v.x *= 1.07; v.z = (v.z + .012) * 1.12 - .012; });
  else if (kind === 'turtleneck') piece('CollarTurtle', tc, cloth, (x, y) => { const n = ss(1.46, 1.55, y); return [[BI.chest, 1 - n], [BI.neck, n]]; });
  else if (LAPELS.has(kind)){
    const col = shade(tc, .86), w = lum(tc) > .75 ? '#3a4a6a' : '#f2f0ea';
    if (!L.scarf){ B.add(sheet(6, 9, (u, v) => { const y = 1.215 + v * .25; return onBody(R, (u - .5) * 2 * (.012 + (y - 1.2) * .22), y); }, .003), kind === 'blazer' ? w : pick(['#2a2a30', '#f2f0ea', '#6a1f26', '#3a4a5a', '#8a8478']), tw, null, { tile: FAB.jersey }); if (kind === 'blazer' && !F) line([[0, 1.215], [0, 1.44]], .026, pick(['#6a1f26', '#1f2a40', '#2f3b2c', '#3a2a4a']), .004, { tile: FAB.satin }); }
    piece('Lapel_' + sx0, col, { tile: clothTile, pat: bodyPat }, tw, v => dress(v, 0), .001); if (!L.scarf) piece('CollarFold', col, { tile: clothTile }, nW, v => { v.x *= 1.06; v.z = (v.z + .012) * 1.06 - .012; });
  }
  else if (SHIRTY.has(kind) && !hooded) piece('CollarFold', kind === 'shearling' ? '#e8dcc4' : kind === 'cordjacket' ? shade(tc, .8) : shade(tc, .9), kind === 'shearling' ? { tile: LOGOS.fur } : cloth, nW, kind === 'shearling' || kind === 'leather' ? v => { v.x *= 1.1; v.z = (v.z + .012) * 1.1 - .012; } : null, kind === 'shearling' ? .005 : 0);
  else if (stand && !hooded || kind === 'softshell'){ if (!L.scarf) piece('CollarStand', shade(tc, .92), { tile: clothTile }, nW, null, ck); }
  else if (!hooded || kind === 'hoodie') piece('CollarRib', vest ? sleeveCol : ribC, { tile: FAB.rib }, nW, collarOut);
  if (vest) piece('CollarRib', shade(sleeveCol, .9), { tile: FAB.rib }, nW, collarOut);

  // ----- cuffs and sleeve details -----
  const cuffCut = vest ? 'fit' : cut === 'lpuff' ? 'puff' : cut, cuffRib = RIBBED.has(kind) || vest;
  if (kind !== 'tee') both((lo, far) => { const S = warp(part(`Cuff_${cuffCut}_${sx0}${lo}`), v => { const s = v.x > 0 ? 1 : -1; v.x = s * (SH + (Math.abs(v.x) - SH0[sx0]) * AK); v.z *= AK; }); B.shape(S, vest ? shade(sleeveCol, .85) : cuffRib ? ribC : shade(tc, .8), aw, { tile: cuffRib ? FAB.rib : kind === 'varsity' ? LOGOS.leather : clothTile }, far); });
  const slS = top.type === 'track' && ['track', 'softshell'].includes(kind) || top.brand === 'bars';
  if (slS) for (const s of [1, -1]) B.add(sheet(1, 20, (u, v) => arm(s).at((u - .5) * .42, .955 + v * .44), .0018), tc2 === tc ? '#f2f2f2' : tc2, aw);

  // ----- apron -----
  if (o.apron){
    const lin = { tile: LOGOS.linen, smooth: .04 }, aY = 1.2, at = (u, v) => { const y = .72 + v * (1.42 - .72), w = y > aY ? .083 : .083 + (.15 * W - .083) * ss(aY, aY - .05, y), x = (u - .5) * 2 * w, q = onBody(R, x, Math.max(y, hem + .05), 1, .05); q[1] = y; return q; };
    B.add(sheet(14, 28, at, .006, .005), o.apron, tw, null, lin);
    B.add(decal((u, v) => at(.5 + (u - .5) * .52, (.97 + v * .16 - .72) / .7), .0135), '#ffffff', tw, null, { tile: LOGOS.hotak });
    B.add(sheet(6, 4, (u, v) => { const q = onBody(R, (u - .5) * .15, Math.max(hem + .05, .8 + v * .1), 1, .05); q[1] = .8 + v * .1; return q; }, .003, .0105), shade(o.apron, .9), tw, null, { tile: LOGOS.linen });
    belt(1.07, 1.092, shade(o.apron, .9), .006, { tile: LOGOS.linen });
    for (const s of [-1, 1]) line([[s * .074, 1.4], [s * .068, 1.468]], .016, o.apron, .005, { tile: LOGOS.linen, off: .003 });
  }
  const print = (x, y, sz, tile, c, side = 1, sm = puffy ? .02 : 0) => B.add(decal((u, v) => onBody(R, x + (u - .5) * sz * side, y + (v - .5) * sz, side, sm), .0045), c, tw, null, { tile });
  if (o.chestLogo != null) print(.108, 1.345, .06, o.chestLogo, '#ffffff');
  if (o.sleeveLogo != null) print(-.108, 1.345, .055, o.sleeveLogo, '#ffffff');

  // ----- brand prints: every candidate spot is tested against what else sits on the chest and the first free one wins – logos never overlap anything -----
  if (top.brand && !o.apron){
    const ob = [[-1, 1, 1.415, 3], [-1, 1, -1, (ribH || hem) + .012]];
    if (zipped) ob.push([-.013, .013, HALFZIP.has(kind) ? 1.26 : hem, 1.47]);
    { const y = Math.max(hem + .09, 1.0); for (const s of [-1, 1]) ob.push([Math.min(s * .108, s * .07), Math.max(s * .108, s * .07), y - .06, y + .05]); }
    if (kind === 'hoodie' || kind === 'ziphoodie'){ ob.push([-.11, .11, hem, hem + .172]); for (const s of [-1, 1]) ob.push([s * .032 - .012, s * .032 + .012, 1.285, 1.47]); }
    if (kind === 'track') for (const s of [-1, 1]) ob.push([s * .108 * W - .01, s * .108 * W + .01, .9, 1.47]);
    if (BUTTONED.has(kind)) ob.push([-.016, .016, hem, 1.46]);
    if (L.scarf){ ob.push([.012, .1, 1.17, 1.52]); ob.push([-.02, .06, 1.25, 1.52]); }
    if (L.bag === 'cross') for (let t = 0; t <= 1; t += .04){ const x = .13 - .27 * t, y = 1.44 - .42 * t; ob.push([x - .022, x + .022, y - .022, y + .022]); }
    if (L.bag === 'backpack') for (const s of [-1, 1]) ob.push([Math.min(s * .075, s * .125), Math.max(s * .075, s * .125), 1.1, 1.5]);
    if (L.headphones && !L.scarf) ob.push([-.11, .11, 1.39, 1.6]);
    if ((L.chains || []).length) ob.push([-.09, .09, 1.3, 1.6]);
    const free = (x, y, sz) => { const h = sz / 2 + .004; return Math.abs(x) + sz / 2 < R.width(y) * .84 && ob.every(([a, b, c, d]) => x + h < a || x - h > b || y + h < c || y - h > d); };
    const wantBig = ['hoodie', 'sweatshirt', 'rugby', 'halfzip'].includes(kind) || (kind === 'track' && top.bigLogo !== false);
    const C = (wantBig ? [[0, 1.27, .13], [0, 1.2, .12], [0, 1.17, .1]] : []).concat([[.074, 1.335, .072], [-.074, 1.335, .072], [.07, 1.29, .066], [-.07, 1.29, .066], [.066, 1.22, .062], [-.066, 1.22, .062], [0, 1.2, .07], [.05, 1.34, .054], [-.05, 1.34, .054], [.05, 1.25, .054], [-.05, 1.25, .054], [.045, 1.2, .05], [-.045, 1.2, .05]]);
    const spot = C.find(([x, y, sz]) => free(x, y, sz));
    if (spot) print(spot[0], spot[1], spot[2], logo(top.brand, darkTop), logoC(top.brand, darkTop));
    if (top.sleeveLogo){ const dk = lum(sleeveCol) < .45, a0 = slS ? .95 : .5, sz = .048, y = 1.3;   // left upper sleeve, turned to the front so it clears a stripe
      B.add(decal((u, v) => { const r = arm(1).r(a0, y); return arm(1).at(a0 + (.5 - u) * sz / r, y + (v - .5) * sz); }, .003), logoC(top.brand, dk), aw, null, { tile: logo(top.brand, dk) }); }
    const longHair = isLong(L.hair.style);
    if (top.backLogo && !hooded && L.bag !== 'backpack' && !longHair) print(0, 1.27, Math.min(.16, R.width(1.27) * 1.05), logo(top.brand, darkTop), logoC(top.brand, darkTop), -1);
  }

  // ----- scarf -----
  if (L.scarf){
    const kn = { tile: LOGOS.knit, pat: L.scarfPat }, grow = 1 + ck * 9, sw = (x, y) => { const n = ss(1.44, 1.55, y) * .6; return [[BI.chest, 1 - n], [BI.neck, n]]; };
    const end = (x0, y0, w, c, off) => B.add(sheet(4, 11, (u, v) => { const y = y0 + (1.478 - y0) * v; return onBody(R, x0 + (u - .5) * w * (1 - v * .25) - (1 - v) * -.016, y, 1, .035); }, .012, off), c, BI.chest, null, kn);
    end(.012, 1.26, .052, shade(L.scarf, .9), .001); end(.046, 1.18, .062, L.scarf, .007);
    for (const [x0, y0, w, off] of [[.062, 1.18, .062, .007], [.028, 1.26, .052, .001]]) for (let i = 0; i < 6; i++){ const x = x0 + (i / 5 - .5) * w * .9, p = onBody(R, x, y0 - .008, 1, .035); B.add(G.cap, shade(L.scarf, .85), BI.chest, TF(V(x, y0 - .012, p[2] + off + .006), [0, 0, 0], V(.0032, .012, .0032)), { noLo: true }); }
    piece('Scarf', L.scarf, kn, sw, v => { v.x *= grow; v.z = (v.z + .012) * grow - .012; });
  }
  if (L.headphones && !L.scarf){ const k = .08 + ck * 2; B.add(new THREE.TorusGeometry(k, .0065, 8, 28), '#1a1a1a', nW, TF(V(0, 1.484, -.002), [Math.PI / 2 - .3, 0, 0])); for (const s of [-1, 1]){ B.add(G.sph, '#1a1a1a', nW, TF(V(s * k * .72, 1.455, k * .74), [.5, s * .5, 0], V(.026, .03, .016))); B.add(G.sph, '#3c3c42', nW, TF(V(s * k * .76, 1.457, k * .74 + .011), [.5, s * .5, 0], V(.016, .019, .008)), { noLo: true }); } }

  if (L.watch){ const x = SH - .002; B.add(G.tor, L.watch, BI.foreL, TF(V(x, .93, 0), [Math.PI / 2, 0, 0], V(.029, .031, .06))); B.add(G.box, L.watch, BI.foreL, TF(V(x + .033, .93, 0), [0, 0, 0], V(.009, .032, .03))); B.add(G.box, '#14181c', BI.foreL, TF(V(x + .038, .93, 0), [0, 0, 0], V(.003, .022, .022))); }

  // ----- bags -----
  if (L.bag === 'backpack'){
    const bc = tc2 === tc ? '#2a2a2a' : tc2, zb = R.smooth(0, 1.22, .16, -1); both((lo, far) => { const S = warp(part('Backpack' + lo), v => { v.y += 1.22; v.z += zb + .004; }); B.shape(S, bc, tw, { tile: LOGOS.nylon }, far); });
    for (const s of [-1, 1]) for (const pt of [[[s * .096, 1.1], [s * .1, 1.3], [s * .092, R.top(.1) - .004]], [[s * .092, R.top(.1) - .004, -1], [s * .085, 1.3, -1]]]) line(pt, .028, shade(bc, .7), .007, { smooth: puffy ? .03 : .01, tile: LOGOS.nylon });
  }
  if (L.bag === 'cross'){ const bc = pick(['#1a1a1a', '#5a3a2a', '#c8c0b0']); for (const sd of [1, -1]) line([[-.147, 1.02, sd], [.085, R.top(.09) - .004, sd]], .022, '#1a1a1a', .004, { smooth: puffy ? .03 : .01 });
    const z = R.smooth(-.12, 1.0, .05), n = onBody(R, -.12, 1.0, 1, .05); both((lo, far) => { const a = Math.atan2(n[3], n[5]), c = Math.cos(a), s = Math.sin(a), S = warp(part('Pouch' + lo), v => { const x = v.x, q = v.z; v.x = -.12 + x * c + q * s; v.z = z - .002 - x * s + q * c; v.y += 1.0; }); B.shape(S, bc, BI.hips, { tile: LOGOS.leather }, far); }); }
  if (L.bag === 'paper' || L.bag === 'tote'){ const bc = L.bag === 'paper' ? '#c8a070' : pick(KNIT); B.add(G.box, bc, BI.handL, TF(V(SH, .62, .0), [0, 0, 0], V(.07, .22, .19))); for (const s of [-1, 1]) B.add(G.tor, shade(bc, .8), BI.handL, TF(V(SH + s * .02, .735, 0), [0, Math.PI / 2, 0], V(.038, .06, .012))); }

  // ----- hands -----
  const furHand = L.furry && !L.gloves;
  for (const [side, sx] of [['L', 1], ['R', -1]]) both((lo, far) => {
    const g = L.gloves || furHand, S = warp(part((furHand || (L.gloves && L.mittens) ? 'Mitten' : 'Hand') + side + lo), v => { const k = g ? 1.06 : 1; v.x = v.x * k + sx * SH; v.y = v.y * (F ? .94 : 1) + .885; v.z *= k * (F ? .92 : 1); });
    B.shape(S, furHand ? L.furry.fur : L.gloves || skin, BI['hand' + side], L.gloves ? { tile: LOGOS.knit, pat: L.glovesPat } : furHand ? { tile: LOGOS.fur } : {}, far);
  });

  // ----- head -----
  const head = BI.head, HR = headRelief(sx0), hz = (x, y) => HR.front(x, y);
  let faceS = null;
  if (!L.furry){
    both((lo, far) => { let S = warp(part(`Head_${sx0}${lo}`), v => { const k = ss(1.51, 1.46, v.y); v.x *= 1 - .42 * k; v.z = -.014 + (v.z + .014) * (1 - .2 * k); }); if (far) S = inflate(S, (x, y, z) => z > .02 ? -.0025 : 0); else faceS = S; B.shape(S, skin, headW, {}, far); });
    if (L.photo == null) drawnFace(B, L, P, hz);
    beard(B, L, faceS, hz);
    if (L.glasses) glasses(B, L.glasses, hz);
    if (L.septum) B.add(G.tor, L.septum, head, TF(V(0, 1.6135, .105), [.35, 0, 0], V(.0055, .0055, .006)));
    if (L.earring) B.add(G.sph, L.earring, head, TF(V(.0895, 1.626, -.004), [0, 0, 0], V(.0045, .0045, .0045)));   // stud in the left ear lobe
  }
  for (const [i, ch] of (L.chains || []).entries()){   // chains lying on the jacket
    const w = .07 + i * .012, d = .1 + i * .035, path = []; for (let k = 0; k <= 16; k++){ const u = k / 8 - 1; path.push([u * w, 1.465 - d * Math.sqrt(Math.max(0, 1 - u * u * .98))]); }
    line(path, .006, ch.color, .005, { bone: BI.chest, step: .05 }); if (ch.pendant){ const p = front(0, 1.465 - d - .018); B.add(G.box, ch.color, BI.chest, TF(V(0, p[1], p[2] + .006), [0, 0, 0], V(.016, .024, .005))); }
  }
  if (L.celeb){ glasses(B, '#c8a040', hz, '#0d0d10'); const path = []; for (let k = 0; k <= 16; k++){ const u = k / 8 - 1; path.push([u * .075, 1.465 - .12 * Math.sqrt(Math.max(0, 1 - u * u * .98))]); } line(path, .009, '#e6bd58', .007, { bone: BI.chest, step: .05 }); const p = front(0, 1.325); B.add(G.sph, '#f0d070', BI.chest, TF(V(0, 1.325, p[2] + .008), [0, 0, 0], V(.016, .02, .007))); }

  // ----- special looks, hair, hats -----
  if (L.furry) furry(B, L, both);
  else {
    hair(B, L, both, R, hooded, puffy);
    if (L.femboy){ const hb = L.femboy.band || '#1a1a1a', add = (n, c, t) => both((lo, far) => B.shape(warp(part(n + lo), v => { v.y += .012; }), c, head, { tile: t }, far)); both((lo, far) => B.shape(warp(part('Hat_MuffBand' + lo), v => { v.x *= .97; v.y += .004; }), hb, head, {}, far)); add('Hat_CatEars', hb, LOGOS.fur); add('Hat_CatEarsIn', L.femboy.ears || '#f6c6d8', LOGOS.fur); }
  }
  hat(B, L, both, logo);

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
  if (L.photo != null && FACE.mat && faceS){ const fm = new THREE.SkinnedMesh(faceGeo(L.photo, faceS), FACE.mat); fm.bind(mesh.skeleton, mesh.bindMatrix); fm.boundingSphere = new THREE.Sphere(V(0, 1.65, 0), .5); fm.renderOrder = 3; mesh.add(fm); mesh.userData.face = fm; }
  return { mesh, bones, child, lo };
}

// people without a photo: modelled eyes, brows and lips on the sculpted head
function drawnFace(B, L, P, hz){
  const F = L.female, child = L.age === 'child', skin = L.skin, head = BI.head;
  if (L.freckles) for (let i = 0; i < 14; i++){ const x = (i % 2 ? 1 : -1) * (.018 + Math.random() * .03), y = 1.632 + Math.random() * .016; B.add(G.sphLo, shade(skin, .72), head, TF(V(x, y, hz(x, y)), [0, 0, 0], V(.0018, .0018, .0008)), { noLo: true }); }
  const lg = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .24), arc = new THREE.TorusGeometry(1, .1, 4, 16, Math.PI * .9); arc.rotateZ(Math.PI * .05);
  const eyeK = child ? 1.1 : F ? 1.04 : .98, ey = P.lidL.y, ez = P.lidL.z;
  for (const [s, lid, brow] of [[1, 'lidL', 'browL'], [-1, 'lidR', 'browR']]){
    const ex = s * P.lidL.x, k = eyeK;
    B.add(G.sph, '#fbf8f3', head, TF(V(ex, ey, ez), [0, 0, 0], V(.0165 * k, .0118 * k, .0135)));
    B.add(G.circ, shade(L.eyes, .45), head, TF(V(ex, ey, ez + .0132), [0, 0, 0], V(.0092 * k, .0092 * k, 1)));
    B.add(G.circ, L.eyes, head, TF(V(ex, ey, ez + .0134), [0, 0, 0], V(.008 * k, .008 * k, 1)));
    B.add(G.circ, '#080606', head, TF(V(ex, ey, ez + .0137), [0, 0, 0], V(.004 * k, .004 * k, 1)));
    B.add(G.circ, '#ffffff', head, TF(V(ex + .003, ey + .003, ez + .014), [0, 0, 0], V(.002, .002, 1)), { noLo: true });
    B.add(lg, shade(skin, .94), BI[lid], TF(V(ex, ey, ez), [0, 0, 0], V(.0176 * k, .0132 * k, .0152)));
    B.add(arc, F && !child ? '#0d0907' : '#2a1d18', BI[lid], TF(V(ex, ey + .0006, ez + .0112), [0, 0, 0], V(.0162 * k, .011 * k, .012)));
    const bc = L.age === 'senior' ? '#b8b2a8' : shade(L.hair.color, .8);
    for (let q = 0; q < 3; q++){ const x = s * (.021 + q * .0105), y = 1.6925 + (q === 1 ? .003 : 0) - (q === 2 ? .001 : 0); B.add(G.cap, bc, BI[brow], TF(V(x, y, hz(x, y) + .0008), [0, s * .3 * q, Math.PI / 2 + s * (q === 2 ? -.25 : .08)], V((F ? .003 : .0044) * (q === 2 ? .8 : 1), .009, .0032))); }
  }
  const lip = L.lipstick || mix(skin, '#b05050', .35);
  B.add(G.sph, '#3a1414', BI.mouth, TF(V(0, 1.588, P.mouth.z + .001), [0, 0, 0], V(.016, .0028, .005)));
  B.add(G.cap, lip, head, TF(V(0, 1.5925, P.mouth.z + .0015), [0, 0, Math.PI / 2], V(.0036, .016, .0045)));
  B.add(G.cap, lip, BI.mouth, TF(V(0, 1.583, P.mouth.z + .0005), [0, 0, Math.PI / 2], V(.0044, .013, .005)));
}
// beards grow out of the sculpted jaw: the skin itself is thickened, so there is no edge or gap
function beard(B, L, S, hz){
  const fh = L.age === 'senior' ? '#cfcac2' : L.hair.color, t = L.beard, m = L.mustache || t === 'full'; if (!t && !m) return; if (t === 'stubble' && L.photo != null && !m) return;
  const mouth = (x, y) => ss(.75, 1.15, Math.hypot(x / .029, (y - 1.5875) / .0125));
  const jaw = (x, y, z) => ss(0, .02, 1.655 - .055 * ss(.0, .075, z) - y) * ss(1.53, 1.55, y) * ss(-.03, -.005, z) * mouth(x, y);
  const chin = (w, y0) => (x, y, z) => ss(w, w * .6, Math.abs(x)) * ss(0, .012, y0 - y) * ss(1.535, 1.55, y) * ss(.04, .06, z) * mouth(x, y);
  const tache = (x, y, z) => ss(.034, .024, Math.abs(x)) * ss(1.594, 1.599, y - Math.abs(x) * -.12) * ss(1.614, 1.607, y + Math.abs(x) * .18) * ss(.05, .07, z);
  const [f, th] = t === 'full' ? [jaw, .015] : t === 'short' ? [jaw, .0065] : t === 'stubble' ? [L.photo != null ? () => 0 : jaw, .0012] : t === 'goatee' ? [chin(.024, 1.58), .014] : t === 'chin' ? [chin(.034, 1.582), .014] : t === 'patch' ? [chin(.01, 1.58), .008] : [() => 0, 0];
  const n = S.p.length / 3, d = new Float32Array(n); let any = false;
  for (let i = 0; i < n; i++){ const x = S.p[i * 3], y = S.p[i * 3 + 1], z = S.p[i * 3 + 2], k = Math.max(f(x, y, z) * th, m ? tache(x, y, z) * (L.mustache === 'thin' ? .0025 : .0065) : 0); d[i] = k; if (k > .0004) any = true; }
  if (!any) return;
  const K = keep(S, (a, b, c) => d[a] > .0004 || d[b] > .0004 || d[c] > .0004), at = new Map(); for (let i = 0; i < n; i++) at.set(S.s[i], d[i]);
  const G2 = normals(inflate(K, (x, y, z, i) => { const k = at.get(K.s[i]); return k - .0006 + (k > .003 ? Math.sin(x * 900 + y * 500) * Math.sin(y * 800 - z * 300) * .0009 : 0); }));
  B.shape(G2, t === 'stubble' ? mix(L.skin, fh, .35) : t === 'short' ? mix(L.skin, fh, .92) : fh, BI.head, { tile: t === 'stubble' ? null : LOGOS.hair }, false); if (B.lo) B.shape(G2, fh, BI.head, { tile: t === 'stubble' ? null : LOGOS.hair }, true);
}
function glasses(B, c, hz, lens){
  const head = BI.head, y = 1.6655, z = .101, rim = new THREE.TorusGeometry(1, lens ? .07 : .1, 6, 28);
  for (const s of [-1, 1]){
    B.add(rim, c, head, TF(V(s * .0345, y, z - .001), [0, s * .1, 0], V(.0225, .019, .016))); if (lens) B.add(G.sph, lens, head, TF(V(s * .0345, y, z - .001), [0, s * .1, 0], V(.0222, .0187, .003)));
    B.add(G.box, c, head, TF(V(s * .0645, y + .006, z - .012), [0, s * .95, 0], V(.026, .0045, .003)));   // hinge
    B.add(G.box, c, head, TF(V(s * .0785, y + .005, .042), [0, s * -.09, 0], V(.003, .004, .1)));        // temple to the ear
  }
  B.add(G.box, c, head, TF(V(0, y + .005, z + .001), [0, 0, 0], V(.026, .0032, .003)));
}

// fursuit: sculpted plush head with a muzzle, cartoon eyes, ears and cheek tufts + a tail
function furry(B, L, both){
  const f = L.furry, c = f.fur, c2 = f.fur2, sp = f.species, head = BI.head, long = sp !== 'cat' && sp !== 'bear' && sp !== 'bunny', big = sp === 'fox', fur = { tile: LOGOS.fur };
  const neckIn = v => { const k = 1 - .34 * ss(1.57, 1.5, v.y); v.x *= k; v.z = -.012 + (v.z + .012) * k; };
  const put = (n, col, bone = head, opt = fur) => both((lo, far) => B.shape(warp(part('Fur_' + n + lo), n === 'Head' || n === 'Mask' ? neckIn : null), col, bone, opt, far)), R = furry.R ||= new Relief([part('Fur_Head')], .2, 1.4, 1.95);
  put('Head', c, (x, y) => { const h = ss(1.49, 1.56, y); return [[BI.neck, 1 - h], [head, h]]; }); put('Mask', c2); put(long ? 'MuzzleL' : 'MuzzleS', c2); put(long ? 'NoseL' : 'NoseS', '#141012', head, {});
  if (sp === 'dragon') put('Horns', '#efe6c8', head, {}); else { put(big ? 'EarsL' : 'EarsM', f.tips || c); put(big ? 'EarsInL' : 'EarsInM', f.inner || c2); }
  for (const s of [-1, 1]){
    const ex = s * .052, ey = 1.692, ez = R.front(ex, ey) - .006, r = s * .32;
    B.add(G.sph, '#ffffff', head, TF(V(ex, ey, ez), [0, r, 0], V(.03, .034, .016)));
    B.add(G.sph, f.eyes || '#3aa0e0', head, TF(V(ex - s * .001, ey - .003, ez + .009), [0, r, 0], V(.02, .024, .01)));
    B.add(G.sph, '#0a0a0c', head, TF(V(ex - s * .001, ey - .004, ez + .0145), [0, r, 0], V(.011, .015, .006)));
    B.add(G.sph, '#ffffff', head, TF(V(ex + .006, ey + .008, ez + .0195), [0, 0, 0], V(.0048, .0048, .0025)));
    B.add(G.cap, shade(c, .5), head, TF(V(ex, ey + .043, R.front(ex, ey + .043) + .001), [-.3, r, Math.PI / 2 - s * .25], V(.0055, .02, .005)));
  }
  put(sp === 'cat' ? 'TailCat' : sp === 'dragon' ? 'TailDragon' : 'Tail', c, BI.hips); if (f.tailTip || (sp !== 'cat' && sp !== 'dragon')) both((lo, far) => { const S = warp(part('Fur_Tail' + lo)); const t = clip(S, i => -S.p[i * 3 + 2] + .02 * Math.sin(S.p[i * 3] * 160 + S.p[i * 3 + 1] * 90), .4)[1]; if (t && sp !== 'cat' && sp !== 'dragon') B.shape(inflate(t, .002), f.tailTip || c2, BI.hips, fur, far); });
  if (sp === 'dragon') put('Spikes', '#efe6c8', BI.chest, {});
}

function hair(B, L, both, R, hooded, puffy){
  const s = L.hair.style, c = L.hair.color, hatT = L.hat && L.hat.type, squash = hatT && !['none', 'headband', 'earmuffs'].includes(hatT), band = hatT === 'headband';
  const base = shapeOf(s), cut = cutWarp(s), name = hasPart('Hair_' + base) ? 'Hair_' + base : 'Hair_short', long = isLong(s), neck = L.scarf ? .128 : puffy || hooded ? .11 : .095;
  const f = v => {
    if (cut) cut(v);
    const h = hatTilt(v.y, v.z);
    if (squash && h > -.012){ const d = skullD(v.x, v.y, v.z), k = ss(-.012, .01, h), t = 1.035; if (d > t){ const q = 1 + (t / d - 1) * k; v.x *= q; v.y = 1.7 + (v.y - 1.7) * q; v.z = -.014 + (v.z + .014) * q; } }   // under a hat the hair is pressed to the head
    if (band && Math.abs(h - .012) < .045){ const d = skullD(v.x, v.y, v.z), k = 1 - ss(.02, .045, Math.abs(h - .012)); if (d > 1.05){ const q = 1 + (1.05 / d - 1) * k; v.x *= q; v.z = -.014 + (v.z + .014) * q; } }
    if (long && v.y < 1.61){   // long hair lies on the collar, scarf, hood and back, not in them
      if (v.z < -.02) v.z -= Math.max(0, Math.max(-R.back(v.x, v.y), ss(1.6, 1.545, v.y) * ss(1.43, 1.46, v.y) * neck) + (hooded ? .045 * ss(1.5, 1.44, v.y) : 0) - .07) * ss(1.61, 1.545, v.y); else if (v.y < 1.52) v.z += Math.max(0, R.front(v.x, v.y) - .045) * ss(1.52, 1.44, v.y) * .9; }
  };
  // colour of the strands: darker roots, lighter ends, plus dyed tips / highlights / fringe
  const dk = new THREE.Color(shade(c, .6)), lt = new THREE.Color(shade(c, 1.45)), dye = L.hair.dye ? new THREE.Color(L.hair.color2) : null, low = long ? 1.62 : 1.74;
  const tint = (x, y, z, k) => { const d = skullD(x, y, z), a = Math.atan2(x, z + .03), n = Math.sin(a * 23 + y * 31) * .5 + Math.sin(a * 41 - y * 17 + 2) * .5; k.lerp(dk, .55 * ss(1.16, 1.03, d)); k.lerp(lt, ss(1.14, 1.4, d) * .7 + .25 * ss(.2, 1, n));
    if (dye){ const m = L.hair.dye; k.lerp(dye, m === 'tips' ? ss(low, low - .07, y) * .85 : m === 'fringe' ? ss(.045, .07, z) * ss(1.68, 1.7, y) * .8 : ss(.25, .8, n) * .7); } };
  const w = long ? (x, y) => { const h = ss(1.42, 1.58, y); return [[BI.chest, (1 - h) * .6], [BI.neck, (1 - h) * .4], [BI.head, h]]; } : BI.head;
  both((lo, far) => { let P = part(name + (lo || (CHAR_Q.hairHi ? '' : '_lo'))); if (cut?.flip) P = P.mir ||= { ...P, t: P.t.slice().reverse() }; const S = warp(P, f); B.shape(S, c, w, { tile: LOGOS.hair, tint }, far); });
  if (s === 'ponytail') B.add(G.tor, pick(['#c8202f', '#1a1a1a', '#e88aa6', '#2d5a87']), BI.head, TF(V(0, 1.735, -.136), [.2, 0, 0], V(.0165, .0165, .022)));
  if (s === 'braids') for (const sd of [-1, 1]) B.add(G.tor, '#c8202f', w, TF(V(sd * .1, 1.42, R.front(sd * .1, 1.42) - .01), [Math.PI / 2, 0, 0], V(.009, .009, .012)), { noLo: true });
}

function hat(B, L, both, logo){
  const t = L.hat.type; if (!t || t === 'none' || L.furry) return;
  const c = L.hat.color || '#4a4a4a', c2 = L.hat.color2 || c, head = BI.head, pt = L.hat.pat || null;
  const put = (n, col, tile, p = null, f = null) => both((lo, far) => B.shape(warp(part('Hat_' + n + lo), f), col, head, { tile, pat: p }, far));
  const print = (n, y, sz, dark) => { if (!L.hat.brand) return; const R = hat[n] ||= new Relief([part('Hat_' + n)], .15, 1.6, 1.95); B.add(decal((u, v) => onBody(R, (u - .5) * sz, y + (v - .5) * sz), .002), WHITE_LOGOS.has(L.hat.brand) && !dark ? '#161618' : '#ffffff', head, null, { tile: logo(L.hat.brand, dark) }); };
  if (t === 'beanie' || t === 'pompom'){ put('Beanie', c, LOGOS.knit, pt); put('Brim', c2 === c ? shade(c, .85) : c2, FAB.knitRib); if (t === 'pompom') put('Pom', c2, LOGOS.fur); print('Brim', 1.757, .036, lum(c2) < .45); }
  else if (t === 'santa'){ put('Santa', '#c8101e', LOGOS.fleece); put('SantaFur', '#ffffff', LOGOS.fur); }
  else if (t === 'ushanka'){ put('Ushanka', '#4a3222', LOGOS.leather); put('UshankaFur', '#d8c8a8', LOGOS.fur); }
  else if (t === 'cap'){ const f = L.hat.back ? v => { v.x = -v.x; v.z = -.028 - v.z; } : null;   // worn backwards: turned around, brim over the neck
    put('Cap', c, FAB.canvas, pt, f); put('Visor', c2, FAB.canvas, null, f); if (!L.hat.back) print('Cap', 1.775, .04, lum(c) < .45); if (L.hat.text){ const R = hat.back ||= new Relief([warp(part('Hat_Cap'), v => { v.x = -v.x; v.z = -.028 - v.z; })], .15, 1.6, 1.95); B.add(sheet(6, 1, (u, v) => onBody(R, (u - .5) * .05, 1.775 + v * .008, -1), .001), L.hat.text, head); } }
  else if (t === 'bucket') put('Bucket', c, FAB.canvas, pt);
  else if (t === 'flatcap') put('Flatcap', L.hat.color || '#6a5a4a', L.hat.herring ? FAB.herring : LOGOS.wool, pt);
  else if (t === 'earmuffs'){ const k = isBig(L.hair.style) ? 1.16 : 1.05, f = v => { v.x *= k; v.y = 1.66 + (v.y - 1.66) * (k + .03); }; put('MuffBand', c2, null, null, f); put('MuffCups', c, LOGOS.fur, null, f); }
  else if (t === 'headband') put('Headband', c, LOGOS.knit, pt, v => { v.x *= 1.02; v.z = (v.z + .014) * 1.02 - .014; });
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
    if (child) this.b.head.scale.setScalar(1.18); else if (L.young != null) this.b.head.scale.setScalar(1.13 - (L.young - 10) * .015);
    this.t = Math.random() * 10; this.ph = Math.random() * 6; this.walk = 0; this.speaking = 0; this.emote = null; this.emoteT = 0; this.blink = 2 + Math.random() * 3;
    this.hand = new THREE.Group(); this.hand.position.set(0, -.07, .02); this.b.handR.add(this.hand);
    this.handL = new THREE.Group(); this.handL.position.set(0, -.07, .02); this.b.handL.add(this.handL);
    this.lookTarget = null; this.eatT = 4 + Math.random() * 4;
    if (!opts.noBlob){ const bl = new THREE.Mesh(G.plane, blobMat()); bl.rotation.x = -Math.PI / 2; bl.position.y = .012; bl.scale.set(.62, .5, 1); bl.renderOrder = 2; bl.userData.blob = true; g.add(bl); this.blob = bl; }
    g.traverse(o => { o.userData.char = this; });
  }
  dispose(){ for (const m of [this.mesh, this.lo, this.mesh.userData.face]) m?.geometry.dispose(); this.mesh.skeleton.dispose(); }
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
    const puff = this.look.top.type === 'puffer' || this.look.top.type === 'ski' ? .06 : 0;
    let aL = [s * .35 * w + .02, 0, .15 + puff], aR = [-s * .35 * w + .02, 0, -.15 - puff];
    let fL = -.12 - .2 * w, fR = -.12 - .2 * w;
    if (this.working){ const k = Math.sin(t * 8); aR = [-.75 + k * .12, .1, -.15]; aL = [-.65 - k * .1, -.1, .15]; fR = -.9; fL = -.95; }
    else if (this.holding){ aR = [-.25 - (w > .3 ? s * .1 : 0), 0, -.12]; fR = -1.15; }
    if (this.link === 1){ aL = [.02 + s * .05 * w, 0, .24]; fL = -.06; } else if (this.link === -1){ aR = [.02 + s * .05 * w, 0, -.24]; fR = -.06; }   // hand in hand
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
