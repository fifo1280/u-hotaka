// v10.29: customer reviews + badges. Everything lives in the player's save:
//   save.life    lifetime counters { served, churros, … }   save.badges  { id: time when earned }
//   save.reviews the newest reviews (max REV_KEEP)          save.rev     { n, sum } of every review ever written
import { RARES } from './rares.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
export const REV_KEEP = 40;

// ---------- review texts: de / pl / en = [original, Czech translation], cs = plain string ----------
const TXT = {
  churros: {   // 5★, by what they ate
    de: [['Außen knusprig, innen weich. Die besten Churros der Stadt!', 'Zvenku křupavé, uvnitř měkké. Nejlepší churros ve městě!'], ['Wir wollten teilen. Dann kam der erste Bissen.', 'Chtěli jsme se rozdělit. Pak přišlo první sousto.'], ['Für diese Churros laufe ich auch bei Schnee über die Brücke.', 'Pro tyhle churros půjdu přes most i ve sněhu.']],
    pl: [['Churrosy chrupią tak, że słychać je w Zgorzelcu!', 'Churros křupou tak, že je slyšet až ve Zhořelci!'], ['Lepsze niż w Hiszpanii. Tak przynajmniej sobie wyobrażam.', 'Lepší než ve Španělsku. Aspoň si to tak představuju.'], ['Zniknęły, zanim telefon zrobił zdjęcie.', 'Zmizely dřív, než je telefon stihl vyfotit.']],
    cs: ['Křupou víc než sníh pod botama. Paráda!', 'Kvůli těm churros jsme jeli z Liberce. Stálo to za to.', 'Jedna porce nestačí. Dvě taky ne.'],
    en: [['Crispy, sugary, gone in 30 seconds.', 'Křupavé, sladké a za 30 vteřin pryč.'], ['Came for the Christmas tree, stayed for the churros.', 'Přišli jsme kvůli stromku, zůstali kvůli churros.'], ['My diet and I are no longer on speaking terms.', 'Já a moje dieta už spolu nemluvíme.']],
  },
  poffertjes: {
    de: [['Kleine Pfannkuchen, großes Glück.', 'Malé lívanečky, velké štěstí.'], ['Fluffig wie frischer Schnee!', 'Nadýchané jako čerstvý sníh!']],
    pl: [['Małe naleśniczki, a radość ogromna.', 'Malé lívanečky, ale obrovská radost.'], ['Puszyste jak chmurka. Biorę dokładkę!', 'Nadýchané jako obláček. Dávám si repete!']],
    cs: ['Lívanečky jako od babičky, jen je nemusím umývat po sobě.', 'Nadýchané, teplé a moc jich nezbylo.'],
    en: [['Tiny pancakes, huge smile.', 'Maličké lívanečky, obrovský úsměv.'], ['Fluffy little clouds of joy.', 'Nadýchané obláčky radosti.']],
  },
  apfelkrapfen: {
    de: [['Apfelkrapfen wie bei Oma. Und Oma war streng!', 'Apfelkrapfen jako od babičky. A babička byla přísná!'], ['Zimt, Apfel, warm. Mehr braucht der Winter nicht.', 'Skořice, jablko, teplo. Víc zima nepotřebuje.']],
    pl: [['Pączki z jabłkiem pachną na cały rynek!', 'Jablečné koblížky voní přes celé náměstí!'], ['Trzy sztuki to dokładnie o trzy za mało.', 'Tři kusy jsou přesně o tři méně, než bych chtěl.']],
    cs: ['Jablko, skořice a mám cukr až na čepici. Super!', 'Koblížky za jedna. Teda za pět hvězd.'],
    en: [['Warm apple, cinnamon sugar, instant Christmas.', 'Teplé jablko, skořicový cukr a hned jsou Vánoce.'], ['I have sugar on my nose and zero regrets.', 'Mám cukr na nose a ničeho nelituju.']],
  },
  kakao: {
    de: [['Der Kakao hat meine Finger gerettet.', 'Kakao mi zachránilo prsty.'], ['So dick und schokoladig, der Löffel steht fast!', 'Tak husté a čokoládové, že v něm skoro stojí lžička!']],
    pl: [['Kakao rozgrzało mnie aż po skarpetki.', 'Kakao mě zahřálo až po ponožky.'], ['Najlepsza czekolada na jarmarku, serio.', 'Nejlepší čokoláda na trhu, vážně.']],
    cs: ['Horká čokoláda, která zahřeje i tchyni.', 'Konečně kakao, které chutná po čokoládě.'],
    en: [['Hot chocolate so good I forgot it was freezing.', 'Tak dobrá čokoláda, že mráz nebyl vůbec cítit.'], ['A hug in a cup.', 'Objetí v hrnku.']],
  },
  top: {   // 5★, about the stall
    de: [['Super nett, super lecker. Wir kommen wieder!', 'Moc milí, moc dobré. Přijdeme zas!'], ['Vater und Sohn am Stand, einfach herzlich.', 'Táta se synem u stánku, prostě srdeční.']],
    pl: [['Pan Dawid to skarb tego jarmarku.', 'Pan Dawid je poklad tohohle trhu.'], ['Miło, szybko, pysznie. Polecam!', 'Milé, rychlé, výborné. Doporučuju!']],
    cs: ['Nejlepší stánek na trhu a ani nemusíte umět německy.', 'Táta se synem jsou skvělá dvojka. Pět hvězd!'],
    en: [['Best stall on the whole market. No contest.', 'Nejlepší stánek na celém trhu. Bez debat.'], ['The dad is a legend. The food too.', 'Ten táta je legenda. A jídlo taky.']],
  },
  good: {   // 4★
    de: [['Sehr lecker, nur die Portion könnte größer sein.', 'Moc dobré, jen porce by mohla být větší.'], ['Fast perfekt. Ein Stern fehlt, weil ich nichts mehr übrig habe.', 'Skoro dokonalé. Hvězda chybí, protože už mi nic nezbylo.'], ['Schmeckt gut, die Schlange war lang.', 'Chutná dobře, fronta byla dlouhá.']],
    pl: [['Bardzo dobre, ale serwetka by się przydała.', 'Moc dobré, ale hodil by se ubrousek.'], ['Smaczne! Gwiazdka mniej, bo zmarzły mi nogi.', 'Dobré! O hvězdu míň, protože mi zmrzly nohy.']],
    cs: ['Moc dobré, jen mám cukr úplně všude.', 'Fajn stánek. Pátou hvězdu dám, až bude i stolek k sezení.', 'Chuťově super, porce klidně větší.'],
    en: [['Really tasty. Lost one star to my sugary gloves.', 'Opravdu dobré. O hvězdu míň za rukavice od cukru.'], ['Great snack, slightly smaller than my appetite.', 'Skvělá svačina, jen o něco menší než můj hlad.']],
  },
  ok: {   // 3★
    de: [['Ganz okay. Mit etwas mehr Übung wird das was.', 'Celkem ujde. Ještě trochu cviku a bude to ono.'], ['War in Ordnung, aber nicht ganz auf den Punkt.', 'Bylo to v pořádku, ale ne úplně akorát.']],
    pl: [['Może być. Bywało lepiej, bywało gorzej.', 'Může být. Už bylo líp i hůř.'], ['W porządku, ale mogło być dopieczone lepiej.', 'V pořádku, ale mohlo být líp udělané.']],
    cs: ['Ujde to. Hlad to zahnalo, nadšení nepřišlo.', 'Průměr. Příště to chce lépe pohlídat čas.'],
    en: [['It was fine. Just fine.', 'Bylo to fajn. Jenom fajn.'], ['Decent, but the timing was a bit off.', 'Slušné, ale načasování trochu ujelo.']],
  },
  burnt: {
    de: [['Schwarz wie die Nacht über Görlitz. Leider auch so bitter.', 'Černé jako noc nad Görlitzem. A bohužel i tak hořké.'], ['Ich habe Kohle bestellt? Nein. Bekommen? Ja.', 'Objednávka uhlí? Ne. Dodávka uhlí? Ano.']],
    pl: [['Święty Mikołaj może tym obdarować niegrzeczne dzieci.', 'Tohle může Mikuláš nadělit zlobivým dětem.'], ['Spalone. Nawet gołębie odmówiły.', 'Spálené. Odmítli to i holubi.']],
    cs: ['Spálené na uhel. Aspoň mám čím zatopit.', 'Hasiči by z toho měli radost, já ne.'],
    en: [['I ordered a snack, not charcoal.', 'Měla to být svačina, ne dřevěné uhlí.'], ['Burnt. My smoke alarm gave it five stars.', 'Spálené. Můj hlásič kouře dal pět hvězd.']],
  },
  raw: {
    de: [['Innen noch Teig. Bitte länger backen!', 'Uvnitř ještě těsto. Prosím, nechte to déle!'], ['Das hat die Pfanne wohl nur aus der Ferne gesehen.', 'Tohle vidělo teplo asi jenom z dálky.']],
    pl: [['Surowe w środku. Ciasto jeszcze mówiło dzień dobry.', 'Uvnitř syrové. Těsto ještě zdravilo.'], ['Za krótko, zdecydowanie za krótko.', 'Moc krátce, rozhodně moc krátce.']],
    cs: ['Uvnitř syrové. Chtělo to ještě chvilku.', 'Těsto bylo tak čerstvé, že nebylo ani hotové.'],
    en: [['Still raw inside. Patience, chef!', 'Uvnitř pořád syrové. Trpělivost, šéfe!'], ['The dough and I both needed more time.', 'Těsto i já jsme potřebovali víc času.']],
  },
  slow: {
    de: [['Lecker, aber ich bin beim Warten fast festgefroren.', 'Dobré, ale při čekání mi skoro přimrzly boty.']],
    pl: [['Dobre, ale czeka się dłużej niż na autobus.', 'Dobré, ale čeká se tu déle než na autobus.']],
    cs: ['Dobré, ale ve frontě je po mně vystátý důlek.'],
    en: [['Tasty, but I grew a snow hat while waiting.', 'Dobré, ale při čekání mi narostla čepice ze sněhu.']],
  },
  change: {
    de: [['Leckeres Essen und zu viel Wechselgeld. Mein Lieblingsstand!', 'Dobré jídlo a vrátili mi víc peněz. Můj oblíbený stánek!']],
    pl: [['Wydali mi za dużo reszty. Wracam jutro!', 'Vrátili mi víc, než měli. Zítra jdu znovu!']],
    cs: ['Vrátili mi víc, než měli. Pět hvězd a zítra jsem tu zas!'],
    en: [['They gave me too much change. Ten out of ten.', 'Vrátili mi moc drobných. Deset z deseti.']],
  },
  angry: {
    de: [['Unfreundlich! Da gehe ich lieber zum Bratwurststand.', 'Nepříjemní! To radši půjdu ke stánku s klobásou.']],
    pl: [['Głód został, humor zniknął. Nie polecam.', 'Hlad zůstal, nálada zmizela. Nedoporučuju.']],
    cs: ['Drzá obsluha. Jdu si dát langoš.'],
    en: [['Left hungry and annoyed. Would not queue again.', 'Odcházím s hladem a naštvaně. Podruhé už do fronty nejdu.']],
  },
};
// guests with their own opinion when they were happy (4–5★)
const OWN = {
  schulze: ['Hmpf. Man kann es essen. Ich komme morgen wieder.', 'Hmpf. Dá se to jíst. Zítra přijdu zas.'],
  inspector: ['Hygiene einwandfrei, Geschmack ebenfalls. Privat komme ich auch.', 'Hygiena bez závad, chuť také. Přijdu i soukromě.'],
  influencer: ['Literally iconic!! My followers are already on the train.', 'Doslova ikonické!! Moji followeři už sedí ve vlaku.'],
  mama: ['Moi chłopcy! Pyszne. Ale czapki noście!', 'Moji kluci! Výborné. Ale noste čepice!'],
  krause: ['Als Chefkoch sage ich: Respekt.', 'Jako šéfkuchař říkám: respekt.'],
  mraz: ['Lidi, tohle musíte zkusit! Odkaz na stánek je v popisku.', null],
  dragon: ['ROAR! Würde wieder herfliegen.', 'ROAR! Klidně sem zase přiletím.'],
  ace: ['The usual. Perfect.', 'To co vždycky. Dokonalé.'],
};

// how many stars and why. c: customer, q: average quality 0–1, o: { loss, angry }
export function rate(c, q, o = {}){
  if (o.angry) return { s: 1, why: 'angry' };
  let s = q > .9 ? 5 : q > .72 ? 4 : q > .5 ? 3 : q > .28 ? 2 : 1, why = null;
  if (c.burnt){ s = Math.min(s, 2); why = 'burnt'; } else if (c.raw){ s = Math.min(s, 2); why = 'raw'; }
  else {
    if ((c.waited || 0) > 300){ s--; why = 'slow'; }
    if (c.moodScore < -2) s--; else if (c.moodScore > 1 && s < 5) s++;
    if (o.loss && s >= 4){ s = 5; why = 'change'; }
    if (!why && s === 5 && !c.special && !c.rare && Math.random() < (c.kind === 'rude' ? .5 : .12)) s = 4;   // nobody pleases everyone
  }
  s = Math.max(1, Math.min(5, s));
  if (why === 'slow' && s < 3) why = 'ok';
  return { s, why: why || (s === 5 ? 'top' : s === 4 ? 'good' : 'ok') };
}
let lastT = [];
export function makeReview(c, q, o){
  const { s, why } = rate(c, q, o), own = s >= 4 && OWN[c.special || c.rare?.id];
  let t = own;
  if (!t){
    const key = why === 'top' && Math.random() < .75 ? c.order[0]?.type : why, L = (TXT[key] || TXT.top)[c.lang] || TXT.top.en;
    const fresh = L.filter(x => !lastT.includes(Array.isArray(x) ? x[0] : x)); t = pick(fresh.length ? fresh : L); if (!Array.isArray(t)) t = [t, null];
    lastT = [...lastT.slice(-11), t[0]];
  }
  return { t: Date.now(), n: c.name, l: c.lang, s, x: t[0], tr: t[1] || null };
}
export function addReview(S, r){
  S.reviews = [...(S.reviews || []), r].slice(-REV_KEEP);
  const R = S.rev || (S.rev = { n: 0, sum: 0 }); R.n++; R.sum += r.s;
  const L = S.life || (S.life = {}); if (r.s === 5){ L.five = (L.five || 0) + 1; L.run5 = (L.run5 || 0) + 1; L.best5 = Math.max(L.best5 || 0, L.run5); } else L.run5 = 0;
}
export const bump = (S, k, n = 1) => { const L = S.life || (S.life = {}); L[k] = (L[k] || 0) + n; };
export const avg = R => R?.n ? (R.sum / R.n).toFixed(1).replace('.', ',') : null;
export const starsHTML = s => `<span class="rv-stars" role="img" aria-label="${s} z 5 hvězdiček">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= s ? 'on' : ''}" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join('')}</span>`;

// ---------- badges ----------
export const TIER = { b: { cs: 'Bronzový', col: '#d58a54' }, s: { cs: 'Stříbrný', col: '#c3cedb' }, g: { cs: 'Zlatý', col: '#f2b84b' } };
const life = k => S => S.life?.[k] || 0, idx = S => S.index || {};
const PARTA = RARES.filter(r => r.cat === 'parta').map(r => r.id), LEG = RARES.filter(r => r.rarity === 'legend').map(r => r.id);
const has = ids => S => ids.filter(i => idx(S)[i]).length;
// { id, group, tier, icon, name, text, need, get(save) → how far the player is }
export const BADGES = [
  { id: 'first', g: 'Stánek', t: 'b', i: 'stall', n: 'Otevřeno!', d: 'Obsluž prvního zákazníka', need: 1, get: life('served') },
  { id: 'served50', g: 'Stánek', t: 's', i: 'users', n: 'Známá firma', d: 'Obsluž 50 zákazníků', need: 50, get: life('served') },
  { id: 'served250', g: 'Stánek', t: 'g', i: 'users', n: 'Legenda Untermarktu', d: 'Obsluž 250 zákazníků', need: 250, get: life('served') },
  { id: 'school', g: 'Stánek', t: 's', i: 'run', n: 'Školní jídelna', d: 'Obsluž 15 lidí ze školních tříd', need: 15, get: life('school') },
  { id: 'story', g: 'Stánek', t: 'g', i: 'flag', n: 'Veselé Vánoce, tati', d: 'Dohraj celý příběh', need: 1, get: S => S.story?.done ? 1 : 0 },
  { id: 'churros25', g: 'Kuchyně', t: 'b', i: 'churros', n: 'Kluk od lisu', d: 'Prodej 25 porcí churros', need: 25, get: life('churros') },
  { id: 'churros100', g: 'Kuchyně', t: 'g', i: 'churros', n: 'Král churros', d: 'Prodej 100 porcí churros', need: 100, get: life('churros') },
  { id: 'poff25', g: 'Kuchyně', t: 's', i: 'poff', n: 'Pan Lívaneček', d: 'Prodej 25 porcí lívanečků', need: 25, get: life('poffertjes') },
  { id: 'krapf25', g: 'Kuchyně', t: 's', i: 'donut', n: 'Jablečný mistr', d: 'Prodej 25 porcí Apfelkrapfen', need: 25, get: life('apfelkrapfen') },
  { id: 'kakao25', g: 'Kuchyně', t: 's', i: 'cup', n: 'Zahřívač rukou', d: 'Prodej 25 horkých čokolád', need: 25, get: life('kakao') },
  { id: 'perfect30', g: 'Kuchyně', t: 's', i: 'chef', n: 'Zlaté ruce', d: 'Vydej 30 objednávek bez chybičky', need: 30, get: life('perfect') },
  { id: 'burnt', g: 'Kuchyně', t: 'b', i: 'fire', n: 'Uhlíř', d: 'Prodej něco spáleného', need: 1, get: life('burnt') },
  { id: 'money1000', g: 'Kasa a sláva', t: 'g', i: 'coin', n: 'Tisícovka v kase', d: 'Měj našetřeno 1000 €', need: 1000, get: S => Math.max(0, Math.floor(S.money || 0)) },
  { id: 'change15', g: 'Kasa a sláva', t: 's', i: 'register', n: 'Sedí to na cent', d: 'Vrať 15× drobné úplně přesně', need: 15, get: life('change') },
  { id: 'five10', g: 'Kasa a sláva', t: 'b', i: 'star', n: 'Oblíbený stánek', d: 'Získej 10 pětihvězdičkových recenzí', need: 10, get: life('five') },
  { id: 'row5', g: 'Kasa a sláva', t: 'g', i: 'spark', n: 'Pětkrát pět', d: 'Získej 5 pětihvězdičkových recenzí za sebou', need: 5, get: life('best5') },
  { id: 'insta20', g: 'Kasa a sláva', t: 's', i: 'insta', n: 'Místní influencer', d: 'Dej Instagram 20 lidem', need: 20, get: life('insta') },
  { id: 'idx1', g: 'Sbírka lidí', t: 'b', i: 'cards', n: 'Vzácná návštěva', d: 'Obsluž prvního vzácného zákazníka', need: 1, get: S => Object.keys(idx(S)).length },
  { id: 'legend', g: 'Sbírka lidí', t: 's', i: 'spark', n: 'Setkání s legendou', d: 'Obsluž legendárního zákazníka', need: 1, get: has(LEG) },
  { id: 'parta', g: 'Sbírka lidí', t: 'g', i: 'hands', n: 'Celá parta', d: 'Obsluž všechny z party', need: PARTA.length, get: has(PARTA) },
  { id: 'idxall', g: 'Sbírka lidí', t: 'g', i: 'cards', n: 'Znám tu každého', d: 'Doplň celý Index lidí', need: RARES.length, get: has(RARES.map(r => r.id)) },
];
// returns the badges earned since the last check (and writes them into the save)
export function checkBadges(S){
  if (!S) return []; const B = S.badges || (S.badges = {}), out = [];
  for (const b of BADGES) if (!B[b.id] && b.get(S) >= b.need){ B[b.id] = Date.now(); out.push(b); }
  return out;
}
export const badgeCount = S => BADGES.filter(b => S?.badges?.[b.id]).length;
export const badgeHTML = (b, S) => {
  const on = !!S?.badges?.[b.id], v = Math.min(b.need, b.get(S || {}));
  return `<div class="bdg ${on ? 'on' : ''}" style="--rc:${TIER[b.t].col}"><div class="bdg-ico">${ic(b.i)}</div><div class="bdg-txt"><b>${b.n}</b><small>${b.d}</small>${on ? `<em>${ic('check')}${TIER[b.t].cs}</em>` : `<div class="bdg-bar"><i style="width:${v / b.need * 100}%"></i></div><em>${v} / ${b.need}</em>`}</div></div>`;
};
export function badgesHTML(S){
  return [...new Set(BADGES.map(b => b.g))].map(g => `<h3>${g}</h3><div class="bdg-grid">${BADGES.filter(b => b.g === g).map(b => badgeHTML(b, S)).join('')}</div>`).join('');
}
const LANG = { de: 'německy', pl: 'polsky', cs: 'česky', en: 'anglicky' };
export const reviewHTML = r => `<div class="rv"><div class="rv-top"><b>${esc(r.n)}</b>${starsHTML(+r.s || 0)}</div><p>${esc(r.tr || r.x)}</p>${r.tr ? `<small lang="${esc(r.l)}">${LANG[r.l] || ''}: ${esc(r.x)}</small>` : ''}</div>`;
export function reviewsHTML(S){
  const R = S?.rev, L = [...(S?.reviews || [])].reverse();
  if (!L.length) return '<div class="empty">Zatím žádné recenze. Obsluž pár zákazníků a uvidíš, co o stánku napíšou.</div>';
  const n = L.length, bars = [5, 4, 3, 2, 1].map(s => { const k = L.filter(r => r.s === s).length; return `<div><span>${s}</span><div class="bdg-bar"><i style="width:${k / n * 100}%"></i></div><span>${k}</span></div>`; }).join('');
  return `<div class="rv-sum"><div class="rv-big"><b>${avg(R)}</b>${starsHTML(Math.round(R.sum / R.n))}<small>Recenzí celkem: ${R.n}</small></div><div class="rv-bars">${bars}<small>Posledních ${n}</small></div></div><div class="rv-list">${L.map(reviewHTML).join('')}</div>`;
}
// two saves of the same player (used by Auth.merge)
export function mergeProgress(r, a, b){
  const A = a.life || {}, B = b.life || {};
  if (a.life || b.life){ r.life = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) r.life[k] = Math.max(A[k] || 0, B[k] || 0); }
  if (a.badges || b.badges){ r.badges = { ...(a.badges || {}) }; for (const [k, t] of Object.entries(b.badges || {})) r.badges[k] = Math.min(r.badges[k] || Infinity, t); }
  if (a.rev || b.rev) r.rev = { ...((a.rev?.n || 0) >= (b.rev?.n || 0) ? a.rev : b.rev) };
  if (a.reviews || b.reviews){ const seen = new Set(); r.reviews = [...(a.reviews || []), ...(b.reviews || [])].filter(x => { const k = x.t + '|' + x.n; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x.t - y.t).slice(-REV_KEEP); }
  return r;
}
