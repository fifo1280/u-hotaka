// Görlitz – Untermarkt Christmas market environment
import { makeSky } from './sky.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FX } from './fx.js';
import * as T from './textures.js';
import { model, modelPart, swapMats, MODELS } from './models.js';
const MODELS_OK = () => !!MODELS.facade;

const M = {}; // material cache
export function mat(color, o = {}){
  const k = color + JSON.stringify(o);
  if (!M[k]) M[k] = new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: 0, ...o });
  return M[k];
}
export function box(w, h, d, m, x = 0, y = 0, z = 0, parent){
  const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); ms.position.set(x, y, z);
  ms.castShadow = ms.receiveShadow = true; if (parent) parent.add(ms); return ms;
}
export function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, parent){
  const ms = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); ms.position.set(x, y, z);
  ms.castShadow = ms.receiveShadow = true; if (parent) parent.add(ms); return ms;
}
export function cyl(rt, rb, h, m, seg = 16, x = 0, y = 0, z = 0, parent){
  const ms = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); ms.position.set(x, y, z);
  ms.castShadow = ms.receiveShadow = true; if (parent) parent.add(ms); return ms;
}

// Instanced bulbs collection – every light bulb in the market goes through here (1 draw call)
export class Bulbs {
  // every light bulb on the market in ONE draw call; twinkling happens in the vertex shader
  constructor(scene, max = 6000){
    this.uTime = { value: 0 }; this.uBright = { value: 1 };
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const uT = this.uTime, uB = this.uBright;
    this.mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = uT; sh.uniforms.uBright = uB;
      sh.vertexShader = 'uniform float uTime;\nuniform float uBright;\nattribute vec2 aTw;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor *= uBright * (1.0 - aTw.y + aTw.y * (0.5 + 0.5 * sin(uTime * 2.2 + aTw.x)));');
    };
    const geo = new THREE.IcosahedronGeometry(1, 0);
    this.tw = new Float32Array(max * 2);
    geo.setAttribute('aTw', new THREE.InstancedBufferAttribute(this.tw, 2));
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max);
    this.mesh.count = 0; this.n = 0; this.max = max; this.mesh.frustumCulled = false;
    scene.add(this.mesh); this._m = new THREE.Matrix4();
    this.mesh.setColorAt(0, new THREE.Color());
  }
  add(pos, r = .035, color = '#ffcf7a', twinkle = .15){
    if (this.n >= this.max) return;
    this._m.makeScale(r, r, r).setPosition(pos);
    this.mesh.setMatrixAt(this.n, this._m);
    this.mesh.setColorAt(this.n, new THREE.Color(color).multiplyScalar(2.6));
    this.tw[this.n * 2] = Math.random() * 6.28; this.tw[this.n * 2 + 1] = twinkle;
    this.n++; this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.mesh.geometry.attributes.aTw.needsUpdate = true;
  }
  addCurve(a, b, sag, count, r, color, twinkle){
    for (let i = 0; i <= count; i++){
      const t = i / count, p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * sag;
      this.add(p, r, typeof color === 'function' ? color(i) : color, twinkle);
    }
  }
  update(t){ this.uTime.value = t; }
}

// Merge all static meshes that share a material into one mesh each (massively fewer draw calls)
// v7.3: materials that differ only in colour are folded into ONE vertex-coloured material (hundreds → a few dozen draw calls);
// `keep` = materials changed at runtime (glowing windows, skyline…) that must stay untouched
const BAKED = new Map();
const qR = v => v == null ? v : Math.round(v * 5) / 5, qM = v => v == null ? v : Math.round(v * 4) / 4;   // roughness/metalness quantised for batching
const matKey = m => [m.type, m.map?.uuid, m.emissive?.getHexString(), m.emissiveIntensity, m.emissiveMap?.uuid, qR(m.roughness), qM(m.metalness), m.transparent, m.opacity, m.side, m.alphaTest, m.toneMapped,
  m.depthWrite, m.depthTest, m.normalMap?.uuid, m.bumpMap?.uuid, m.bumpScale, m.roughnessMap?.uuid, m.metalnessMap?.uuid, m.alphaMap?.uuid, m.aoMap?.uuid, m.fog, m.blending, m.flatShading, m.polygonOffset, m.polygonOffsetFactor, m.wireframe, m.envMapIntensity].join('|');
const seq = n => { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; return new THREE.BufferAttribute(a, 1); };
export function mergeStatic(root, keep = new Set()){
  root.updateMatrixWorld(true);
  const groups = new Map(), remove = [];
  const bakeable = m => !keep.has(m) && m.color && !m.vertexColors && !m.isShaderMaterial && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && !m.userData.noBake;
  const put = (m, cast, g) => {
    let k, mm = m;
    if (!g.index) g.setIndex(seq(g.attributes.position.count));   // v10.28 perf: merged meshes stay indexed (shared vertices are shaded once, not 3×)
    if (bakeable(m)){
      k = 'B' + matKey(m); if (!BAKED.has(k)){ const c = m.clone(); c.color.set('#ffffff'); c.vertexColors = true; if (c.roughness != null){ c.roughness = qR(c.roughness); c.metalness = qM(c.metalness); } BAKED.set(k, c); } mm = BAKED.get(k);
      const n = g.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++){ ca[i * 3] = m.color.r; ca[i * 3 + 1] = m.color.g; ca[i * 3 + 2] = m.color.b; }
      g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    } else k = m.uuid;
    k += cast ? 's' : '';
    if (!groups.has(k)) groups.set(k, { mat: mm, cast, geos: [] }); groups.get(k).geos.push(g); };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return;
    const multi = Array.isArray(o.material);
    if (multi ? !o.geometry.groups.length || o.material.some(m => !m.visible) : !o.material.visible) return;
    for (let p = o; p; p = p.parent) if (p.userData.dynamic || p.userData.station || p.userData.char) return;
    const multi_ = multi && o.geometry.index;
    let g = multi_ ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (multi){   // v7.3: split multi-material meshes (building bodies: 6 draw calls each) per material group
      for (const gr of o.geometry.groups){ const sub = new THREE.BufferGeometry(), end = Math.min(gr.start + gr.count, g.attributes.position.count);
        for (const a of ['position', 'normal', 'uv']){ const at = g.attributes[a]; sub.setAttribute(a, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, end * at.itemSize), at.itemSize)); }
        put(o.material[gr.materialIndex], o.castShadow, sub); }
    } else put(o.material, o.castShadow, g);
    remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  let n = 0;
  for (const { mat, cast, geos } of groups.values()){
    const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = cast; m.receiveShadow = true; m.userData.merged = true; root.add(m); n++;
  }
  return { removed: remove.length, meshes: n };
}

// merge all static meshes of one station by material (keeps animated parts + instanced meshes untouched) → far fewer draw calls
export function mergeLocal(obj){
  obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), anim = new Set(Object.values(obj.userData.anim || {}).filter(v => v && v.isObject3D));
  const groups = new Map(), remove = [];
  obj.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    for (let p = o; p; p = p.parent){ if (anim.has(p)) return; if (p === obj) break; }
    const k = o.material.uuid; if (!groups.has(k)) groups.set(k, { mat: o.material, geos: [] });
    const g = o.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.index) g.setIndex(seq(g.attributes.position.count));
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); groups.get(k).geos.push(g); remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  for (const { mat, geos } of groups.values()){ const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.userData.ml = true; obj.add(m); }
  // v7.3: also batch the rigid insides of every animated part (crank, basket, switch…) – the part still moves as one;
  // nested animated parts, hidden pieces and parts the game addresses child-by-child stay untouched
  for (const [key, v] of Object.entries(obj.userData.anim || {})){
    if (!v || !v.isObject3D || v.isMesh || ['roller', 'cones', 'spoons', 'knobs'].includes(key)) continue;
    v.updateMatrixWorld(true); const vi = v.matrixWorld.clone().invert(), gr = new Map();
    v.traverse(o => {
      if (o === v || !o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || anim.has(o) || !o.visible) return;
      for (let p = o.parent; p && p !== v; p = p.parent) if (anim.has(p) || !p.visible) return;
      if (!gr.has(o.material)) gr.set(o.material, []); gr.get(o.material).push(o);
    });
    for (const [mat, list] of gr){
      if (list.length < 2) continue;
      const geos = list.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        return g.applyMatrix4(vi.clone().multiply(o.matrixWorld)); });
      const merged = mergeGeometries(geos); if (!merged) continue;
      for (const o of list) o.parent.remove(o);
      const m = new THREE.Mesh(merged, mat); m.castShadow = list[0].castShadow; m.receiveShadow = true; v.add(m);
    }
  }
  return obj;
}

// ---------- building ----------
function gableRoof(w, d, h, overhang, material){
  const s = new THREE.Shape();
  s.moveTo(-d / 2 - overhang, 0); s.lineTo(0, h); s.lineTo(d / 2 + overhang, 0); s.lineTo(-d / 2 - overhang, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w + overhang * 2, bevelEnabled: false });
  g.translate(0, 0, -(w + overhang * 2) / 2); g.rotateY(Math.PI / 2);
  // fix UVs for slate tiling
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3, (pos.getY(i) + Math.abs(pos.getZ(i))) / 3);
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}

export function building(o, ctx){
  // o: {w,h,d,floors,cols,color,trim,roofH,dormers,pediment,windowStyle,lit,seed,shop,quoins,rustic,sign}
  const g = new THREE.Group();
  const d = o.d || 10;
  const fac = T.facadeTexture({ ...o, h: o.h });
  const fm = new THREE.MeshStandardMaterial({ map: fac.map, emissiveMap: fac.emissive, emissive: new THREE.Color('#ffb060'), emissiveIntensity: 1.6, roughness: .92 });
  ctx.glow?.push({ m: fm, night: 1.6, day: .05 });
  const side = mat(o.color, { roughness: .95 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, d), [side, side, side, side, fm, side]);
  body.position.y = o.h / 2; body.receiveShadow = true; g.add(body);
  g.userData.noShadow = true;
  // v10.18: 3D facade kit from Blender – window surrounds, sills and heads, storey bands, main cornice, door portals
  if (MODELS_OK() && fac.lay){ const tm = mat(o.trim), Z = d / 2 + .005, H0 = o.windowStyle === 'pediment' ? 'HeadPed' : o.windowStyle === 'arch' ? 'HeadArch' : 'HeadFlat';
    const put = (part, x, y, sx, sy, sxz = 1) => { const p = modelPart('facade', part); if (!p) return; swapMats(p, { Trim: tm, Stone: tm }); p.position.set(x, y, Z); p.scale.set(sx, sy, sxz); g.add(p); };
    for (const w of fac.lay.wins){ const sx = w.w / 1.25, sy = w.h / 1.9; put('WinFrame', w.x, w.y, sx, sy); put('WinSill', w.x, w.y, sx, sy); put(H0, w.x, w.y, sx, sy); }
    for (const dd of fac.lay.doors) put('Portal', dd.x, 0, dd.w / 1.1, dd.h / 2.4);
    for (const y of fac.lay.bands) put('Band', 0, y - .1, o.w + .1, 1);
    put('Cornice', 0, o.h - .45, o.w + .5, 1, 1.2);
  } else box(o.w + .3, .35, .5, mat(o.trim), 0, o.h - .1, d / 2, g);
  box(o.w + .1, .5, .2, mat('#5a5048'), 0, .25, d / 2 + .05, g); // plinth
  const roofH = o.roofH ?? 4.5;
  const roof = gableRoof(o.w, d, roofH, .35, ctx.roof || ctx.slate); roof.position.y = o.h; g.add(roof);
  // chimneys
  for (let i = 0; i < 2; i++) box(.6, 1.6, .6, mat('#7a5446'), (i ? 1 : -1) * o.w * .3, o.h + roofH * .75, -d * .15, g);
  // dormers (lit windows in the roof)
  const nd = o.dormers ?? 0;
  for (let i = 0; i < nd; i++){
    const x = (i - (nd - 1) / 2) * (o.w / nd);
    const dg = new THREE.Group(); dg.position.set(x, o.h + roofH * .28, d / 2 - roofH * .25);
    box(1.1, 1.3, 1.4, mat(o.trim), 0, .55, 0, dg);
    const lit = Math.random() < .55;
    const wmat = lit ? new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ffa850', emissiveIntensity: 1.8 }) : mat('#1a2236', { roughness: .2, metalness: .5 });
    if (lit) ctx.glow?.push({ m: wmat, night: 1.8, day: .1 });
    box(.6, .75, .05, wmat, 0, .55, .71, dg);
    const r = gableRoof(1.1, 1.4, .6, .1, ctx.roof || ctx.slate); r.position.y = 1.2; r.rotation.y = Math.PI / 2; dg.add(r);
    g.add(dg);
  }
  if (o.pediment){ // central gable / Zwerchhaus like on the photo
    const pw = o.pediment, pg = new THREE.Group(); pg.position.set(0, o.h, d / 2 - .6);
    const ph = 2.8;
    box(pw, ph, 1.2, mat(o.color), 0, ph / 2, 0, pg);
    const tri = new THREE.Shape(); tri.moveTo(-pw / 2 - .2, 0); tri.lineTo(0, 1.6); tri.lineTo(pw / 2 + .2, 0);
    const tm = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.4, bevelEnabled: false }), mat(o.trim)); tm.position.set(0, ph, -.6); pg.add(tm);
    const rr = gableRoof(1.6, pw, 1.4, .2, ctx.slate); rr.rotation.y = Math.PI / 2; rr.position.set(0, ph + .1, -1.2); pg.add(rr);
    for (const wx of [-.7, .7]){
      const lit = Math.random() < .7;
      let pm = mat('#1a2236'); if (lit){ pm = new THREE.MeshStandardMaterial({ color: '#ffd090', emissive: '#ffa850', emissiveIntensity: 1.6 }); ctx.glow?.push({ m: pm, night: 1.6, day: .1 }); }
      box(.65, 1.2, .06, pm, wx, 1.35, .62, pg);
      box(.85, .12, .14, mat(o.trim), wx, .7, .62, pg);
    }
    box(pw + .2, .25, 1.3, mat(o.trim), 0, ph, 0, pg);
    g.add(pg);
  }
  return g;
}

function tower(ctx){
  // Rathaus tower (Untermarkt) – stone shaft, clock, octagonal lantern with dome
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ map: T.stonePhoto([1, 5]) || T.woodTexture('#8a8478', true, 40), color: '#cfc8b8', roughness: .95 });
  box(4, 22, 4, stone, 0, 11, 0, g);
  for (let y = 4; y < 22; y += 4.4) box(4.2, .3, 4.2, mat('#9a9286'), 0, y, 0, g);
  const clock = new THREE.MeshStandardMaterial({ map: T.clockTexture(), emissive: '#ffffff', emissiveMap: T.clockTexture(), emissiveIntensity: .35 });
  for (let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), clock); c.position.set(Math.sin(i * Math.PI / 2) * 2.02, 18.5, Math.cos(i * Math.PI / 2) * 2.02); c.rotation.y = i * Math.PI / 2; g.add(c); }
  cyl(2.3, 2.4, .5, mat('#7a7468'), 8, 0, 22.2, 0, g);
  // gallery
  for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; cyl(.06, .06, 1, mat('#2b2d33'), 6, Math.cos(a) * 2.2, 22.9, Math.sin(a) * 2.2, g); }
  cyl(1.6, 1.8, 3.5, mat('#9e988a'), 8, 0, 24.5, 0, g);
  for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2 + .39; const w = box(.5, 1.4, .1, new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ff9a40', emissiveIntensity: 1.2 }), Math.cos(a) * 1.62, 24.6, Math.sin(a) * 1.62, g); w.rotation.y = -a + Math.PI / 2; }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#3e6b5a', { roughness: .5, metalness: .4 })); dome.position.y = 26.2; dome.scale.y = 1.2; g.add(dome);
  cyl(.5, .8, 1.2, mat('#3e6b5a', { roughness: .5, metalness: .4 }), 8, 0, 28.6, 0, g);
  cyl(.05, .05, 2.4, mat('#d8b050', { metalness: .9, roughness: .3 }), 6, 0, 30.2, 0, g);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), mat('#e8c050', { metalness: 1, roughness: .2 })); ball.position.y = 30.6; g.add(ball);
  return g;
}

function christmasTree(ctx, h = 13, off = new THREE.Vector3()){
  const g = new THREE.Group();
  const sp = T.sprucePhoto([5, 2.5]);
  const needle = new THREE.MeshStandardMaterial({ color: sp ? '#a8c8a8' : '#1b3a26', map: sp, roughness: .9, flatShading: !sp });
  const dark = new THREE.MeshStandardMaterial({ color: sp ? '#5f8060' : '#12291b', map: sp, roughness: .95, flatShading: !sp });
  const BT = modelPart('trees', 'BigTree');   // v10.17: Blender spruce – whorls of drooping branches with twigs and snow
  if (BT){ swapMats(BT, { Needles: needle, NeedlesDark: dark, Bark: barkMat() }); BT.scale.setScalar(h / 13.5); g.add(BT); }
  else {
  cyl(.25, .35, 1.4, barkMat(), 8, 0, .7, 0, g);
  const layers = 9;
  for (let i = 0; i < layers; i++){
    const t = i / layers, r = (1 - t) * h * .27 + .3, y = 1 + t * (h - 2.2), ch = h * .2;
    const geo = new THREE.ConeGeometry(r, ch, 18, 3, true);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++){ const x = p.getX(k), z = p.getZ(k), yy = p.getY(k); const n = 1 + (Math.sin(x * 7 + i) * Math.cos(z * 6) * .12) + (yy < -ch * .4 ? Math.sin(Math.atan2(z, x) * 9) * .08 : 0); p.setXYZ(k, x * n, yy + (Math.random() - .5) * .15, z * n); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, i % 2 ? needle : dark); m.position.y = y + ch / 2; m.castShadow = true; g.add(m);
    // inner fill to hide holes
    const fill = new THREE.Mesh(new THREE.ConeGeometry(r * .85, ch, 10), dark); fill.position.y = y + ch / 2; g.add(fill);
  }
  }
  // lights spiral + red gift ornaments (like the photo)
  const giftT = T.photo('giftwrap', [.5, .5]); const giftMat = new THREE.MeshStandardMaterial({ color: giftT ? '#ffffff' : '#b5121b', map: giftT, roughness: .45 });
  const ribbon = new THREE.MeshStandardMaterial({ color: '#f0d27a', metalness: .6, roughness: .3 });
  for (let i = 0; i < 230; i++){
    const t = i / 230, y = 1.6 + t * (h - 3), r = ((1 - (y - 1) / (h - 1)) * h * .27 + .2) * 1.02, a = t * 40 + Math.random();
    ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * r + off.x, y, Math.sin(a) * r + off.z), .05, '#ffcf7a', .35);
  }
  for (let i = 0; i < 34; i++){
    const y = 2 + Math.random() * (h - 4.5), r = (1 - (y - 1) / (h - 1)) * h * .27 + .05, a = Math.random() * 6.28;
    const gg = new THREE.Group(); gg.position.set(Math.cos(a) * r, y, Math.sin(a) * r); gg.rotation.y = -a;
    box(.32, .32, .32, giftMat, 0, 0, 0, gg); box(.34, .06, .34, ribbon, 0, 0, 0, gg); box(.06, .34, .34, ribbon, 0, 0, 0, gg);
    g.add(gg);
  }
  // golden star on top
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? .22 : .55; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), new THREE.MeshStandardMaterial({ color: '#ffe9a0', emissive: '#ffcc55', emissiveIntensity: 4, toneMapped: false }));
  star.position.set(0, h + .1, 0); star.userData.dynamic = true; g.add(star); ctx.animated.push(t => { star.rotation.y = Math.sin(t * .5) * .3; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glowSprite('255,220,140'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .9 }));
  glow.scale.set(4, 4, 1); glow.position.y = h + .1; g.add(glow);
  return g;
}

let _bark = null;
function barkMat(){ if (_bark) return _bark; const t = T.photo('bark', [2, 1]); _bark = t ? new THREE.MeshStandardMaterial({ map: t, color: '#b0a49a', roughness: .95 }) : mat('#4a3020'); return _bark; }
let _firDark = null;
export function smallFir(h = 2.2){
  const g = new THREE.Group();
  const sp = T.sprucePhoto([2, 1.5]);
  const m = new THREE.MeshStandardMaterial({ color: sp ? '#8fb08f' : '#244a2e', map: sp, roughness: .9, flatShading: !sp });
  const FT = modelPart('trees', 'Fir');   // v10.17: Blender fir
  if (FT){ _firDark ||= new THREE.MeshStandardMaterial({ color: sp ? '#5f8060' : '#173522', map: sp, roughness: .95 }); swapMats(FT, { Needles: m, NeedlesDark: _firDark, Bark: barkMat() }); FT.scale.setScalar(h); g.add(FT); FT.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  for (let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.ConeGeometry(h * .34 * (1 - i * .2), h * .45, 9), m); c.position.y = h * .25 + i * h * .2; c.castShadow = true; g.add(c); }
  cyl(.06, .08, .3, barkMat(), 6, 0, .1, 0, g);
  return g;
}

// Generic market hut (other vendors around the square)
let _hutShake = null, _hutDark = null;
function hutShake(ctx){ if (_hutShake) return _hutShake; const a = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#a8785a', roughness: .85, emissive: '#4a3020', emissiveMap: ctx.woodDark, emissiveIntensity: .45 }), b = a.clone(); b.color.set('#74503c'); return (_hutShake = [a, b]); }
function hutDark(ctx){ return _hutDark ||= new THREE.MeshStandardMaterial({ map: ctx.woodLight || ctx.woodDark, color: '#9a6a4c', roughness: .85, emissive: '#5a3826', emissiveMap: ctx.woodLight || ctx.woodDark, emissiveIntensity: .45 }); }
export function marketHut(ctx, o){
  const g = new THREE.Group();
  const w = o.w || 3.6, d = 2.4, h = 2.4;
  const wood = new THREE.MeshStandardMaterial({ map: o.light ? ctx.woodLight : ctx.woodDark, roughness: .85 });
  const HM = model('hut');   // v10.13: Blender hut – plank walls with battens, propped shutter, shake roof with snow + icicles, carved boards, garland
  if (HM){ HM.root.scale.x = w / 3.6; const shake = hutShake(ctx);
    const wE = wood.clone(); wE.map = ctx.woodLight || wE.map; wE.color.set('#c89a78'); wE.emissive = new THREE.Color('#7a4e34'); wE.emissiveMap = wE.map; wE.emissiveIntensity = .5;
    const swap = { Wood: wE, WoodDark: hutDark(ctx), Shingle: shake[0], ShingleDark: shake[1] };
    HM.root.traverse(m => { if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; const nm = ms.map(x => swap[x.name] || x); m.material = Array.isArray(m.material) ? nm : nm[0]; });
    g.add(HM.root);
  } else {
    box(w, .15, d, wood, 0, .08, 0, g);
    box(w, h, .1, wood, 0, h / 2, -d / 2, g);
    box(.1, h, d, wood, -w / 2, h / 2, 0, g); box(.1, h, d, wood, w / 2, h / 2, 0, g);
    box(w, 1.05, .1, wood, 0, .52, d / 2, g);
    box(w + .1, .08, .5, wood, 0, 1.1, d / 2, g);
  }
  const HUTPH = { 'Glühwein': 'gluehwein', 'Bratwurst': 'bratwurst', 'Lebkuchen': 'lebkuchen', 'Langos': 'langos', 'Crêpes': 'crepes', 'Kunsthandwerk': 'kunst', 'Pulsnitzer': 'pulsnitzer', 'Feuerzangenbowle': 'bowle', 'Oberlausitzer Käse': 'kaese', 'Pyramide & Räuchermann': 'pyramide' };
  const hp = !o.light && HUTPH[o.label] ? T.photo('hut_' + HUTPH[o.label]) : null;   // v8.3: photo of the stall's back wall with its goods
  const inside = hp ? new THREE.MeshStandardMaterial({ map: hp, color: '#ffffff', emissive: '#ffffff', emissiveMap: hp, emissiveIntensity: .55, roughness: .9 })
    : new THREE.MeshStandardMaterial({ color: o.inner || '#f0a050', emissive: o.inner || '#f0a050', emissiveIntensity: .45 });
  box(w - .25, h - .2, .02, inside, 0, h / 2 + .1, -d / 2 + .07, g);
  if (!HM){ const roof = gableRoof(w, d, .9, .35, o.snowRoof ? mat('#e8eef8', { roughness: .9 }) : ctx.roof || ctx.slate); roof.position.y = h; g.add(roof); }
  if (o.light){ // pale hut (photo left) closed shutters
    box(w - .2, h - 1.1, .06, wood, 0, 1.7, d / 2 - .02, g);
  } else {
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(w * .7, .45), new THREE.MeshStandardMaterial({ map: T.labelTexture(o.label || 'Glühwein', '#3a1a0e', '#ffd27a', 512, 64, '700 40px Nunito, Georgia'), emissive: '#ffffff', emissiveMap: T.labelTexture(o.label || 'Glühwein', '#000', '#b08040', 512, 64, '700 40px Nunito, Georgia'), emissiveIntensity: 1 }));
    lbl.position.set(0, h + .55, d / 2 + .38); g.add(lbl);
    // goods on counter
    if (!hp) for (let i = 0; i < 6; i++) cyl(.07, .06, .14, mat(['#c8202f', '#f0c040', '#2a6fb3', '#8a3a1a'][i % 4]), 8, -w / 2 + .5 + i * (w - 1) / 5, 1.22, d / 2 - .1, g);
  }
  g.userData.lightAnchors = [[-w / 2 - .2, h, d / 2 + .35], [w / 2 + .2, h, d / 2 + .35]];
  return g;
}

// v10.50.1: a living flame drawn on the GPU – tongues of fire rise, narrow and break off; always turned to the camera around the vertical axis
export function flame(ctx, w = .6, h = .9){
  const uT = { value: 0 }, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { uT, uS: { value: Math.random() * 50 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; vec3 c = modelMatrix[3].xyz, r = normalize(cross(vec3(0., 1., 0.), cameraPosition - c)); gl_Position = projectionMatrix * viewMatrix * vec4(c + r * position.x + vec3(0., position.y, 0.), 1.); }`,
    fragmentShader: `uniform float uT, uS; varying vec2 vU;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      void main(){ float y = vU.y, t = uT + uS; vec2 p = vec2((vU.x - .5) * 2., y);
        p.x += (n2(vec2(y * 2.5 - t * 1.7, t * .6)) - .5) * .75 * y;
        float n = n2(vec2(p.x * 3.5, y * 3. - t * 2.6)) * .6 + n2(vec2(p.x * 7., y * 6. - t * 4.4)) * .4;
        float body = 1. - abs(p.x) / (.78 * (1. - y * .82) * smoothstep(-.12, .16, y) + .02); float f = smoothstep(0., .75, body + (n - .52) * (.5 + y * 1.7)) * (1. - smoothstep(.62, 1., y)) * smoothstep(0., .06, y);
        vec3 c = mix(vec3(1.4, .22, .02), vec3(2.2, 1.05, .22), smoothstep(.15, .65, f)); c = mix(c, vec3(2.6, 2.1, 1.1), smoothstep(.7, 1., f) * (1. - y));
        gl_FragColor = vec4(c, f * .95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.userData.dynamic = true; ctx.animated.push(t => { uT.value = t; }); return m;
}

// Waving flag/banner
export function banner(ctx, tex, w = 1, h = 2){
  // v10.50.1: the cloth waves on the GPU (it used to be recomputed on the processor every frame)
  const geo = new THREE.PlaneGeometry(w, h, 14, 10), uT = { value: 0 }, mt = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .8 });
  mt.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uW = { value: w };
    const f = 'float bk = (position.x + uW * .5) / uW, ba = uT * 2.6 - position.x * 5. + position.y * .9, bb = uT * 1.1 + position.y * 2.;\n';
    sh.vertexShader = 'uniform float uT, uW;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', f + 'vec3 objectNormal = normalize(vec3((cos(ba) * 5. * .06 + .03) * bk, -cos(bb) * .06 * bk, 1.));').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += (sin(ba) * .06 + sin(bb) * .045) * bk;'); };
  const m = new THREE.Mesh(geo, mt); ctx.animated.push(t => { uT.value = t; });
  m.castShadow = true; m.userData.dynamic = true; return m;
}

let _iron = null;
function ironMat(){ if (_iron) return _iron; const t = T.photo('castiron', [1, 2]); _iron = t ? new THREE.MeshStandardMaterial({ map: t, color: '#cfd2d8', metalness: .45, roughness: .55 }) : mat('#1b1d22', { metalness: .6, roughness: .5 }); return _iron; }
function lampPost(ctx){
  const g0 = lampPost0(ctx); return g0;
}
function lampPost0(ctx){
  const g = new THREE.Group();
  const iron = ironMat();
  const lm = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc070', emissiveIntensity: 2.5, transparent: true, opacity: .9 }); ctx.glow?.push({ m: lm, night: 2.5, day: .15 });
  const LM = model('lamp');   // v10.14: Blender cast-iron lamp (fluted base, ringed column, ladder bar, hexagonal lantern with crown)
  const lan = new THREE.Group(); lan.position.y = 4;
  if (LM){ LM.root.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(x => x.name === 'LampGlass' ? lm : x.name === 'Iron' ? iron : x); o.material = Array.isArray(o.material) ? nm : nm[0]; }); g.add(LM.root); }
  else { cyl(.12, .18, .4, iron, 8, 0, .2, 0, g); cyl(.05, .07, 3.6, iron, 8, 0, 2, 0, g);
  cyl(.25, .12, .6, lm, 6, 0, 0, 0, lan); }
  const wr = new THREE.Mesh(new THREE.TorusGeometry(.22, .05, 6, 16), mat('#1f4a2a', { roughness: 1 })); wr.position.y = 3.1; wr.rotation.x = Math.PI / 2; g.add(wr);
  const bow = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), mat('#c8202f')); bow.position.set(0, 3.1, .22); g.add(bow);
  if (!LM){ const cap = new THREE.Mesh(new THREE.ConeGeometry(.34, .3, 6), iron); cap.position.y = .44; lan.add(cap); }
  g.add(lan);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); glow.scale.set(2.2, 2.2, 1); glow.position.y = 4; g.add(glow); ctx.glowSprites?.push({ s: glow, night: .55, day: 0 });
  return g;
}

function fountain(ctx){ // Neptunbrunnen on Untermarkt – tiered stone fountain with a bronze Neptune, snow and icicles
  const g = new THREE.Group();
  const sm = T.stonePhoto([3, 1]);
  const stone = new THREE.MeshStandardMaterial({ map: sm, color: sm ? '#cfc8bc' : '#9a9284', roughness: .92, side: THREE.DoubleSide });
  const stoneL = new THREE.MeshStandardMaterial({ map: T.stonePhoto([2, 1]), color: '#e2dccf', roughness: .9, side: THREE.DoubleSide });
  const bronzeT = T.photo('bronze', [1, 1]); const bronze = new THREE.MeshStandardMaterial({ color: bronzeT ? '#c8d0cc' : '#5d8573', map: bronzeT, metalness: .3, roughness: .55 });          // verdigris bronze
  const gold = new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: .5, roughness: .4 });
  const snow = new THREE.MeshStandardMaterial({ color: '#f1f5fb', map: T.snowPhoto([2, 1]), roughness: .95 });
  const iceT = T.photo('ice', [1.5, 1.5]); const ice = new THREE.MeshStandardMaterial({ color: iceT ? '#e8f2fa' : '#cfe6f6', map: iceT, roughness: .12, metalness: .15, transparent: true, opacity: .8 });
  const L = (pts, m, seg = 40, y = 0) => { const me = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(r, yy)), seg), m); me.position.y = y; me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const S = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; parent.add(me); return me; };
  const sph = new THREE.SphereGeometry(1, 14, 10), cone = new THREE.ConeGeometry(1, 1, 8), tor = (r, t) => new THREE.TorusGeometry(r, t, 8, 48);
  // two wide steps + basin wall with moulded rim
  L([[0, 0], [3.35, 0], [3.35, .1], [3.2, .12], [3.2, .2], [0, .2]], stoneL, 48);
  L([[0, .2], [2.95, .2], [2.95, .34], [2.8, .36], [2.8, .42], [0, .42]], stoneL, 48);
  L([[0, .42], [2.62, .42], [2.62, .66], [2.55, .74], [2.7, .8], [2.74, .94], [2.5, .96], [2.44, .86], [2.4, .5], [0, .5]], stone, 48);
  // frozen water + snow patches
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.42, 48), new THREE.MeshStandardMaterial({ color: '#b9d2e4', roughness: .1, metalness: .2 })); water.rotation.x = -Math.PI / 2; water.position.y = .7; g.add(water);
  for (let i = 0; i < 9; i++){ const a = i * 2.3, r = .9 + (i % 4) * .4; const p = S(new THREE.CircleGeometry(.5 + (i % 3) * .2, 14), snow, Math.cos(a) * r, .705, Math.sin(a) * r); p.rotation.x = -Math.PI / 2; p.castShadow = false; }
  S(tor(2.62, .09), snow, 0, .97, 0, 1, 1, 1).rotation.x = Math.PI / 2;                              // snow along the rim
  // central shaft with lower bowl
  L([[.0, .5], [.95, .5], [.95, .72], [.72, .86], [.52, 1.1], [.44, 1.5], [.4, 2.0], [.52, 2.08], [.78, 2.18], [1.25, 2.38], [1.52, 2.6], [1.56, 2.72], [1.46, 2.72], [1.38, 2.6], [1.0, 2.5], [.5, 2.42], [0, 2.42]], stone, 40);
  S(tor(1.56, .05), stoneL, 0, 2.72, 0).rotation.x = Math.PI / 2;
  S(new THREE.CircleGeometry(1.38, 36), ice, 0, 2.62, 0).rotation.x = -Math.PI / 2;
  S(sph, snow, 0, 2.66, 0, 1.0, .09, 1.0);
  // upper shaft + bowl
  L([[.0, 2.42], [.3, 2.42], [.26, 2.7], [.24, 3.2], [.4, 3.3], [.7, 3.44], [.9, 3.58], [.92, 3.66], [.84, 3.66], [.7, 3.56], [.3, 3.5], [0, 3.5]], stone, 32);
  S(sph, snow, 0, 3.6, 0, .72, .07, .72);
  // frozen water jets: icicles falling from the upper bowl to the lower bowl, and from the lower bowl into the basin
  for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, len = .55 + (i % 3) * .18; const c = S(cone, ice, Math.cos(a) * .88, 3.5 - len / 2, Math.sin(a) * .88, .05, len, .05); c.rotation.x = Math.PI; c.castShadow = false; }
  for (let i = 0; i < 20; i++){ const a = i / 20 * Math.PI * 2 + .1, len = .5 + (i % 4) * .2; const c = S(cone, ice, Math.cos(a) * 1.44, 2.66 - len / 2, Math.sin(a) * 1.44, .05, len, .05); c.rotation.x = Math.PI; c.castShadow = false; }
  const NM = model('neptune');   // v10.16: Blender metaball Neptune + dolphins
  if (NM){ swapMats(NM.root, { Bronze: bronze, Gold: gold }); g.add(NM.get('Dolphins')); }
  else {
  // four dolphin-like spouts on the lower shaft
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + Math.PI / 4, d = new THREE.Group(); d.position.set(Math.cos(a) * .5, 1.55, Math.sin(a) * .5); d.rotation.y = -a + Math.PI / 2; g.add(d);
    S(sph, bronze, 0, 0, .12, .11, .13, .3, d); S(sph, bronze, 0, -.2, .34, .08, .1, .22, d).rotation.x = -.8; S(cone, bronze, 0, -.42, .42, .07, .22, .03, d).rotation.x = .4;   // body, tail, fin
    S(sph, gold, .05, .03, .3, .02, .02, .02, d); S(sph, gold, -.05, .03, .3, .02, .02, .02, d); }
  }
  // rocky plinth
  L([[0, 3.5], [.62, 3.5], [.55, 3.72], [.46, 3.95], [.36, 4.1], [0, 4.1]], stone, 12);
  // ---- Neptune ----
  const f = new THREE.Group(); f.position.y = 4.1; g.add(f);
  if (NM){ const n = NM.get('Neptune'); n.position.set(0, 0, 0); f.add(n); }
  else {
  S(new THREE.CylinderGeometry(.1, .08, .62, 10), bronze, -.1, .31, 0, 1, 1, 1, f); S(new THREE.CylinderGeometry(.1, .08, .6, 10), bronze, .12, .3, .04, 1, 1, 1, f).rotation.z = -.05;
  S(sph, bronze, -.1, .04, .08, .1, .05, .17, f); S(sph, bronze, .12, .03, .12, .1, .05, .17, f);                             // feet
  const cloak = L([[.1, .0], [.26, -.05], [.3, -.35], [.34, -.62], [.0, -.62]], bronze, 20); g.remove(cloak); cloak.position.set(0, .95, 0); cloak.scale.set(1, 1, .8); f.add(cloak);   // drapery at the hips
  S(sph, bronze, 0, .95, 0, .24, .12, .16, f);                                                                                 // pelvis
  S(sph, bronze, 0, 1.28, 0, .27, .4, .17, f);                                                                                 // torso
  for (const sx of [-1, 1]) S(sph, bronze, sx * .3, 1.55, 0, .11, .1, .11, f);                                                  // shoulders
  const armR = S(new THREE.CylinderGeometry(.07, .06, .62, 10), bronze, .44, 1.78, 0, 1, 1, 1, f); armR.rotation.z = -.32;           // raised arm with trident
  S(sph, bronze, .53, 2.07, 0, .07, .07, .07, f);
  const armL = S(new THREE.CylinderGeometry(.07, .06, .62, 10), bronze, -.5, 1.42, .1, 1, 1, 1, f); armL.rotation.z = .7; armL.rotation.x = -.35;
  S(sph, bronze, -.7, 1.2, .2, .07, .07, .07, f);
  S(new THREE.CylinderGeometry(.05, .07, .1, 10), bronze, 0, 1.64, 0, 1, 1, 1, f);                                              // neck
  S(sph, bronze, 0, 1.78, .01, .12, .14, .125, f);                                                                             // head
  S(cone, bronze, 0, 1.6, .1, .09, .22, .07, f).rotation.x = Math.PI;                                                           // beard
  S(sph, bronze, 0, 1.82, -.05, .14, .15, .1, f);                                                                              // hair
  for (let i = 0; i < 5; i++){ const a = -.8 + i * .4; const c = S(cone, gold, Math.sin(a) * .13, 1.98, Math.cos(a) * .1 + .0, .022, .11, .022, f); c.rotation.z = -a * .5; }   // crown
  // cloak over the back
  const back = S(sph, bronze, -.02, 1.2, -.14, .3, .55, .06, f); back.rotation.z = .08;
  // trident
  S(new THREE.CylinderGeometry(.022, .022, 2.3, 8), bronze, .6, 1.5, 0, 1, 1, 1, f);
  S(new THREE.BoxGeometry(.4, .04, .04), gold, .6, 2.68, 0, 1, 1, 1, f);
  for (const dx of [-.18, 0, .18]){ const hgt = dx ? .3 : .42; S(new THREE.CylinderGeometry(.012, .018, hgt, 6), gold, .6 + dx, 2.68 + hgt / 2, 0, 1, 1, 1, f); S(cone, gold, .6 + dx, 2.68 + hgt + .06, 0, .03, .14, .03, f); }
  }
  // snow on the shoulders, head and crossbar
  S(sph, snow, -.3, 1.64, 0, .12, .04, .11, f); S(sph, snow, 0, 1.92, -.03, .1, .035, .09, f); S(sph, snow, .6, 2.71, 0, .22, .03, .04, f);
  // string lights around the lower step and the basin rim (positions in world space come from ctx._tmpOff)
  for (let i = 0; i < 56; i++){ const a = i / 56 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * 2.85, 1.02, Math.sin(a) * 2.85).add(ctx._tmpOff || new THREE.Vector3()), .04, '#fff0c0', .2); }
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * 1.5, 2.78, Math.sin(a) * 1.5).add(ctx._tmpOff || new THREE.Vector3()), .035, '#ffe6a8', .2); }
  return g;
}

export function buildWorld(scene, ctx){
  ctx.slate = new THREE.MeshStandardMaterial({ map: T.slatePhoto([1, 1]) || T.slateTexture(), color: '#b4bac4', roughness: .7, metalness: .05 });
  { const rm = T.roofPhoto([1, 1]); ctx.roof = rm ? new THREE.MeshStandardMaterial({ map: rm, color: '#c4b4a8', roughness: .82, metalness: 0 }) : ctx.slate; }   // red clay beaver-tail tiles on the old town houses
  ctx.woodDark = T.woodTexture('#5a3220', true, 48, '#a47c64');
  ctx.woodLight = T.woodTexture('#c8924a', false, 40, '#f2e2cc');
  ctx.glowTex = T.glowSprite();

  // sky dome
  const sky = makeSky();
  scene.add(sky); ctx.sky = sky;
  // moon
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glowSprite('230,235,255'), fog: false, transparent: true, depthWrite: false }));
  moon.scale.set(40, 40, 1); moon.position.set(-120, 180, -260); moon.visible = false; scene.add(moon); ctx.moonSprite = moon;

  // ground: wet cobblestones
  const cob = T.cobbleTextures(18);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: cob.map, bumpMap: cob.bump, bumpScale: cob.photo ? 1.6 : 2.5, ...(cob.rough ? { roughnessMap: cob.rough } : {}), roughness: .72, metalness: .12, color: cob.photo ? '#a29a8e' : '#b0a898' }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // granite sidewalk band near facades
  const walk = mat('#5c5852', { roughness: .7 });

  // ---------- buildings ----------
  const B = (o, x, z, ry) => { const b = building(o, ctx); b.position.set(x, 0, z); b.rotation.y = ry; b.traverse(m => { if (m.isMesh) m.castShadow = false; }); scene.add(b); ctx.solids.push(boxAround(x, z, ry, o.w, o.d || 10)); return b; };
  // North side (behind stall, like in the photo)
  B({ w: 8.5, h: 14, d: 10, floors: 4, cols: 5, color: '#e9e6de', trim: '#f6f3ec', windowStyle: 'pediment', lit: .35, dormers: 3, seed: 3, roofH: 5, quoins: true }, -5.5, -17, 0);
  B({ w: 9, h: 10.5, d: 10, floors: 3, cols: 7, color: '#e3d6b8', trim: '#f2ead6', windowStyle: 'flat', lit: .55, dormers: 2, pediment: 3.4, seed: 7, roofH: 4 }, 3.4, -18, 0);
  B({ w: 5, h: 13, d: 10, floors: 4, cols: 3, color: '#9c9a94', trim: '#c8c4ba', windowStyle: 'flat', lit: .4, dormers: 1, seed: 11, roofH: 5 }, 10.2, -16.5, 0);
  const tw = tower(ctx); tw.position.set(-12, 0, -16); scene.add(tw);
  B({ w: 7, h: 12, d: 10, floors: 4, cols: 4, color: '#ddd6c6', trim: '#efe8da', windowStyle: 'arch', lit: .3, dormers: 2, seed: 15, shop: true, rustic: true }, -17.5, -15, 0);
  // East side – the red building from the photo and more
  B({ w: 7, h: 16, d: 9, floors: 5, cols: 4, color: '#c2564d', trim: '#f2e6da', windowStyle: 'flat', lit: .5, dormers: 2, seed: 21, roofH: 5 }, 16, -10, -Math.PI / 2.6);
  B({ w: 8, h: 13, d: 9, floors: 4, cols: 5, color: '#e8c26a', trim: '#fbf1d6', windowStyle: 'pediment', lit: .5, dormers: 3, seed: 23, shop: true }, 19.5, -1, -Math.PI / 2);
  B({ w: 7, h: 14, d: 9, floors: 4, cols: 4, color: '#9fc2b0', trim: '#f0f2ea', windowStyle: 'arch', lit: .45, dormers: 2, seed: 29, shop: true, sign: 'Apotheke' }, 19.5, 7.5, -Math.PI / 2);
  B({ w: 8, h: 12, d: 9, floors: 4, cols: 5, color: '#e9a983', trim: '#fff0e0', windowStyle: 'flat', lit: .55, dormers: 3, seed: 31, shop: true, sign: 'Café' }, 19.5, 15.5, -Math.PI / 2);
  // West side
  B({ w: 8, h: 13, d: 9, floors: 4, cols: 5, color: '#f0d9a2', trim: '#fff6e0', windowStyle: 'pediment', lit: .5, dormers: 3, seed: 37, shop: true }, -19.5, -6, Math.PI / 2);
  B({ w: 7.5, h: 15, d: 9, floors: 5, cols: 4, color: '#b9c9dc', trim: '#f4f6f8', windowStyle: 'arch', lit: .5, dormers: 2, seed: 41, shop: true, sign: 'Ratsapotheke' }, -19.5, 2, Math.PI / 2);
  B({ w: 8, h: 12, d: 9, floors: 4, cols: 5, color: '#d98c6a', trim: '#f8e8da', windowStyle: 'flat', lit: .5, dormers: 3, seed: 43, shop: true }, -19.5, 10, Math.PI / 2);
  B({ w: 8, h: 14, d: 9, floors: 4, cols: 5, color: '#efe7c8', trim: '#ffffff', windowStyle: 'pediment', lit: .4, dormers: 2, seed: 47, shop: true }, -19.5, 18, Math.PI / 2);
  // South side (what you see from behind the counter)
  B({ w: 9, h: 15, d: 9, floors: 4, cols: 5, color: '#f0e2b6', trim: '#fff8e6', windowStyle: 'arch', lit: .55, dormers: 3, seed: 51, shop: true, rustic: true, sign: 'Flüsterbogen' }, -11, 24, Math.PI);
  B({ w: 8, h: 13, d: 9, floors: 4, cols: 5, color: '#c4d6b0', trim: '#f5f8ee', windowStyle: 'pediment', lit: .5, dormers: 3, seed: 53, shop: true }, -2.5, 24, Math.PI);
  B({ w: 8, h: 16, d: 9, floors: 5, cols: 5, color: '#e5b0a8', trim: '#fff2ee', windowStyle: 'flat', lit: .5, dormers: 2, seed: 57, shop: true, sign: 'Schwibbogen' }, 5.8, 24, Math.PI);
  B({ w: 8, h: 12, d: 9, floors: 4, cols: 5, color: '#f2d27a', trim: '#fff7df', windowStyle: 'arch', lit: .6, dormers: 3, seed: 59, shop: true }, 14, 24, Math.PI);

  // ---------- Christmas tree (behind the stall, left – like the photo) ----------
  const treePos = new THREE.Vector3(-3.3, 0, -6.2);
  const tree = christmasTree(ctx, 13.5, treePos); tree.position.copy(treePos); scene.add(tree); ctx.solids.push({ x: treePos.x, z: treePos.z, r: 3.9 }); ctx.colliders.push({ x: treePos.x, z: treePos.z, r: 4.4 });   // = width of the lowest branches

  // Fountain in the square
  ctx._tmpOff = new THREE.Vector3(6, 0, 13);
  const ft = fountain(ctx); ft.position.set(6, 0, 13); scene.add(ft);
  ctx.colliders.push({ x: 6, z: 13, r: 3.6 }); ctx.solids.push({ x: 6, z: 13, r: 3.0 });

  // pale hut to the left of the stall (photo) and small trees to the right
  const h1 = marketHut(ctx, { light: true, w: 3.4, snowRoof: false }); h1.position.set(-6.4, 0, -.6); h1.rotation.y = .12; scene.add(h1);
  ctx.colliders.push({ x: -6.4, z: -.6, r: 2.2 }); hutSolids(ctx, -6.4, -.6, .12, 3.4);
  for (const [x, z, h] of [[4.6, -1.6, 2.6], [5.6, .6, 2.1], [-4.4, 2.4, 1.6], [6.8, -2.6, 3]]){ const f = smallFir(h); f.position.set(x, 0, z); scene.add(f); ctx.firs.push(f); ctx.solids.push({ x, z, r: h * .34 + .05 }); ctx.colliders.push({ x, z, r: h * .34 + .4 }); }

  // other vendors around the square (facing into the square)
  const huts = [
    { label: 'Glühwein', x: -9, z: 6, ry: Math.PI / 2, inner: '#e06a40' },
    { label: 'Bratwurst', x: -9, z: 11, ry: Math.PI / 2, inner: '#f0a050' },
    { label: 'Lebkuchen', x: -9, z: 16, ry: Math.PI / 2, inner: '#e89850' },
    { label: 'Langos', x: 12, z: 5, ry: -Math.PI / 2, inner: '#f0b060' },
    { label: 'Crêpes', x: 12, z: 10, ry: -Math.PI / 2, inner: '#f0c070' },
    { label: 'Kunsthandwerk', x: 12, z: 18, ry: -Math.PI / 2, inner: '#d8a060', w: 4.2 },
    { label: 'Pulsnitzer', x: -2, z: 18.5, ry: Math.PI, inner: '#f09850' },
    { label: 'Feuerzangenbowle', x: 3.5, z: 18.5, ry: Math.PI, inner: '#e07040', w: 4.4 },
    { label: 'Oberlausitzer Käse', x: 9.6, z: -6.5, ry: -Math.PI / 3, inner: '#f0b868', w: 4 },
    { label: 'Pyramide & Räuchermann', x: -10, z: -6, ry: Math.PI / 4, inner: '#e8a060', w: 4.4 },
  ];
  ctx.huts = huts;
  for (const h of huts){
    const m = marketHut(ctx, h); m.position.set(h.x, 0, h.z); m.rotation.y = h.ry; scene.add(m);
    ctx.colliders.push({ x: h.x, z: h.z, r: 2.4 });
    // fascia lights on each hut
    const w = h.w || 3.6; const a = new THREE.Vector3(-w / 2 - .1, 2.42, 1.55), b = new THREE.Vector3(w / 2 + .1, 2.42, 1.55);
    a.applyAxisAngle(new THREE.Vector3(0, 1, 0), h.ry).add(m.position); b.applyAxisAngle(new THREE.Vector3(0, 1, 0), h.ry).add(m.position);
    ctx.bulbs.addCurve(a, b, .12, 14, .035, '#ffd890', .2);
    m.traverse(o => { if (o.isMesh) o.castShadow = false; });
    hutSolids(ctx, h.x, h.z, h.ry, h.w || 3.6);
  }

  // lamp posts
  for (const [x, z] of [[-7.5, 3], [8, -3.5], [-6, 21], [16, 20], [-16, -10], [15.5, 12], [-3, 14]]){ const l = lampPost(ctx); l.position.set(x, 0, z); scene.add(l); ctx.colliders.push({ x, z, r: .4 }); ctx.solids.push({ x, z, r: .25 }); }

  // light chains across the square (catenaries between facades)
  const chains = [
    [[-15, 9, -12], [15, 9, -10]], [[-18, 9, 0], [18, 9, 2]], [[-18, 9, 8], [18, 9, 10]], [[-18, 9, 16], [18, 9, 18]],
    [[-8, 9, -14], [-8, 9, 21]], [[8, 9, -14], [8, 9, 21]],
  ];
  for (const [a, b] of chains) ctx.bulbs.addCurve(new THREE.Vector3(...a), new THREE.Vector3(...b), 2.2, 70, .06, i => i % 3 ? '#ffd890' : '#fff4e0', .3);
  // Herrnhut stars hanging along the chains (Upper Lusatia tradition!)
  const starGeo = new THREE.IcosahedronGeometry(.35, 0);
  const starMat = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffd27a', emissiveIntensity: 3, toneMapped: false, flatShading: true });
  const redStar = new THREE.MeshStandardMaterial({ color: '#ff6a5a', emissive: '#ff3a2a', emissiveIntensity: 2.5, toneMapped: false, flatShading: true });
  const makeHerrnhut = (m) => { const g = new THREE.Group(); const core = new THREE.Mesh(starGeo, m); g.add(core);
    const pos = starGeo.attributes.position; const seen = new Set();
    for (let i = 0; i < pos.count; i++){ const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize(); const k = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .45, 4), m); sp.position.copy(v.clone().multiplyScalar(.42)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(sp); }
    return mergeLocal(g); };
  const hs = [[0, 6.8, 1], [-8, 6.8, 9], [8, 6.8, 9], [0, 6.8, 17], [-8, 6.8, -5], [8, 6.8, -5], [0, 6.8, 9]];
  hs.forEach(([x, y, z], i) => { const s = makeHerrnhut(i % 3 === 1 ? redStar : starMat); s.userData.dynamic = true; s.position.set(x, y, z); scene.add(s); ctx.animated.push(t => { s.rotation.set(Math.sin(t * .9 + i * 2) * .05, i + Math.sin(t * .23 + i) * .5, Math.sin(t * .7 + i) * .06); });   // hangs and sways in the wind
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .6 })); gl.scale.set(3, 3, 1); gl.position.set(x, y, z); scene.add(gl); });

  // snow piles along facades
  const snowM = new THREE.MeshStandardMaterial({ color: '#e9eef6', map: T.snowPhoto([1, 1]), roughness: .95 });
  for (let i = 0; i < 40; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(Math.random() * .6 + .3, 8, 6), snowM); const side = i % 4; const t = Math.random() * 36 - 18;
    const p = side === 0 ? [t, -12.2] : side === 1 ? [t, 19.5] : side === 2 ? [-15.2, t] : [15.2, t]; s.position.set(p[0], -.1, p[1]); s.scale.y = .35; s.receiveShadow = true; scene.add(s); }

  decorate(scene, ctx);
  return { ground, tree };
}

// Snow particles – animated entirely on the GPU
export function makeSnow(scene, count){
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(count * 3), v = new Float32Array(count);
  for (let i = 0; i < count; i++){ p[i * 3] = (Math.random() - .5) * 50; p[i * 3 + 1] = Math.random() * 20; p[i * 3 + 2] = (Math.random() - .5) * 50 + 4; v[i] = .4 + Math.random() * .7; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aV', new THREE.BufferAttribute(v, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMap: { value: T.snowSprite() }, uScale: { value: innerHeight * .5 }, uPx: { value: 1 } },
    vertexShader: `uniform float uTime; uniform float uScale; uniform float uPx; attribute float aV; varying float vA;
      void main(){ vec3 q = position; q.y = mod(q.y - uTime * aV, 20.0); q.x += sin(uTime * .7 + position.z) * .4;
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(.09 * uScale / -mv.z, 9.0) * uPx; vA = smoothstep(40.0, 8.0, -mv.z) * smoothstep(.8, 2.5, -mv.z); }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(1.0, 1.0, 1.0, c.a * .9 * vA); }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  pts.userData.update = (dt, t) => { mat.uniforms.uTime.value = t; mat.uniforms.uScale.value = innerHeight * .5; };
  scene.add(pts); return pts;
}

// a market hut (w × 2.4 m + roof overhang) as a row of circles along its width, so nobody clips its corners
function hutSolids(ctx, x, z, ry, w){
  const n = Math.max(2, Math.ceil(w / 1.6)), a = w / 2 - 1.05;
  for (let i = 0; i < n; i++){ const o = -a + 2 * a * i / (n - 1); ctx.solids.push({ x: x + o * Math.cos(ry), z: z - o * Math.sin(ry), r: 1.45 }); }
}
function boxAround(x, z, ry, w, d){
  // axis-aligned box for a building rotated by multiples of ~90°
  const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
  const hw = (w * c + d * sn) / 2, hd = (w * sn + d * c) / 2;
  return { box: [x - hw, x + hw, z - hd, z + hd] };
}

// ---------- extra realism: pavements, skyline, Christmas pyramid, benches, barrels, trees, awnings ----------
function decorate(scene, ctx){
  const rnd = (a, b) => a + Math.random() * (b - a);
  // --- pavements + kerbs along the facades
  const pave = new THREE.MeshStandardMaterial({ map: T.wetCobblePhoto([8, 2]) || T.woodTexture('#6c675f', false, 26), color: '#9a948a', roughness: .8 });
  const gr = T.photo('granite', [1, 1]); const kerb = gr ? new THREE.MeshStandardMaterial({ map: T.photo('granite', [12, .1]), color: '#c8c4bc', roughness: .75 }) : mat('#8d877d', { roughness: .8 });
  const paveH = gr ? new THREE.MeshStandardMaterial({ map: T.photo('granite', [34 / 1.8, 1.5 / 1.8]), color: '#b8b4ac', roughness: .7 }) : pave;
  const paveV = gr ? new THREE.MeshStandardMaterial({ map: T.photo('granite', [1.5 / 1.8, 31 / 1.8]), color: '#b8b4ac', roughness: .7 }) : pave;
  const strips = [[0, -11.3, 34, 1.5, 0], [0, 18.8, 34, 1.5, 0], [-14.4, 3.5, 1.5, 31, 1], [14.4, 3.5, 1.5, 31, 1]];
  for (const [x, z, w, d, v] of strips){ const m = new THREE.Mesh(new THREE.BoxGeometry(w, .09, d), v ? paveV : paveH); m.position.set(x, .045, z); m.receiveShadow = true; scene.add(m); }
  for (const [x, z, w, d] of [[0, -10.5, 34, .14], [0, 18.0, 34, .14], [-13.6, 3.5, .14, 30], [13.6, 3.5, .14, 30]]){ const m = new THREE.Mesh(new THREE.BoxGeometry(w, .13, d), kerb); m.position.set(x, .065, z); scene.add(m); }
  // --- distant skyline ring (hides the world edge)
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(78, 78, 46, 48, 1, true), new THREE.MeshBasicMaterial({ map: T.skylineTexture(), color: '#141c33', side: THREE.BackSide, transparent: true, alphaTest: .5, fog: true }));
  sk.position.y = 22; scene.add(sk); ctx.skyline = sk.material;
  // --- Upper-Lusatian Christmas pyramid
  const py = new THREE.Group(); py.position.set(-1.6, 0, 12.5);
  const wood = new THREE.MeshStandardMaterial({ map: ctx.woodLight, color: '#d8a868', roughness: .7 }), red = mat('#b5121b', { roughness: .6 }), gold = mat('#e6bd58', { metalness: .8, roughness: .3 });
  cyl(1.35, 1.45, .45, new THREE.MeshStandardMaterial({ map: ctx.woodDark }), 8, 0, .22, 0, py);
  cyl(1.2, 1.2, .08, red, 8, 0, .47, 0, py);
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + Math.PI / 4; cyl(.06, .06, 3.9, wood, 6, Math.cos(a) * 1.05, 2.45, Math.sin(a) * 1.05, py); }
  cyl(.07, .07, 4.2, gold, 6, 0, 2.6, 0, py);
  const rot = [];
  for (let k = 0; k < 3; k++){
    const y = .95 + k * 1.15, r = 1.05 - k * .1, tier = new THREE.Group(); tier.position.y = y; py.add(tier); rot.push([tier, k % 2 ? -1 : 1]);
    cyl(r, r, .06, wood, 12, 0, 0, 0, tier); cyl(r * 1.02, r * 1.02, .03, red, 12, 0, .04, 0, tier);
    for (let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.cos(a) * r * .72, .05, Math.sin(a) * r * .72); f.rotation.y = -a + Math.PI / 2;
      const col = ['#b5121b', '#2a6a3a', '#2a4a8a', '#d8a838', '#7a3a8a'][(i + k) % 5];
      const bd = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 8), mat(col)); bd.position.y = .17; f.add(bd);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), mat('#f1cfb0')); hd.position.y = .36; f.add(hd);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(.05, .12, 6), mat(col)); hat.position.y = .44; f.add(hat); tier.add(f); }
    for (let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * r * 1.02 + py.position.x, y + .11, Math.sin(a) * r * 1.02 + py.position.z), .035, '#ffe3a0', .2); }
    mergeLocal(tier); tier.userData.dynamic = true;
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, .9, 8), red); roof.position.y = 4.3; roof.castShadow = true; py.add(roof);
  const snowc = new THREE.Mesh(new THREE.ConeGeometry(1.12, .35, 8), mat('#f2f6fb', { roughness: 1 })); snowc.position.y = 4.58; py.add(snowc);
  const rotor = new THREE.Group(); rotor.position.y = 4.95; rotor.userData.dynamic = true; py.add(rotor);
  for (let i = 0; i < 4; i++){ const bl = new THREE.Mesh(new THREE.BoxGeometry(.9, .02, .16), wood); bl.position.x = .45; bl.rotation.x = .5; const h = new THREE.Group(); h.rotation.y = i * Math.PI / 2; h.add(bl); rotor.add(h); }
  const stp = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(3), toneMapped: false })); stp.position.y = 5.2; py.add(stp);
  for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * 1.18 + py.position.x, 3.85, Math.sin(a) * 1.18 + py.position.z), .04, '#ffe3a0', .2); }
  scene.add(py); ctx.solids.push({ x: py.position.x, z: py.position.z, r: 1.4 }); ctx.colliders.push({ x: py.position.x, z: py.position.z, r: 1.8 });
  ctx.animated.push(t => { rot.forEach(([tr, d], i) => tr.rotation.y = t * .35 * d * (1 + i * .15)); rotor.rotation.y = t * 1.8; });
  const pg = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); pg.scale.set(7, 7, 1); pg.position.set(py.position.x, 2.4, py.position.z); scene.add(pg); ctx.glowSprites?.push({ s: pg, night: .5, day: 0 });
  // --- benches
  const benchM = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#9a6a44', roughness: .8 }), iron = ironMat();
  for (const [x, z, ry] of [[11.2, 13.4, Math.PI / 2], [-6.5, 13.4, 0], [3.2, 7.4, Math.PI], [-12.4, 1.5, -Math.PI / 2]]){
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry;
    const BP = modelPart('props', 'Bench');   // v10.15: Blender bench with cast-iron sides
    if (BP) b.add(swapMats(BP, { Wood: benchM, Iron: iron }));
    else { box(1.6, .06, .42, benchM, 0, .46, 0, b); box(1.6, .38, .05, benchM, 0, .75, -.2, b);
    for (const dx of [-.7, .7]) box(.06, .46, .4, iron, dx, .23, 0, b); }
    scene.add(b); ctx.solids.push({ x, z, r: .6 });
  }
  // --- fire barrels with glow
  for (const [x, z] of [[-4.5, 7.8], [8.3, 9.2]]){
    const brT = T.photo('barrel', [2, 1]); const bm = brT ? new THREE.MeshStandardMaterial({ map: brT, color: '#d0c8c0', metalness: .35, roughness: .75 }) : mat('#3a2a22', { metalness: .4, roughness: .7 }); const BR = modelPart('props', 'Barrel');   // v10.15: Blender fire drum with hoops, glowing holes and a grate
    if (BR){ BR.position.set(x, 0, z); BR.traverse(o => { if (o.isMesh && o.material.name === 'Ember'){ o.material.emissiveIntensity = 3; o.material.toneMapped = false; o.material.side = THREE.DoubleSide; } }); scene.add(swapMats(BR, { Drum: bm })); }
    else { cyl(.36, .32, .85, bm, 14, x, .42, z, scene);
    for (const yy of [.2, .65]) cyl(.37, .37, .04, mat('#1b1d22', { metalness: .7 }), 14, x, yy, z, scene); }
    const fl = flame(ctx, .62, .95); fl.position.set(x, 1.2, z); scene.add(fl);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, color: '#ff8a40', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); gl.scale.set(4, 4, 1); gl.position.set(x, 1.2, z); scene.add(gl); ctx.glowSprites?.push({ s: gl, night: .8, day: .15 });
    ctx.animated.push((t, dt) => { gl.scale.setScalar(4 + Math.sin(t * 7 + x) * .16 + Math.sin(t * 11.3 + z) * .1); FX.sparks(dt, x, 1.15, z, 5); FX.steam(dt, x, 1.6, z, { n: 1.5, c: .35, a: .12, s1: .5, v: 2.4 }); });
    ctx.solids.push({ x, z, r: .45 }); ctx.colliders.push({ x, z, r: .9 });
  }
  // --- lit fir trees in front of the north buildings and at the corners
  for (const [x, z, h] of [[-12.5, -9.6, 4.2], [-9.2, -9.8, 3.4], [-0.5, -9.8, 3.8], [7.8, -9.9, 3.4], [12.2, -9.6, 4.4], [-12.8, 17.3, 3.6], [12.5, 17.3, 3.8], [-6.4, 17.6, 3]]){
    const f = smallFir(h); f.position.set(x, 0, z); scene.add(f); ctx.solids.push({ x, z, r: h * .34 + .05 }); ctx.colliders.push({ x, z, r: h * .34 + .4 });
    for (let i = 0; i < 22; i++){ const y = .5 + i / 22 * (h - .8), r = (1 - y / h) * h * .17 + .08, a = i * 2.4; ctx.bulbs.add(new THREE.Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r), .032, ['#ffd890', '#ff6a5a', '#8ad0ff', '#ffe9a0'][i % 4], .35); }
  }
  // --- snow drifts + puddles (decals, merged by mergeStatic)
  { const sm = new THREE.MeshStandardMaterial({ map: T.snowPatchTexture(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pm = new THREE.MeshStandardMaterial({ map: T.puddleTexture(), transparent: true, depthWrite: false, roughness: .05, metalness: .4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const spots = []; for (let i = 0; i < 34; i++) spots.push([-16 + R() * 32, 20 * R() - 10 + (R() < .5 ? 0 : 12)]); for (let i = 0; i < 14; i++) spots.push([-9 + R() * 18, -9.2 + R() * .8]); for (let i = 0; i < 12; i++) spots.push([(R() < .5 ? -1 : 1) * (4.2 + R() * 1.4), -1.8 + R() * 3.6]);
    spots.forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + R() * 2, 1.4 + R() * 1.6), sm); m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6; m.position.set(x, .014, z); m.receiveShadow = true; scene.add(m); });
    for (let i = 0; i < 12; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + R() * 1.6, 1.2 + R() * 1.6), pm); m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6; m.position.set(-10 + R() * 20, .02, 2 + R() * 14); scene.add(m); } }
  // --- striped awnings + snow caps on the market huts
  const aw = new THREE.MeshStandardMaterial({ map: T.awningPhoto([2, .4]) || T.stripeTexture('#c8202f', '#f6f0e4', 10), roughness: .9, side: THREE.DoubleSide });
  const cv = T.canvasPhoto([3, 1]); const aw2 = cv ? new THREE.MeshStandardMaterial({ map: cv, roughness: .9, side: THREE.DoubleSide }) : aw; let hi = 0;
  if (ctx.huts) ctx.animated.push((t, dt) => { const h = ctx.huts[Math.floor(Math.random() * ctx.huts.length)]; if (h) FX.steam(dt, h.x + Math.sin(h.ry) * 1.15 + (Math.random() - .5) * 1.4 * Math.cos(h.ry), 1.35, h.z + Math.cos(h.ry) * 1.15 - (Math.random() - .5) * 1.4 * Math.sin(h.ry), { n: 9, r: .1, s1: .4, a: .1 }); });   // steam from the punch and food
  for (const h of ctx.huts || []){
    const w = h.w || 3.6, a = new THREE.Mesh(new THREE.PlaneGeometry(w + .2, .75), hi++ % 3 === 1 ? aw2 : aw); a.position.set(0, 2.02, 1.55); a.rotation.x = -.62; const g = new THREE.Group(); g.add(a);
    g.position.set(h.x, 0, h.z); g.rotation.y = h.ry; scene.add(g);
  }
}
