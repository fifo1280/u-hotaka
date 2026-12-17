// Core gameplay: cooking stations, customers, orders, chat
import * as THREE from 'three';
import { Character, randomLook } from './characters.js';
import { MENU, NAMES, FLAGS, itemPrice, itemLabel, itemText, line, PLAYER, DAWID, pick, VARIANT_CS } from './dialogue.js';
import { paperCone } from './stall.js';
import { TTS } from './tts.js';
import { Audio } from './audio.js';
import { aiReply, aiOrderLine } from './ai.js';
import { SPECIALS } from './story.js';

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const FRY_TIME = 9, PAN_A = 6, PAN_B = 5;
const STATIONS = {
  press: { e: '🔧', n: 'Lis', menu: 'churros' }, fryer: { e: '🍳', n: 'Fritéza', menu: 'churros' }, sugar: { e: '🧂', n: 'Cukr', menu: null },
  cone: { e: '🍦', n: 'Kornout+dip', menu: 'churros' }, pan: { e: '🥞', n: 'Lívanečky', menu: 'poffertjes' }, topping: { e: '🍓', n: 'Poleva', menu: 'poffertjes' },
  krapfen: { e: '🍩', n: 'Krapfen', menu: 'apfelkrapfen' }, kakao: { e: '☕', n: 'Kakao', menu: 'kakao' }, store: { e: '📥', n: 'Odložit', menu: null },
};
const SERVE_SPOTS = [new THREE.Vector3(-1.7, 0, 2.3), new THREE.Vector3(.2, 0, 2.35), new THREE.Vector3(2.0, 0, 2.3)];
const SPAWNS = [[-15, 6], [15, 6], [-6, 19], [7, 20], [16, -2], [-16, -2], [0, 21]];
const PERSONAS = [
  ['friendly', 'warm, friendly and chatty', 1.1], ['friendly', 'cheerful family parent with kids waiting', 1], ['tourist', 'excited tourist taking photos, asks questions about Görlitz', 1.1],
  ['rude', 'impatient and rude, complains about prices and speed', .7], ['haggler', 'stingy, always tries to get a discount', .9], ['indecisive', 'indecisive, changes their mind', 1],
  ['drunk', 'tipsy after too much Glühwein, overly friendly and silly', 1.2], ['posh', 'snobbish and posh, a bit condescending', .85], ['friendly', 'shy student, polite and quiet', 1.15],
];
const INSULT_WORDS = /kurw|debil|idiot|vole|kurv|spierd|pierd|arsch|blöd|idiot|stupid|fuck|shit|hovad|blbe|blbec|kretén|kreten|zmrd|dement|baran|pajac|cholera|klappe|scheiß|scheiss|dick|moron|prdel|sraËka|chuj|huj|głup|glup|osioł|osel|krava|kráva|dummkopf/i;

function itemMesh(it){
  const g = new THREE.Group();
  if (it.type === 'churros'){
    const c = paperCone(); g.add(c);
    const col = it.q > 1.2 ? '#4a2208' : it.q < .7 ? '#e8cf90' : '#d08a30';
    for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .22, 8), new THREE.MeshStandardMaterial({ color: col, roughness: .7 })); s.position.set((i - 1.5) * .018, .2, (i % 2) * .01); s.rotation.z = (i - 1.5) * .12; g.add(s); }
    if (it.v && it.v !== 'none'){ const cols = { cokolada: '#3a1a0a', bila: '#f2e6c8', nutella: '#5a2e12', oreo: '#2a2a2a', karamel: '#c87a20' }; const cup = new THREE.Mesh(new THREE.CylinderGeometry(.03, .025, .04, 12), new THREE.MeshStandardMaterial({ color: '#f7f1e3' })); cup.position.set(.07, .02, 0); g.add(cup); const top = new THREE.Mesh(new THREE.CircleGeometry(.027, 12), new THREE.MeshStandardMaterial({ color: cols[it.v] })); top.rotation.x = -Math.PI / 2; top.position.set(.07, .041, 0); g.add(top); }
  } else if (it.type === 'poffertjes'){
    const tray = new THREE.Mesh(new THREE.BoxGeometry(.16, .015, .1), new THREE.MeshStandardMaterial({ color: '#f4efe0' })); g.add(tray);
    const bm = new THREE.MeshStandardMaterial({ color: it.q > 1.2 ? '#6a3208' : '#d89a40' });
    for (let i = 0; i < 9; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), bm); b.scale.y = .6; b.position.set((i % 3 - 1) * .04, .015, (Math.floor(i / 3) - 1) * .028); g.add(b); }
    if (it.v){ const c = { cukr: '#ffffff', nutella: '#5a2e12', jahody: '#d82a3a' }[it.v]; const t = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshStandardMaterial({ color: c })); t.scale.y = .4; t.position.y = .03; g.add(t); }
  } else if (it.type === 'apfelkrapfen'){
    const tray = new THREE.Mesh(new THREE.BoxGeometry(.16, .015, .1), new THREE.MeshStandardMaterial({ color: '#f4efe0' })); g.add(tray);
    for (let i = 0; i < 3; i++){ const k = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshStandardMaterial({ color: it.sugar ? '#e8c890' : '#c8822e' })); k.scale.y = .6; k.position.set((i - 1) * .05, .025, 0); g.add(k); }
  } else {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .032, .1, 14), new THREE.MeshStandardMaterial({ color: '#c8202f' })); cup.position.y = .05; g.add(cup);
    const top = new THREE.Mesh(new THREE.CircleGeometry(.038, 14), new THREE.MeshStandardMaterial({ color: '#3a1a0a' })); top.rotation.x = -Math.PI / 2; top.position.y = .098; g.add(top);
  }
  g.traverse(o => o.castShadow = true);
  return g;
}
const complete = it => it && (it.type === 'churros' ? it.sugar && it.cone && it.v != null : it.type === 'poffertjes' ? it.v != null : it.type === 'apfelkrapfen' ? it.sugar : true);
function heldDesc(it){
  if (!it) return 'Prázdné ruce';
  if (it.type === 'churros'){ const steps = [it.sugar ? '✓ cukr' : '✗ cukr', it.cone ? '✓ kornout' : '✗ kornout', it.v != null ? '✓ ' + (VARIANT_CS[it.v] || 'bez dipu') : '✗ dip']; return `Churros (${qWord(it.q)})<br><small>${steps.join(' · ')}</small>`; }
  if (it.type === 'poffertjes') return `Lívanečky (${qWord(it.q)})<br><small>${it.v ? '✓ ' + VARIANT_CS[it.v] : '✗ poleva'}</small>`;
  if (it.type === 'apfelkrapfen') return `Apfelkrapfen ×3<br><small>${it.sugar ? '✓ skořicový cukr' : '✗ posypat cukrem'}</small>`;
  return 'Horká čokoláda ✓';
}
function qWord(q){ return q > 1.2 ? 'spálené' : q < .7 ? 'syrové' : q >= .85 && q <= 1.05 ? 'perfektní' : 'dobré'; }
function qScore(q){ if (q > 1.2) return .1; if (q < .7) return .25; return 1 - Math.min(1, Math.abs(q - .95) * 2.2); }

export class Game {
  constructor(app){
    this.app = app; this.scene = app.scene; this.stall = app.stall; this.settings = app.settings;
    this.customers = []; this.peds = []; this.held = null; this.slots = [null, null, null]; this.slotMeshes = [null, null, null];
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0 };
    this.money = 0; this.rep = 50; this.running = false; this.dayT = 0; this.spawnT = 3; this.panel = null; this.chatWith = null;
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0 };
    this.time = 0; this.idleTalk = 25;
    this.buildUI();
  }
  // ---------- setup ----------
  setStaff(hotak, dawid){ this.hotak = hotak; this.dawid = dawid; }
  start(mode, dayCfg){
    this.mode = mode; this.day = dayCfg; this.running = true; this.ended = false;
    this.menu = dayCfg.menu; this.dayLen = { easy: 300, normal: 240, hard: 200 }[this.settings.difficulty] || 240;
    if (mode === 'sandbox') this.dayLen = Infinity;
    this.dayT = 0; this.spawnT = 2; this.dayMoney = 0; this.specialsLeft = [...(dayCfg.special || [])];
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0 };
    for (const c of this.customers) this.scene.remove(c.char.group); this.customers = [];
    this.held = null; this.slots = [null, null, null]; this.slotMeshes.forEach(m => m && this.scene.remove(m)); this.slotMeshes = [null, null, null];
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0 };
    $('orders').innerHTML = ''; this.renderActions(); this.renderHeld(); this.renderSlots(); this.closePanel();
    $('hGoal').textContent = mode === 'story' ? `Cíl: € ${dayCfg.goal}` : 'Sandbox';
    $('hDay').textContent = mode === 'story' ? dayCfg.title.split('·')[0].trim() : '∞';
    this.updateHud();
    this.hint(mode === 'story' && dayCfg === this.app.days[0] ? 'Klepni na 🔧 Lis a připrav první churros!' : '');
  }
  stop(){ this.running = false; this.closePanel(); this.closeChat(); }
  // ---------- UI ----------
  buildUI(){
    $('heldTrash').onclick = () => { if (this.held){ this.held = null; this.renderHeld(); Audio.play('bad'); this.app.toast('Vyhozeno', 'bad'); } };
    $('chatClose').onclick = () => this.closeChat();
    $('chatForm').onsubmit = e => { e.preventDefault(); const v = $('chatInput').value.trim(); if (v){ $('chatInput').value = ''; this.playerSay(v); } };
    document.querySelectorAll('.chat-quick button').forEach(b => b.onclick = () => this.quick(b.dataset.q));
  }
  renderActions(){
    const box = $('actions'); box.innerHTML = '';
    for (const [k, s] of Object.entries(STATIONS)){
      if (s.menu && !this.menu.includes(s.menu)) continue;
      if (k === 'sugar' && !this.menu.includes('churros') && !this.menu.includes('apfelkrapfen')) continue;
      const b = document.createElement('button'); b.className = 'act'; b.dataset.k = k;
      b.innerHTML = `<span class="e">${s.e}</span>${s.n}<div class="prog"><i></i></div>`;
      b.onclick = () => { Audio.play('click'); k === 'store' ? this.store() : this.openStation(k); };
      box.appendChild(b);
    }
  }
  updateActionStates(){
    for (const b of $('actions').children){
      const k = b.dataset.k, p = b.querySelector('.prog i'); let ready = false, prog = 0, col = '#ffc94d';
      if (k === 'fryer' && this.k.fryer){ prog = Math.min(1, this.k.fryer.t / (FRY_TIME * 1.3)); const q = this.k.fryer.t / FRY_TIME; ready = q >= .85 && q <= 1.05; col = q > 1.2 ? '#ff4d4d' : q >= .75 ? '#3cc878' : '#ffc94d'; }
      if (k === 'pan' && this.k.pan){ const P = this.k.pan; const q = P.t / (P.side === 'A' ? PAN_A : PAN_B); prog = Math.min(1, q / 1.3); ready = q >= .85 && q <= 1.1; col = q > 1.3 ? '#ff4d4d' : q >= .8 ? '#3cc878' : '#ffc94d'; }
      if (k === 'press'){ prog = this.k.dough / 4; col = '#f5deb3'; if (this.k.jam > 0){ col = '#ff4d4d'; prog = 1; } }
      if (k === 'krapfen'){ prog = this.k.krapfen / 12; col = '#c8822e'; }
      if (k === 'sugar') ready = this.held && ((this.held.type === 'churros' && !this.held.sugar) || (this.held.type === 'apfelkrapfen' && !this.held.sugar));
      if (k === 'cone') ready = this.held?.type === 'churros' && this.held.sugar && (!this.held.cone || this.held.v == null);
      if (k === 'topping') ready = this.held?.type === 'poffertjes' && this.held.v == null;
      if (k === 'store') ready = !!this.held;
      b.classList.toggle('ready', !!ready); p.style.width = (prog * 100) + '%'; p.style.background = col;
    }
  }
  renderHeld(){
    const it = this.held; $('heldIco').textContent = it ? MENU[it.type].icon : '🤲'; $('heldTxt').innerHTML = heldDesc(it);
    $('heldTrash').style.display = it ? '' : 'none';
    // 3D item in Hoťák's hand
    if (this.heldMesh){ this.heldMesh.parent?.remove(this.heldMesh); this.heldMesh = null; }
    if (it && this.hotak){ this.heldMesh = itemMesh(it); this.heldMesh.scale.setScalar(1.6); this.heldMesh.position.set(.03, -.5, .06); this.hotak.arms[1].add(this.heldMesh); }
  }
  renderSlots(){
    const box = $('slots'); box.innerHTML = '';
    this.slots.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'slot' + (it ? ' full' : '');
      d.innerHTML = it ? `${MENU[it.type].icon}<small>${it.v && VARIANT_CS[it.v] ? VARIANT_CS[it.v] : MENU[it.type].label}</small>` : '';
      d.onclick = () => { if (it && !this.held){ this.held = it; this.slots[i] = null; this.syncSlotMeshes(); this.renderSlots(); this.renderHeld(); } };
      box.appendChild(d);
    });
  }
  syncSlotMeshes(){
    this.slots.forEach((it, i) => {
      if (this.slotMeshes[i]){ this.stall.group.remove(this.slotMeshes[i]); this.slotMeshes[i] = null; }
      if (it){ const m = itemMesh(it); m.position.set(...this.stall.slotPos[i]); this.stall.group.add(m); this.slotMeshes[i] = m; }
    });
  }
  store(){
    if (!this.held) return this.app.toast('Nemáš nic v ruce', 'bad');
    const i = this.slots.indexOf(null); if (i < 0) return this.app.toast('Pult je plný!', 'bad');
    this.slots[i] = this.held; this.held = null; this.syncSlotMeshes(); this.renderSlots(); this.renderHeld(); Audio.play('click');
  }
  hint(t){ if (this.settings.hints) $('hint').textContent = t || ''; else $('hint').textContent = ''; }
  autoHint(){
    if (!this.settings.hints) return;
    const c = this.customers.find(c => c.state === 'wait'); if (!c){ this.hint(this.customers.length ? 'Zákazník jde k pultu…' : ''); return; }
    const need = c.order.find((o, i) => !c.got[i]); if (!need) return;
    const h = this.held;
    let t = '';
    if (h && complete(h)) t = (h.type === need.type && (h.v === need.v)) ? `Podej to: klepni na „Podat" u objednávky ${c.name}` : 'Tohle nikdo nechce – 📥 Odložit nebo 🗑 vyhodit';
    else if (need.type === 'churros'){
      if (h?.type === 'churros'){ t = !h.sugar ? '🧂 Obal churros v cukru' : !h.cone ? '🍦 Dej churros do kornoutu' : `🍦 Přidej dip: ${VARIANT_CS[need.v] || 'bez dipu'}`; }
      else if (this.k.fryer){ const q = this.k.fryer.t / FRY_TIME; t = q < .8 ? 'Smaží se… počkej na zlatou barvu' : '🍳 Vytáhni churros z fritézy – TEĎ!'; }
      else if (this.k.dough <= 0) t = '🔧 Naplň lis těstem'; else t = '🔧 Vytlač těsto do fritézy';
    } else if (need.type === 'poffertjes'){
      if (h?.type === 'poffertjes') t = `🍓 Poleva: ${VARIANT_CS[need.v]}`;
      else if (!this.k.pan) t = '🥞 Nalij těsto na pánev'; else t = this.k.pan.side === 'A' ? '🥞 Otoč lívanečky, až zezlátnou' : '🥞 Sundej lívanečky na tácek';
    } else if (need.type === 'apfelkrapfen') t = h?.type === 'apfelkrapfen' ? '🧂 Posyp skořicovým cukrem' : '🍩 Vezmi 3 Apfelkrapfen z vitríny';
    else t = '☕ Natoč horkou čokoládu';
    this.hint(t);
  }
  // ---------- stations ----------
  walkTo(k){ const s = this.stall.stations[k === 'store' ? 'cone' : k]; if (s && this.hotak) this.hotak.targetX = s.x; this.app.focusStation(s ? s.x : 0); }
  openStation(k){
    if (!this.running) return;
    this.walkTo(k); this.panel = k; this.renderPanel(true);
  }
  closePanel(){ this.panel = null; $('stationPanel').classList.add('hidden'); this.app.focusStation(null); }
  btn(label, fn, dis){ return { label, fn, dis }; }
  renderPanel(force){
    const k = this.panel; if (!k) return;
    const P = $('stationPanel'); const S = STATIONS[k]; let html = '', btns = [];
    const meter = (q, zoneA, zoneB, max) => `<div class="meter"><div class="fill" style="width:${Math.min(100, q / max * 100)}%"></div><div class="zone" style="left:${zoneA / max * 100}%;width:${(zoneB - zoneA) / max * 100}%"></div><div class="needle" style="left:${Math.min(99, q / max * 100)}%"></div></div>`;
    if (k === 'press'){
      if (this.k.jam > 0){ html = `<p>⚠️ Lis se zasekl! Táta ho opravuje… (${Math.ceil(this.k.jam)} s)</p>`; }
      else if (this.k.dough <= 0) btns.push(this.btn('🥣 Naplnit těsto (4 porce)', () => this.doBusy(1.2, () => { this.k.dough = 4; Audio.play('pour'); }, 'Plním…')));
      else {
        html = `<p>Těsto: ${'🟡'.repeat(this.k.dough)}${'⚪'.repeat(4 - this.k.dough)} – drž tlačítko a pusť v zelené zóně</p>` + meter(this.pressQ || 0, .55, .8, 1.1);
        btns.push({ label: this.k.fryer ? '🍳 Fritéza je plná' : '⬇️ Držet a tlačit', hold: true, dis: !!this.k.fryer });
      }
    } else if (k === 'fryer'){
      if (!this.k.fryer) html = '<p>Fritéza je prázdná. Vytlač těsto z lisu 🔧</p>';
      else { const q = this.k.fryer.t / FRY_TIME; html = `<p>Barva: <b>${qWord(q)}</b></p>` + meter(q, .85, 1.05, 1.4); btns.push(this.btn('🥢 Vytáhnout', () => this.takeFryer(), !!this.held)); }
    } else if (k === 'sugar'){
      const h = this.held;
      if (h?.type === 'churros' && !h.sugar) btns.push(this.btn('✨ Obalit v cukru se skořicí', () => this.doBusy(.9, () => { h.sugar = true; Audio.play('shake'); this.renderHeld(); }, 'Obaluju…')));
      else if (h?.type === 'apfelkrapfen' && !h.sugar) btns.push(this.btn('✨ Posypat skořicovým cukrem', () => this.doBusy(.8, () => { h.sugar = true; h.v = 'skorice'; Audio.play('shake'); this.renderHeld(); }, 'Sypu…')));
      else html = '<p>Sem patří čerstvé churros nebo Apfelkrapfen.</p>';
    } else if (k === 'cone'){
      const h = this.held;
      if (h?.type === 'churros' && h.sugar && !h.cone) btns.push(this.btn('🍦 Dát do kornoutku', () => this.doBusy(.6, () => { h.cone = true; this.renderHeld(); this.renderPanel(true); })));
      else if (h?.type === 'churros' && h.cone && h.v == null){
        html = '<p>Vyber dip:</p>';
        for (const v of MENU.churros.variants) btns.push(this.btn(v === 'none' ? '— bez dipu' : { cokolada: '🍫 Čokoláda', bila: '🤍 Bílá čoko', nutella: '🌰 Nutella', oreo: '🍪 Oreo', karamel: '🍯 Karamel' }[v], () => this.doBusy(.5, () => { h.v = v; Audio.play('pour'); this.renderHeld(); })));
      } else html = '<p>Nejdřív churros vytáhni z fritézy a obal v cukru.</p>';
    } else if (k === 'pan'){
      const p = this.k.pan;
      if (!p) btns.push(this.btn('🫗 Nalít těsto do důlků', () => this.doBusy(1.4, () => { this.k.pan = { side: 'A', t: 0, qa: 0 }; Audio.play('pour'); }, 'Liju…')));
      else { const max = p.side === 'A' ? PAN_A : PAN_B, q = p.t / max; html = `<p>Strana ${p.side}: <b>${qWord(q)}</b></p>` + meter(q, .85, 1.1, 1.5);
        if (p.side === 'A') btns.push(this.btn('🔄 Otočit vidličkou', () => this.doBusy(.9, () => { p.qa = q; p.side = 'B'; p.t = 0; Audio.play('click'); }, 'Otáčím…'), q < .5));
        else btns.push(this.btn('🍽 Sundat na tácek', () => this.takePan(), !!this.held)); }
    } else if (k === 'topping'){
      const h = this.held;
      if (h?.type === 'poffertjes' && h.v == null){ for (const v of MENU.poffertjes.variants) btns.push(this.btn({ cukr: '🧈 Cukr + máslo', nutella: '🌰 Nutella', jahody: '🍓 Jahody' }[v], () => this.doBusy(.7, () => { h.v = v; Audio.play('shake'); this.renderHeld(); }))); }
      else html = '<p>Sem patří lívanečky z pánve.</p>';
    } else if (k === 'krapfen'){
      html = `<p>Ve vitríně: ${this.k.krapfen} ks</p>`;
      btns.push(this.btn('🍩 Vzít 3 kusy', () => { this.k.krapfen -= 3; this.held = { type: 'apfelkrapfen', sugar: false, q: .95 }; this.renderHeld(); this.updateKrapfen(); Audio.play('click'); }, this.k.krapfen < 3 || !!this.held));
      if (this.k.krapfen < 6) btns.push(this.btn('👨 Táto, doplň!', () => this.restock()));
    } else if (k === 'kakao'){
      btns.push(this.btn('☕ Natočit horkou čokoládu', () => this.doBusy(1.6, () => { this.held = { type: 'kakao', v: 'none', q: .95 }; Audio.play('pour'); this.renderHeld(); }, 'Točím…'), !!this.held));
    }
    if (this.k.busy > 0) html = `<p>⏳ ${this.busyLabel || 'Pracuju…'}</p>`, btns = [];
    const sig = k + html.replace(/style="[^"]*"/g, '') + btns.map(b => b.label + b.dis).join();
    if (!force && sig === this._sig){ // only update meters
      const nm = P.querySelector('.meter'), src = document.createElement('div'); src.innerHTML = html; const sm = src.querySelector('.meter');
      if (nm && sm) nm.innerHTML = sm.innerHTML; return;
    }
    this._sig = sig;
    P.innerHTML = `<h3>${S.e} ${S.n}<button style="border:none;background:none;color:#fff;font-size:18px" id="spClose">✕</button></h3>${html}<div class="opts"></div>`;
    const opts = P.querySelector('.opts');
    for (const b of btns){
      const el = document.createElement('button'); el.textContent = b.label; if (b.dis) el.disabled = true, el.style.opacity = .45;
      if (b.hold){
        const down = e => { e.preventDefault(); if (b.dis) return; this.pressing = true; this.pressQ = 0; Audio.play('press'); };
        const up = () => { if (!this.pressing) return; this.pressing = false; this.extrude(this.pressQ); };
        el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
      } else el.onclick = () => { Audio.play('click'); b.fn(); this.renderPanel(true); };
      opts.appendChild(el);
    }
    P.querySelector('#spClose').onclick = () => this.closePanel();
    P.classList.remove('hidden');
  }
  doBusy(t, fn, label){ if (this.k.busy > 0) return; this.k.busy = t; this.busyLabel = label; this.busyFn = fn; if (this.hotak) this.hotak.working = true; }
  extrude(q){
    if (this.k.fryer) return;
    this.k.dough--; const lenQ = q < .55 ? .7 : q > .8 ? .8 : 1; // portion size factor
    this.k.fryer = { t: 0, len: lenQ };
    this.pressQ = 0; Audio.play('pour'); Audio.sizzle(true);
    this.app.toast(lenQ === 1 ? 'Pěkná porce!' : q < .55 ? 'Krátké…' : 'Moc dlouhé!', lenQ === 1 ? 'good' : 'bad');
    this.renderPanel(true);
    if (this.settings.vibe) navigator.vibrate?.(30);
  }
  takeFryer(){
    const f = this.k.fryer; if (!f || this.held) return;
    const q = f.t / FRY_TIME; this.k.fryer = null; Audio.sizzle(false);
    this.held = { type: 'churros', sugar: false, cone: false, v: null, q, size: f.len };
    this.renderHeld();
    if (q > 1.2) this.dawidSay(pick(DAWID.burnt)); else if (q < .7) this.dawidSay(pick(DAWID.raw)); else if (q >= .85 && q <= 1.05 && Math.random() < .3) this.dawidSay(pick(DAWID.perfect));
    this.app.toast(qWord(q), q >= .85 && q <= 1.05 ? 'good' : q > 1.2 || q < .7 ? 'bad' : 'gold');
  }
  takePan(){
    const p = this.k.pan; if (!p || this.held) return;
    const qb = p.t / PAN_B, q = (p.qa + qb) / 2; this.k.pan = null;
    this.held = { type: 'poffertjes', v: null, q: (p.qa > 1.25 || qb > 1.3) ? 1.3 : (p.qa < .7 || qb < .7) ? .6 : q };
    this.renderHeld(); this.app.toast(qWord(this.held.q), qScore(this.held.q) > .8 ? 'good' : 'bad');
  }
  restock(){ if (this.restocking) return; this.restocking = 6; this.dawidSay(pick(DAWID.restock)); if (this.dawid) this.dawid.targetX = 1.7; }
  updateKrapfen(){ const kr = this.stall.stations.krapfen.obj.userData.anim.kr; kr.count = Math.max(0, Math.min(16, this.k.krapfen + 4)); }
  // ---------- customers ----------
  spawnCustomer(special){
    const busy = this.customers.filter(c => c.state !== 'leaving').length; if (!special && busy >= 6) return;
    const langs = this.settings.langs?.length ? this.settings.langs : ['de', 'pl', 'cs', 'en'];
    let c;
    if (special){
      const S = SPECIALS[special];
      const look = randomLook(S.look); if (special === 'inspector'){ look.coat = { type: 'long', color: '#3a3a40', color2: '#2a2a2a' }; look.hat = { type: 'trilby', color: '#2a2a2a', color2: '#5a5a5a' }; look.glasses = true; look.bag = 'tote'; }
      if (special === 'schulze'){ look.hat = { type: 'flatcap' }; look.coat = { type: 'peacoat', color: '#4a3a2a', color2: '#3a2a1a' }; look.glasses = true; look.mustache = true; }
      if (special === 'influencer'){ look.hair = { style: 'ponytail', color: '#e8a0c0' }; look.coat = { type: 'puffer', color: '#ff6a9a', color2: '#ffffff' }; look.hat = { type: 'earmuffs', color: '#ffffff', color2: '#ff6a9a' }; }
      if (special === 'mama'){ look.hair = { style: 'bob', color: '#a83a2a' }; look.coat = { type: 'fur', color: '#5a3a2a', color2: '#e8dcc8' }; look.hat = { type: 'none' }; look.scarf = '#c8202f'; }
      c = { special, name: S.name, lang: S.lang, persona: S.persona, kind: S.rude ? 'rude' : 'special', patienceF: S.patience, order: S.order.map(o => ({ ...o })), look, reward: S.reward, inspector: S.inspector, introLine: S.intro };
    } else {
      const lang = pick(langs); const look = randomLook(); const [kind, persona, pf] = pick(PERSONAS);
      const nm = pick(NAMES[lang][look.female ? 'f' : 'm']);
      if (nm.startsWith('Oma') || nm.startsWith('Opa') || nm.startsWith('Babcia') || nm.startsWith('Dziadek') || nm.startsWith('Babička') || nm.startsWith('Děda') || nm.startsWith('Granny') || nm.startsWith('Grandpa')) look.age = 'senior';
      const n = (this.day === this.app.days[0] || Math.random() < .75) ? 1 : 2;
      const order = []; for (let i = 0; i < n; i++){ const t = pick(this.menu); order.push({ type: t, v: pick(MENU[t].variants) }); }
      c = { name: nm, lang, persona, kind, patienceF: pf, order, look };
    }
    const ch = new Character(c.look, { name: c.name }); c.char = ch;
    const [sx, sz] = pick(SPAWNS); ch.group.position.set(sx, 0, sz);
    this.scene.add(ch.group);
    c.state = 'walkin'; c.got = c.order.map(() => false); c.moodScore = c.kind === 'rude' ? -1 : 1; c.seed = Math.floor(Math.random() * 99);
    const base = { easy: 95, normal: 70, hard: 50 }[this.settings.difficulty] || 70;
    c.patienceMax = base * c.patienceF * (1 + (c.order.length - 1) * .6) * (this.rep > 70 ? 1.1 : 1); c.patience = c.patienceMax;
    c.qualities = []; c.id = Math.random().toString(36).slice(2);
    c.voice = { female: c.look.female, seed: c.seed, pitch: c.look.age === 'senior' ? .85 : c.look.age === 'teen' ? 1.2 : (c.look.female ? 1.1 : .92) + rand(-.05, .05), rate: c.kind === 'drunk' ? .85 : 1.02 };
    this.customers.push(c); this.assign();
  }
  assign(){
    // put waiting customers into free serving spots, others in queue
    const taken = new Set(this.customers.filter(c => c.spot != null).map(c => c.spot));
    let q = 0;
    for (const c of this.customers){
      if (c.state === 'leaving') continue;
      if (c.spot == null){
        const free = [0, 1, 2].find(i => !taken.has(i));
        if (free != null){ c.spot = free; taken.add(free); c.target = SERVE_SPOTS[free].clone(); c.state = c.state === 'queue' ? 'walkin' : c.state; }
        else { c.target = new THREE.Vector3(.2 + (q % 2 ? 1 : -1) * .6, 0, 3.7 + Math.floor(q / 2) * .9); q++; }
      }
    }
  }
  async arrive(c){
    c.state = 'order'; c.char.walk = 0; c.char.group.rotation.y = Math.PI;
    this.app.renderOrders();
    c.char.lookTarget = new THREE.Vector3(0, 1.7, 0);
    let say, tr;
    if (c.introLine){ [, say, tr] = c.introLine; }
    else { const l = line('order', c.lang, { items: c.order }); say = l.text; tr = l.tr; }
    if (this.settings.aiOn && this.settings.aiKey && !c.introLine){
      try { const r = await Promise.race([aiOrderLine(this.settings, c), new Promise((_, rej) => setTimeout(() => rej('timeout'), 7000))]); say = r.say; tr = c.lang === 'cs' ? null : r.cs; }
      catch (e){ console.warn('AI order line failed', e); c.aiHistory = []; }
    }
    if (c.state === 'leaving') return;
    this.customerSay(c, say, tr);
    c.state = 'wait'; this.app.renderOrders();
    if (c.kind === 'indecisive') c.changeAt = c.patienceMax * .8;
    if (c.kind === 'rude' || c.kind === 'haggler') c.rudeAt = c.patienceMax * (.75 - Math.random() * .2);
  }
  customerSay(c, text, tr, cls){
    c.char.say(Math.min(6, 1 + text.length / 14)); this.app.sub(c.name, c.lang, text, tr, cls);
    if (this.chatWith === c) this.chatLog(text, tr, false);
    TTS.speak(text, c.lang, c.voice);
  }
  serve(c){
    if (c.state !== 'wait') return;
    // pick a matching item from hand or counter
    const sources = [['held', -1, this.held], ...this.slots.map((s, i) => ['slot', i, s])].filter(s => s[2] && complete(s[2]));
    const needIdx = c.order.map((o, i) => i).filter(i => !c.got[i]);
    let found = null;
    for (const s of sources) for (const i of needIdx){ const o = c.order[i]; if (s[2].type === o.type && s[2].v === o.v){ found = [s, i]; break; } if (found) break; }
    if (!found){
      if (!sources.length) return this.app.toast('Nemáš hotové jídlo', 'bad');
      // hand over wrong item
      const s = sources[0]; this.takeFrom(s);
      const l = line('wrong', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote('angry');
      c.patience -= c.patienceMax * .18; c.moodScore -= 1.5; this.rep = Math.max(0, this.rep - 2); Audio.play('bad'); this.updateHud(); return;
    }
    const [s, i] = found; const item = this.takeFrom(s); c.got[i] = true; c.qualities.push(qScore(item.q) * (item.size ?? 1));
    // fly the item into the customer's hand
    const m = itemMesh(item); m.scale.setScalar(1.6); m.position.set(.03, -.5, .06); c.char.arms[0].add(m);
    Audio.play('click');
    if (c.got.every(Boolean)) this.pay(c); else this.app.renderOrders();
  }
  takeFrom(s){ let it; if (s[0] === 'held'){ it = this.held; this.held = null; this.renderHeld(); } else { it = this.slots[s[1]]; this.slots[s[1]] = null; this.syncSlotMeshes(); this.renderSlots(); } return it; }
  pay(c){
    const q = c.qualities.reduce((a, b) => a + b, 0) / c.qualities.length;
    const price = c.order.reduce((a, o) => a + itemPrice(o), 0);
    const wait = c.patience / c.patienceMax;
    let tip = 0;
    if (q > .8 && wait > .4) tip = Math.round((.5 + Math.random() * 1.5 + (c.moodScore > 1 ? 1 : 0)) * 2) / 2;
    if (c.kind === 'haggler' && !c.discount) tip = 0;
    let total = price + tip - (c.discount || 0);
    if (c.special && c.reward && q > .7){ total += c.reward; this.app.toast(`Bonus +€${c.reward}`, 'gold'); }
    if (c.inspector){ if (q > .8){ this.app.toast('Inspekce: VÝBORNĚ ✓', 'good'); this.rep = Math.min(100, this.rep + 10); } else { this.app.toast('Inspekce: pokuta −€30', 'bad'); total = -30; this.rep -= 8; } }
    if (c.special === 'mama'){ total = 0; this.app.toast('Mamince zadarmo ❤', 'gold'); }
    this.money += total; this.dayMoney += total; this.stats.served++; this.stats.tips += tip; if (q > .85) this.stats.perfect++;
    this.rep = Math.max(0, Math.min(100, this.rep + (q > .85 ? 2 : q < .4 ? -3 : 1) + (c.moodScore < -2 ? -2 : 0)));
    const l = line(q > .85 ? 'great' : q < .45 ? 'bad' : 'thanks', c.lang); this.customerSay(c, l.text, l.tr, q < .45 ? 'angry' : '');
    c.char.setEmote(q < .45 ? 'angry' : 'happy', 2.5);
    this.app.toast(`+€${total.toFixed(2).replace('.', ',')}${tip ? ` (dýško €${tip})` : ''}`, total >= 0 ? 'good' : 'bad');
    Audio.play('cash'); if (this.settings.vibe) navigator.vibrate?.([20, 40, 20]);
    if (Math.random() < .25) this.dawidSay(pick(DAWID.money));
    if (this.dawid) this.dawid.setEmote('happy', 1.5);
    this.leave(c); this.updateHud(); this.app.persist();
  }
  leave(c, angry){
    if (c.state === 'leaving') return;
    c.state = 'leaving'; c.spot = null; const [sx, sz] = pick(SPAWNS); c.target = new THREE.Vector3(sx, 0, sz); c.char.lookTarget = null;
    if (angry){ this.stats.lost++; this.rep = Math.max(0, this.rep - 5); }
    if (this.chatWith === c) setTimeout(() => this.closeChat(), 1500);
    this.assign(); this.app.renderOrders(); this.updateHud();
  }
  updateHud(){ $('hMoney').textContent = (this.mode === 'story' ? this.dayMoney : this.money).toFixed(2).replace('.', ','); $('hRep').textContent = Math.round(this.rep); }
  dawidSay([pl, cs]){ if (!this.dawid) return; this.dawid.say(2.5); this.app.sub('Dawid', 'pl', pl, cs); TTS.speak(pl, 'pl', { female: false, seed: 1, pitch: .8, rate: .95 }); }
  hotakSay(text, tr, lang = 'pl', cls){ if (this.hotak) this.hotak.say(2); this.app.sub('Hoťák', lang, text, tr, 'me ' + (cls || '')); TTS.speak(text, lang, { female: false, seed: 2, pitch: 1.05 }); }
  // ---------- chat ----------
  openChat(c){
    if (!c || c.state === 'leaving' || c.state === 'walkin') return;
    this.chatWith = c; $('chat').classList.remove('hidden'); $('chatWho').textContent = `${FLAGS[c.lang]} ${c.name}`;
    $('chatLog').innerHTML = ''; this.chatLog(`Objednávka: ${c.order.map(itemLabel).join(' + ')}`, null, false, true);
    c.char.setEmote('wave', 1.2);
  }
  closeChat(){ this.chatWith = null; $('chat').classList.add('hidden'); }
  chatLog(text, tr, me, sys){ const d = document.createElement('div'); d.className = 'm' + (me ? ' me' : '') + (sys ? ' typing' : ''); d.textContent = text; if (tr){ const i = document.createElement('i'); i.textContent = tr; d.appendChild(i); } $('chatLog').appendChild(d); $('chatLog').scrollTop = 1e6; return d; }
  quick(q){
    const c = this.chatWith; if (!c) return;
    if (q === 'insult'){ const [t, tr] = pick(PLAYER.insult); this.playerSay(t, tr, true); return; }
    const [t, tr] = pick(PLAYER[q]); this.playerSay(t, tr);
  }
  async playerSay(text, tr, isInsult){
    const c = this.chatWith; if (!c) return;
    this.chatLog(text, tr, true); this.hotakSay(text, tr, /[ąęłńśźż]|dla|proszę|co /i.test(text) ? 'pl' : /[äöüß]|möchten|was |die |der /i.test(text) ? 'de' : /[ěščřžýáíéůú]/i.test(text) ? 'cs' : /\b(the|you|what|can|hello|hi)\b/i.test(text) ? 'en' : 'pl', isInsult ? 'angry' : '');
    isInsult = isInsult || INSULT_WORDS.test(text);
    if (isInsult){ this.stats.insults++; }
    if (this.settings.aiOn && this.settings.aiKey){
      const typing = this.chatLog('…', null, false, true);
      try {
        const r = await aiReply(this.settings, c, text); typing.remove();
        c.moodScore += r.mood; if (r.mood < -1) c.char.setEmote('angry'); else if (r.mood > 1) c.char.setEmote('happy');
        this.customerSay(c, r.say, c.lang === 'cs' ? null : r.cs, r.mood < -1 ? 'angry' : '');
        if (r.change_order){ const [t, v] = r.change_order.split(':'); if (MENU[t] && this.menu.includes(t)){ const i = c.got.findIndex(g => !g); if (i >= 0){ c.order[i] = { type: t, v: v || MENU[t].variants[0] }; this.app.renderOrders(); this.app.toast('Změna objednávky!', 'gold'); } } }
        if (isInsult) this.afterInsult(c, r.leave);
        else if (r.leave) this.leaveAngry(c);
        return;
      } catch (e){ typing.remove(); console.warn('AI failed', e); this.chatLog('(AI nedostupná – offline režim)', null, false, true); c.aiHistory = []; }
    }
    // offline brain
    setTimeout(() => {
      if (c.state === 'leaving') return;
      if (isInsult){
        const ok = c.kind === 'rude' || c.kind === 'haggler' || c.moodScore < -1;
        const l = line(ok ? 'insulted_rude' : 'insulted_nice', c.lang); this.customerSay(c, l.text, l.tr, ok ? '' : 'angry');
        c.char.setEmote(ok ? 'shock' : 'angry'); this.afterInsult(c, !ok);
      } else if (/co |was |what|objedn|bestell|order|dáte|podać|möchten/i.test(text)){
        const l = line('order', c.lang, { items: c.order.filter((o, i) => !c.got[i]) }); this.customerSay(c, l.text, l.tr);
      } else if (/sleva|rabatt|discount|zniżk|levněj|billiger/i.test(text) && c.kind === 'haggler'){
        c.discount = 1; const msg = { de: 'Danke! Ein Euro Rabatt – super!', pl: 'Dzięki! Euro zniżki – super!', cs: 'Díky! Euro sleva – super!', en: 'Thanks! A euro off – great!' }[c.lang]; this.customerSay(c, msg, 'Díky! Euro sleva – super!'); c.moodScore += 2;
      } else {
        const l = line(Math.random() < .7 ? 'small' : 'greet', c.lang); this.customerSay(c, l.text, l.tr); c.moodScore += .5; c.patience = Math.min(c.patienceMax, c.patience + 4);
      }
    }, 600 + Math.random() * 500);
  }
  afterInsult(c, leaves){
    const deserved = c.kind === 'rude' || c.kind === 'haggler' || c.moodScore < -1;
    if (deserved){ this.rep = Math.min(100, this.rep + 1); if (Math.random() < .6) setTimeout(() => this.dawidSay(pick(DAWID.insult_ok)), 1800); c.moodScore += 1; c.kind = 'friendly'; }
    else { this.rep = Math.max(0, this.rep - 6); setTimeout(() => this.dawidSay(pick(DAWID.insult_bad)), 1800); c.moodScore -= 3; }
    if (leaves && !deserved) setTimeout(() => this.leaveAngry(c, true), 1200);
    // bystanders react
    for (const o of this.customers) if (o !== c && o.state === 'wait'){ o.char.setEmote(deserved ? 'happy' : 'shock', 1.5); if (!deserved) o.moodScore -= .5; }
    this.updateHud();
  }
  leaveAngry(c, silent){
    if (c.state === 'leaving') return;
    if (!silent){ const l = line('leave', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); }
    c.char.setEmote('angry', 2); Audio.play('bad'); this.leave(c, true);
  }
  // ---------- per-frame ----------
  update(dt){
    this.time += dt;
    const K = this.k;
    // busy action
    if (K.busy > 0){ K.busy -= dt; if (K.busy <= 0){ K.busy = 0; this.hotak && (this.hotak.working = false); const f = this.busyFn; this.busyFn = null; f && f(); this.renderPanel(true); } }
    if (this.pressing){ this.pressQ = Math.min(1.1, (this.pressQ || 0) + dt * .45); const rack = this.stall.stations.press.obj.userData.anim.rack; rack.position.y = .66 - this.pressQ * .2; if (this.pressQ >= 1.1){ this.pressing = false; this.extrude(1.1); } }
    else { const rack = this.stall.stations.press.obj.userData.anim.rack; rack.position.y += (.66 - rack.position.y) * .1; }
    if (K.jam > 0){ K.jam -= dt; if (K.jam <= 0) this.dawidSay(['Naprawione! Niemiecka jakość, haha!', 'Opraveno! Německá kvalita, haha!']); }
    // fryer
    const fa = this.stall.stations.fryer.obj.userData.anim;
    if (K.fryer){ K.fryer.t += dt; const q = K.fryer.t / FRY_TIME; fa.spiral.visible = true; fa.bub.visible = true;
      const c = new THREE.Color('#f4dca0'); if (q < 1) c.lerp(new THREE.Color('#d8902e'), q); else c.set('#d8902e').lerp(new THREE.Color('#2a1404'), Math.min(1, (q - 1) / .5)); fa.dough.color.copy(c);
      const m = new THREE.Matrix4(); for (let i = 0; i < 40; i++){ const a = i * 2.4 + this.time * 3, r = (i % 10) * .022; m.makeTranslation(Math.cos(a) * r, .265 + Math.abs(Math.sin(this.time * 9 + i)) * .006, Math.sin(a) * r * .7); fa.bub.setMatrixAt(i, m); } fa.bub.instanceMatrix.needsUpdate = true;
      fa.spiral.rotation.y += dt * .3;
      if (q > 1.35 && !K.fryer.smoked){ K.fryer.smoked = true; this.app.toast('Hoří to! 🔥', 'bad'); }
    } else { fa.spiral.visible = false; fa.bub.visible = false; }
    // pan
    const pa = this.stall.stations.pan.obj.userData.anim;
    if (K.pan){ K.pan.t += dt; pa.balls.visible = true; const max = K.pan.side === 'A' ? PAN_A : PAN_B; const q = K.pan.t / max;
      const c = new THREE.Color(K.pan.side === 'A' ? '#f2d690' : '#d89a40'); if (K.pan.side === 'B') c.lerp(new THREE.Color(q > 1.2 ? '#4a2208' : '#c8822e'), Math.min(1, q / 1.4)); else c.lerp(new THREE.Color('#f8e0a0'), Math.min(1, q)); pa.balls.material.color.copy(c);
    } else pa.balls.visible = false;
    Audio.sizzle(!!K.fryer || !!K.pan);
    // restock by Dawid
    if (this.restocking > 0){ this.restocking -= dt; if (this.dawid) this.dawid.working = true; if (this.restocking <= 0){ K.krapfen = 12; this.updateKrapfen(); if (this.dawid){ this.dawid.working = false; this.dawid.targetX = 2.75; } if (this.panel === 'krapfen') this.renderPanel(true); } }
    if (this.panel) this.renderPanel(false);
    this.updateActionStates();
    // staff movement
    for (const s of [this.hotak, this.dawid]){ if (!s) continue; const tx = s.targetX ?? s.group.position.x; const dx = tx - s.group.position.x; s.walk = Math.min(1, Math.abs(dx) * 3); s.group.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 2.2); s.group.rotation.y = Math.abs(dx) > .05 ? Math.sign(dx) * Math.PI / 2 * .8 : s.group.rotation.y * .85; }
    // day timer / spawning
    if (this.running){
      this.dayT += dt;
      if (this.dayT < this.dayLen){
        const sp = (this.day.spawn || 1) * { easy: .8, normal: 1, hard: 1.3 }[this.settings.difficulty] * (this.mode === 'sandbox' ? (this.app.sandboxRate || 1) : 1) * (.7 + this.rep / 160);
        this.spawnT -= dt * sp;
        if (this.spawnT <= 0){ this.spawnT = rand(9, 17); this.spawnCustomer(); }
        if (this.specialsLeft.length && this.dayT > this.dayLen * (.25 + (2 - this.specialsLeft.length) * .2)){
          const s = this.specialsLeft.shift(); if (s === 'jam'){ K.jam = 20; this.app.toast('Lis se zasekl! ⚙️', 'bad'); this.dawidSay(['Kurde! Maszyna się zacięła! Daj mi chwilę.', 'Sakra! Lis se zasekl! Dej mi chvilku.']); if (this.dawid){ this.dawid.targetX = -2.4; this.dawid.working = true; setTimeout(() => { if (this.dawid){ this.dawid.working = false; this.dawid.targetX = 2.75; } }, 20000); } }
          else this.spawnCustomer(s);
        }
      } else if (!this.ended && !this.customers.some(c => c.state !== 'leaving')){ this.ended = true; this.app.endDay(); }
      // idle Dawid chatter
      this.idleTalk -= dt; if (this.idleTalk < 0){ this.idleTalk = rand(35, 70); if (!this.customers.some(c => c.state === 'wait')) this.dawidSay(pick(DAWID.idle)); else if (this.customers.some(c => c.state === 'wait' && c.patience / c.patienceMax < .35)) this.dawidSay(pick(DAWID.slow)); }
      this.autoHintT = (this.autoHintT || 0) - dt; if (this.autoHintT < 0){ this.autoHintT = .5; this.autoHint(); }
    }
    // customers
    for (const c of this.customers){
      const ch = c.char, p = ch.group.position;
      if (c.target && c.state !== 'order' && c.state !== 'wait'){
        const d = c.target.clone().sub(p); d.y = 0; const dist = d.length();
        if (dist > .08){
          // avoid colliders
          const steer = d.normalize();
          for (const col of this.app.colliders){ if (col.r){ const o = new THREE.Vector3(p.x - col.x, 0, p.z - col.z); const l = o.length(); if (l < col.r + .5) steer.add(o.normalize().multiplyScalar((col.r + .5 - l) * 2)); } else if (col.box){ const [x0, x1, z0, z1] = col.box; if (p.x > x0 - .3 && p.x < x1 + .3 && p.z > z0 - .3 && p.z < z1 + .3){ steer.z += 2; } } }
          for (const o of this.customers) if (o !== c){ const v = p.clone().sub(o.char.group.position); const l = v.length(); if (l < .55 && l > 0) steer.add(v.multiplyScalar((.55 - l) * 3)); }
          steer.y = 0; steer.normalize();
          const sp = c.state === 'leaving' ? 1.5 : 1.25;
          p.addScaledVector(steer, Math.min(dist, sp * dt)); ch.walk = Math.min(1, ch.walk + dt * 4);
          const yaw = Math.atan2(steer.x, steer.z); let dy = yaw - ch.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ch.group.rotation.y += dy * Math.min(1, dt * 8);
        } else {
          ch.walk = Math.max(0, ch.walk - dt * 5);
          if (c.state === 'walkin' && c.spot != null) this.arrive(c);
          else if (c.state === 'walkin' && c.spot == null){ c.state = 'queue'; }
          else if (c.state === 'queue'){ let dy = Math.PI - ch.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ch.group.rotation.y += dy * .1; }
          if (c.state === 'leaving'){ c.gone = true; }
        }
      }
      if (c.state === 'queue' && c.spot != null) c.state = 'walkin';
      if (c.state === 'wait'){
        c.patience -= dt * (this.chatWith === c ? .5 : 1);
        if (c.changeAt && c.patience < c.changeAt){ c.changeAt = 0; const i = c.got.findIndex(g => !g); if (i >= 0){ const t = c.order[i].type; const vs = MENU[t].variants.filter(v => v !== c.order[i].v); if (vs.length){ c.order[i] = { type: t, v: pick(vs) }; const l = line('change', c.lang, { items: [c.order[i]] }); this.customerSay(c, l.text, l.tr); c.char.setEmote('think'); this.app.renderOrders(); this.app.toast('Změna objednávky!', 'gold'); } } }
        if (c.rudeAt && c.patience < c.rudeAt){ c.rudeAt = 0; const l = line(c.kind === 'haggler' ? 'haggle' : 'rude', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote(c.kind === 'haggler' ? 'think' : 'angry'); }
        if (!c.warned && c.patience < c.patienceMax * .3){ c.warned = true; const l = line('wait', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote('angry', 1.5); }
        if (c.patience <= 0) this.leaveAngry(c);
      }
      ch.update(dt);
    }
    const before = this.customers.length;
    this.customers = this.customers.filter(c => { if (c.gone){ this.scene.remove(c.char.group); return false; } return true; });
    if (before !== this.customers.length) this.assign();
    // order bars
    this.ordT = (this.ordT || 0) - dt; if (this.ordT < 0){ this.ordT = .5; this.app.updateOrderBars(); }
    // staff look at nearest waiting customer
    const w = this.customers.find(c => c.state === 'wait');
    if (this.hotak) this.hotak.lookTarget = w ? w.char.group.position.clone().setY(1.6) : null;
    if (this.dawid) this.dawid.lookTarget = w ? w.char.group.position.clone().setY(1.6) : null;
  }
}
