import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, makeSnow, Bulbs } from './world.js';
import { buildStall } from './stall.js';
import { Character, randomLook, makeHotak, makeDawid } from './characters.js';
import { Game } from './game.js';
import { DAYS } from './story.js';
import { FLAGS, MENU, itemLabel, VARIANT_CS } from './dialogue.js';
import { TTS } from './tts.js';
import { Audio } from './audio.js';
import { Auth } from './auth.js';
import * as T from './textures.js';

// localStorage may be unavailable (sandboxed frames / private mode) – fall back to memory
try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); } catch { const mem = {}; Object.defineProperty(window, 'localStorage', { value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } }); }
const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches;
const DEFAULTS = {
  quality: isTouch ? 'medium' : 'high', res: Math.min(window.devicePixelRatio, isTouch ? 1.5 : 2), shadows: true, bloom: true, snow: true, crowd: isTouch ? 8 : 16, fov: 58, fps: false,
  musicVol: .5, sfxVol: .8, voiceVol: 1, tts: 'browser', elKey: '', elModel: 'eleven_multilingual_v2',
  aiOn: false, aiKey: '', aiModel: 'claude-opus-5-5', langs: ['de', 'pl', 'cs', 'en'],
  difficulty: 'normal', subs: true, hints: true, vibe: true,
};
const LS_SET = 'uh_settings';
const app = window.app = {
  settings: { ...DEFAULTS, ...JSON.parse(localStorage.getItem(LS_SET) || '{}') },
  days: DAYS, colliders: [], save: null, view: 'menu',
};
TTS.settings = app.settings;
const setLoad = (p, t) => { $('loadbar').style.width = p + '%'; if (t) $('loadtxt').textContent = t; };
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------- renderer ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: app.settings.quality !== 'low', powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
T.setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
const scene = app.scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#3a4568', .018);
const camera = app.camera = new THREE.PerspectiveCamera(app.settings.fov, innerWidth / innerHeight, .05, 600);
camera.position.set(.3, 2.6, 11.5);

const hemi = new THREE.HemisphereLight('#7f93c8', '#2a2018', .75); scene.add(hemi);
const moon = new THREE.DirectionalLight('#a8b8ff', .9); moon.position.set(-14, 22, 10); moon.castShadow = true;
moon.shadow.camera.left = -14; moon.shadow.camera.right = 14; moon.shadow.camera.top = 14; moon.shadow.camera.bottom = -14; moon.shadow.camera.far = 70; moon.shadow.bias = -.0004; moon.shadow.normalBias = .03;
scene.add(moon); scene.add(moon.target); moon.target.position.set(0, 0, 2);
const treeLight = new THREE.PointLight('#ffb060', 18, 14, 1.8); treeLight.position.set(-3.3, 4, -5); scene.add(treeLight);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .45, .9);
composer.addPass(bloom); composer.addPass(new OutputPass());

let snow = null;
function applyGfx(){
  const s = app.settings, q = s.quality;
  renderer.setPixelRatio(Math.min(s.res, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2.5));
  renderer.shadowMap.enabled = s.shadows && q !== 'low';
  moon.shadow.mapSize.set(q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024, q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024); moon.shadow.map?.dispose(); moon.shadow.map = null;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  bloom.enabled = s.bloom && q !== 'low';
  camera.fov = s.fov; camera.updateProjectionMatrix();
  if (snow){ scene.remove(snow); snow.geometry.dispose(); snow = null; }
  if (s.snow) snow = makeSnow(scene, { low: 600, medium: 1500, high: 3000, ultra: 5000 }[q]);
  $('fps').classList.toggle('hidden', !s.fps);
  resize();
}
function resize(){
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = Math.min(100, app.settings.fov * (w / h < 1 ? 1.55 : 1)); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- world ----------
const ctx = { animated: [], colliders: app.colliders, firs: [], quality: app.settings.quality };
let bulbs, stall, game, hotak, dawid;
const peds = [];

async function build(){
  setLoad(10, 'Dláždíme Untermarkt…'); await frame();
  bulbs = ctx.bulbs = new Bulbs(scene, 6000);
  buildWorld(scene, ctx);
  setLoad(45, 'Stavíme stánek U Hoťáka…'); await frame();
  stall = app.stall = buildStall(scene, ctx);
  setLoad(65, 'Hoťák a Dawid se oblékají…'); await frame();
  const apronTex = T.labelTexture('U HOŤÁKA', 'rgba(0,0,0,0)', '#ffd27a', 256, 64, '700 34px Fredoka, Arial');
  hotak = makeHotak(apronTex); hotak.group.position.set(-1.2, .18, .45); scene.add(hotak.group); hotak.targetX = -1.2;
  dawid = makeDawid(apronTex); dawid.group.position.set(2.75, .18, .4); scene.add(dawid.group); dawid.targetX = 2.75;
  setLoad(80, 'Na trh přicházejí lidé…'); await frame();
  for (let i = 0; i < 30; i++){ const c = new Character(randomLook()); c.group.visible = false; scene.add(c.group); peds.push({ c, t: null }); }
  game = app.game = new Game(app); game.setStaff(hotak, dawid);
  applyGfx();
  setLoad(95, 'Zapínáme světýlka…'); await frame();
  renderer.compile(scene, camera);
}

// ambient pedestrians
const WANDER = [[-12, 4], [-12, 14], [10, 3], [9, 15], [-4, 10], [3, 7], [0, 15], [-14, -8], [13, -8], [6, -9], [-7, -9], [2, 18], [-3, 5.5]];
function updatePeds(dt){
  const n = Math.min(peds.length, app.settings.crowd);
  peds.forEach((p, i) => {
    const on = i < n; p.c.group.visible = on; if (!on) return;
    const g = p.c.group.position;
    if (!p.t){ const a = WANDER[Math.floor(Math.random() * WANDER.length)]; g.set(a[0] + Math.random() * 2, 0, a[1] + Math.random() * 2); p.t = new THREE.Vector3(); p.pause = 0; }
    if (p.pause > 0){ p.pause -= dt; p.c.walk = Math.max(0, p.c.walk - dt * 4); }
    else {
      const d = p.t.clone().sub(g); d.y = 0;
      if (d.length() < .3){ const a = WANDER[Math.floor(Math.random() * WANDER.length)]; p.t.set(a[0] + (Math.random() - .5) * 3, 0, a[1] + (Math.random() - .5) * 3); p.pause = Math.random() < .4 ? 2 + Math.random() * 5 : 0; }
      else {
        const s = d.normalize();
        for (const col of app.colliders){ if (col.r){ const o = new THREE.Vector3(g.x - col.x, 0, g.z - col.z); const l = o.length(); if (l < col.r + .4) s.add(o.normalize().multiplyScalar(1.5)); } else { const [x0, x1, z0, z1] = col.box; if (g.x > x0 - .5 && g.x < x1 + .5 && g.z > z0 - .5 && g.z < z1 + .8) s.add(new THREE.Vector3(0, 0, g.z > 0 ? 1.5 : -1.5)); } }
        s.normalize(); g.addScaledVector(s, dt * 1.1); p.c.walk = Math.min(1, p.c.walk + dt * 3);
        const yaw = Math.atan2(s.x, s.z); let dy = yaw - p.c.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.c.group.rotation.y += dy * Math.min(1, dt * 6);
      }
    }
    p.c.update(dt);
  });
}

// ---------- camera ----------
const VIEWS = {
  menu: { pos: new THREE.Vector3(.4, 2.5, 11.8), look: new THREE.Vector3(-.4, 2.6, -2) },
  work: { pos: new THREE.Vector3(0, 2.48, -1.35), look: new THREE.Vector3(0, .75, 3.6) },
  front: { pos: new THREE.Vector3(.3, 2.2, 9), look: new THREE.Vector3(0, 1.6, 0) },
  top: { pos: new THREE.Vector3(5, 7, 9), look: new THREE.Vector3(0, 1, 1) },
};
const cam = { pos: VIEWS.menu.pos.clone(), look: VIEWS.menu.look.clone(), yaw: 0, focus: null, orbit: { az: .3, el: .35, r: 16 } };
app.focusStation = x => { cam.focus = x; };
function updateCamera(dt, t){
  let tp, tl;
  if (app.view === 'menu'){ tp = VIEWS.menu.pos.clone().add(new THREE.Vector3(Math.sin(t * .08) * 1.6, Math.sin(t * .11) * .3, Math.cos(t * .08) * .6)); tl = VIEWS.menu.look; }
  else if (app.view === 'photo'){ const o = cam.orbit; tl = new THREE.Vector3(0, 2, 2); tp = new THREE.Vector3(Math.sin(o.az) * Math.cos(o.el) * o.r, Math.sin(o.el) * o.r + 1, Math.cos(o.az) * Math.cos(o.el) * o.r + 2); }
  else if (app.view === 'story'){ tp = cam.storyPos || VIEWS.front.pos; tl = cam.storyLook || VIEWS.front.look; }
  else {
    const v = VIEWS[app.camMode || 'work']; tp = v.pos.clone(); tl = v.look.clone();
    if ((app.camMode || 'work') === 'work'){
      if (cam.focus != null){ const side = cam.focus > 0 ? -1 : 1; tp.set(cam.focus + side * .55, 2.45, .3); tl.set(cam.focus, 1.05, 1.35); }
      else { tl.x += Math.sin(cam.yaw) * 3; }
    }
  }
  const k = 1 - Math.pow(.03, dt);
  cam.pos.lerp(tp, k); cam.look.lerp(tl, k);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
}

// ---------- input ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null; const touches = new Map();
canvas.addEventListener('pointerdown', e => { Audio.init(); Audio.resume(); down = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: cam.yaw, az: cam.orbit.az, el: cam.orbit.el }; touches.set(e.pointerId, e); });
canvas.addEventListener('pointermove', e => {
  if (touches.size === 2 && app.view === 'photo'){ const [a, b] = [...touches.values()]; const d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); touches.set(e.pointerId, e); const [c, d] = [...touches.values()]; const d1 = Math.hypot(c.clientX - d.clientX, c.clientY - d.clientY); cam.orbit.r = THREE.MathUtils.clamp(cam.orbit.r * d0 / d1, 4, 34); return; }
  touches.set(e.pointerId, e);
  if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (app.view === 'photo'){ cam.orbit.az = down.az - dx * .005; cam.orbit.el = THREE.MathUtils.clamp(down.el + dy * .004, .05, 1.3); }
  else if (app.view === 'game' && (app.camMode || 'work') === 'work' && cam.focus == null) cam.yaw = THREE.MathUtils.clamp(down.yaw - dx * .002, -.5, .5);
});
canvas.addEventListener('wheel', e => { if (app.view === 'photo') cam.orbit.r = THREE.MathUtils.clamp(cam.orbit.r + e.deltaY * .01, 4, 34); }, { passive: true });
const endPtr = e => {
  touches.delete(e.pointerId);
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 10 || app.view !== 'game') return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(scene.children, true);
  for (const h of hits){
    let o = h.object; if (o.isPoints || o.isSprite) continue;
    if (o.userData.station){ game.openStation(o.userData.station); return; }
    if (o.userData.char){ const c = game.customers.find(c => c.char === o.userData.char); if (c){ game.openChat(c); return; } }
    if (h.distance > 1) break;
  }
  if (cam.focus != null) game.closePanel();
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', e => { touches.delete(e.pointerId); down = null; });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (app.view !== 'game') return;
  const map = { '1': 'press', '2': 'fryer', '3': 'sugar', '4': 'cone', '5': 'pan', '6': 'topping', '7': 'krapfen', '8': 'kakao' };
  if (map[e.key]) game.openStation(map[e.key]);
  if (e.key === 'e' || e.key === ' ') game.store();
  if (e.key === 'Escape'){ if (game.panel) game.closePanel(); else pause(); }
  if (e.key === 'c') cycleCam();
});

// ---------- HUD helpers ----------
app.toast = (t, cls = '') => { const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = t; $('toast').appendChild(d); setTimeout(() => d.remove(), 1600); };
app.sub = (name, lang, text, tr, cls = '') => {
  if (!app.settings.subs) return;
  const d = document.createElement('div'); d.className = 'sub-line ' + cls;
  d.innerHTML = `<div class="n"></div><div class="o"></div>${tr ? '<div class="t"></div>' : ''}`;
  d.querySelector('.n').textContent = name + ' ' + (FLAGS[lang] || ''); d.querySelector('.o').textContent = text; if (tr) d.querySelector('.t').textContent = '🇨🇿 ' + tr;
  $('subs').appendChild(d); while ($('subs').children.length > 3) $('subs').firstChild.remove();
  setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4500 + text.length * 40);
};
app.renderOrders = () => {
  const box = $('orders'); box.innerHTML = '';
  for (const c of game.customers.filter(c => c.state === 'wait' || c.state === 'order')){
    const d = document.createElement('div'); d.className = 'order'; d.dataset.id = c.id;
    d.innerHTML = `<div class="who"><span>${FLAGS[c.lang]} ${c.name}</span><span>${c.kind === 'rude' ? '😠' : c.special ? '⭐' : ''}</span></div>` +
      c.order.map((o, i) => `<div class="item" style="${c.got[i] ? 'text-decoration:line-through;opacity:.5' : ''}">${MENU[o.type].icon} ${itemLabel(o)}</div>`).join('') +
      `<div class="pat"><i style="width:${c.patience / c.patienceMax * 100}%"></i></div>` + (c.state === 'wait' ? '<button class="serve">Podat ✋</button>' : '<div style="font-size:11px;opacity:.6">objednává…</div>');
    d.querySelector('.serve')?.addEventListener('click', e => { e.stopPropagation(); game.serve(c); });
    d.addEventListener('click', () => game.openChat(c));
    box.appendChild(d);
  }
};
app.updateOrderBars = () => { for (const d of $('orders').children){ const c = game.customers.find(c => c.id === d.dataset.id); if (!c) continue; const p = c.patience / c.patienceMax; const i = d.querySelector('.pat i'); i.style.width = (p * 100) + '%'; i.style.background = p < .3 ? '#e84a4a' : p < .6 ? '#f0b030' : '#3cc878'; if (p < .3 && !d.classList.contains('angry')) d.classList.add('angry'); } };

// ---------- screens ----------
function show(id){ for (const s of ['loading', 'auth', 'menu', 'settings', 'modal']) $(s).classList.toggle('show', s === id); }
function enterMenu(){ app.view = 'menu'; show('menu'); $('hud').classList.add('hidden'); $('chat').classList.add('hidden'); game?.stop(); $('menuUser').textContent = `👤 ${Auth.user?.name || 'Host'}` + (app.save?.story?.day ? ` · Příběh: den ${Math.min(5, app.save.story.day + 1)}/5` : ''); }
app.persist = () => { if (!app.save) app.save = {}; app.save.money = game.money; app.save.rep = game.rep; Auth.save(app.save); };

async function startStory(){
  const s = app.save.story || (app.save.story = { day: 0 });
  if (s.day >= DAYS.length) s.day = 0;
  const day = DAYS[s.day];
  await cutscene(day.intro);
  beginPlay('story', day);
}
function beginPlay(mode, day){
  show(null); app.view = 'game'; app.camMode = 'work'; cam.focus = null;
  $('hud').classList.remove('hidden');
  game.money = app.save.money || 0; game.rep = app.save.rep ?? 50;
  game.start(mode, day);
  Audio.bell?.(); Audio.play('bell');
}
async function cutscene(lines){
  app.view = 'story'; show(null); $('hud').classList.add('hidden'); $('story').classList.remove('hidden');
  for (const [who, lang, text, tr] of lines){
    const name = who === 'dawid' ? 'Dawid Kazimierski' : who === 'hotak' ? 'Hoťák' : '';
    if (who === 'dawid'){ cam.storyPos = new THREE.Vector3(3.6, 1.9, 3.4); cam.storyLook = new THREE.Vector3(2.4, 1.6, .4); dawid.say(4); dawid.group.rotation.y = .5; }
    else if (who === 'hotak'){ cam.storyPos = new THREE.Vector3(-2.4, 1.9, 3.4); cam.storyLook = new THREE.Vector3(-1.1, 1.6, .4); hotak.say(4); hotak.group.rotation.y = -.4; }
    else { cam.storyPos = VIEWS.front.pos.clone().add(new THREE.Vector3(0, 1, 3)); cam.storyLook = new THREE.Vector3(-1, 3.5, -4); }
    $('stName').textContent = name; $('stText').textContent = text; $('stTr').textContent = tr ? '🇨🇿 ' + tr : '';
    $('stName').style.display = name ? '' : 'none';
    if (who !== 'narr') TTS.speak(text, lang, who === 'dawid' ? { female: false, seed: 1, pitch: .8, rate: .95 } : { female: false, seed: 2, pitch: 1.05 });
    await new Promise(res => { const h = () => { $('story').removeEventListener('click', h); res(); }; setTimeout(() => $('story').addEventListener('click', h), 250); });
    TTS.stop(); Audio.play('click');
  }
  $('story').classList.add('hidden'); hotak.group.rotation.y = 0; dawid.group.rotation.y = 0;
}
app.endDay = () => {
  const day = game.day, story = game.mode === 'story';
  const ok = !story || game.dayMoney >= day.goal;
  const stars = !story ? 0 : game.dayMoney >= day.goal * 1.5 ? 3 : game.dayMoney >= day.goal * 1.2 ? 2 : ok ? 1 : 0;
  game.stop(); app.persist();
  $('modalBody').innerHTML = `<h2>${story ? day.title : 'Konec směny'}</h2>${story ? `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}
    <div class="stats"><span>Tržba dne</span><b>€ ${game.dayMoney.toFixed(2)}</b>${story ? `<span>Cíl</span><b>€ ${day.goal}</b>` : ''}<span>Obslouženo</span><b>${game.stats.served}</b><span>Perfektních</span><b>${game.stats.perfect}</b><span>Odešlo naštvaných</span><b>${game.stats.lost}</b><span>Dýška</span><b>€ ${game.stats.tips.toFixed(2)}</b><span>Nadávek</span><b>${game.stats.insults}</b><span>Reputace</span><b>★ ${Math.round(game.rep)}</b></div>
    ${story && !ok ? '<p class="hint" style="text-align:center">Cíl nesplněn – zkus to znovu!</p>' : ''}
    <button class="btn primary" id="mNext">${story ? (ok ? 'Pokračovat ▸' : 'Zkusit znovu ↻') : 'Do menu'}</button><button class="btn ghost" id="mMenu">Menu</button>`;
  show('modal');
  $('mMenu').onclick = enterMenu;
  $('mNext').onclick = async () => {
    if (!story) return enterMenu();
    if (ok){ app.save.story.day++; Auth.save(app.save); await cutscene(day.outro); if (app.save.story.day >= DAYS.length){ app.save.story.done = true; Auth.save(app.save); return enterMenu(); } }
    startStory();
  };
};
function pause(){
  if (app.view !== 'game') return;
  game.running = false;
  $('modalBody').innerHTML = `<h2>Pauza</h2><button class="btn primary" id="pRes">Pokračovat</button>${game.mode === 'sandbox' ? `<label class="hint" style="display:block;margin:8px 0">Nával zákazníků <input type="range" id="pRate" min=".3" max="3" step=".1" value="${app.sandboxRate || 1}" style="width:100%"></label><button class="btn" id="pEnd">Ukončit směnu</button>` : ''}<button class="btn" id="pSet">⚙ Nastavení</button><button class="btn ghost" id="pMenu">Odejít do menu</button>`;
  show('modal');
  $('pRes').onclick = () => { show(null); game.running = true; };
  $('pSet').onclick = () => openSettings(() => pause());
  $('pMenu').onclick = () => { app.persist(); enterMenu(); };
  $('pRate')?.addEventListener('input', e => app.sandboxRate = +e.target.value);
  $('pEnd') && ($('pEnd').onclick = () => app.endDay());
}
function cycleCam(){ const m = ['work', 'front', 'top']; app.camMode = m[(m.indexOf(app.camMode || 'work') + 1) % m.length]; cam.focus = null; app.toast({ work: 'Za pultem', front: 'Pohled z náměstí', top: 'Nadhled' }[app.camMode]); }
$('hudMenu').onclick = pause; $('hudCam').onclick = cycleCam;

// ---------- settings ----------
let setBack = null;
function openSettings(back){
  setBack = back || null; const s = app.settings; show('settings');
  $('sQuality').value = s.quality; $('sRes').value = s.res; $('sResV').textContent = s.res + '×'; $('sShadows').checked = s.shadows; $('sBloom').checked = s.bloom; $('sSnow').checked = s.snow;
  $('sCrowd').value = s.crowd; $('sCrowdV').textContent = s.crowd; $('sFov').value = s.fov; $('sFovV').textContent = s.fov + '°'; $('sFps').checked = s.fps;
  $('sMusic').value = s.musicVol; $('sSfx').value = s.sfxVol; $('sVoice').value = s.voiceVol; $('sTts').value = s.tts; $('sElKey').value = s.elKey; $('sElModel').value = s.elModel;
  $('sAiOn').checked = s.aiOn; $('sAiKey').value = s.aiKey; $('sAiModel').value = s.aiModel;
  document.querySelectorAll('.sLang').forEach(c => c.checked = s.langs.includes(c.value));
  $('sDiff').value = s.difficulty; $('sSubs').checked = s.subs; $('sHints').checked = s.hints; $('sVibe').checked = s.vibe;
  $('accInfo').innerHTML = `<p>Přihlášen: <b>${Auth.user?.name || 'Host'}</b> ${Auth.user?.email ? '(' + Auth.user.email + ')' : ''}</p><p class="hint">${Auth.modeText()}</p>`;
  elToggle();
}
function elToggle(){ document.querySelectorAll('.el-only').forEach(e => e.style.display = $('sTts').value === 'elevenlabs' ? '' : 'none'); }
function readSettings(){
  const s = app.settings, prevQ = s.quality;
  s.quality = $('sQuality').value; s.res = +$('sRes').value; s.shadows = $('sShadows').checked; s.bloom = $('sBloom').checked; s.snow = $('sSnow').checked; s.crowd = +$('sCrowd').value; s.fov = +$('sFov').value; s.fps = $('sFps').checked;
  s.musicVol = +$('sMusic').value; s.sfxVol = +$('sSfx').value; s.voiceVol = +$('sVoice').value; s.tts = $('sTts').value; s.elKey = $('sElKey').value.trim(); s.elModel = $('sElModel').value;
  s.aiOn = $('sAiOn').checked; s.aiKey = $('sAiKey').value.trim(); s.aiModel = $('sAiModel').value;
  s.langs = [...document.querySelectorAll('.sLang')].filter(c => c.checked).map(c => c.value); if (!s.langs.length) s.langs = ['de'];
  s.difficulty = $('sDiff').value; s.subs = $('sSubs').checked; s.hints = $('sHints').checked; s.vibe = $('sVibe').checked;
  localStorage.setItem(LS_SET, JSON.stringify(s)); Audio.setVolumes(s);
  $('sResV').textContent = s.res + '×'; $('sCrowdV').textContent = s.crowd; $('sFovV').textContent = s.fov + '°';
  return prevQ !== s.quality;
}
document.querySelectorAll('#settings input, #settings select').forEach(el => el.addEventListener('change', () => { readSettings(); elToggle(); if (!el.closest('[data-sp="ai"]') && !el.closest('[data-sp="audio"]')) applyGfx(); }));
$('sQuality').addEventListener('change', () => { const q = $('sQuality').value; const p = { low: [false, false, false, 1, 4], medium: [true, true, true, 1.25, 10], high: [true, true, true, 1.75, 16], ultra: [true, true, true, 2, 26] }[q];
  $('sShadows').checked = p[0]; $('sBloom').checked = p[1]; $('sSnow').checked = p[2]; $('sRes').value = Math.min(p[3], devicePixelRatio || 1); $('sCrowd').value = p[4]; readSettings(); applyGfx(); });
document.querySelectorAll('#setTabs button').forEach(b => b.onclick = () => { document.querySelectorAll('#setTabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.set-page').forEach(p => p.classList.toggle('on', p.dataset.sp === b.dataset.st)); });
$('setClose').onclick = () => { readSettings(); if (setBack) setBack(); else enterMenu(); };
$('testVoice').onclick = async () => { readSettings(); Audio.init(); for (const [t, l, f] of [['Guten Abend! Einmal Churros mit Nutella, bitte.', 'de', true], ['Dzień dobry! Poproszę churrosy z czekoladą.', 'pl', false], ['Dobrý večer, dal bych si lívanečky.', 'cs', false], ['Hi! Can I get a hot chocolate, please?', 'en', true]]) await TTS.speak(t, l, { female: f, seed: 1 }); };
$('exportSave').onclick = async () => { const code = Auth.exportCode(app.save || {}); try { await navigator.clipboard.writeText(code); app.toast('Kód zkopírován 📋', 'good'); } catch { prompt('Zkopíruj si kód:', code); } };
$('importSave').onclick = () => { const code = prompt('Vlož kód uložení:'); if (!code) return; try { app.save = Auth.importCode(code); Auth.save(app.save); app.toast('Načteno ✓', 'good'); } catch { app.toast('Neplatný kód', 'bad'); } };
$('resetSave').onclick = () => { if (confirm('Opravdu smazat celý postup?')){ app.save = { story: { day: 0 }, money: 0, rep: 50 }; Auth.save(app.save); app.toast('Smazáno', 'bad'); } };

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
async function afterLogin(){ app.save = (await Auth.load()) || { story: { day: 0 }, money: 0, rep: 50 }; Audio.init(); Audio.setVolumes(app.settings); enterMenu(); }

// ---------- menu buttons ----------
$('btnStory').onclick = () => { Audio.init(); Audio.resume(); Audio.setVolumes(app.settings); startStory(); };
$('btnSandbox').onclick = () => { Audio.init(); Audio.resume(); Audio.setVolumes(app.settings); beginPlay('sandbox', { title: 'Sandbox', menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], spawn: 1.2, special: [] }); };
$('btnPhoto').onclick = () => { app.view = 'photo'; show(null); app.toast('Táhni = otáčet, kolečko/pinch = zoom, Esc = zpět'); const back = document.createElement('button'); back.className = 'icon'; back.textContent = '✕'; back.style.cssText = 'position:fixed;top:12px;right:12px;z-index:30'; document.body.appendChild(back); back.onclick = () => { back.remove(); enterMenu(); }; addEventListener('keydown', function esc(e){ if (e.key === 'Escape'){ removeEventListener('keydown', esc); back.remove(); enterMenu(); } }); };
$('btnSettings').onclick = () => openSettings();

// ---------- loop ----------
const clock = new THREE.Clock(); let fpsT = 0, fpsN = 0;
function loop(){
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  for (const f of ctx.animated) f(t);
  bulbs?.update(t);
  if (snow) snow.userData.update(dt, t);
  treeLight.intensity = 16 + Math.sin(t * 3) * 1.5;
  if (game){ if (app.view === 'game' && game.running) game.update(dt); else { hotak.update(dt); dawid.update(dt); for (const c of game.customers) c.char.update(dt); } }
  updatePeds(dt);
  updateCamera(dt, t);
  if (bloom.enabled) composer.render(); else renderer.render(scene, camera);
  fpsN++; fpsT += dt; if (fpsT > .5){ $('fps').textContent = Math.round(fpsN / fpsT) + ' fps'; fpsN = 0; fpsT = 0; }
  requestAnimationFrame(loop);
}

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
