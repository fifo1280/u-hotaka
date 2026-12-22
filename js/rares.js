// Rare customers + the collectible "Index lidí" (saved to the player's account)
import { baseLook, randomLook } from './characters.js';

export const RARITY = { rare: { cs: 'Vzácný', col: '#4aa8ff' }, epic: { cs: 'Epický', col: '#b46aff' }, legend: { cs: 'Legendární', col: '#ffb43a' } };
export const CATS = { furry: 'Furíci', femboy: 'Femboyové', celeb: 'Celebrity', parta: 'Parta' };

const fur = (species, furC, fur2, extra = {}) => ({ species, fur: furC, fur2, ...extra });
export const RARES = [
  // ---- furries (fursuiters at the market)
  { id: 'fox', order: 'churros:nutella', cat: 'furry', rarity: 'rare', emoji: '🦊', name: 'Foxy', lang: 'de', furry: fur('fox', '#e0782c', '#f6efe6', { tips: '#2a1a14', eyes: '#3aa0e0', tailTip: '#f6efe6' }), top: ['hoodie', '#2a2f3a'], persona: 'cheerful fox fursuiter who does little paw-waves and speaks in an excited, bubbly way',
    intro: ['Hallöchen! *wedelt mit dem Schwanz* Einmal Churros mit Nutella, bitte!', 'Ahojky! *vrtí ocasem* Jednou churros s Nutellou, prosím!'] },
  { id: 'wolf', order: 'kakao:none', cat: 'furry', rarity: 'rare', emoji: '🐺', name: 'Grey Paws', lang: 'pl', furry: fur('wolf', '#7c828c', '#e8e8ec', { eyes: '#f0b020', inner: '#c8c8d0' }), top: ['bomber', '#1a1a1a'], persona: 'calm, slightly shy wolf fursuiter, howls softly when happy',
    intro: ['Awuuu~ Dobry wieczór! Poproszę kakao, łapki mi zmarzły.', 'Auuu~ Dobrý večer! Prosím kakao, tlapky mi zmrzly.'] },
  { id: 'cat', order: 'poffertjes:jahody', cat: 'furry', rarity: 'rare', emoji: '🐱', name: 'Mochi', lang: 'en', furry: fur('cat', '#f4f0f2', '#ffffff', { eyes: '#6ad06a', inner: '#f6a0c0' }), top: ['puffer', '#f6a0c0'], persona: 'playful cat fursuiter, adds "nya" to sentences, loves sweet things',
    intro: ['Nya~ hi hi! Could I get poffertjes with strawberries, pretty pleeease?', 'Ňa~ ahoj! Můžu dostat lívanečky s jahodami, prosíííím?'] },
  { id: 'husky', order: 'churros:karamel', cat: 'furry', rarity: 'epic', emoji: '🐶', name: 'Blizzard', lang: 'cs', furry: fur('husky', '#3a4250', '#f4f6fa', { eyes: '#78c8ff', inner: '#f4f6fa' }), top: ['ski', '#2a6fb3'], persona: 'hyper husky fursuiter from Liberec, extremely energetic, barks when excited',
    intro: ['Haf haf! Čau! Já chci churros s karamelem a pak se jdu válet ve sněhu!', null] },
  { id: 'dragon', order: 'apfelkrapfen:skorice,apfelkrapfen:skorice', cat: 'furry', rarity: 'legend', emoji: '🐉', name: 'Ember', lang: 'de', furry: fur('dragon', '#2a9a8a', '#e8d8a0', { eyes: '#ffb020' }), top: ['parka', '#5a2a6a'], persona: 'dramatic dragon fursuiter who pretends to breathe fire at the fryer',
    intro: ['ROAAR! Fürchtet euch nicht… ich will nur Apfelkrapfen. Ganz viele.', 'ROAAR! Nebojte se… chci jen Apfelkrapfen. Hodně.'] },
  // ---- femboys
  { id: 'nico', order: 'churros:bila', cat: 'femboy', rarity: 'rare', emoji: '🎀', name: 'Nico', lang: 'de', femboy: { ears: '#f6c6d8', stripe: '#f28ab0' }, top: ['hoodie', '#f6c6d8'], skirt: '#2a2a3a', hair: ['curtains', '#e8d0a0'], persona: 'confident, sweet femboy with pastel style, flirty and funny',
    intro: ['Hiii~ einmal Churros mit weißer Schoko, bitte. Sieht süß aus, wie du!', 'Ahojky~ jednou churros s bílou čokoládou, prosím. Vypadá to sladce, jako ty!'] },
  { id: 'jules', order: 'kakao:none', cat: 'femboy', rarity: 'rare', emoji: '💜', name: 'Jules', lang: 'en', femboy: { ears: '#c8a8f0', stripe: '#9a6ad8', band: '#2a1a3a' }, top: ['puffer', '#c8a8f0'], skirt: '#1a1a22', hair: ['bob', '#2a1c13'], persona: 'shy femboy gamer, speaks softly, gets flustered easily',
    intro: ['Um, h-hi… could I have hot chocolate? It\'s s-so cold…', 'Ehm, a-ahoj… můžu dostat horkou čokoládu? Je t-taková zima…'] },
  { id: 'kuba', order: 'churros:karamel', cat: 'femboy', rarity: 'epic', emoji: '🌸', name: 'Kuba', lang: 'pl', femboy: { ears: '#ffffff', stripe: '#1a1a1a', band: '#ffffff' }, top: ['wool', '#f2ead8'], skirt: '#3a2a2a', hair: ['long', '#c49a62'], persona: 'stylish Polish femboy model, a bit sassy, compliments everyone',
    intro: ['Cześć, przystojniaku! Poproszę churrosy z karmelem. I uśmiech gratis!', 'Ahoj, fešáku! Prosím churros s karamelem. A úsměv zdarma!'] },
  // ---- (fictional) celebrities
  { id: 'aurora', order: 'churros:karamel', cat: 'celeb', rarity: 'epic', emoji: '🎤', name: 'Aurora Lux', lang: 'en', female: true, celeb: true, top: ['coat', '#f2f2f2'], hair: ['wavy', '#f0e0b0'], persona: 'world-famous pop singer trying to stay incognito, but everyone recognises her',
    intro: ['Shh, don\'t tell anyone I\'m here… one churros with caramel, darling.', 'Pst, nikomu neříkej, že jsem tady… jedno churros s karamelem, zlato.'] },
  { id: 'krause', order: 'churros:none', cat: 'celeb', rarity: 'rare', emoji: '👨‍🍳', name: 'Chef Anton Krause', lang: 'de', celeb: true, top: ['wool', '#1a1a1a'], hair: ['sidepart', '#5a3a20'], persona: 'famous German TV chef, judges food like on his show, dramatic',
    intro: ['Guten Abend! Ich teste heute Churros. Zeig mir, was du kannst!', 'Dobrý večer! Dnes testuju churros. Ukaž, co umíš!'] },
  { id: 'mraz', order: 'kakao:none,churros:oreo', cat: 'celeb', rarity: 'rare', emoji: '📹', name: 'Kapitán Mráz', lang: 'cs', celeb: true, top: ['ski', '#e8202f'], hair: ['quiff', '#2a1c13'], persona: 'big Czech YouTuber filming a vlog, shouts "čau lidi" to the camera',
    intro: ['Čau lidi, jsme u nejlepšího stánku v Görlitzu! Kakao a churros s Oreem, prosím!', null] },
  { id: 'striker', order: 'apfelkrapfen:skorice', cat: 'celeb', rarity: 'legend', emoji: '⚽', name: 'Marek „Raketa“ Novák', lang: 'cs', celeb: true, top: ['track', '#1a3a8a'], hair: ['fade', '#14100d'], persona: 'famous footballer on winter break, friendly, gives autographs',
    intro: ['Ahoj! Dám si Apfelkrapfen – trenér se to nesmí dozvědět!', null] },
  // ---- the crew
  { id: 'calin', order: 'churros:nutella', cat: 'parta', rarity: 'epic', emoji: '😎', name: 'Calin', lang: 'cs', top: ['puffer', '#1a1a1a'], hair: ['messy', '#0e0b09'],
    look: { photo: 94, skin: '#bc7c64', eyes: '#3a2416', beard: null, mustache: false, hat: { type: 'none' } }, persona: 'Hoťák\'s good friend Calin, jokes around, asks for a discount for friends',
    intro: ['Čau Hoťáku! Dej mi churros s Nutellou, ale kamarádská cena, jo?', null] },
  { id: 'ben', order: 'churros:none,churros:none', cat: 'parta', rarity: 'epic', emoji: '🧢', name: 'Ben', lang: 'cs', top: ['bomber', '#1c2638'], hair: ['curlymullet', '#120d0b'],
    look: { photo: 93, skin: '#b88063', eyes: '#2a1a10', beard: null, mustache: false, septum: null, hat: { type: 'none' } }, persona: 'Hoťák\'s friend Ben, chill and hungry, always orders double',
    intro: ['Nazdar brácho! Mám hlad jak vlk – dvakrát churros!', null] },
  { id: 'bryce', order: 'churros:none', cat: 'parta', rarity: 'epic', emoji: '🔥', name: 'Bryce', lang: 'en', top: ['puffer', '#1a1a1a'], hair: ['fade', '#3a2618'],
    look: { photo: 91, skin: '#c49a8a', eyes: '#4a3020', beard: null, mustache: false, hat: { type: 'cap', back: true, color: '#efede6', color2: '#efede6', text: '#1a1a1a' }, chains: [{ color: '#d8dce2', w: .025 }, { color: '#d8dce2', w: .025 }] }, persona: 'Hoťák\'s English-speaking friend Bryce, loud and hype',
    intro: ['Yo Hoťák! Bro, hook me up with some churros, let\'s gooo!', 'Čus Hoťáku! Brácho, hoď mi churros, jedeeem!'] },
  // the id stays 'theo' so cards already collected in saves are kept
  { id: 'theo', order: 'churros:cokolada', cat: 'parta', rarity: 'epic', emoji: '🌟', name: 'Noah', lang: 'cs', top: ['tee', '#e2b4c4'], hair: ['fluffy', '#59443a'],
    look: { photo: 189, skin: '#c38769', young: 15, height: .93, girth: .95, eyes: '#6a8aa8', beard: null, mustache: false, gloves: null, bag: null, watch: '#c4c8ce', pants: { type: 'jeans', color: '#7f9fc4' }, shoes: { type: 'sneakers', color: '#f2f2f2', brand: false }, hat: { type: 'none' } }, persona: 'relaxed, friendly boy with fluffy hair who never gets cold, polite and a bit shy',
    intro: ['Čau! Mně zima není, dobrý. Dal bych si churros s čokoládou, prosím.', null] },
  { id: 'ace', order: 'kakao:none', cat: 'parta', rarity: 'legend', emoji: '🃏', name: 'Ace', lang: 'en', top: ['coat', '#1e1e22'], hair: ['curly', '#1e130d'],
    look: { photo: 92, skin: '#e0bdae', eyes: '#7fbbe6', beard: null, mustache: false, earring: '#f4f8ff', hat: { type: 'none' }, chains: [{ color: '#e2b84a', w: .03, pendant: true }] }, persona: 'Hoťák\'s mysterious friend Ace, cool and calm, speaks briefly',
    intro: ['Hey. The usual. Hot chocolate.', 'Čau. To co vždycky. Horkou čokoládu.'] },
];
const W = { rare: 6, epic: 3, legend: 1 };
// overall chance that a customer is one of the rare ones (the rest are random people)
export const RARE_CHANCE = .1;
export function pickRare(){ const tot = RARES.reduce((a, r) => a + W[r.rarity], 0); let x = Math.random() * tot; for (const r of RARES){ x -= W[r.rarity]; if (x <= 0) return r; } return RARES[0]; }

export function rareLook(r){
  const L = (r.furry ? baseLook : randomLook)({ age: r.furry ? 'adult' : r.cat === 'parta' ? 'teen' : 'adult', female: !!r.female });
  if (r.top) L.top = { type: r.top[0], color: r.top[1], color2: r.top[1], brand: r.cat === 'parta' && r.id !== 'theo' ? 'tick' : null, hood: true };
  if (r.hair) L.hair = { style: r.hair[0], color: r.hair[1] };
  if (r.furry){ L.furry = r.furry; L.photo = null; L.skin = r.furry.fur; L.gloves = r.furry.fur; L.mittens = true; L.hat = { type: 'none' }; L.glasses = null; L.beard = null; L.mustache = false; L.scarf = null; L.shoes = { type: 'winter', color: r.furry.fur, brand: false }; }
  if (r.femboy){ L.femboy = r.femboy; L.pants = { type: 'skirt', color: r.skirt || '#2a2a3a', legs: '#f6f2f4' }; L.hat = { type: 'none' }; L.beard = null; L.mustache = false; L.lipstick = '#d87a90'; }
  if (r.celeb){ L.celeb = true; L.glasses = null; L.hat = { type: 'none' }; }
  if (r.cap) L.hat = { type: 'cap', color: '#1a1a1a', color2: '#f2f2f2', brand: 'tick' };
  if (r.look){ L.photo = null; L.glasses = null; L.scarf = null; L.freckles = false; L.lipstick = null; L.headphones = false; Object.assign(L, r.look); }   // the crew: modelled after real photos
  return L;
}
