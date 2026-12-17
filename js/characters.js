// Characters v2 – stylised, smooth models built from merged vertex-coloured geometry.
// Each character = ~10 draw calls (body parts are merged per animated bone).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const E = (x = 0, y = 0, z = 0) => new THREE.Euler(x, y, z);

// ---------- geometry builder ----------
class Part {
  constructor(){ this.list = []; }
  add(geo, color, pos = V(), rot = E(), scl = V(1, 1, 1)){
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(rot), scl));
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++){ arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.list.push(g); return this;
  }
  mesh(mat){ const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = true; return m; }
}
const GEO = {
  sph: new THREE.SphereGeometry(1, 24, 16), sphLo: new THREE.SphereGeometry(1, 12, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18), cone: new THREE.ConeGeometry(1, 1, 16),
  cap: new THREE.CapsuleGeometry(1, 1, 8, 16), tor: new THREE.TorusGeometry(1, .28, 10, 28),
  box: new THREE.BoxGeometry(1, 1, 1), circ: new THREE.CircleGeometry(1, 20),
  dome: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5),
  dome6: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .62),
};
const taper = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------- palettes ----------
export const SKIN = ['#f9dcc8', '#f1c6a6', '#e3ae88', '#cf9368', '#b07650', '#8a5636', '#603c26', '#fde6d6'];
export const HAIRC = ['#17110d', '#2f1f14', '#4d311c', '#7a4e28', '#b5844a', '#e1c27f', '#9e2f23', '#cfcac2', '#6c6662', '#262632', '#e796bd', '#4f7fc8'];
export const COATC = ['#1f2a44', '#7a1e22', '#2e4a3a', '#c8a870', '#38383e', '#e8e0d0', '#5a3a6a', '#d86a28', '#204a7a', '#868686', '#b03a5a', '#262626', '#6a4a2a', '#d8b838', '#3a6a8a', '#8a2a3a'];
export const KNIT = ['#c8202f', '#f0e6d0', '#2a4a8a', '#3a7a4a', '#e0a020', '#6a3a8a', '#ff7a9a', '#202020', '#8ac8e0', '#e86a2a'];
export const HAIR_STYLES = ['short', 'buzz', 'spiky', 'curly', 'long', 'ponytail', 'bun', 'bob', 'mohawk', 'bald', 'braids', 'quiff', 'afro', 'pigtails', 'sidepart', 'mullet', 'wavy'];
export const HATS = ['none', 'none', 'none', 'beanie', 'pompom', 'ushanka', 'cap', 'earmuffs', 'santa', 'trilby', 'flatcap', 'headband'];
export const COATS = ['parka', 'long', 'puffer', 'peacoat', 'ski', 'poncho', 'fur'];

export function randomLook(o = {}){
  const female = o.female ?? Math.random() < .5;
  const age = o.age ?? pick(['teen', 'adult', 'adult', 'adult', 'senior']);
  let style = pick(HAIR_STYLES);
  if (!female && ['bun', 'pigtails', 'braids', 'wavy'].includes(style)) style = pick(['short', 'spiky', 'quiff', 'sidepart', 'buzz', 'curly']);
  if (female && ['bald', 'buzz', 'mohawk'].includes(style) && Math.random() < .8) style = pick(['long', 'bob', 'ponytail', 'bun', 'wavy']);
  if (age === 'senior' && !female && Math.random() < .4) style = 'bald';
  return {
    female, age, skin: pick(SKIN),
    height: (female ? .94 : 1) * (age === 'teen' ? .9 : 1) * (.95 + Math.random() * .1),
    girth: (age === 'senior' ? 1.08 : 1) * (.9 + Math.random() * .28),
    hair: { style, color: age === 'senior' ? pick(['#d8d4cc', '#a8a4a0', '#7a7470', '#eeeeee']) : pick(HAIRC) },
    hat: { type: pick(HATS), color: pick(KNIT), color2: pick(KNIT) },
    coat: { type: pick(COATS), color: pick(COATC), color2: pick(COATC) },
    scarf: Math.random() < .6 ? pick(KNIT) : null,
    pants: pick(['#1c2230', '#2a2a2a', '#3a4a6a', '#4a3a2a', '#585858', '#161616', '#2a3a5a', '#5a2a2a']),
    shoes: pick(['#1a1a1a', '#3a2214', '#6a4a2a', '#e8e8e8', '#5a2a1a', '#8a6a4a']),
    gloves: Math.random() < .5 ? pick(KNIT) : null,
    glasses: Math.random() < .22, eyes: pick(['#3a6aa8', '#5a3a1e', '#4a7a3a', '#2a1a10', '#6a8aa8']),
    beard: !female && age !== 'teen' && Math.random() < .35 ? pick(['full', 'goatee', 'stubble']) : null,
    mustache: !female && age !== 'teen' && Math.random() < .25,
    bag: Math.random() < .3 ? pick(['paper', 'backpack', 'tote']) : null,
    lipstick: female && Math.random() < .4,
  };
}

// ---------- hair & hats (added to head part, units = metres, head radius R) ----------
function hair(P, L, R){
  const c = L.hair.color, d = shade(c, .8), s = L.hair.style;
  const capS = (k = 1.08, y = .02) => P.add(GEO.dome6, c, V(0, R * y, -R * .03), E(-.12, 0, 0), V(R * k, R * k * 1.05, R * k * 1.08));
  switch (s){
    case 'bald': P.add(GEO.tor, c, V(0, -R * .05, -R * .2), E(Math.PI / 2 - .25, 0, 0), V(R * .95, R * .85, R * .9)); break;
    case 'buzz': capS(1.03); break;
    case 'short': capS(1.08); P.add(GEO.sph, c, V(0, R * .6, R * .55), E(), V(R * .55, R * .22, R * .3)); break;
    case 'sidepart': capS(1.09); P.add(GEO.sph, c, V(-R * .25, R * .62, R * .55), E(0, 0, .35), V(R * .7, R * .26, R * .38)); break;
    case 'quiff': capS(1.06); P.add(GEO.sph, c, V(0, R * .85, R * .5), E(-.6, 0, 0), V(R * .5, R * .32, R * .42)); P.add(GEO.sph, d, V(0, R * .95, R * .25), E(), V(R * .45, R * .2, R * .45)); break;
    case 'spiky': capS(1.05); for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2, r = R * .5; P.add(GEO.cone, i % 2 ? c : d, V(Math.cos(a) * r, R * .85, Math.sin(a) * r * .9), E(Math.sin(a) * .7, 0, -Math.cos(a) * .7), V(R * .16, R * .5, R * .16)); } P.add(GEO.cone, c, V(0, R * 1.15, 0), E(), V(R * .2, R * .5, R * .2)); break;
    case 'curly': for (let i = 0; i < 40; i++){ const a = Math.random() * Math.PI * 2, b = Math.random() * 1.35; P.add(GEO.sphLo, i % 3 ? c : d, V(Math.cos(a) * Math.sin(b) * R * 1.02, Math.cos(b) * R * .98 + R * .05, Math.sin(a) * Math.sin(b) * R * 1.02 - R * .06), E(), V(R * .27, R * .27, R * .27)); } break;
    case 'afro': P.add(GEO.sph, c, V(0, R * .4, -R * .12), E(), V(R * 1.45, R * 1.3, R * 1.4)); break;
    case 'long': case 'wavy': capS(1.1); P.add(GEO.cap, c, V(0, -R * .55, -R * .55), E(.12, 0, 0), V(R * .85, R * .55, R * .4));
      for (const x of [-1, 1]) P.add(GEO.cap, s === 'wavy' ? d : c, V(x * R * .88, -R * .45, -R * .05), E(0, 0, x * .08), V(R * .26, R * .5, R * .32));
      if (s === 'wavy') for (let i = 0; i < 8; i++) P.add(GEO.sphLo, d, V((i - 3.5) * R * .22, -R * 1.1, -R * .45), E(), V(R * .2, R * .2, R * .2)); break;
    case 'bob': P.add(GEO.dome6, c, V(0, R * .05, -R * .03), E(-.05, 0, 0), V(R * 1.16, R * 1.3, R * 1.16)); P.add(GEO.cyl, c, V(0, -R * .3, -R * .12), E(), V(R * 1.1, R * .55, R * 1.02)); P.add(GEO.sph, d, V(0, R * .55, R * .65), E(-.3, 0, 0), V(R * .8, R * .25, R * .3)); break;
    case 'ponytail': capS(1.08); P.add(GEO.cap, c, V(0, -R * .2, -R * 1.25), E(.55, 0, 0), V(R * .24, R * .6, R * .24)); P.add(GEO.tor, '#c8202f', V(0, R * .25, -R * 1.02), E(1.1, 0, 0), V(R * .14, R * .14, R * .14)); break;
    case 'bun': capS(1.08); P.add(GEO.sph, c, V(0, R * 1.0, -R * .45), E(), V(R * .42, R * .38, R * .42)); break;
    case 'pigtails': capS(1.08); for (const x of [-1, 1]){ P.add(GEO.cap, c, V(x * R * 1.05, -R * .35, -R * .3), E(0, 0, x * .3), V(R * .2, R * .5, R * .2)); P.add(GEO.tor, pick(KNIT), V(x * R * .95, -R * .02, -R * .3), E(Math.PI / 2, 0, 0), V(R * .12, R * .12, R * .12)); } break;
    case 'braids': capS(1.08); for (const x of [-1, 1]) for (let i = 0; i < 6; i++) P.add(GEO.sphLo, i % 2 ? c : d, V(x * R * .85, -R * .3 - i * R * .26, R * .05), E(), V(R * .19, R * .17, R * .19)); break;
    case 'mohawk': capS(1.01); for (let i = 0; i < 8; i++) P.add(GEO.box, L.hair.color === '#17110d' ? '#e83a8a' : c, V(0, R * 1.05, R * .65 - i * R * .22), E(-.1, 0, 0), V(R * .16, R * (.55 - Math.abs(i - 3.5) * .05), R * .24)); break;
    case 'mullet': capS(1.08); P.add(GEO.cap, c, V(0, -R * .6, -R * .65), E(.15, 0, 0), V(R * .7, R * .45, R * .32)); break;
  }
}
function hat(P, L, R){
  const t = L.hat.type; if (t === 'none') return;
  const c = L.hat.color, c2 = L.hat.color2;
  if (t === 'beanie' || t === 'pompom'){
    P.add(GEO.dome6, c, V(0, R * .12, -R * .02), E(-.1, 0, 0), V(R * 1.13, R * 1.3, R * 1.15));
    P.add(GEO.tor, c2, V(0, R * .32, -R * .02), E(Math.PI / 2 - .1, 0, 0), V(R * 1.07, R * 1.07, R * 1.3));
    if (t === 'pompom') P.add(GEO.sph, c2, V(0, R * 1.42, -R * .12), E(), V(R * .32, R * .32, R * .32));
  } else if (t === 'santa'){
    P.add(GEO.cone, '#c8101e', V(R * .25, R * 1.1, -R * .3), E(-.4, 0, -.5), V(R * .95, R * 1.5, R * .95));
    P.add(GEO.tor, '#ffffff', V(0, R * .35, -R * .02), E(Math.PI / 2 - .1, 0, 0), V(R * 1.06, R * 1.06, R * 1.5));
    P.add(GEO.sph, '#ffffff', V(R * .95, R * 1.45, -R * .75), E(), V(R * .26, R * .26, R * .26));
  } else if (t === 'ushanka'){
    P.add(GEO.dome6, '#5a3a22', V(0, R * .1, 0), E(), V(R * 1.2, R * 1.3, R * 1.2));
    P.add(GEO.tor, '#d8c8a8', V(0, R * .35, 0), E(Math.PI / 2, 0, 0), V(R * 1.12, R * 1.12, R * 1.6));
    for (const x of [-1, 1]) P.add(GEO.sph, '#d8c8a8', V(x * R * 1.08, -R * .25, 0), E(), V(R * .3, R * .6, R * .48));
  } else if (t === 'cap'){
    P.add(GEO.dome, c, V(0, R * .2, 0), E(-.1, 0, 0), V(R * 1.1, R * 1.0, R * 1.12));
    P.add(GEO.cyl, c2, V(0, R * .38, R * .95), E(.18, 0, 0), V(R * .7, R * .06, R * .6));
  } else if (t === 'flatcap'){
    P.add(GEO.dome, '#6a5a4a', V(0, R * .35, R * .08), E(-.12, 0, 0), V(R * 1.12, R * .6, R * 1.22));
    P.add(GEO.cyl, '#5a4a3a', V(0, R * .42, R * .95), E(.3, 0, 0), V(R * .78, R * .06, R * .5));
  } else if (t === 'trilby'){
    P.add(GEO.cyl, c, V(0, R * .6, 0), E(), V(R * 1.55, R * .06, R * 1.55));
    P.add(GEO.cyl, c, V(0, R * .92, 0), E(), V(R * .95, R * .62, R * .95));
    P.add(GEO.cyl, c2, V(0, R * .7, 0), E(), V(R * .97, R * .14, R * .97));
  } else if (t === 'earmuffs'){
    P.add(GEO.tor, c2, V(0, R * .15, 0), E(0, 0, 0), V(R * 1.06, R * 1.12, R * .3));
    for (const x of [-1, 1]) P.add(GEO.sph, c, V(x * R * 1.03, -R * .05, 0), E(), V(R * .36, R * .42, R * .38));
  } else if (t === 'headband'){
    P.add(GEO.tor, c, V(0, R * .42, -R * .05), E(Math.PI / 2 - .2, 0, 0), V(R * 1.03, R * 1.03, R * .8));
  }
}

const eyeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .15 });
const faceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 });

export class Character {
  constructor(L, opts = {}){
    this.look = L; this.name = opts.name || '';
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, emissive: '#000000' });
    const g = this.group = new THREE.Group();
    const root = this.root = new THREE.Group(); g.add(root); root.scale.setScalar(L.height);
    this.t = Math.random() * 10; this.walk = 0; this.speaking = 0; this.emote = null; this.emoteT = 0; this.blink = 3;
    const W = L.girth, ct = L.coat.type, long = ['long', 'fur', 'peacoat'].includes(ct), puffy = ct === 'puffer' || ct === 'ski';
    const coat = L.coat.color, coat2 = L.coat.color2, skin = L.skin;
    const HIP = .9;
    // ---- legs ----
    this.legs = [];
    for (const s of [-1, 1]){
      const P = new Part();
      P.add(taper(.072, .06, .44), L.pants, V(0, -.22, 0)).add(GEO.sph, L.pants, V(0, -.44, 0), E(), V(.062, .06, .062));
      P.add(taper(.06, .05, .4), L.pants, V(0, -.64, 0));
      const boot = puffy || L.age === 'senior' ? shade(L.shoes, 1) : L.shoes;
      P.add(taper(.058, .062, .14), boot, V(0, -.8, 0));
      P.add(GEO.sph, boot, V(0, -.86, .04), E(), V(.068, .05, .12));
      P.add(GEO.box, shade(boot, .5), V(0, -.895, .035), E(), V(.12, .02, .23));
      const m = P.mesh(this.mat); const piv = new THREE.Group(); piv.position.set(s * .095 * W, HIP, 0); piv.add(m); root.add(piv); this.legs.push(piv);
    }
    // ---- torso (pelvis + coat + neck) ----
    const T = new Part();
    T.add(GEO.sph, L.pants, V(0, .02, 0), E(), V(.17 * W, .12, .12 * W));
    const prof = [];
    const bot = long ? -.48 : puffy ? -.06 : -.12;
    prof.push(new THREE.Vector2(0, bot - .005), new THREE.Vector2(.215 * W, bot), new THREE.Vector2(.2 * W, bot + .1));
    if (long) prof.push(new THREE.Vector2(.19 * W, -.15));
    prof.push(new THREE.Vector2(.175 * W, .1), new THREE.Vector2(.19 * W, .3), new THREE.Vector2(.2 * W, .44), new THREE.Vector2(.17 * W, .54), new THREE.Vector2(.08, .6), new THREE.Vector2(0, .61));
    const lathe = new THREE.LatheGeometry(prof, 22); lathe.scale(1, 1, .72);
    T.add(lathe, coat, V(0, 0, 0));
    if (puffy){ for (let i = 0; i < 5; i++) T.add(GEO.tor, i % 2 && ct === 'ski' ? coat2 : shade(coat, .9), V(0, -.02 + i * .12, 0), E(Math.PI / 2, 0, 0), V(.19 * W, .145 * W, .12)); }
    if (ct === 'poncho') T.add(GEO.cone, coat2, V(0, .32, 0), E(), V(.36 * W, .5, .28 * W));
    if (ct === 'peacoat') for (let i = 0; i < 3; i++) for (const x of [-.05, .05]) T.add(GEO.sphLo, '#1a1a1a', V(x, .12 + i * .12, .148 * W), E(), V(.012, .012, .008));
    else if (ct !== 'poncho') T.add(GEO.box, shade(coat, .6), V(0, .2, .146 * W), E(), V(.008, long ? .7 : .6, .006));
    if (!puffy && ct !== 'poncho') for (const x of [-1, 1]) T.add(GEO.box, shade(coat, .8), V(x * .1 * W, long ? -.1 : .03, .138 * W), E(0, -x * .3, 0), V(.08, .012, .03)); // pockets
    if (long) T.add(GEO.cyl, coat2, V(0, .14, 0), E(), V(.188 * W, .035, .138 * W)); // belt
    if (ct === 'fur'){ T.add(GEO.tor, '#e8dcc8', V(0, .55, 0), E(Math.PI / 2, 0, 0), V(.15, .12, .26)); T.add(GEO.box, '#e8dcc8', V(0, .05, .145 * W), E(), V(.06, 1, .02)); }
    if (ct === 'parka'){ T.add(GEO.sph, shade(coat, .85), V(0, .56, -.1), E(), V(.15, .12, .09)); T.add(GEO.tor, '#c8b8a0', V(0, .57, -.08), E(1.2, 0, 0), V(.15, .13, .3)); }
    if (L.scarf){ T.add(GEO.tor, L.scarf, V(0, .58, .005), E(Math.PI / 2, 0, 0), V(.1, .09, .24)); T.add(GEO.box, L.scarf, V(.055, .42, .14 * W), E(0, 0, .12), V(.065, .26, .025)); T.add(GEO.box, shade(L.scarf, .8), V(.06, .3, .142 * W), E(0, 0, .12), V(.066, .02, .026)); }
    if (L.bag === 'backpack'){ T.add(GEO.cap, coat2, V(0, .3, -.19 * W), E(), V(.13, .1, .07)); for (const x of [-1, 1]) T.add(GEO.box, '#222', V(x * .1, .35, .0), E(), V(.025, .4, .3 * W)); }
    if (opts.apron){ T.add(GEO.box, opts.apron, V(0, .08, .148 * W), E(-.04, 0, 0), V(.32 * W, .62, .012)); T.add(GEO.box, opts.apron, V(0, .45, .14 * W), E(), V(.18, .15, .012)); T.add(GEO.box, shade(opts.apron, .7), V(0, .16, .156 * W), E(), V(.2, .1, .006)); }
    T.add(taper(.052, .06, .1), skin, V(0, .64, 0)); // neck
    this.torso = new THREE.Group(); this.torso.position.y = HIP; this.torso.add(T.mesh(this.mat)); root.add(this.torso);
    // ---- arms ----
    this.arms = [];
    for (const s of [-1, 1]){
      const A = new Part();
      A.add(GEO.sph, coat, V(0, 0, 0), E(), V(.075, .075, .075));
      A.add(taper(.066, .056, .3), coat, V(0, -.16, 0));
      A.add(GEO.sph, coat, V(0, -.31, 0), E(), V(.058, .058, .058));
      A.add(taper(.056, .05, .24), coat, V(0, -.43, .0));
      A.add(GEO.tor, ct === 'fur' ? '#e8dcc8' : shade(coat2, 1), V(0, -.55, 0), E(Math.PI / 2, 0, 0), V(.052, .052, .1));
      const hand = L.gloves || skin;
      A.add(GEO.sph, hand, V(0, -.61, .01), E(), V(.045, .06, .04));
      A.add(GEO.sph, hand, V(s * -.035, -.585, .03), E(0, 0, s * .5), V(.018, .032, .018)); // thumb
      const m = A.mesh(this.mat); const piv = new THREE.Group(); piv.position.set(s * .225 * W, .53, 0); piv.rotation.z = s * .1; piv.add(m); this.torso.add(piv); this.arms.push(piv);
    }
    this.hand = new THREE.Group(); this.hand.position.set(0, -.63, .06); this.arms[0].add(this.hand); // right hand (s = -1 side is character's right)
    this.handL = new THREE.Group(); this.handL.position.set(0, -.63, .06); this.arms[1].add(this.handL);
    if (L.bag === 'paper' || L.bag === 'tote'){ const B = new Part(); B.add(GEO.box, L.bag === 'paper' ? '#c8a070' : pick(KNIT), V(0, -.18, 0), E(), V(.2, .24, .08)); B.add(GEO.tor, L.bag === 'paper' ? '#8a6a3a' : '#222', V(0, -.03, 0), E(0, 0, 0), V(.05, .07, .05)); const b = B.mesh(this.mat); this.handL.add(b); }
    // ---- head ----
    const R = .118;
    const H = new Part();
    H.add(GEO.sph, skin, V(0, 0, 0), E(), V(R, R * 1.06, R * 1.02));
    H.add(GEO.sph, skin, V(0, -R * .42, R * .2), E(), V(R * .78, R * .6, R * .8)); // jaw/cheeks
    for (const x of [-1, 1]) H.add(GEO.sph, skin, V(x * R * .97, -R * .02, 0), E(0, x * .3, 0), V(R * .16, R * .26, R * .12)); // ears
    const noseSize = L.age === 'senior' ? 1.25 : L.female ? .85 : 1;
    H.add(GEO.sph, shade(skin, .97), V(0, -R * .15, R * 1.0), E(.2, 0, 0), V(R * .14 * noseSize, R * .2 * noseSize, R * .18 * noseSize));
    H.add(GEO.sph, shade(skin, .97), V(0, -R * .28, R * .98), E(), V(R * .17 * noseSize, R * .11, R * .12));
    for (const x of [-1, 1]) H.add(GEO.sph, '#ef8f8f', V(x * R * .52, -R * .32, R * .78), E(0, x * .5, 0), V(R * .2, R * .12, R * .06)); // blush
    if (L.beard === 'full') H.add(GEO.sph, L.age === 'senior' ? '#d8d4cc' : L.hair.color, V(0, -R * .62, R * .32), E(), V(R * .8, R * .55, R * .78));
    if (L.beard === 'goatee') H.add(GEO.sph, L.hair.color, V(0, -R * .88, R * .62), E(), V(R * .22, R * .26, R * .2));
    if (L.beard === 'stubble') H.add(GEO.sph, shade(skin, .82), V(0, -R * .5, R * .32), E(), V(R * .79, R * .52, R * .76));
    if (L.mustache){ for (const x of [-1, 1]) H.add(GEO.cap, L.age === 'senior' ? '#d8d4cc' : L.hair.color, V(x * R * .17, -R * .39, R * .95), E(0, 0, Math.PI / 2 + x * .35), V(R * .08, R * .13, R * .08)); }
    if (L.glasses){ for (const x of [-1, 1]) H.add(GEO.tor, '#1a1a1a', V(x * R * .36, R * .08, R * .98), E(), V(R * .22, R * .2, R * .12)); H.add(GEO.box, '#1a1a1a', V(0, R * .12, R * 1.02), E(), V(R * .24, R * .04, R * .04)); for (const x of [-1, 1]) H.add(GEO.box, '#1a1a1a', V(x * R * .62, R * .12, R * .5), E(0, x * .3, 0), V(R * .04, R * .04, R * .9)); }
    hair(H, L, R); hat(H, L, R);
    this.head = new THREE.Group(); this.head.position.y = .68; this.torso.add(this.head);
    const hm = H.mesh(this.mat); hm.position.y = R; this.head.add(hm);
    // eyes (separate for blinking)
    const Ey = new Part();
    for (const x of [-1, 1]){
      Ey.add(GEO.sph, '#ffffff', V(x * R * .36, 0, R * .84), E(), V(R * .19, R * .21, R * .12));
      Ey.add(GEO.circ, L.eyes, V(x * R * .36, -R * .01, R * .962), E(), V(R * .12, R * .13, 1));
      Ey.add(GEO.circ, '#0d0b0a', V(x * R * .36, -R * .01, R * .965), E(), V(R * .065, R * .07, 1));
      Ey.add(GEO.circ, '#ffffff', V(x * R * .36 + R * .04, R * .05, R * .968), E(), V(R * .03, R * .03, 1));
    }
    this.eyes = Ey.mesh(eyeMat); this.eyes.castShadow = false; this.eyes.position.y = R + R * .1; this.head.add(this.eyes);
    // brows
    this.brows = [];
    const browC = L.age === 'senior' ? '#c8c4bc' : shade(L.hair.color, .9);
    for (const x of [-1, 1]){ const B = new Part(); B.add(GEO.cap, browC, V(0, 0, 0), E(0, 0, Math.PI / 2), V(R * .05, R * .14, R * .05)); const b = B.mesh(faceMat); b.castShadow = false; b.position.set(x * R * .36, R + R * .38, R * .93); b.rotation.y = x * .25; this.head.add(b); this.brows.push(b); }
    // mouth
    const Mo = new Part();
    Mo.add(GEO.sph, '#5a1a18', V(0, 0, 0), E(), V(R * .24, R * .08, R * .06));
    Mo.add(GEO.sph, '#f4f0ea', V(0, R * .035, R * .01), E(), V(R * .18, R * .03, R * .05));
    Mo.add(GEO.cap, L.lipstick ? '#b02838' : shade(skin, .8), V(0, R * .055, R * .02), E(0, 0, Math.PI / 2), V(R * .04, R * .18, R * .04));
    this.mouth = Mo.mesh(faceMat); this.mouth.castShadow = false; this.mouth.position.set(0, R - R * .5, R * .86); this.head.add(this.mouth);
    g.traverse(o => { if (o.isMesh) o.userData.char = this; });
    this.lookTarget = null;
  }
  shadows(on){ this.group.traverse(o => { if (o.isMesh && o !== this.eyes && o !== this.mouth && !this.brows.includes(o)) o.castShadow = on; }); }
  say(d = 2){ this.speaking = Math.max(this.speaking, d); }
  setEmote(e, d = 2.5){ this.emote = e; this.emoteT = d; }
  update(dt){
    this.t += dt; const t = this.t, w = this.walk;
    const ph = t * 8;
    const sw = Math.sin(ph) * .6 * w;
    this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
    let ax0 = -sw * .7, ax1 = sw * .7, az0 = -.1, az1 = .1;
    this.root.position.y = Math.abs(Math.cos(ph)) * .035 * w;
    this.torso.rotation.y = Math.sin(ph) * .08 * w;
    this.torso.rotation.x = .05 * w;
    this.torso.scale.y = 1 + Math.sin(t * 1.8) * .01 * (1 - w);
    this.torso.rotation.z = Math.sin(t * .6) * .02 * (1 - w);
    if (this.working){ const k = Math.sin(t * 9); ax0 = -1.15 + k * .2; ax1 = -1.0 - k * .2; az0 = -.25; az1 = .25; }
    else if (this.holding && w < .5){ ax0 = -.9; }
    // speech
    let my = .45 + Math.sin(t * 1.3) * .02, mx = 1;
    if (this.speaking > 0){ this.speaking -= dt; my = .6 + Math.abs(Math.sin(t * 15)) * 1.6; this.head.rotation.x = Math.sin(t * 5) * .06; }
    else this.head.rotation.x *= .9;
    // blink
    this.blink -= dt; if (this.blink < -.12) this.blink = 2 + Math.random() * 4;
    this.eyes.scale.y = this.blink < 0 ? .1 : 1;
    let br = 0, by = 0, tint = 0;
    if (this.emoteT > 0){
      this.emoteT -= dt; const e = this.emote;
      if (e === 'angry'){ br = -.5; tint = .35; ax0 = -1.9 + Math.sin(t * 16) * .35; my = .8; mx = .7; }
      else if (e === 'happy'){ br = .25; by = .012; this.root.position.y += Math.abs(Math.sin(t * 9)) * .05; mx = 1.4; my = 1.3; ax1 = -.4; az1 = .9 + Math.abs(Math.sin(t * 8)) * .4; }
      else if (e === 'wave'){ az0 = -2.6; ax0 = Math.sin(t * 10) * .3; br = .15; }
      else if (e === 'think'){ ax0 = -2.3; az0 = .3; this.head.rotation.z = .12; br = .2; }
      else if (e === 'shock'){ by = .02; my = 2.4; mx = .7; }
      if (this.emoteT <= 0){ this.emote = null; this.head.rotation.z = 0; }
    }
    this.arms[0].rotation.x += (ax0 - this.arms[0].rotation.x) * .25; this.arms[1].rotation.x += (ax1 - this.arms[1].rotation.x) * .25;
    this.arms[0].rotation.z += (az0 - this.arms[0].rotation.z) * .25; this.arms[1].rotation.z += (az1 - this.arms[1].rotation.z) * .25;
    this.mouth.scale.set(mx, my, 1);
    for (let i = 0; i < 2; i++){ const b = this.brows[i]; b.rotation.z = (i ? -1 : 1) * br; b.position.y = .118 * 1.38 + by; }
    this.mat.emissive.setRGB(tint * .5, 0, 0);
    if (this.lookTarget){ const p = this._p || (this._p = new THREE.Vector3()); this.head.getWorldPosition(p); const yaw = Math.atan2(this.lookTarget.x - p.x, this.lookTarget.z - p.z) - this.group.rotation.y; this.head.rotation.y += (THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -.9, .9) - this.head.rotation.y) * .1; }
    else this.head.rotation.y *= .92;
  }
}

export function makeHotak(){
  const look = { female: false, age: 'adult', skin: '#f2caa8', height: 1.03, girth: 1.0,
    hair: { style: 'quiff', color: '#33221a' }, hat: { type: 'none' }, coat: { type: 'peacoat', color: '#1d1d22', color2: '#2a2a30' },
    scarf: '#c8202f', pants: '#1c2230', shoes: '#e8e8e8', gloves: null, glasses: false, beard: 'stubble', mustache: false, bag: null, eyes: '#4a7a3a' };
  return new Character(look, { name: 'Hoťák', apron: '#9a1a22' });
}
export function makeDawid(){
  const look = { female: false, age: 'senior', skin: '#e8b896', height: 1.0, girth: 1.2,
    hair: { style: 'bald', color: '#8a8480' }, hat: { type: 'flatcap' }, coat: { type: 'puffer', color: '#2a3a52', color2: '#1f2a44' },
    scarf: null, pants: '#2a2a2a', shoes: '#3a2214', gloves: null, glasses: true, beard: null, mustache: true, bag: null, eyes: '#3a6aa8' };
  return new Character(look, { name: 'Dawid Kazimierski', apron: '#9a1a22' });
}
