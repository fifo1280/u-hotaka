import * as THREE from 'three';
import { createGfx, PRESETS, GFX_KEYS } from './gfx.js';
import { initLayout, buildSettings, Helper, Tour, ic as icon } from './ui.js';
import { initEnv, setWarm } from './mats.js';
import { buildWorld, makeSnow, Bulbs, mergeStatic } from './world.js';
import { buildStall } from './stall.js';
import { loadModels } from './models.js';
import { Tables } from './tables.js';
import { Character, loadFaces, randomLook, makeHotak, makeDawid, makeFPArms, HOTAK_LOOK, LOD_CAM, LOD_DIR, LOD_CFG, CHAR_Q } from './characters.js';
import { Game, RECIPES } from './game.js';
import { Player } from './player.js';
import { DAYS, epilogue } from './story.js';
import { FLAGS, MENU } from './dialogue.js';
import { loadPhotos as T_loadPhotos, setTexScale as T_setTexScale, setPersistCanvases as T_setPersist } from './textures.js';
import { FX } from './fx.js';
import { Audio } from './audio.js';
import { createPhotoMode } from './photomode.js';
import { Auth } from './auth.js';
import { noEmo } from './text.js';
import { flagIco } from './till.js';
import { RARES, RARITY, CATS } from './rares.js';
import { BADGES, checkBadges, badgeCount, badgeHTML, badgesHTML, reviewsHTML, starsHTML, avg } from './progress.js';
import { preloadLocal, localSupported, puterSignedIn, puterSignIn, loadPuter, setPuterOK, chromeCheck, chromeDownload, setLocalModel, autoEngine } from './ai.js';

// localStorage may be unavailable (sandboxed frames / private mode) – fall back to memory
try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); } catch { const mem = {}; Object.defineProperty(window, 'localStorage', { value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } }); }
const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', isTouch);
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });   // iOS pinch-zoom of the page
const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
const hairHiFor = q => ['high', 'extreme', 'rt'].includes(q) || (q === 'custom' && !isTouch);   // v10.20: 4× hair detail on Vysoká and up
const isPhone = isTouch && Math.min(screen.width, screen.height) < 520;
const DEFAULTS = {
  quality: isTouch ? 'medium' : 'high', ...PRESETS[isTouch ? 'medium' : 'high'], autoRes: true, snow: true, snowAmt: PRESETS[isTouch ? 'medium' : 'high'].snow, fov: 68, tod: 'night', fps: false,
  musicVol: .5, sfxVol: .8, helpLevel: 'normal',
  aiOn: true, aiProvider: 'auto', localModel: 'fast', aiLocalAuto: false, puterModel: 'gpt-4o-mini', gpuPref: 'high', aiKey: '', aiModel: 'claude-opus-5-5', langs: ['de', 'pl', 'cs', 'en'],
  difficulty: 'normal', subs: true, hints: true, vibe: true, sens: 1, uiScale: 1,
};
const LS_SET = 'uh_settings2';
const app = window.app = {
  settings: (() => { const sv = JSON.parse(localStorage.getItem(LS_SET) || '{}'); if (sv.v !== 14){   // v9: new graphics model + UI scale; old voice (TTS) settings are gone
      for (const k of ['tts', 'elKey', 'elModel', 'voiceVol', 'res', 'crowd', 'bloom', 'quality', 'shadows', 'uiScale', ...GFX_KEYS]) delete sv[k];
      if (sv.hints === false) sv.helpLevel = 'off';
      if (sv.v !== 13 && (!sv.aiKey || sv.aiProvider !== 'claude')){ delete sv.aiOn; delete sv.aiProvider; } sv.v = 14; }
    return { ...DEFAULTS, ...sv }; })(),
  days: DAYS, colliders: [], save: null, view: 'menu', isTouch,
};
initLayout(app);

const setLoad = (p, t) => { $('loadbar').style.width = p + '%'; if (t) $('loadtxt').textContent = t; };
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------- renderer ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: ({ high: 'high-performance', default: 'default', low: 'low-power' })[app.settings.gpuPref || 'high'], stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
// v10 perf: draw solid objects front-to-back (three.js sorts them by material by default), so the GPU's early depth test skips
// shading of everything hidden behind the stall, the huts and the people – same picture, a lot less pixel work
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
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

// first-person viewmodel (arms + held item) lives in its own scene, drawn on top with a cleared depth buffer
const fpScene = new THREE.Scene(), fpCamera = new THREE.PerspectiveCamera(app.settings.fov, innerWidth / innerHeight, .02, 5);
const fpHemi = new THREE.HemisphereLight('#c8d4ff', '#4a3a2a', 1.4); fpScene.add(fpHemi);
const fpSun = new THREE.DirectionalLight('#ffe2b8', 1.6); fpSun.position.set(-.5, 1, .8); fpScene.add(fpSun);
const gfx = app.gfx = createGfx({ renderer, scene, camera, fpScene, fpCamera });
const bloom = gfx.bloom;

let snow = null, dynScale = 1, pendingPR = false, slowN = 0, fastN = 0;
const PR_CAP = { potato: .6, low: .9, medium: 1.5, high: 2, ultra: 2.5, extreme: 3, rt: 3, custom: 3 };
// v10 perf: the 'Vysoká' preset no longer supersamples above the screen's own resolution – MSAA already smooths the edges,
// and 1.5× on a normal (100 %) monitor meant 2.25× more pixels to shade for a barely visible difference.
// Pokročilé → Ostrost obrazu (= 'custom') still allows any value.
const basePR = () => { const s = app.settings; let r = Math.min(s.res, PR_CAP[s.quality] ?? 3); if (s.quality === 'high' && s.aa === 'msaa') r = Math.min(r, Math.max(1, devicePixelRatio || 1)); return r; };
function applyPR(){ const pr = Math.max(app.settings.quality === 'potato' ? .4 : .5, basePR() * dynScale); renderer.setPixelRatio(pr); resize(); }
let gfxJob = 0;
async function applyGfx(){
  const s = app.settings, q = s.quality, job = ++gfxJob;
  FX.quality(q, isPhone); CHAR_Q.hairHi = hairHiFor(q);   // people built from now on
  const pot = q === 'potato' || s.res < .7; lodPot = pot; LOD_CFG.half = pot ? 144 : 576; updLOD();
  camera.far = pot ? 80 : 900; camera.updateProjectionMatrix(); app.updDist = pot ? 400 : 900;
  const o = { res: s.res, shadows: s.shadows, ao: s.ao, ssr: s.ssr, bloom: s.bloom, aa: s.aa, grade: s.grade, lampShadows: s.lampShadows, aniso: s.aniso };
  await gfx.apply(o, { moon, stallLight: ctx.stallLight });
  if (job !== gfxJob) return;
  bloom.strength = (TOD[s.tod] || TOD.night).bloom;
  if (snow){ scene.remove(snow); snow.geometry.dispose(); snow = null; }
  if (s.snow) snow = makeSnow(scene, Math.round(s.snowAmt || 1000));
  $('fps').classList.toggle('hidden', !s.fps);
  dynScale = 1; applyPR();
}
// a preset copies a whole set of values; "custom" means the player changed something in Pokročilé
function setPreset(q){ const s = app.settings, p = PRESETS[q]; if (!p) return; Object.assign(s, p); s.quality = q; s.snowAmt = p.snow; s.snow = true; s.autoRes = !['extreme', 'rt'].includes(q); saveSettings(); applyGfx(); }
const recommend = () => gfx.recommend(isTouch, app.gpu);
// v10.28 perf: people switch to their light far model by how big they are on screen, not by a fixed distance.
// Calibrated so a 1080p picture behaves exactly as before (8 m); smaller pictures (phones, small windows, lower resolution)
// switch sooner – the person is the same number of pixels tall at the switch. Never later than before.
let lodPot = false;
function updLOD(){
  const H = renderer.domElement.height || innerHeight, d0 = lodPot ? Math.sqrt(20) : 8;
  const d = Math.min(app.photo?.active && !lodPot ? 40 : d0, Math.max(3.5, 1.7 * H / (2 * Math.tan(camera.fov * Math.PI / 360) * 170)));   // photo mode zooms in: keep detailed people further away
  LOD_CFG.near = d * d; LOD_CFG.out = (d * .875) ** 2;
}
function resize(){
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); gfx.setSize(w, h, renderer.getPixelRatio());
  camera.aspect = w / h; camera.fov = Math.min(100, app.settings.fov * (w / h < 1 ? 1.35 : 1)); if (app.photo?.active) camera.fov = app.photo.fov; camera.updateProjectionMatrix();
  updLOD();
  fpCamera.aspect = camera.aspect; fpCamera.fov = camera.fov; fpCamera.updateProjectionMatrix();
}
addEventListener('resize', () => { pendingPR = true; });   // v10.4: applied in the frame loop, right before rendering (no blank frame)

// ---------- world ----------
app.solids = [];
CHAR_Q.hairHi = hairHiFor(app.settings.quality);
const ctx = app.ctx = { animated: [], colliders: app.colliders, solids: app.solids, firs: [], quality: app.settings.quality, glow: [], glowSprites: [] };
let bulbs, stall, game, hotak, dawid, player;
const peds = [];

async function build(){
  setLoad(10, 'Dláždíme Untermarkt…'); await frame();
  bulbs = ctx.bulbs = new Bulbs(scene, 6000); FX.init(scene);
  await Promise.all([T_loadPhotos(), loadFaces(), loadModels(isTouch)]);
  T_setTexScale(app.settings.quality === 'potato' ? .4 : isTouch ? .6 : app.settings.quality === 'low' ? .6 : 1); T_setPersist(isTouch);
  initEnv(renderer);
  const W = buildWorld(scene, ctx);
  setLoad(45, 'Stavíme stánek U Hoťáka…'); await frame();
  stall = app.stall = buildStall(scene, ctx);
  app.tables = new Tables(scene, ctx);
  setLoad(58, 'Optimalizujeme scénu…'); await frame();
  const m = mergeStatic(scene, new Set([...ctx.glow.map(g => g.m), ctx.skyline].filter(Boolean))); console.info('merged', m);
  { const gm = W?.ground?.material?.map, refl = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && gm && o.material?.map === gm) refl.push(o); }); if (W?.ground?.parent) refl.push(W.ground); gfx.setReflective([...new Set(refl)]); }
  setLoad(65, 'Hoťák a Dawid se oblékají…'); await frame();
  hotak = makeHotak(); hotak.group.position.set(-1.2, .18, .4); scene.add(hotak.group);
  dawid = makeDawid(); dawid.group.position.set(1.4, .18, .05); scene.add(dawid.group);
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
  const n = Math.min(peds.length, Math.max(app.settings.crowd, 0), app.settings.quality === 'potato' ? 12 : 99);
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
    if (p.pause > 0){ p.pause -= dt; if (p.v > .05 && p.dir){ p.v *= Math.exp(-dt * 6); g.addScaledVector(p.dir, dt * p.v); } else p.v = 0; }   // the last step instead of a dead stop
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
        s.y = 0; s.normalize(); want = p.spd ??= .9 + Math.random() * .5; p.v = Math.min(want, (p.v || 0) + dt * 2.2); (p.dir ??= new THREE.Vector3()).copy(s); g.addScaledVector(s, dt * p.v);
        const yaw = Math.atan2(s.x, s.z); let dy = yaw - p.c.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.c.group.rotation.y += THREE.MathUtils.clamp(dy * Math.min(1, dt * 7), -dt * 4, dt * 4);
      }
    }
    // people notice you when you pass close by
    if ((p.seeT = (p.seeT ?? Math.random()) - dt) < 0){ p.seeT = .5; const P = player?.pos, d = P && app.view === 'game' ? Math.hypot(P.x - g.x, P.z - g.z) : 99; if (d < 3.2 && !p.saw){ p.saw = 5; p.c.lookTarget = (p.eye ??= new THREE.Vector3()); } else if (d > 5) p.saw = Math.min(p.saw || 0, 0); if (p.saw > 0){ p.saw -= .5; if (p.saw <= 0) p.saw = -1; } if (!(p.saw > 0)) p.c.lookTarget = null; if (p.saw === -1 && d > 5) p.saw = 0; }
    if (p.saw > 0 && player) p.eye.set(player.pos.x, player.pos.y + 1.6, player.pos.z);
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
  night: { fog: '#3a4568', fd: .018, hemiS: '#8b9abf', hemiG: '#302620', hemi: .85, moon: '#b2bfe4', moonI: .95, moonP: [-10, 18, 12], exp: 1.12, bloom: .36, bright: 1, tree: 16, skyline: '#141c33', fpH: 1.2, fpS: 1.3 },
  day:   { fog: '#c4d4e4', fd: .0085, hemiS: '#dbe8ff', hemiG: '#8a8274', hemi: 1.5, moon: '#fff0d4', moonI: 2.6, moonP: [14, 24, 9], exp: 1, bloom: .1, bright: .08, tree: 0, skyline: '#8294ae', fpH: 1.9, fpS: 2.4 },
};
function applyTOD(mode){
  const T = TOD[mode] || TOD.night, day = mode === 'day'; app.settings.tod = day ? 'day' : 'night';
  scene.fog.color.set(T.fog); scene.fog.density = T.fd;
  hemi.color.set(T.hemiS); hemi.groundColor.set(T.hemiG); hemi.intensity = T.hemi;
  moon.color.set(T.moon); moon.intensity = T.moonI; moon.position.set(...T.moonP);
  renderer.toneMappingExposure = T.exp; bloom.strength = T.bloom; if (bulbs) bulbs.uBright.value = T.bright;
  for (const g of ctx.glow) g.m.emissiveIntensity = day ? g.day : g.night;
  for (const g of ctx.glowSprites) g.s.material.opacity = day ? g.day : g.night;
  renderer.setClearColor(T.fog);
  for (const g of ctx.glowSprites) g.s.userData.reg = true;
  scene.traverse(o => { if (o.isSprite && o.material.blending === THREE.AdditiveBlending && !o.userData.reg){ o.userData.nOp ??= o.material.opacity; o.material.opacity = day ? o.userData.nOp * .06 : o.userData.nOp; } });
  for (const g of ctx.glowSprites) g.s.userData.reg = true;
  if (ctx.sky){ const u = ctx.sky.material.uniforms; u.uDay.value = day ? 1 : 0; u.uFog.value.set(T.fog); }
  if (ctx.skyline) ctx.skyline.color.set(T.skyline);
  FX.day(day);
  if (ctx.stallLight) ctx.stallLight.intensity = day ? 4 : 13;
  setWarm(day ? .3 : 1);
  // reflections follow the light outside
  scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m.envMap && m.isMeshStandardMaterial){ m.userData.e0 ??= m.envMapIntensity; m.envMapIntensity = m.userData.e0 * (day ? 1.35 : 1); } });
  fpHemi.intensity = T.fpH; fpSun.intensity = T.fpS;
  renderer.shadowMap.needsUpdate = true;
  document.querySelectorAll('[data-tod]').forEach(b => b.classList.toggle('on', b.dataset.tod === app.settings.tod));
  if ($('sTod')) $('sTod').value = app.settings.tod;
}
app.setTOD = m => { applyTOD(m); localStorage.setItem(LS_SET, JSON.stringify(app.settings)); };

// ---------- camera ----------
const VIEWS = {
  menu: { pos: new THREE.Vector3(.4, 2.5, 11.8), look: new THREE.Vector3(-.4, 2.6, -2) },
  front: { pos: new THREE.Vector3(.3, 2.2, 9), look: new THREE.Vector3(0, 1.6, 0) },
};
const cam = { pos: VIEWS.menu.pos.clone(), look: VIEWS.menu.look.clone() };
function updateCamera(dt, t){
  if (app.view === 'photo') return;   // js/photomode.js drives the camera
  if (app.view === 'game'){ player.updateCamera(camera, dt); cam.pos.copy(camera.position); cam.look.copy(player.camLook); return; }
  let tp, tl;
  if (app.view === 'menu'){ tp = VIEWS.menu.pos.clone().add(new THREE.Vector3(Math.sin(t * .08) * 1.6, Math.sin(t * .11) * .3, Math.cos(t * .08) * .6)); tl = VIEWS.menu.look; if (app.layout === 'pp') tl = tl.clone().setY(-2.6); }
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
  if (e.pointerType !== 'touch' && e.button !== 0){ e.preventDefault(); if (e.button === 2 && inGame() && locked()){ if (game.held) game.trash(); else app.toast('Pravé tlačítko: vyhodit věc z ruky'); } return; }   // pravé tlačítko = popovídat (nebo vyhodit věc z ruky)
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
  const mx = e.clientX - p.lx, my = e.clientY - p.ly; p.lx = e.clientX; p.ly = e.clientY; p.moved += Math.abs(mx) + Math.abs(my);
  if (inGame()){ const s = app.settings.sens * (e.pointerType === 'touch' ? 1.3 : 1); player.look(mx * s, my * s); }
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
canvas.addEventListener('wheel', e => { if (inGame()) player.zoom(e.deltaY * .003); }, { passive: true });
addEventListener('contextmenu', e => { if (e.target.id !== 'pmImg') e.preventDefault(); }, true);   // the finished photo can be saved by a long press / right click
addEventListener('auxclick', e => e.preventDefault(), true);
canvas.addEventListener('mousedown', e => { if (e.button !== 0) e.preventDefault(); });

const nearestCustomer = () => { if (game.target?.kind === 'cust') return game.target.c; let b = null, bd = 1e9; for (const c of game.customers){ if (c.state !== 'wait') continue; const d = c.char.group.position.distanceTo(player.pos); if (d < bd){ bd = d; b = c; } } return b; };
addEventListener('keydown', e => {
  if (e.key === 'Escape') lastEsc = performance.now();
  if (!$('fameScr').classList.contains('hidden')){ if (e.key === 'Escape'){ e.preventDefault(); closeFame(); } return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT'){ if (e.key === 'Escape'){ e.target.blur(); game?.closeChat(); } return; }
  if (app.view !== 'game') return;
  if (!$('tour').classList.contains('hidden')){ if (e.key === 'Escape') tour.end(); else if (e.code === 'Enter' || e.code === 'Space'){ e.preventDefault(); tour.step(1); } return; }
  if (!$('book').classList.contains('hidden')){ if (e.key === 'Escape' || e.code === 'KeyR' || e.code === 'KeyH' || e.key === 'F1'){ e.preventDefault(); toggleBook(false); } return; }
  if (game.posC){ if (e.key === 'Escape') game.closePOS(); return; }
  if (!game.running) return;
  player.keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') game.usePrimary();
  const n = +e.key; if (n >= 1 && n <= 7) game.useOption(n - 1);
  if (e.code === 'KeyX' || e.code === 'KeyQ') game.trash();
  if (e.code === 'KeyR') toggleBook(true);
  if (e.code === 'KeyH' || e.key === 'F1'){ e.preventDefault(); toggleBook(true, 'now'); }
  if (e.code === 'KeyG') helper.go();
  if (e.code === 'KeyV') toggleCam();
  if (e.code === 'KeyT' || e.code === 'KeyC') talk();
  if (e.key === 'Escape'){ if (game.chatWith) game.closeChat(); else pause(); }
});
addEventListener('keyup', e => { player?.keys.delete(e.code); if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Digit')) game?.releaseHold(); });
addEventListener('blur', () => { player?.keys.clear(); game?.releaseHold(); });
$('mUse').addEventListener('pointerdown', e => { e.preventDefault(); Audio.resume(); game.usePrimary(); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('mUse').addEventListener(ev, () => game.releaseHold());
// T / 💬: talk to dad when looking at him (or when nobody is waiting), otherwise to the nearest customer
function talk(){ game.dadTalk.open(); }   // v10.4: T / the bubble only talk to táta now   // v10.4: no chatting with customers any more
$('mTalk').onclick = talk;

// ---------- HUD helpers ----------
app.toast = (t, cls = '', long = 0) => {   // long: an important alert that stays on screen
  const text = noEmo(t), box = $('toast'), all = [...box.querySelectorAll('.toast')]; if (!text) return;
  for (const c of all) if (c.textContent === text) c.remove();   // the same message twice = just show it again
  const d = document.createElement('div'); d.className = 'toast ' + cls + (long ? ' long' : ''); d.textContent = text; const s = long || 2.4; d.style.animationDuration = s + 's'; box.appendChild(d);
  const live = [...box.querySelectorAll('.toast')]; for (const c of live){ if (box.querySelectorAll('.toast').length <= 2) break; if (!c.classList.contains('long') || c === d) c.remove(); }
  setTimeout(() => d.remove(), s * 1000 + 50);
};
app.sub = (name, lang, text, tr, cls = '') => {
  if (!app.settings.subs) return;
  const d = document.createElement('div'); d.className = 'sub-line ' + cls;
  d.innerHTML = `<div class="n"></div><div class="o"></div>${tr ? '<div class="t"></div>' : ''}`;
  d.querySelector('.n').innerHTML = flagIco(lang); d.querySelector('.n').prepend(name + ' '); d.querySelector('.o').textContent = noEmo(text); if (tr) d.querySelector('.t').textContent = noEmo(tr);
  $('subs').appendChild(d); while ($('subs').children.length > 2) $('subs').firstChild.remove();
  setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4500 + text.length * 45);
};

// help center (recipes, controls, FAQ, live advice) – js/ui.js
function toggleBook(on, tab = 'recipes'){ if (on) helper.openCenter(tab); else helper.closeCenter(); }
function toggleCam(){ player.mode = player.mode === 'tp' ? 'fp' : 'tp'; game?.renderHeld(); app.toast(player.mode === 'fp' ? 'Pohled 1. osoby' : 'Pohled 3. osoby'); }

// ---------- screens ----------
function show(id){ for (const s of ['loading', 'auth', 'menu', 'settings', 'modal']) $(s).classList.toggle('show', s === id); }
function enterMenu(){
  app.view = 'menu'; show('menu'); $('hud').classList.add('hidden'); $('chat').classList.add('hidden'); $('book').classList.add('hidden'); game?.stop();
  for (const c of [...game.customers]) game.dropCustomer(c); game.customers = [];
  unlockPtr(); syncLockHint();
  hotak.group.visible = true; hotak.group.position.set(-1.2, .18, .4); hotak.group.rotation.y = 0; hotak.walk = 0; dawid.group.position.set(1.4, .18, .05); dawid.group.rotation.y = 0;
  { const nm = String(Auth.user?.name || 'Host').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('menuUser').innerHTML = `${ic('user')}<span><b>${nm}</b><small>${cloudLine()}</small></span>`; $('btnLogout').querySelector('span').textContent = Auth.user?.uid === 'guest' ? 'Přihlásit' : 'Odhlásit';
    const S = app.save?.story, d = S?.day; $('mmStoryInfo').textContent = S?.done && !d ? 'Dohráno, hrát znovu' : d ? `Pokračovat, večer ${Math.min(DAYS.length, d + 1)} z ${DAYS.length}` : `${DAYS.length} večerů u stánku s tátou`;
    $('mmIndexInfo').textContent = `${RARES.filter(r => app.save?.index?.[r.id]).length} z ${RARES.length}`; }
  $('revPop').classList.add('hidden'); app.badges(); fameInfo();
}
app.persist = (now = false) => { if (!app.save) app.save = {}; app.save.money = game.money; app.save.rep = game.rep; Auth.save(app.save, now); };
// ---------- badges & reviews (v10.29) ----------
app.badges = () => {   // called after every customer and on entering the menu
  const got = checkBadges(app.save); if (!got.length) return;
  if (app.view === 'game') game.stats.badges?.push(...got);
  app.toast(got.length === 1 ? `🏅 Nový odznak: ${got[0].n}` : `🏅 Nové odznaky: ${got.length}`, 'gold', 4); Audio.play('good');
  Auth.save(app.save);
};
const fameInfo = () => { const a = avg(app.save?.rev); $('mmFameInfo').textContent = `${badgeCount(app.save)} z ${BADGES.length}${a ? `, recenze ${a}` : ''}`; };
function openFame(tab = 'badges'){
  for (const b of $('fameTabs').children){ const on = b.dataset.ft === tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  $('fameBody').innerHTML = tab === 'badges' ? `<p class="hint">Máš ${badgeCount(app.save)} z ${BADGES.length} odznaků.</p>${badgesHTML(app.save)}` : reviewsHTML(app.save);
  $('fameBody').scrollTop = 0; $('fameScr').classList.remove('hidden');
}
const closeFame = () => $('fameScr').classList.add('hidden');
$('btnFame').onclick = () => openFame();
$('fameTabs').onclick = e => { const b = e.target.closest('[data-ft]'); if (b) openFame(b.dataset.ft); };
$('fameX').onclick = closeFame;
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
  if (s.day === 0){ s.bond = 0; s.takeOver = null; }   // new playthrough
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
app.hooks = {
  openOverlay(){ unlockPtr(); if (game && app.view === 'game'){ game.running = false; player.keys.clear(); game.releaseHold?.(); } syncLockHint(); },
  closeOverlay(){ if (game && app.view === 'game' && !$('modal').classList.contains('show') && $('book').classList.contains('hidden') && $('tour').classList.contains('hidden')) game.running = true; syncLockHint(); },
  openSettings: tab => { if (game && app.view === 'game'){ game.running = false; player.keys.clear(); game.releaseHold?.(); } openSettings(app.view === 'game' ? () => pause() : null, tab); },
};
const helper = app.helper = new Helper(app, { walkTo: t => { if (t.cust){ const c = t.cust; c.state === 'topay' ? game.openPOS(c) : game.walkToCustomer(c); } else if (t.key === 'dawid') game.dadTalk?.open(); else if (t.key) game.walkToStation(t.key); } });
const tour = app.tour = new Tour(app);
function showControls(){
  game.running = false;
  const t = isTouch, row = (i, b, sp) => `<div>${icon(i)}<span><b>${b}</b><span>${sp}</span></span></div>`;
  $('modalBody').className = 'panel narrow'; $('modalBody').innerHTML = `<h2>Vítej u stánku!</h2>
    <p class="hint">Neboj, nic nespěchá. Hra ti vždycky ukáže, co dělat dál.</p>
    <div class="ctrl-grid">${t ? row('touch', 'Levý palec', 'chůze') + row('view', 'Pravá strana', 'rozhlížení') + row('target', 'Ťukni na stroj', 'Hoťák k němu dojde') + row('hand', 'Žluté tlačítko', 'použít (nalévání = drž)')
      : row('key', 'W A S D', 'chůze (Shift = běh)') + row('mouse', 'Myš', 'rozhlížení – klikni do scény') + row('hand', 'E nebo klik', 'použít (nalévání = drž)') + row('help', 'H', 'nápověda kdykoli')}</div>
    <p class="hint">Panel vlevo nahoře ti vždy řekne další krok. Když nevíš kudy kam, zmáčkni <b>Doveď mě</b>.</p>
    <button class="btn primary" id="ctrlTour">${icon('play')}Ukaž mi, co je na obrazovce</button><button class="btn" id="ctrlOk">Rozumím, jdeme na to</button>`;
  show('modal');
  $('ctrlOk').onclick = () => { localStorage.setItem('uh_ctrl_seen', '1'); show(null); game.running = true; };
  $('ctrlTour').onclick = () => { localStorage.setItem('uh_ctrl_seen', '1'); show(null); game.running = true; setTimeout(() => tour.start(), 250); };
}
let skip = false;
async function cutscene(lines){
  app.view = 'story'; show(null); $('hud').classList.add('hidden'); $('story').classList.remove('hidden');
  hotak.group.visible = true; hotak.group.position.set(-1.2, .18, .4); dawid.group.position.set(1.4, .18, .05);
  for (const [who, lang, text, tr] of lines){
    const name = who === 'dawid' ? 'Dawid Kazimierski' : who === 'hotak' ? 'Hoťák' : '';
    if (who === 'dawid'){ cam.storyPos = new THREE.Vector3(3.9, 1.95, 3.5); cam.storyLook = new THREE.Vector3(2.7, 1.55, .35); dawid.say(4); dawid.group.rotation.y = .45; }
    else if (who === 'hotak'){ cam.storyPos = new THREE.Vector3(-2.4, 1.95, 3.5); cam.storyLook = new THREE.Vector3(-1.15, 1.55, .4); hotak.say(4); hotak.group.rotation.y = -.4; }
    else { cam.storyPos = VIEWS.front.pos.clone().add(new THREE.Vector3(0, 1, 3)); cam.storyLook = new THREE.Vector3(-1, 3.5, -4); }
    $('stName').textContent = name; $('stText').textContent = text; $('stTr').textContent = noEmo(tr); $('stText').textContent = noEmo(text);
    for (const id of ['stName', 'stText', 'stTr']) $(id).animate?.([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: id === 'stTr' ? 140 : 0, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
    $('stName').style.display = name ? '' : 'none';
    await new Promise(res => {
      const done = () => { $('story').removeEventListener('click', done); removeEventListener('keydown', key); res(); };
      const key = e => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') done(); if (e.key === 'Escape'){ skip = true; done(); } };
      setTimeout(() => { $('story').addEventListener('click', done); addEventListener('keydown', key); }, 250);
    });
    Audio.play('click');
    if (skip){ skip = false; break; }
  }
  $('story').classList.add('hidden'); hotak.group.rotation.y = 0; dawid.group.rotation.y = 0;
}
$('stSkip').addEventListener('click', () => { skip = true; });
app.endDay = () => {
  const day = game.day, story = game.mode === 'story', st = game.stats;
  const ratio = st.served ? st.perfect / st.served : 0, stars = !story ? 0 : ratio > .7 ? 3 : ratio > .4 ? 2 : 1;
  game.stop(); unlockPtr(); app.persist();
  const goals = story ? game.goals.map(g => `<div class="${g.done ? '' : 'no'}">${ic(g.done ? 'check' : 'close')}${noEmo(game.goalText(g)).replace(/[&<>]/g, '')}</div>`).join('') : '';
  const eur = v => v.toFixed(2).replace('.', ',') + ' €', rows = [['Obslouženo', st.served], ['Perfektních porcí', st.perfect], ['Popovídáno s lidmi', st.chats], ['Dýška', st.tips && eur(st.tips)], ['Nových sledujících', st.followers]].filter((r, i) => !i || r[1]);
  $('modalBody').className = 'panel narrow';
  $('modalBody').innerHTML = `<h2>${story ? day.title : 'Konec směny'}</h2>${story ? `<div class="stars" role="img" aria-label="${stars} ze 3 hvězd">${[0, 1, 2].map(i => `<svg class="${i < stars ? 'on' : ''}" style="--i:${i}" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join('')}</div>` : ''}
    <div class="end-sum">${eur(game.dayMoney)}<small>dnešní tržba</small></div>${goals ? `<div class="end-goals">${goals}</div>` : ''}
    <div class="stats">${rows.map(([n, v]) => `<span>${n}</span><b>${v}</b>`).join('')}${st.rev?.n ? `<span>Hodnocení od lidí</span><b class="rv-end">${starsHTML(Math.round(st.rev.sum / st.rev.n))} ${avg(st.rev)}</b>` : ''}</div>${st.badges?.length ? `<div class="bdg-grid one">${st.badges.map(b => badgeHTML(b, app.save)).join('')}</div>` : ''}
    <button class="btn primary" id="mNext">${story ? 'Pokračovat' : 'Do menu'}</button>${story ? '<button class="btn ghost" id="mMenu">Do menu</button>' : ''}`;
  show('modal');
  $('mMenu')?.addEventListener('click', enterMenu);
  $('mNext').onclick = async () => {
    if (!story) return enterMenu();
    app.save.story.day++; Auth.save(app.save, true); await cutscene(day.outro);
    if (app.save.story.day >= DAYS.length){ const S = app.save.story; await cutscene(epilogue(S.bond || 0, S.takeOver)); S.done = true; S.day = 0; Auth.save(app.save, true); return enterMenu(); }
    startStory();
  };
};
function pause(){
  if (app.view !== 'game') return;
  game.running = false; player.keys.clear(); game.releaseHold(); game.endCrank(); unlockPtr();
  $('modalBody').className = 'panel narrow pause';
  $('modalBody').innerHTML = `<h2>Pauza</h2><button class="btn primary" id="pRes">${ic('play')}Pokračovat</button>
    <div class="p-grid"><button class="btn" id="pPhoto">${ic('camera')}Fotomód</button><button class="btn" id="pBook">${ic('help')}Nápověda</button><button class="btn" id="pSet">${ic('sliders')}Nastavení</button><button class="btn" id="pFame">${ic('medal')}Odznaky</button><button class="btn" id="pCam">${ic('view')}<span>${player.mode === 'tp' ? 'Vidět očima Hoťáka' : 'Vidět Hoťáka zezadu'}</span></button></div>
    ${game.mode === 'sandbox' ? `<label class="p-rate">Zákazníků<input type="range" id="pRate" min=".3" max="3" step=".1" value="${app.sandboxRate || 1}"></label>` : ''}
    <div class="p-end"><button class="btn ghost" id="pEnd">${game.mode === 'sandbox' ? 'Ukončit směnu' : 'Přeskočit večer'}</button><button class="btn ghost" id="pMenu">Odejít do menu</button></div>`;
  show('modal');
  $('pRes').onclick = () => { show(null); game.running = true; if (!isTouch) lockPtr(); };
  $('pBook').onclick = () => { show(null); toggleBook(true, 'now'); };
  $('pPhoto').onclick = () => openPhoto('pause');
  $('pFame').onclick = () => openFame();
  $('pCam').onclick = () => { toggleCam(); $('pRes').click(); };
  $('pSet').onclick = () => openSettings(() => pause());
  $('pMenu').onclick = () => { app.persist(); enterMenu(); };
  $('pRate')?.addEventListener('input', e => app.sandboxRate = +e.target.value);
  $('pEnd') && ($('pEnd').onclick = () => app.endDay());
}
$('hudMenu').onclick = pause;

// ---------- settings (UI built by js/ui.js) ----------
let setBack = null;
const saveSettings = () => localStorage.setItem(LS_SET, JSON.stringify(app.settings));
const GFX_SET = new Set([...GFX_KEYS, 'snowAmt']);
const SET = buildSettings(app, {
  recommend, preset: q => setPreset(q),
  changed(k, from){
    const s = app.settings;
    if (k === 'helpLevel') s.hints = s.helpLevel !== 'off';
    if (k === 'tod'){ applyTOD(s.tod); }
    else if (k === 'uiScale'){ app.applyLayout(); }
    else if (k === 'musicVol' || k === 'sfxVol'){ Audio.setVolumes(s); }
    else if (k === 'fov'){ resize(); }
    else if (k === 'fps'){ $('fps').classList.toggle('hidden', !s.fps); }
    else if (k === 'autoRes'){ dynScale = 1; applyPR(); }
    else if (GFX_SET.has(k)){ s.quality = 'custom'; if (k !== 'crowd' && from !== 'input') applyGfx(); SET.refresh(); }
    saveSettings();
  },
});
function readAI(){
  const s = app.settings;
  s.aiProvider = $('sAiProv').value; s.puterModel = $('sPutModel').value; s.localModel = $('sLocalModel').value; s.aiOn = $('sAiOn').checked; s.aiKey = $('sAiKey').value.trim(); s.aiModel = $('sAiModel').value;
  s.langs = [...document.querySelectorAll('.sLang')].filter(c => c.checked).map(c => c.value); if (!s.langs.length) s.langs = ['de'];
  const oldGpu = s.gpuPref; s.gpuPref = $('sGpu').value; if (oldGpu !== s.gpuPref) $('gpuReload').style.display = '';
  saveSettings(); if (app.view === 'game') app.loadAI();
}
for (const id of ['sAiProv', 'sPutModel', 'sLocalModel', 'sAiOn', 'sAiKey', 'sAiModel', 'sGpu']) $(id).addEventListener('change', () => { readAI(); $('setSaved').classList.add('on'); setTimeout(() => $('setSaved').classList.remove('on'), 1200); });
document.querySelectorAll('.sLang').forEach(c => c.addEventListener('change', readAI));
function openSettings(back, tab){
  setBack = back || null; const s = app.settings; show('settings'); unlockPtr();
  SET.refresh();
  $('sAiProv').value = s.aiProvider; $('sAiOn').checked = s.aiOn; $('sAiKey').value = s.aiKey; $('sAiModel').value = s.aiModel;
  document.querySelectorAll('.sLang').forEach(c => c.checked = s.langs.includes(c.value));
  { const nm = String(Auth.user?.name || 'Host').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); $('restoreMoney').style.display = app.save?.restored23 ? 'none' : ''; $('accInfo').innerHTML = `<div class="opt">${icon('user')}<div class="opt-txt"><b>${nm}</b><small>${Auth.modeText()}</small></div></div>`; }
  $('gpuInfo').innerHTML = `Grafika, kterou prohlížeč používá: <b>${app.gpu}</b>` + (app.weakGpu && !isTouch ? `<br>Prohlížeč běží na <b>integrované</b> grafice. Přepni ho na dedikovanou: <b>Windows → Nastavení → Systém → Zobrazení → Grafika</b> → přidej Chrome/Edge → Možnosti → <b>Vysoký výkon</b> (u NVIDIA/AMD stejně v jejich ovládacím panelu), pak prohlížeč úplně restartuj. Ověříš na <code>chrome://gpu</code>.` : '');
  $('sGpu').value = s.gpuPref || 'high'; $('sPutModel').value = s.puterModel; $('sLocalModel').value = s.localModel || 'fast'; aiStat('AI teď mluví přes: ' + AI_NAMES[autoEngine()]); if (s.aiProvider === 'puter') puterSignedIn().then(ok => { setPuterOK(ok); $('puterState').textContent = ok ? 'přihlášen' : 'nepřihlášen'; }).catch(() => {});
  if (tab) document.querySelector(`#setTabs [data-st="${tab}"]`)?.click();
  gpuDiag();
}
async function gpuDiag(){
  if (!navigator.gpu) return;
  try { const out = []; for (const pp of ['high-performance', 'low-power']){ const a = await navigator.gpu.requestAdapter({ powerPreference: pp }); const i = a?.info || (await a?.requestAdapterInfo?.()) || {}; out.push(`${pp === 'high-performance' ? 'výkonná' : 'úsporná'}: ${[i.vendor, i.architecture, i.description].filter(Boolean).join(' ') || '?'}`); } $('gpuInfo').innerHTML += `<br><small>Dostupné GPU (WebGPU): ${out.join(' · ')}</small>`; } catch {}
}
$('setClose').onclick = () => { readAI(); if (setBack) setBack(); else enterMenu(); };
$('exportSave').onclick = async () => { const code = Auth.exportCode(app.save || {}); try { await navigator.clipboard.writeText(code); app.toast('Kód zkopírován', 'good'); } catch { prompt('Zkopíruj si kód:', code); } };
$('importSave').onclick = () => { const code = prompt('Vlož kód uložení:'); if (!code) return; try { app.save = Auth.importCode(code); Auth.save(app.save); app.toast('Načteno', 'good'); } catch { app.toast('Neplatný kód', 'bad'); } };
// v10.23: the v10.20 login outage could overwrite money with a fresh guest save – every account may restore its amount once
$('restoreMoney').onclick = () => {
  if (!app.save) app.save = { story: { day: 0 }, money: 0, rep: 50 };
  if (app.save.restored23) return app.toast('Peníze už jsi jednou vrátil', 'bad');
  const v = Math.round(parseFloat(String(prompt('Kolik peněz (€) jsi měl před výpadkem? Jde to jen jednou, max. 10 000 €.') || '').replace(',', '.').replace(/[^0-9.]/g, '')));
  if (!(v > 0)) return; const amt = Math.min(10000, v);
  if (amt <= (app.save.money || 0)) return app.toast('Teď už máš víc, nic se neměnilo');
  app.save.money = amt; app.save.restored23 = true; if (game) game.money = amt;
  Auth.save(app.save, true); $('restoreMoney').style.display = 'none'; app.toast(`Vráceno: ${amt} €`, 'good');
};
$('resetSave').onclick = () => { if (confirm('Opravdu smazat celý postup?')){ app.save = { story: { day: 0 }, money: 0, rep: 50 }; Auth.save(app.save); app.toast('Smazáno', 'bad'); } };
$('resetCtrl').onclick = () => { localStorage.removeItem('uh_ctrl_seen'); localStorage.removeItem('uh_tips'); helper.tips.clear(); app.toast('Návod se znovu ukáže', 'good'); };
$('tourBtn').onclick = () => { if (app.view !== 'game') return app.toast('Prohlídka funguje ve hře – spusť Příběh nebo Volnou hru'); $('setClose').click(); setTimeout(() => tour.start(), 300); };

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
// ---------- photo mode (js/photomode.js) ----------
const canPhoto = () => inGame() && !game.posC && !game.chatWith && !game.dadTalk?.isOpen && ['book', 'tour', 'fameScr'].every(id => $(id).classList.contains('hidden')) && !$('modal').classList.contains('show');
const photo = app.photo = createPhotoMode({
  app, renderer, scene, camera, gfx, applyTOD, fill: v => { hemi.intensity = (TOD[app.settings.tod] || TOD.night).hemi * (1 + v * 3); }, resize, applyPR, updLOD, snow: () => snow, time: () => simT,
  actors: () => ({ hotak, dawid, people: [...peds.map(p => p.c), ...game.customers.flatMap(c => [c.char, c.mate].filter(Boolean))] }),
  fx: () => fxUpdate(simT), canOpen: canPhoto, open: openPhoto,
  onExit(from){ if (from === 'menu') return enterMenu(); app.view = 'game'; $('hud').classList.remove('hidden'); if (from === 'pause') return pause(); game.running = true; if (!isTouch) lockPtr(); },
});
function openPhoto(from){
  if (from !== 'menu'){ game.running = false; player.keys.clear(); player.joy.set(0, 0); joyId = null; joyEl.classList.remove('on'); game.releaseHold(); game.endCrank(); game.arrow.visible = false; app.persist(true); }
  show(null); $('hud').classList.add('hidden'); unlockPtr(); photo.enter(from); syncLockHint();
}
$('btnPhoto').onclick = () => openPhoto('menu');
$('hudPhoto').onclick = () => { if (canPhoto()) openPhoto('game'); };
$('btnSettings').onclick = () => openSettings();
$('btnHelp').onclick = () => toggleBook(true, 'now');
// ---- update button: bypass every cache and load the newest build ----
const CUR_VER = document.querySelector('[data-c=mm-ver] b')?.textContent || '';
const latestVer = async () => { const t = await (await fetch('index.html?nc=' + Date.now(), { cache: 'no-store' })).text(); return t.match(/mm-ver">v<b>([^<]+)</)?.[1] || ''; };
const checkUpdate = async () => { try { const v = await latestVer(); if (v && v !== CUR_VER){ $('mmUpdInfo').textContent = `Vyšla nová verze ${v}. Načíst`; $('btnUpdate').classList.add('new'); } } catch {} };
setTimeout(checkUpdate, 2500);
$('btnUpdate').onclick = async () => {
  $('mmUpdInfo').textContent = 'Načítám novou verzi…';
  try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); } catch {}
  try { for (const k of await caches?.keys?.() || []) await caches.delete(k); } catch {}
  let v = ''; try { v = await latestVer(); } catch {}
  location.replace(location.pathname + '?u=' + encodeURIComponent(v || 'x') + '-' + Date.now() + location.hash);
};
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
$('indexX').onclick = () => $('indexScr').classList.add('hidden');
$('logX').onclick = () => $('log').classList.add('hidden');
for (const id of ['indexScr', 'fameScr', 'log', 'book']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).querySelector('.ov-head .icon').click(); });
addEventListener('keydown', e => { if (e.key !== 'Escape' || app.view !== 'menu') return; for (const id of ['indexScr', 'log', 'book']) if (!$(id).classList.contains('hidden')){ $(id).querySelector('.ov-head .icon').click(); return; } if ($('settings').classList.contains('show')) $('setClose').click(); });
$('gpuReload').onclick = () => { readAI(); location.reload(); };
$('aiDownload').onclick = async () => {
  const a = await chromeCheck();
  if (a === 'available'){ aiStat('AI teď mluví přes: ' + AI_NAMES.chrome); return app.toast('Vestavěná AI Chrome už je připravená ✓', 'good'); }
  if (a === 'downloadable' || a === 'downloading'){ $('aiDlState').textContent = 'stahuji Gemini Nano…'; try { await chromeDownload(p => { $('aiDlState').textContent = Math.round(p * 100) + ' %'; }); app.toast('Vestavěná AI Chrome připravena ✓', 'good'); aiStat('AI teď mluví přes: ' + AI_NAMES.chrome); return; } catch {} }
  app.settings.localModel = $('sLocalModel').value; startLocal();
};
$('puterSign').onclick = async () => { try { const ok = await puterSignIn(); setPuterOK(!!ok); $('puterState').textContent = ok ? '✓ přihlášen' : 'nepřihlášen'; app.toast(ok ? 'Puter AI přihlášena ✓' : 'Přihlášení se nezdařilo', ok ? 'good' : 'bad'); } catch (e){ app.toast('Puter se nepodařilo načíst (blokuje to adblock/síť?)', 'bad'); } };
document.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => app.setTOD(b.dataset.tod));

// ---------- loop ----------
let simT = 0;   // game time: stands still while photo mode freezes the scene
const fxUpdate = t => FX.update(t, renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
const clock = new THREE.Clock(); let fpsT = 0, fpsN = 0, frameN = 0, perfT = 0, perfN = 0, settle = 2;
function loop(){
  requestAnimationFrame(loop);
  const raw = clock.getDelta(), real = Math.min(.05, raw), dt = photo.frozen ? 0 : real, t = photo.frozen ? simT : (simT += raw);
  for (const f of ctx.animated) f(t, dt);
  bulbs?.update(t); fxUpdate(t); if (ctx.sky) ctx.sky.material.uniforms.uTime.value = t;
  if (snow) snow.userData.update(dt, t);
  if (game){
    if (app.view === 'game' && game.running) game.update(dt);
    else { hotak.update(dt); dawid.update(dt); for (const c of game.customers){ c.char.update(dt); if (photo.active) c.mate?.update(dt); } }
  }
  if (photo.frozen){ for (const p of peds) if (p.c.group.visible && !p.claimed) p.c.update(0); } else updatePeds(dt);
  ambientGreetings(dt);
  updateCamera(dt, t); if (photo.active) photo.update(real); LOD_CAM.copy(camera.position); camera.getWorldDirection(LOD_DIR);
  if (player?.fp){ const on = app.view === 'game' && player.mode === 'fp'; player.fp.group.visible = on; if (on) player.animateArms(dt, !!game.held); }
  if (renderer.shadowMap.enabled && (frameN++ % 3) === 0) renderer.shadowMap.needsUpdate = true;
  if ((frameN & 7) === 0){ document.body.classList.toggle('in-game', app.view === 'game'); syncLockHint(); }
  helper.update(dt, camera);
  if (pendingPR){ pendingPR = false; applyPR(); }   // v10.4: resize right before rendering – resizing after it showed one blank frame (the flicker)
  gfx.render(t, !!player?.fp?.group.visible);
  fpsN++; fpsT += raw; if (fpsT > .5){ $('fps').textContent = Math.round(fpsN / fpsT) + ' fps · ' + renderer.getPixelRatio().toFixed(2) + '×'; fpsN = 0; fpsT = 0; }
  // dynamic resolution: keep the game smooth on weaker devices
  if (app.settings.autoRes && !document.hidden){
    perfT += raw; perfN++;
    if (perfT > 1.5){
      const fps = perfN / perfT; perfT = 0; perfN = 0;
      // hysteresis: go down after 2 slow windows, up only after 4 fast ones, then wait – no more ping-pong every 1.5 s
      slowN = fps < 45 ? slowN + 1 : 0; fastN = fps > 58 ? fastN + 1 : 0;
      if (settle > 0) settle--;
      else if (slowN >= 2 && dynScale > .6){ dynScale = Math.max(.6, dynScale - (fps < 28 ? .2 : .1)); pendingPR = true; settle = 2; slowN = fastN = 0; }
      else if (fastN >= 4 && dynScale < 1){ dynScale = Math.min(1, dynScale + .1); pendingPR = true; settle = 3; slowN = fastN = 0; }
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
