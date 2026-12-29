// v11: shared PBR materials for the Blender models, image-based reflections and soft contact shadows
import * as THREE from 'three';
import * as T from './textures.js';

// ---------- reflections: two tiny HDR scenes baked once into prefiltered cube maps ----------
export const ENV = { inside: null, square: null };
export function initEnv(renderer){
  const pm = new THREE.PMREMGenerator(renderer), C = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false });
  const wall = (s, c, k, x, y, z, rx = 0, ry = 0, w = 10, h = 6) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), C(c, k)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); return m; };
  { const s = new THREE.Scene();                                     // inside the stall: warm walls, lamps above, the night square in front
    wall(s, '#e8e2d6', .55, 0, .4, -2.2); wall(s, '#d8854a', .42, 0, 2.6, -2.1, 0, 0, 10, 2.4); wall(s, '#c8703a', .34, -5, 1, 0, 0, Math.PI / 2, 6); wall(s, '#c8703a', .34, 5, 1, 0, 0, Math.PI / 2, 6);
    wall(s, '#5a3a26', .3, 0, 3, 0, Math.PI / 2, 0, 12, 6); wall(s, '#4a4744', .22, 0, -2.4, 0, Math.PI / 2, 0, 12, 6); wall(s, '#26304c', .55, 0, 1, 4); wall(s, '#3a2418', .4, 0, -1.6, 3.4, 0, 0, 12, 2);
    for (const x of [-3, -1, 1, 3]){ const b = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), C('#ffd6a0', 26)); b.position.set(x, 2.5, .2); s.add(b); }
    wall(s, '#ffe2bc', 3.2, 0, 2.92, 0, Math.PI / 2, 0, 5, .5);
    for (let i = 0; i < 16; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), C(i % 4 ? '#ffc880' : '#ff9060', 9)); b.position.set(-4 + i * .53, .9 + Math.sin(i * 2.3) * .7, 3.8); s.add(b); }
    ENV.inside = pm.fromScene(s, .015).texture; }
  { const s = new THREE.Scene();                                     // the square: blue dusk above, warm stalls all around, dark wet ground
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; void main(){ float y = p.y; vec3 c = mix(vec3(.10,.13,.22), vec3(.20,.27,.46), smoothstep(0., .9, y)); c = mix(c, vec3(.07,.06,.06), smoothstep(.02, -.12, y)); c += vec3(.55,.28,.10) * exp(-pow((y - .03) * 9., 2.)) * (.35 + .35 * sin(atan(p.x, p.z) * 9.)); gl_FragColor = vec4(c, 1.); }' })); s.add(dome);
    for (let i = 0; i < 26; i++){ const a = i / 26 * 6.28, b = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), C('#ffcf90', 14)); b.position.set(Math.cos(a) * 12, 2 + (i % 3) * 1.8, Math.sin(a) * 12); s.add(b); }
    ENV.square = pm.fromScene(s, .02).texture; }
  pm.dispose();
}

const cache = {}, tx = (n, r) => T.photo(n, [r, r]);
const DEF = {
  Steel:        { c: '#dfe2e6', m: .92, r: .3, t: ['brushed', 3], e: 1 },
  SteelDark:    { c: '#8d9299', m: .9, r: .42, t: ['brushed', 3], e: .9 },
  Chrome:       { c: '#f0f2f4', m: 1, r: .12, e: 1.15 },
  Brass:        { c: '#c99c4c', m: 1, r: .26, e: 1 },
  Iron:         { c: '#2b2b2e', m: .55, r: .46, e: .8 },
  VatInside:    { c: '#56575b', m: .85, r: .42, e: .7 },
  BlackPlastic: { c: '#17181b', m: 0, r: .42, e: .7 },
  Rubber:       { c: '#121213', m: 0, r: .92 },
  Panel:        { c: '#1d1f24', m: .35, r: .36, e: .8 },
  Red:          { c: '#a81c28', m: 0, r: .4, e: .6 },
  Green:        { c: '#2c6e44', m: 0, r: .5, e: .4 },
  Orange:       { c: '#e88a2c', m: 0, r: .5 },
  Cream:        { c: '#f0e6d0', m: 0, r: .5 },
  White:        { c: '#f2f0ea', m: 0, r: .42, e: .5 },
  Kraft:        { c: '#d9b07a', m: 0, r: .9, t: ['cardboard', 5] },
  Paper:        { c: '#f6f0e2', m: 0, r: .85 },
  Wood:         { c: '#c08a58', m: 0, r: .55, t: ['grain', 1], e: .45 },
  Glass:        { c: '#e8f4f6', m: .1, r: .04, o: .13, e: 1.4 },
  Choco:        { c: '#3a190b', m: 0, r: .18, e: 1 },
  Batter:       { c: '#f0d594', m: 0, r: .4, e: .4 },
  Sugar:        { c: '#e8d3ae', m: 0, r: .95 },
  Ceramic:      { c: '#a81a26', m: 0, r: .16, e: .9 },
  CeramicIn:    { c: '#f4eee2', m: 0, r: .2, e: .8 },
  Glow:         { c: '#ffd9a0', glow: 2.6 },
  // square (square.glb, nature.glb)
  Needles:      { c: '#a3c49c', m: 0, r: .85, t: ['spruce', 1.5], s: 1 },
  NeedlesDark:  { c: '#7ba07c', m: 0, r: .9, t: ['spruce', 1.5], s: 1 },
  Bark:         { c: '#8a7c70', m: 0, r: .95, t: ['bark', 1] },
  Stone:        { c: '#b9b2a6', m: 0, r: .8, t: ['stone', .55], e: .4, out: 1 },
  StoneLight:   { c: '#cfc9bc', m: 0, r: .78, t: ['stone', .7], e: .4, out: 1 },
  IceSolid:     { c: '#a9c4d6', m: .1, r: .1, t: ['ice', .7], e: 1.2, out: 1 },
  Gold:         { c: '#d8a94e', m: .95, r: .28, e: 1.1, out: 1 },
  Copper:       { c: '#c87a4c', m: .95, r: .27, e: 1.1 },
  CopperGreen:  { c: '#4c7c6a', m: .35, r: .5, e: .6, out: 1 },
  PyrWood:      { c: '#c08c56', m: 0, r: .6, t: ['grain', 1.6], e: .35 },
  PaintRed:     { c: '#93202a', m: 0, r: .4, e: .5 },
  PaintGreen:   { c: '#2f5e40', m: 0, r: .42, e: .5 },
  PaintBlue:    { c: '#2c4470', m: 0, r: .42, e: .5 },
  PaintPine:    { c: '#2c5a38', m: 0, r: .6 },
  PaintBlack2:  { c: '#23242a', m: 0, r: .4, e: .5 },
  CreamP:       { c: '#e8dfc8', m: 0, r: .5 },
  Black:        { c: '#151518', m: 0, r: .45, e: .4 },
  Skin:         { c: '#e0b48e', m: 0, r: .55 },
  Hair:         { c: '#9a7a48', m: 0, r: .7 },
  Wax:          { c: '#f0e6cf', m: 0, r: .5, em: ['#ffb060', .25] },
  Flame:        { c: '#ffb85a', glow: 3 },
  Lamp:         { c: '#ffd080', glow: 1.6 },
  StarGlow:     { c: '#ffd27a', glow: 1.7 },
  ShingleRed:   { c: '#8c4a38', m: 0, r: .75, t: ['roof', 2.5], e: .3, out: 1 },
  Wicker:       { c: '#a87c48', m: 0, r: .8 },
  MugRed:       { c: '#9c1d28', m: 0, r: .18, e: .9 },
  MugBlue:      { c: '#2a4270', m: 0, r: .18, e: .9 },
  MugGreen:     { c: '#28543c', m: 0, r: .18, e: .9 },
  Wine:         { c: '#3c0810', m: 0, r: .08, e: 1 },
  Coal:         { c: '#ff5a1e', glow: .7 },
  Sausage:      { c: '#8a4422', m: 0, r: .3, e: .5 },
  Bread:        { c: '#c98e4c', m: 0, r: .65, t: ['dough', 4] },
  Mustard:      { c: '#c99a20', m: 0, r: .35, e: .4 },
  Ginger:       { c: '#7c4522', m: 0, r: .7, t: ['dough', 5] },
  Crepe:        { c: '#dcab62', m: 0, r: .6, t: ['dough', 5] },
  Cheese:       { c: '#e8c468', m: 0, r: .45, e: .3 },
  Cheese2:      { c: '#efdfae', m: 0, r: .5, e: .3 },
  Rind:         { c: '#b9852f', m: 0, r: .55 },
  RindRed:      { c: '#8c1c22', m: 0, r: .3, e: .5 },
  RindDark:     { c: '#3a2a20', m: 0, r: .6 },
  Grapes:       { c: '#3a1c3c', m: 0, r: .25, e: .6 },
  Chalk:        { c: '#22262a', m: 0, r: .8 },
  WindowDark:   { c: '#1a2236', m: .3, r: .1, e: 1.2, out: 1 },
  WindowLit:    { c: '#ffb060', glow: 1.2 },
  Ribbon:       { c: '#dcb45c', m: .6, r: .3, e: .8, out: 1 },
  Brick:        { c: '#7a5446', m: 0, r: .9, t: ['stone', 1.5] },
  SlatWood:     { c: '#a8744c', m: 0, r: .6, t: ['grain', 1], e: .5, out: 1 },
  CastIron:     { c: '#26282a', m: .5, r: .48, e: .8, out: 1 },
  TableWood:    { c: '#b98a62', m: 0, r: .5, t: ['grain', 1.2], e: .6, out: 1 },
  Drum:         { c: '#b0a49a', m: .45, r: .62, t: ['barrel', 1], e: .6, out: 1 },
  Rust:         { c: '#4a2c1c', m: .3, r: .8 },
  Charred:      { c: '#17120f', m: 0, r: .95, em: ['#ff4a10', .06] },
  Ember:        { c: '#ff5a18', glow: 2.2 },
  Bronze:       { c: '#5d8573', m: .55, r: .45, e: 1, out: 1 },
  Trim:         { c: '#e8e0d0', m: 0, r: .8 },
  // stall fittings (shop.glb)
  Timber:       { c: '#84684c', m: 0, r: .62, t: ['grain', 1], e: .5 },
  TimberDark:   { c: '#74573f', m: 0, r: .58, t: ['grain', 1.3], e: .5 },
  CounterWood:  { c: '#8c7050', m: 0, r: .5, t: ['grain', 1.7], e: .7 },
  SteelTop:     { c: '#d3d6da', m: .9, r: .33, t: ['brushed', 2], e: 1 },
  GreenTin:     { c: '#23563a', m: .1, r: .35, e: .6 },
  GreenEnamel:  { c: '#1c4a34', m: .1, r: .22, e: 1 },
  Nougat:       { c: '#6e3d1d', m: 0, r: .4, e: .4 },
  Caramel:      { c: '#a8581a', m: 0, r: .12, e: .8 },
  Vanilla:      { c: '#e8cf98', m: 0, r: .14, e: .8 },
  Jam:          { c: '#8c1020', m: 0, r: .15, e: .8 },
  Nuts:         { c: '#9a6232', m: 0, r: .7, t: ['dough', 9] },
  Linen:        { c: '#cdbb98', m: 0, r: .95, t: ['linenG', 5] },
  Linen2:       { c: '#ece6d8', m: 0, r: .95, t: ['linenG', 5] },
  Twine:        { c: '#9a7a4c', m: 0, r: .9 },
  Tape:         { c: '#c9a674', m: 0, r: .3, e: .4 },
  WarmGlass:    { c: '#ffb566', glow: .9 },
  Snow:         { c: '#e9eef6', m: 0, r: .9, t: ['snow', 1] },
  Pine:         { c: '#2b5238', m: 0, r: .85, s: 1 },
  PineLight:    { c: '#47754c', m: 0, r: .85, s: 1 },
  BaubleRed:    { c: '#b3121d', m: .75, r: .16, e: 1.3 },
  BaubleWine:   { c: '#6e0c18', m: .8, r: .28, e: 1.2 },
  BaubleGold:   { c: '#d8a440', m: .95, r: .2, e: 1.2 },
  BaubleGold2:  { c: '#e8c480', m: .9, r: .36, e: 1.1 },
  CoinCopper:   { c: '#b87444', m: .95, r: .35, e: 1 },
  NoteBlue:     { c: '#6a88b4', m: 0, r: .85 },
};
export function addMats(o){ Object.assign(DEF, o); }
const make = (n, vc) => { const d = DEF[n]; if (!d) return null; const k = n + (vc ? '|v' : ''); if (cache[k]) return cache[k]; let m;
  if (d.make) m = d.make();
  else if (d.glow) m = new THREE.MeshStandardMaterial({ color: '#000000', emissive: d.c, emissiveIntensity: d.glow, toneMapped: false });
  else { m = new THREE.MeshStandardMaterial({ color: d.c, metalness: d.m, roughness: d.r });
    if (d.t){ m.map = d.tex ?? tx(d.t[0], d.t[1]); }
    if (d.o){ m.transparent = true; m.opacity = d.o; m.depthWrite = false; m.side = THREE.DoubleSide; }
    if (d.em){ m.emissive = new THREE.Color(d.em[0]); m.emissiveIntensity = d.em[1]; if (d.em[2]) m.emissiveMap = m.map; }
    if (d.s) m.side = THREE.DoubleSide; if (d.bump && m.map){ m.bumpMap = m.map; m.bumpScale = d.bump; } }
  if (d.e){ m.envMap = d.out ? ENV.square : ENV.inside; m.envMapIntensity = d.e; m.userData.envI = d.e; m.userData.envOut = !!d.out; }
  if (vc) m.vertexColors = true; m.name = n; return (cache[k] = m); };
// goods in the huts and the pyramid stand in warm lamp / candle light: a cheap extra light term in the shader instead of real lamps
const uWarm = { value: 1 }; export const setWarm = v => { uWarm.value = v; };
export function warm(root, k = 1){ root.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const b = o.material, id = 'w' + k + b.uuid; o.material = cache[id] ??= (() => { const m = b.clone(); m.userData = { ...b.userData, warm: k }; m.onBeforeCompile = warmShader(k); m.customProgramCacheKey = () => 'warm' + k; return m; })(); }); return root; }
const warmFn = {}; export const warmShader = k => warmFn[k] ??= sh => { sh.uniforms.uWarm = uWarm; sh.fragmentShader = 'uniform float uWarm;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 wu = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), wv = normalize(vViewPosition); totalEmissiveRadiance += diffuseColor.rgb * (1. - .85 * metalnessFactor) * vec3(1., .66, .36) * uWarm * ${k.toFixed(2)} * (.3 + .55 * max(0., dot(normal, wu)) + .35 * max(0., dot(normal, wv))); }`); };
export const PM = n => make(n, false);                               // for geometry made in JS (no baked shading)
export const sauceMat = c => cache['s' + c] ??= (() => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .16, envMap: ENV.inside, envMapIntensity: 1 }); m.userData.envI = 1; return m; })();
// give a cloned Blender model the shared materials (the baked ambient occlusion stays in the vertex colours)
export function dress(root, over = {}){
  root.traverse(o => { if (!o.isMesh) return; const vc = !!o.geometry.attributes.color, n = o.material.name.replace(/\.\d+$/, ''); const m = over[n] || make(n, vc); if (m){ o.material = m; if (m.transparent) o.renderOrder = 2; } o.castShadow = o.receiveShadow = true; });
  return root;
}

// ---------- contact shadows: one soft dark patch under everything that stands on something ----------
let _cs = null;
function contactMat(){ if (_cs) return _cs; const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const u = Math.abs(x / (N - 1) * 2 - 1), v = Math.abs(y / (N - 1) * 2 - 1), f = q => 1 - THREE.MathUtils.smoothstep(q, .55, 1), a = f(u) * f(v); im.data[(y * N + x) * 4 + 3] = a * 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c);
  _cs = new THREE.MeshBasicMaterial({ map: t, color: '#000000', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }); return _cs; }
export function contact(parent, x, y, z, w, d, ry = 0, grow = 1.35){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * grow + .02, d * grow + .02), contactMat()); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y + .0012, z); m.renderOrder = 1; m.userData.fx = true; parent.add(m); return m; }
