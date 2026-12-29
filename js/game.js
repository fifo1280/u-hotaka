// Core gameplay v2: walk around, use stations by proximity, customers, orders, hints, chat
import * as THREE from 'three';
import { Till, euro, foodIco, payIco, flagIco } from './till.js';
import { Character, randomLook } from './characters.js';
import { MENU, NAMES, FLAGS, itemPrice, itemLabel, line, PLAYER, DAWID, pick, VARIANT_CS, offlineReply, EXTRA, HOTAK, forGender } from './dialogue.js';
import { paperCone } from './stall.js';
import { PAN_HOLES } from './equipment.js';
import { Audio } from './audio.js';
import { FX } from './fx.js';
import { aiReply, aiOrderLine, aiReady } from './ai.js';
import { SPECIALS } from './story.js';
import { DadTalk } from './dad.js';
import * as T from './textures.js';
import { GOODS } from './world2.js';
import { noEmo, touchText } from './text.js';
import { RARES, RARE_CHANCE, pickRare, rareLook, RARITY } from './rares.js';
import { insideStall } from './player.js';
import { Term3D } from './term3d.js';
import { makeReview, addReview, bump, avg, starsHTML } from './progress.js';

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const FRY_TIME = 16, PAN_A = 7, PAN_B = 6;
const PERF = [.8, 1.12], BURNT = 1.35, RAW = .65;
export const STATIONS = {
  press: { e: '🔧', n: 'Lis na churros' }, fryer: { e: '🍳', n: 'Fritéza' }, sugar: { e: '🧂', n: 'Cukr se skořicí' },
  cone: { e: '🍦', n: 'Kornoutky a dipy' }, pan: { e: '🥞', n: 'Pánev na lívanečky' }, topping: { e: '🍓', n: 'Polevy' },
  krapfen: { e: '🍩', n: 'Vitrína Apfelkrapfen' }, kakao: { e: '☕', n: 'Horká čokoláda' }, pass: { e: '🧺', n: 'Pult – zákazníci si berou sami' }, door: { e: '🚪', n: 'Dveře stánku' }, register: { e: '💶', n: 'Pokladna' },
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
const PAY_SPOT = (i) => new THREE.Vector3(2.45 + (i % 2) * .15, 0, 2.35 + i * .8);   // line at the till
const SPOTS = [new THREE.Vector3(-1.5, 0, 2.4), new THREE.Vector3(1.5, 0, 2.4)];
const SPAWNS = [[-15, 6], [15, 6], [-6, 19], [7, 20], [16, -2], [-16, -2], [0, 20]];
const spawnPoint = () => pick(SPAWNS);
// ---- payment wallets & bank cards (bank names only, own colours, no logos) ----
// [name, gradient a, gradient b, text colour]
const BANKS = {
  cs: [['Air Bank', '#7cc242', '#2f8f3a'], ['Česká spořitelna', '#2870ed', '#0b3aa6'], ['ČSOB', '#1c2f6e', '#0a1640'], ['Komerční banka', '#e3262f', '#1a1a1a'], ['Fio banka', '#1d6fb8', '#0f9ad6'], ['Raiffeisenbank', '#ffe600', '#e8c800', '#1a1a1a'], ['MONETA', '#5b2a86', '#e8462a'], ['Revolut', '#1a1d29', '#3d4466'], ['UniCredit', '#e2001a', '#8a0010'], ['mBank', '#1a1a1a', '#e20f18']],
  de: [['Sparkasse', '#ff0000', '#b30000'], ['Deutsche Bank', '#0018a8', '#000c5a'], ['Commerzbank', '#ffd700', '#00414b', '#00262b'], ['N26', '#36a18b', '#1b5f52'], ['Volksbank', '#0066b3', '#f39200'], ['ING', '#ff6200', '#d94e00'], ['DKB', '#148dea', '#0a4f8a'], ['Revolut', '#1a1d29', '#3d4466']],
  pl: [['PKO BP', '#003574', '#001d40'], ['mBank', '#1a1a1a', '#e20f18'], ['Santander', '#ec0000', '#9a0000'], ['ING', '#ff6200', '#d94e00'], ['Pekao', '#d4001a', '#600010'], ['Revolut', '#1a1d29', '#3d4466']],
  en: [['Monzo', '#ff5a4f', '#14233c'], ['Barclays', '#00aeef', '#00395d'], ['HSBC', '#f4f4f4', '#d9d9d9', '#db0011'], ['Lloyds', '#11b67a', '#024731'], ['Starling', '#6935d3', '#3b1d80'], ['Revolut', '#1a1d29', '#3d4466'], ['Wise', '#9fe870', '#163300', '#163300']]
};
const NETS = ['VISA', 'VISA', 'Mastercard', 'Mastercard', 'Maestro', 'AMEX'];
// a customer's way to pay: phone wallet (Apple Pay / Google Pay) or a physical card of a local (sometimes foreign) bank
function payMethod(c){
  const r = Math.random(), lang = BANKS[c.lang] ? c.lang : 'cs';
  const pool = Math.random() < .2 ? pick(Object.values(BANKS)) : BANKS[lang];
  const [bank, a, b, ink] = pick(pool), net = bank === 'Revolut' || bank === 'Wise' || bank === 'N26' || bank === 'Monzo' ? pick(['VISA', 'Mastercard']) : pick(NETS);
  const num = String(1000 + Math.floor(Math.random() * 9000));
  if (r < .68) return { kind: 'phone', os: Math.random() < .55 ? 'ios' : 'android', bank, a, b, ink: ink || '#fff', net, num };
  return { kind: 'card', bank, a, b, ink: ink || '#fff', net, num };
}
const netHTML = n => n === 'Mastercard' ? '<span class="mc"><i></i><i></i></span>' : `<span class="nt nt-${n.toLowerCase()}">${n}</span>`;
const cardHTML = p => `<span class="pc-bank">${p.bank}</span><span class="pc-chip"></span><span class="pc-nfc">)))</span><span class="pc-num">•••• ${p.num}</span><span class="pc-brand">${netHTML(p.net)}</span>`;
const PAY_CARD = { de: ['Mit Karte, bitte.', 'Kartou, prosím.'], pl: ['Kartą, proszę.', 'Kartou, prosím.'], cs: ['Kartou, prosím.', null], en: ['By card, please.', 'Kartou, prosím.'] };
const PAY_CASH = { de: ['Ich zahle bar.', 'Platím hotově.'], pl: ['Płacę gotówką.', 'Platím hotově.'], cs: ['Platím hotově.', null], en: ['I\'ll pay cash.', 'Platím hotově.'] };
const PAY_WRONG = { de: ['Moment, das habe ich nicht bestellt.', 'Moment, tohle jsem neobjednal/a.'], pl: ['Chwila, tego nie zamawiałem.', 'Moment, tohle jsem neobjednal/a.'], cs: ['Počkejte, tohle jsem neobjednal/a.', null], en: ['Wait, that\'s not what I ordered.', 'Počkejte, tohle jsem neobjednal/a.'] };
const PAY_DECLINE = { de: ['Was?! Das kann nicht sein… Moment, ich versuch was anderes.', 'Cože?! To nemůže být… Moment, zkusím něco jiného.'], pl: ['Co?! Niemożliwe… Chwila, spróbuję czegoś innego.', 'Cože?! To nemůže být… Moment, zkusím něco jiného.'], cs: ['Cože?! To nemůže být… Moment, zkusím něco jiného.', null], en: ['What?! That can\'t be right… Hang on, let me try something else.', 'Cože?! To nemůže být… Moment, zkusím něco jiného.'] };
const okey = o => o.type + '|' + o.v;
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
// old built-in lines + the big extra bank (hlasky.js), picked fairly
function mix(old, kind, lang){
  const o = old[lang] || old.en, arr = Array.isArray(o[0]) ? o : [o], n = (EXTRA[kind]?.[lang] || []).length;
  if (Math.random() < arr.length / (arr.length + n)) return pick(arr);
  const l = line(kind, lang); return [l.text, l.tr];
}
const PERSONAS = [
  ['friendly', 'warm, friendly and chatty', 1.1], ['friendly', 'cheerful family parent with kids waiting', 1], ['tourist', 'excited tourist taking photos, asks questions about Görlitz', 1.1],
  ['rude', 'impatient and rude, complains about prices and speed', .8], ['haggler', 'stingy, always tries to get a discount', .95], ['indecisive', 'indecisive, changes their mind', 1],
  ['drunk', 'tipsy after too much Glühwein, overly friendly and silly', 1.2], ['posh', 'snobbish and posh, a bit condescending', .9], ['friendly', 'shy student, polite and quiet', 1.15],
];
const KID_PERSONAS = [['friendly', 'cheerful teenager out with friends, casual', 1.15], ['friendly', 'shy kid, polite and quiet', 1.15], ['friendly', 'curious kid who has never tasted this before', 1.1], ['indecisive', 'indecisive teenager, changes their mind', 1]];
const INSULT_WORDS = /kurw|debil|idiot|vole|kurv|spierd|pierd|arsch|blöd|stupid|fuck|shit|hovad|blbe|blbec|kretén|kreten|zmrd|dement|baran|pajac|cholera|klappe|scheiß|scheiss|moron|prdel|chuj|huj|głup|glup|osioł|osel|krava|kráva|dummkopf/i;
// v10.25: two people who come together, order together and pay one bill
const PAIR_HI = {
  de: [['Wir sind zu zweit.', 'Jsme dva.'], ['Wir zahlen zusammen!', 'Platíme dohromady!'], ['Für uns beide, bitte.', 'Pro nás dva, prosím.']],
  pl: [['Jesteśmy we dwójkę.', 'Jsme dva.'], ['Płacimy razem!', 'Platíme dohromady!'], ['Dla nas dwojga, proszę.', 'Pro nás dva, prosím.']],
  cs: [['Jsme dva.', null], ['Platíme dohromady!', null], ['Pro nás dva, prosím.', null]],
  en: [['There\'s two of us.', 'Jsme dva.'], ['We\'re paying together!', 'Platíme dohromady!'], ['For the both of us, please.', 'Pro nás dva, prosím.']],
};
// grandpas and misters only for people who look the part
const GRAN = /^(Opa|Oma|Děda|Babička|Dziadek|Babcia|Grandpa|Granny) /, MR = /^(Herr|Frau|Pan|Pani|Paní) /;
const pickName = (lang, L) => { const old = L.age === 'senior', kid = isKid({ look: L }) || L.age === 'teen'; return pick(NAMES[lang][L.female ? 'f' : 'm'].filter(n => (old || !GRAN.test(n)) && (!kid || !MR.test(n)))); };
const PAIR_CHANCE = .17, PAIR_GAP = .56;
const isKid = c => c.look.age === 'child' || c.look.age === 'teen';   // no flirting, tipsy or grumpy grown-up roles for the young ones
export const RECIPES = {
  churros: { icon: '🥖', name: 'Churros', steps: ['⏻ Zapni fritézu vypínačem (olej 180 °C)', '🔧 Naplň lis těstem', '🔄 Točit pákou lisu (kroužení myší / prstem) a v zelené zóně ✂ odstřihnout nůžkami (E)', '🍳 Smaž 3 porce najednou (trvá déle) – v zelené vytáhni koš', '🧂 Vysyp churros do cukru a obal je', '🥢 Vezmi porci z cukru → kornoutek → dip', '🧺 Polož na pult – zákazník si to vezme sám'] },
  poffertjes: { icon: '🥞', name: 'Lívanečky (poffertjes)', steps: ['🔥 Zapal plyn pod pánví a nech ji nahřát', '🥞 Drž E a lij těsto do důlků (zastav v zelené)', '🥞 Až zezlátnou (zelená zóna), otoč je', '🥞 Druhou stranu sundej v zelené zóně – 3 porce do lodiček na tácek', '🥞 Vezmi porci z tácku', '🍓 Přidej polevu podle objednávky', '🧺 Polož na pult – zákazník si to vezme'] },
  apfelkrapfen: { icon: '🍩', name: 'Apfelkrapfen', steps: ['🍩 Vezmi 3 kusy z vitríny', '🧂 Posyp skořicovým cukrem', '🧺 Polož na pult – zákazník si to vezme'] },
  kakao: { icon: '☕', name: 'Horká čokoláda', steps: ['☕ Drž E a natoč čokoládu po okraj (zastav v zelené)', '🧺 Polož na pult – zákazník si to vezme'] },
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
const complete = it => it && !it.batch && (it.type === 'churros' ? it.sugar && it.cone && it.v != null : it.type === 'poffertjes' ? it.v != null : it.type === 'apfelkrapfen' ? it.sugar : true);
const matches = (it, o) => it && complete(it) && it.type === o.type && it.v === o.v;
function qWord(q){ return q > BURNT ? 'spálené 🔥' : q < RAW ? 'syrové' : q >= PERF[0] && q <= PERF[1] ? 'perfektní ✨' : q > PERF[1] ? 'tmavší' : 'světlejší'; }
function qScore(q){ if (q > BURNT) return .15; if (q < RAW) return .3; if (q >= PERF[0] && q <= PERF[1]) return 1; return q < PERF[0] ? .7 + (q - RAW) / (PERF[0] - RAW) * .25 : .95 - (q - PERF[1]) / (BURNT - PERF[1]) * .3; }
function heldDesc(it){
  if (!it) return '<b>Prázdné ruce</b><small>Dojdi ke stanici a zmáčkni E</small>';
  const ck = (ok, t) => `<span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '○'} ${t}</span>`;
  if (it.type === 'churros' && it.batch) return `<b>Koš churros ×${it.batch} · ${qWord(it.q)}</b><small>${ck(false, 'vysypat do cukru a obalit')}</small>`;
  if (it.type === 'churros') return `<b>Churros · ${qWord(it.q)}</b><small>${ck(it.sugar, 'cukr')}${ck(it.cone, 'kornout')}${ck(it.v != null, it.v != null ? (VARIANT_CS[it.v] || 'bez dipu') : 'dip')}</small>`;
  if (it.type === 'poffertjes') return `<b>Lívanečky · ${qWord(it.q)}</b><small>${ck(it.v != null, it.v ? VARIANT_CS[it.v] : 'poleva')}</small>`;
  if (it.type === 'apfelkrapfen') return `<b>Apfelkrapfen ×3</b><small>${ck(it.sugar, 'skořicový cukr')}</small>`;
  return '<b>Horká čokoláda</b><small><span class="ok">✓ hotovo</span></small>';
}

// product popularity: churros are the stall's bestseller
const WEIGHT = { churros: 3.2, kakao: 1.4, apfelkrapfen: 1.15, poffertjes: 1 };
const pickMenu = menu => { let t = 0; for (const m of menu) t += WEIGHT[m] || 1; let r = Math.random() * t; for (const m of menu){ r -= WEIGHT[m] || 1; if (r <= 0) return m; } return menu[menu.length - 1]; };
// close-up camera per machine: [cam dx, cam y, cam z, look dx, look y, look z] (x relative to the station)
const FOCUS = {
  press: [.4, 1.62, -.52, .1, 1.3, -1.12], fryer: [-.05, 1.7, -.52, 0, 1.18, -1.12], sugar: [0, 1.6, -.6, 0, 1.04, -1.12], cone: [.02, 1.6, -.6, 0, 1.05, -1.15],
  pan: [0, 1.66, -.56, 0, 1.12, -1.15], topping: [0, 1.58, -.6, 0, 1.06, -1.12], krapfen: [0, 1.52, -.42, 0, 1.24, -1.2], kakao: [-.22, 1.52, -.56, -.02, 1.12, -1.0],
};
const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const seg = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const DIP_I = { cokolada: 0, bila: 1, nutella: 2, oreo: 3, karamel: 4 }, TOP_I = { nutella: 0, jahody: 1, cukr: 2 };

export class Game {
  constructor(app){
    this.app = app; this.scene = app.scene; this.stall = app.stall; this.settings = app.settings;
    this.customers = []; this.held = null; this.slots = Array(7).fill(null); this.slotMeshes = Array(7).fill(null);
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0, stock: null, fryOn: false, temp: 20, panOn: false, heat: 0 };
    this.money = 0; this.rep = 50; this.running = false; this.dayT = 0; this.spawnT = 3; this.chatWith = null;
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0 };
    this.time = 0; this.idleTalk = 25; this.target = null; this._sig = ''; this.hold = null; this.crankOn = false; this.cv = { x: 1, y: 0 }; this.dawidCook = true; this.job = null; this.tray = [];
    // bouncing guide arrow
    const am = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd24a').multiplyScalar(1.6), toneMapped: false });
    this.arrow = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 4), am); cone.rotation.x = Math.PI; this.arrow.add(cone);
    this.arrow.visible = false; this.scene.add(this.arrow);
    this.buildUI();
    this.dadTalk = new DadTalk(this);
  }
  setStaff(hotak, dawid, player){ this.hotak = hotak; this.dawid = dawid; this.player = player; dawid.home = new THREE.Vector3(1.4, 0, .05); dawid.goal = dawid.home.clone(); }
  start(mode, dayCfg){
    this.mode = mode; this.day = dayCfg; this.running = true; this.ended = false;
    this.menu = dayCfg.menu;
    // story evenings: a short list of goals; when all are done dad closes the stall
    this.goals = mode === 'story' ? (dayCfg.goals || []).map(g => ({ ...g, have: 0, done: false })) : [];
    this.quota = mode === 'story' ? (this.goals.find(g => g.k === 'serve')?.n || 0) : Infinity;
    this.closeT = null; this.dadTalk?.close();
    this.dayT = 0; this.spawnT = 3; this.dayMoney = 0; this.dawidCook = true; this.job = null; this.dadTill = null; this.dadPress = null; this.prepT = 0; this.jobT = 4; this.closePOS(); this.specialsLeft = [...(dayCfg.special || [])]; this.spawned = 0; this.specialNext = { served: 1, t: 50 };
    this.stats = { served: 0, perfect: 0, lost: 0, insults: 0, tips: 0, chats: 0, followers: 0, rev: { n: 0, sum: 0 }, badges: [] };
    this.revQ = []; this.revT = 0; $('revPop').classList.add('hidden');
    for (const c of [...this.customers]) this.dropCustomer(c); this.customers = [];
    this.held = null; this.slots = Array(7).fill(null); this.syncSlotMeshes();
    this.k = { dough: 0, fryer: null, pan: null, krapfen: 12, jam: 0, busy: 0, stock: null, fryOn: false, temp: 20, panOn: false, heat: 0 };
    this.restocking = 0; this.hold = null; this.rolling = false; this.endCrank(); this.target = null; this._sig = ''; this._objSig = ''; this._shown = undefined; $('orders').textContent = '';
    this.player.reset(-1.2, -.1, Math.PI); this.player.locked = false; this.player.focus = null; this.tws = []; this.cutting = false; this.lifting = false;
    this.dadCarry(null); this.dadTill = null; this.dawid.ty = null; this.dawid.working = false; this.dawid.group.position.set(1.4, .18, .05); this.dawid.goal = this.dawid.home.clone();
    this.stall.door.open = false; this.stall.door.t = 0;
    this.renderHeld(); this.renderOrders(); this.closeChat(); this.updateKrapfen();
    $('hDay').textContent = mode === 'story' ? dayCfg.title.split('·')[0].trim() : 'Volná hra';
    this.planCache = this.plan(); this.renderObjective(this.planCache);
    this.updateHud();
  }
  stop(){ this.dadTalk?.close(); this.running = false; if (this.player) this.player.focus = null; this.closeChat(); this.closePOS(); this.hold = null; this.endCrank(); $('prompt').classList.add('hidden'); this.arrow.visible = false; $('cross').classList.remove('on'); }
  // customers claimed from the wandering crowd go back to wandering; special guests are removed
  dropCustomer(c){
    this.dropMate(c); if (c.ped){ this.releasePed(c); } else this.scene.remove(c.char.group);
  }
  dropMate(c){ if (!c.mate) return; this.scene.remove(c.mate.group); c.mate.dispose(); c.mate = null; c.char.link = 0; }
  releasePed(c){
    const ped = c.ped; if (!ped) return; ped.claimed = false; ped.t = null; ped.pause = 0; ped.clear = 45; c.char.bored = false; c.char.ty = null; c.char.lookTarget = null; c.char.working = false;
  }

  // ---------- UI ----------
  buildUI(){
    $('heldTrash').onclick = () => this.trash();
    $('posClose').onclick = () => this.closePOS(); $('posCfm').onclick = () => this.posConfirm(); $('posClear').onclick = () => { this.tray = []; this.renderPOS(); };
    $('posGive').onclick = () => this.posInsta(true); $('posNo').onclick = () => this.posInsta(false);
    document.querySelectorAll('#posKeys button').forEach(b => b.onclick = () => this.posAdd(+b.dataset.v));
    $('posTray').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; this.tray.splice(+b.dataset.k, 1); Audio.play('click'); this.renderPOS(); });
    this.till = new Till(this);
    $('posPlu').addEventListener('click', e => { const b = e.target.closest('.plu-k'); if (b) this.posRing({ type: b.dataset.t, v: b.dataset.v }, b); });
    $('posRcpt').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b || this.posStage !== 'ring') return; this.rung.splice(+b.dataset.r, 1); Audio.play('click'); this.renderPOS(); });
    $('posStorno').onclick = () => this.posStorno();
    $('posPayCash').onclick = () => this.posPay('cash'); $('posPayCard').onclick = () => this.posPay('card');
    document.addEventListener('keydown', e => {   // keyboard at the till: Enter = confirm, Backspace = take last back, Esc = close
      if (!this.posC || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
      if (e.key === 'Enter'){ e.preventDefault(); e.stopImmediatePropagation(); if (this.posStage === 'ring') this.posPay(this.posC.card ? 'card' : 'cash'); else this.posConfirm(); }
      else if (/^[1-9]$/.test(e.key) && this.posStage === 'ring'){ e.preventDefault(); e.stopImmediatePropagation(); document.querySelectorAll('#posPlu .plu-k')[e.key - 1]?.click(); }
      else if (e.key === 'Backspace'){ e.preventDefault(); e.stopImmediatePropagation(); if (this.posStage === 'ring') this.posStorno(); else if (this.tray.length){ this.tray.pop(); Audio.play('click'); this.renderPOS(); } }
      else if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); this.closePOS(); }
    }, true);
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
    const it = this.held; if (it) $('heldIco').innerHTML = foodIco({ type: it.type, v: it.v }); if (it) $('heldTxt').innerHTML = heldDesc(it);
    $('held').classList.toggle('full', !!it);
    if (this.heldMesh){ this.heldMesh.parent?.remove(this.heldMesh); this.heldMesh = null; }
    if (it && this.player) this.player.arm.pick = 1;   // comes up from below into the hand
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

  // ---------- v10.50.1: food travels between hands and the counter instead of jumping ----------
  eyePoint(){ const P = this.player, d = P.lookDir(); return P.mode === 'fp' ? P.eye().addScaledVector(d, .42).add(new THREE.Vector3(Math.cos(P.camYaw) * .16, -.24, -Math.sin(P.camYaw) * .16)) : this.hotak.hand.getWorldPosition(new THREE.Vector3()); }
  // the dish on the counter slides in from a world point and settles
  landOn(i, from){
    const m = this.slotMeshes[i]; if (!m) return; const to = m.position.clone(), a = this.stall.group.worldToLocal(from.clone()), kako = this.slots[i]?.type === 'kakao', wp = from.clone();
    this.tween(.42, k => { if (this.slotMeshes[i] !== m) return; const e = ease(seg(k, 0, .72)), q = seg(k, .72, 1), s = 1 + Math.sin(q * Math.PI) * .06; m.position.lerpVectors(a, to, e); m.position.y += Math.sin(e * Math.PI) * .1; m.scale.set(s, 2 - s, s); m.rotation.y = (1 - e) * .8; },
      () => { if (this.slotMeshes[i] === m){ m.position.copy(to); m.scale.setScalar(1); m.rotation.y = 0; } });
  }
  // somebody takes a dish from a world point: the arm reaches out first, then the dish follows the hand
  takeInto(ch, m, from){
    const to = m.position.clone(), s1 = m.scale.x, L = new THREE.Vector3(); ch.reachTo(from, 'take', .85);
    this.tween(.62, k => { if (m.parent !== ch.hand) return; const e = ease(seg(k, .5, 1)); ch.hand.updateWorldMatrix(true, false); ch.hand.worldToLocal(L.copy(from)); m.position.lerpVectors(L, to, e); m.scale.setScalar(1 + (s1 - 1) * e); }, () => { m.position.copy(to); m.scale.setScalar(s1); });
  }
  // dad carries the finished dish to the counter in his hand
  dadCarry(o){
    const d = this.dawid; if (this.dadDish){ this.dadDish.parent?.remove(this.dadDish); this.dadDish = null; } d.holding = !!o;
    if (o){ const m = this.dadDish = itemMesh({ type: o.type, v: o.v, sugar: true, cone: true, q: 1 }); m.scale.setScalar(1.35); m.position.set(0, -.05, .06); d.hand.add(m); }
  }
  // what dad's hands are doing and where
  dadTask(){
    const st = this.stall.stations, j = this.job, T_ = this._dt ||= { n: '', p: new THREE.Vector3() }; let n, k;
    if (this.k.jam > 0) [n, k] = ['crank', 'press']; else if (this.restocking > 0) [n, k] = ['krapfen', 'krapfen']; else if (this.dadTill) [n, k] = ['till', 'register'];
    else if (j) [n, k] = j.press != null ? ['crank', 'press'] : j.fromStock && j.o.type === 'churros' ? ['sugar', 'sugar'] : { churros: j.t > j.dur * .62 ? ['sugar', 'sugar'] : ['fry', 'fryer'], poffertjes: ['pan', 'pan'], apfelkrapfen: ['krapfen', 'krapfen'], kakao: ['kakao', 'kakao'] }[j.o.type];
    if (!n) return null; T_.n = n; const o = st[k].obj; if (n === 'crank') o.userData.anim.crank.getWorldPosition(T_.p); else { o.getWorldPosition(T_.p); T_.p.y += .06; } return T_;
  }

  // ---------- interaction targets (first person: whatever the crosshair points at) ----------
  interactables(){
    const list = [], st = this.stall.stations;
    for (const [k, s] of Object.entries(st)){
      if (!STATIONS[k]) continue;
      if (NEEDS[k] && !this.menu.includes(NEEDS[k])) continue;
      if (k === 'sugar' && !this.menu.includes('churros') && !this.menu.includes('apfelkrapfen')) continue;
      if (k === 'pass'){ // the whole front counter is the pickup area: the spot follows where you look
        const e = this.player.eye(), d = this.player.lookDir(), y = s.obj.position.y + .05; let x = s.x;
        if (d.z > .05){ const t = (s.z - e.z) / d.z; if (t > 0) x = e.x + d.x * t; } else if (d.y < -.05){ const t = (y - e.y) / d.y; x = e.x + d.x * t; }
        x = THREE.MathUtils.clamp(x, -2.5, 1.8); this.passX = x;
        list.push({ kind: 'station', key: k, p: new THREE.Vector3(x, y + .1, s.z), reach: 1.9, rad: .45, x, z: s.z }); continue;
      }
      list.push({ kind: 'station', key: k, p: new THREE.Vector3(s.x, s.obj.position.y + (k === 'door' ? 0 : .22), s.z), reach: k === 'door' ? 2.2 : 1.9, rad: k === 'door' ? .7 : .36, x: s.x, z: s.z });
    }
    for (const c of this.customers){
      if (c.state !== 'wait' && c.state !== 'order' && c.state !== 'topay') continue;
      const p = c.char.group.position;
      list.push({ kind: 'cust', c, key: 'c' + c.id, p: new THREE.Vector3(p.x, 1.2, p.z), reach: 4.6, rad: .6, x: p.x, z: p.z });
    }
    for (const h of this.app.ctx?.huts || []){
      if (!GOODS[h.label]) continue; const fx = Math.sin(h.ry), fz = Math.cos(h.ry);
      list.push({ kind: 'shop', h, key: 'shop' + h.label + h.x + h.z, p: new THREE.Vector3(h.x + fx * 1.2, 1.3, h.z + fz * 1.2), reach: 3.6, rad: 1.1, x: h.x + fx * 1.2, z: h.z + fz * 1.2 });
    }
    const d = this.dawid.group.position;
    list.push({ kind: 'dawid', key: 'dawid', p: new THREE.Vector3(d.x, d.y + 1.2, d.z), reach: 2.4, rad: .5, x: d.x, z: d.z });
    return list;
  }
  findTarget(){
    const eye = this.player.eye(), dir = this.player.lookDir(), inside = insideStall(this.player.pos);
    let best = null, bs = 1e9;
    for (const it of this.interactables()){
      if (it.kind !== 'cust' && it.kind !== 'shop' && it.key !== 'door' && !inside) continue;
      if (it.kind === 'shop' && inside) continue;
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
    if (t.kind === 'shop'){
      info = `🛒 <b>${esc(t.h.label)}</b> · máš ${this.money.toFixed(2).replace('.', ',')} €`;
      for (const [ic, nm, pr] of GOODS[t.h.label]) add(`${ic} ${nm} – ${pr ? pr.toFixed(2).replace('.', ',') + ' €' : 'zdarma'}`, () => this.buy(t.h, ic, nm, pr), pr > this.money);
      return { o, info };
    }
    if (t.kind === 'dawid'){
      const sid = this.dadTalk?.storyId();
      info = '👨 <b>Dawid Kazimierski</b> – tvůj táta' + (sid ? '<br>⭐ <b>Chce si s tebou promluvit!</b>' : '');
      add(sid ? '⭐ Promluvit si s tátou' : '💬 Povídat si s tátou', () => this.dadTalk.open());
      add(this.dawidCook ? '👨‍🍳 Táta dělá objednávky: ZAPNUTO (klik = vypnout)' : '👨‍🍳 Táto, dělej objednávky!', () => { this.dawidCook = !this.dawidCook; this.dawidSay(this.dawidCook ? ['Jasne, synku! Ja robię zamówienia, ty kasa i rozmowy!', 'Jasně, synku! Já dělám objednávky, ty pokladnu a povídání!'] : ['No dobrze, to teraz ty. Jak będziesz robił zamówienia, ja wezmę kasę.', 'Dobře, tak teď ty. Když budeš dělat objednávky, vezmu kasu.']); });
      if (K.krapfen < 6 && !(this.restocking > 0) && this.menu.includes('apfelkrapfen')) add('🍩 Doplň vitrínu, tati!', () => this.restock());
      return { o, info };
    }
    if (t.kind === 'cust'){
      const c = t.c, ok = this.findServe(c);
      info = `${flagIco(c.lang)} <b>${esc(c.name)}</b> chce: ` + c.order.map((x, i) => `<span class="${c.got[i] ? 'done' : ''}">${foodIco(x)} ${itemLabel(x)}</span>`).join(' + ');
      if (c.state === 'topay'){ info += `<br>💶 Chce platit <b>${(c.price || 0).toFixed(2).replace('.', ',')} €</b>`; add('🧾 Vyúčtovat u kasy', () => this.openPOS(c)); }
      else if (c.state === 'wait') add(ok ? '✋ Podat ' + itemLabel(c.order[ok[1]]) : h && complete(h) ? '✋ Podat (tohle si neobjednal/a)' : '✋ Podat (nemáš hotové)', () => this.serve(c), !ok);
      else info += '<br><i>objednává…</i>';
      if (c.haggle && c.discount == null && c.state !== 'leaving'){
        info += '<br>🤑 <b>Smlouvá o slevu!</b>';
        add('🤝 Dát slevu 1 €', () => this.haggleAnswer(c, 1));
        add('↔ Protinabídka: sleva 0,50 €', () => this.haggleAnswer(c, .5));
        add('✋ Žádná sleva', () => this.haggleAnswer(c, 0));
      }
      if (c.state !== 'leaving' && !isKid(c) && !c.mate) add('😏 Balicí hláška', () => this.flirt(c));
      return { o, info };
    }
    const k = t.key;
    if (k === 'door'){
      const d = this.stall.door; add(d.open ? '🚪 Zavřít dveře' : '🚪 Otevřít dveře', () => { d.open = !d.open; Audio.play('click'); });
      info = 'Dveře vedou z pracovního prostoru ven na náměstí.';
    } else if (k === 'press'){
      if (K.jam > 0) info = `⚠️ Lis se zasekl! Táta ho opravuje… ${Math.ceil(K.jam)} s`;
      else if (this.crankOn){
        info = `🔄 <b>Toč pákou</b> – krouž ${this.app.isTouch ? 'prstem v kruhu' : 'myší dokola'} · v <b class="g">zelené</b> odstřihni nůžkami (<b>E</b>)`;
        meter = { q: this.crankProg, a: .55, b: .85, max: 1.1 };
        add('✂️ Odstřihnout nůžkami', () => this.crankCut());
      } else if (K.dough <= 0) add('🥣 Naplnit lis těstem (4 porce)', () => this.doBusy(1.4, () => { K.dough = 4; Audio.play('pour'); }, 'Odšroubuju víko a plním lis těstem…', k => this.animFill(k)));
      else {
        const cold = !K.fryOn || K.temp < 170;
        info = `Těsto: ${'●'.repeat(K.dough)}${'○'.repeat(4 - K.dough)} · ` + (cold ? '<b>olej ve fritéze není nahřátý</b> – zapni ji vypínačem ⏻' : 'pákou vytlačíš těsto, nůžkami ho odstřihneš do oleje');
        add(K.fryer ? '🍳 Fritéza je plná – vytáhni churros' : cold ? '🔄 Nejdřív zapni fritézu ⏻' : '🔄 Chytit pákou a točit', () => this.startCrank(), !!K.fryer || cold);
      }
    } else if (k === 'fryer'){
      if (!K.fryOn){ info = 'Fritéza je vypnutá. Olej musí mít <b>180 °C</b>.'; add('⏻ Zapnout fritézu (vypínač)', () => this.doBusy(.45, () => { K.fryOn = true; Audio.play('switch'); }, 'Mačkám vypínač…')); }
      else if (!K.fryer){ const hot = K.temp >= 175; info = hot ? `Olej má <b>${Math.round(K.temp)} °C</b> – vytlač těsto lisem 🔧 (vlevo)` : `Nahřívám olej… <b>${Math.round(K.temp)} °C</b> / 180 °C`; meter = { q: K.temp / 180, a: .97, b: 1.01, max: 1.02 }; add('⏻ Vypnout fritézu', () => { K.fryOn = false; Audio.play('switch'); }); }
      else { const q = K.fryer.t / FRY_TIME; info = `Barva: <b>${qWord(q)}</b> · koš je v oleji`; meter = { q, a: PERF[0], b: PERF[1], max: 1.5 }; add('🧺 Vytáhnout koš s churros', () => { this.lifting = true; this.doBusy(.7, () => { this.lifting = false; this.takeFryer(); }, 'Zvedám koš z oleje…'); }, !!h || this.cutting); if (h) info += ' · <i>nejdřív odlož, co držíš</i>'; }
    } else if (k === 'sugar'){
      const S = K.stock;
      if (h?.type === 'churros' && h.batch){ if (S) info = `V cukru ještě leží <b>${S.n}</b> porce – nejdřív je rozdej.`; add(`✨ Vysypat do cukru a obalit (${h.batch} porce)`, () => { Audio.play('shake'); this.rolling = true; this.doBusy(2.2, () => { this.rolling = false; K.stock = { n: h.batch, q: h.q, size: h.size }; this.held = null; this.renderHeld(); }, 'Válím churros v cukru se skořicí…', k => this.animRoll(k)); }, !!S); }
      else if (h?.type === 'churros' && !h.sugar) add('✨ Obalit v cukru se skořicí', () => { Audio.play('shake'); this.rolling = true; this.doBusy(1.3, () => { this.rolling = false; h.sugar = true; this.renderHeld(); }, 'Válím churros v cukru…', k => this.animRoll(k)); });
      else if (h?.type === 'apfelkrapfen' && !h.sugar) add('✨ Posypat skořicovým cukrem', () => { Audio.play('shake'); this.doBusy(1.1, () => { h.sugar = true; h.v = 'skorice'; this.renderHeld(); }, 'Sypu cukr…', k => this.animShaker(k)); });
      else if (S && !h){ info = `V cukru: <b>${S.n}×</b> porce churros (${qWord(S.q)})`; add(`🥢 Vzít porci z cukru (zbývá ${S.n})`, () => this.doBusy(.6, () => { this.held = { type: 'churros', sugar: true, cone: false, v: null, q: S.q, size: S.size }; if (--S.n <= 0) K.stock = null; this.renderHeld(); Audio.play('click'); }, 'Beru porci kleštěmi…')); }
      else if (S) info = `V cukru: <b>${S.n}×</b> porce · <i>nejdřív odlož, co držíš</i>`;
      else info = 'Sem patří čerstvé churros z fritézy nebo Apfelkrapfen.';
    } else if (k === 'cone'){
      if (h?.type === 'churros' && !h.sugar) info = 'Nejdřív obal churros v cukru 🧂 (vlevo).';
      else if (h?.type === 'churros' && !h.cone) add('🍦 Dát do kornoutku', () => this.doBusy(.9, () => { h.cone = true; Audio.play('click'); this.renderHeld(); }, 'Beru kornoutek ze stojanu…', k => this.animCone(k)));
      else if (h?.type === 'churros' && h.v == null){
        info = 'Vyber dip:';
        const vs = [...MENU.churros.variants]; const want = need?.type === 'churros' ? need.v : null;
        if (want != null && vs.includes(want)){ vs.splice(vs.indexOf(want), 1); vs.unshift(want); }
        for (const v of vs) add((v === want ? '⭐ ' : '') + DIP[v], () => this.doBusy(.9, () => { h.v = v; Audio.play('pour'); this.renderHeld(); }, 'Nabírám dip…', k => this.animSpoon('cone', DIP_I[v], k)));
      } else info = 'Sem přijde churros obalené v cukru.';
    } else if (k === 'pan'){
      const p = K.pan;
      if (this.hold?.kind === 'pan'){ info = '🫗 Lij těsto do důlků – <b>pusť E</b> v zelené'; meter = { q: this.hold.q, a: .7, b: 1, max: 1.25 }; add('⬆ Pusť = přestat lít', () => this.releaseHold()); }
      else if (!K.panOn){ info = 'Plyn pod pánví je zavřený.'; add('🔥 Zapálit plyn (otočit knoflíky)', () => this.doBusy(.8, () => { K.panOn = true; Audio.play('gas'); }, 'Otáčím knoflíky a zapaluju…', k => { for (const kn of this.stall.stations.pan.obj.userData.anim.knobs.children) kn.rotation.z = -ease(k) * 1.6; })); }
      else if (!p && K.heat < .95){ info = `Pánev se nahřívá… <b>${Math.round(60 + K.heat * 140)} °C</b>`; meter = { q: K.heat, a: .95, b: 1.01, max: 1.02 }; add('⏹ Zhasnout plyn', () => { K.panOn = false; Audio.play('click'); }); }
      else if (!p){ add('🫗 Držet = lít těsto do důlků', () => this.startHold('pan'), false, { hold: true }); add('⏹ Zhasnout plyn', () => { K.panOn = false; Audio.play('click'); }); }
      else { const max = p.side === 'A' ? PAN_A : PAN_B, q = p.t / max; info = `Strana ${p.side === 'A' ? '1' : '2'}: <b>${qWord(q)}</b>`; meter = { q, a: PERF[0], b: PERF[1], max: 1.6 };
        if (p.side === 'A') add('🔄 Otočit vidličkou', () => this.doBusy(1.3, () => { p.qa = q; p.side = 'B'; p.t = 0; Audio.play('click'); }, 'Otáčím vidličkou jeden po druhém…', k => this.animFork(k, true)), q < .4);
        else { add('🍽 Sundat 3 porce na tácek', () => this.doBusy(1.1, () => this.takePan(), 'Sundávám do papírových lodiček…', k => this.animFork(k, false)), !!K.pstock?.n); if (K.pstock?.n) info += ' · <i>tácek je ještě plný</i>'; } }
      if (K.pstock?.n && !this.hold){ info = (info ? info + '<br>' : '') + `Na tácku: <b>${K.pstock.n}×</b> porce (${qWord(K.pstock.q)})`; add(`🥞 Vzít porci z tácku (zbývá ${K.pstock.n})`, () => this.doBusy(.5, () => this.takePortion(), 'Beru lodičku…'), !!h); }
    } else if (k === 'topping'){
      if (h?.type === 'poffertjes' && h.v == null){
        const vs = [...MENU.poffertjes.variants]; const want = need?.type === 'poffertjes' ? need.v : null;
        if (want && vs.includes(want)){ vs.splice(vs.indexOf(want), 1); vs.unshift(want); }
        info = 'Vyber polevu:';
        for (const v of vs) add((v === want ? '⭐ ' : '') + TOP[v], () => this.doBusy(.9, () => { h.v = v; Audio.play('shake'); this.renderHeld(); }, 'Zdobím…', k => this.animSpoon('topping', TOP_I[v], k)));
      } else info = 'Sem patří lívanečky z pánve.';
    } else if (k === 'krapfen'){
      info = `Ve vitríně: <b>${K.krapfen}</b> ks` + (this.restocking > 0 ? ' · táta peče další…' : '');
      add('🍩 Otevřít vitrínu a vzít 3 kusy', () => this.doBusy(1.1, () => { K.krapfen -= 3; this.held = { type: 'apfelkrapfen', sugar: false, q: .95 }; this.renderHeld(); this.updateKrapfen(); Audio.play('click'); }, 'Otevírám vitrínu…', k => { this.stall.stations.krapfen.obj.userData.anim.door.rotation.x = -Math.sin(Math.PI * Math.min(1, k * 1.1)) * 1.15; if (k > .5 && !this._krT){ this._krT = 1; K.krapfen -= 3; this.updateKrapfen(); K.krapfen += 3; } if (k >= 1) this._krT = 0; }), K.krapfen < 3 || !!h);
      if (K.krapfen < 6 && !(this.restocking > 0)) add('👨 Táto, doplň vitrínu!', () => this.restock());
    } else if (k === 'kakao'){
      if (this.hold?.kind === 'kakao'){ info = '☕ Plním hrnek – <b>pusť E</b> těsně před okrajem'; meter = { q: this.hold.q, a: .75, b: 1, max: 1.25 }; add('⬆ Pusť = zastavit', () => this.releaseHold()); }
      else add('☕ Držet = natočit horkou čokoládu', () => this.startHold('kakao'), !!h, { hold: true });
    } else if (k === 'register'){
      const tp = this.customers.filter(x => x.state === 'topay');
      info = tp.length ? `💶 Čeká platba: <b>${tp.map(x => esc(x.name)).join(', ')}</b>` : 'Pokladna je prázdná. Až zákazník dostane jídlo, přijde platit.';
      tp.forEach(x => add(`🧾 Vyúčtovat – ${x.name}`, () => this.openPOS(x)));
    } else if (k === 'pass'){
      const SP = this.stall.slotPos, px = this.passX ?? -1.2, byDist = i => Math.abs(SP[i][0] - px);
      const free = this.slots.map((x, i) => i).filter(i => !this.slots[i]).sort((a, b) => byDist(a) - byDist(b))[0];
      if (h) add('📥 Položit na pult', () => { const from = this.eyePoint(); this.slots[free] = this.held; this.held = null; this.syncSlotMeshes(); this.landOn(free, from); this.renderHeld(); Audio.play('click'); }, free == null);
      this.slots.map((x, i) => i).filter(i => this.slots[i]).sort((a, b) => byDist(a) - byDist(b)).slice(0, 3).forEach(i => { const s = this.slots[i]; add(`📤 Vzít zpět: ${MENU[s.type].icon} ${itemLabel(s)}${complete(s) ? '' : ' (nehotové)'}`, () => { this.held = s; this.slots[i] = null; this.syncSlotMeshes(); this.renderHeld(); Audio.play('click'); }, !!h); });
      info = 'Celý pult je výdej – polož hotové jídlo kamkoliv a zákazník si ho vezme sám.';
    }
    if (this.player.focus?.key === k && !this.hold && !this.crankOn) add('↩ Odstoupit od stroje', () => this.unfocus());
    return { o, info, meter };
  }
  useOption(i){
    if (!this.running || !this.target || this.k.busy > 0) return;
    const opt = this.curOpts?.[i]; if (!opt || opt.dis) return;
    if (this.target.kind === 'station' && FOCUS[this.target.key] && insideStall(this.player.pos) && this.player.focus?.key !== this.target.key) this.setFocus(this.target.key);
    Audio.play('click'); opt.fn(); this._sig = '';
  }
  tween(dur, fn, done){ const w = { t: 0, dur, fn, done }; (this.tws ||= []).push(w); fn(0); return w; }
  // close-up camera on the machine that is being used
  setFocus(key){
    const s = this.stall.stations[key], f = FOCUS[key]; if (!s || !f) return;
    const pos = new THREE.Vector3(s.x + f[0], f[1], f[2]), look = new THREE.Vector3(s.x + f[3], f[4], f[5]);
    this.player.focus = { key, pos, look }; this.player.path = null;
    const e = this.player.eye(), d = look.clone().sub(e).normalize(); this.player.camYaw = Math.atan2(-d.x, -d.z); this.player.camPitch = -Math.asin(d.y);
  }
  unfocus(){ if (this.player.focus){ this.player.focus = null; this._sig = ''; } }
  // --- hold-to-pour mechanics (pan, hot chocolate)
  startHold(kind){ if (this.hold || this.k.busy > 0 || (kind === 'pan' && this.k.heat < .95)) return; this.hold = { kind, q: 0 }; this.player.locked = true; this.player.working = true; Audio.play('pour'); this._sig = ''; }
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
  startCrank(){ if (this.crankOn || this.k.dough <= 0 || this.k.fryer || this.cutting || !this.k.fryOn || this.k.temp < 170) return; this.crankOn = true; this._ca = 0; this.crankMode = 'press'; this.crankKey = 'press'; this.crankAng = 0; this.crankTurn = 0; this.crankProg = 0; this.crankPrev = null; this.cv = { x: 1, y: 0 }; this.player.locked = true; this.player.working = false; $('crank').classList.remove('hidden'); this.crankUI(); this.app.uiCrank?.(true); Audio.play('press'); this._sig = ''; }
  endCrank(){ if (!this.crankOn) return; this.crankOn = false; this.player.locked = false; this.player.arm.crank = null; $('crank').classList.add('hidden'); this.app.uiCrank?.(false); this._sig = ''; }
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
  crankCut(){ if (!this.crankOn) return; const q = this.crankProg; this.endCrank(); if (q < .08){ this.app.toast('Nejdřív zatoč pákou 🔄', 'gold'); return; } this.scissorCut(q); }
  // scissors fly from the board to the nozzle, open, snip – the strand drops into the oil
  scissorCut(q){
    const T_ = this.stall.tools; if (!T_){ this.extrude(q); return; }
    const { scis, scRest, strand, nozzle } = T_, A = scis.userData.anim, len = .1 + Math.min(1.1, q) * .3;
    const cutP = new THREE.Vector3(nozzle.x + .07, nozzle.y - .004, nozzle.z + .085), rq = new THREE.Quaternion().setFromEuler(scRest.r), cq = new THREE.Quaternion();
    this.cutting = true; strand.visible = true; let cut = false;
    this.doBusy(1.25, () => { this.cutting = false; }, 'Stříhám nůžkami…', k => {
      const a = ease(seg(k, 0, .38)), b = ease(seg(k, .72, 1));
      const open = k < .38 ? a * .55 : k < .55 ? .55 * (1 - seg(k, .45, .55)) : 0;
      scis.position.lerpVectors(scRest.p, cutP, a).lerp(scRest.p, b); scis.position.y += Math.sin(a * Math.PI) * .12 * (1 - b);
      scis.quaternion.slerpQuaternions(rq, cq, a).slerp(rq, b);
      A.a.rotation.x = open; A.b.rotation.x = -open;
      if (k >= .53 && !cut){ cut = true; Audio.play('snip'); if (this.settings.vibe) navigator.vibrate?.(20);
        const p0 = strand.position.clone(), r0 = strand.rotation.z;
        this.tween(.5, t => { strand.position.set(p0.x + .03 + t * (-1.92 - p0.x - .12), p0.y + .04 * Math.sin(t * Math.PI) - t * .2, p0.z); strand.rotation.z = r0 - t * .9; strand.rotation.y = t * 1.5; strand.scale.setScalar(1 - t * .35); },
          () => { strand.visible = false; strand.position.copy(nozzle); strand.rotation.set(0, 0, 0); strand.scale.setScalar(1); this.extrude(q); }); }
    });
  }
  // --- small machine animations driven by doBusy progress
  animFill(k){ const r = this.stall.stations.press.obj.userData.anim.rack; r.position.y = (r.userData.y0 ??= r.position.y) + Math.sin(Math.PI * k) * .12; if (k > .45 && k < .5) Audio.play('pour'); }
  animRoll(k){ const A = this.stall.stations.sugar.obj.userData.anim, r = A.roller, on = k < .97; r.visible = on; A.dust.visible = on; r.children.forEach(c => { c.visible = true; });
    r.position.set(Math.sin(k * Math.PI * 3) * .1, .1 + Math.sin(k * Math.PI) * .02, Math.cos(k * Math.PI * 3) * .03); r.rotation.x = -Math.sin(k * Math.PI * 3) * 3; r.rotation.y = .1;
    const m = new THREE.Matrix4(); for (let i = 0; i < 30; i++){ const ph = (k * 4 + i / 30) % 1; m.makeTranslation(r.position.x + Math.sin(i * 7.1) * .12, .09 + ph * .06 * Math.abs(Math.sin(i)), r.position.z + Math.cos(i * 3.3) * .06); A.dust.setMatrixAt(i, m); } A.dust.instanceMatrix.needsUpdate = true; }
  animShaker(k){ const s = this.stall.stations.sugar.obj.userData.anim.shaker, a = ease(seg(k, 0, .25)), b = ease(seg(k, .8, 1)), w = a * (1 - b);
    s.position.set(-.17 + w * .19, .07 + w * (.2 + Math.abs(Math.sin(k * 40)) * .025), .11 - w * .11); s.rotation.z = w * 2.4; }
  animCone(k){ const c = this.stall.stations.cone.obj.userData.anim.cones.children[4]; if (!c) return; const u = Math.sin(Math.PI * k); c.position.set(-.09, .03 + u * .16, u * .12); c.rotation.x = .08 - u * .4; c.visible = k < .95; if (k >= 1){ c.visible = true; c.position.set(-.09, .03, 0); c.rotation.x = .08; } }
  animSpoon(st, i, k){ const sp = this.stall.stations[st].obj.userData.anim.spoons.children[i]; if (!sp) return; const base = st === 'cone' ? .35 : .4, u = Math.sin(Math.PI * k);
    sp.rotation.z = base - u * .35; sp.position.y = (st === 'cone' ? .1 : .14) - Math.sin(Math.PI * Math.min(1, k * 2)) * .05 + u * .05; }
  animFork(k, flip){ const A = this.stall.stations.pan.obj.userData.anim, f = A.fork, a = ease(seg(k, 0, .12)), b = ease(seg(k, .88, 1)), w = a * (1 - b), sw = seg(k, .12, .88);
    const n = PAN_HOLES.length, fi = Math.min(n - 1, Math.floor(sw * n)), [x, z] = PAN_HOLES[fi], hop = (sw * n) % 1;
    f.position.set(.05 + (x - .05) * w, .006 + w * (.19 + Math.sin(hop * Math.PI) * .03), .3 + (z - .3) * w); f.rotation.set(0, .15 * (1 - w) + w * .9, w * (.5 + Math.sin(hop * Math.PI) * .4));
    // each ball pops up and rolls over as the fork passes it
    const B = A.balls, m = this._fm ??= new THREE.Matrix4(), q = this._fq ??= new THREE.Quaternion(), e = this._fe ??= new THREE.Euler(), v = this._fv ??= new THREE.Vector3(), sc = this._fs ??= new THREE.Vector3(1, .6, 1);
    for (let i = 0; i < B.count; i++){ const [hx, hz] = PAN_HOLES[i]; let lift = 0, rot = 0;
      if (flip){ const d = sw * n - i; if (d > 0 && d < 1){ lift = Math.sin(d * Math.PI) * .02; rot = d * Math.PI; } else if (d >= 1) rot = Math.PI; }
      else lift = w * Math.sin(Math.PI * sw) * .015;
      e.set(rot, 0, 0); q.setFromEuler(e); v.set(hx, .167 + lift, hz); m.compose(v, q, sc); B.setMatrixAt(i, m); }
    B.instanceMatrix.needsUpdate = true; }
  renderPrompt(){
    const P = $('prompt'), t = this.target;
    if (!t || !this.running){ if (!P.classList.contains('hidden')) P.classList.add('hidden'); this.curOpts = null; this._sig = ''; return; }
    const busy = this.k.busy > 0;
    const { o, info, meter } = busy ? { o: [], info: `⏳ ${this.busyLabel || 'Pracuju…'}`, meter: null } : this.options(t);
    this.curOpts = o;
    const head = t.kind === 'cust' ? '🧍 Zákazník' : t.kind === 'dawid' ? '👨 Táta' : t.kind === 'shop' ? '🛒 Stánek' : `${STATIONS[t.key].e} ${STATIONS[t.key].n}`;
    // v7.4: live numbers in the info line (temperature, seconds…) are patched in place, so the buttons are never rebuilt under the finger/mouse
    const sig = t.key + '|' + busy + '|' + !!info + '|' + o.map(x => x.label + x.dis).join(',') + '|' + !!meter;
    if (sig === this._sig && info && this.infoEl && this._info !== info){ this._info = info; this.infoEl.innerHTML = this.app.isTouch ? touchText(noEmo(info)) : noEmo(info); }
    if (sig !== this._sig){
      this._info = info;
      this._sig = sig;
      const pri = o.findIndex(y => !y.dis), touch = this.app.isTouch;
      P.classList.toggle('mini', !o.length && !meter && !busy);
      P.innerHTML = `<div class="p-head">${noEmo(head)}</div>${info ? `<div class="p-info">${touch ? touchText(noEmo(info)) : noEmo(info)}</div>` : ''}${meter ? '<div class="meter"><div class="zone"></div><div class="fill"></div><div class="needle"></div></div>' : ''}${busy ? '<div class="busy"><i></i></div>' : ''}<div class="p-opts">${o.map((x, i) => `<button data-i="${i}" ${x.dis ? 'disabled' : ''} class="${i === pri ? 'pri' : ''}${x.hold ? ' hold' : ''}">${touch ? '' : `<kbd>${i === pri ? 'E' : i + 1}</kbd>`}${noEmo(x.label)}</button>`).join('')}</div>`;
      P.classList.remove('hidden');
      this.meterEls = meter ? { zone: P.querySelector('.zone'), fill: P.querySelector('.fill'), needle: P.querySelector('.needle') } : null;
      this.busyEl = P.querySelector('.busy i'); this.infoEl = P.querySelector('.p-info');
    }
    if (meter && this.meterEls){
      const m = meter, E = this.meterEls, pc = Math.min(100, m.q / m.max * 100);
      E.zone.style.left = (m.a / m.max * 100) + '%'; E.zone.style.width = ((m.b - m.a) / m.max * 100) + '%';
      E.fill.style.width = pc + '%'; E.needle.style.left = Math.min(99, pc) + '%';
      E.fill.style.background = m.q > m.b + .2 ? '#e84a4a' : m.q >= m.a && m.q <= m.b ? '#3cc878' : '#ffc94d';
    }
    if (busy && this.busyEl) this.busyEl.style.width = (100 - this.k.busy / this.busyMax * 100) + '%';
  }
  doBusy(t, fn, label, anim){ if (this.k.busy > 0) return; this.k.busy = t; this.busyMax = t; this.busyLabel = label; this.busyFn = fn; this.busyAnim = anim || null; anim?.(0); this.player.working = true; this.player.locked = true; this._sig = ''; }
  extrude(q){
    if (this.k.fryer || this.k.dough <= 0) return;
    this.k.dough--; const good = q >= .55 && q <= .85; const lenQ = good ? 1 : q < .55 ? .75 : .85;
    this.k.fryer = { t: 0, len: lenQ }; { const p = this.stall.stations.fryer.obj.userData.anim.basket.getWorldPosition(new THREE.Vector3()); FX.crumbs(p.x, p.y, p.z, 12, [.95, .66, .18]); FX.puff(p.x, p.y + .03, p.z, 8); } Audio.play('pour'); Audio.sizzle(true);
    this.app.toast(good ? 'Pěkná porce! 👌' : q < .55 ? 'Krátké… (menší porce)' : 'Moc dlouhé!', good ? 'good' : 'bad');
    if (this.settings.vibe) navigator.vibrate?.(30);
    this._sig = '';
  }
  takeFryer(){
    const f = this.k.fryer; if (!f || this.held) return;
    const q = f.t / FRY_TIME; this.k.fryer = null; Audio.sizzle(false);
    this.held = { type: 'churros', batch: 3, sugar: false, cone: false, v: null, q, size: f.len }; this.renderHeld();
    if (q > BURNT) this.dawidSay(pick(DAWID.burnt)); else if (q < RAW) this.dawidSay(pick(DAWID.raw)); else if (q >= PERF[0] && q <= PERF[1] && Math.random() < .3) this.dawidSay(pick(DAWID.perfect));
    this.app.toast('Koš churros (3 porce): ' + qWord(q), qScore(q) >= 1 ? 'good' : qScore(q) < .5 ? 'bad' : 'gold');
  }
  takePan(){
    const p = this.k.pan; if (!p) return;
    if (this.k.pstock?.n) return this.app.toast('Na tácku ještě leží lívanečky – nejdřív je rozdej', 'bad');
    const qb = p.t / PAN_B; this.k.pan = null;
    const q = (p.qa > BURNT || qb > BURNT) ? 1.4 : (p.qa < RAW || qb < RAW) ? .6 : (p.qa + qb) / 2;
    this.k.pstock = { n: 3, q, size: p.size ?? 1 }; Audio.play('click');
    this.app.toast('3 porce lívanečků na tácku: ' + qWord(q), qScore(q) >= .9 ? 'good' : 'bad');
  }
  takePortion(){ const S = this.k.pstock; if (!S || this.held) return; this.held = { type: 'poffertjes', v: null, q: S.q, size: S.size }; if (--S.n <= 0) this.k.pstock = null; this.renderHeld(); Audio.play('click'); }
  restock(){ if (this.restocking > 0) return; this.restocking = 8; this.dawidSay(pick(DAWID.restock)); this.dawid.goal = new THREE.Vector3(1.82, 0, -.4); }
  updateKrapfen(){ const kr = this.stall.stations.krapfen.obj.userData.anim.kr; kr.count = Math.max(0, Math.min(16, this.k.krapfen + 4)); }

  // ---------- what to do next (objective panel + arrow) ----------
  plan(){
    const waiting = this.customers.filter(c => c.state === 'wait').sort((a, b) => a.patience / a.patienceMax - b.patience / b.patienceMax);
    const h = this.held, K = this.k;
    for (const c of waiting){ const s = this.findServe(c); if (s) return { cust: c, need: c.order[s[1]], type: c.order[s[1]].type, stage: 99, target: { cust: c }, text: s[0][0] === 'held' ? `🧺 Polož ${itemLabel(c.order[s[1]])} na pult – ${c.name} si to vezme (nebo podej, E)` : `⏳ ${c.name} si bere jídlo z pultu…` }; }
    for (const c of waiting){ if (!c.chatted && c.state === 'wait' && Math.random() < 0 ) return null; }
    let cust = null, need = null;
    for (const c of waiting){ const i = c.got.findIndex((g, j) => !g && !this.slots.some(s => matches(s, c.order[j]))); if (i >= 0){ cust = c; need = c.order[i]; break; } }
    if (h && complete(h)) return { cust, need, type: h.type, stage: 99, target: { key: 'pass' }, text: 'Tohle teď nikdo nechce – 🧺 polož na pult (nebo X = vyhodit)' };
    const type = h ? h.type : need?.type;
    if (!type && this.dadTalk?.storyId()) return { text: '⭐ Táta si s tebou chce promluvit – zaměř ho a klikni (nebo T)', target: { key: 'dawid' }, stage: -1 };
    if (!type) return { text: this.customers.length ? 'Zákazník jde k pultu… zatím si připrav těsto do lisu 🔧' : 'Nikam nespěcháme. Připrav lis 🔧, popovídej s tátou 👨 nebo vyjdi dveřmi 🚪 na náměstí', target: this.menu.includes('churros') && K.dough <= 0 ? { key: 'press' } : null, stage: -1 };
    const R = { type, cust, need };
    if (type === 'churros'){
      if (h?.type === 'churros' && h.batch){ R.stage = 4; R.target = { key: 'sugar' }; R.text = K.stock ? '🧺 V cukru ještě něco je – rozdej to, pak vysyp další koš' : '🧂 Vysyp koš do cukru a obal churros (3 porce)'; }
      else if (h?.type === 'churros'){ R.stage = !h.sugar ? 4 : 5; R.target = { key: !h.sugar ? 'sugar' : 'cone' }; R.text = !h.sugar ? '🧂 Obal churros v cukru' : !h.cone ? '🍦 Dej churros do kornoutku' : `🍦 Přidej dip: ${need?.type === 'churros' ? (VARIANT_CS[need.v] || 'bez dipu') : 'podle chuti'}`; }
      else if (K.stock && !h){ R.stage = 5; R.target = { key: 'sugar' }; R.text = `🥢 Vezmi porci churros z cukru (zbývá ${K.stock.n})`; }
      else if (K.fryer){ const q = K.fryer.t / FRY_TIME; R.stage = 3; R.target = { key: 'fryer' }; R.text = q < PERF[0] ? '🍳 Smaží se… počkej na zelenou zónu' : '🍳 Vytáhni churros z fritézy – TEĎ!'; }
      else if (K.jam > 0){ R.stage = 2; R.target = { key: 'press' }; R.text = '⚙️ Lis se zasekl – mezitím udělej něco jiného'; }
      else if (!K.fryOn){ R.stage = 0; R.target = { key: 'fryer' }; R.text = '⏻ Zapni fritézu vypínačem – olej se nahřeje na 180 °C'; }
      else { R.stage = K.dough > 0 ? 2 : 1; R.target = { key: 'press' }; R.text = K.dough > 0 ? (K.temp < 175 ? `🌡 Olej se nahřívá (${Math.round(K.temp)} °C) – pak toč pákou lisu` : '🔄 Toč pákou lisu a v zelené odstřihni nůžkami (E)') : '🔧 Naplň lis těstem'; }
    } else if (type === 'poffertjes'){
      if (h?.type === 'poffertjes'){ R.stage = 4; R.target = { key: 'topping' }; R.text = `🍓 Poleva: ${need?.type === 'poffertjes' ? VARIANT_CS[need.v] : 'podle chuti'}`; }
      else if (K.pstock?.n && !h){ R.stage = 4; R.target = { key: 'pan' }; R.text = `🥞 Vezmi porci lívanečků z tácku (zbývá ${K.pstock.n})`; }
      else if (!K.pan && (!K.panOn || K.heat < .95)){ R.stage = 0; R.target = { key: 'pan' }; R.text = !K.panOn ? '🔥 Zapal plyn pod pánví (knoflíky)' : `🔥 Pánev se nahřívá… ${Math.round(60 + K.heat * 140)} °C`; }
      else if (!K.pan){ R.stage = 1; R.target = { key: 'pan' }; R.text = '🥞 Drž E u pánve a lij těsto do důlků'; }
      else { const q = K.pan.t / (K.pan.side === 'A' ? PAN_A : PAN_B); R.stage = K.pan.side === 'A' ? 2 : 3; R.target = { key: 'pan' }; R.text = q < PERF[0] ? '🥞 Peče se… počkej na zelenou' : K.pan.side === 'A' ? '🥞 Otoč lívanečky!' : '🥞 Sundej 3 porce na tácek!'; }
    } else if (type === 'apfelkrapfen'){
      if (h?.type === 'apfelkrapfen'){ R.stage = 1; R.target = { key: 'sugar' }; R.text = '🧂 Posyp Apfelkrapfen skořicovým cukrem'; }
      else { R.stage = 0; R.target = { key: 'krapfen' }; R.text = K.krapfen < 3 ? '🍩 Vitrína je prázdná – požádej tátu o doplnění' : '🍩 Vezmi 3 Apfelkrapfen z vitríny'; }
    } else { R.stage = 0; R.target = { key: 'kakao' }; R.text = '☕ Drž E a natoč čokoládu po okraj'; }
    return R;
  }
  renderObjective(p){
    const text = this.app.isTouch ? touchText(noEmo(p.text)) : noEmo(p.text), el = $('hintTxt'); if (text === this._objSig) return; this._objSig = text;
    // numbers that only count (oil temperature, portions left) change in place; a new step slides in
    const step = text.replace(/\d+/g, ''); el.textContent = text;
    if (step !== this._objStep){ this._objStep = step; el.animate?.([{ transform: 'translateX(-10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  }
  targetPos(tg){
    if (!tg) return null;
    if (tg.cust){ const p = tg.cust.char.group.position; return new THREE.Vector3(p.x, 2.25, p.z); }
    if (tg.key === 'dawid'){ const p = this.dawid.group.position; return new THREE.Vector3(p.x, 2.35, p.z); }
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
    const busy = this.customers.filter(c => c.state !== 'leaving').length; if (!special && busy >= 6) return;
    if (!special && !this.claimPed()) return;
    const langs = this.settings.langs?.length ? this.settings.langs : ['de', 'pl', 'cs', 'en'];
    let c, ped = null;
    if (special && typeof special === 'object'){   // school class member
      const k = special, lang = k.lang, look = randomLook(k.teacher ? { age: 'adult' } : { young: 10 + Math.floor(Math.random() * 5) });
      const nm = pickName(lang, look); const t = pickMenu(this.menu);
      c = { name: nm, lang, persona: k.teacher ? 'teacher with a school class on a trip, tired but kind' : 'excited school kid on a class trip', kind: 'friendly', patienceF: 1.5, order: [{ type: t, v: pick(MENU[t].variants) }], look, school: true };
      special = null;
    } else if (special){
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
      if (order.some(o => !this.menu.includes(o.type))) order = [{ type: pickMenu(this.menu), v: null }].map(o => ({ type: o.type, v: pick(MENU[o.type].variants) }));
      const fits = order.every((o, i) => r.order.split(',')[i]?.startsWith(o.type + ':' + o.v));
      c = { name: r.name, lang: r.lang, persona: r.persona, kind: 'friendly', patienceF: 1.4, order, look, rare: r, introLine: fits ? [r.lang, r.intro[0], r.intro[1]] : null };
      this.app.toast(`✨ ${RARITY[r.rarity].cs} zákazník: ${r.emoji} ${r.name}!`, 'gold');
    } else {
      const duo = Math.random() < PAIR_CHANCE; ped = duo ? null : this.claimPed();
      const lang = pick(langs); const pair = duo ? this.pairLooks() : null, look = ped ? ped.c.look : pair ? pair.a : randomLook();
      const [kind, persona, pf] = pick(isKid({ look }) ? KID_PERSONAS : PERSONAS);
      const nm = pickName(lang, look);
      const n = (this.day === this.app.days[0] || Math.random() < .75) ? 1 : 2;
      const order = []; for (let i = 0; i < n; i++){ const t = pickMenu(this.menu); order.push({ type: t, v: pick(MENU[t].variants) }); }
      c = { name: nm, lang, persona, kind, patienceF: pf, order, look };
      if (pair){   // one order: something for each, sometimes one more to share
        let n2; do n2 = pickName(lang, pair.b); while (n2 === nm);
        const and = { de: 'und', pl: 'i', cs: 'a', en: '&' }[lang]; c.name = `${nm} ${and} ${n2}`; c.duo = pair; order.length = 0;
        for (let i = 0; i < (Math.random() < .22 ? 3 : 2); i++){ const t = pickMenu(this.menu); order.push({ type: t, v: pick(MENU[t].variants) }); }
      }
    }
    let ch;
    if (ped){ ch = ped.c; ped.claimed = true; c.ped = ped; ped.clear = 0; ch.holding = false; ch.hand.clear(); }
    else { ch = new Character(c.look, { name: c.name }); ch.shadows(!['low', 'potato'].includes(this.app.settings.quality)); const [sx, sz] = spawnPoint(); ch.group.position.set(sx, 0, sz); this.scene.add(ch.group); }
    ch.isCustomer = true; c.char = ch;
    if (c.duo){ const m = c.mate = new Character(c.duo.b, { name: c.name }); m.shadows(!['low', 'potato'].includes(this.app.settings.quality)); m.isCustomer = true; m.group.position.copy(ch.group.position); m.group.position.x += PAIR_GAP; this.scene.add(m.group); c.side = 1; }
    c.state = 'walkin'; c.got = c.order.map(() => false); c.moodScore = c.kind === 'rude' ? -1 : 1; c.seed = Math.floor(Math.random() * 99);
    // nobody is in a hurry: patience is measured in many minutes and never makes anyone storm off
    c.patienceMax = 700 * c.patienceF; c.patience = c.patienceMax;
    c.qualities = []; c.id = Math.random().toString(36).slice(2); this.spawned++;
    c.voice = { female: c.look.female, seed: c.seed, pitch: c.look.age === 'senior' ? .85 : c.look.young != null ? 1.34 - (c.look.young - 10) * .03 : c.look.age === 'teen' ? 1.2 : c.look.age === 'child' ? 1.35 : (c.look.female ? 1.1 : .92) + rand(-.05, .05), rate: c.kind === 'drunk' ? .85 : 1.02 };
    this.customers.push(c); this.assign();
  }
  // two looks that belong together: teenagers with teenagers, grown-ups with grown-ups; the youngest ones are just friends
  pairLooks(){
    const r = Math.random(), young = r < .4 ? 11 + Math.floor(Math.random() ** .7 * 5) : null, age = young != null ? null : r < .9 ? 'adult' : 'senior', fa = Math.random() < .5, same = Math.random() < (young != null && young < 13 ? .4 : .04);
    const L = f => randomLook(young != null ? { young: Math.max(young < 13 ? 11 : 13, Math.min(15, young + Math.round(Math.random() * 2 - 1) * (young < 13 || young > 14 ? 0 : 1))), female: f } : { age, female: f });
    const a = L(fa), b = L(same ? fa : !fa); for (const l of [a, b]) l.bag = l.bag === 'backpack' ? l.bag : null;   // hands free
    return { a, b, hold: young == null || young >= 13 };
  }
  // the second one of a pair keeps beside the first, hand in hand while they walk
  updateMate(c, dt){
    const m = c.mate, A = c.char, p = A.group.position, q = m.group.position, yaw = A.group.rotation.y; this._v ??= new THREE.Vector3();
    if (c.spot != null) c.side = c.spot === 0 ? -1 : 1; else if (c.state === 'topay' || c.state === 'paid') c.side = 1;   // stands towards the middle of the counter
    const t = this._v.set(p.x + Math.cos(yaw) * PAIR_GAP * c.side, 0, p.z - Math.sin(yaw) * PAIR_GAP * c.side), dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz), step = Math.min(d, (A.walk > .1 ? 2.4 : 1.5) * dt);
    if (d > 1e-4){ q.x += dx / d * step; q.z += dz / d * step; }
    const go = d > .25 && A.walk < .3 ? Math.atan2(dx, dz) : yaw; let dy = go - m.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.group.rotation.y += THREE.MathUtils.clamp(dy * Math.min(1, dt * 8), -dt * 5, dt * 5);
    m.walk += ((d > .25 ? Math.max(.6, A.walk) : A.walk) - m.walk) * Math.min(1, dt * 6);
    const near = d < .12 && Math.abs(dy) < .35 && c.duo.hold && !A.holding && !m.holding; A.link = near ? c.side : 0; m.link = near ? -c.side : 0;
    // they look at each other now and then
    c.lookT = (c.lookT ?? 3) - dt; if (c.lookT < 0){ c.lookT = 3 + Math.random() * 5; c.eyes = !c.eyes; }
    const still = A.walk < .1; m.lookTarget = !still ? null : c.eyes ? (this._mv ??= new THREE.Vector3()).set(p.x, 1.55 * A.look.height, p.z) : A.lookTarget;
    if (still && c.eyes && !(A.speaking > 0) && c.state !== 'order') A.duoLook = new THREE.Vector3(q.x, 1.55 * m.look.height, q.z); else A.duoLook = null;
    m.update(dt);
  }
  schoolClass(){
    const lang = pick(this.settings.langs?.length ? this.settings.langs : ['de', 'pl', 'cs', 'en']), n = 6 + Math.floor(Math.random() * 5);
    this.schoolQ = [{ lang, teacher: true }, ...Array.from({ length: n }, () => ({ lang }))]; this.schoolT = 240; this.schoolT2 = 0;
    this.app.toast(`🏫 Přijela školní třída (${n + 1} lidí)! Bude fronta…`, 'gold', 5);
    this.dawidSay(['O nie, wycieczka szkolna! Do roboty!', 'Ale ne, školní výlet! Do práce!']);
  }
  assign(){
    const taken = new Set(this.customers.filter(c => c.spot != null).map(c => c.spot));
    let q = 0;
    // whoever stands closest to the counter goes first, so nobody has to squeeze through the line
    const line = this.customers.filter(c => !(c.state === 'leaving' || c.state === 'topay' || c.state === 'paid' || c.spot != null))
      .sort((a, b) => Math.hypot(a.char.group.position.x, a.char.group.position.z - 2.4) - Math.hypot(b.char.group.position.x, b.char.group.position.z - 2.4));
    for (const c of line){
      const free = [0, 1].find(i => !taken.has(i));
      if (free != null){ c.spot = free; taken.add(free); c.target = SPOTS[free].clone(); if (c.state === 'queue') c.state = 'walkin'; }
      else { c.target = new THREE.Vector3(q % 2 ? 1 : -1, 0, 3.9 + Math.floor(q / 2) * .9); q++; }
    }
  }
  assignPay(){ let i = 0; for (const c of this.customers) if (c.state === 'topay' || c.state === 'paid'){ const t = PAY_SPOT(i++); if (!c.target || c.target.distanceTo(t) > .05){ c.target = t; c.walkPay = true; } } }
  async arrive(c){
    c.state = 'order'; c.char.walk = 0; c.char.turnTo(Math.PI); this.renderOrders();
    c.char.lookTarget = new THREE.Vector3(c.char.group.position.x, 1.6, 0);
    let say, tr;
    if (c.introLine){ [, say, tr] = c.introLine; }
    else { const l = line('order', c.lang, { items: c.order }); say = l.text; tr = l.tr; if (c.mate){ const [a, b] = pick(PAIR_HI[c.lang] || PAIR_HI.en); say += ' ' + a; if (tr) tr += ' ' + (b || a); c.mate.setEmote('happy', 1); } }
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
    this.giveTo(c, found); this.hotak.setEmote('happy', .6);
  }
  giveTo(c, [s, i]){
    const from = s[0] === 'slot' ? this.stall.group.localToWorld(new THREE.Vector3(...this.stall.slotPos[s[1]])) : this.eyePoint();
    const item = this.takeFrom(s); c.got[i] = true; if (item.q > BURNT) c.burnt = true; else if (item.q < RAW) c.raw = true; c.qualities.push(qScore(item.q) * (item.size ?? 1));
    const m = itemMesh(item); m.scale.setScalar(1.5); m.position.set(0, -.05, .06); const who = c.mate && i === 1 ? c.mate : c.char; who.hand.add(m); who.holding = true; this.takeInto(who, m, from); if (who === c.mate) who.setEmote('happy', .8);
    Audio.play('click');
    if (c.got.every(Boolean)) this.startCheckout(c); else this.renderOrders();
  }
  // customers pick up their own order from anywhere on the front counter
  selfPickup(c, dt){
    if (c.state !== 'wait') return; c.grabT = (c.grabT ?? .8) - dt; if (c.grabT > 0) return; c.grabT = .7;
    for (let k = 0; k < this.slots.length; k++){ const it = this.slots[k]; if (!it) continue;
      const i = c.order.findIndex((o, j) => !c.got[j] && matches(it, o)); if (i < 0) continue;
      const sp = this.stall.slotPos[k], cp = c.char.group.position; c.char.turnTo(Math.atan2(sp[0] - cp.x, sp[2] - cp.z));
      this.giveTo(c, [['slot', k, it], i]); c.char.setEmote('happy', 1);
      this.app.toast(`${c.name} si z pultu vzal/a ${MENU[it.type].icon} ${itemLabel(it).replace(/<[^>]+>/g, '')}`, 'good'); return; }
  }
  takeFrom(s){ let it; if (s[0] === 'held'){ it = this.held; this.held = null; this.renderHeld(); } else { it = this.slots[s[1]]; this.slots[s[1]] = null; this.syncSlotMeshes(); } return it; }
  // ---------- cash register / POS ----------
  startCheckout(c){
    c.state = 'topay'; c.patience = c.patienceMax; c.spot = null; c.walkPay = true; c.char.lookTarget = null; this.assign(); this.assignPay();
    const price = c.order.reduce((a, o) => a + itemPrice(o), 0) - (c.discount || 0); c.price = Math.max(0, Math.round(price * 100) / 100);
    c.card = Math.random() < .8 && !c.special; c.pay = c.card ? payMethod(c) : null;
    const notes = [5, 10, 20, 50]; let t = notes.find(n => n >= c.price) || 100; if (Math.random() < .25 && notes.indexOf(t) < 3 && t < 50) t = notes[notes.indexOf(t) + 1];
    if (Math.random() < .2) t = Math.ceil(c.price);                           // pays almost exact with coins
    c.tendered = c.card ? c.price : t; c.keep = !c.card && c.tendered - c.price > 0 && c.tendered - c.price <= 2.5 && Math.random() < .12;
    c.crush = !c.special && !c.mate && c.kind !== 'rude' && !isKid(c) && c.look.age !== 'senior' && Math.random() < (c.rare && c.rare.cat !== 'furry' ? .45 : c.rare ? .2 : .07);
    c.insta = c.crush || (!c.special && c.kind !== 'rude' && Math.random() < .3); c.instaDone = false; c.posTip = 0;
    const l = line('thanks', c.lang); this.customerSay(c, l.text, l.tr); c.char.setEmote('happy', 1.2);
    this.renderOrders(); this.app.toast(`${c.name} chce platit, pojď ke kase!`, 'gold'); Audio.play('bell');
  }
  posCustomer(){ return this.posC && this.customers.includes(this.posC) ? this.posC : null; }
  openPOS(c){
    c = c || this.customers.find(x => x.state === 'topay' && !x.dadPay); if (!c || c.state !== 'topay') return this.app.toast('Nikdo zatím neplatí', 'gold');
    if (c.dadPay) return this.app.toast(`👨 ${c.name} už kasíruje táta`, 'gold');
    this.posC = c; this.tray = []; this.rung = []; this.posStage = 'ring'; this.cardStage = 0; this.termPh = ''; this.termWait = false; this.termEx = {}; this._payTok = null; clearTimeout(this._cardT); this.stall.setCard?.('idle'); this.app.uiOpen?.(); Audio.play('click'); this.till.open(); this.player.locked = true; this.posMsg('');
    if (c.insta && !c.instaDone){ const [t, tr] = c.crush ? mix(CRUSH_ASK, 'crush_ask', c.lang) : mix(INSTA_ASK, 'insta_ask', c.lang); this.customerSay(c, t, tr); c.char.setEmote(c.crush ? 'think' : 'happy', 2); }
    $('posInstaQ').textContent = c.crush ? `${c.name} chce tvůj osobní Instagram (líbíš se ${c.look.female ? 'jí' : 'mu'})` : '„Máte Instagram?“';
    $('posGive').textContent = c.crush ? 'Dát @hotak.kaz' : 'Dát @u_hotaka';
    this.renderPOS();
  }
  animDrawer(open){ const d = this.stall.stations.register?.obj.userData.anim.drawer; if (!d) return; Audio.play(open ? 'drawer' : 'click'); const z0 = d.position.z, z1 = open ? (d.userData.open ?? .32) : (d.userData.closed ?? .16); this.tween(.35, k => { d.position.z = z0 + (z1 - z0) * ease(k); }); }
  // card payment: type the amount into the terminal → the customer taps the card → approved
  posTerminal(){
    const c = this.posC; if (!c || !c.card || this.cardStage) return;
    const f = v => v.toFixed(2).replace('.', ',') + ' €';
    // the amount is on the terminal – the player confirms it with the green ✓ (on the 3D keypad or the button)
    this.cardStage = 1; this.termPh = 'amt'; this.termEx = {}; this.termWait = true; Audio.play('click'); this.stall.setCard?.(f(c.price)); this.renderPOS();
  }
  termConfirm(){ if (!this.termWait || !this.posC) return; this.termWait = false; this.t3d?.press(11); Audio.play('key'); this.posCardRun(this.posC); }
  // the card / phone payment, with things that can go wrong: read error, PIN, slow bank, declined card (then another card or the phone)
  async posCardRun(c){
    const tok = this._payTok = {}, live = () => this.posC === c && this._payTok === tok;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const ph = (p, ex) => { this.termPh = p; this.termEx = ex || {}; this.renderPOS(); };
    const phone = () => c.pay?.kind === 'phone';
    const sc = c._sc || (c._sc = { err: Math.random() < .2, pin: Math.random() < .3, dec: Math.random() < .12, slow: Math.random() < .25 });
    let declined = false;
    for (;;){
      this.payReach(c, 'pay', 2.2); ph('tap'); await wait(700 + Math.random() * 700); if (!live()) return;
      ph('read'); this.stall.setCard?.('read'); if (phone()) Audio.play('faceid'); await wait(phone() ? 650 : 600); if (!live()) return;
      if (sc.err && !sc.errDone && !phone()){ sc.errDone = 1; ph('err'); Audio.play('error'); c.char.setEmote('think', 1.2); this.posMsg('Chyba čtení. Zákazník přikládá kartu znovu.', 'bad');
        await wait(1500); if (!live()) return; this.posMsg(''); ph('tap'); await wait(650); if (!live()) return; ph('read'); await wait(600); if (!live()) return; }
      Audio.play('tapbeep'); if (phone()) setTimeout(() => Audio.play(c.pay.os === 'ios' ? 'applepay' : 'gpay'), 120);
      if (!phone() && sc.pin && !sc.pinDone){ sc.pinDone = 1; ph('pin', { pin: 0 }); await wait(800);
        for (let n = 1; n <= 4; n++){ if (!live()) return; this.t3d?.press(Math.floor(Math.random() * 9)); Audio.play('key'); ph('pin', { pin: n }); await wait(300 + Math.random() * 350); }
        this.t3d?.press(11); Audio.play('key'); await wait(350); if (!live()) return; }
      this.stall.setCard?.('proc');
      const stages = sc.slow && !declined ? ['Spojení s bankou…', 'Spojení s bankou…', 'Autorizace…', 'Ověřování…'] : ['Spojení s bankou…', 'Autorizace…'];
      for (const st of stages){ ph('proc', { sub: st }); for (let k = 0; k < 3; k++){ await wait(260 + (sc.slow ? 120 : 0)); if (!live()) return; Audio.play('tick'); } }
      if (sc.dec && !declined){ declined = true;
        ph('dec', { sub: pick(['Nedostatek prostředků', 'Transakce zamítnuta bankou', 'Překročen limit karty']) }); Audio.play('decline'); this.stall.setCard?.('idle');
        c.char.setEmote('think', 2.5); { const [t, tr] = mix(PAY_DECLINE, 'x', c.lang); this.customerSay(c, t, tr); } this.posMsg('Zamítnuto. Zákazník zkusí něco jiného.', 'bad');
        await wait(2800); if (!live()) return; this.posMsg('');
        let np; do { np = payMethod(c); } while (np.bank === c.pay?.bank);
        if (c.pay?.kind !== 'phone' && Math.random() < .5){ np.kind = 'phone'; np.os = np.os || (Math.random() < .55 ? 'ios' : 'android'); } else if (c.pay?.kind === 'phone'){ np.kind = 'card'; }
        c.pay = np; continue; }
      break;
    }
    this.cardStage = 2; ph('ok'); Audio.play('approved'); this.stall.setCard?.('ok'); c.char.setEmote('happy', 1);
  }
  payReach(c, how = 'pay', d = 1.3){ const r = this.stall.stations.register; if (r) c.char.reachTo(r.obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-.12, .12, .16)), how, d); }
  animReceipt(){ const p = this.stall.stations.register?.obj.userData.anim.paper; if (!p) return; Audio.play('print'); this.tween(2.2, k => { p.scale.y = k < .45 ? .15 + seg(k, 0, .45) * 1.25 : k < .8 ? 1.4 : .15 + (1 - seg(k, .8, 1)) * 1.25; }); }
  closePOS(){ if (!this.posC) return; this.posC = null; clearTimeout(this._cardT); this.t3d?.stop(); this.stall.setPosText?.(''); setTimeout(() => this.stall.setCard?.('idle'), 1500); if (this.posStage === 'cash') this.animDrawer(false); this.posStage = ''; this.till.close(); this.player.locked = false; this.app.uiClose?.(); }
  // ---- ringing up: the player keys in the order, then chooses cash (drawer) or card (terminal) ----
  posRing(it, from){ if (this.posStage !== 'ring') return; this.rung.push(it); Audio.play('key'); this.posMsg(''); this.renderPOS(); this.till.rung(it, from); }
  posStorno(){ if (this.posStage !== 'ring' || !this.rung.length) return; this.rung.pop(); Audio.play('click'); this.renderPOS(); }
  rungTotal(){ return Math.max(0, Math.round((this.rung.reduce((a, o) => a + itemPrice(o), 0) - (this.posC?.discount || 0)) * 100) / 100); }
  rungOk(){ const c = this.posC, n = {}; c.order.forEach(o => n[okey(o)] = (n[okey(o)] || 0) + 1); this.rung.forEach(o => n[okey(o)] = (n[okey(o)] || 0) - 1); return Object.values(n).every(v => v === 0); }
  posPay(kind){
    const c = this.posC; if (!c || this.posStage !== 'ring') return;
    if (c.insta && !c.instaDone) return this.posMsg('Nejdřív odpověz na Instagram', 'bad');
    if (!this.rung.length) return this.posMsg('Nejdřív naklikej, co si dali', 'bad');
    if (!this.rungOk()){ this.posMsg('Účtenka nesedí s objednávkou', 'bad'); Audio.play('error'); const [t, tr] = mix(PAY_WRONG, 'x', c.lang); this.customerSay(c, t, tr); return; }
    if ((kind === 'card') !== !!c.card){ const [t, tr] = mix(c.card ? PAY_CARD : PAY_CASH, 'x', c.lang); this.customerSay(c, t, tr);
      return this.posMsg(c.card ? 'Zákazník chce platit kartou' : 'Zákazník chce platit hotově', 'bad'); }
    this.posMsg('');
    if (kind === 'cash'){ this.posStage = 'cash'; this.animDrawer(true); this.renderPOS(); }
    else { this.posStage = 'card'; this.renderPOS(); this.posTerminal(); }
  }
  posMsg(t, cls = ''){ this.till.msg(t, cls); }
  posAdd(v){ if (this.tray.length > 39) return; this.tray.push(v); Audio.play('click'); this.posMsg(''); this.renderPOS(); this.till.gave(v); }
  trayTotal(){ return this.tray.reduce((a, b) => a + Math.round(b * 100), 0) / 100; }
  renderPOS(){
    const c = this.posC; if (!c) return; this.till.render();
    const st = this.posStage || 'ring', phone = c.pay?.kind === 'phone';
    if (st === 'card'){ if (!this.t3d) try { this.t3d = new Term3D($('t3d')); this.t3d.onKey = i => { if (i === 11) this.termConfirm(); }; } catch (e) { console.warn('term3d', e); }
      this.t3d?.set(this.cardStage === 2 ? 'ok' : this.cardStage ? this.termPh : '', c.price, c.pay || null, this.termEx || {}); this.t3d?.start(); } else this.t3d?.stop();
    this.stall.setPosText?.(euro(st === 'ring' ? this.rungTotal() : c.price), st === 'ring' ? 'MARKOVÁNÍ' : st === 'card' ? (phone ? 'PLATBA MOBILEM' : 'PLATBA KARTOU') : 'HOTOVĚ');
  }
  // Hoťák's pickup line → the customer reacts (crush always likes it, others 50/50, worse each time)
  flirt(c){
    const h = pick(forGender(HOTAK.flirt, c.look.female)); this.hotakSay(h, h, 'cs'); c.flirts = (c.flirts || 0) + 1;
    const yes = c.crush || (c.kind !== 'rude' && Math.random() < .55 / c.flirts);
    setTimeout(() => {
      if (c.state === 'leaving') return;
      const l = line(yes ? 'flirt_yes' : 'flirt_no', c.lang); this.customerSay(c, l.text, l.tr);
      c.char.setEmote(yes ? 'happy' : 'think', 1.8); c.moodScore += yes ? (c.crush ? 1.5 : .7) : -.4;
      if (yes && c.crush && Math.random() < .4) setTimeout(() => this.dawidSay(pick(DAWID.casanova)), 1600);
    }, 1100);
  }
  posInsta(give){
    const c = this.posC; if (!c || c.instaDone) return; c.instaDone = true; this.stats.followers = (this.stats.followers || 0) + (give ? 1 : 0); if (give) bump(this.app.save, 'insta');
    if (c.crush){
      if (give){ { const h = pick(forGender(HOTAK.crush_give, c.look.female)); this.hotakSay(h, h, 'cs'); } c.moodScore += 2; c.posTip = 1; c.char.setEmote('happy', 3); const l = mix(CRUSH_OK, 'crush_ok', c.lang); setTimeout(() => this.customerSay(c, l[0], l[1]), 900);
        const S = this.app.save || (this.app.save = {}); (S.contacts || (S.contacts = [])).push({ name: c.name, female: c.look.female, rare: c.rare?.id || null, t: Date.now() }); this.stats.contacts = (this.stats.contacts || 0) + 1; this.app.toast(`💌 Nový kontakt: ${c.name}! (${S.contacts.length} celkem)`, 'gold'); this.app.persist?.();
        if (Math.random() < .5) setTimeout(() => this.dawidSay(pick(DAWID.casanova)), 2200); }
      else { { const h = pick(forGender(HOTAK.crush_refuse, c.look.female)); this.hotakSay(h, h, 'cs'); } const l = mix(CRUSH_NO, 'crush_no', c.lang); setTimeout(() => this.customerSay(c, l[0], l[1]), 900); c.char.setEmote('shock', 1.2); }
      this.renderPOS(); this.updateHud(); return;
    }
    if (give){ { const h = pick(HOTAK.insta_give); this.hotakSay(h, h, 'cs'); } c.moodScore += 1; c.posTip = Math.random() < .6 ? .5 : 0; c.char.setEmote('happy', 2.5); const l = mix(INSTA_OK, 'insta_ok', c.lang); setTimeout(() => this.customerSay(c, l[0], l[1]), 900); this.app.toast('+1 follower 📸', 'good'); }
    else { { const h = pick(HOTAK.insta_refuse); this.hotakSay(h, h, 'cs'); } const l = mix(INSTA_NO, 'insta_no', c.lang); setTimeout(() => this.customerSay(c, l[0], l[1]), 900); this.app.toast('Odmítnuto – v klidu 🙂'); }
    this.renderPOS(); this.updateHud();
  }
  posConfirm(){
    const c = this.posC; if (!c) return;
    if (this.posStage === 'ring') return this.posMsg('Nejdřív zvol hotově, nebo kartou', 'bad');
    if (c.insta && !c.instaDone) return this.posMsg('Nejdřív odpověz na Instagram', 'bad');
    if (c.card && this.termWait) return this.termConfirm();
    if (c.card && this.cardStage !== 2) return this.posMsg(this.cardStage ? 'Zákazník ještě přikládá kartu' : 'Nejdřív potvrď částku', 'bad');
    const due = Math.round((c.tendered - c.price) * 100), given = Math.round(this.trayTotal() * 100); let tip = c.posTip || 0, loss = 0;
    if (c.card || c.keep || due <= 0){ if (c.keep) tip += due / 100; }
    else if (given < due){ this.posMsg(`Chybí ještě ${((due - given) / 100).toFixed(2).replace('.', ',')} €`, 'bad'); const l = line('wait', c.lang); this.customerSay(c, l.text, l.tr); return; }
    else if (given > due){ loss = (given - due) / 100; this.posMsg(`Vrátil jsi o ${loss.toFixed(2).replace('.', ',')} € víc!`, 'bad'); }
    else tip += Math.random() < .5 ? .5 : 0;
    const l = line(loss ? 'thanks' : 'great', c.lang); const posC = c;
    this.till.done(posC); this.closePOS(); this.animReceipt(); Audio.play('cash'); c.perfectChange = !loss && given === due;
    if (!c.card && !c.keep && due > 0 && given === due) bump(this.app.save, 'change');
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
    { const S = this.app.save; bump(S, 'served'); for (const o of c.order) bump(S, o.type); if (q > .9) bump(S, 'perfect'); if (c.burnt) bump(S, 'burnt'); if (c.school) bump(S, 'school'); }
    if (c.special || c.rare || Math.random() < .7) this.review(c, q, { loss: adj.loss });
    this.goalProgress('serve'); if (c.special) this.goalProgress('special', c.special);
    this.rep = Math.max(0, Math.min(100, this.rep + (q > .9 ? 2 : q < .4 ? -3 : 1) + (c.moodScore < -2 ? -2 : 0)));
    const l = line(q > .85 ? 'great' : q < .45 ? 'bad' : 'thanks', c.lang); this.customerSay(c, l.text, l.tr, q < .45 ? 'angry' : '');
    c.char.setEmote(q < .45 ? 'angry' : 'happy', 2.5);
    this.app.toast(`+€${total.toFixed(2).replace('.', ',')}${tip ? ` (dýško €${tip})` : ''}`, total >= 0 ? 'good' : 'bad');
    Audio.play('cash'); if (this.settings.vibe) navigator.vibrate?.([20, 40, 20]);
    if (Math.random() < .25) this.dawidSay(pick(DAWID.money));
    this.dawid.setEmote('happy', 1.5);
    c.state = 'paid'; this.renderOrders();
    setTimeout(() => { c.state = 'wait'; this.leave(c); }, 900); this.updateHud(); this.app.persist(); this.app.badges();
  }
  // v10.29: the customer writes a review; it pops up a moment later (never over the open till)
  review(c, q, o){
    const r = makeReview(c, q, o); addReview(this.app.save, r); const R = this.stats.rev; R.n++; R.sum += r.s;
    this.revQ.push(r); if (this.revQ.length > 3) this.revQ.shift(); this.revT = Math.max(this.revT, 2.2);
  }
  showReviews(dt){
    if (this.revT > 0){ this.revT -= dt; if (this.revT > 0) return; $('revPop').classList.add('hidden'); }
    if (this.posC || !this.revQ.length) return;
    const r = this.revQ.shift(), el = $('revPop'); el.innerHTML = `<div class="rv-top"><b>${esc(r.n)}</b>${starsHTML(r.s)}</div><p>${esc(r.tr || r.x)}</p>`;
    el.classList.remove('hidden'); this.revT = 5;
  }
  leave(c, angry){
    if (c.state === 'leaving') return;
    c.state = 'leaving'; c.spot = null; c.char.lookTarget = null;
    if (c.ped){ c.gone = true; this.releasePed(c); }
    else { const [sx, sz] = spawnPoint(); c.target = new THREE.Vector3(sx, 0, sz); }
    if (angry){ this.stats.lost++; this.review(c, 0, { angry: true }); this.app.persist(); if (c.special && this.mode === 'story'){ this.specialsLeft.unshift(c.special); this.specialNext = { served: 0, t: this.dayT + 40 }; } }
    if (this.chatWith === c) setTimeout(() => this.closeChat(), 1500);
    this.spawnT = rand(4, 8);
    this.assign(); this.assignPay(); this.renderOrders(); this.updateHud();
  }
  updateHud(){
    const st = this.stats;
    this.rollMoney(this.mode === 'story' ? this.dayMoney : this.money);
    if (this.mode === 'story'){
      $('hProg').className = 's-prog goals';
      $('hProg').innerHTML = this.goals.map(g => `<span class="${g.done ? 'done' : ''}"><i>${g.done ? '<svg class="ic"><use href="#i-check"/></svg>' : ''}</i>${esc(noEmo(this.goalText(g)))}</span>`).join('');
    } else { const a = this.app.save?.rev?.n; $('hProg').className = 's-prog'; $('hProg').textContent = (a ? `★ ${avg(this.app.save.rev)}` : ''); $('hDay').textContent = `Obslouženo ${st.served}`; }
  }
  // the amount counts up to its new value and what you just got pops up next to it
  rollMoney(to){
    const el = $('hMoney'), from = this._shown ?? to, f = v => v.toFixed(2).replace('.', ','); cancelAnimationFrame(this._roll); this._shown = to;
    if (!this.running || Math.abs(to - from) < .005){ el.textContent = f(to); return; }
    if (to > from){ const d = document.createElement('span'); d.className = 'gain'; d.textContent = `+${f(to - from)} €`; $('stats').querySelector('.gain')?.remove(); $('stats').appendChild(d); setTimeout(() => d.remove(), 1500); }
    const t0 = performance.now(), step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 650)), e = 1 - (1 - k) ** 3; el.textContent = f(from + (to - from) * e); if (k < 1) this._roll = requestAnimationFrame(step); }; this._roll = requestAnimationFrame(step);
  }
  goalText(g){
    const n = g.n > 1 ? ` (${Math.min(g.have, g.n)}/${g.n})` : '';
    if (g.k === 'serve') return `👥 Obsluž ${g.n} zákazníky` + (g.n > 1 ? ` (${Math.min(g.have, g.n)}/${g.n})` : '');
    if (g.k === 'chat') return `💬 Popovídej si se zákazníkem` + n;
    if (g.k === 'dad') return '👨 Promluv si s tátou';
    if (g.k === 'special') return `⭐ Obsluž: ${SPECIALS[g.id]?.name || g.id}`;
    return g.k;
  }
  goalProgress(k, id){
    if (this.mode !== 'story' || this.ended) return;
    for (const g of this.goals){
      if (g.done || g.k !== k || (g.id && g.id !== id)) continue;
      g.have++; if (g.have >= g.n){ g.done = true; Audio.play('bell'); this.app.toast('✅ Splněno: ' + this.goalText(g).replace(/ \(.*\)$/, ''), 'good'); }
    }
    this.updateHud();
  }
  dawidSay([pl, cs]){ if (!this.dawid) return; this.dawid.say(2.5); this.app.sub('Dawid', 'pl', pl, cs); }
  hotakSay(text, tr, lang = 'pl', cls){ this.hotak.say(2); this.app.sub('Hoťák', lang, text, tr, 'me ' + (cls || '')); }

  // ---------- order tickets ----------
  renderOrders(){
    // tickets are kept between renders: a new one drops in, a changed one is rewritten in place, a finished one flies off and the rest close the gap
    const box = $('orders'), old = new Map([...box.children].filter(d => !d.classList.contains('bye')).map(d => [d.dataset.id, d])), pos = new Map([...old.values()].map(d => [d, [d.offsetLeft, d.offsetTop]]));
    for (const c of this.customers.filter(c => c.state === 'wait' || c.state === 'order' || c.state === 'topay')){
      const id = String(c.id); let d = old.get(id); old.delete(id);
      if (!d){ d = document.createElement('div'); d.className = 'order new' + (c.special || c.rare ? ' special' : ''); d.dataset.id = id; d.addEventListener('animationend', () => d.classList.remove('new'), { once: true }); box.appendChild(d); }
      const html = `<div class="who"><span>${flagIco(c.lang)} ${esc(c.name)}</span><span>${c.duo ? '<svg class="ic"><use href="#i-users"/></svg>' : c.rare || c.special ? '<svg class="ic"><use href="#i-star"/></svg>' : ''}</span></div>` +
        c.order.map((o, i) => `<div class="item${c.got[i] ? ' got' : ''}">${foodIco(o)}<span>${itemLabel(o)}</span></div>`).join('') +
        (c.state === 'wait' ? '<div class="pat"><i></i></div><button class="serve">Podat</button>' : c.state === 'topay' ? (c.dadPay ? '<button class="serve pay" disabled>Kasíruje táta</button>' : `<button class="serve pay">${payIco(c.card ? (c.pay?.kind === 'phone' ? 'phone' : 'card') : 'cash')}Zaplatit</button>`) : '<div class="ordering">Objednává…</div>');
      if (d._html === html) continue; d._html = html; d.innerHTML = html;
      d.querySelector('.serve')?.addEventListener('click', e => { e.stopPropagation(); c.state === 'topay' ? this.openPOS(c) : this.serve(c); });
    }
    for (const d of old.values()){
      const [x, y] = pos.get(d); Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: d.offsetWidth + 'px' });
      void d.offsetWidth; d.classList.add('bye'); setTimeout(() => d.remove(), 340);
    }
    for (const [d, [x, y]] of pos){ if (old.has(d.dataset.id)) continue; const dx = x - d.offsetLeft, dy = y - d.offsetTop; if (dx || dy) d.animate?.([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    this.updateOrderBars();
  }
  updateOrderBars(){
    for (const d of $('orders').children){
      const c = this.customers.find(c => c.id === d.dataset.id); if (!c) continue;
      const p = Math.max(0, c.patience / c.patienceMax), i = d.querySelector('.pat i'), angry = c.state === 'wait' && p < .3;
      if (i) i.style.width = (p * 100) + '%'; if (i) i.style.background = p < .3 ? '#d8432f' : p < .6 ? '#e8930c' : '#2a9a5a';
      d.classList.toggle('angry', angry); d.classList.toggle('ready', c.state === 'wait' && !!this.findServe(c));
    }
  }

  // ---------- chat ----------
  openChat(c){
    return;   // v10.3: chatting with customers removed (their lines still show as subtitles)
    if (!c || c.state === 'leaving' || c.state === 'walkin') return;
    this.chatWith = c; c.chatted = true; this.app.uiOpen?.(); $('chat').classList.remove('hidden'); $('chatWho').innerHTML = `${flagIco(c.lang)} ${esc(c.name)}`;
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
    else if (!c.talked){ c.talked = true; this.stats.chats++; this.goalProgress('chat'); }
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
        const r = offlineReply(c.lang, text, c.name); this.customerSay(c, r.text, r.tr); c.moodScore += .6; if (r.k === 'compliment' || r.k === 'love') c.char.setEmote('happy', 2); c.patience = Math.min(c.patienceMax, c.patience + 6);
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
    this.time += dt; this.showReviews(dt);
    const K = this.k, st = this.stall.stations;
    if (K.busy > 0){ K.busy -= dt; this.busyAnim?.(Math.min(1, 1 - K.busy / this.busyMax)); if (K.busy <= 0){ K.busy = 0; this.player.working = false; this.player.locked = false; const f = this.busyFn, a = this.busyAnim; this.busyFn = null; this.busyAnim = null; a?.(1); f && f(); this._sig = ''; } }
    if (this.tws?.length) for (const w of [...this.tws]){ w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(k); if (k >= 1){ this.tws.splice(this.tws.indexOf(w), 1); w.done?.(); } }
    // press: the lever is cranked by the player
    const pan_ = st.press.obj.userData.anim, rack = pan_.rack, ry = rack.userData.y0 ??= rack.position.y;
    if (this.crankOn){
      if (K.fryer) this.endCrank();
      this.player.arm.crank = this.crankAng;
      if (dt > 0) this.crv = THREE.MathUtils.clamp((this.crankAng - (this._ca ?? this.crankAng)) / dt, -12, 12) * .5 + (this.crv || 0) * .5; this._ca = this.crankAng;
      pan_.crank.rotation.x = this.crankAng;
      const tgt = ry - Math.min(1.1, this.crankProg) * .2; rack.position.y += (tgt - rack.position.y) * Math.min(1, dt * 12);
      if (this.crankProg >= 1.1) this.crankCut();
    } else if (!this.busyAnim) { rack.position.y += (ry - rack.position.y) * (1 - Math.exp(-dt * 6)); this.crv = (this.crv || 0) * Math.exp(-dt * 3.5); pan_.crank.rotation.x += this.crv * dt; }   // the crank spins out
    { // dough strand grows out of the nozzle while cranking
      const T_ = this.stall.tools;
      if (T_ && !this.cutting){ const on = this.crankOn && this.crankProg > .02; T_.strand.visible = on;
        if (on) T_.strand.userData.shape(.02 + Math.min(1.1, this.crankProg) * .36, this.time);
        else if (this.dadPress != null && !this.crankOn){ T_.strand.visible = this.dadPress > .02; T_.strand.userData.shape(.02 + Math.min(1.1, this.dadPress) * .36, this.time);   // dad cranks the press too
          pan_.crank.rotation.x += dt * 5; rack.position.y += (ry - Math.min(1.1, this.dadPress) * .2 - rack.position.y) * Math.min(1, dt * 12); } }
    }
    if (this.hold){
      const h = this.hold, rate = h.kind === 'pan' ? .55 : .5; h.q += dt * rate;
      if (h.kind === 'pan'){ const pa2 = st.pan.obj.userData.anim; pa2.balls.visible = true; pa2.balls.count = Math.max(1, Math.ceil(PAN_HOLES.length * Math.min(1, h.q / .9))); }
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
    { // fryer power, oil temperature, display, lamp, basket
      K.temp = K.fryOn ? Math.min(180, K.temp + dt * 48) : Math.max(20, K.temp - dt * 4);
      const tt = K.fryOn ? Math.round(K.temp) + 'on' : 'off'; if (tt !== this._tempSig){ this._tempSig = tt; fa.setTemp(K.temp, K.fryOn); }
      fa.sw.rotation.x += ((K.fryOn ? -.3 : .3) - fa.sw.rotation.x) * Math.min(1, dt * 18); fa.swM.emissiveIntensity = K.fryOn ? 1.3 : 0;
      fa.knob.rotation.z += ((K.fryOn ? -2.2 : 0) - fa.knob.rotation.z) * Math.min(1, dt * 6);
      fa.lampM.color.set(!K.fryOn ? '#2a0a08' : K.temp >= 175 ? '#3aff6a' : (Math.sin(this.time * 8) > 0 ? '#ff8a1a' : '#5a2a08'));
      const B = fa.basket, by = B.userData.y0 ??= B.position.y, down = K.fryer && !this.lifting;   // a sprung basket: dips in, comes up, and shakes the oil off
      this.bkv = ((this.bkv || 0) + ((down ? by - .08 : this.lifting ? by + .07 : by) - B.position.y) * 140 * dt) * Math.exp(-dt * 13); B.position.y += this.bkv * dt;
      const lk = this.lifting ? seg(1 - K.busy / this.busyMax, .35, .95) : 0; B.rotation.z = Math.sin(lk * 26) * Math.sin(lk * Math.PI) * .07;
      const op = B.getWorldPosition(this._op ??= new THREE.Vector3()); if (this.lifting && Math.random() < dt * 26) FX.crumbs(op.x, op.y - .02, op.z, 1, [.95, .62, .14]);
      if (K.fryer){ const q = K.fryer.t / FRY_TIME; if (q > BURNT) FX.smoke(dt, op.x, op.y + .06, op.z, { r: .1 }); else FX.steam(dt, op.x, op.y + .05, op.z, { n: 9, r: .11 }); }
      else if (K.fryOn && K.temp > 150) FX.steam(dt, op.x, op.y + .04, op.z, { n: 1.6, r: .1, a: .07 });
      fa.oil.material.emissiveIntensity = .45 + (K.temp - 20) / 160 * .25;
    }
    const pa = st.pan.obj.userData.anim;
    if (K.pan){ K.pan.t += dt; pa.balls.visible = true; const max = K.pan.side === 'A' ? PAN_A : PAN_B; const q = K.pan.t / max;
      const c = new THREE.Color(K.pan.side === 'A' ? '#f2d690' : '#d89a40'); if (K.pan.side === 'B') c.lerp(new THREE.Color(q > 1.2 ? '#4a2208' : '#c8822e'), Math.min(1, q / 1.4)); else c.lerp(new THREE.Color('#f8e0a0'), Math.min(1, q)); pa.balls.material.color.copy(c);
      if (q > BURNT && !K.pan.smoked){ K.pan.smoked = true; this.app.toast('Lívanečky se pálí! 🔥', 'bad'); }
    } else if (!this.hold) pa.balls.visible = false;
    pa.boatBalls.count = (K.pstock?.n || 0) * 12;
    pa.steam.visible = false; if (K.pan){ const pp = st.pan.obj.getWorldPosition(this._pp ??= new THREE.Vector3()), q = K.pan.t / (K.pan.side === 'A' ? PAN_A : PAN_B); if (q > BURNT) FX.smoke(dt, pp.x, pp.y + .2, pp.z, { r: .14 }); else FX.steam(dt, pp.x, pp.y + .19, pp.z, { n: 7, r: .14 }); }
    if (this.hold?.kind === 'kakao') { const kp = st.kakao.obj.getWorldPosition(this._kp ??= new THREE.Vector3()); FX.steam(dt, kp.x, kp.y + .12, kp.z + .2, { n: 8, r: .02, s1: .16 }); }
    this.slots.forEach((it, i) => { if (!it || (it.type !== 'kakao' && it.type !== 'churros')) return; it.born ??= this.time; if (it.type === 'kakao' || this.time - it.born < 14){ const sp = this.stall.slotPos[i], g = this.stall.group.position; FX.steam(dt, g.x + sp[0], g.y + sp[1] + (it.type === 'kakao' ? .11 : .2), g.z + sp[2], { n: 2.4, r: .015, s0: .025, s1: .13, a: .11 }); } });
    { // gas flames, plate heat, batter bottle, pour stream
      K.heat = K.panOn ? Math.min(1, K.heat + dt * .4) : Math.max(0, K.heat - dt * .08);
      pa.flames.visible = K.panOn; if (K.panOn){ pa.flames.scale.y = .8 + Math.sin(this.time * 31) * .15 + Math.sin(this.time * 17) * .1; }
      if (!K.panOn && !this.busyAnim) for (const kn of pa.knobs.children) kn.rotation.z *= .85;
      const pouring = this.hold?.kind === 'pan', bt = pa.bottle;
      if (pouring){ const i = Math.min(PAN_HOLES.length - 1, Math.max(0, pa.balls.count - 1)), [hx, hz] = PAN_HOLES[i];
        bt.position.x += (hx + .112 - bt.position.x) * Math.min(1, dt * 14); bt.position.y += (.35 - bt.position.y) * Math.min(1, dt * 10); bt.position.z += (hz - bt.position.z) * Math.min(1, dt * 14); bt.rotation.z += (2 - bt.rotation.z) * Math.min(1, dt * 10);
        pa.pstream.visible = bt.rotation.z > 1.75; pa.pstream.position.set(hx, .19, hz); pa.pstream.scale.y = .045 + Math.sin(this.time * 40) * .004; }
      else { bt.position.x += (.36 - bt.position.x) * Math.min(1, dt * 8); bt.position.y += (0 - bt.position.y) * Math.min(1, dt * 8); bt.position.z += (.12 - bt.position.z) * Math.min(1, dt * 8); bt.rotation.z += (0 - bt.rotation.z) * Math.min(1, dt * 8); pa.pstream.visible = false; }
    }
    if (!this.rolling){ const sa = st.sugar.obj.userData.anim, n = K.stock?.n || 0; sa.roller.visible = n > 0; sa.dust.visible = false; if (n){ sa.roller.position.set(0, .095, 0); sa.roller.rotation.set(0, .1, 0); sa.roller.children.forEach((c, i) => { c.visible = i < n; }); } }
    { // hot chocolate: lever, filling cup, stream
      const ca = st.kakao.obj.userData.anim, pour = this.hold?.kind === 'kakao';
      ca.lever.rotation.x += ((pour ? .75 : 0) - ca.lever.rotation.x) * Math.min(1, dt * 12);
      if (ca.paddle) ca.paddle.rotation.y += dt * (pour ? 4 : 1.2);
      ca.cup.visible = pour; ca.stream.visible = pour && ca.lever.rotation.x > .4;
      if (pour){ const q = Math.min(1.1, this.hold.q), ly = .01 + q * .072; ca.liq.position.y = ly; ca.liq.scale.setScalar(.9 + q * .12); const top = .1, bot = .04 + ly; ca.stream.position.set(0, (top + bot) / 2, .205); ca.stream.scale.y = Math.max(.001, top - bot); }
    }
    { // v10.12: ambient life – hanging tools swing when you brush past them, lantern candles flicker
      const P = this.player.pos, hs = this.stall.hangs || [];
      for (const h of hs){ const s = h.userData.sw, dx = P.x - h.position.x, near = Math.abs(dx) < .28 && P.z < -.2 && insideStall(P);
        if (near && !s.hit){ s.v += (dx > 0 ? -1 : 1) * (1.6 + Math.random()); s.hit = true; } else if (!near) s.hit = false;
        s.v += (-s.a * 30 - s.v * 1.6) * dt; s.a += s.v * dt; h.rotation.z = s.a; h.rotation.x = s.a * .3; }
      const gl = this.stall.glows || []; if (gl.length){ const f = 2 + Math.sin(this.time * 13) * .25 + Math.sin(this.time * 7.3 + 1) * .2 ; for (const m of gl) m.emissiveIntensity = f; }   // the stirring paddle never stops (faster while pouring)
    }
    Audio.sizzle(!!K.fryer || !!K.pan);
    // Dawid
    if (this.restocking > 0){ this.restocking -= dt; const d = this.dawid, dp = d.group.position; if (Math.hypot(dp.x - d.goal.x, dp.z - d.goal.z) < .2) d.working = true; if (this.restocking <= 0){ K.krapfen = 12; this.updateKrapfen(); d.working = false; d.goal = d.home.clone(); this._sig = ''; } }
    this.dawidCooking(dt); this.moveDawid(dt);
    // player + interaction target
    this.player.dyn = [{ x: this.dawid.group.position.x, z: this.dawid.group.position.z, r: .26 }];
    for (const c of this.customers) if (c.state !== 'leaving') for (const h of [c.char, c.mate]) if (h) this.player.dyn.push({ x: h.group.position.x, z: h.group.position.z, r: .28 });
    this.player.update(dt);
        this.targetT = (this.targetT || 0) - dt;
    if (this.targetT < 0){ this.targetT = .1; const fk = this.player.focus?.key; const t = fk ? this.interactables().find(i => i.key === fk) : this.findTarget(); if ((t?.key) !== (this.target?.key) || t?.c !== this.target?.c){ this._sig = ''; if (this.hold) this.releaseHold(); if (this.crankOn && t?.key !== this.crankKey) this.endCrank(); } this.target = t; $('cross').classList.toggle('on', !!t); $('mUse').classList.toggle('off', !t); }
    this.renderPrompt();
    // day timer / spawning
    if (this.running){
      this.dayT += dt;
      const active = this.customers.filter(c => c.state !== 'leaving').length;
      const regular = this.customers.filter(c => c.state !== 'leaving' && !c.special).length;
      const chatLeft = this.goals.some(g => g.k === 'chat' && !g.done);
      const more = this.mode === 'sandbox' || (!this.closeT && (this.stats.served + regular < this.quota + 1 || (chatLeft && active === 0)));
      if (more && active < 6){
        this.spawnT -= dt;
        if (this.spawnT <= 0){ this.spawnT = rand(4, 8);
          // now and then a whole school class turns up → a long queue
          if (active <= 2 && !this.schoolT && Math.random() < (this.mode === 'sandbox' ? .07 : .05) && this.day !== this.app.days?.[0]) this.schoolClass();
          else this.spawnCustomer(); }
      }
      if (this.schoolQ?.length){ this.schoolT2 = (this.schoolT2 || 0) - dt; if (this.schoolT2 <= 0){ this.schoolT2 = .7; this.spawnCustomer(this.schoolQ.shift()); } }
      if (this.schoolT > 0) this.schoolT -= dt;
      if (this.specialsLeft.length && !this.closeT && (this.stats.served >= this.specialNext.served || this.dayT > this.specialNext.t) && active < 2){
        const s = this.specialsLeft.shift(); this.specialNext = { served: this.stats.served + 2, t: this.dayT + 90 };
        if (s === 'jam'){ K.jam = 20; this.app.toast('Lis se zasekl! ⚙️', 'bad'); this.dawidSay(['Kurde! Maszyna się zacięła! Daj mi chwilę.', 'Sakra! Lis se zasekl! Dej mi chvilku.']); this.dawid.goal = new THREE.Vector3(-2.2, 0, -.35); this.dawid.working = true; }
        else this.spawnCustomer(s);
      }
      if (this.mode === 'story' && !this.ended && this.goals.length && this.goals.every(g => g.done)){
        if (this.closeT == null){ this.closeT = 5; this.app.toast('🎉 Všechno splněno! Táta zavírá stánek…', 'gold', 5); this.dawidSay(['Brawo, synku! Na dziś wystarczy. Zamykamy!', 'Bravo, synku! Pro dnešek stačí. Zavíráme!']); this.dawid.setEmote('happy', 2); }
        this.closeT -= dt;
        if (this.closeT <= 0 && !this.posC && !this.dadTalk?.isOpen){ this.ended = true; this.app.endDay(); }
      }
      this.idleTalk -= dt; if (this.idleTalk < 0){ this.idleTalk = rand(40, 80); if (!this.customers.some(c => c.state === 'wait')) this.dawidSay(pick(DAWID.idle)); else if (this.customers.some(c => c.state === 'wait' && c.patience / c.patienceMax < .35)) this.dawidSay(pick(DAWID.slow)); }
      this.planT = (this.planT || 0) - dt; if (this.planT < 0){ this.planT = .25; this.planCache = this.plan(); this.renderObjective(this.planCache); }
    }
    // guide arrow
    const pt = this.planCache?.target, tp = this.settings.hints ? this.targetPos(pt) : null;
    const onIt = pt && this.target && (pt.key ? this.target.key === pt.key : this.target.c === pt.cust);
    this.arrow.visible = !!tp && !onIt;
    if (tp){ this.arrow.position.set(tp.x, tp.y + Math.sin(this.time * 2.4) * .035, tp.z); }
    // customers
    for (const c of this.customers){
      const ch = c.char, p = ch.group.position;
      if (c.target && (c.state === 'walkin' || c.state === 'queue' || c.state === 'leaving' || (c.state === 'topay' && c.walkPay))){
        const aim = routeAround(p, c.target), final = aim === c.target;
        const d = aim.clone().sub(p); d.y = 0; const dist = d.length();
        if (dist > .08){
          const steer = d.normalize();
          if (c.state === 'leaving' && (c.stuck || 0) >= 3){ c.gone = true; continue; }   // stuck on the way out → just slip away into the crowd
          if ((c.stuck || 0) < 4) for (const col of this.app.colliders){ if (col.r){ const ox = p.x - col.x, oz = p.z - col.z, l = Math.hypot(ox, oz); if (l < col.r + .5 && l > 0){ steer.x += ox / l * (col.r + .5 - l) * 2; steer.z += oz / l * (col.r + .5 - l) * 2; } } else if (col.box){ const [x0, x1, z0, z1] = col.box; if (p.x > x0 - .3 && p.x < x1 + .3 && p.z > z0 - .3 && p.z < z1 + .3) steer.z += 2; } }
          // stuck guard: somebody who has not moved for a while walks through the others instead of pushing forever
          c.stk = c.stk || { t: 0, x: p.x, z: p.z }; c.stk.t += dt;
          if (c.stk.t > 1.2){ c.stuck = Math.hypot(p.x - c.stk.x, p.z - c.stk.z) < .25 ? (c.stuck || 0) + 1 : 0; c.stk = { t: 0, x: p.x, z: p.z }; }
          if ((c.stuck || 0) < 2) for (const o of this.customers) if (o !== c){ const vx = p.x - o.char.group.position.x, vz = p.z - o.char.group.position.z, l = Math.hypot(vx, vz); if (l < .6 && l > 0){ steer.x += vx / l * (.6 - l) * 3; steer.z += vz / l * (.6 - l) * 3; } }
          if ((c.stuck || 0) < 3){ const P = this.player.pos, vx = p.x - P.x, vz = p.z - P.z, l = Math.hypot(vx, vz); if (l < .7 && l > 0){ steer.x += vx / l * (.7 - l) * 3; steer.z += vz / l * (.7 - l) * 3; } }
          steer.y = 0; steer.normalize();
          c.v = Math.min(c.state === 'leaving' ? 1.5 : 1.3, (c.v || 0) + dt * 2.6); const sp = final ? Math.min(c.v, .3 + dist * 2.2) : c.v; ch.ty = null;   // speeds up and slows down like a real person
          p.addScaledVector(steer, Math.min(dist, sp * dt)); ch.walk = Math.min(1, ch.walk + dt * 4);
          const yaw = Math.atan2(steer.x, steer.z); let dy = yaw - ch.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ch.group.rotation.y += THREE.MathUtils.clamp(dy * Math.min(1, dt * 8), -dt * 5, dt * 5);
        } else if (!final){ ch.walk = Math.min(1, ch.walk + dt * 4); p.addScaledVector(d.normalize(), .1);
        } else {
          ch.walk = Math.max(0, ch.walk - dt * 5); c.v = 0;
          if (c.state === 'topay'){ c.walkPay = false; ch.turnTo(Math.PI); c.char.lookTarget = new THREE.Vector3(2.55, 1.2, 1.4); }
          if (c.state === 'walkin' && c.spot != null) this.arrive(c);
          else if (c.state === 'walkin') c.state = 'queue';
          else if (c.state === 'queue'){ if (ch.ty == null && Math.abs(Math.atan2(Math.sin(Math.PI - ch.group.rotation.y), Math.cos(Math.PI - ch.group.rotation.y))) > .05) ch.turnTo(Math.PI); }
          if (c.state === 'leaving') c.gone = true;
        }
      }
      if (c.state === 'queue' && c.spot != null) c.state = 'walkin';
      this.selfPickup(c, dt);
      if (c.state === 'wait'){
        c.waited = (c.waited || 0) + dt; ch.bored = c.waited > 50;
        c.patience -= dt * (this.chatWith === c ? .5 : 1);
        if (c.changeAt && c.patience < c.changeAt){ c.changeAt = 0; const i = c.got.findIndex(g => !g); if (i >= 0){ const t = c.order[i].type; const vs = MENU[t].variants.filter(v => v !== c.order[i].v); if (vs.length){ c.order[i] = { type: t, v: pick(vs) }; const l = line('change', c.lang, { items: [c.order[i]] }); this.customerSay(c, l.text, l.tr); c.char.setEmote('think'); this.renderOrders(); this.app.toast('Změna objednávky!', 'gold'); } } }
        if (c.rudeAt && c.patience < c.rudeAt){ c.rudeAt = 0; if (c.kind === 'haggler') c.haggle = true; const l = line(c.kind === 'haggler' ? 'haggle' : 'rude', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote(c.kind === 'haggler' ? 'think' : 'angry'); }
        if (!c.warned && c.patience < c.patienceMax * .3){ c.warned = true; const l = line('wait', c.lang); this.customerSay(c, l.text, l.tr, 'angry'); c.char.setEmote('angry', 1.5); }
        if (c.patience <= 0){ c.patience = c.patienceMax * .5; c.warned = false; }
      }
      if (c.mate){ this.updateMate(c, dt); const keep = ch.lookTarget; if (ch.duoLook) ch.lookTarget = ch.duoLook; ch.update(dt); ch.lookTarget = keep; } else ch.update(dt);
    }
    const before = this.customers.length;
    this.customers = this.customers.filter(c => { if (c.gone){ this.dropMate(c); if (!c.ped){ this.scene.remove(c.char.group); c.char.dispose(); } return false; } return true; });
    if (before !== this.customers.length) this.assign();
    this.ordT = (this.ordT || 0) - dt; if (this.ordT < 0){ this.ordT = .4; this.updateOrderBars(); }
    const w = this.target?.kind === 'cust' ? this.target.c : null;
    
    const w2 = this.customers.find(c => c.state === 'wait');
    // he watches his hands while he works and glances up at the people now and then
    if (this.dawid.task && Math.sin(this.time * .55) < .72) this.dawid.lookTarget = this.dawid.task.p; else this.dawid.lookTarget = w2 ? w2.char.group.position.clone().setY(1.6) : null;
  }
  // dad cooks the orders on his own (co-op): picks an unserved order, works at the right station and leaves the dish at the pass
  dawidCooking(dt){
    const d = this.dawid, K = this.k;
    if (this.restocking > 0 || K.jam > 0){ this.dadPress = null; this.dadTillStop(); if (this.job){ this.job = null; this.dadCarry(null); d.working = false; d.goal = d.home.clone(); } return; }
    const prep = this.playerCooking(dt);
    if (this.dadTill && !prep && !this.dadTill.t) this.dadTillStop();   // you stopped cooking before he got to the till → it is yours again
    if (this.dadTill){ this.dawidTill(dt); return; }
    if (prep && !this.job?.out){ this.dadTillStart(); if (this.dadTill){ this.dadPress = null; return; } }   // his own cooking waits meanwhile
    if (!this.dawidCook){ this.dadPress = null; if (this.job){ this.job = null; this.dadCarry(null); d.working = false; } this.dadIdle = (this.dadIdle || 0) + dt; if (this.dadIdle > 1.5) d.goal = d.home.clone(); return; }
    if (!this.job){
      // between jobs: try the next order right away; only after a moment with nothing to do he walks back to his spot (away from the till)
      this.dadIdle = (this.dadIdle || 0) + dt; if (this.dadIdle > 1.5 && d.goal.distanceTo(d.home) > .01){ d.goal = d.home.clone(); d.working = false; }
      this.jobT = (this.jobT || 0) - dt; if (this.jobT > 0) return;
      const free = this.slots.findIndex(x => !x); if (free < 0) return;
      const have = this.slots.filter(Boolean); if (this.held) have.push(this.held);
      let want = null;
      for (const c of this.customers) if (c.state === 'wait') c.order.forEach((o, i) => { if (want || c.got[i]) return; const ix = have.findIndex(x => matches(x, o)); if (ix >= 0) have.splice(ix, 1); else want = o; });
      if (!want || (want.type === 'apfelkrapfen' && K.krapfen < 3)) return;
      const st = { churros: 'fryer', poffertjes: 'pan', apfelkrapfen: 'krapfen', kakao: 'kakao' }[want.type], S = this.stall.stations[st];
      if (want.type === 'churros') K.fryOn = true; else if (want.type === 'poffertjes') K.panOn = true;
      const fromStock = (want.type === 'churros' && K.stock?.n > 0) || (want.type === 'poffertjes' && K.pstock?.n > 0);
      this.job = { o: want, t: 0, dur: fromStock ? 6 : { churros: 22, poffertjes: 20, apfelkrapfen: 7, kakao: 9 }[want.type] * (this.k.jam > 0 ? 2 : 1), out: false, fromStock };
      d.goal = new THREE.Vector3(THREE.MathUtils.clamp(fromStock && want.type === 'churros' ? this.stall.stations.sugar.x : S.x, -2.9, 2.9), 0, -.5);
      if (want.type === 'churros' && !fromStock){ this.job.press = 0; d.goal = new THREE.Vector3(-2.55, 0, -.5); }   // first the press
      this.dadIdle = 0; if (Math.random() < .35) this.dawidSay(['Robię, robię!', 'Dělám, dělám!']);
      return;
    }
    const j = this.job; j.t += dt;
    const near = Math.hypot(d.group.position.x - d.goal.x, d.group.position.z - d.goal.z) < .25; d.working = near && !j.out;
    if (j.press != null){   // dad presses the dough: the strand flows out while he cranks, then he snips it into the fryer
      if (j.t > j.dur * .7) j.t = j.dur * .7;   // the clock waits for the pressing
      if (near && !this.crankOn && !this.cutting){ j.press += dt / 4.5; this.dadPress = j.press;
        if (j.press >= 1.05){ this.dadPress = null; j.press = null; Audio.play('snip'); const T_ = this.stall.tools; if (T_) T_.strand.visible = false; j.t = Math.min(j.t, j.dur * .35); d.goal = new THREE.Vector3(THREE.MathUtils.clamp(this.stall.stations.fryer.x, -2.9, 2.9), 0, -.5); } }
      else this.dadPress = null;
      return;
    }
    if (!j.out && j.t > j.dur * .8){ j.out = true; d.working = false; this.dadCarry(j.o); d.goal = new THREE.Vector3(-1.2, 0, .45); }
    if (j.t >= j.dur){
      const free = this.slots.findIndex(x => !x); if (free < 0) return;
      const o = j.o; if (o.type === 'apfelkrapfen'){ K.krapfen -= 3; this.updateKrapfen(); }
      let q = (PERF[0] + PERF[1]) / 2 + rand(-.06, .06), size = 1;
      if (j.fromStock && o.type === 'poffertjes' && K.pstock){ q = K.pstock.q; size = K.pstock.size; if (--K.pstock.n <= 0) K.pstock = null; }
      else if (o.type === 'poffertjes' && !j.fromStock){ if (K.pstock) K.pstock.n = Math.min(3, K.pstock.n + 2); else K.pstock = { n: 2, q, size }; }   // a pan is 3 portions: 1 to the pass, 2 stay on the tray
      else if (j.fromStock && K.stock){ q = K.stock.q; size = K.stock.size; if (--K.stock.n <= 0) K.stock = null; }
      else if (o.type === 'churros'){ if (K.stock) K.stock.n += 2; else K.stock = { n: 2, q, size }; }   // a batch is 3 portions: 1 to the pass, 2 stay in the sugar
      this.slots[free] = { type: o.type, v: o.v, sugar: true, cone: true, q, size, dad: true }; this.syncSlotMeshes();
      { const from = d.hand.getWorldPosition(new THREE.Vector3()), sp = this.stall.slotPos[free]; this.dadCarry(null); d.reachTo(this.stall.group.localToWorld(new THREE.Vector3(...sp)), 'give', .7); this.landOn(free, from); }
      Audio.play('click'); this.app.toast(`👨 Táta dodal na výdej: ${MENU[o.type].icon} ${itemLabel(o).replace(/<[^>]+>/g, '')}`, 'good');
      this.job = null; this.jobT = .25; this.dadIdle = 0; d.working = false; this._sig = '';
    }
  }
  // v10.50: is the player preparing an order right now? (hands full, working at a station, own food on the heat, or a short while after)
  playerCooking(dt){
    const K = this.k;
    if (this.posC){ this.prepT = 0; return false; }
    const on = this.held || this.hold || this.crankOn || this.cutting || K.busy > 0 || (K.fryer && K.fryer.t < FRY_TIME * 1.5) || (K.pan && K.pan.t < (K.pan.side === 'A' ? PAN_A : PAN_B) * 1.5);   // burnt, forgotten food does not count
    this.prepT = on ? 6 : Math.max(0, (this.prepT || 0) - dt);
    return this.prepT > 0;
  }
  // dad runs the till only while you are preparing orders (never for the customer you have open)
  dadTillStart(){
    const c = this.customers.find(x => x.state === 'topay' && !x.walkPay && x !== this.posC && !x.dadPay); if (!c) return;
    c.dadPay = true; this.dadTill = { c, t: 0, back: this.job ? this.dawid.goal : null, dur: c.card ? 4 + Math.random() * 2 : 6 + Math.random() * 3 };
    this.dawid.goal = new THREE.Vector3(2.55, 0, .45); this.dawid.working = false; this.renderOrders();
    if (Math.random() < .5) this.dawidSay(['Ja skasuję!', 'Já to zkasíruju!']);
  }
  dadTillStop(){ const T = this.dadTill; if (!T) return; T.c.dadPay = false; this.dadTill = null; this.dawid.working = false; this.dadIdle = 0; if (T.back && this.job) this.dawid.goal = T.back; this.renderOrders(); }
  dawidTill(dt){
    const T = this.dadTill, c = T.c, d = this.dawid, f = v => v.toFixed(2).replace('.', ',') + ' €';
    if (c.state !== 'topay' || !this.customers.includes(c)){ this.dadTillStop(); return; }
    const near = Math.hypot(d.group.position.x - d.goal.x, d.group.position.z - d.goal.z) < .25; if (!near) return;
    const fx = !this.posC;   // the 3D till shows dad's work only while you are not at it
    if (!T.t && fx){ this.stall.setPosText?.(f(c.price), c.card ? (c.pay?.kind === 'phone' ? 'PLATBA MOBILEM' : 'PLATBA KARTOU') : 'HOTOVĚ'); if (!c.card){ this.animDrawer(true); this.payReach(c, 'give', 1); } else this.stall.setCard?.(f(c.price)); }
    T.t += dt; d.working = true;
    if (c.card && T.t > 1.2 && !T.read){ T.read = 1; this.payReach(c); if (fx) this.stall.setCard?.('read'); }
    if (c.card && T.t > 2.2 && !T.beep){ T.beep = 1; Audio.play('tapbeep'); if (c.pay?.kind === 'phone') setTimeout(() => Audio.play(c.pay.os === 'ios' ? 'applepay' : 'gpay'), 120); if (fx) this.stall.setCard?.('proc'); }
    if (T.t >= T.dur){
      if (fx){ if (c.card){ this.stall.setCard?.('ok'); setTimeout(() => !this.posC && this.stall.setCard?.('idle'), 1500); } else this.animDrawer(false); this.stall.setPosText?.(''); this.animReceipt(); }
      if (c.card) Audio.play('approved'); this.dadTill = null; d.working = false; this.dadIdle = 0; this.jobT = .25; if (T.back && this.job) d.goal = T.back;
      this.app.toast(`👨 Táta zkasíroval ${c.name} (${f(c.price)}${c.card ? (c.pay?.kind === 'phone' ? ', mobilem' : ', kartou') : ', hotově'})`, 'good');
      c.perfectChange = true; this.settle(c, {});
    }
  }
  moveDawid(dt){
    const d = this.dawid, p = d.group.position, g = d.goal;
    const dx = g.x - p.x, dz = g.z - p.z, l = Math.hypot(dx, dz);
    if (l > .05){
      const P = this.player.pos; let sx = dx / l, sz = dz / l; const px = p.x - P.x, pz = p.z - P.z, pl = Math.hypot(px, pz);
      if (pl < .75 && pl > 0){ sx += px / pl * 1.2; sz += pz / pl * 1.2; const n = Math.hypot(sx, sz) || 1; sx /= n; sz /= n; }
      this.dv = Math.min(1.8, (this.dv || 0) + dt * 5); const s = Math.min(l, dt * Math.min(this.dv, .35 + l * 3.2)); p.x += sx * s; p.z += sz * s; d.walk = Math.min(1, d.walk + dt * 4);
      let dy = Math.atan2(sx, sz) - d.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); d.group.rotation.y += THREE.MathUtils.clamp(dy * Math.min(1, dt * 8), -dt * 6, dt * 6);
      p.z = THREE.MathUtils.clamp(p.z, -.55, .6); p.x = THREE.MathUtils.clamp(p.x, -2.9, 2.95);
    } else {
      d.walk = Math.max(0, d.walk - dt * 5); this.dv = 0;
      const face = g.z < 0 ? Math.PI : 0; let dy = face - d.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); d.group.rotation.y += THREE.MathUtils.clamp(dy * Math.min(1, dt * 6), -dt * 5, dt * 5);
    }
    d.task = d.working ? this.dadTask() : null; d.update(dt);
  }
}
