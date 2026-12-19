import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, makeSnow, Bulbs, mergeStatic } from './world.js';
import { buildStall } from './stall.js';
import { Tables } from './tables.js';
import { Character, loadFaces, loadPeople, loadAvatars, randomLook, makeHotak, makeDawid, makeFPArms, HOTAK_LOOK, LOD_CAM, LOD_CFG } from './characters.js';
import { Game, RECIPES } from './game.js';
import { Player } from './player.js';
import { DAYS } from './story.js';
import { FLAGS, MENU } from './dialogue.js';
import { TTS } from './tts.js';
import { loadPhotos as T_loadPhotos, setTexScale as T_setTexScale, setPersistCanvases as T_setPersist } from './textures.js';
import { Audio } from './audio.js';
import { Auth } from './auth.js';
import { RARES, RARITY, CATS } from './rares.js';
import { preloadLocal, localSupported, puterSignedIn, puterSignIn, loadPuter, setPuterOK, chromeCheck, chromeDownload, setLocalModel, autoEngine } from './ai.js';

// localStorage may be unavailable (sandboxed frames / private mode) – fall back to memory
try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); } catch { const mem = {}; Object.defineProperty(window, 'localStorage', { value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } }); }
const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', isTouch);
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });   // iOS pinch-zoom of the page
const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
const isPhone = isTouch && Math.min(screen.width, screen.height) < 520;
{ const ob = document.getElementById('objective'); if (ob){ const om = localStorage.getItem('uh_objMini'); if (om === '1' || (om == null && isPhone)) ob.classList.add('mini');
  ob.addEventListener('click', e => { e.stopPropagation(); const m = ob.classList.toggle('mini'); localStorage.setItem('uh_objMini', m ? '1' : '0'); }); } }
const DEFAULTS = {
  quality: isTouch ? 'medium' : 'high', res: Math.min(window.devicePixelRatio || 1, 1.5), autoRes: true, shadows: true, bloom: !isTouch, snow: true, crowd: 30, fov: 68, tod: 'night', fps: false,
  musicVol: .5, sfxVol: .8, voiceVol: 1, tts: 'browser', elKey: '', elModel: 'eleven_multilingual_v2',
  aiOn: true, aiProvider: 'auto', localModel: 'fast', aiLocalAuto: false, puterModel: 'gpt-4o-mini', gpuPref: 'high', aiKey: '', aiModel: 'claude-opus-5-5', langs: ['de', 'pl', 'cs', 'en'],
  difficulty: 'normal', subs: true, hints: true, vibe: true, sens: 1, uiScale: isPhone ? .72 : 1,
};
const applyUi = v => { document.documentElement.style.setProperty('--hz', v); const e = document.getElementById('sUiV'); if (e) e.textContent = Math.round(v * 100) + ' %'; };
const LS_SET = 'uh_settings2';
const app = window.app = {
  settings: (() => { const sv = JSON.parse(localStorage.getItem(LS_SET) || '{}'); if (sv.v !== 13){ if (sv.tts === 'puter' || !sv.tts) sv.tts = 'browser'; delete sv.res; delete sv.crowd; delete sv.bloom; delete sv.quality; if (!sv.aiKey || sv.aiProvider !== 'claude'){ delete sv.aiOn; delete sv.aiProvider; } sv.v = 13; } const st = { ...DEFAULTS, ...sv }; st.crowd = Math.min(34, Math.max(30, +st.crowd || 30)); return st; })(),   // v8.4: at least 30 people on the square
  days: DAYS, colliders: [], save: null, view: 'menu', isTouch,
};
applyUi(app.settings.uiScale ?? 1);

TTS.settings = app.settings;
const setLoad = (p, t) => { $('loadbar').style.width = p + '%'; if (t) $('loadtxt').textContent = t; };
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------- renderer ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: ({ high: 'high-performance', default: 'default', low: 'low-power' })[app.settings.gpuPref || 'high'], stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
app.renderer = renderer;
{ const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); app.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'neznámá'; app.weakGpu = /Intel|UHD|Iris|SwiftShader|Basic Render|llvmpipe/i.test(app.gpu) && !/NVIDIA|GeForce|RTX|GTX|Radeon RX|Arc/i.test(app.gpu); }
const scene = app.scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#3a4568', .018);
const camera = app.camera = new THREE.PerspectiveCamera(app.settings.fov, innerWidth / innerHeight, .08, 900);
camera.position.set(.3, 2.6, 11.5);

const hemi = new THREE.HemisphereLight('#7f93c8', '#2a2018', .8); scene.add(hemi);
const moon = new THREE.DirectionalLight('#a8b8ff', .9); moon.position.set(-10, 18, 12); moon.castShadow = true;
Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 50 }); moon.shadow.bias = -.0005; moon.shadow.normalBias = .03;
scene.add(moon); scene.add(moon.target); moon.target.position.set(0, 0, 2);
const treeLight = { visible: false, intensity: 0 };

// first-person viewmodel (arms + held item) lives in its own scene, drawn on top with a cleared depth buffer
const fpScene = new THREE.Scene(), fpCamera = new THREE.PerspectiveCamera(app.settings.fov, innerWidth / innerHeight, .02, 5);
const fpHemi = new THREE.HemisphereLight('#c8d4ff', '#4a3a2a', 1.4); fpScene.add(fpHemi);
const fpSun = new THREE.DirectionalLight('#ffe2b8', 1.6); fpSun.position.set(-.5, 1, .8); fpScene.add(fpSun);
const rtSamples = renderer.capabilities.isWebGL2 && !isTouch ? 4 : 0;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: rtSamples }));
composer.addPass(new RenderPass(scene, camera));
const fpPass = new RenderPass(fpScene, fpCamera); fpPass.clear = false; fpPass.clearDepth = true; composer.addPass(fpPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .5, .45, .9);
composer.addPass(bloom); composer.addPass(new OutputPass());

let snow = null, dynScale = 1;
const basePR = () => { const s = app.settings, q = s.quality; return Math.min(s.res, q === 'potato' ? .6 : q === 'low' ? .9 : q === 'medium' ? 1.5 : q === 'high' ? 2 : 2.5); };
function applyPR(){ const pr = Math.max(app.settings.quality === 'potato' ? .4 : .5, basePR() * dynScale); renderer.setPixelRatio(pr); composer.setPixelRatio(pr); resize(); }
function applyGfx(){
  const s = app.settings, q = s.quality;
  renderer.shadowMap.enabled = s.shadows && q !== 'low' && q !== 'potato';
  const pot = q === 'potato'; Object.assign(LOD_CFG, pot ? { near: 20, out: 16, half: 144 } : { near: 64, out: 49, half: 576 });
  camera.far = pot ? 80 : 900; camera.updateProjectionMatrix(); app.updDist = pot ? 400 : 900;
  renderer.shadowMap.type = q === 'ultra' || q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;   // v7.3: cheaper filtering below high
  { const n = rtSamples ? (q === 'ultra' ? 4 : q === 'high' ? 2 : 0) : 0; for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== n){ rt.samples = n; rt.dispose(); } }
  const sm = q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024; moon.shadow.mapSize.set(sm, sm); moon.shadow.map?.dispose(); moon.shadow.map = null;
  renderer.shadowMap.needsUpdate = true;
  scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  bloom.enabled = s.bloom && (q === 'high' || q === 'ultra');
  if (snow){ scene.remove(snow); snow.geometry.dispose(); snow = null; }
  if (s.snow) snow = makeSnow(scene, { potato: 200, low: 500, medium: 1200, high: 2500, ultra: 4500 }[q]);
  $('fps').classList.toggle('hidden', !s.fps);
  dynScale = 1; applyPR();
}
function resize(){
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = Math.min(100, app.settings.fov * (w / h < 1 ? 1.35 : 1)); camera.updateProjectionMatrix();
  fpCamera.aspect = camera.aspect; fpCamera.fov = camera.fov; fpCamera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- world ----------
app.solids = [];
const ctx = app.ctx = { animated: [], colliders: app.colliders, solids: app.solids, firs: [], quality: app.settings.quality, glow: [], glowSprites: [] };
let bulbs, stall, game, hotak, dawid, player;
const peds = [];

async function build(){
  setLoad(10, 'Dláždíme Untermarkt…'); await frame();
  bulbs = ctx.bulbs = new Bulbs(scene, 6000);
  await Promise.all([T_loadPhotos(), loadFaces(), loadPeople(), loadAvatars()]);
  T_setTexScale(app.settings.quality === 'potato' ? .4 : isTouch ? .6 : app.settings.quality === 'low' ? .6 : 1); T_setPersist(isTouch);
  buildWorld(scene, ctx);
  setLoad(45, 'Stavíme stánek U Hoťáka…'); await frame();
  stall = app.stall = buildStall(scene, ctx);
  app.tables = new Tables(scene, ctx);
  setLoad(58, 'Optimalizujeme scénu…'); await frame();
  const m = mergeStatic(scene, new Set([...ctx.glow.map(g => g.m), ctx.skyline].filter(Boolean))); console.info('merged', m);
  setLoad(65, 'Hoťák a Dawid se oblékají…'); await frame();
  hotak = makeHotak(); hotak.group.position.set(-1.2, .18, .4); scene.add(hotak.group);
  dawid = makeDawid(); dawid.group.position.set(2.85, .18, .35); scene.add(dawid.group);
  player = app.player = new Player(hotak, ctx.solids);
  player.fp = makeFPArms(HOTAK_LOOK); for (const a of [player.fp.R, player.fp.L]){ a.mesh.visible = false; } /* hands hidden; pivots stay so held items still show */ fpScene.add(player.fp.group); player.fp.group.visible = false; player.mode = isTouch ? 'fp' : 'fp';
  setLoad(80, 'Na trh přicházejí lidé…'); await frame();
  for (let i = 0; i < 34; i++){ const c = new Character(randomLook()); c.shadows(false); c.group.visible = false; scene.add(c.group); peds.push({ c, t: null, pause: 0, claimed: false, clear: 0, placed: false }); }
  app.peds = peds;
  game = app.game = new Game(app); game.setStaff(hotak, dawid, player);
  app.renderOrders = () => game.renderOrders();
  applyGfx(); applyTOD(app.settings.tod);
  setLoad(95, 'Zapínáme světýlka…'); await frame();
  renderer.compile(scene, camera);
}

// ambient pedestrians (they walk around the stall, never through it)
const WANDER = [[-12, 4], [-12, 14], [10, 3], [9, 15], [-4, 10], [3, 7], [0, 15], [-14, -8], [13, -8], [6, -9], [-7, -9], [2, 18], [-5, 5.5], [6, 5]];
const tmpV = new THREE.Vector3(); const SPOT_XZ = [[-1.5, 2.4], [1.5, 2.4]];
function blocked(x, z, m = .9){
  for (const s of ctx.solids){ if (s.off) continue;
    if (s.r){ if (Math.hypot(x - s.x, z - s.z) < s.r + m) return true; }
    else if (s.box){ const [x0, x1, z0, z1] = s.box; if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) return true; } }
  return false;
}
function pickTarget(p, near){
  for (let k = 0; k < 14; k++){
    let x, z;
    if (near && k < 8){ const a = Math.random() * 6.28, r = 3 + Math.random() * 6; x = p.c.group.position.x + Math.cos(a) * r; z = p.c.group.position.z + Math.sin(a) * r; }
    else { const w = WANDER[Math.floor(Math.random() * WANDER.length)]; x = w[0] + (Math.random() - .5) * 3; z = w[1] + (Math.random() - .5) * 3; }
    if (x < -17 || x > 17 || z < -8 || z > 21) continue;
    if (!blocked(x, z, 1.1) && Math.hypot(x - 0, z - 0) > 2.2) return p.t = new THREE.Vector3(x, 0, z);
  }
  return p.t = new THREE.Vector3(0, 0, 10);
}
function updatePeds(dt){
  const n = Math.min(peds.length, Math.max(app.settings.crowd, 30));
  peds.forEach((p, i) => {
    const on = i < n || p.claimed; p.c.group.visible = on; if (!on) return;
    if (p.claimed) return;                                   // the game moves customers itself
    if (p.clear > 0){ p.clear -= dt; if (p.clear <= 0){ p.c.holding = false; p.c.isCustomer = false; p.c.hand.clear(); } }
    const g = p.c.group.position;
    if (!p.t){
      if (!p.placed){ const a = WANDER[Math.floor(Math.random() * WANDER.length)]; for (let k = 0; k < 10; k++){ const x = a[0] + Math.random() * 3, z = a[1] + Math.random() * 3; if (!blocked(x, z, .8)){ g.set(x, 0, z); break; } } p.placed = true; }
      pickTarget(p); p.pause = 0; p.px = g.x; p.pz = g.z; p.pt = 0; p.speed = 0;
    }
    p.prev ??= new THREE.Vector3(); p.prev.copy(g);
    let want = 0;
    if (p.pause > 0){ p.pause -= dt; }
    else {
      const d = tmpV.copy(p.t).sub(g); d.y = 0; const dist = d.length();
      if (dist < .5){ pickTarget(p); p.pause = Math.random() < .45 ? 2 + Math.random() * 5 : 0; p.pt = 0; p.px = g.x; p.pz = g.z; }
      else {
        // stuck watchdog: no real progress in 1.6 s → new target somewhere else
        p.pt += dt; if (p.pt > 1.6){ if (Math.hypot(g.x - p.px, g.z - p.pz) < .7){ pickTarget(p, true); } p.pt = 0; p.px = g.x; p.pz = g.z; }
        const s = d.multiplyScalar(1 / dist);
        for (const col of ctx.solids){ if (col.off) continue;
          if (col.r){ const ox = g.x - col.x, oz = g.z - col.z, l = Math.hypot(ox, oz); if (l < col.r + 1.1 && l > 0){ const k = (col.r + 1.1 - l) * 1.4; s.x += ox / l * k - oz / l * k * .6; s.z += oz / l * k + ox / l * k * .6; } }   // slide around, don't bounce back
          else if (col.box){ const [x0, x1, z0, z1] = col.box; const cx = THREE.MathUtils.clamp(g.x, x0, x1), cz = THREE.MathUtils.clamp(g.z, z0, z1), ox = g.x - cx, oz = g.z - cz, l = Math.hypot(ox, oz);
            if (l < 1 && l > 1e-4){ const k = (1 - l) * 1.6; s.x += ox / l * k; s.z += oz / l * k; } } }
        for (const c of game?.customers || []){ const cp = c.char.group.position, ox = g.x - cp.x, oz = g.z - cp.z, l = Math.hypot(ox, oz); if (l < 1.2 && l > 0){ s.x += ox / l * 1.6; s.z += oz / l * 1.6; } }
        for (const sp of SPOT_XZ){ const ox = g.x - sp[0], oz = g.z - sp[1], l = Math.hypot(ox, oz); if (l < 1.1 && l > 0){ s.x += ox / l * 1.6; s.z += oz / l * 1.6; } }
        if (player){ const ox = g.x - player.pos.x, oz = g.z - player.pos.z, l = Math.hypot(ox, oz); if (l < .9 && l > 0){ s.x += ox / l * 1.6; s.z += oz / l * 1.6; } }
        s.y = 0; s.normalize(); want = p.spd ??= .9 + Math.random() * .5; g.addScaledVector(s, dt * want);
        const yaw = Math.atan2(s.x, s.z); let dy = yaw - p.c.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.c.group.rotation.y += dy * Math.min(1, dt * 7);
      }
    }
    p.want = want;
  });
  separatePeds(dt);
  // animate from the REAL displacement (so legs never "run on the spot" while being pushed back)
  peds.forEach(p => {
    if (!p.c.group.visible || p.claimed || !p.prev) return;
    const g = p.c.group.position, v = Math.hypot(g.x - p.prev.x, g.z - p.prev.z) / Math.max(dt, 1e-3);
    p.speed = (p.speed || 0) + (v - p.speed) * Math.min(1, dt * 6);
    p.c.walk = THREE.MathUtils.clamp(p.speed / 1.1, 0, 1.3);
    if (g.distanceToSquared(camera.position) < (app.updDist || 900)) p.c.update(dt);
  });
}
// hard collision resolve: nobody walks through lamp posts, benches, the pyramid, the stall, or each other
const crowdPts = [];
function separatePeds(dt){
  crowdPts.length = 0;
  const claimedPts = new Set();
  for (const p of peds) if (p.c.group.visible){ crowdPts.push(p.c.group.position); if (p.claimed) claimedPts.add(p.c.group.position); }
  if (game) for (const c of game.customers) if (!c.ped) crowdPts.push(c.char.group.position);
  if (player && app.view === 'game') crowdPts.push(player.pos);
  for (let i = 0; i < crowdPts.length; i++){
    const a = crowdPts[i];
    for (let j = i + 1; j < crowdPts.length; j++){
      const b = crowdPts[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 < .2916 && d2 > 1e-6){ const d = Math.sqrt(d2), push = (.54 - d) * .5; const nx = dx / d, nz = dz / d; if (b !== player?.pos) { b.x += nx * push; b.z += nz * push; } if (a !== player?.pos){ a.x -= nx * push; a.z -= nz * push; } }
      else if (d2 <= 1e-6){ a.x += .05; b.x -= .05; }
    }
    if (a === player?.pos) continue;
    for (const sol of ctx.solids){
      if (sol.off) continue;
      if (sol.r){ const ox = a.x - sol.x, oz = a.z - sol.z, l = Math.hypot(ox, oz), m = sol.r + .32; if (l < m && l > 1e-5){ a.x = sol.x + ox / l * m; a.z = sol.z + oz / l * m; } }
      else if (sol.box){ const [x0, x1, z0, z1] = sol.box, m = .32; if (a.x > x0 - m && a.x < x1 + m && a.z > z0 - m && a.z < z1 + m){ const dl = a.x - (x0 - m), dr = (x1 + m) - a.x, dt_ = a.z - (z0 - m), db = (z1 + m) - a.z, mn = Math.min(dl, dr, dt_, db); if (mn === dl) a.x = x0 - m; else if (mn === dr) a.x = x1 + m; else if (mn === dt_) a.z = z0 - m; else a.z = z1 + m; } }
    }
  }
}
// ambient greetings from passers-by
const GREET = {
  de: [['Hallo! Schöner Stand!', 'Ahoj! Pěkný stánek!'], ['Guten Abend!', 'Dobrý večer!'], ['Das riecht aber lecker!', 'To voní!']],
  pl: [['Cześć! Fajna budka!', 'Ahoj! Super stánek!'], ['Dobry wieczór!', 'Dobrý večer!'], ['Ale pachnie!', 'Ten ale voní!']],
  cs: [['Ahoj! Super stánek!', 'Ahoj! Super stánek!'], ['Dobrý večer!', 'Dobrý večer!'], ['To voní už odtud!', 'To voní už odtud!']],
  en: [['Hi! Nice stall!', 'Ahoj! Pěkný stánek!'], ['Smells amazing!', 'Voní to skvěle!'], ['Merry Christmas!', 'Veselé Vánoce!']],
};
let greetT = 6;
function ambientGreetings(dt){
  if (!player || app.view !== 'game' || !game.running) return;
  greetT -= dt; if (greetT > 0) return;
  const P = player.pos; let best = null, bd = 12;
  for (const p of peds){ if (p.claimed || !p.c.group.visible) continue; const d = p.c.group.position.distanceTo(P); if (d < bd && d > 1.2){ bd = d; best = p; } }
  if (!best) { greetT = 4; return; }
  greetT = 14 + Math.random() * 16;
  const langs = app.settings.langs?.length ? app.settings.langs : ['de', 'pl', 'cs', 'en']; const lang = langs[Math.floor(Math.random() * langs.length)], L = GREET[lang], l = L[Math.floor(Math.random() * L.length)];
  best.pause = 3; best.c.setEmote?.('wave', 1.5); best.c.say?.(2.5);
  app.sub('Kolemjdoucí', lang, l[0], l[1], '');
}

// ---------- time of day ----------
const TOD = {
  night: { fog: '#3a4568', fd: .018, hemiS: '#7f93c8', hemiG: '#2a2018', hemi: .8, moon: '#a8b8ff', moonI: .9, moonP: [-10, 18, 12], exp: 1.05, bloom: .5, bright: 1, tree: 16, skyline: '#141c33', fpH: 1.2, fpS: 1.3 },
  day:   { fog: '#c4d4e4', fd: .0085, hemiS: '#dbe8ff', hemiG: '#8a8274', hemi: 1.5, moon: '#fff0d4', moonI: 2.6, moonP: [14, 24, 9], exp: .95, bloom: .12, bright: .08, tree: 0, skyline: '#8294ae', fpH: 1.9, fpS: 2.4 },
};
function applyTOD(mode){
  const T = TOD[mode] || TOD.night, day = mode === 'day'; app.settings.tod = day ? 'day' : 'night';
  scene.fog.color.set(T.fog); scene.fog.density = T.fd;
  hemi.color.set(T.hemiS); hemi.groundColor.set(T.hemiG); hemi.intensity = T.hemi;
  moon.color.set(T.moon); moon.intensity = T.moonI; moon.position.set(...T.moonP);
  renderer.toneMappingExposure = T.exp; bloom.strength = T.bloom; if (bulbs) bulbs.uBright.value = T.bright;
  treeLight.visible = !day; treeBase = T.tree;
  for (const g of ctx.glow) g.m.emissiveIntensity = day ? g.day : g.night;
  for (const g of ctx.glowSprites) g.s.material.opacity = day ? g.day : g.night;
  renderer.setClearColor(T.fog);
  for (const g of ctx.glowSprites) g.s.userData.reg = true;
  scene.traverse(o => { if (o.isSprite && o.material.blending === THREE.AdditiveBlending && !o.userData.reg){ o.userData.nOp ??= o.material.opacity; o.material.opacity = day ? o.userData.nOp * .06 : o.userData.nOp; } });
  for (const g of ctx.glowSprites) g.s.userData.reg = true;
  if (ctx.sky){ const u = ctx.sky.material.uniforms; u.uDay.value = day ? 1 : 0; u.uFog.value.set(T.fog); }
  if (ctx.skyline) ctx.skyline.color.set(T.skyline);
  if (ctx.stallLight) ctx.stallLight.intensity = day ? 4 : 13;
  fpHemi.intensity = T.fpH; fpSun.intensity = T.fpS;
  renderer.shadowMap.needsUpdate = true;
  document.querySelectorAll('[data-tod]').forEach(b => b.classList.toggle('on', b.dataset.tod === app.settings.tod));
  if ($('sTod')) $('sTod').value = app.settings.tod;
}
app.setTOD = m => { applyTOD(m); localStorage.setItem(LS_SET, JSON.stringify(app.settings)); };
let treeBase = 16;

// ---------- camera ----------
const VIEWS = {
  menu: { pos: new THREE.Vector3(.4, 2.5, 11.8), look: new THREE.Vector3(-.4, 2.6, -2) },
  front: { pos: new THREE.Vector3(.3, 2.2, 9), look: new THREE.Vector3(0, 1.6, 0) },
};
const cam = { pos: VIEWS.menu.pos.clone(), look: VIEWS.menu.look.clone(), orbit: { az: .3, el: .35, r: 16 } };
function updateCamera(dt, t){
  if (app.view === 'game'){ player.updateCamera(camera, dt); cam.pos.copy(camera.position); cam.look.copy(player.camLook); return; }
  let tp, tl;
  if (app.view === 'menu'){ tp = VIEWS.menu.pos.clone().add(new THREE.Vector3(Math.sin(t * .08) * 1.6, Math.sin(t * .11) * .3, Math.cos(t * .08) * .6)); tl = VIEWS.menu.look; }
  else if (app.view === 'photo'){ const o = cam.orbit; tl = new THREE.Vector3(0, 2, 2); tp = new THREE.Vector3(Math.sin(o.az) * Math.cos(o.el) * o.r, Math.sin(o.el) * o.r + 1, Math.cos(o.az) * Math.cos(o.el) * o.r + 2); }
  else { tp = cam.storyPos || VIEWS.front.pos; tl = cam.storyLook || VIEWS.front.look; }
  const k = 1 - Math.pow(.03, dt);
  cam.pos.lerp(tp, k); cam.look.lerp(tl, k);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
}

// ---------- input ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const ptrs = new Map(); let joyId = null, joyO = null;
const joyEl = $('joy'), knob = joyEl.querySelector('i');
const inGame = () => app.view === 'game' && game?.running;
// --- pointer lock (desktop first-person look)
const locked = () => document.pointerLockElement === canvas;
let wantUnlock = false, lastEsc = -1e9;
const lockPtr = () => { try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}); } catch {} };
const unlockPtr = () => { if (locked()){ wantUnlock = true; document.exitPointerLock(); } };
app.uiOpen = () => { unlockPtr(); };
app.uiClose = () => {};
app.uiCrank = () => {};
const syncLockHint = () => $('lockHint')?.classList.toggle('on', !isTouch && inGame() && !locked() && !game.chatWith && $('modal').classList.contains('show') === false && $('pos').classList.contains('hidden') && $('book').classList.contains('hidden'));
document.addEventListener('pointerlockchange', () => {
  if (!locked() && inGame() && !wantUnlock && !game.chatWith){ if (performance.now() - lastEsc < 700) pause(); else app.toast('Klikni do scény = zpět do hry · Esc znovu = pauza'); }
  wantUnlock = false; syncLockHint();
});
canvas.addEventListener('pointerdown', e => {
  Audio.init(); Audio.resume();
  if (e.pointerType !== 'touch' && e.button !== 0){ e.preventDefault(); if (e.button === 2 && inGame() && locked()){ const c = nearestCustomer(); if (c) game.openChat(c); else if (game.held) game.trash(); else app.toast('Pravé tlačítko: popovídat si se zákazníkem / vyhodit věc z ruky'); } return; }   // pravé tlačítko = popovídat (nebo vyhodit věc z ruky)
  const touch = e.pointerType === 'touch';
  if (!touch && inGame()){ if (!locked()){ lockPtr(); return; } e.preventDefault(); game.usePrimary(); return; }
  if (inGame() && touch && joyId == null && e.clientX < innerWidth * .45){
    joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY }; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.classList.add('on'); knob.style.transform = '';
    player.path = null; return;
  }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0 });
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (locked() && inGame()){ if (game.crankOn) game.crankMove(e.movementX, e.movementY); else player.look(e.movementX * app.settings.sens, e.movementY * app.settings.sens); return; }
  if (e.pointerId === joyId){
    let dx = e.clientX - joyO.x, dy = e.clientY - joyO.y; const l = Math.hypot(dx, dy), max = 55;
    if (l > max){ dx *= max / l; dy *= max / l; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; player.joy.set(dx / max, dy / max); return;
  }
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 2 && app.view === 'photo'){ const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a.lx - b.lx, a.ly - b.ly); p.lx = e.clientX; p.ly = e.clientY; const [c, d] = [...ptrs.values()]; const d1 = Math.hypot(c.lx - d.lx, c.ly - d.ly); cam.orbit.r = THREE.MathUtils.clamp(cam.orbit.r * d0 / (d1 || 1), 4, 34); return; }
  const mx = e.clientX - p.lx, my = e.clientY - p.ly; p.lx = e.clientX; p.ly = e.clientY; p.moved += Math.abs(mx) + Math.abs(my);
  if (app.view === 'photo'){ cam.orbit.az -= mx * .005; cam.orbit.el = THREE.MathUtils.clamp(cam.orbit.el + my * .004, .05, 1.3); }
  else if (inGame()){ const s = app.settings.sens * (e.pointerType === 'touch' ? 1.3 : 1); player.look(mx * s, my * s); }
});
const endPtr = e => {
  if (e.pointerType !== 'touch' && locked()){ game.releaseHold(); return; }
  if (e.pointerId === joyId){ joyId = null; player.joy.set(0, 0); joyEl.classList.remove('on'); return; }
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (!p || e.type === 'pointercancel' || p.moved > 10 || performance.now() - p.t > 450 || !inGame() || e.pointerType !== 'touch') return;
  // tap / click → walk to the clicked station or talk to the clicked customer
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  const custs = game.customers.filter(c => c.state === 'wait' || c.state === 'order' || c.state === 'topay');
  const targets = [...Object.values(stall.stations).map(s => s.hit), ...custs.map(c => c.char.group)];
  const hit = ray.intersectObjects(targets, true)[0]; if (!hit) return;
  let o = hit.object; while (o && !o.userData.station && !custs.some(c => c.char.group === o)) o = o.parent;
  if (!o) return;
  if (o.userData.station){ const k = o.userData.station; if (game.target?.key === k) game.usePrimary(); else game.walkToStation(k); }
  else { const c = custs.find(c => c.char.group === o); if (c.state === 'topay') game.openPOS(c); else if (game.target?.c === c) game.openChat(c); else game.walkToCustomer(c); }
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { if (app.view === 'photo') cam.orbit.r = THREE.MathUtils.clamp(cam.orbit.r + e.deltaY * .01, 4, 34); else if (inGame()) player.zoom(e.deltaY * .003); }, { passive: true });
addEventListener('contextmenu', e => e.preventDefault(), true);
addEventListener('auxclick', e => e.preventDefault(), true);
canvas.addEventListener('mousedown', e => { if (e.button !== 0) e.preventDefault(); });

const nearestCustomer = () => { if (game.target?.kind === 'cust') return game.target.c; let b = null, bd = 1e9; for (const c of game.customers){ if (c.state !== 'wait') continue; const d = c.char.group.position.distanceTo(player.pos); if (d < bd){ bd = d; b = c; } } return b; };
addEventListener('keydown', e => {
  if (e.key === 'Escape') lastEsc = performance.now();
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT'){ if (e.key === 'Escape'){ e.target.blur(); game?.closeChat(); } return; }
  if (app.view === 'photo' && e.key === 'Escape') return exitPhoto?.();
  if (app.view !== 'game') return;
  if (!$('book').classList.contains('hidden')){ if (e.key === 'Escape' || e.code === 'KeyR') toggleBook(false); return; }
  if (game.posC){ if (e.key === 'Escape') game.closePOS(); return; }
  if (!game.running) return;
  player.keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') game.usePrimary();
  const n = +e.key; if (n >= 1 && n <= 7) game.useOption(n - 1);
  if (e.code === 'KeyX' || e.code === 'KeyQ') game.trash();
  if (e.code === 'KeyR') toggleBook(true);
  if (e.code === 'KeyV') toggleCam();
  if (e.code === 'KeyT' || e.code === 'KeyC'){ const c = nearestCustomer(); if (c) game.openChat(c); }
  if (e.key === 'Escape'){ if (game.chatWith) game.closeChat(); else pause(); }
});
addEventListener('keyup', e => { player?.keys.delete(e.code); if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Digit')) game?.releaseHold(); });
addEventListener('blur', () => { player?.keys.clear(); game?.releaseHold(); });
$('mUse').addEventListener('pointerdown', e => { e.preventDefault(); Audio.resume(); game.usePrimary(); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('mUse').addEventListener(ev, () => game.releaseHold());
$('mTalk').onclick = () => { const c = nearestCustomer(); if (c) game.openChat(c); else app.toast('Žádný zákazník nečeká'); };

// ---------- HUD helpers ----------
app.toast = (t, cls = '', long = 0) => { const d = document.createElement('div'); d.className = 'toast ' + cls + (long ? ' long' : ''); d.textContent = t; if (long) d.style.animationDuration = long + 's'; $('toast').appendChild(d); for (const c of [...$('toast').children]){ if ($('toast').children.length <= 3) break; if (!c.classList.contains('long') || c === d) c.remove(); } setTimeout(() => d.remove(), long ? long * 1000 + 200 : 1900); };   // long: an important alert that stays on screen
app.sub = (name, lang, text, tr, cls = '') => {
  if (!app.settings.subs) return;
  const d = document.createElement('div'); d.className = 'sub-line ' + cls;
  d.innerHTML = `<div class="n"></div><div class="o"></div>${tr ? '<div class="t"></div>' : ''}`;
  d.querySelector('.n').textContent = name + ' ' + (FLAGS[lang] || ''); d.querySelector('.o').textContent = text; if (tr) d.querySelector('.t').textContent = '🇨🇿 ' + tr;
  $('subs').appendChild(d); while ($('subs').children.length > 2) $('subs').firstChild.remove();
  setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4500 + text.length * 45);
};

// recipe book
function renderBook(){
  const menu = game?.menu || ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'];
  $('bookBody').innerHTML = Object.entries(RECIPES).map(([k, r]) => `<div class="recipe${menu.includes(k) ? '' : ' off'}"><h3>${r.icon} ${r.name} <small>${MENU[k].price.toFixed(2).replace('.', ',')} €${menu.includes(k) ? '' : ' · zatím ne v menu'}</small></h3><ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`).join('') +
    `<div class="recipe ctrl"><h3>🎮 Ovládání</h3>${isTouch ? '<p>Levý palec = joystick (chůze), pravá strana = rozhlížení. Zaměř křížek na věc a stiskni velké tlačítko ✋. U lisu toč pákou prstem v kroužku, nalévání = podrž tlačítko. Klepnutí na stanici = dojdeš k ní.</p>' : '<p><kbd>W A S D</kbd> chůze · <kbd>Shift</kbd> běh · myš = rozhlížení (klikni do scény = zamknout myš)<br><kbd>E</kbd> / levé tlačítko = použít (nalévání: <b>drž</b>) · <kbd>1–7</kbd> volby · <kbd>X</kbd> vyhodit · <kbd>T</kbd> popovídat · <kbd>V</kbd> 1./3. osoba · <kbd>R</kbd> recepty · <kbd>Esc</kbd> pauza</p><p>U lisu: klikni a <b>toč myší dokola</b> (jako klikou), pak ✂️ odřízni.</p>'}</div>`;
}
function toggleBook(on){ if (on){ unlockPtr(); renderBook(); $('book').classList.remove('hidden'); if (game){ game.running = false; player.keys.clear(); } } else { $('book').classList.add('hidden'); if (game && app.view === 'game' && !$('modal').classList.contains('show')) game.running = true; } syncLockHint(); }
$('hudBook').onclick = () => toggleBook(true); $('bookClose').onclick = () => toggleBook(false);
function toggleCam(){ player.mode = player.mode === 'tp' ? 'fp' : 'tp'; game?.renderHeld(); app.toast(player.mode === 'fp' ? '👁 Pohled 1. osoby' : '🎥 Pohled 3. osoby'); }
$('hudCam').onclick = toggleCam;

// ---------- screens ----------
function show(id){ for (const s of ['loading', 'auth', 'menu', 'settings', 'modal']) $(s).classList.toggle('show', s === id); }
function enterMenu(){
  app.view = 'menu'; show('menu'); $('hud').classList.add('hidden'); $('chat').classList.add('hidden'); $('book').classList.add('hidden'); game?.stop();
  for (const c of [...game.customers]) game.dropCustomer(c); game.customers = [];
  unlockPtr(); syncLockHint();
  hotak.group.visible = true; hotak.group.position.set(-1.2, .18, .4); hotak.group.rotation.y = 0; hotak.walk = 0; dawid.group.position.set(2.85, .18, .35); dawid.group.rotation.y = 0;
  { const nm = String(Auth.user?.name || 'Host').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('menuUser').innerHTML = `${ic('user')}<span><b>${nm}</b><small>${cloudLine()}</small></span>`; $('btnLogout').querySelector('span').textContent = Auth.user?.uid === 'guest' ? 'Přihlásit' : 'Odhlásit';
    const d = app.save?.story?.day; $('mmStoryInfo').textContent = d ? `Pokračovat · večer ${Math.min(5, d + 1)} z 5` : 'Pět večerů u stánku s tátou'; }
}
app.persist = (now = false) => { if (!app.save) app.save = {}; app.save.money = game.money; app.save.rep = game.rep; Auth.save(app.save, now); };
// send a pending cloud save right away when the app is closed or sent to the background (phones!)
addEventListener('pagehide', () => Auth.flush());
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden'){ if (app.save && app.view === 'game') app.persist(true); else Auth.flush(); }
  else if (app.view === 'menu' && Auth.isCloudUser()){ const s = await Auth.load(); if (s){ app.save = s; enterMenu(); } }   // progress from another device
});
const cloudLine = () => { const u = Auth.user; if (!u) return ''; if (u.uid === 'guest') return 'Postup jen v tomto zařízení';
  if (!Auth.cloud) return 'Lokální účet · jen v tomto zařízení';
  const st = Auth.status; const t = st.at ? new Date(st.at).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) : '';
  return st.state === 'cloud' ? `Uloženo v cloudu ${t}` : st.state === 'saving' ? 'Ukládám do cloudu…' : st.state === 'error' ? `Cloud nedostupný (${st.err || 'chyba'}) – uloženo v zařízení` : 'Účet v cloudu'; };
Auth.onStatus = st => { const el = document.querySelector('#menuUser small'); if (el) el.textContent = cloudLine(); if (st.state === 'error' && !app._cloudErrShown){ app._cloudErrShown = true; app.toast?.('Cloud: uložení selhalo, postup je zatím v zařízení', 'bad'); } };

async function startStory(){
  const s = app.save.story || (app.save.story = { day: 0 });
  if (s.day >= DAYS.length) s.day = 0;
  const day = DAYS[s.day];
  await cutscene(day.intro);
  beginPlay('story', day);
}
const AI_NAMES = { chrome: 'vestavěná AI Chrome (v zařízení, bez limitu)', local: 'lokální model na tvé GPU', free: 'online AI (Pollinations)', offline: 'offline mozek zákazníků' };
const aiStat = t => { if ($('aiStatus')) $('aiStatus').textContent = t; };
function startLocal(){
  if (!localSupported()){ app.toast('Tvůj prohlížeč nemá WebGPU – lokální model nejde, zákazníci použijí jinou AI'); return; }
  setLocalModel(app.settings.localModel);
  let last = -1; preloadLocal(p => { const pc = Math.round((p.progress || 0) * 100); if (pc !== last && pc % 10 === 0){ last = pc; aiStat(`AI model: ${p.text || pc + ' %'}`); if ($('aiDlState')) $('aiDlState').textContent = pc + ' %'; } })
    .then(() => { app.toast('🧠 AI zákazníci běží v tvém zařízení – zdarma a bez limitu', 'good'); aiStat('AI: lokální model připraven ✓'); app.settings.aiLocalAuto = true; localStorage.setItem(LS_SET, JSON.stringify(app.settings)); })
    .catch(() => app.toast('AI model se nepodařilo načíst – použije se jiná AI', 'bad'));
}
app.loadAI = async () => {
  const s = app.settings; if (!s.aiOn) return;
  if (s.aiProvider === 'auto' || s.aiProvider === 'chrome'){
    const a = await chromeCheck();
    if (a === 'downloadable' && s.aiProvider === 'chrome') chromeDownload().catch(() => {});
    if (a !== 'available' && (s.aiLocalAuto || s.aiProvider === 'local')) startLocal();
    aiStat('AI teď mluví přes: ' + AI_NAMES[autoEngine()]);
    return;
  }
  if (s.aiProvider === 'puter'){
    try { const ok = await puterSignedIn(); setPuterOK(ok); aiStat(ok ? 'Puter AI: přihlášen ✓' : 'Puter AI: nepřihlášen'); if (!ok) app.toast('Puter: nepřihlášen – zákazníci použijí offline mozek'); } catch { app.toast('Puter AI nedostupná – offline mozek', 'bad'); }
    return;
  }
  if (s.aiProvider === 'local') startLocal();
};
function beginPlay(mode, day){
  app.loadAI();
  show(null); app.view = 'game';
  $('hud').classList.remove('hidden');
  game.money = app.save.money || 0; game.rep = app.save.rep ?? 50;
  game.start(mode, day);
  Audio.play('bell');
  if (!localStorage.getItem('uh_ctrl_seen')) showControls();
}
function showControls(){
  game.running = false;
  $('modalBody').innerHTML = `<h2>Jak se hraje</h2>
    <div class="ctrl-grid">${isTouch ? `
      <div><b>🕹 Levý palec</b><span>chůze (joystick)</span></div><div><b>👆 Pravá strana</b><span>rozhlížení</span></div>
      <div><b>🎯 Křížek</b><span>zaměř stánek / člověka</span></div><div><b>✋ Velké tlačítko</b><span>použít (nalévání = podrž)</span></div>` : `
      <div><b>W A S D</b><span>chůze (Shift = běh)</span></div><div><b>Myš</b><span>rozhlížení (klikni = zamknout)</span></div>
      <div><b>E / levé tlačítko</b><span>použít (nalévání = drž)</span></div><div><b>Lis</b><span>toč myší dokola jako klikou</span></div>
      <div><b>T</b><span>popovídat si s člověkem</span></div><div><b>X · R · V</b><span>vyhodit · recepty · pohled</span></div>`}
    </div>
    <p class="hint">Není to hra na čas – nikam nespěchej. Popovídej si s lidmi, dělej churros a užij si Görlitz. Zákazníci chodí po náměstí a sami si k tobě přijdou. Dveře do stánku otevřeš zaměřením a <b>E</b>.</p>
    <button class="btn primary" id="ctrlOk">Rozumím, jdeme na to!</button>`;
  show('modal');
  $('ctrlOk').onclick = () => { localStorage.setItem('uh_ctrl_seen', '1'); show(null); game.running = true; };
}
let skip = false;
async function cutscene(lines){
  app.view = 'story'; show(null); $('hud').classList.add('hidden'); $('story').classList.remove('hidden');
  hotak.group.visible = true; hotak.group.position.set(-1.2, .18, .4); dawid.group.position.set(2.85, .18, .35);
  for (const [who, lang, text, tr] of lines){
    const name = who === 'dawid' ? 'Dawid Kazimierski' : who === 'hotak' ? 'Hoťák' : '';
    if (who === 'dawid'){ cam.storyPos = new THREE.Vector3(3.9, 1.95, 3.5); cam.storyLook = new THREE.Vector3(2.7, 1.55, .35); dawid.say(4); dawid.group.rotation.y = .45; }
    else if (who === 'hotak'){ cam.storyPos = new THREE.Vector3(-2.4, 1.95, 3.5); cam.storyLook = new THREE.Vector3(-1.15, 1.55, .4); hotak.say(4); hotak.group.rotation.y = -.4; }
    else { cam.storyPos = VIEWS.front.pos.clone().add(new THREE.Vector3(0, 1, 3)); cam.storyLook = new THREE.Vector3(-1, 3.5, -4); }
    $('stName').textContent = name; $('stText').textContent = text; $('stTr').textContent = tr ? '🇨🇿 ' + tr : '';
    $('stName').style.display = name ? '' : 'none';
    if (who !== 'narr') TTS.speak(text, lang, who === 'dawid' ? { female: false, seed: 1, pitch: .8, rate: .95 } : { female: false, seed: 2, pitch: 1.05 });
    await new Promise(res => {
      const done = () => { $('story').removeEventListener('click', done); removeEventListener('keydown', key); res(); };
      const key = e => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') done(); if (e.key === 'Escape'){ skip = true; done(); } };
      setTimeout(() => { $('story').addEventListener('click', done); addEventListener('keydown', key); }, 250);
    });
    TTS.stop(); Audio.play('click');
    if (skip){ skip = false; break; }
  }
  $('story').classList.add('hidden'); hotak.group.rotation.y = 0; dawid.group.rotation.y = 0;
}
$('stSkip').addEventListener('click', () => { skip = true; });
app.endDay = () => {
  const day = game.day, story = game.mode === 'story', st = game.stats;
  const ratio = st.served ? st.perfect / st.served : 0, stars = !story ? 0 : ratio > .7 ? 3 : ratio > .4 ? 2 : 1;
  game.stop(); unlockPtr(); app.persist();
  $('modalBody').innerHTML = `<h2>${story ? day.title : 'Konec směny'}</h2>${story ? `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}
    <p class="hint" style="text-align:center">${story ? 'Další klidný večer na Untermarktu je za námi. 🎄' : ''}</p>
    <div class="stats"><span>Obslouženo</span><b>${st.served}</b><span>Popovídáno s lidmi</span><b>${st.chats}</b><span>Perfektních porcí</span><b>${st.perfect}</b><span>Dýška</span><b>€ ${st.tips.toFixed(2)}</b><span>Nových followerů 📸</span><b>${st.followers || 0}</b></div>
    <button class="btn primary" id="mNext">${story ? 'Pokračovat ▸' : 'Do menu'}</button><button class="btn ghost" id="mMenu">Menu</button>`;
  show('modal');
  $('mMenu').onclick = enterMenu;
  $('mNext').onclick = async () => {
    if (!story) return enterMenu();
    app.save.story.day++; Auth.save(app.save, true); await cutscene(day.outro);
    if (app.save.story.day >= DAYS.length){ app.save.story.done = true; Auth.save(app.save, true); return enterMenu(); }
    startStory();
  };
};
function pause(){
  if (app.view !== 'game') return;
  game.running = false; player.keys.clear(); game.releaseHold(); game.endCrank(); unlockPtr();
  $('modalBody').innerHTML = `<h2>Pauza</h2><button class="btn primary" id="pRes">${ic('play')}Pokračovat</button><button class="btn" id="pBook">${ic('book')}Recepty a ovládání</button>${game.mode === 'sandbox' ? `<label class="hint" style="display:block;margin:8px 0">Nával zákazníků <input type="range" id="pRate" min=".3" max="3" step=".1" value="${app.sandboxRate || 1}" style="width:100%"></label><button class="btn" id="pEnd">${ic('flag')}Ukončit směnu</button>` : ''}<button class="btn" id="pSet">${ic('sliders')}Nastavení</button><button class="btn ghost" id="pMenu">${ic('exit')}Odejít do menu</button>`;
  show('modal');
  $('pRes').onclick = () => { show(null); game.running = true; if (!isTouch) lockPtr(); };
  $('pBook').onclick = () => { show(null); toggleBook(true); };
  $('pSet').onclick = () => openSettings(() => pause());
  $('pMenu').onclick = () => { app.persist(); enterMenu(); };
  $('pRate')?.addEventListener('input', e => app.sandboxRate = +e.target.value);
  $('pEnd') && ($('pEnd').onclick = () => app.endDay());
}
$('hudMenu').onclick = pause;

// ---------- settings ----------
let setBack = null;
function openSettings(back){
  setBack = back || null; const s = app.settings; show('settings');
  $('sQuality').value = s.quality; $('sRes').value = s.res; $('sResV').textContent = Number(s.res).toFixed(2) + '×'; $('sAutoRes').checked = s.autoRes; $('sShadows').checked = s.shadows; $('sBloom').checked = s.bloom; $('sSnow').checked = s.snow;
  $('sCrowd').value = s.crowd; $('sCrowdV').textContent = s.crowd; $('sFov').value = s.fov; $('sFovV').textContent = s.fov + '°'; $('sFps').checked = s.fps; $('sSens').value = s.sens; $('sUi').value = s.uiScale; applyUi(s.uiScale);
  $('sMusic').value = s.musicVol; $('sSfx').value = s.sfxVol; $('sVoice').value = s.voiceVol; $('sTts').value = s.tts; $('sElKey').value = s.elKey; $('sElModel').value = s.elModel;
  $('sAiProv').value = s.aiProvider; $('sAiOn').checked = s.aiOn; $('sAiKey').value = s.aiKey; $('sAiModel').value = s.aiModel;
  document.querySelectorAll('.sLang').forEach(c => c.checked = s.langs.includes(c.value));
  $('sDiff').value = s.difficulty; if ($('sTod')) $('sTod').value = s.tod; $('sSubs').checked = s.subs; $('sHints').checked = s.hints; $('sVibe').checked = s.vibe;
  $('accInfo').innerHTML = `<p>Přihlášen: <b>${Auth.user?.name || 'Host'}</b> ${Auth.user?.email ? '(' + Auth.user.email + ')' : ''}</p><p class="hint">${Auth.modeText()}</p>`;
  $('gpuInfo').innerHTML = `Grafika, kterou prohlížeč používá: <b>${app.gpu}</b>` + (app.weakGpu && !isTouch ? `<br>Prohlížeč běží na <b>integrované</b> grafice. Přepni ho na dedikovanou: <b>Windows → Nastavení → Systém → Zobrazení → Grafika</b> → přidej Chrome/Edge → Možnosti → <b>Vysoký výkon</b> (u NVIDIA/AMD stejně v jejich ovládacím panelu), pak prohlížeč úplně restartuj. Ověříš na <code>chrome://gpu</code>.` : '');
  $('sGpu').value = s.gpuPref || 'high'; $('sPutModel').value = s.puterModel; $('sLocalModel').value = s.localModel || 'fast'; aiStat('AI teď mluví přes: ' + AI_NAMES[autoEngine()]); if (s.aiProvider === 'puter') puterSignedIn().then(ok => { setPuterOK(ok); $('puterState').textContent = ok ? '✓ přihlášen' : 'nepřihlášen'; }).catch(() => {});
  gpuDiag();
  elToggle();
}
async function gpuDiag(){
  if (!navigator.gpu) return;
  try { const out = []; for (const pp of ['high-performance', 'low-power']){ const a = await navigator.gpu.requestAdapter({ powerPreference: pp }); const i = a?.info || (await a?.requestAdapterInfo?.()) || {}; out.push(`${pp === 'high-performance' ? 'výkonná' : 'úsporná'}: ${[i.vendor, i.architecture, i.description].filter(Boolean).join(' ') || '?'}`); } $('gpuInfo').innerHTML += `<br><small>Dostupné GPU (WebGPU): ${out.join(' · ')}</small>`; } catch {}
}
function elToggle(){ document.querySelectorAll('.el-only').forEach(e => e.style.display = $('sTts').value === 'elevenlabs' ? '' : 'none'); }
function readSettings(){
  const s = app.settings;
  s.quality = $('sQuality').value; s.res = +$('sRes').value; s.autoRes = $('sAutoRes').checked; s.shadows = $('sShadows').checked; s.bloom = $('sBloom').checked; s.snow = $('sSnow').checked; s.crowd = +$('sCrowd').value; s.fov = +$('sFov').value; s.fps = $('sFps').checked; s.sens = +$('sSens').value; s.uiScale = +$('sUi').value; applyUi(s.uiScale);
  s.musicVol = +$('sMusic').value; s.sfxVol = +$('sSfx').value; s.voiceVol = +$('sVoice').value; s.tts = $('sTts').value; s.elKey = $('sElKey').value.trim(); s.elModel = $('sElModel').value;
  s.aiProvider = $('sAiProv').value; s.puterModel = $('sPutModel').value; s.localModel = $('sLocalModel').value; const oldGpu = s.gpuPref; s.gpuPref = $('sGpu').value; if (oldGpu !== s.gpuPref) $('gpuReload').style.display = ''; s.aiOn = $('sAiOn').checked; s.aiKey = $('sAiKey').value.trim(); s.aiModel = $('sAiModel').value;
  s.langs = [...document.querySelectorAll('.sLang')].filter(c => c.checked).map(c => c.value); if (!s.langs.length) s.langs = ['de'];
  s.difficulty = $('sDiff').value; if ($('sTod') && $('sTod').value !== s.tod) applyTOD($('sTod').value); s.subs = $('sSubs').checked; s.hints = $('sHints').checked; s.vibe = $('sVibe').checked;
  localStorage.setItem(LS_SET, JSON.stringify(s)); Audio.setVolumes(s); if (app.view === 'game') app.loadAI();
  $('sResV').textContent = Number(s.res).toFixed(2) + '×'; $('sCrowdV').textContent = s.crowd; $('sFovV').textContent = s.fov + '°';
}
document.querySelectorAll('#settings input, #settings select').forEach(el => el.addEventListener('change', () => { readSettings(); elToggle(); if (el.closest('[data-sp="gfx"]') && el.id !== 'sSens' && el.id !== 'sUi') applyGfx(); }));
$('sUi').addEventListener('input', () => applyUi(+$('sUi').value));
$('sQuality').addEventListener('change', () => { const q = $('sQuality').value; const p = { potato: [false, false, true, .6, 30], low: [false, false, true, .9, 30], medium: [true, false, true, 1.5, 30], high: [true, true, true, 1.5, 32], ultra: [true, true, true, 2, 34] }[q];
  $('sShadows').checked = p[0]; $('sBloom').checked = p[1]; $('sSnow').checked = p[2]; $('sRes').value = Math.min(p[3], devicePixelRatio || 1); $('sCrowd').value = p[4]; readSettings(); applyGfx(); });
// ---------- older versions (v10.1): every version from the git history, played from its own commit ----------
const GAME_VERSION = '10.1', REPO = 'fifo1280/u-hotaka';
async function loadVersions(){
  const sel = document.getElementById('verSel'), info = document.getElementById('verInfo');
  document.getElementById('verNow').textContent = 'v' + GAME_VERSION;
  let list = [];
  try { list = await fetch('versions.json?v=' + GAME_VERSION).then(r => r.json()); } catch {}
  try {   // newer versions straight from GitHub (the file above is the fallback)
    const cm = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=100`).then(r => r.ok ? r.json() : []);
    const known = new Set(list.map(x => x.v)), add = [];
    for (const c of cm){ const msg = c.commit.message.split('\n')[0], m = msg.match(/^v(\d+(?:\.\d+)*)/); if (!m || known.has(m[1])) continue;
      known.add(m[1]); add.push({ v: m[1], sha: c.sha, date: c.commit.author.date.slice(0, 10), t: msg.replace(/^v[\d.]+\s*:?\s*/, '').replace(/\s*\(#\d+\)$/, '').slice(0, 90) }); }
    list = [...add, ...list];
  } catch {}
  const num = v => v.split('.').map(Number).reduce((a, x, i) => a + x * Math.pow(1000, 3 - i), 0);
  list.sort((a, b) => num(b.v) - num(a.v));
  sel.innerHTML = list.map(x => `<option value="${x.sha}">v${x.v}${x.v === GAME_VERSION ? ' (tato)' : ''} · ${x.date}</option>`).join('') || '<option value="">Seznam verzí není dostupný</option>';
  const show = () => { const x = list.find(y => y.sha === sel.value); info.textContent = x ? x.t : ''; };
  sel.onchange = show; show();
}
document.getElementById('verGo').onclick = () => { const sha = document.getElementById('verSel').value; if (sha) window.open(`https://rawcdn.githack.com/${REPO}/${sha}/index.html`, '_blank'); };
let _verLoaded = false;
document.querySelectorAll('#setTabs button').forEach(b => b.onclick = () => { if (b.dataset.st === 'ver' && !_verLoaded){ _verLoaded = true; loadVersions(); } document.querySelectorAll('#setTabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.set-page').forEach(p => p.classList.toggle('on', p.dataset.sp === b.dataset.st)); });
$('setClose').onclick = () => { readSettings(); if (setBack) setBack(); else enterMenu(); };
$('testVoice').onclick = async () => { readSettings(); Audio.init(); for (const [t, l, f] of [['Guten Abend! Einmal Churros mit Nutella, bitte.', 'de', true], ['Dzień dobry! Poproszę churrosy z czekoladą.', 'pl', false], ['Dobrý večer, dal bych si lívanečky.', 'cs', false], ['Hi! Can I get a hot chocolate, please?', 'en', true]]) await TTS.speak(t, l, { female: f, seed: 1 }); };
$('exportSave').onclick = async () => { const code = Auth.exportCode(app.save || {}); try { await navigator.clipboard.writeText(code); app.toast('Kód zkopírován 📋', 'good'); } catch { prompt('Zkopíruj si kód:', code); } };
$('importSave').onclick = () => { const code = prompt('Vlož kód uložení:'); if (!code) return; try { app.save = Auth.importCode(code); Auth.save(app.save); app.toast('Načteno ✓', 'good'); } catch { app.toast('Neplatný kód', 'bad'); } };
$('resetSave').onclick = () => { if (confirm('Opravdu smazat celý postup?')){ app.save = { story: { day: 0 }, money: 0, rep: 50 }; Auth.save(app.save); app.toast('Smazáno', 'bad'); } };
$('resetCtrl').onclick = () => { localStorage.removeItem('uh_ctrl_seen'); app.toast('Návod se znovu ukáže', 'good'); };

// ---------- auth ----------
let authMode = 'login';
document.querySelectorAll('#auth .tabs button').forEach(b => b.onclick = () => { authMode = b.dataset.tab; document.querySelectorAll('#auth .tabs button').forEach(x => x.classList.toggle('on', x === b)); $('auth').classList.toggle('reg', authMode === 'register'); $('authSubmit').textContent = authMode === 'login' ? 'Přihlásit' : 'Vytvořit účet'; $('authMsg').textContent = ''; });
$('authForm').onsubmit = async e => {
  e.preventDefault(); $('authMsg').textContent = '…';
  try { if (authMode === 'login') await Auth.login($('authEmail').value, $('authPass').value); else await Auth.register($('authName').value, $('authEmail').value, $('authPass').value); await afterLogin(); }
  catch (err){ $('authMsg').textContent = (err.message || String(err)).replace('Firebase: ', ''); }
};
$('guestBtn').onclick = async () => { Auth.guest(); await afterLogin(); };
$('btnLogout').onclick = async () => { await Auth.logout(); app.save = null; show('auth'); };
async function afterLogin(){ app.save = Auth.adoptGuest(await Auth.load()) || { story: { day: 0 }, money: 0, rep: 50 }; if (Auth.isCloudUser()) Auth.save(app.save, true); Audio.init(); Audio.setVolumes(app.settings); enterMenu(); }

// ---------- menu buttons ----------
$('btnStory').onclick = () => { Audio.init(); Audio.resume(); Audio.setVolumes(app.settings); startStory(); };
$('btnSandbox').onclick = () => { Audio.init(); Audio.resume(); Audio.setVolumes(app.settings); beginPlay('sandbox', { title: 'Sandbox', menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], spawn: 1.1, special: [] }); };
let exitPhoto = null;
$('btnPhoto').onclick = () => {
  app.view = 'photo'; show(null); app.toast('Táhni = otáčet, kolečko/pinch = zoom, Esc = zpět');
  const back = document.createElement('button'); back.className = 'icon'; back.id = 'photoBack'; back.innerHTML = ic('close') + 'Zpět'; back.style.cssText = 'position:fixed;top:calc(14px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));z-index:60;width:auto;height:48px;padding:0 16px;font-size:17px;font-weight:800;touch-action:manipulation'; document.body.appendChild(back);
  exitPhoto = () => { if (!exitPhoto) return; back.remove(); exitPhoto = null; enterMenu(); };
  back.addEventListener('pointerup', e => { e.stopPropagation(); exitPhoto?.(); }); back.addEventListener('click', () => exitPhoto?.());
  for (const ev of ['pointerdown', 'touchstart']) back.addEventListener(ev, e => e.stopPropagation(), { passive: true });
};
$('btnSettings').onclick = () => openSettings();
$('btnLog').onclick = async () => {
  let md = ''; try { md = await (await fetch('CHANGELOG.md?v=' + Date.now())).text(); } catch { md = '# Changelog\nNepodařilo se načíst.'; }
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
  let html = '', ul = false; for (const ln of md.split('\n')){ const li = ln.match(/^\s*[-*] (.*)/); if (li){ if (!ul){ html += '<ul>'; ul = true; } html += '<li>' + inl(li[1]) + '</li>'; continue; } if (ul){ html += '</ul>'; ul = false; }
    if (ln.startsWith('### ')) html += '<h4>' + inl(ln.slice(4)) + '</h4>'; else if (ln.startsWith('## ')) html += '<h3>' + inl(ln.slice(3)) + '</h3>'; else if (ln.startsWith('# ')) html += '<h2>' + inl(ln.slice(2)) + '</h2>'; else if (ln.trim()) html += '<p>' + inl(ln) + '</p>'; }
  if (ul) html += '</ul>'; $('logBody').innerHTML = html; $('log').classList.remove('hidden'); };
$('btnIndex').onclick = () => {
  const idx = app.save?.index || {}; let html = '', got = 0;
  for (const [cat, title] of Object.entries(CATS)){
    html += `<h3>${title}</h3><div class="idx-grid">`;
    for (const r of RARES.filter(x => x.cat === cat)){
      const e = idx[r.id]; if (e) got++;
      html += `<div class="idx-card ${e ? '' : 'locked'}" style="--rc:${RARITY[r.rarity].col}"><div class="idx-emo">${e ? r.name.replace(/[^A-Za-zÀ-ž ]/g, '').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() : '?'}</div><b>${e ? r.name : '???'}</b><span class="idx-rar">${RARITY[r.rarity].cs}</span><span class="idx-n">${e ? `obslouženo ${e.n}×` : 'ještě nepotkán'}</span></div>`;
    }
    html += '</div>';
  }
  $('indexSum').textContent = `Sesbíráno ${got} / ${RARES.length}. Vzácní zákazníci chodí náhodně – obsluž je a zapíšou se sem (ukládá se do účtu).`;
  $('indexBody').innerHTML = html; $('indexScr').classList.remove('hidden');
};
$('indexClose').onclick = () => $('indexScr').classList.add('hidden');
$('logClose').onclick = () => $('log').classList.add('hidden');
$('gpuReload').onclick = () => { readSettings(); location.reload(); };
$('aiDownload').onclick = async () => {
  const a = await chromeCheck();
  if (a === 'available'){ aiStat('AI teď mluví přes: ' + AI_NAMES.chrome); return app.toast('Vestavěná AI Chrome už je připravená ✓', 'good'); }
  if (a === 'downloadable' || a === 'downloading'){ $('aiDlState').textContent = 'stahuji Gemini Nano…'; try { await chromeDownload(p => { $('aiDlState').textContent = Math.round(p * 100) + ' %'; }); app.toast('Vestavěná AI Chrome připravena ✓', 'good'); aiStat('AI teď mluví přes: ' + AI_NAMES.chrome); return; } catch {} }
  app.settings.localModel = $('sLocalModel').value; startLocal();
};
$('puterSign').onclick = async () => { try { const ok = await puterSignIn(); setPuterOK(!!ok); $('puterState').textContent = ok ? '✓ přihlášen' : 'nepřihlášen'; app.toast(ok ? 'Puter AI přihlášena ✓' : 'Přihlášení se nezdařilo', ok ? 'good' : 'bad'); } catch (e){ app.toast('Puter se nepodařilo načíst (blokuje to adblock/síť?)', 'bad'); } };
document.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => app.setTOD(b.dataset.tod));

// ---------- loop ----------
const clock = new THREE.Clock(); let fpsT = 0, fpsN = 0, frameN = 0, perfT = 0, perfN = 0, settle = 2;
function loop(){
  requestAnimationFrame(loop);
  const raw = clock.getDelta(), dt = Math.min(.05, raw), t = clock.elapsedTime;
  for (const f of ctx.animated) f(t);
  bulbs?.update(t); if (ctx.sky) ctx.sky.material.uniforms.uTime.value = t;
  if (snow) snow.userData.update(dt, t);
  treeLight.intensity = treeBase + Math.sin(t * 3) * 1.5;
  if (game){
    if (app.view === 'game' && game.running) game.update(dt);
    else { hotak.update(dt); dawid.update(dt); for (const c of game.customers) c.char.update(dt); }
  }
  updatePeds(dt); ambientGreetings(dt);
  updateCamera(dt, t); LOD_CAM.copy(camera.position);
  if (player?.fp){ const on = app.view === 'game' && player.mode === 'fp'; player.fp.group.visible = on; if (on) player.animateArms(dt, !!game.held); }
  if (renderer.shadowMap.enabled && (frameN++ % 3) === 0) renderer.shadowMap.needsUpdate = true;
  if ((frameN & 7) === 0){ document.body.classList.toggle('in-game', app.view === 'game'); syncLockHint(); }
  const fpOn = player?.fp?.group.visible;
  if (bloom.enabled) composer.render();
  else if (fpOn){ renderer.autoClear = false; renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(fpScene, fpCamera); renderer.autoClear = true; }
  else renderer.render(scene, camera);
  fpsN++; fpsT += raw; if (fpsT > .5){ $('fps').textContent = Math.round(fpsN / fpsT) + ' fps · ' + renderer.getPixelRatio().toFixed(2) + '×'; fpsN = 0; fpsT = 0; }
  // dynamic resolution: keep the game smooth on weaker devices
  if (app.settings.autoRes && !document.hidden){
    perfT += raw; perfN++;
    if (perfT > 1.5){
      const fps = perfN / perfT; perfT = 0; perfN = 0;
      if (settle > 0) settle--;
      else if (fps < 48 && dynScale > .6){ dynScale = Math.max(.6, dynScale - (fps < 28 ? .2 : .1)); applyPR(); }
      else if (fps > 57 && dynScale < 1){ dynScale = Math.min(1, dynScale + .05); applyPR(); }
    }
  }
}
document.addEventListener('visibilitychange', () => { perfT = 0; perfN = 0; settle = 1; clock.getDelta(); });

(async () => {
  try {
    setLoad(3, 'Načítání…');
    await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]);
    await build();
    await Auth.init();
    setLoad(100, 'Hotovo!');
    loop();
    $('authMode').textContent = Auth.modeText();
    if (Auth.user) await afterLogin(); else show('auth');
  } catch (e){ console.error(e); $('loadtxt').textContent = 'Chyba: ' + e.message; }
})();
