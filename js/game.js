// Core gameplay v2: walk around, use stations by proximity, customers, orders, hints, chat
import * as THREE from 'three';
import { Character, randomLook } from './characters.js';
import { MENU, NAMES, FLAGS, itemPrice, itemLabel, line, PLAYER, DAWID, pick, VARIANT_CS, offlineReply } from './dialogue.js';
import { paperCone } from './stall.js';
import { TTS } from './tts.js';
import { Audio } from './audio.js';
import { aiReply, aiOrderLine, aiReady } from './ai.js';
import { SPECIALS } from './story.js';
import * as T from './textures.js';
import { GOODS } from './world2.js';
import { RARES, RARE_CHANCE, pickRare, rareLook, RARITY } from './rares.js';
import { insideStall } from './player.js';

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const FRY_TIME = 10, PAN_A = 7, PAN_B = 6;
const PERF = [.8, 1.12], BURNT = 1.35, RAW = .65;
export const STATIONS = {
  press: { e: '🔧', n: 'Lis na churros' }, fryer: { e: '🍳', n: 'Fritéza' }, sugar: { e: '🧂', n: 'Cukr se skořicí' },
  cone: { e: '🍦', n: 'Kornoutky a dipy' }, pan: { e: '🥞', n: 'Pánev na lívanečky' }, topping: { e: '🍓', n: 'Polevy' },
  krapfen: { e: '🍩', n: 'Vitrína Apfelkrapfen' }, kakao: { e: '☕', n: 'Horká čokoláda' }, pass: { e: '🧺', n: 'Výdejní pult' }, door: { e: '🚪', n: 'Dveře stánku' }, register: { e: '💶', n: 'Pokladna' },
};
const NEEDS = { press: 'churros', fryer: 'churros', cone: 'churros', pan: 'poffertjes', topping: 'poffertjes', krapfen: 'apfelkrapfen', kakao: 'kakao' };
const DIP = { none: '— bez dipu', cokolada: '🍫 Čokoláda', bila: '🤍 Bílá čokoláda', nutella: '🌰 Nutella', oreo: '🍪 Oreo', karamel: '🍯 Karamel' };
const TOP = { cukr: '🧈 Cukr + máslo', nutella: '🌰 Nutella', jahody: '🍓 Jahody' };
// keep walkers out of the stall: if the straight line to the target crosses the stall footprint, detour around its corners
const STALL_BOX = [-4.0, 4.0, -2.2, 2.2];
function crossesStall(p, t){
  let t0 = 0, t1 = 1; const dx = t.x - p.x, dz = t.z - p.z;
  for (const [d, lo, hi, o] of [[dx, STALL_BOX[0], STALL_BOX[1], p.x], [dz, STALL_BOX[2], STALL_BOX[3], p.z]]){
    if (Math.abs(d) < 1e-6){ if (o < lo || o > hi) return false; }
    else { let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; }
  }
  return true;
}
const _wp = new THREE.Vector3();
export function routeAround(p, t){
  if (!crossesStall(p, t)) return t;
  const side = Math.abs(p.x - 4.5) + Math.abs(t.x - 4.5) < Math.abs(p.x + 4.5) + Math.abs(t.x + 4.5) ? 1 : -1;
  if (Math.abs(p.x) < 4.3) return _wp.set(side * 4.5, 0, p.z < 0 ? -2.6 : 2.6);
  return _wp.set(side * 4.5, 0, t.z);
}
const SPOTS = [new THREE.Vector3(-1.5, 0, 2.4), new THREE.Vector3(1.5, 0, 2.4)];
const SPAWNS = [[-15, 6], [15, 6], [-6, 19], [7, 20], [16, -2], [-16, -2], [0, 20]];
const spawnPoint = () => pick(SPAWNS);
const INSTA_ASK = {
  de: [['Habt ihr eigentlich Instagram? Ich würde euch gern markieren!', 'Máte vlastně Instagram? Rád/a bych vás označil/a!'], ['Sag mal, hast du Insta? Der Stand ist so cool!', 'Hele, máš Insta? Stánek je skvělý!']],
  pl: [['Macie Instagrama? Chętnie Was oznaczę!', 'Máte Instagram? Rád/a vás označím!'], ['Masz Insta? Fajna budka!', 'Máš Insta? Super stánek!']],
  cs: [['Máte Instagram? Chtěl/a bych vás označit!', 'Máte Instagram? Chtěl/a bych vás označit!'], ['Máš nějaký Insta? Stánek je super!', 'Máš nějaký Insta? Stánek je super!']],
  en: [['Do you guys have Instagram? I would love to tag you!', 'Máte Instagram? Rád/a bych vás označil/a!'], ['Do you have Insta? This stall is so cool!', 'Máš Insta? Tenhle stánek je skvělý!']],
};
const CRUSH_ASK = {
  de: [['Ähm… darf ich dich was fragen? Hast du Insta? Also… dein eigenes? Du bist echt süß.', 'Ehm… můžu se na něco zeptat? Máš Instu? Jako… tvoji vlastní? Jsi fakt roztomilý.'], ['Ich komme jeden Tag nur wegen dir hierher. Gibst du mir deinen Insta?', 'Chodím sem každý den jen kvůli tobě. Dáš mi svou Instu?']],
  pl: [['Słuchaj… a masz swojego Insta? Chętnie bym cię gdzieś zaprosił/a.', 'Hele… a máš svou Instu? Rád/a bych tě někam pozval/a.'], ['Jesteś słodki, wiesz? Dasz mi swojego Instagrama?', 'Jsi sladký, víš to? Dáš mi svůj Instagram?']],
  cs: [['Hele… nedal bys mi svou Instu? Jako tvoji, ne stánku. Šli bychom někdy ven?', null], ['Já sem chodím jen kvůli tobě, víš? Dáš mi svůj IG?', null]],
  en: [['Okay this is awkward but… can I get YOUR Insta? Not the stall\'s. Maybe we could hang out?', 'Dobře, tohle je trapný, ale… můžu dostat TVOU Instu? Ne stánku. Mohli bychom někam zajít?'], ['You\'re really cute, you know that? What\'s your Instagram?', 'Jsi fakt roztomilý, víš to? Jaký máš Instagram?']],
};
const CRUSH_OK = { de: ['Echt?! Ich schreib dir heute Abend! 😳', 'Fakt?! Napíšu ti dneska večer! 😳'], pl: ['Serio?! Napiszę do ciebie wieczorem! 😳', 'Vážně?! Napíšu ti večer! 😳'], cs: ['Fakt?! Napíšu ti večer! 😳', null], en: ['No way! I\'ll text you tonight! 😳', 'Vážně?! Napíšu ti dneska večer! 😳'] };
const CRUSH_NO = { de: ['Oh… okay. Schade. Trotzdem schönen Abend.', 'Aha… dobře. Škoda. I tak hezký večer.'], pl: ['Aha… no trudno. Miłego wieczoru.', 'Aha… no nic. Hezký večer.'], cs: ['Aha… no nic, škoda. Hezký večer.', null], en: ['Oh… okay, no worries. Have a nice night.', 'Aha… dobře, v pohodě. Hezký večer.'] };
const INSTA_OK = { de: ['Super, danke! Ich folge euch gleich!', 'Super, díky! Hned vás sleduju!'], pl: ['Super, dzięki! Zaraz Was zaobserwuję!', 'Super, díky! Hned vás začnu sledovat!'], cs: ['Super, díky! Hned vás sleduju!', 'Super, díky! Hned vás sleduju!'], en: ['Awesome, thanks! Following you right now!', 'Skvělé, díky! Hned vás sleduju!'] };
const INSTA_NO = { de: ['Ach so, kein Problem! Trotzdem danke!', 'Aha, žádný problém! Ale díky!'], pl: ['A, spoko, nie ma sprawy! Dzięki!', 'Aha, v pohodě, nevadí! Díky!'], cs: ['Aha, v pohodě, nevadí!', 'Aha, v pohodě, nevadí!'], en: ['Oh, no worries at all! Thanks anyway!', 'Aha, v pohodě! Díky i tak!'] };
const PERSONAS = [
  ['friendly', 'warm, friendly and chatty', 1.1], ['friendly', 'cheerful family parent with kids waiting', 1], ['tourist', 'excited tourist taking photos, asks questions about Görlitz', 1.1],
  ['rude', 'impatient and rude, complains about prices and speed', .8], ['haggler', 'stingy, always tries to get a discount', .95], ['indecisive', 'indecisive, changes their mind', 1],
  ['drunk', 'tipsy after too much Glühwein, overly friendly and silly', 1.2], ['posh', 'snobbish and posh, a bit condescending', .9], ['friendly', 'shy student, polite and quiet', 1.15],
];
const INSULT_WORDS = /kurw|debil|idiot|vole|kurv|spierd|pierd|arsch|blöd|stupid|fuck|shit|hovad|blbe|blbec|kretén|kreten|zmrd|dement|baran|pajac|cholera|klappe|scheiß|scheiss|moron|prdel|chuj|huj|głup|glup|osioł|osel|krava|kráva|dummkopf/i;
export const RECIPES = {
  churros: { icon: '🥖', name: 'Churros', steps: ['🔧 Naplň lis těstem', '🔄 Točit pákou lisu (kroužení myší / prstem) a včas ✂ odříznout (E) v zelené zóně', '🍳 Smaž, dokud ručička není v zelené – pak vytáhni', '🧂 Obal v cukru se skořicí', '🍦 Dej do kornoutku a přidej dip', '✋ Podej zákazníkovi u pultu'] },
  poffertjes: { icon: '🥞', name: 'Lívanečky (poffertjes)', steps: ['🥞 Drž E a naleji těsto do důlků (zastav v zelené)', '🥞 Až zezlátnou (zelená zóna), otoč je', '🥞 Druhou stranu sundej na tácek v zelené zóně', '🍓 Přidej polevu podle objednávky', '✋ Podej zákazníkovi'] },
  apfelkrapfen: { icon: '🍩', name: 'Apfelkrapfen', steps: ['🍩 Vezmi 3 kusy z vitríny', '🧂 Posyp skořicovým cukrem', '✋ Podej zákazníkovi'] },
  kakao: { icon: '☕', name: 'Horká čokoláda', steps: ['☕ Drž E a natoč čokoládu po okraj (zastav v zelené)', '✋ Podej zákazníkovi'] },
};

let _rg = null;
function ridgedGeo(r, len){ // star-shaped (ridged) churro cross-section
  if (_rg) return _rg;
  const g = new THREE.CylinderGeometry(r, r, len, 24, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .16 * Math.cos(a * 8); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); return (_rg = g);
}
function itemMesh(it){
  const g = new THREE.Group();
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 });
  if (it.type === 'churros'){
    if (it.cone) g.add(paperCone());
    const col = it.q > BURNT ? '#5a2c10' : it.q < RAW ? '#f0dca0' : '#e0a050', tint = it.sugar ? '#f0c888' : col;
    const cm = T.churrosPhoto([5, 1]); const sm = new THREE.MeshStandardMaterial({ map: cm, color: tint, roughness: .75 });
    const rg = ridgedGeo(.011, it.cone ? .15 : .22);
    if (it.cone){   // sticks fan out of the cone: the lower 40 % sits inside the paper
      for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + .3, r = i < 5 ? .014 : 0, tilt = i < 5 ? .16 : 0; const s = new THREE.Mesh(rg, sm); s.castShadow = true;
        s.position.set(Math.cos(a) * r, .185 + (i % 3) * .008, Math.sin(a) * r); s.rotation.set(Math.sin(a) * tilt, i, -Math.cos(a) * tilt); g.add(s); }
    } else for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(rg, sm); s.castShadow = true; s.position.set((i - 1.5) * .02, .08, (i % 2) * .012); s.rotation.z = (i - 1.5) * .12 + Math.PI / 2; s.rotation.y = i * .7; g.add(s); }
    if (it.v && it.v !== 'none'){ const cols = { cokolada: '#3a1a0a', bila: '#f2e6c8', nutella: '#5a2e12', oreo: '#2a2a2a', karamel: '#c87a20' }; const cup = new THREE.Mesh(new THREE.CylinderGeometry(.03, .025, .04, 12), M('#f7f1e3')); cup.position.set(.07, .02, 0); g.add(cup); const top = new THREE.Mesh(new THREE.CircleGeometry(.027, 12), M(cols[it.v])); top.rotation.x = -Math.PI / 2; top.position.set(.07, .041, 0); g.add(top); }
  } else if (it.type === 'poffertjes'){
    g.add(new THREE.Mesh(new THREE.BoxGeometry(.16, .015, .1), M('#f4efe0')));
    const bm = M(it.q > BURNT ? '#6a3208' : '#d89a40');
    for (let i = 0; i < 9; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), bm); b.scale.y = .6; b.position.set((i % 3 - 1) * .04, .015, (Math.floor(i / 3) - 1) * .028); g.add(b); }
    if (it.v){ const t = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), M({ cukr: '#ffffff', nutella: '#5a2e12', jahody: '#d82a3a' }[it.v])); t.scale.y = .4; t.position.y = .03; g.add(t); }
  } else if (it.type === 'apfelkrapfen'){
    g.add(new THREE.Mesh(new THREE.BoxGeometry(.16, .015, .1), M('#f4efe0')));
    for (let i = 0; i < 3; i++){ const k = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), M(it.sugar ? '#e8c890' : '#c8822e')); k.scale.y = .6; k.position.set((i - 1) * .05, .025, 0); g.add(k); }
  } else {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .032, .1, 14), M('#c8202f')); cup.position.y = .05; g.add(cup);
    const top = new THREE.Mesh(new THREE.CircleGeometry(.038, 14), M('#3a1a0a')); top.rotation.x = -Math.PI / 2; top.position.y = .098; g.add(top);
  }
  return g;
}
const complete = it => it && (it.type === 'churros' ? it.sugar && it.cone && it.v != null : it.type === 'poffertjes' ? it.v != null : it.type === 'apfelkrapfen' ? it.sugar : true);
const matches = (it, o) => it && complete(it) && it.type === o.type && it.v === o.v;
function qWord(q){ return q > BURNT ? 'spálené 🔥' : q < RAW ? 'syrové' : q >= PERF[0] && q <= PERF[1] ? 'perfektní ✨' : q > PERF[1] ? 'tmavší' : 'světlejší'; }
function qScore(q){ if (q > BURNT) return .15; if (q < RAW) return .3; if (q >= PERF[0] && q <= PERF[1]) return 1; return q < PERF[0] ? .7 + (q - RAW) / (PERF[0] - RAW) * .25 : .95 - (q - PERF[1]) / (BURNT - PERF[1]) * .3; }
function heldDesc(it){
  if (!it) return '<b>Prázdné ruce</b><small>Dojdi ke stanici a zmáčkni E</small>';
  const ck = (ok, t) => `<span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '○'} ${t}</span>`;
  if (it.type === 'churros') return `<b>Churros · ${qWord(it.q)}</b><small>${ck(it.sugar, 'cukr')}${ck(it.cone, 'kornout')}${ck(it.v != null, it.v != null ? (VARIANT_CS[it.v] || 'bez dipu') : 'dip')}</small>`;
  if (it.type === 'poffertjes') return `<b>Lívanečky · ${qWord(it.q)}</b><small>${ck(it.v != null, it.v ? VARIANT_CS[it.v] : 'poleva')}</small>`;
  if (it.type === 'apfelkrapfen') return `<b>Apfelkrapfen ×3</b><small>${ck(it.sugar, 'skořicový cukr')}</small>`;
  return '<b>Horká čokoláda</b><small><span class="ok">✓ hotovo</span></small>';
}

export class Game {
  constructor(app){
    this.app = app; this.scene = app.scene; this.stall = app.stall; this.settings = app.settings;
    this.customers = []; this.held = null; this.slots = [null, null, null]; this.slotMeshes = [null, null, null];
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0 };
    this.money = 0; this.rep = 50; this.running = false; this.dayT = 0; this.spawnT = 3; this.chatWith = null;
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0 };
    this.time = 0; this.idleTalk = 25; this.target = null; this._sig = ''; this.hold = null; this.crankOn = false; this.cv = { x: 1, y: 0 }; this.dawidCook = true; this.job = null; this.tray = [];
    // bouncing guide arrow
    const am = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd24a').multiplyScalar(1.6), toneMapped: false });
    this.arrow = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 4), am); cone.rotation.x = Math.PI; this.arrow.add(cone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.16, .012, 6, 24), am); ring.rotation.x = Math.PI / 2; ring.position.y = -.45; this.arrow.add(ring);
    this.arrow.visible = false; this.scene.add(this.arrow);
    this.buildUI();
  }
  setStaff(hotak, dawid, player){ this.hotak = hotak; this.dawid = dawid; this.player = player; dawid.home = new THREE.Vector3(2.85, 0, .35); dawid.goal = dawid.home.clone(); }
  start(mode, dayCfg){
    this.mode = mode; this.day = dayCfg; this.running = true; this.ended = false;
    this.menu = dayCfg.menu; this.quota = mode === 'story' ? (dayCfg.serve || 5) : Infinity; this.chatQuota = mode === 'story' ? (dayCfg.chat || 0) : 0;
    this.dayT = 0; this.spawnT = 3; this.dayMoney = 0; this.dawidCook = true; this.job = null; this.jobT = 4; this.closePOS(); this.specialsLeft = [...(dayCfg.special || [])]; this.spawned = 0; this.specialAt = Math.ceil(this.quota * .35);
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0, chats: 0, followers: 0 };
    for (const c of [...this.customers]) this.dropCustomer(c); this.customers = [];
    this.held = null; this.slots = [null, null, null]; this.syncSlotMeshes();
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0 };
    this.restocking = 0; this.hold = null; this.endCrank(); this.target = null; this._sig = ''; this._objSig = '';
    this.player.reset(-1.2, -.1, Math.PI); this.player.locked = false;
    this.dawid.group.position.set(2.85, .18, .35); this.dawid.goal = this.dawid.home.clone();
    this.stall.door.open = false; this.stall.door.t = 0;
    this.renderHeld(); this.renderOrders(); this.closeChat(); this.updateKrapfen();
    $('hDay').textContent = mode === 'story' ? dayCfg.title.split('·')[0].trim() : 'Volná hra';
    this.planCache = this.plan(); this.renderObjective(this.planCache);
    this.updateHud();
  }
  stop(){ this.running = false; this.closeChat(); this.closePOS(); this.hold = null; this.endCrank(); $('prompt').classList.add('hidden'); this.arrow.visible = false; $('cross').classList.remove('on'); }
  // customers claimed from the wandering crowd go back to wandering; special guests are removed
  dropCustomer(c){
    if (c.ped){ this.releasePed(c); } else this.scene.remove(c.char.group);
  }
  releasePed(c){
    const ped = c.ped; if (!ped) return; ped.claimed = false; ped.t = null; ped.pause = 0; ped.clear = 45; c.char.lookTarget = null; c.char.working = false;
  }

  // ---------- UI ----------
  buildUI(){
    $('heldTrash').onclick = () => this.trash();
    $('posClose').onclick = () => this.closePOS(); $('posCfm').onclick = () => this.posConfirm(); $('posClear').onclick = () => { this.tray = []; this.renderPOS(); };
    $('posGive').onclick = () => this.posInsta(true); $('posNo').onclick = () => this.posInsta(false);
    document.querySelectorAll('#posKeys button').forEach(b => b.onclick = () => this.posAdd(+b.dataset.v));
    $('chatClose').onclick = () => this.closeChat();
    $('chatForm').onsubmit = e => { e.preventDefault(); const v = $('chatInput').value.trim(); if (v){ $('chatInput').value = ''; this.playerSay(v); } };
    document.querySelectorAll('.chat-quick button').forEach(b => b.onclick = () => this.quick(b.dataset.q));
    // option buttons in the prompt (event delegation – the prompt is re-rendered only when it changes)
    const P = $('prompt');
    const cr = $('crank'); let cid = null;
    cr.addEventListener('pointerdown', e => { cid = e.pointerId; cr.setPointerCapture(e.pointerId); this.crankPoint(e.clientX, e.clientY); e.preventDefault(); });
    cr.addEventListener('pointermove', e => { if (e.pointerId === cid) this.crankPoint(e.clientX, e.clientY); });
    cr.addEventListener('pointerup', () => { cid = null; }); cr.addEventListener('pointercancel', () => { cid = null; });
    $('crankCut').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.crankCut(); });
    P.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-i]'); if (!b || b.disabled) return; e.preventDefault(); this.useOption(+b.dataset.i); });
    const up = () => this.releaseHold();
    P.addEventListener('pointerup', up); P.addEventListener('pointerleave', up); P.addEventListener('pointercancel', up);
  }
  buy(h, ic, nm, pr){
    if (pr > this.money) return this.app.toast('Nemáš dost peněz 💸', 'bad');
    this.money -= pr; if (this.dayMoney != null) this.dayMoney -= pr; this.stats.bought = (this.stats.bought || 0) + 1;
    Audio.play('click'); this.hotak?.setEmote?.('happy', 1.5);
    this.app.toast(pr ? `${ic} Koupil sis: ${nm} (−${pr.toFixed(2).replace('.', ',')} €)` : `${ic} ${nm}`, 'good'); this._sig = '';
  }
  haggleAnswer(c, d){
    const L = { de: [['Abgemacht! Danke!', 'Platí! Díky!'], ['Na gut… dann eben ohne Rabatt.', 'No dobře… tak bez slevy.'], ['Fünfzig Cent? Hm… okay, Deal.', 'Padesát centů? Hm… tak jo, beru.']],
      pl: [['Umowa! Dzięki!', 'Platí! Díky!'], ['No dobra… bez rabatu.', 'No dobře… bez slevy.'], ['Pięćdziesiąt centów? No… niech będzie.', 'Padesát centů? No… budiž.']],
      cs: [['Platí! Díky!', null], ['No jo… tak bez slevy.', null], ['Padesát centů? No… tak jo.', null]], en: [['Deal! Thanks!', 'Platí! Díky!'], ['Fine… no discount then.', 'No dobře… tak bez slevy.'], ['Fifty cents? Hmm… okay, deal.', 'Padesát centů? Hmm… dobře, platí.']] }[c.lang];
    if (d === 1){ c.discount = 1; c.moodScore += 2; this.customerSay(c, ...L[0]); c.char.setEmote('happy', 2); this.hotakSay('Dobře, euro dolů. 🤝', 'Dobře, euro dolů. 🤝', 'cs'); }
    else if (d === .5){ const ok = Math.random() < .7; this.hotakSay('Padesát centů a víc ne. 😉', 'Padesát centů a víc ne. 😉', 'cs'); if (ok){ c.discount = .5; c.moodScore += 1; this.customerSay(c, ...L[2]); } else { c.discount = 0; c.moodScore -= 1; this.customerSay(c, ...L[1], 'angry'); } }
    else { c.discount = 0; c.moodScore -= 1.5; this.hotakSay('Ceny jsou pevné, sorry.', 'Ceny jsou pevné, sorry.', 'cs'); this.customerSay(c, ...L[1], 'angry'); c.char.setEmote('angry', 1.5); if (c.kind === 'haggler' && Math.random() < .25) setTimeout(() => this.leaveAngry(c), 1500); }
    this._sig = '';
  }
  collect(r){
    const S = this.app.save || (this.app.save = {}); const idx = S.index || (S.index = {});
    const e = idx[r.id]; if (!e){ idx[r.id] = { n: 1, first: Date.now() }; this.app.toast(`📖 NOVÝ do Indexu: ${r.emoji} ${r.name} (${RARITY[r.rarity].cs})`, 'gold'); Audio.play('bell'); }
    else e.n++;
    this.app.persist?.(true);
  }
  trash(){ if (!this.held) return; this.held = null; this.renderHeld(); Audio.play('bad'); this.app.toast('Vyhozeno 🗑', 'bad'); }
  renderHeld(){
    const it = this.held; $('heldIco').textContent = it ? MENU[it.type].icon : '🤲'; $('heldTxt').innerHTML = heldDesc(it);
    $('heldTrash').style.display = it ? '' : 'none'; $('held').classList.toggle('full', !!it);
    if (this.heldMesh){ this.heldMesh.parent?.remove(this.heldMesh); this.heldMesh = null; }
    if (this.hotak){
      this.hotak.holding = !!it; this.player.holding = !!it;
      if (it){
        this.heldMesh = itemMesh(it);
        const fp = this.player.mode === 'fp' && this.player.fp;
        if (fp){ this.heldMesh.scale.setScalar(1.7); this.heldMesh.rotation.x = -1.25; this.heldMesh.position.set(0, .02, -.02); this.player.fp.R.grip.add(this.heldMesh); }
        else { this.heldMesh.scale.setScalar(1.5); this.heldMesh.position.set(0, -.05, .06); this.hotak.hand.add(this.heldMesh); }
      }
    }
    this._sig = '';
  }
  syncSlotMeshes(){
    this.slots.forEach((it, i) => {
      if (this.slotMeshes[i]){ this.stall.group.remove(this.slotMeshes[i]); this.slotMeshes[i] = null; }
      if (it){ const m = itemMesh(it); m.position.set(...this.stall.slotPos[i]); this.stall.group.add(m); this.slotMeshes[i] = m; }
    });
    this._sig = '';
  }

  // ---------- interaction targets (first person: whatever the crosshair points at) ----------
  interactables(){
    const list = [], st = this.stall.stations;
    for (const [k, s] of Object.entries(st)){
      if (!STATIONS[k]) continue;
      if (NEEDS[k] && !this.menu.includes(NEEDS[k])) continue;
      if (k === 'sugar' && !this.menu.includes('churros') && !this.menu.includes('apfelkrapfen')) continue;
      list.push({ kind: 'station', key: k, p: new THREE.Vector3(s.x, s.obj.position.y + (k === 'door' ? 0 : .22), s.z), reach: k === 'door' ? 2.2 : 1.9, rad: k === 'door' ? .7 : .36, x: s.x, z: s.z });
    }
    for (const c of this.customers){
      if (c.state !== 'wait' && c.state !== 'order') continue;
      const p = c.char.group.position;
      list.push({ kind: 'cust', c, key: 'c' + c.id, p: new THREE.Vector3(p.x, 1.2, p.z), reach: 3.6, rad: .6, x: p.x, z: p.z });
    }
    for (const h of this.app.ctx?.huts || []){
      if (!GOODS[h.label]) continue; const fx = Math.sin(h.ry), fz = Math.cos(h.ry);
      list.push({ kind: 'shop', h, key: 'shop' + h.label + h.x + h.z, p: new THREE.Vector3(h.x + fx * 1.2, 1.3, h.z + fz * 1.2), reach: 3.6, rad: 1.1, x: h.x + fx * 1.2, z: h.z + fz * 1.2 });
    }
    for (const it of this.app.tables?.interactables() || []) list.push(it);
    const d = this.dawid.group.position;
    list.push({ kind: 'dawid', key: 'dawid', p: new THREE.Vector3(d.x, d.y + 1.2, d.z), reach: 2.4, rad: .5, x: d.x, z: d.z });
    return list;
  }
  findTarget(){
    const eye = this.player.eye(), dir = this.player.lookDir(), inside = insideStall(this.player.pos);
    let best = null, bs = 1e9;
    for (const it of this.interactables()){
      if (it.kind !== 'cust' && it.kind !== 'shop' && it.kind !== 'table' && it.key !== 'door' && !inside) continue;
      if ((it.kind === 'shop' || it.kind === 'table') && inside) continue;
      const to = it.p.clone().sub(eye), dist = to.length(); if (dist > it.reach || dist < .05) continue;
      const dot = to.dot(dir) / dist; if (dot < .5) continue;
      const perp = dist * Math.sqrt(Math.max(0, 1 - dot * dot)); if (perp > it.rad + .24) continue;
      const sc = perp / it.rad + dist * .04; if (sc < bs){ bs = sc; best = it; }
    }
    return best;
  }
  // options for the current target: [{label, fn, hold, dis}] + info / meter
  options(t){
    const K = this.k, h = this.held, need = this.planCache?.need, o = [];
    let info = '', meter = null;
    const add = (label, fn, dis, extra = {}) => o.push({ label, fn, dis: !!dis, ...extra });
    if (t.kind === 'table'){ const r = this.app.tables.options(t, this, add); return { o, info: r.info, meter: r.meter }; }
    if (t.kind === 'shop'){
      info = `🛒 <b>${esc(t.h.label)}</b> · máš ${this.money.toFixed(2).replace('.', ',')} €`;
      for (const [ic, nm, pr] of GOODS[t.h.label]) add(`${ic} ${nm} – ${pr ? pr.toFixed(2).replace('.', ',') + ' €' : 'zdarma'}`, () => this.buy(t.h, ic, nm, pr), pr > this.money);
      return { o, info };
    }
    if (t.kind === 'dawid'){
      info = '👨 <b>Dawid Kazimierski</b> – tvůj táta';
      add(this.dawidCook ? '👨‍🍳 Táta dělá objednávky: ZAPNUTO (klik = vypnout)' : '👨‍🍳 Táto, dělej objednávky!', () => { this.dawidCook = !this.dawidCook; this.dawidSay(this.dawidCook ? ['Jasne, synku! Ja robię zamówienia, ty kasa i rozmowy!', 'Jasně, synku! Já dělám objednávky, ty pokladnu a povídání!'] : ['No dobrze, to teraz ty.', 'Dobře, tak teď ty.']); });
      add('💬 Popovídat s tátou', () => { this.dawidSay(pick([...DAWID.idle, ...DAWID.money])); this.dawid.setEmote('happy', 1.5); });
      if (K.krapfen < 6 && !(this.restocking > 0) && this.menu.includes('apfelkrapfen')) add('🍩 Doplň vitrínu, tati!', () => this.restock());
      return { o, info };
    }
    if (t.kind === 'cust'){
      const c = t.c, ok = this.findServe(c);
      info = `${FLAGS[c.lang]} <b>${esc(c.name)}</b> chce: ` + c.order.map((x, i) => `<span class="${c.got[i] ? 'done' : ''}">${MENU[x.type].icon} ${itemLabel(x)}</span>`).join(' + ');
      if (c.state === 'wait') add(ok ? '✋ Podat ' + itemLabel(c.order[ok[1]]) : h && complete(h) ? '✋ Podat (tohle si neobjednal/a)' : '✋ Podat (nemáš hotové)', () => this.serve(c), !ok);
      else info += '<br><i>objednává…</i>';
      if (c.haggle && c.discount == null && c.state !== 'leaving'){
        info += '<br>🤑 <b>Smlouvá o slevu!</b>';
        add('🤝 Dát slevu 1 €', () => this.haggleAnswer(c, 1));
        add('↔ Protinabídka: sleva 0,50 €', () => this.haggleAnswer(c, .5));
        add('✋ Žádná sleva', () => this.haggleAnswer(c, 0));
      }
      add('💬 Popovídat si', () => this.openChat(c));
      add('🤬 Vynadat', () => { this.chatWith = c; const [t, tr] = pick(PLAYER.insult); this.playerSay(t, tr, true).finally(() => { if (this.chatWith === c && $('chat').classList.contains('hidden')) this.chatWith = null; }); });
      return { o, info };
    }
    const k = t.key;
    if (k === 'door'){
      const d = this.stall.door; add(d.open ? '🚪 Zavřít dveře' : '🚪 Otevřít dveře', () => { d.open = !d.open; Audio.play('click'); });
      info = 'Dveře vedou z pracovního prostoru ven na náměstí.';
    } else if (k === 'press'){
      if (K.jam > 0) info = `⚠️ Lis se zasekl! Táta ho opravuje… ${Math.ceil(K.jam)} s`;
      else if (this.crankOn){
        info = `🔄 <b>Toč pákou</b> – krouž ${this.app.isTouch ? 'prstem v kruhu' : 'myší dokola'} · v <b class="g">zelené</b> zmáčkni <b>E</b>`;
        meter = { q: this.crankProg, a: .55, b: .85, max: 1.1 };
        add('✂️ Odříznout churros', () => this.crankCut());
      } else if (K.dough <= 0) add('🥣 Naplnit lis těstem (4 porce)', () => this.doBusy(1.2, () => { K.dough = 4; Audio.play('pour'); }, 'Plním lis těstem…'));
      else {
        info = `Těsto: ${'●'.repeat(K.dough)}${'○'.repeat(4 - K.dough)} · pákou se vytlačuje těsto do oleje`;
        add(K.fryer ? '🍳 Fritéza je plná – vytáhni churros' : '🔄 Chytit pákou a točit', () => this.startCrank(), !!K.fryer);
      }
    } else if (k === 'fryer'){
      if (!K.fryer) info = 'Fritéza je prázdná. Vytlač těsto lisem 🔧 (vlevo).';
      else { const q = K.fryer.t / FRY_TIME; info = `Barva: <b>${qWord(q)}</b>`; meter = { q, a: PERF[0], b: PERF[1], max: 1.5 }; add('🥢 Vytáhnout churros', () => this.takeFryer(), !!h); if (h) info += ' · <i>nejdřív odlož, co držíš</i>'; }
    } else if (k === 'sugar'){
      if (h?.type === 'churros' && !h.sugar) add('✨ Obalit v cukru se skořicí', () => this.doBusy(1, () => { h.sugar = true; Audio.play('shake'); this.renderHeld(); }, 'Obaluju v cukru…'));
      else if (h?.type === 'apfelkrapfen' && !h.sugar) add('✨ Posypat skořicovým cukrem', () => this.doBusy(.9, () => { h.sugar = true; h.v = 'skorice'; Audio.play('shake'); this.renderHeld(); }, 'Sypu cukr…'));
      else info = 'Sem patří čerstvé churros z fritézy nebo Apfelkrapfen.';
    } else if (k === 'cone'){
      if (h?.type === 'churros' && !h.sugar) info = 'Nejdřív obal churros v cukru 🧂 (vlevo).';
      else if (h?.type === 'churros' && !h.cone) add('🍦 Dát do kornoutku', () => this.doBusy(.7, () => { h.cone = true; Audio.play('click'); this.renderHeld(); }, 'Skládám do kornoutku…'));
      else if (h?.type === 'churros' && h.v == null){
        info = 'Vyber dip:';
        const vs = [...MENU.churros.variants]; const want = need?.type === 'churros' ? need.v : null;
        if (want != null && vs.includes(want)){ vs.splice(vs.indexOf(want), 1); vs.unshift(want); }
        for (const v of vs) add((v === want ? '⭐ ' : '') + DIP[v], () => this.doBusy(.6, () => { h.v = v; Audio.play('pour'); this.renderHeld(); }, 'Přidávám dip…'));
      } else info = 'Sem přijde churros obalené v cukru.';
    } else if (k === 'pan'){
      const p = K.pan;
      if (this.hold?.kind === 'pan'){ info = '🫗 Lij těsto do důlků – <b>pusť E</b> v zelené'; meter = { q: this.hold.q, a: .7, b: 1, max: 1.25 }; add('⬆ Pusť = přestat lít', () => this.releaseHold()); }
      else if (!p) add('🫗 Držet = lít těsto do důlků', () => this.startHold('pan'), false, { hold: true });
      else { const max = p.side === 'A' ? PAN_A : PAN_B, q = p.t / max; info = `Strana ${p.side === 'A' ? '1' : '2'}: <b>${qWord(q)}</b>`; meter = { q, a: PERF[0], b: PERF[1], max: 1.6 };
        if (p.side === 'A') add('🔄 Otočit vidličkou', () => this.doBusy(.9, () => { p.qa = q; p.side = 'B'; p.t = 0; Audio.play('click'); }, 'Otáčím…'), q < .4);
        else { add('🍽 Sundat na tácek', () => this.takePan(), !!h); if (h) info += ' · <i>nejdřív odlož, co držíš</i>'; } }
    } else if (k === 'topping'){
      if (h?.type === 'poffertjes' && h.v == null){
        const vs = [...MENU.poffertjes.variants]; const want = need?.type === 'poffertjes' ? need.v : null;
        if (want && vs.includes(want)){ vs.splice(vs.indexOf(want), 1); vs.unshift(want); }
        info = 'Vyber polevu:';
        for (const v of vs) add((v === want ? '⭐ ' : '') + TOP[v], () => this.doBusy(.7, () => { h.v = v; Audio.play('shake'); this.renderHeld(); }, 'Zdobím…'));
      } else info = 'Sem patří lívanečky z pánve.';
    } else if (k === 'krapfen'){
      info = `Ve vitríně: <b>${K.krapfen}</b> ks` + (this.restocking > 0 ? ' · táta peče další…' : '');
      add('🍩 Vzít 3 kusy', () => { K.krapfen -= 3; this.held = { type: 'apfelkrapfen', sugar: false, q: .95 }; this.renderHeld(); this.updateKrapfen(); Audio.play('click'); }, K.krapfen < 3 || !!h);
      if (K.krapfen < 6 && !(this.restocking > 0)) add('👨 Táto, doplň vitrínu!', () => this.restock());
    } else if (k === 'kakao'){
      if (this.hold?.kind === 'kakao'){ info = '☕ Plním hrnek – <b>pusť E</b> těsně před okrajem'; meter = { q: this.hold.q, a: .75, b: 1, max: 1.25 }; add('⬆ Pusť = zastavit', () => this.releaseHold()); }
      else add('☕ Držet = natočit horkou čokoládu', () => this.startHold('kakao'), !!h, { hold: true });
    } else if (k === 'register'){
      const tp = this.customers.filter(x => x.state === 'topay');
      info = tp.length ? `💶 Čeká platba: <b>${tp.map(x => esc(x.name)).join(', ')}</b>` : 'Pokladna je prázdná. Až zákazník dostane jídlo, přijde platit.';
      tp.forEach(x => add(`🧾 Vyúčtovat – ${x.name}`, () => this.openPOS(x)));
    } else if (k === 'pass'){
      const free = this.slots.indexOf(null);
      if (h) add('📥 Odložit na výdej', () => { this.slots[free] = this.held; this.held = null; this.syncSlotMeshes(); this.renderHeld(); Audio.play('click'); }, free < 0);
      this.slots.forEach((s, i) => { if (s) add(`📤 Vzít: ${MENU[s.type].icon} ${itemLabel(s)}${complete(s) ? '' : ' (nehotové)'}`, () => { this.held = s; this.slots[i] = null; this.syncSlotMeshes(); this.renderHeld(); Audio.play('click'); }, !!h); });
      info = 'Odkládací místo – hotové jídlo odsud podáš zákazníkovi i bez držení.';
    }
    return { o, info, meter };
  }
  useOption(i){
    if (!this.running || !this.target || this.k.busy > 0) return;
    const opt = this.curOpts?.[i]; if (!opt || opt.dis) return;
    Audio.play('click'); opt.fn(); this._sig = '';
  }
  // --- hold-to-pour mechanics (pan, hot chocolate)
  startHold(kind){ if (this.hold || this.k.busy > 0) return; this.hold = { kind, q: 0 }; this.player.locked = true; this.player.working = true; Audio.play('pour'); this._sig = ''; }
  releaseHold(){
    const h = this.hold; if (!h) return;
    this.hold = null; this.player.locked = false; this.player.working = false; this._sig = '';
    const q = h.q, good = q >= .7 && q <= 1.05, size = good ? 1 : q < .7 ? .6 + q * .5 : .8;
    if (h.kind === 'pan'){ if (q < .15) return; this.k.pan = { side: 'A', t: 0, qa: 0, fill: Math.min(1, q / .9), size }; this.app.toast(good ? 'Pěkně naplněno! 👌' : q < .7 ? 'Málo těsta…' : 'Přetekla jsi to!', good ? 'good' : 'bad'); }
    else if (h.kind === 'kakao'){ if (q < .15) return; this.held = { type: 'kakao', v: 'none', q: .95, size }; Audio.play('pour'); this.renderHeld(); this.app.toast(good ? 'Akorát! ☕' : q < .7 ? 'Poloprázdný hrnek…' : 'Přetekla… 💦', good ? 'good' : 'bad'); }
  }
  releaseHoldKey(){ if (this.hold) this.releaseHold(); }
  usePrimary(){ const i = (this.curOpts || []).findIndex(o => !o.dis); if (i >= 0) this.useOption(i); else if (this.target?.kind === 'cust') this.openChat(this.target.c); }
  // --- crank (the press lever): circle the mouse / finger, cut at the right length
  startScrew(tb){ if (this.crankOn) return; this.crankOn = true; this.crankMode = 'screw'; this.crankKey = tb.key; this.screwT = tb; this.crankAng = 0; this.crankTurn = 0; this.crankProg = 0; this.crankPrev = null; this.cv = { x: 1, y: 0 }; this.player.locked = true; this.player.working = false; $('crank').classList.remove('hidden'); this.crankUI(); this.app.uiCrank?.(true); Audio.play('click'); this._sig = ''; }
  startCrank(){ if (this.crankOn || this.k.dough <= 0 || this.k.fryer) return; this.crankOn = true; this.crankMode = 'press'; this.crankKey = 'press'; this.crankAng = 0; this.crankTurn = 0; this.crankProg = 0; this.crankPrev = null; this.cv = { x: 1, y: 0 }; this.player.locked = true; this.player.working = false; $('crank').classList.remove('hidden'); this.crankUI(); this.app.uiCrank?.(true); Audio.play('press'); this._sig = ''; }
  endCrank(){ if (!this.crankOn) return; this.crankOn = false; this.screwT = null; this.player.locked = false; this.player.arm.crank = null; $('crank').classList.add('hidden'); this.app.uiCrank?.(false); this._sig = ''; }
  crankMove(dx, dy){ if (!this.crankOn) return; const c = this.cv; c.x += dx / 55; c.y += dy / 55; this._crank(); }
  crankPoint(x, y){ if (!this.crankOn) return; const r = $('crank').getBoundingClientRect(); const c = this.cv; c.x = (x - (r.left + r.width / 2)) / (r.width * .35); c.y = (y - (r.top + r.height / 2)) / (r.height * .35); this._crank(); }
  _crank(){
    const c = this.cv, l = Math.hypot(c.x, c.y); if (l > 1){ c.x /= l; c.y /= l; }
    if (l < .3){ this.crankPrev = null; this.crankUI(); return; }
    const a = Math.atan2(c.y, c.x);
    if (this.crankPrev != null){ let d = a - this.crankPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); this.crankAng += d; this.crankTurn += Math.abs(d); this.crankProg = Math.min(1.1, this.crankTurn / (Math.PI * 2 * 3)); }
    this.crankPrev = a; this.crankUI();
  }
  crankUI(){ const k = $('crankKnob'); if (k) k.style.transform = `translate(${this.cv.x * 44}px, ${this.cv.y * 44}px)`; }
  crankCut(){ if (!this.crankOn) return; if (this.crankMode === 'screw') return this.endCrank(); const q = this.crankProg; this.endCrank(); if (q < .08){ this.app.toast('Nejdřív zatoč pákou 🔄', 'gold'); return; } this.extrude(q); }
  renderPrompt(){
    const P = $('prompt'), t = this.target;
    if (!t || !this.running){ if (!P.classList.contains('hidden')) P.classList.add('hidden'); this.curOpts = null; this._sig = ''; return; }
    const busy = this.k.busy > 0;
    const { o, info, meter } = busy ? { o: [], info: `⏳ ${this.busyLabel || 'Pracuju…'}`, meter: null } : this.options(t);
    this.curOpts = o;
    const head = t.kind === 'cust' ? '🧍 Zákazník' : t.kind === 'dawid' ? '👨 Táta' : t.kind === 'shop' ? '🛒 Stánek' : t.kind === 'table' ? '🪑 Stolek' : `${STATIONS[t.key].e} ${STATIONS[t.key].n}`;
    const sig = t.key + '|' + busy + '|' + info.replace(/\d+ s/, '') + '|' + o.map(x => x.label + x.dis).join(',') + '|' + !!meter;
    if (sig !== this._sig){
      this._sig = sig;
      const pri = o.findIndex(y => !y.dis), touch = this.app.isTouch;
      P.innerHTML = `<div class="p-head">${head}</div>${info ? `<div class="p-info">${info}</div>` : ''}${meter ? '<div class="meter"><div class="zone"></div><div class="fill"></div><div class="needle"></div></div>' : ''}${busy ? '<div class="busy"><i></i></div>' : ''}<div class="p-opts">${o.map((x, i) => `<button data-i="${i}" ${x.dis ? 'disabled' : ''} class="${i === pri ? 'pri' : ''}${x.hold ? ' hold' : ''}">${touch ? '' : `<kbd>${i === pri ? 'E' : i + 1}</kbd>`}${x.label}</button>`).join('')}</div>`;
      P.classList.remove('hidden');
      this.meterEls = meter ? { zone: P.querySelector('.zone'), fill: P.querySelector('.fill'), needle: P.querySelector('.needle') } : null;
      this.busyEl = P.querySelector('.busy i');
    }
    if (meter && this.meterEls){
      const m = meter, E = this.meterEls, pc = Math.min(100, m.q / m.max * 100);
      E.zone.style.left = (m.a / m.max * 100) + '%'; E.zone.style.width = ((m.b - m.a) / m.max * 100) + '%';
      E.fill.style.width = pc + '%'; E.needle.style.left = Math.min(99, pc) + '%';
      E.fill.style.background = m.q > m.b + .2 ? '#e84a4a' : m.q >= m.a && m.q <= m.b ? '#3cc878' : '#ffc94d';
    }
    if (busy && this.busyEl) this.busyEl.style.width = (100 - this.k.busy / this.busyMax * 100) + '%';
  }
  doBusy(t, fn, label){ if (this.k.busy > 0) return; this.k.busy = t; this.busyMax = t; this.busyLabel = label; this.busyFn = fn; this.player.working = true; this.player.locked = true; this._sig = ''; }
  extrude(q){
    if (this.k.fryer || this.k.dough <= 0) return;
    this.k.dough--; const good = q >= .55 && q <= .85; const lenQ = good ? 1 : q < .55 ? .75 : .85;
    this.k.fryer = { t: 0, len: lenQ }; Audio.play('pour'); Audio.sizzle(true);
    this.app.toast(good ? 'Pěkná porce! 👌' : q < .55 ? 'Krátké… (menší porce)' : 'Moc dlouhé!', good ? 'good' : 'bad');
    if (this.settings.vibe) navigator.vibrate?.(30);
    this._sig = '';
  }
  takeFryer(){
    const f = this.k.fryer; if (!f || this.held) return;
    const q = f.t / FRY_TIME; this.k.fryer = null; Audio.sizzle(false);
    this.held = { type: 'churros', sugar: false, cone: false, v: null, q, size: f.len }; this.renderHeld();
    if (q > BURNT) this.dawidSay(pick(DAWID.burnt)); else if (q < RAW) this.dawidSay(pick(DAWID.raw)); else if (q >= PERF[0] && q <= PERF[1] && Math.random() < .3) this.dawidSay(pick(DAWID.perfect));
    this.app.toast('Churros: ' + qWord(q), qScore(q) >= 1 ? 'good' : qScore(q) < .5 ? 'bad' : 'gold');
  }
  takePan(){
    const p = this.k.pan; if (!p || this.held) return;
    const qb = p.t / PAN_B; this.k.pan = null;
    const q = (p.qa > BURNT || qb > BURNT) ? 1.4 : (p.qa < RAW || qb < RAW) ? .6 : (p.qa + qb) / 2;
    this.held = { type: 'poffertjes', v: null, q, size: p.size ?? 1 }; this.renderHeld(); this.app.toast('Lívanečky: ' + qWord(q), qScore(q) >= .9 ? 'good' : 'bad');
  }
  restock(){ if (this.restocking > 0) return; this.restocking = 8; this.dawidSay(pick(DAWID.restock)); this.dawid.goal = new THREE.Vector3(1.82, 0, -.4); }
  updateKrapfen(){ const kr = this.stall.stations.krapfen.obj.userData.anim.kr; kr.count = Math.max(0, Math.min(16, this.k.krapfen + 4)); }

  // ---------- what to do next (objective panel + arrow) ----------
  plan(){
    const waiting = this.customers.filter(c => c.state === 'wait').sort((a, b) => a.patience / a.patienceMax - b.patience / b.patienceMax);
    const h = this.held, K = this.k;
    for (const c of waiting){ const s = this.findServe(c); if (s) return { cust: c, need: c.order[s[1]], type: c.order[s[1]].type, stage: 99, target: { cust: c }, text: `✋ Podej ${itemLabel(c.order[s[1]])} – ${c.name} (dojdi k pultu, E)` }; }
    for (const c of waiting){ if (!c.chatted && c.state === 'wait' && Math.random() < 0 ) return null; }
    let cust = null, need = null;
    for (const c of waiting){ const i = c.got.findIndex((g, j) => !g && !this.slots.some(s => matches(s, c.order[j]))); if (i >= 0){ cust = c; need = c.order[i]; break; } }
    if (h && complete(h)) return { cust, need, type: h.type, stage: 99, target: { key: 'pass' }, text: 'Tohle teď nikdo nechce – 🧺 odlož na výdej (nebo X = vyhodit)' };
    const type = h ? h.type : need?.type;
    if (!type) return { text: this.customers.length ? 'Zákazník jde k pultu… zatím si připrav těsto do lisu 🔧' : 'Nikam nespěcháme. Připrav lis 🔧, popovídej s tátou 👨 nebo vyjdi dveřmi 🚪 na náměstí', target: this.menu.includes('churros') && K.dough <= 0 ? { key: 'press' } : null, stage: -1 };
    const R = { type, cust, need };
    if (type === 'churros'){
      if (h?.type === 'churros'){ R.stage = !h.sugar ? 3 : 4; R.target = { key: !h.sugar ? 'sugar' : 'cone' }; R.text = !h.sugar ? '🧂 Obal churros v cukru' : !h.cone ? '🍦 Dej churros do kornoutku' : `🍦 Přidej dip: ${need?.type === 'churros' ? (VARIANT_CS[need.v] || 'bez dipu') : 'podle chuti'}`; }
      else if (K.fryer){ const q = K.fryer.t / FRY_TIME; R.stage = 2; R.target = { key: 'fryer' }; R.text = q < PERF[0] ? '🍳 Smaží se… počkej na zelenou zónu' : '🍳 Vytáhni churros z fritézy – TEĎ!'; }
      else if (K.jam > 0){ R.stage = 1; R.target = { key: 'press' }; R.text = '⚙️ Lis se zasekl – mezitím udělej něco jiného'; }
      else { R.stage = K.dough > 0 ? 1 : 0; R.target = { key: 'press' }; R.text = K.dough > 0 ? '🔄 U lisu toč pákou (kroužení myší) a v zelené zmáčkni E' : '🔧 Naplň lis těstem'; }
    } else if (type === 'poffertjes'){
      if (h?.type === 'poffertjes'){ R.stage = 3; R.target = { key: 'topping' }; R.text = `🍓 Poleva: ${need?.type === 'poffertjes' ? VARIANT_CS[need.v] : 'podle chuti'}`; }
      else if (!K.pan){ R.stage = 0; R.target = { key: 'pan' }; R.text = '🥞 Drž E u pánve a lij těsto do důlků'; }
      else { const q = K.pan.t / (K.pan.side === 'A' ? PAN_A : PAN_B); R.stage = K.pan.side === 'A' ? 1 : 2; R.target = { key: 'pan' }; R.text = q < PERF[0] ? '🥞 Peče se… počkej na zelenou' : K.pan.side === 'A' ? '🥞 Otoč lívanečky!' : '🥞 Sundej lívanečky na tácek!'; }
    } else if (type === 'apfelkrapfen'){
      if (h?.type === 'apfelkrapfen'){ R.stage = 1; R.target = { key: 'sugar' }; R.text = '🧂 Posyp Apfelkrapfen skořicovým cukrem'; }
      else { R.stage = 0; R.target = { key: 'krapfen' }; R.text = K.krapfen < 3 ? '🍩 Vitrína je prázdná – požádej tátu o doplnění' : '🍩 Vezmi 3 Apfelkrapfen z vitríny'; }
    } else { R.stage = 0; R.target = { key: 'kakao' }; R.text = '☕ Drž E a natoč čokoládu po okraj'; }
    return R;
  }
  renderObjective(p){
    const title = p.cust ? `${FLAGS[p.cust.lang]} ${p.cust.name}: ${p.need ? MENU[p.need.type].icon + ' ' + itemLabel(p.need) : ''}` : (p.type ? RECIPES[p.type].icon + ' ' + RECIPES[p.type].name : '🎄 Připrav se');
    const steps = p.type && this.settings.hints ? RECIPES[p.type].steps : [];
    const stage = p.stage === 99 ? steps.length - 1 : p.stage;
    const sig = title + p.text + stage + steps.length;
    if (sig === this._objSig) return; this._objSig = sig;
    $('objTitle').textContent = title; $('hintTxt').textContent = p.text || '';
    $('objSteps').innerHTML = steps.map((s, i) => `<li class="${i < stage ? 'done' : i === stage ? 'now' : ''}">${s}</li>`).join('');
  }
  targetPos(tg){
    if (!tg) return null;
    if (tg.cust){ const p = tg.cust.char.group.position; return new THREE.Vector3(p.x, 2.25, p.z); }
    const s = this.stall.stations[tg.key]; if (!s) return null;
    return new THREE.Vector3(s.x, s.obj.position.y + .8, s.z);
  }
  // walk to a station / customer (click or tap in the world)
  walkToStation(k){
    const s = this.stall.stations[k]; if (!s || !this.running || !STATIONS[k] || this.crankOn) return;
    this.player.goTo(new THREE.Vector3(s.x, 0, s.stand.z), s.z < 0 ? Math.PI : 0, () => { const e = this.player.eye(), dz = Math.hypot(s.x - e.x, s.z - e.z) || 1; this.player.camPitch = Math.max(.1, Math.atan2(e.y - (s.obj.position.y + .8), dz)); });
  }
  walkToCustomer(c){
    const p = c.char.group.position;
    if (insideStall(this.player.pos)) this.player.goTo(new THREE.Vector3(p.x, 0, .5), 0);
    else this.player.goTo(new THREE.Vector3(p.x, 0, p.z + 1.1), Math.PI);
  }

  // ---------- customers ----------
  // pick one of the people strolling around the square and turn them into a customer
  claimPed(){
    const peds = (this.app.peds || []).filter(p => !p.claimed && p.c.group.visible);
    if (!peds.length) return null;
    const P = this.player.pos; let best = null, bd = 1e9;
    for (const p of peds){ const d = p.c.group.position.distanceTo(P); if (d > 6 && d < bd){ bd = d; best = p; } }   // somebody who has to walk over
    return best || pick(peds);
  }
  spawnCustomer(special){
    const busy = this.customers.filter(c => c.state !== 'leaving').length; if (!special && busy >= 2) return;
    if (!special && !this.claimPed()) return;
    const langs = this.settings.langs?.length ? this.settings.langs : ['de', 'pl', 'cs', 'en'];
    let c, ped = null;
    if (special){
      const S = SPECIALS[special];
      const look = randomLook(S.look);
      if (special === 'inspector'){ look.top = { type: 'coat', color: '#3a3a40', color2: '#2a2a2a', brand: null }; look.hat = { type: 'flatcap', color: '#2a2a2a', color2: '#5a5a5a' }; look.glasses = '#1a1a1a'; look.bag = 'tote'; look.scarf = '#8a8a8a'; }
      if (special === 'schulze'){ look.hat = { type: 'flatcap' }; look.top = { type: 'wool', color: '#4a3a2a', color2: '#3a2a1a', brand: null }; look.glasses = '#6a4a2a'; look.mustache = true; }
      if (special === 'influencer'){ look.hair = { style: 'ponytail', color: '#e8a0c0' }; look.top = { type: 'puffer', color: '#ff6a9a', color2: '#ffffff', brand: 'drip' }; look.hat = { type: 'earmuffs', color: '#ffffff', color2: '#ff6a9a' }; }
      if (special === 'mama'){ look.hair = { style: 'bob', color: '#a83a2a' }; look.top = { type: 'parka', color: '#5a3a2a', color2: '#e8dcc8', brand: null, fur: true, hood: true }; look.hat = { type: 'none' }; look.scarf = '#c8202f'; }
      c = { special, name: S.name, lang: S.lang, persona: S.persona, kind: S.rude ? 'rude' : 'special', patienceF: S.patience, order: S.order.map(o => ({ ...o })), look, reward: S.reward, inspector: S.inspector, introLine: S.intro };
    } else if (Math.random() < RARE_CHANCE){
      const r = pickRare(), look = rareLook(r);
      let order = r.order.split(',').map(s => { const [type, v] = s.split(':'); return { type, v }; });
      if (order.some(o => !this.menu.includes(o.type))) order = [{ type: pick(this.menu), v: null }].map(o => ({ type: o.type, v: pick(MENU[o.type].variants) }));
      const fits = order.every((o, i) => r.order.split(',')[i]?.startsWith(o.type + ':' + o.v));
      c = { name: r.name, lang: r.lang, persona: r.persona, kind: 'friendly', patienceF: 1.4, order, look, rare: r, introLine: fits ? [r.lang, r.intro[0], r.intro[1]] : null };
      this.app.toast(`✨ ${RARITY[r.rarity].cs} zákazník: ${r.emoji} ${r.name}!`, 'gold');
    } else {
      ped = this.claimPed();
      const lang = pick(langs); const look = ped ? ped.c.look : randomLook(); const [kind, persona, pf] = pick(PERSONAS);
      const nm = pick(NAMES[lang][look.female ? 'f' : 'm']);
      const n = (this.day === this.app.days[0] || Math.random() < .75) ? 1 : 2;
      const order = []; for (let i = 0; i < n; i++){ const t = pick(this.menu); order.push({ type: t, v: pick(MENU[t].variants) }); }
      c = { name: nm, lang, persona, kind, patienceF: pf, order, look };
    }
    let ch;
    if (ped){ ch = ped.c; ped.claimed = true; c.ped = ped; ped.clear = 0; ch.holding = false; ch.hand.clear(); }
    else { ch = new Character(c.look, { name: c.name }); ch.shadows(this.app.settings.quality !== 'low'); const [sx, sz] = spawnPoint(); ch.group.position.set(sx, 0, sz); this.scene.add(ch.group); }
    ch.isCustomer = true; c.char = ch;
    c.state = 'walkin'; c.got = c.order.map(() => false); c.moodScore = c.kind === 'rude' ? -1 : 1; c.seed = Math.floor(Math.random() * 99);
    // nobody is in a hurry: patience is measured in many minutes and never makes anyone storm off
    c.patienceMax = 700 * c.patienceF; c.patience = c.patienceMax;
    c.qualities = []; c.id = Math.random().toString(36).slice(2); this.spawned++;
    c.voice = { female: c.look.female, seed: c.seed, pitch: c.look.age === 'senior' ? .85 : c.look.age === 'teen' ? 1.2 : c.look.age === 'child' ? 1.35 : (c.look.female ? 1.1 : .92) + rand(-.05, .05), rate: c.kind === 'drunk' ? .85 : 1.02 };
    this.customers.push(c); this.assign();
  }
  assign(){
    const taken = new Set(this.customers.filter(c => c.spot != null).map(c => c.spot));
    let q = 0;
    for (const c of this.customers){
      if (c.state === 'leaving' || c.spot != null) continue;
      const free = [0, 1].find(i => !taken.has(i));
      if (free != null){ c.spot = free; taken.add(free); c.target = SPOTS[free].clone(); if (c.state === 'queue') c.state = 'walkin'; }
      else { c.target = new THREE.Vector3(q % 2 ? 1 : -1, 0, 3.9 + Math.floor(q / 2) * .9); q++; }
    }
  }
  async arrive(c){
    c.state = 'order'; c.char.walk = 0; c.char.group.rotation.y = Math.PI; this.renderOrders();
    c.char.lookTarget = new THREE.Vector3(c.char.group.position.x, 1.6, 0);
    let say, tr;
    if (c.introLine){ [, say, tr] = c.introLine; }
    else { const l = line('order', c.lang, { items: c.order }); say = l.text; tr = l.tr; }
    if (aiReady(this.settings) && !c.introLine){
      try { const r = await Promise.race([aiOrderLine(this.settings, c), new Promise((_, rej) => setTimeout(() => rej('timeout'), 7000))]); say = r.say; tr = c.lang === 'cs' ? null : r.cs; }
      catch (e){ console.warn('AI order line failed', e); c.aiHistory = []; }
    }
    if (c.state === 'leaving') return;
    this.customerSay(c, say, tr);
    c.state = 'wait'; this.renderOrders(); Audio.play('bell');
    if (c.kind === 'indecisive') c.changeAt = c.patienceMax * .85;
    if (c.kind === 'rude' || c.kind === 'haggler') c.rudeAt = c.patienceMax * (.7 - Math.random() * .2);
    else if (!c.special && Math.random() < .12){ c.haggle = true; setTimeout(() => { if (c.state === 'wait'){ const l = line('haggle', c.lang); this.customerSay(c, l.text, l.tr); c.char.setEmote('think', 1.5); } }, 2500); }
  }
  customerSay(c, text, tr, cls){
    c.char.say(Math.min(6, 1 + text.length / 14)); this.app.sub(c.name, c.lang, text, tr, cls);
    if (this.chatWith === c) this.chatLog(text, tr, false);
    TTS.speak(text, c.lang, c.voice);
  }
  findServe(c){
    const src = [['held', -1, this.held], ...this.slots.map((s, i) => ['slot', i, s])];
    for (const s of src) for (let i = 0; i < c.order.length; i++) if (!c.got[i] && matches(s[2], c.order[i])) return [s, i];
    return null;
  }
  serve(c){
    if (c.state !== 'wait') return;
    const P = this.player.pos, cp = c.char.group.position;
    const near = Math.hypot(P.x - cp.x, P.z - cp.z) < 3.1;
    if (!near){ this.app.toast('Dojdi k pultu k zákazníkovi 🚶', 'gold'); this.walkToCustomer(c); return; }
    const found = this.findServe(c);
    if (!found){
      if (!this.held) return this.app.toast('Nemáš nic hotového k podání', 'bad');
      if (!complete(this.held)) return this.app.toast('Ještě to není hotové – koukni na úkol vlevo', 'bad');
      return this.app.toast('Tohle si neobjednal/a! Mrkni na lístek vpravo', 'bad');
    }
    const [s, i] = found; const item = this.takeFrom(s); c.got[i] = true; c.qualities.push(qScore(item.q) * (item.size ?? 1));
    const m = itemMesh(item); m.scale.setScalar(1.5); m.position.set(0, -.05, .06); c.char.hand.add(m); c.char.holding = true;
    Audio.play('click'); this.hotak.setEmote('happy', .6);
    if (c.got.every(Boolean)) this.startCheckout(c); else this.renderOrders();
  }
  takeFrom(s){ let it; if (s[0] === 'held'){ it = this.held; this.held = null; this.renderHeld(); } else { it = this.slots[s[1]]; this.slots[s[1]] = null; this.syncSlotMeshes(); } return it; }
  // ---------- cash register / POS ----------
  startCheckout(c){
    c.state = 'topay'; c.patience = c.patienceMax;
    const price = c.order.reduce((a, o) => a + itemPrice(o), 0) - (c.discount || 0); c.price = Math.max(0, Math.round(price * 100) / 100);
    c.card = Math.random() < .3 && !c.special;
    const notes = [5, 10, 20, 50]; let t = notes.find(n => n >= c.price) || 100; if (Math.random() < .25 && notes.indexOf(t) < 3 && t < 50) t = notes[notes.indexOf(t) + 1];
    if (Math.random() < .2) t = Math.ceil(c.price);                           // pays almost exact with coins
    c.tendered = c.card ? c.price : t; c.keep = !c.card && c.tendered - c.price > 0 && c.tendered - c.price <= 2.5 && Math.random() < .12;
    c.crush = !c.special && c.kind !== 'rude' && c.look.age !== 'child' && c.look.age !== 'senior' && Math.random() < (c.rare && c.rare.cat !== 'furry' ? .45 : c.rare ? .2 : .07);
    c.insta = c.crush || (!c.special && c.kind !== 'rude' && Math.random() < .3); c.instaDone = false; c.posTip = 0;
    const l = line('thanks', c.lang); this.customerSay(c, l.text, l.tr); c.char.setEmote('happy', 1.2);
    this.renderOrders(); this.app.toast(`💶 ${c.name} chce platit – ke kase!`, 'gold'); Audio.play('bell');
  }
  posCustomer(){ return this.posC && this.customers.includes(this.posC) ? this.posC : null; }
  openPOS(c){
    c = c || this.customers.find(x => x.state === 'topay'); if (!c || c.state !== 'topay') return this.app.toast('Nikdo zatím neplatí', 'gold');
    this.posC = c; this.tray = []; this.app.uiOpen?.(); $('pos').classList.remove('hidden'); this.player.locked = true; this.posMsg('');
    if (c.insta && !c.instaDone){ const q = (c.crush ? CRUSH_ASK : INSTA_ASK)[c.lang] || INSTA_ASK.en; const [t, tr] = pick(q); this.customerSay(c, t, tr); c.char.setEmote(c.crush ? 'think' : 'happy', 2); }
    $('posInstaQ').textContent = c.crush ? `💌 ${c.name} chce tvůj osobní Instagram (líbíš se ${c.look.female ? 'jí' : 'mu'})` : '📸 „Máte Instagram?“';
    $('posGive').textContent = c.crush ? '💌 Dát svůj IG @hotak.kaz' : '📸 Dát @u_hotaka';
    this.renderPOS();
  }
  closePOS(){ if (!this.posC) return; this.posC = null; $('pos').classList.add('hidden'); this.player.locked = false; this.app.uiClose?.(); }
  posMsg(t, cls = ''){ const m = $('posMsg'); m.textContent = t; m.className = cls; }
  posAdd(v){ this.tray.push(v); Audio.play('click'); this.renderPOS(); }
  trayTotal(){ return this.tray.reduce((a, b) => a + Math.round(b * 100), 0) / 100; }
  renderPOS(){
    const c = this.posC; if (!c) return;
    const due = Math.round((c.tendered - c.price) * 100) / 100, f = v => v.toFixed(2).replace('.', ',') + ' €', badge = c.look.female ? '👧' : '👦';
    $('posWho').textContent = `${badge} ${FLAGS[c.lang]} ${c.name}`;
    $('posItems').innerHTML = c.order.map(o => `<div><span>${MENU[o.type].icon} ${itemLabel(o).replace(/<[^>]+>/g, '')}</span><b>${f(itemPrice(o))}</b></div>`).join('') + (c.discount ? `<div><span>Sleva</span><b>−${f(c.discount)}</b></div>` : '');
    $('posTotal').textContent = f(c.price);
    $('posPaid').innerHTML = c.card ? '💳 Platí <b>kartou</b>' : `💶 Zákazník dal <b>${f(c.tendered)}</b>` + (c.keep ? ' <i>„Stimmt so / zbytek nech“</i>' : '');
    const need = !c.card && !c.keep && due > 0;
    $('posChange').style.display = need ? '' : 'none'; $('posTrayRow').style.display = need ? '' : 'none';
    $('posDue').textContent = this.settings.hints ? f(due) : '? €';
    $('posTray').innerHTML = this.tray.length ? this.tray.map(v => `<i class="${v >= 5 ? 'note' : 'coin'}">${v >= 1 ? v : Math.round(v * 100) + 'c'}</i>`).join('') : '<em>klikni na mince a bankovky</em>';
    $('posGiven').textContent = f(this.trayTotal());
    $('posInsta').style.display = c.insta && !c.instaDone ? '' : 'none';
    $('posCfm').textContent = c.card ? '💳 Přijmout platbu' : c.keep ? '✔ Nechat si zbytek' : due > 0 ? '✔ Vrátit drobné' : '✔ Hotovo';
    $('posScreen').textContent = f(c.price);
    this.stall.setPosText?.(f(c.price));
  }
  posInsta(give){
    const c = this.posC; if (!c || c.instaDone) return; c.instaDone = true; this.stats.followers = (this.stats.followers || 0) + (give ? 1 : 0);
    if (c.crush){
      if (give){ this.hotakSay('Jasně, jsem @hotak.kaz 😉', 'Jasně, jsem @hotak.kaz 😉', 'cs'); c.moodScore += 2; c.posTip = 1; c.char.setEmote('happy', 3); const l = CRUSH_OK[c.lang] || CRUSH_OK.en; setTimeout(() => this.customerSay(c, l[0], l[1]), 900);
        const S = this.app.save || (this.app.save = {}); (S.contacts || (S.contacts = [])).push({ name: c.name, female: c.look.female, rare: c.rare?.id || null, t: Date.now() }); this.stats.contacts = (this.stats.contacts || 0) + 1; this.app.toast(`💌 Nový kontakt: ${c.name}! (${S.contacts.length} celkem)`, 'gold'); this.app.persist?.();
        if (Math.random() < .5) setTimeout(() => this.dawidSay(pick([['Oho, synku, kto to był?!', 'Oho, synku, kdo to byl?!'], ['Hehe, mój syn – casanova!', 'Hehe, můj syn – casanova!']])), 2200); }
      else { this.hotakSay('Promiň, nedávám, ale díky! 🙂', 'Promiň, nedávám, ale díky! 🙂', 'cs'); const l = CRUSH_NO[c.lang] || CRUSH_NO.en; setTimeout(() => this.customerSay(c, l[0], l[1]), 900); c.char.setEmote('shock', 1.2); }
      this.renderPOS(); this.updateHud(); return;
    }
    if (give){ this.hotakSay('@u_hotaka – najdeš nás tam! 📸', 'Jsme na @u_hotaka – najdeš nás tam! 📸', 'cs'); c.moodScore += 1; c.posTip = Math.random() < .6 ? .5 : 0; c.char.setEmote('happy', 2.5); const l = INSTA_OK[c.lang] || INSTA_OK.en; setTimeout(() => this.customerSay(c, l[0], l[1]), 900); this.app.toast('+1 follower 📸', 'good'); }
    else { this.hotakSay('Sorry, nedávám. 🙂', 'Promiň, neprozrazuju. 🙂', 'cs'); const l = INSTA_NO[c.lang] || INSTA_NO.en; setTimeout(() => this.customerSay(c, l[0], l[1]), 900); this.app.toast('Odmítnuto – v klidu 🙂'); }
    this.renderPOS(); this.updateHud();
  }
  posConfirm(){
    const c = this.posC; if (!c) return;
    if (c.insta && !c.instaDone) return this.posMsg('📸 Nejdřív odpověz na Instagram', 'bad');
    const due = Math.round((c.tendered - c.price) * 100), given = Math.round(this.trayTotal() * 100); let tip = c.posTip || 0, loss = 0;
    if (c.card || c.keep || due <= 0){ if (c.keep) tip += due / 100; }
    else if (given < due){ this.posMsg(`Chybí ještě ${((due - given) / 100).toFixed(2).replace('.', ',')} €`, 'bad'); const l = line('wait', c.lang); this.customerSay(c, l.text, l.tr); return; }
    else if (given > due){ loss = (given - due) / 100; this.posMsg(`Vrátil jsi o ${loss.toFixed(2).replace('.', ',')} € víc!`, 'bad'); }
    else tip += Math.random() < .5 ? .5 : 0;
    const l = line(loss ? 'thanks' : 'great', c.lang); const posC = c;
    this.closePOS(); Audio.play('cash'); c.perfectChange = !loss && given === due;
    this.settle(posC, { tip, loss });
  }
  settle(c, adj = {}){
    const q = c.qualities.reduce((a, b) => a + b, 0) / c.qualities.length;
    const price = c.order.reduce((a, o) => a + itemPrice(o), 0);
    const wait = c.patience / c.patienceMax;
    let tip = adj.tip || 0;
    if (q > .8 && wait > .35) tip += Math.round((.5 + Math.random() * 1.5 + (c.moodScore > 1 ? 1 : 0)) * 2) / 2;
    if (c.kind === 'haggler' && !c.discount) tip = 0;
    if (c.discount == null) c.discount = 0;
    let total = price + tip - (c.discount || 0) - (adj.loss || 0);
    if (c.special && c.reward && q > .7){ total += c.reward; this.app.toast(`Bonus +€${c.reward}`, 'gold'); }
    if (c.inspector){ if (q > .8){ this.app.toast('Inspekce: VÝBORNĚ ✓', 'good'); this.rep = Math.min(100, this.rep + 10); } else { this.app.toast('Inspekce: pokuta −€30', 'bad'); total = -30; this.rep -= 8; } }
    if (c.special === 'mama'){ total = 0; this.app.toast('Mamince zadarmo ❤', 'gold'); }
    if (c.rare) this.collect(c.rare);
    this.money += total; this.dayMoney += total; this.stats.served++; this.stats.tips += tip; if (q > .9) this.stats.perfect++;
    this.rep = Math.max(0, Math.min(100, this.rep + (q > .9 ? 2 : q < .4 ? -3 : 1) + (c.moodScore < -2 ? -2 : 0)));
    const l = line(q > .85 ? 'great' : q < .45 ? 'bad' : 'thanks', c.lang); this.customerSay(c, l.text, l.tr, q < .45 ? 'angry' : '');
    c.char.setEmote(q < .45 ? 'angry' : 'happy', 2.5);
    this.app.toast(`+€${total.toFixed(2).replace('.', ',')}${tip ? ` (dýško €${tip})` : ''}`, total >= 0 ? 'good' : 'bad');
    Audio.play('cash'); if (this.settings.vibe) navigator.vibrate?.([20, 40, 20]);
    if (Math.random() < .25) this.dawidSay(pick(DAWID.money));
    this.dawid.setEmote('happy', 1.5);
    c.state = 'paid'; this.renderOrders();
    setTimeout(() => { c.state = 'wait'; this.leave(c); }, 900); this.updateHud(); this.app.persist();
  }
  leave(c, angry){
    if (c.state === 'leaving') return;
    c.state = 'leaving'; c.spot = null; c.char.lookTarget = null;
    if (c.ped){ c.gone = true; this.releasePed(c); }
    else { const [sx, sz] = spawnPoint(); c.target = new THREE.Vector3(sx, 0, sz); }
    if (angry){ this.stats.lost++; }
    if (this.chatWith === c) setTimeout(() => this.closeChat(), 1500);
    this.spawnT = rand(9, 16);
    this.assign(); this.renderOrders(); this.updateHud();
  }
  updateHud(){
    const st = this.stats;
    $('hMoney').textContent = (this.mode === 'story' ? this.dayMoney : this.money).toFixed(2).replace('.', ',');
    if (this.mode === 'story'){
      $('hProg').innerHTML = `👥 Zákazníci <b>${Math.min(st.served, this.quota)}/${this.quota}</b>` + (this.chatQuota ? ` &nbsp; 💬 Popovídáno <b>${Math.min(st.chats, this.chatQuota)}/${this.chatQuota}</b>` : '');
      $('hGoalBar').style.width = Math.min(100, st.served / this.quota * 100) + '%';
    } else { $('hProg').innerHTML = '👥 Obslouženo <b>' + st.served + '</b>'; $('hGoalBar').style.width = '100%'; }
  }
  dawidSay([pl, cs]){ if (!this.dawid) return; this.dawid.say(2.5); this.app.sub('Dawid', 'pl', pl, cs); TTS.speak(pl, 'pl', { female: false, seed: 1, pitch: .8, rate: .95 }); }
  hotakSay(text, tr, lang = 'pl', cls){ this.hotak.say(2); this.app.sub('Hoťák', lang, text, tr, 'me ' + (cls || '')); TTS.speak(text, lang, { female: false, seed: 2, pitch: 1.05 }); }

  // ---------- order tickets ----------
  renderOrders(){
    const box = $('orders'); box.innerHTML = '';
    for (const c of this.customers.filter(c => c.state === 'wait' || c.state === 'order' || c.state === 'topay')){
      const d = document.createElement('div'); d.className = 'order' + (c.special || c.rare ? ' special' : ''); d.dataset.id = c.id;
      d.innerHTML = `<div class="who"><span>${FLAGS[c.lang]} ${esc(c.name)}</span><span>${c.rare ? c.rare.emoji : c.kind === 'rude' ? '😠' : c.special ? '⭐' : ''}</span></div>` +
        c.order.map((o, i) => `<div class="item${c.got[i] ? ' got' : ''}">${MENU[o.type].icon} ${itemLabel(o)}</div>`).join('') +
        `<div class="pat"><i></i></div>` + (c.state === 'wait' ? '<div class="obtns"><button class="serve">✋ Podat</button><button class="talk">💬</button></div>' : c.state === 'topay' ? '<div class="obtns"><button class="serve pay">💶 Zaplatit</button><button class="talk">💬</button></div>' : '<div class="ordering">objednává…</div>');
      d.querySelector('.serve')?.addEventListener('click', e => { e.stopPropagation(); c.state === 'topay' ? this.openPOS(c) : this.serve(c); });
      d.querySelector('.talk')?.addEventListener('click', e => { e.stopPropagation(); this.openChat(c); });
      box.appendChild(d);
    }
    this.updateOrderBars();
  }
  updateOrderBars(){
    for (const d of $('orders').children){
      const c = this.customers.find(c => c.id === d.dataset.id); if (!c) continue;
      const p = Math.max(0, c.patience / c.patienceMax), i = d.querySelector('.pat i');
      i.style.width = (p * 100) + '%'; i.style.background = p < .3 ? '#e84a4a' : p < .6 ? '#f0b030' : '#3cc878';
      d.classList.toggle('angry', p < .3); d.classList.toggle('ready', c.state === 'wait' && !!this.findServe(c));
    }
  }

  // ---------- chat ----------
  openChat(c){
    if (!c || c.state === 'leaving' || c.state === 'walkin') return;
    this.chatWith = c; c.chatted = true; this.app.uiOpen?.(); $('chat').classList.remove('hidden'); $('chatWho').textContent = `${FLAGS[c.lang]} ${c.name}`;
    $('chatLog').innerHTML = ''; this.chatLog(`Objednávka: ${c.order.map(itemLabel).join(' + ')}`, null, false, true);
    c.char.setEmote('wave', 1.2);
    if (!this.app.isTouch) setTimeout(() => $('chatInput').focus(), 50);
  }
  closeChat(){ const was = this.chatWith; this.chatWith = null; $('chat').classList.add('hidden'); $('chatInput').blur(); if (was) this.app.uiClose?.(); }
  chatLog(text, tr, me, sys){ const d = document.createElement('div'); d.className = 'm' + (me ? ' me' : '') + (sys ? ' typing' : ''); d.textContent = text; if (tr){ const i = document.createElement('i'); i.textContent = tr; d.appendChild(i); } $('chatLog').appendChild(d); $('chatLog').scrollTop = 1e6; return d; }
  quick(q){ const c = this.chatWith; if (!c) return; const [t, tr] = pick(PLAYER[q]); this.playerSay(t, tr, q === 'insult'); }
  async playerSay(text, tr, isInsult){
    const c = this.chatWith; if (!c) return;
    const lang = /[ąęłńśźż]|dla|proszę|co /i.test(text) ? 'pl' : /[äöüß]|möchten|was |die |der /i.test(text) ? 'de' : /[ěščřžýáíéůú]/i.test(text) ? 'cs' : /\b(the|you|what|can|hello|hi)\b/i.test(text) ? 'en' : 'pl';
    this.chatLog(text, tr, true); this.hotakSay(text, tr, lang, isInsult ? 'angry' : '');
    isInsult = isInsult || INSULT_WORDS.test(text);
    if (isInsult){ this.stats.insults++; this.hotak.setEmote('angry', 1.5); }
    if (aiReady(this.settings)){
      const typing = this.chatLog('…', null, false, true);
      try {
        const r = await aiReply(this.settings, c, text); typing.remove();
        c.moodScore += r.mood; if (r.mood < -1) c.char.setEmote('angry'); else if (r.mood > 1) c.char.setEmote('happy');
        this.customerSay(c, r.say, c.lang === 'cs' ? null : r.cs, r.mood < -1 ? 'angry' : '');
        if (r.change_order){ const [t, v] = r.change_order.split(':'); if (MENU[t] && this.menu.includes(t)){ const i = c.got.findIndex(g => !g); if (i >= 0){ c.order[i] = { type: t, v: MENU[t].variants.includes(v) ? v : MENU[t].variants[0] }; this.renderOrders(); this.app.toast('Změna objednávky!', 'gold'); } } }
        if (isInsult) this.afterInsult(c, r.leave); else if (r.leave) this.leaveAngry(c);
        return;
      } catch (e){ typing.remove(); console.warn('AI failed', e); if (this.settings.aiProvider !== 'auto') this.chatLog('(AI nedostupná – offline mozek)', null, false, true); if (c.aiHistory?.length && c.aiHistory.at(-1).role === 'user') c.aiHistory.pop(); }
    }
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
      } else if (offlineReply(c.lang, text)){
        const r = offlineReply(c.lang, text); this.customerSay(c, r.text, r.tr); c.moodScore += .6; if (r.k === 'compliment' || r.k === 'love') c.char.setEmote('happy', 2); c.patience = Math.min(c.patienceMax, c.patience + 6);
      } else {
        const l = line(Math.random() < .7 ? 'small' : 'greet', c.lang); this.customerSay(c, l.text, l.tr); c.moodScore += .5; c.patience = Math.min(c.patienceMax, c.patience + 6);
      }
    }, 600 + Math.random() * 500);
  }
  afterInsult(c, leaves){
    const deserved = c.kind === 'rude' || c.kind === 'haggler' || c.moodScore < -1;
    if (deserved){ this.rep = Math.min(100, this.rep + 1); if (Math.random() < .6) setTimeout(() => this.dawidSay(pick(DAWID.insult_ok)), 1800); c.moodScore += 1; c.kind = 'friendly'; }
    else { this.rep = Math.max(0, this.rep - 6); setTimeout(() => this.dawidSay(pick(DAWID.insult_bad)), 1800); c.moodScore -= 3; }
    if (leaves && !deserved) setTimeout(() => this.leaveAngry(c, true), 1200);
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
    this.app.tables?.update(dt, this);
    const K = this.k, st = this.stall.stations;
    if (K.busy > 0){ K.busy -= dt; if (K.busy <= 0){ K.busy = 0; this.player.working = false; this.player.locked = false; const f = this.busyFn; this.busyFn = null; f && f(); this._sig = ''; } }
    // press: the lever is cranked by the player
    const pan_ = st.press.obj.userData.anim, rack = pan_.rack;
    if (this.crankOn && this.crankMode === 'screw') this.player.arm.crank = this.crankAng;
    if (this.crankOn && this.crankMode !== 'screw'){
      if (K.fryer) this.endCrank();
      this.player.arm.crank = this.crankAng;
      pan_.crank.rotation.x = this.crankAng;
      const tgt = .66 - Math.min(1.1, this.crankProg) * .2; rack.position.y += (tgt - rack.position.y) * Math.min(1, dt * 12);
      if (this.crankProg >= 1.1) this.crankCut();
    } else rack.position.y += (.66 - rack.position.y) * .1;
    if (this.hold){
      const h = this.hold, rate = h.kind === 'pan' ? .55 : .5; h.q += dt * rate;
      if (h.kind === 'pan'){ const pa2 = st.pan.obj.userData.anim; pa2.balls.visible = true; pa2.balls.count = Math.max(1, Math.ceil(35 * Math.min(1, h.q / .9))); }
      if (h.q >= 1.25) this.releaseHold();
    }
    this.stall.updateDoor?.(dt);
    { // door: auto-open while the player's path uses the doorway, auto-close shortly after
      const P = this.player.pos, d = this.stall.door, near = Math.abs(P.z) < 1.1 && P.x < -2.2 && P.x > -4.6;
      if (this.player.path && near && !d.open) d.open = true;
      if (d.open && !near){ d.away = (d.away || 0) + dt; if (d.away > 3) { d.open = false; d.away = 0; } } else d.away = 0;
    }
    if (K.jam > 0){ K.jam -= dt; if (K.jam <= 0){ this.dawidSay(['Naprawione! Niemiecka jakość, haha!', 'Opraveno! Německá kvalita, haha!']); this.dawid.goal = this.dawid.home.clone(); this.dawid.working = false; } }
    // fryer
    const fa = st.fryer.obj.userData.anim;
    if (K.fryer){ K.fryer.t += dt; const q = K.fryer.t / FRY_TIME; fa.spiral.visible = true; fa.bub.visible = true;
      const c = new THREE.Color('#f4dca0'); if (q < 1) c.lerp(new THREE.Color('#d8902e'), q); else c.set('#d8902e').lerp(new THREE.Color('#2a1404'), Math.min(1, (q - 1) / .5)); fa.dough.color.copy(c);
      if ((this._bubT = (this._bubT || 0) + dt) > .08){ this._bubT = 0; const m = new THREE.Matrix4(); for (let i = 0; i < 40; i++){ const a = i * 2.4 + this.time * 3, r = (i % 10) * .022; m.makeTranslation(Math.cos(a) * r, .265 + Math.abs(Math.sin(this.time * 9 + i)) * .006, Math.sin(a) * r * .7); fa.bub.setMatrixAt(i, m); } fa.bub.instanceMatrix.needsUpdate = true; }
      fa.spiral.rotation.y += dt * .3;
      if (q > BURNT && !K.fryer.smoked){ K.fryer.smoked = true; this.app.toast('Churros se pálí! 🔥', 'bad'); }
    } else { fa.spiral.visible = false; fa.bub.visible = false; }
    const pa = st.pan.obj.userData.anim;
    if (K.pan){ K.pan.t += dt; pa.balls.visible = true; const max = K.pan.side === 'A' ? PAN_A : PAN_B; const q = K.pan.t / max;
      const c = new THREE.Color(K.pan.side === 'A' ? '#f2d690' : '#d89a40'); if (K.pan.side === 'B') c.lerp(new THREE.Color(q > 1.2 ? '#4a2208' : '#c8822e'), Math.min(1, q / 1.4)); else c.lerp(new THREE.Color('#f8e0a0'), Math.min(1, q)); pa.balls.material.color.copy(c);
      if (q > BURNT && !K.pan.smoked){ K.pan.smoked = true; this.app.toast('Lívanečky se pálí! 🔥', 'bad'); }
    } else if (!this.hold) pa.balls.visible = false;
    Audio.sizzle(!!K.fryer || !!K.pan);
    // Dawid
    if (this.restocking > 0){ this.restocking -= dt; const d = this.dawid, dp = d.group.position; if (Math.hypot(dp.x - d.goal.x, dp.z - d.goal.z) < .2) d.working = true; if (this.restocking <= 0){ K.krapfen = 12; this.updateKrapfen(); d.working = false; d.goal = d.home.clone(); this._sig = ''; } }
    this.dawidCooking(dt); this.moveDawid(dt);
    // player + interaction target
    this.player.dyn = [{ x: this.dawid.group.position.x, z: this.dawid.group.position.z, r: .26 }];
    for (const c of this.customers) if (c.state !== 'leaving') this.player.dyn.push({ x: c.char.group.position.x, z: c.char.group.position.z, r: .28 });
    this.player.update(dt);
        this.targetT = (this.targetT || 0) - dt;
    if (this.targetT < 0){ this.targetT = .1; const t = this.findTarget(); if ((t?.key) !== (this.target?.key) || t?.c !== this.target?.c){ this._sig = ''; if (this.hold) this.releaseHold(); if (this.crankOn && t?.key !== this.crankKey) this.endCrank(); } this.target = t; $('cross').classList.toggle('on', !!t); }
    this.renderPrompt();
    // day timer / spawning
    if (this.running){
      this.dayT += dt;
      const active = this.customers.filter(c => c.state !== 'leaving').length;
      const more = this.mode === 'sandbox' || this.spawned < this.quota;
      if (more && active < 2){
        this.spawnT -= dt;
        if (this.spawnT <= 0){ this.spawnT = rand(10, 18); this.spawnCustomer(); }
      }
      if (this.specialsLeft.length && this.stats.served >= this.specialAt * (1 + (2 - this.specialsLeft.length) * .8) && active < 2){
        const s = this.specialsLeft.shift();
        if (s === 'jam'){ K.jam = 20; this.app.toast('Lis se zasekl! ⚙️', 'bad'); this.dawidSay(['Kurde! Maszyna się zacięła! Daj mi chwilę.', 'Sakra! Lis se zasekl! Dej mi chvilku.']); this.dawid.goal = new THREE.Vector3(-2.2, 0, -.35); this.dawid.working = true; }
        else this.spawnCustomer(s);
      }
      if (this.mode === 'story' && !this.ended && this.stats.served >= this.quota && this.stats.chats >= this.chatQuota && !this.customers.some(c => c.state !== 'leaving')){ this.ended = true; this.app.endDay(); }
      this.idleTalk -= dt; if (this.idleTalk < 0){ this.idleTalk = rand(40, 80); if (!this.customers.some(c => c.state === 'wait')) this.dawidSay(pick(DAWID.idle)); else if (this.customers.some(c => c.state === 'wait' && c.patience / c.patienceMax < .35)) this.dawidSay(pick(DAWID.slow)); }
      this.planT = (this.planT || 0) - dt; if (this.planT < 0){ this.planT = .25; this.planCache = this.plan(); this.renderObjective(this.planCache); }
    }
    // guide arrow
    const pt = this.planCache?.target, tp = this.settings.hints ? this.targetPos(pt) : null;
    const onIt = pt && this.target && (pt.key ? this.target.key === pt.key : this.target.c === pt.cust);
    this.arrow.visible = !!tp && !onIt;
    if (tp){ this.arrow.position.set(tp.x, tp.y + Math.abs(Math.sin(this.time * 3.5)) * .12, tp.z); this.arrow.rotation.y = this.time * 2; }
    // customers
    for (const c of this.customers){
      const ch = c.char, p = ch.group.position;
      if (c.target && (c.state === 'walkin' || c.state === 'queue' || c.state === 'leaving')){
        const aim = routeAround(p, c.target), final = aim === c.target;
        const d = aim.clone().sub(p); d.y = 0; const dist = d.length();
        if (dist > .08){
          const steer = d.normalize();
          for (const col of this.app.colliders){ if (col.r){ const ox = p.x - col.x, oz = p.z - col.z, l = Math.hypot(ox, oz); if (l < col.r + .5 && l > 0){ steer.x += ox / l * (col.r + .5 - l) * 2; steer.z += oz / l * (col.r + .5 - l) * 2; } } else if (col.box){ const [x0, x1, z0, z1] = col.box; if (p.x > x0 - .3 && p.x < x1 + .3 && p.z > z0 - .3 && p.z < z1 + .3) steer.z += 2; } }
          for (const o of this.customers) if (o !== c){ const vx = p.x - o.char.group.position.x, vz = p.z - o.char.group.position.z, l = Math.hypot(vx, vz); if (l < .6 && l > 0){ steer.x += vx / l * (.6 - l) * 3; steer.z += vz / l * (.6 - l) * 3; } }
          { const P = this.player.pos, vx = p.x - P.x, vz = p.z - P.z, l = Math.hypot(vx, vz); if (l < .7 && l > 0){ steer.x += vx / l * (.7 - l) * 3; steer.z += vz / l * (.7 - l) * 3; } }
          steer.y = 0; steer.normalize();
          const sp = c.state === 'leaving' ? 1.5 : 1.3;
          p.addScaledVector(steer, Math.min(dist, sp * dt)); ch.walk = Math.min(1, ch.walk + dt * 4);
          const yaw = Math.atan2(steer.x, steer.z); let dy = yaw - ch.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ch.group.rotation.y += dy * Math.min(1, dt * 8);
        } else if (!final){ ch.walk = Math.min(1, ch.walk + dt * 4); p.addScaledVector(d.normalize(), .1);
        } else {
          ch.walk = Math.max(0, ch.walk - dt * 5);
          if (c.state === 'walkin' && c.spot != null) this.arrive(c);
          else if (c.state === 'walkin') c.state = 'queue';
          else if (c.state === 'queue'){ let dy = Math.PI - ch.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ch.group.rotation.y += dy * .1; }
          if (c.state === 'leaving') c.gone = true;
        }
      }
      if (c.state === 'queue' && c.spot != null) c.state = 'walkin';
      if (c.state === 'wait'){
        c.patience -= dt * (this.chatWith === c ? .5 : 1);
        if (c.changeAt && c.patience < c.changeAt){ c.changeAt = 0; const i = c.got.findIndex(g => !g); if (i >= 0){ const t = c.order[i].type; const vs = MENU[t].variants.filter(v => v !== c.order[i].v); if (vs.length){ c.order[i] = { type: t, v: pick(vs) }; const l = line('change', c.lang, { items: [c.order[i]] }); this.customerSay(c, l.text, l.tr); c.char.setEmote('think'); this.renderOrders(); this.app.toast('Změna objednávky!', 'gold'); } } }
        if (c.rudeAt && c.patience < c.rudeAt){ c.rudeAt = 0; if (c.kind === 'haggler') c.haggle = true; const l = line(c.kind === 'haggler' ? 'haggle' : 'rude', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote(c.kind === 'haggler' ? 'think' : 'angry'); }
        if (!c.warned && c.patience < c.patienceMax * .3){ c.warned = true; const l = line('wait', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote('angry', 1.5); }
        if (c.patience <= 0){ c.patience = c.patienceMax * .5; c.warned = false; }
      }
      ch.update(dt);
    }
    const before = this.customers.length;
    this.customers = this.customers.filter(c => { if (c.gone){ if (!c.ped) this.scene.remove(c.char.group); return false; } return true; });
    if (before !== this.customers.length) this.assign();
    this.ordT = (this.ordT || 0) - dt; if (this.ordT < 0){ this.ordT = .4; this.updateOrderBars(); }
    const w = this.target?.kind === 'cust' ? this.target.c : null;
    
    const w2 = this.customers.find(c => c.state === 'wait');
    this.dawid.lookTarget = w2 ? w2.char.group.position.clone().setY(1.6) : null;
  }
  // dad cooks the orders on his own (co-op): picks an unserved order, works at the right station and leaves the dish at the pass
  dawidCooking(dt){
    const d = this.dawid, K = this.k;
    if (!this.dawidCook || this.restocking > 0 || K.jam > 0){ if (this.job){ this.job = null; d.working = false; d.goal = d.home.clone(); } return; }
    if (!this.job){
      this.jobT = (this.jobT || 0) - dt; if (this.jobT > 0) return;
      const free = this.slots.findIndex(x => !x); if (free < 0) return;
      const have = this.slots.filter(Boolean); if (this.held) have.push(this.held);
      let want = null;
      for (const c of this.customers) if (c.state === 'wait') c.order.forEach((o, i) => { if (want || c.got[i]) return; const ix = have.findIndex(x => matches(x, o)); if (ix >= 0) have.splice(ix, 1); else want = o; });
      if (!want || (want.type === 'apfelkrapfen' && K.krapfen < 3)) return;
      const st = { churros: 'fryer', poffertjes: 'pan', apfelkrapfen: 'krapfen', kakao: 'kakao' }[want.type], S = this.stall.stations[st];
      this.job = { o: want, t: 0, dur: { churros: 16, poffertjes: 20, apfelkrapfen: 7, kakao: 9 }[want.type] * (this.k.jam > 0 ? 2 : 1), out: false };
      d.goal = new THREE.Vector3(THREE.MathUtils.clamp(S.x, -2.9, 2.9), 0, -.5);
      if (Math.random() < .5) this.dawidSay(['Robię, robię!', 'Dělám, dělám!']);
      return;
    }
    const j = this.job; j.t += dt;
    const near = Math.hypot(d.group.position.x - d.goal.x, d.group.position.z - d.goal.z) < .25; d.working = near && !j.out;
    if (!j.out && j.t > j.dur * .8){ j.out = true; d.working = false; d.goal = new THREE.Vector3(-1.2, 0, .45); }
    if (j.t >= j.dur){
      const free = this.slots.findIndex(x => !x); if (free < 0) return;
      const o = j.o; if (o.type === 'apfelkrapfen'){ K.krapfen -= 3; this.updateKrapfen(); }
      this.slots[free] = { type: o.type, v: o.v, sugar: true, cone: true, q: (PERF[0] + PERF[1]) / 2 + rand(-.06, .06), size: 1, dad: true }; this.syncSlotMeshes();
      Audio.play('click'); this.app.toast(`👨 Táta dodal na výdej: ${MENU[o.type].icon} ${itemLabel(o).replace(/<[^>]+>/g, '')}`, 'good');
      this.job = null; this.jobT = rand(2, 4); d.working = false; d.goal = d.home.clone(); this._sig = '';
    }
  }
  moveDawid(dt){
    const d = this.dawid, p = d.group.position, g = d.goal;
    const dx = g.x - p.x, dz = g.z - p.z, l = Math.hypot(dx, dz);
    if (l > .05){
      const P = this.player.pos; let sx = dx / l, sz = dz / l; const px = p.x - P.x, pz = p.z - P.z, pl = Math.hypot(px, pz);
      if (pl < .75 && pl > 0){ sx += px / pl * 1.2; sz += pz / pl * 1.2; const n = Math.hypot(sx, sz) || 1; sx /= n; sz /= n; }
      const s = Math.min(l, dt * 1.8); p.x += sx * s; p.z += sz * s; d.walk = Math.min(1, d.walk + dt * 4);
      let dy = Math.atan2(sx, sz) - d.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); d.group.rotation.y += dy * Math.min(1, dt * 8);
      p.z = THREE.MathUtils.clamp(p.z, -.55, .6); p.x = THREE.MathUtils.clamp(p.x, -2.9, 2.95);
    } else {
      d.walk = Math.max(0, d.walk - dt * 5);
      const face = g.z < 0 ? Math.PI : 0; let dy = face - d.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); d.group.rotation.y += dy * Math.min(1, dt * 5);
    }
    d.update(dt);
  }
}
