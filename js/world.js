// Görlitz – Untermarkt Christmas market environment
import { makeSky } from './sky.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FX } from './fx.js';
import * as T from './textures.js';
import { model, modelPart, swapMats, MODELS } from './models.js';
import { dress, contact, PM, warm, warmShader, ENV } from './mats.js';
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
    { const pts = []; for (let i = 0; i <= 24; i++){ const p = new THREE.Vector3().lerpVectors(a, b, i / 24); p.y += r * .85 - Math.sin(i / 24 * Math.PI) * sag; pts.push(p); }   // the cable the bulbs hang on
      const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r > .05 ? .011 : .006, 4), this.wire ??= new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .7 })); w.castShadow = false; this.mesh.parent.add(w); }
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
  m.depthWrite, m.depthTest, m.normalMap?.uuid, m.bumpMap?.uuid, m.bumpScale, m.roughnessMap?.uuid, m.metalnessMap?.uuid, m.alphaMap?.uuid, m.aoMap?.uuid, m.fog, m.blending, m.flatShading, m.envMap?.uuid, m.polygonOffset, m.polygonOffsetFactor, m.wireframe, m.envMapIntensity].join('|');
// v10.50.4: plain opaque materials share one shader material per texture – roughness, metalness, reflection strength and warm light travel with the vertices (aP)
const foldable = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.emissiveMap && m.emissive.getHex() === 0 && !m.bumpMap && !m.normalMap && !m.roughnessMap && !m.metalnessMap && !m.alphaMap && !m.aoMap && !m.alphaTest && !m.flatShading && !m.wireframe && !m.polygonOffset && m.depthWrite && m.toneMapped;
const FOLD = new Map();
function foldMat(m){ const w = m.userData.warm ? 1 : 0, k = ['P', m.map?.uuid, m.envMap?.uuid, m.side, m.fog, w].join('|'); if (!FOLD.has(k)){
  const c = new THREE.MeshStandardMaterial({ map: m.map, envMap: m.envMap, envMapIntensity: 1, side: m.side, fog: m.fog, vertexColors: true, color: '#ffffff', roughness: 1, metalness: 1 }); c.name = 'fold'; const own = w ? warmShader(1) : null;
  c.onBeforeCompile = sh => { own?.(sh); sh.vertexShader = 'attribute vec4 aP; varying vec4 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = aP;');
    sh.fragmentShader = 'varying vec4 vP;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vP.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;')
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('* envMapIntensity', '* envMapIntensity * vP.z')).replace('uWarm * 1.00', 'uWarm * vP.w'); };
  c.customProgramCacheKey = () => 'fold' + w; FOLD.set(k, c); } return [k, FOLD.get(k)]; }
const seq = n => { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; return new THREE.BufferAttribute(a, 1); };
// keep position / normal / uv and (as plain rgb floats) the baked vertex shading, so that everything can be merged together
const cleanAttrs = g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
  for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]){ const at = g.attributes[a]; if (!at || (at.itemSize === k && at.array instanceof Float32Array && !at.isInterleavedBufferAttribute)) continue; const f = new Float32Array(at.count * k); for (let i = 0; i < at.count; i++) for (let j = 0; j < k; j++) f[i * k + j] = at.getComponent(i, j); g.setAttribute(a, new THREE.BufferAttribute(f, k)); } };
export function mergeStatic(root, keep = new Set()){
  root.updateMatrixWorld(true);
  const groups = new Map(), remove = [];
  const bakeable = m => !keep.has(m) && m.color && !m.isShaderMaterial && (m.userData.warm || m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) && !m.userData.noBake;
  const put = (m, cast, g) => {
    let k, mm = m;
    if (!g.index) g.setIndex(seq(g.attributes.position.count));   // v10.28 perf: merged meshes stay indexed (shared vertices are shaded once, not 3×)
    if (bakeable(m)){
      const fold = foldable(m); if (fold) [k, mm] = foldMat(m); else {
      k = 'B' + matKey(m) + (m.userData.warm || ''); if (!BAKED.has(k)){ const c = m.clone(); if (m.userData.warm){ c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } c.color.set('#ffffff'); c.vertexColors = true; if (c.roughness != null){ c.roughness = qR(c.roughness); c.metalness = qM(c.metalness); } BAKED.set(k, c); } mm = BAKED.get(k); }
      const n = g.attributes.position.count, ca = new Float32Array(n * 3), vc = m.vertexColors && g.attributes.color;   // v11: baked shading from Blender (vertex colours) is kept and multiplied in
      for (let i = 0; i < n; i++){ ca[i * 3] = m.color.r * (vc ? vc.getX(i) : 1); ca[i * 3 + 1] = m.color.g * (vc ? vc.getY(i) : 1); ca[i * 3 + 2] = m.color.b * (vc ? vc.getZ(i) : 1); }
      g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
      if (fold){ const pa = new Float32Array(n * 4); for (let i = 0; i < n; i++){ pa[i * 4] = m.roughness; pa[i * 4 + 1] = m.metalness; pa[i * 4 + 2] = m.envMapIntensity; pa[i * 4 + 3] = m.userData.warm || 0; } g.setAttribute('aP', new THREE.BufferAttribute(pa, 4)); }
    } else { k = m.uuid; if (!m.vertexColors) g.deleteAttribute('color'); }
    k += cast ? 's' : '';
    if (!groups.has(k)) groups.set(k, { mat: mm, cast, geos: [] }); groups.get(k).geos.push(g); };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return;
    const multi = Array.isArray(o.material);
    if (multi ? !o.geometry.groups.length || o.material.some(m => !m.visible) : !o.material.visible) return;
    for (let p = o; p; p = p.parent) if (p.userData.dynamic || p.userData.station || p.userData.char) return;
    const multi_ = multi && o.geometry.index;
    let g = multi_ ? o.geometry.toNonIndexed() : o.geometry.clone();
    cleanAttrs(g);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (multi){   // v7.3: split multi-material meshes (building bodies: 6 draw calls each) per material group
      for (const gr of o.geometry.groups){ const sub = new THREE.BufferGeometry(), end = Math.min(gr.start + gr.count, g.attributes.position.count);
        for (const a of ['position', 'normal', 'uv', 'color']){ const at = g.attributes[a]; if (at) sub.setAttribute(a, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, end * at.itemSize), at.itemSize)); }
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
  obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), anim = new Set(Object.values(obj.userData.anim || {}).flatMap(v => Array.isArray(v) ? v : v && !v.isObject3D && v.children ? v.children : [v]).filter(v => v && v.isObject3D));
  const groups = new Map(), remove = [];
  obj.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    for (let p = o; p; p = p.parent){ if (anim.has(p) || p.userData.dynamic) return; if (p === obj) break; }
    const k = o.material.uuid; if (!groups.has(k)) groups.set(k, { mat: o.material, geos: [] });
    const g = o.geometry.clone();
    cleanAttrs(g);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.index) g.setIndex(seq(g.attributes.position.count));
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); groups.get(k).geos.push(g); remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  for (const { mat, geos } of groups.values()){ const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.userData.ml = true; if (mat.transparent) m.renderOrder = 2; obj.add(m); }
  // v7.3: also batch the rigid insides of every animated part (crank, basket, switch…) – the part still moves as one;
  // nested animated parts, hidden pieces and parts the game addresses child-by-child stay untouched
  for (const [key, v] of Object.entries(obj.userData.anim || {})){
    if (!v || !v.isObject3D || v.isMesh || ['roller', 'cones', 'spoons', 'knobs', 'cup', 'basket'].includes(key)) continue;
    v.updateMatrixWorld(true); const vi = v.matrixWorld.clone().invert(), gr = new Map();
    v.traverse(o => {
      if (o === v || !o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || anim.has(o) || !o.visible) return;
      for (let p = o.parent; p && p !== v; p = p.parent) if (anim.has(p) || !p.visible) return;
      if (!gr.has(o.material)) gr.set(o.material, []); gr.get(o.material).push(o);
    });
    for (const [mat, list] of gr){
      if (list.length < 2) continue;
      const geos = list.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        cleanAttrs(g);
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
    const put = (part, x, y, sx, sy, sxz = 1) => { const p = modelPart('facade', part); if (!p) return; swapMats(p, { Trim: tm, Stone: tm }); p.position.set(x, y, part === 'Band' ? Z - .015 : Z); p.scale.set(sx, sy, sxz); g.add(p); };
    for (const w of fac.lay.wins){ const sx = w.w / 1.25, sy = w.h / 1.9; put('WinFrame', w.x, w.y, sx, sy); put('WinSill', w.x, w.y, sx, sy); put(H0, w.x, w.y, sx, sy); }
    for (const dd of fac.lay.doors) put('Portal', dd.x, 0, dd.w / 1.1, dd.h / 2.4);
    for (const y of fac.lay.bands) put('Band', 0, y - .1, o.w + .1, 1);
    put('Cornice', 0, o.h - .45, o.w + .5, 1, 1.2);
  } else box(o.w + .3, .35, .5, mat(o.trim), 0, o.h - .1, d / 2, g);
  box(o.w + .1, .5, .2, mat('#5a5048'), 0, .25, d / 2 + .05, g); // plinth
  const roofH = o.roofH ?? 4.5;
  const roof = gableRoof(o.w, d, roofH, .35, ctx.roof || ctx.slate); roof.position.y = o.h; g.add(roof);
  // chimneys + dormers from Blender (tools/blender/square.py)
  for (let i = 0; i < 2; i++) part('square', 'Chimney', { x: (i ? 1 : -1) * o.w * .3, y: o.h + roofH * .75, z: -d * .15 }, g);
  const nd = o.dormers ?? 0;
  for (let i = 0; i < nd; i++){
    const lit = Math.random() < .55, wmat = lit ? new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ffa850', emissiveIntensity: 1.5 }) : PM('WindowDark');
    if (lit) ctx.glow?.push({ m: wmat, night: 1.5, day: .1 });
    part('square', 'Dormer', { x: (i - (nd - 1) / 2) * (o.w / nd), y: o.h + roofH * .28, z: d / 2 - roofH * .25 }, g, { Window: wmat, Trim: mat(o.trim), RoofTile: ctx.roof || ctx.slate });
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

// a named piece of a Blender file, dressed in the shared materials and placed
export function part(file, name, at = {}, parent = null, over = {}){ const m = modelPart(file, name); if (!m){ console.warn('model missing', file, name); return new THREE.Group(); }
  dress(m, over); m.position.set(at.x || 0, at.y || 0, at.z || 0); m.rotation.y = at.ry || 0; if (at.s) m.scale.setScalar(at.s); parent?.add(m); return m; }
// lights and ornaments sit on the nearest twig instead of hanging in the air
function twigs(root){ root.updateMatrixWorld(true); const pts = [], v = new THREE.Vector3(); root.traverse(o => { if (!o.isMesh || !/Needles/.test(o.userData.mn || '')) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2){ v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.y, v.z]); } });
  return (x, y, z) => { let b = null, d = 1e9; for (const q of pts){ const e = (q[0] - x) ** 2 + ((q[1] - y) * 1.3) ** 2 + (q[2] - z) ** 2; if (e < d){ d = e; b = q; } } return b ? new THREE.Vector3(...b) : new THREE.Vector3(x, y, z); }; }

function tower(ctx){
  // Rathaus tower (Untermarkt) – quoined shaft, clock, balustrade, octagonal lantern with a copper dome
  const g = new THREE.Group(), lit = new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ff9a40', emissiveIntensity: 1.2 }); ctx.glow?.push({ m: lit, night: 1.2, day: .08 });
  part('square', 'Tower', {}, g, { WindowLit: lit });
  const clock = new THREE.MeshStandardMaterial({ map: T.clockTexture(), emissive: '#ffffff', emissiveMap: T.clockTexture(), emissiveIntensity: .35 });
  for (let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.CircleGeometry(1.36, 48), clock); c.position.set(Math.sin(i * Math.PI / 2) * 2.021, 18, Math.cos(i * Math.PI / 2) * 2.021); c.rotation.y = i * Math.PI / 2; g.add(c); }
  return g;
}

function christmasTree(ctx, h = 13, off = new THREE.Vector3()){
  const g = new THREE.Group(), BT = part('nature', 'BigTree', { s: h / 13.5 }, g); BT.traverse(o => { if (o.isMesh) o.userData.mn = o.material.name; });
  const near = twigs(BT), giftT = T.photo('giftwrap', [1, 1]), gm = new THREE.MeshStandardMaterial({ color: giftT ? '#ffffff' : '#b5121b', map: giftT, roughness: .4, envMap: ENV.square, envMapIntensity: .6 });
  for (let i = 0; i < 230; i++){ const t = i / 230, y = 1.4 + t * (h - 2.4), r = (1 - (y - 1) / (h - 1)) ** .92 * h * .27 + .1, a = t * 40 + Math.random(); ctx.bulbs.add(near(Math.cos(a) * r, y, Math.sin(a) * r).add(off), .045, '#ffcf7a', .35); }
  for (let i = 0; i < 34; i++){ const y = 2 + Math.random() * (h - 5), r = (1 - (y - 1) / (h - 1)) ** .92 * h * .27, a = Math.random() * 6.28, p = near(Math.cos(a) * r, y, Math.sin(a) * r); part('square', 'Gift', { x: p.x, y: p.y - .3, z: p.z, ry: -a }, g, { Gift: gm }); }
  for (let i = 0; i < 90; i++){ const t = (i + .5) / 90, y = 1.5 + t * (h - 3), r = (1 - (y - 1) / (h - 1)) ** .92 * h * .27, a = i * 2.4, p = near(Math.cos(a) * r, y, Math.sin(a) * r), b = new THREE.Mesh(_ball ||= new THREE.SphereGeometry(1, 14, 10), PM(['BaubleRed', 'BaubleGold', 'BaubleWine', 'BaubleGold2'][i % 4])); b.scale.setScalar(.1 + (i % 3) * .025); b.position.copy(p); b.position.y -= .09; g.add(b); }
  const star = part('square', 'Topper', { y: h + .55 }, g, { StarGlow: new THREE.MeshStandardMaterial({ color: '#ffe9a0', emissive: '#ffcc55', emissiveIntensity: 3.2, toneMapped: false }) });
  star.userData.dynamic = true; ctx.animated.push(t => { star.rotation.y = Math.sin(t * .5) * .3; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glowSprite('255,220,140'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); glow.scale.set(3.4, 3.4, 1); glow.position.y = h + .55; g.add(glow); ctx.glowSprites?.push({ s: glow, night: .55, day: 0 });
  return g;
}
let _ball = null;

let _bark = null;
function barkMat(){ if (_bark) return _bark; const t = T.photo('bark', [2, 1]); _bark = t ? new THREE.MeshStandardMaterial({ map: t, color: '#b0a49a', roughness: .95 }) : mat('#4a3020'); return _bark; }
export function smallFir(h = 2.2){ const g = new THREE.Group(), F = part('nature', 'Fir', { s: h, ry: h * 7 }, g); F.traverse(o => { if (o.isMesh) o.userData.mn = o.material.name; }); g.userData.tree = F; return g; }

// Generic market hut (other vendors around the square)
let _hutShake = null, _hutDark = null;
function hutShake(ctx){ if (_hutShake) return _hutShake; const a = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#c49474', roughness: .8, envMap: ENV.square, envMapIntensity: .5, emissive: '#4a3020', emissiveMap: ctx.woodDark, emissiveIntensity: .45 }), b = a.clone(); b.color.set('#74503c'); return (_hutShake = [a, b]); }
function hutDark(ctx){ return _hutDark ||= new THREE.MeshStandardMaterial({ map: ctx.woodLight || ctx.woodDark, color: '#c08e6c', roughness: .8, envMap: ENV.square, envMapIntensity: .5, emissive: '#5a3826', emissiveMap: ctx.woodLight || ctx.woodDark, emissiveIntensity: .45 }); }
export function marketHut(ctx, o){
  const g = new THREE.Group();
  const w = o.w || 3.6, d = 2.4, h = 2.4;
  const wood = new THREE.MeshStandardMaterial({ map: o.light ? ctx.woodLight : ctx.woodDark, roughness: .85 });
  const HM = model('hut');   // v10.13: Blender hut – plank walls with battens, propped shutter, shake roof with snow + icicles, carved boards, garland
  if (HM){ HM.root.scale.x = w / 3.6; const shake = hutShake(ctx);
    const wE = wood.clone(); wE.map = ctx.woodLight || wE.map; wE.color.set('#c89a78'); wE.emissive = new THREE.Color('#7a4e34'); wE.emissiveMap = wE.map; wE.emissiveIntensity = .5;
    const swap = { Wood: wE, WoodDark: hutDark(ctx), Shingle: shake[0], ShingleDark: shake[1] };
    HM.root.traverse(m => { if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; const nm = ms.map(x => swap[x.name] || x); m.material = Array.isArray(m.material) ? nm : nm[0]; });
    if (!o.light) HM.root.getObjectByName('Garland')?.removeFromParent();   // the awning hangs there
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
  const inside = hp ? new THREE.MeshStandardMaterial({ map: hp, color: '#ffffff', emissive: '#ffffff', emissiveMap: hp, emissiveIntensity: .42, roughness: .9 })
    : new THREE.MeshStandardMaterial({ color: o.inner || '#f0a050', emissive: o.inner || '#f0a050', emissiveIntensity: .45 });
  box(w - .25, h - .2, .02, inside, 0, h / 2 + .1, -d / 2 + .042, g);
  if (!HM){ const roof = gableRoof(w, d, .9, .35, o.snowRoof ? mat('#e8eef8', { roughness: .9 }) : ctx.roof || ctx.slate); roof.position.y = h; g.add(roof); }
  if (o.light){ // pale hut (photo left) closed shutters
    box(w - .2, h - 1.1, .06, wood, 0, 1.7, d / 2 - .02, g);
  } else {
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(w * .7, .45), new THREE.MeshStandardMaterial({ map: T.labelTexture(o.label || 'Glühwein', '#3a1a0e', '#ffd27a', 512, 64, '700 40px Nunito, Georgia'), emissive: '#ffffff', emissiveMap: T.labelTexture(o.label || 'Glühwein', '#000', '#b08040', 512, 64, '700 40px Nunito, Georgia'), emissiveIntensity: 1 }));
    lbl.position.set(0, h + .55, d / 2 + .388); g.add(lbl); box(w * .72, .5, .05, PM('TimberDark'), 0, h + .55, d / 2 + .36, g); for (const x of [-.3, .3]) box(.05, .5, .05, PM('TimberDark'), w * x, h + .3, d / 2 + .344, g);
    const GD = { 'Glühwein': 'GDrink', 'Feuerzangenbowle': 'GDrink', 'Bratwurst': 'GGrill', 'Lebkuchen': 'GSweet', 'Pulsnitzer': 'GSweet', 'Langos': 'GFlat', 'Crêpes': 'GFlat', 'Kunsthandwerk': 'GCraft', 'Pyramide & Räuchermann': 'GCraft', 'Oberlausitzer Käse': 'GCheese' }[o.label];
    if (GD) warm(part('square', GD, { y: -.007 }, g), 1.1);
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
  part('square', 'Wreath', { y: 3.1 }, g);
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
  const bronzeT = T.photo('bronze', [1, 1]); const bronze = new THREE.MeshStandardMaterial({ color: bronzeT ? '#c8d0cc' : '#5d8573', map: bronzeT, metalness: .55, roughness: .45, envMap: ENV.square, envMapIntensity: 1 });          // verdigris bronze
  const gold = new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: .5, roughness: .4 });
  const snow = new THREE.MeshStandardMaterial({ color: '#f1f5fb', map: T.snowPhoto([2, 1]), roughness: .95 });
  const iceT = T.photo('ice', [1.5, 1.5]); const ice = new THREE.MeshStandardMaterial({ color: iceT ? '#e8f2fa' : '#cfe6f6', map: iceT, roughness: .12, metalness: .15, transparent: true, opacity: .8 });
  part('nature', 'Fountain', {}, g);
  const S = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; parent.add(me); return me; }, sph = new THREE.SphereGeometry(1, 14, 10);
  const NM = model('neptune');   // v10.16: Blender metaball Neptune + dolphins
  if (NM){ swapMats(NM.root, { Bronze: bronze, Gold: gold }); } part('nature', 'Dolphins', {}, g, { Bronze: bronze }); { }
  const f = new THREE.Group(); f.position.y = 4.1; g.add(f); if (NM){ const n = NM.get('Neptune'); n.position.set(0, 0, 0); f.add(n); }
  // snow on the shoulders, head and crossbar
  S(sph, snow, -.3, 1.64, 0, .12, .04, .11, f); S(sph, snow, 0, 1.92, -.03, .1, .035, .09, f); S(sph, snow, .6, 2.71, 0, .22, .03, .04, f);
  // string lights around the lower step and the basin rim (positions in world space come from ctx._tmpOff)
  for (let i = 0; i < 56; i++){ const a = i / 56 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * 2.8, .83, Math.sin(a) * 2.8).add(ctx._tmpOff || new THREE.Vector3()), .034, '#fff0c0', .2); }
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; ctx.bulbs.add(new THREE.Vector3(Math.cos(a) * 1.63, 2.66, Math.sin(a) * 1.63).add(ctx._tmpOff || new THREE.Vector3()), .035, '#ffe6a8', .2); }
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
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: cob.map, bumpMap: cob.bump, bumpScale: cob.photo ? 1.6 : 2.5, ...(cob.rough ? { roughnessMap: cob.rough } : {}), roughness: .62, metalness: .1, color: cob.photo ? '#a29a8e' : '#b0a898', envMap: ENV.square, envMapIntensity: .55 }));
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
  B({ w: 7, h: 12, d: 10, floors: 4, cols: 4, color: '#ddd6c6', trim: '#efe8da', windowStyle: 'arch', lit: .3, dormers: 2, seed: 15, shop: true, rustic: true }, -17.95, -15, 0);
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
  for (const [x, z, h] of [[4.6, -1.6, 2.6], [5.6, .6, 2.1], [-5, 3, 1.5], [6.8, -2.6, 3]]){ const f = smallFir(h); f.position.set(x, 0, z); scene.add(f); ctx.firs.push(f); ctx.solids.push({ x, z, r: h * .34 + .05 }); ctx.colliders.push({ x, z, r: h * .34 + .4 }); }

  // other vendors around the square (facing into the square)
  const huts = [
    { label: 'Glühwein', x: -9, z: 6, ry: Math.PI / 2, inner: '#e06a40' },
    { label: 'Bratwurst', x: -9, z: 11, ry: Math.PI / 2, inner: '#f0a050' },
    { label: 'Lebkuchen', x: -9, z: 16, ry: Math.PI / 2, inner: '#e89850' },
    { label: 'Langos', x: 12, z: 5, ry: -Math.PI / 2, inner: '#f0b060' },
    { label: 'Crêpes', x: 12, z: 10, ry: -Math.PI / 2, inner: '#f0c070' },
    { label: 'Kunsthandwerk', x: 12, z: 17.05, ry: -Math.PI / 2, inner: '#d8a060', w: 3.8 },
    { label: 'Pulsnitzer', x: -3.4, z: 17.65, ry: Math.PI, inner: '#f09850' },
    { label: 'Feuerzangenbowle', x: 1.4, z: 17.65, ry: Math.PI, inner: '#e07040', w: 3.6 },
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
  for (const [x, z] of [[-7.5, 3], [8, -3.5], [5.6, 18.6], [14.25, 7.5], [-14, -8.2], [14.2, 13.5], [-3, 14]]){ const l = lampPost(ctx); l.position.set(x, 0, z); scene.add(l); ctx.colliders.push({ x, z, r: .4 }); ctx.solids.push({ x, z, r: .25 }); }

  // light chains across the square (catenaries between facades)
  const chains = [
    [[-15, 9, -12], [15, 9, -10]], [[-18, 9, 0], [18, 9, 2]], [[-18, 9, 8], [18, 9, 10]], [[-18, 9, 16], [18, 9, 18]],
    [[-8, 9, -14], [-8, 9, 21]], [[8, 9, -14], [8, 9, 21]],
  ];
  for (const [a, b] of chains) ctx.bulbs.addCurve(new THREE.Vector3(...a), new THREE.Vector3(...b), 2.2, 70, .06, i => i % 3 ? '#ffd890' : '#fff4e0', .3);
  // Herrnhut stars hanging along the chains (Upper Lusatia tradition!)
  // lit paper: facets facing the eye let more of the bulb through
  const paper = (c, k) => { const m = new THREE.MeshStandardMaterial({ color: '#201208', emissive: c, emissiveIntensity: k, roughness: .8 }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= .3 + .9 * pow(abs(dot(normal, normalize(vViewPosition))), 1.4);'); }; m.customProgramCacheKey = () => 'paper'; return m; };
  const starMat = paper('#ffbe62', .95), redStar = paper('#e23a24', 1);
  const makeHerrnhut = m => { const g = new THREE.Group(); part('square', 'Star', { y: -1.35 }, g, { StarGlow: m }); return g; };   // the pivot is the hook on the cable
  const hs = [[6, 7.146, 1.33], [-8, 7.366, 8.56], [8, 7.366, 9.44], [0, 6.851, 17], [-8, 7.46, -5], [8, 7.46, -5], [0, 6.851, 9]];
  hs.forEach(([x, y, z], i) => { const s = makeHerrnhut(i % 3 === 1 ? redStar : starMat); s.userData.dynamic = true; s.position.set(x, y, z); scene.add(s); ctx.animated.push(t => { s.rotation.set(Math.sin(t * .9 + i * 2) * .05, i + Math.sin(t * .23 + i) * .5, Math.sin(t * .7 + i) * .06); });   // hangs and sways in the wind
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3 })); gl.scale.set(2.6, 2.6, 1); gl.position.set(x, y - 1.35, z); scene.add(gl); });

  // snow piles along facades
  const snowM = new THREE.MeshStandardMaterial({ color: '#e9eef6', map: T.snowPhoto([1, 1]), roughness: .95, vertexColors: true });
  for (let i = 0; i < 44; i++){ const side = i % 4, t = Math.random() * 34 - 17, p = side === 0 ? [t, -12.1, 0] : side === 1 ? [t, 19.35, Math.PI] : side === 2 ? [-15, t, Math.PI / 2] : [15, t, -Math.PI / 2]; if (side > 1 && (p[1] < -9 || p[1] > 18)) continue;
    const s = part('nature', 'Drift' + (i % 2), { x: p[0], z: p[1], ry: p[2] + (Math.random() - .5) * .3 }, scene, { Snow: snowM }); const k = .5 + Math.random() * .9; s.scale.set(k * 1.3, k * .8, k * .8); s.position.y = .085; }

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
  const PY = warm(part('square', 'Pyramid', {}, py), .5), rot = [0, 1, 2].map(i => PY.getObjectByName('Tier' + i)), rotor = PY.getObjectByName('Rotor');
  for (const o of [...rot, rotor]) if (o){ py.attach(o); o.userData.dynamic = true; mergeLocal(o); }
  contact(py, 0, .003, 0, 2.9, 2.9);
  for (let k = 0; k < 3; k++){ const R_ = [1.42, 1.132, .912][k] * Math.cos(Math.PI / 8), y = [.61, 1.755, 2.775][k]; for (let e = 0; e < 8; e++) for (let i = 0; i < 4; i++){ const a = e / 8 * Math.PI * 2, u = ((i + .5) / 4 - .5) * 2 * R_ * Math.tan(Math.PI / 8); ctx.bulbs.add(new THREE.Vector3(Math.sin(a) * R_ + Math.cos(a) * u + py.position.x, y, Math.cos(a) * R_ - Math.sin(a) * u + py.position.z), .02, '#ffe3a0', .2); } }
  scene.add(py); ctx.solids.push({ x: py.position.x, z: py.position.z, r: 1.4 }); ctx.colliders.push({ x: py.position.x, z: py.position.z, r: 1.8 });
  ctx.animated.push(t => { rot.forEach(tr => { if (tr) tr.rotation.y = t * .45; }); if (rotor) rotor.rotation.y = t * .45; });   // one shaft turns everything, as in a real pyramid
  const pg = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .07 })); pg.scale.set(4.6, 4.6, 1); pg.position.set(py.position.x, 2.5, py.position.z); scene.add(pg); ctx.glowSprites?.push({ s: pg, night: .07, day: 0 });
  // --- benches
  for (const [x, z, ry] of [[11.2, 13.4, Math.PI / 2], [-6.5, 13.4, 0], [3.2, 7.4, Math.PI], [-12.4, 1.5, -Math.PI / 2]]){
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry;
    part('square', 'Bench', {}, b);
    scene.add(b); contact(b, 0, .003, 0, 1.55, .5); ctx.solids.push({ x, z, r: .6 });
  }
  // --- fire barrels with glow
  for (const [x, z] of [[-4.5, 7.8], [8.3, 9.2]]){
    part('square', 'Barrel', { x, z }, scene); contact(scene, x, .003, z, .75, .75);
    const fl = flame(ctx, .62, .95); fl.position.set(x, 1.2, z); scene.add(fl);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex, color: '#ff9c50', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .2 })); gl.scale.set(1.5, 1.5, 1); gl.position.set(x, 1.4, z); scene.add(gl); ctx.glowSprites?.push({ s: gl, night: .2, day: .05 });
    ctx.animated.push((t, dt) => { gl.scale.setScalar(1.5 + Math.sin(t * 7 + x) * .08 + Math.sin(t * 11.3 + z) * .05); FX.sparks(dt, x, 1.15, z, 5); FX.steam(dt, x, 1.6, z, { n: 1.5, c: .35, a: .12, s1: .5, v: 2.4 }); });
    ctx.solids.push({ x, z, r: .45 }); ctx.colliders.push({ x, z, r: .9 });
  }
  // --- lit fir trees in front of the north buildings and at the corners
  for (const [x, z, h] of [[-12.5, -9.6, 4.2], [-8.4, -10.3, 3.4], [.9, -10.9, 3.2], [7.8, -9.9, 3.4], [9.9, -10.4, 2.6], [-12.8, 17.3, 3.6], [8.6, 18.1, 3.4], [-7.4, 18.2, 2.4]]){
    const f = smallFir(h); f.position.set(x, 0, z); scene.add(f); ctx.solids.push({ x, z, r: h * .34 + .05 }); ctx.colliders.push({ x, z, r: h * .34 + .4 });
    const near = (f.position.set(0, 0, 0), twigs(f)); f.position.set(x, 0, z);
    for (let i = 0; i < 40; i++){ const y = .35 + i / 40 * (h - .5), r = (1 - y / h) * h * .33 + .04, a = i * 2.4; ctx.bulbs.add(near(Math.cos(a) * r, y, Math.sin(a) * r).add(f.position), .03, ['#ffd890', '#ff6a5a', '#8ad0ff', '#ffe9a0'][i % 4], .35); }
  }
  // --- snow drifts + puddles (decals, merged by mergeStatic)
  { const sm = new THREE.MeshStandardMaterial({ map: T.snowPatchTexture(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pm = new THREE.MeshStandardMaterial({ map: T.puddleTexture(), transparent: true, depthWrite: false, roughness: .04, metalness: .5, envMap: ENV.square, envMapIntensity: 1.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const spots = []; for (let i = 0; i < 34; i++) spots.push([-16 + R() * 32, 20 * R() - 10 + (R() < .5 ? 0 : 12)]); for (let i = 0; i < 14; i++) spots.push([-9 + R() * 18, -9.2 + R() * .8]); for (let i = 0; i < 12; i++) spots.push([(R() < .5 ? -1 : 1) * (4.2 + R() * 1.4), -1.8 + R() * 3.6]);
    spots.forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + R() * 2, 1.4 + R() * 1.6), sm); m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6; m.position.set(x, .014, z); m.receiveShadow = true; scene.add(m); });
    for (let i = 0; i < 12; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + R() * 1.6, 1.2 + R() * 1.6), pm); m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6; m.position.set(-10 + R() * 20, .02, 2 + R() * 14); scene.add(m); } }
  // --- striped awnings (Blender): cloth with a scalloped hem on iron arms, above the counter so the goods stay visible
  const AW = [['#8e1f27', '#d9d0bd'], ['#2c5340', '#d9d0bd'], ['#8e1f27', '#cdb98c']].map(c => c.map(x => { const t = T.photo('canvas', [3, 3]); return new THREE.MeshStandardMaterial({ color: x, map: T.photo('linenG', [4, 4]), roughness: .92, envMap: ENV.square, envMapIntensity: .5 }); })); let hi = 0;
  if (ctx.huts) ctx.animated.push((t, dt) => { const h = ctx.huts[Math.floor(Math.random() * ctx.huts.length)]; if (h) FX.steam(dt, h.x + Math.sin(h.ry) * 1.15 + (Math.random() - .5) * 1.4 * Math.cos(h.ry), 1.35, h.z + Math.cos(h.ry) * 1.15 - (Math.random() - .5) * 1.4 * Math.sin(h.ry), { n: 9, r: .1, s1: .4, a: .1 }); });   // steam from the punch and food
  for (const h of ctx.huts || []){ const [a, b] = AW[hi++ % 3], m = part('square', 'Awning', { x: h.x, z: h.z, ry: h.ry }, scene, { AwnA: a, AwnB: b }); m.scale.x = (h.w || 3.6) / 3.6; m.traverse(o => { o.castShadow = false; }); }
}
