// Procedural low-poly characters with many hairstyles, winter outfits and animations
import * as THREE from 'three';

const cache = {};
function m(color, o = {}){ const k = color + JSON.stringify(o); return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color, roughness: .85, ...o })); }
const pick = a => a[Math.floor(Math.random() * a.length)];
const G = {
  sphere: new THREE.SphereGeometry(1, 20, 14),
  sphereLo: new THREE.SphereGeometry(1, 10, 8),
  cap: new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55),
  capLow: new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * .62),
  hemi: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  capsule: new THREE.CapsuleGeometry(1, 1, 6, 12),
  cone: new THREE.ConeGeometry(1, 1, 12),
  torus: new THREE.TorusGeometry(1, .3, 8, 20),
  box: new THREE.BoxGeometry(1, 1, 1),
};
function mesh(geo, mat, sx, sy, sz, x = 0, y = 0, z = 0, parent){
  const o = new THREE.Mesh(geo, mat); o.scale.set(sx, sy ?? sx, sz ?? sx); o.position.set(x, y, z); o.castShadow = true; if (parent) parent.add(o); return o;
}

export const SKIN = ['#f6d7c3', '#eec1a0', '#e0ac85', '#c98e65', '#a8714c', '#7d5236', '#5a3a26', '#fbe3d4'];
export const HAIRC = ['#1b1410', '#3a2618', '#5e3c22', '#8a5a2e', '#c89a5a', '#e8c98a', '#a8322a', '#d8d4cc', '#7a7470', '#2a2a32', '#e8a0c0', '#5a8ad0'];
export const COATC = ['#1f2a44', '#7a1e22', '#2e4a3a', '#c8a870', '#3a3a40', '#e8e0d0', '#5a3a6a', '#d86a28', '#204a7a', '#8a8a8a', '#b03a5a', '#2a2a2a', '#6a4a2a', '#e0c040', '#3a6a8a'];
export const KNIT = ['#c8202f', '#f0e6d0', '#2a4a8a', '#3a7a4a', '#e0a020', '#6a3a8a', '#ff6a8a', '#202020', '#8ac8e0'];
export const HAIR_STYLES = ['short', 'buzz', 'spiky', 'curly', 'long', 'ponytail', 'bun', 'bob', 'mohawk', 'bald', 'braids', 'quiff', 'afro', 'pigtails', 'sidepart', 'mullet'];
export const HATS = ['none', 'none', 'beanie', 'pompom', 'ushanka', 'cap', 'earmuffs', 'santa', 'trilby', 'headband', 'flatcap'];
export const COATS = ['parka', 'long', 'puffer', 'peacoat', 'ski', 'poncho', 'fur'];

export function randomLook(opts = {}){
  const female = opts.female ?? Math.random() < .5;
  const age = opts.age ?? pick(['teen', 'adult', 'adult', 'adult', 'senior']);
  let style = pick(HAIR_STYLES);
  if (!female && ['bun', 'pigtails', 'braids'].includes(style)) style = pick(['short', 'spiky', 'quiff', 'sidepart', 'buzz', 'curly']);
  if (female && ['bald', 'buzz'].includes(style) && Math.random() < .7) style = pick(['long', 'bob', 'ponytail', 'bun']);
  const hairColor = age === 'senior' ? pick(['#d8d4cc', '#a8a4a0', '#7a7470', '#eeeeee']) : pick(HAIRC);
  return {
    female, age,
    skin: pick(SKIN),
    height: (female ? .93 : 1) * (age === 'teen' ? .9 : 1) * (.94 + Math.random() * .12),
    girth: .9 + Math.random() * .3,
    hair: { style, color: hairColor },
    hat: { type: pick(HATS), color: pick(KNIT), color2: pick(KNIT) },
    coat: { type: pick(COATS), color: pick(COATC), color2: pick(COATC) },
    scarf: Math.random() < .65 ? pick(KNIT) : null,
    pants: pick(['#1c2230', '#2a2a2a', '#3a4a6a', '#4a3a2a', '#5a5a5a', '#1a1a1a', '#2a3a5a']),
    shoes: pick(['#1a1a1a', '#3a2214', '#6a4a2a', '#e8e8e8', '#5a2a1a']),
    gloves: Math.random() < .5 ? pick(KNIT) : null,
    glasses: Math.random() < .25,
    beard: !female && age !== 'teen' && Math.random() < .35 ? pick(['full', 'goatee', 'stubble']) : null,
    mustache: !female && age !== 'teen' && Math.random() < .25,
    bag: Math.random() < .35 ? pick(['paper', 'tote', 'backpack']) : null,
    eyes: pick(['#2a4a7a', '#3a2a1a', '#4a6a3a', '#1a1a1a', '#5a7a9a']),
  };
}

function buildHair(head, L){
  const hm = m(L.hair.color, { roughness: .7 });
  const h = new THREE.Group(); head.add(h);
  const s = L.hair.style;
  const cap = (sc = 1.06, y = .02, z = -.01) => mesh(G.cap, hm, sc, sc, sc * 1.04, 0, y, z, h);
  switch (s){
    case 'bald': { const f = mesh(G.torus, hm, .9, .9, .6, 0, -.05, -.05, h); f.rotation.x = Math.PI / 2; f.scale.set(.95, .95, .35); break; }
    case 'buzz': cap(1.02, .03); break;
    case 'short': cap(1.07, .04); mesh(G.sphere, hm, .3, .15, .25, .2, .55, .5, h); break;
    case 'sidepart': { cap(1.08, .05); const p = mesh(G.sphere, hm, .75, .25, .45, -.2, .62, .55, h); p.rotation.z = .3; break; }
    case 'quiff': cap(1.06, .03); { const q = mesh(G.sphere, hm, .55, .3, .4, 0, .8, .55, h); q.rotation.x = -.5; } break;
    case 'spiky': cap(1.05, .03); for (let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2, r = .45; const c = mesh(G.cone, hm, .14, .45, .14, Math.cos(a) * r, .85, Math.sin(a) * r * .9, h); c.rotation.set(Math.sin(a) * .6, 0, -Math.cos(a) * .6); } mesh(G.cone, hm, .16, .5, .16, 0, 1.05, 0, h); break;
    case 'curly': for (let i = 0; i < 26; i++){ const a = Math.random() * Math.PI * 2, b = Math.random() * 1.3; mesh(G.sphereLo, hm, .26, .26, .26, Math.cos(a) * Math.sin(b) * 1.0, Math.cos(b) * .95 + .05, Math.sin(a) * Math.sin(b) * 1.0 - .05, h); } break;
    case 'afro': mesh(G.sphere, hm, 1.45, 1.3, 1.4, 0, .35, -.12, h); break;
    case 'long': cap(1.09, .04); mesh(G.capsule, hm, .95, .55, .45, 0, -.45, -.45, h); mesh(G.capsule, hm, .25, .5, .35, -.85, -.35, -.05, h); mesh(G.capsule, hm, .25, .5, .35, .85, -.35, -.05, h); break;
    case 'bob': { const b = mesh(G.capLow, hm, 1.15, 1.2, 1.15, 0, -.05, -.03, h); b.scale.y = 1.25; mesh(G.cyl, hm, 1.12, .55, 1.05, 0, -.3, -.1, h); break; }
    case 'ponytail': cap(1.07, .03); { const t = mesh(G.capsule, hm, .22, .55, .22, 0, -.25, -1.15, h); t.rotation.x = .5; mesh(G.torus, m('#c8202f'), .12, .12, .12, 0, .2, -1.0, h); } break;
    case 'bun': cap(1.07, .03); mesh(G.sphere, hm, .4, .4, .4, 0, .95, -.45, h); break;
    case 'pigtails': cap(1.07, .03); for (const x of [-1, 1]){ const t = mesh(G.capsule, hm, .2, .5, .2, x * 1.0, -.3, -.3, h); t.rotation.z = x * .25; } break;
    case 'braids': cap(1.07, .03); for (const x of [-1, 1]) for (let i = 0; i < 5; i++) mesh(G.sphereLo, hm, .2, .2, .2, x * .8, -.2 - i * .3, .1, h); break;
    case 'mohawk': cap(1.01, .02); for (let i = 0; i < 7; i++) mesh(G.box, m(L.hair.color === '#1b1410' ? '#e83a8a' : L.hair.color), .16, .5 - Math.abs(i - 3) * .05, .25, 0, 1.0, .6 - i * .2, h); break;
    case 'mullet': cap(1.07, .03); mesh(G.capsule, hm, .7, .5, .35, 0, -.5, -.6, h); break;
  }
  return h;
}

function buildHat(head, L){
  const t = L.hat.type; if (t === 'none') return null;
  const c = m(L.hat.color, { roughness: .95 }), c2 = m(L.hat.color2, { roughness: .95 });
  const h = new THREE.Group(); head.add(h);
  if (t === 'beanie' || t === 'pompom' || t === 'santa'){
    const col = t === 'santa' ? m('#c8101e') : c;
    if (t === 'santa'){ const cone = mesh(G.cone, col, .9, 1.6, .9, .25, 1.35, -.2, h); cone.rotation.z = -.5; mesh(G.sphere, m('#ffffff'), .25, .25, .25, 1.0, 1.75, -.2, h); }
    else mesh(G.cap, col, 1.12, 1.25, 1.14, 0, .1, -.02, h);
    const rim = mesh(G.torus, t === 'santa' ? m('#ffffff') : c2, 1.06, 1.06, 1.2, 0, .32, -.02, h); rim.rotation.x = Math.PI / 2;
    if (t === 'pompom') mesh(G.sphere, c2, .32, .32, .32, 0, 1.38, -.05, h);
  } else if (t === 'ushanka'){
    mesh(G.cap, m('#5a3a22'), 1.18, 1.25, 1.18, 0, .1, 0, h);
    const fur = m('#d8c8a8'); const r = mesh(G.torus, fur, 1.1, 1.1, 1.5, 0, .35, 0, h); r.rotation.x = Math.PI / 2;
    for (const x of [-1, 1]) mesh(G.sphere, fur, .3, .55, .45, x * 1.05, -.2, 0, h);
  } else if (t === 'cap'){
    mesh(G.cap, c, 1.1, 1.0, 1.1, 0, .12, 0, h); const v = mesh(G.cyl, c2, .7, .05, .6, 0, .45, .85, h); v.rotation.x = .15;
  } else if (t === 'flatcap'){
    mesh(G.cap, m('#6a5a4a'), 1.12, .7, 1.2, 0, .32, .08, h); const v = mesh(G.cyl, m('#5a4a3a'), .75, .06, .5, 0, .48, .85, h); v.rotation.x = .25;
  } else if (t === 'trilby'){
    mesh(G.cyl, c, 1.5, .06, 1.5, 0, .58, 0, h); mesh(G.cyl, c, .95, .65, .95, 0, .9, 0, h); mesh(G.cyl, c2, .97, .12, .97, 0, .66, 0, h);
  } else if (t === 'earmuffs'){
    const b = mesh(G.torus, c2, 1.05, 1.05, .25, 0, .1, 0, h); b.scale.set(1.05, 1.1, .25);
    for (const x of [-1, 1]) mesh(G.sphere, c, .35, .42, .35, x * 1.02, -.05, 0, h);
  } else if (t === 'headband'){
    const b = mesh(G.torus, c, 1.03, 1.03, .9, 0, .4, 0, h); b.rotation.x = Math.PI / 2; b.scale.set(1.03, 1.03, .7);
  }
  return h;
}

export class Character {
  constructor(look, opts = {}){
    this.look = look; this.name = opts.name || '';
    const L = look; const g = this.group = new THREE.Group();
    const root = this.root = new THREE.Group(); g.add(root); root.scale.setScalar(L.height);
    this.t = Math.random() * 10; this.walk = 0; this.speaking = 0; this.mood = 0; this.emote = null; this.emoteT = 0; this.blink = 0;
    const skin = this.skinMat = new THREE.MeshStandardMaterial({ color: L.skin, roughness: .65 });
    const coatC = m(L.coat.color, { roughness: .8 }), coat2 = m(L.coat.color2, { roughness: .8 });
    const pants = m(L.pants), shoe = m(L.shoes, { roughness: .5 });
    const W = L.girth;
    // legs (pivot at hip)
    this.legs = [];
    for (const x of [-.09, .09]){
      const p = new THREE.Group(); p.position.set(x * W, .86, 0); root.add(p);
      mesh(G.capsule, pants, .072, .34, .072, 0, -.4, 0, p);
      const sh = mesh(G.sphere, shoe, .075, .06, .14, 0, -.82, .04, p);
      if (L.coat.type === 'ski' || L.coat.type === 'puffer') mesh(G.cyl, shoe, .08, .12, .08, 0, -.74, 0, p); // boots
      this.legs.push(p);
    }
    // torso
    const torso = this.torso = new THREE.Group(); torso.position.y = .9; root.add(torso);
    const ct = L.coat.type;
    if (ct === 'puffer' || ct === 'ski'){
      for (let i = 0; i < 6; i++){ const r = (.19 + Math.sin(i / 5 * Math.PI) * .03) * W; mesh(G.sphere, i % 2 && ct === 'ski' ? coat2 : coatC, r * 1.05, .07, r * .78, 0, .02 + i * .095, 0, torso); }
      mesh(G.capsule, coatC, .18 * W, .3, .13 * W, 0, .28, 0, torso);
    } else if (ct === 'poncho'){
      const p = mesh(G.cone, coatC, .38 * W, .62, .3 * W, 0, .3, 0, torso);
      for (let i = 0; i < 3; i++) mesh(G.cyl, coat2, .3 * W - i * .05, .03, .23 * W, 0, .1 + i * .15, 0, torso);
      mesh(G.capsule, coatC, .16, .2, .12, 0, .38, 0, torso);
    } else {
      // lathe coat (long goes down to knees)
      const long = ct === 'long' || ct === 'fur' || ct === 'peacoat';
      const pts = [];
      const bottom = long ? -.45 : -.08;
      pts.push(new THREE.Vector2(.0, bottom - .01));
      pts.push(new THREE.Vector2(.23 * W, bottom)); pts.push(new THREE.Vector2(.21 * W, bottom + .25)); pts.push(new THREE.Vector2(.19 * W, .2)); pts.push(new THREE.Vector2(.21 * W, .42)); pts.push(new THREE.Vector2(.17 * W, .56)); pts.push(new THREE.Vector2(.07, .62)); pts.push(new THREE.Vector2(0, .63));
      const lg = new THREE.LatheGeometry(pts, 18); lg.scale(1, 1, .72);
      const body = new THREE.Mesh(lg, coatC); body.castShadow = true; torso.add(body);
      // buttons / zipper
      if (ct === 'peacoat') for (let i = 0; i < 4; i++) for (const x of [-.06, .06]) mesh(G.sphereLo, m('#222'), .012, .012, .012, x, .05 + i * .12, .15 * W, torso);
      else mesh(G.box, m('#888', { metalness: .8 }), .008, .55, .01, 0, .1, .152 * W, torso);
      if (ct === 'fur'){ const fc = mesh(G.torus, m('#e8dcc8', { roughness: 1 }), .17, .17, .25, 0, .55, 0, torso); fc.rotation.x = Math.PI / 2; for (let i = 0; i < 2; i++) mesh(G.box, m('#e8dcc8', { roughness: 1 }), .04, .9, .02, i ? .05 : -.05, .05, .15 * W, torso); }
      if (ct === 'parka'){ mesh(G.sphere, coatC, .16, .14, .1, 0, .6, -.1, torso); const h = mesh(G.torus, m('#bba890', { roughness: 1 }), .16, .14, .3, 0, .62, -.08, torso); h.rotation.x = 1.2; mesh(G.box, coat2, .38 * W, .04, .25 * W, 0, .0, 0, torso); }
      // belt for long coats
      if (long) mesh(G.cyl, coat2, .2 * W, .04, .15 * W, 0, .15, 0, torso);
    }
    if (L.scarf){ const sc = m(L.scarf, { roughness: 1 }); const r = mesh(G.torus, sc, .1, .1, .22, 0, .6, 0, torso); r.rotation.x = Math.PI / 2; r.scale.set(.11, .1, .25); mesh(G.box, sc, .06, .28, .025, .06, .42, .15 * W, torso).rotation.z = .1; }
    if (L.bag === 'backpack') mesh(G.box, coat2, .28, .34, .14, 0, .32, -.2 * W, torso);
    // arms (pivot at shoulder)
    this.arms = [];
    for (const s of [-1, 1]){
      const p = new THREE.Group(); p.position.set(s * .23 * W, .5, 0); torso.add(p);
      mesh(G.capsule, coatC, .058, .26, .058, s * .02, -.2, 0, p);
      const cuff = mesh(G.cyl, L.coat.type === 'fur' ? m('#e8dcc8') : coat2, .064, .05, .064, s * .025, -.37, 0, p);
      const hand = mesh(G.sphere, L.gloves ? m(L.gloves, { roughness: 1 }) : skin, .05, .06, .045, s * .03, -.45, 0, p);
      p.rotation.z = s * .12;
      this.arms.push(p);
    }
    if (L.bag === 'paper' || L.bag === 'tote'){ const bag = mesh(G.box, L.bag === 'paper' ? m('#c8a070') : m(pick(KNIT)), .2, .24, .09, .04, -.58, 0, this.arms[1]); }
    // head
    const neck = mesh(G.cyl, skin, .05, .08, .05, 0, .66, 0, torso);
    const head = this.head = new THREE.Group(); head.position.y = .79; torso.add(head);
    const hs = .118;
    const hg = this.headScale = new THREE.Group(); hg.scale.setScalar(hs); head.add(hg);
    mesh(G.sphere, skin, 1, 1.12, 1.02, 0, 0, 0, hg);
    mesh(G.sphere, skin, .2, .28, .15, -.98, 0, 0, hg); mesh(G.sphere, skin, .2, .28, .15, .98, 0, 0, hg); // ears
    // face
    const eyeW = m('#ffffff', { roughness: .3 }), eyeC = m(L.eyes, { roughness: .2 }), dark = m('#1a1210');
    this.eyes = [];
    for (const x of [-.36, .36]){
      const e = new THREE.Group(); e.position.set(x, .12, .86); hg.add(e);
      mesh(G.sphere, eyeW, .2, .2, .1, 0, 0, 0, e); mesh(G.sphere, eyeC, .12, .12, .06, 0, 0, .07, e); mesh(G.sphere, dark, .06, .06, .03, 0, 0, .11, e);
      this.eyes.push(e);
    }
    this.brows = [];
    const browM = m(L.age === 'senior' ? '#c8c4bc' : L.hair.color);
    for (const x of [-.36, .36]){ const b = mesh(G.box, browM, .32, .07, .08, x, .38, .92, hg); this.brows.push(b); }
    const nose = mesh(G.sphere, skin, .14, .2, .2, 0, -.08, 1.0, hg);
    if (L.age === 'senior' || Math.random() < .3) nose.scale.set(.17, .24, .25);
    this.mouth = mesh(G.sphere, m('#6a2420', { roughness: .4 }), .26, .05, .08, 0, -.45, .9, hg);
    if (L.female && Math.random() < .5) this.mouth.material = m('#b02838', { roughness: .3 });
    if (L.beard){ const bm = m(L.age === 'senior' ? '#d8d4cc' : L.hair.color, { roughness: 1 });
      if (L.beard === 'full'){ const b = mesh(G.hemi, bm, .92, .8, .75, 0, -.25, .25, hg); b.rotation.x = Math.PI; }
      else if (L.beard === 'goatee') mesh(G.sphere, bm, .25, .3, .2, 0, -.78, .78, hg);
      else { const b = mesh(G.hemi, m(L.hair.color, { transparent: true, opacity: .35 }), 1.02, .75, 1.02, 0, -.12, 0, hg); b.rotation.x = Math.PI; } }
    if (L.mustache){ const mm = mesh(G.capsule, m(L.age === 'senior' ? '#d8d4cc' : L.hair.color, { roughness: 1 }), .1, .4, .1, 0, -.3, .96, hg); mm.rotation.z = Math.PI / 2; }
    if (L.glasses){ const gm = m('#1a1a1a', { metalness: .5, roughness: .3 }); for (const x of [-.36, .36]){ const r = mesh(G.torus, gm, .22, .22, .2, x, .12, .98, hg); r.scale.set(.22, .2, .15); } mesh(G.box, gm, .25, .04, .04, 0, .14, 1.0, hg); }
    if (L.age === 'senior'){ for (const x of [-.36, .36]) mesh(G.box, m('#c89880', { transparent: true, opacity: .5 }), .25, .02, .02, x, -.05, .93, hg); }
    buildHair(hg, L); buildHat(hg, L);
    // apron for staff
    if (opts.apron){
      const ap = mesh(G.box, m(opts.apron, { roughness: .9 }), .36 * W, .62, .02, 0, .05, .16 * W, torso);
      if (opts.apronLabel){ const lb = new THREE.Mesh(new THREE.PlaneGeometry(.26, .07), new THREE.MeshBasicMaterial({ map: opts.apronLabel, transparent: true })); lb.position.set(0, .22, .175 * W); torso.add(lb); }
    }
    g.traverse(o => { if (o.isMesh){ o.castShadow = true; o.userData.char = this; } });
    this.baseSkin = new THREE.Color(L.skin);
    this.lookTarget = null;
  }
  say(dur = 2){ this.speaking = Math.max(this.speaking, dur); }
  setEmote(e, dur = 2.5){ this.emote = e; this.emoteT = dur; }
  update(dt, cam){
    this.t += dt; const t = this.t;
    // walking cycle
    const w = this.walk;
    const sw = Math.sin(t * 8.5) * .55 * w;
    this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
    this.arms[0].rotation.x = -sw * .8; this.arms[1].rotation.x = sw * .8;
    this.root.position.y = Math.abs(Math.cos(t * 8.5)) * .03 * w;
    // idle breathing / sway
    this.torso.scale.set(1, 1 + Math.sin(t * 1.7) * .008, 1);
    this.torso.rotation.z = Math.sin(t * .7) * .015 * (1 - w);
    // arms when idle: hands together / pocket-ish
    if (w < .1 && !this.working){ this.arms[0].rotation.x = THREE.MathUtils.lerp(this.arms[0].rotation.x, -.15, .1); this.arms[1].rotation.x = THREE.MathUtils.lerp(this.arms[1].rotation.x, -.15, .1); }
    if (this.working){ const k = Math.sin(t * 9); this.arms[0].rotation.x = -1.1 + k * .25; this.arms[1].rotation.x = -1.0 - k * .25; }
    // talking
    if (this.speaking > 0){ this.speaking -= dt; this.mouth.scale.y = .05 + Math.abs(Math.sin(t * 16)) * .12; this.head.rotation.x = Math.sin(t * 5) * .05; }
    else { this.mouth.scale.y = THREE.MathUtils.lerp(this.mouth.scale.y, .05, .2); }
    // blinking
    this.blink -= dt; if (this.blink < 0){ this.blink = 2 + Math.random() * 4; }
    const bs = this.blink < .12 ? .1 : 1; for (const e of this.eyes) e.scale.y = bs;
    // emotes
    if (this.emoteT > 0){
      this.emoteT -= dt;
      if (this.emote === 'angry'){ this.brows[0].rotation.z = -.45; this.brows[1].rotation.z = .45; this.skinMat.color.lerp(new THREE.Color('#e86050'), .1); this.arms[1].rotation.x = -1.6 + Math.sin(t * 14) * .4; this.mouth.scale.x = .2; }
      else if (this.emote === 'happy'){ this.brows[0].rotation.z = .15; this.brows[1].rotation.z = -.15; this.root.position.y += Math.abs(Math.sin(t * 10)) * .05; this.mouth.scale.x = .34; this.arms[0].rotation.z = -.6 - Math.abs(Math.sin(t * 8)) * .5; }
      else if (this.emote === 'wave'){ this.arms[1].rotation.z = 2.6; this.arms[1].rotation.x = Math.sin(t * 10) * .3; }
      else if (this.emote === 'think'){ this.arms[1].rotation.x = -2.2; this.head.rotation.z = .12; }
      else if (this.emote === 'shock'){ this.mouth.scale.set(.2, .2, .1); this.brows[0].position.y = .48; this.brows[1].position.y = .48; }
      if (this.emoteT <= 0) this.clearEmote();
    }
    // face the camera / target softly
    if (this.lookTarget){ const p = new THREE.Vector3(); this.head.getWorldPosition(p); const d = this.lookTarget.clone().sub(p); const yaw = Math.atan2(d.x, d.z) - this.group.rotation.y; this.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -.8, .8) * .8; }
  }
  clearEmote(){ this.emote = null; this.brows[0].rotation.z = 0; this.brows[1].rotation.z = 0; this.brows[0].position.y = .38; this.brows[1].position.y = .38; this.mouth.scale.set(.26, .05, .08); this.skinMat.color.copy(this.baseSkin); this.arms[0].rotation.z = -.12; this.arms[1].rotation.z = .12; this.head.rotation.z = 0; }
}

// The two heroes
export function makeHotak(apronLabel){
  const look = { female: false, age: 'adult', skin: '#f0c8a8', height: 1.03, girth: 1.0,
    hair: { style: 'quiff', color: '#3a2618' }, hat: { type: 'none' }, coat: { type: 'peacoat', color: '#1d1d22', color2: '#2a2a30' },
    scarf: '#c8202f', pants: '#1c2230', shoes: '#e8e8e8', gloves: null, glasses: false, beard: 'stubble', mustache: false, bag: null, eyes: '#4a6a3a' };
  return new Character(look, { name: 'Hoťák', apron: '#9a1a22', apronLabel });
}
export function makeDawid(apronLabel){
  const look = { female: false, age: 'senior', skin: '#e8b896', height: 1.0, girth: 1.18,
    hair: { style: 'bald', color: '#8a8480' }, hat: { type: 'flatcap', color: '#6a5a4a', color2: '#5a4a3a' }, coat: { type: 'puffer', color: '#2a3a52', color2: '#1f2a44' },
    scarf: null, pants: '#2a2a2a', shoes: '#3a2214', gloves: null, glasses: true, beard: null, mustache: true, bag: null, eyes: '#2a4a7a' };
  return new Character(look, { name: 'Dawid Kazimierski', apron: '#9a1a22', apronLabel });
}
