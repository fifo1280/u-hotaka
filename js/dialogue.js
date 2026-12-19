// Phrase banks (de / pl / cs / en) with Czech translation + item naming
import { EXTRA, HOTAK, forGender, DAWID_EXTRA, OFFLINE_EXTRA, OFFLINE_EXTRA_INTENTS } from './hlasky.js';
export { EXTRA, HOTAK, forGender };
export const FLAGS = { de: '🇩🇪', pl: '🇵🇱', cs: '🇨🇿', en: '🇬🇧' };
export const LANG_NAMES = { de: 'Deutsch', pl: 'Polski', cs: 'Čeština', en: 'English' };

export const NAMES = {
  de: { m: ['Klaus', 'Jürgen', 'Lukas', 'Felix', 'Herr Schulze', 'Matthias', 'Uwe', 'Jonas', 'Opa Horst', 'Tobias'], f: ['Sabine', 'Anja', 'Lena', 'Frau Müller', 'Heike', 'Mia', 'Oma Gisela', 'Katrin', 'Emma', 'Ursula'] },
  pl: { m: ['Tomek', 'Marek', 'Pan Zbigniew', 'Kuba', 'Krzysiek', 'Bartek', 'Pan Janusz', 'Wojtek', 'Piotrek', 'Dziadek Stefan'], f: ['Kasia', 'Ania', 'Pani Grażyna', 'Ola', 'Magda', 'Basia', 'Zuzia', 'Babcia Halina', 'Agnieszka', 'Natalia'] },
  cs: { m: ['Pepa', 'Honza', 'Pan Novák', 'Tonda', 'Láďa', 'Kuba', 'Děda Vašek', 'Mirek', 'Ondra', 'Standa'], f: ['Jana', 'Petra', 'Paní Dvořáková', 'Klára', 'Lucka', 'Bára', 'Babička Věra', 'Tereza', 'Eliška', 'Monika'] },
  en: { m: ['James', 'Oliver', 'Mike', 'Tom', 'Grandpa Bill', 'Ethan', 'Jack', 'Liam'], f: ['Emily', 'Sophie', 'Grace', 'Olivia', 'Granny Rose', 'Chloe', 'Megan', 'Ava'] },
};

export const MENU = {
  churros: { label: 'Churros', icon: '🥖', price: 5, variants: ['none', 'cokolada', 'bila', 'nutella', 'oreo', 'karamel'] },
  poffertjes: { label: 'Lívanečky', icon: '🥞', price: 5, variants: ['cukr', 'nutella', 'jahody'] },
  apfelkrapfen: { label: 'Apfelkrapfen', icon: '🍩', price: 4.5, variants: ['skorice'] },
  kakao: { label: 'Horká čokoláda', icon: '☕', price: 3.5, variants: ['none'] },
};
export const VARIANT_CS = { none: '', cokolada: 'čokoláda', bila: 'bílá čoko', nutella: 'Nutella', oreo: 'Oreo', karamel: 'karamel', cukr: 'cukr + máslo', jahody: 'jahody', skorice: 'skořicový cukr' };
export function itemPrice(it){ let p = MENU[it.type].price; if (it.type === 'churros' && it.v !== 'none') p += 1; if (it.type === 'poffertjes' && it.v !== 'cukr') p += .5; return p; }
export function itemLabel(it){ const v = VARIANT_CS[it.v]; return MENU[it.type].label + (v ? ' · ' + v : ''); }

const IT = {
  de: (it) => ({
    churros: it.v === 'none' ? 'Churros mit Zucker' : 'Churros mit ' + { cokolada: 'Schokosoße', bila: 'weißer Schokolade', nutella: 'Nutella', oreo: 'Oreo-Creme', karamel: 'Karamell' }[it.v],
    poffertjes: 'Poffertjes mit ' + { cukr: 'Puderzucker und Butter', nutella: 'Nutella', jahody: 'Erdbeeren' }[it.v],
    apfelkrapfen: 'Apfelkrapfen mit Zimtzucker', kakao: 'eine heiße Schokolade' })[it.type],
  pl: (it) => ({
    churros: it.v === 'none' ? 'churrosy z cukrem' : 'churrosy z ' + { cokolada: 'sosem czekoladowym', bila: 'białą czekoladą', nutella: 'Nutellą', oreo: 'Oreo', karamel: 'karmelem' }[it.v],
    poffertjes: 'poffertjesy z ' + { cukr: 'cukrem pudrem i masłem', nutella: 'Nutellą', jahody: 'truskawkami' }[it.v],
    apfelkrapfen: 'pączki jabłkowe z cynamonem', kakao: 'gorącą czekoladę' })[it.type],
  cs: (it) => ({
    churros: it.v === 'none' ? 'churros s cukrem' : 'churros s ' + { cokolada: 'čokoládou', bila: 'bílou čokoládou', nutella: 'Nutellou', oreo: 'Oreem', karamel: 'karamelem' }[it.v],
    poffertjes: 'lívanečky s ' + { cukr: 'cukrem a máslem', nutella: 'Nutellou', jahody: 'jahodami' }[it.v],
    apfelkrapfen: 'jablečné koblížky se skořicí', kakao: 'horkou čokoládu' })[it.type],
  en: (it) => ({
    churros: it.v === 'none' ? 'churros with sugar' : 'churros with ' + { cokolada: 'chocolate sauce', bila: 'white chocolate', nutella: 'Nutella', oreo: 'Oreo cream', karamel: 'caramel' }[it.v],
    poffertjes: 'poffertjes with ' + { cukr: 'powdered sugar and butter', nutella: 'Nutella', jahody: 'strawberries' }[it.v],
    apfelkrapfen: 'apple fritters with cinnamon sugar', kakao: 'a hot chocolate' })[it.type],
};
export function itemText(lang, it){ return IT[lang](it); }
function list(lang, items){ const and = { de: ' und ', pl: ' i ', cs: ' a ', en: ' and ' }[lang]; return items.map(i => itemText(lang, i)).join(and); }

// [original-template per lang..., czech translation]
const B = {
  order: {
    de: ['Hallo! Ich hätte gern {x}, bitte.', 'Guten Abend! Einmal {x}, bitte.', 'Na, ihr zwei! {X}, bitte – mir ist so kalt!', 'Grüß Gott! Für mich {x}, danke.', 'Ähm… {x}. Ja, genau das.'],
    pl: ['Dzień dobry! Poproszę {x}.', 'Cześć chłopaki! Dla mnie {x}, proszę.', 'O, Polacy! Super. Poproszę {x}.', 'Dobry wieczór, {x} poproszę.', 'Hmm… dobra, {x}. Tylko szybko, bo zimno!'],
    cs: ['Dobrý večer! Dal bych si {x}.', 'Ahoj! Jednou {x}, prosím.', 'Čau kluci! Pro mě {x}.', 'Dobrý den, prosila bych {x}.', 'Hmm… tak {x}. Jo, to beru!'],
    en: ['Hi there! Can I get {x}, please?', 'Evening! One {x}, please.', 'Oh, that smells amazing! {X}, please.', 'Hello! I\'ll have {x}, thanks.', 'Umm… {x}? Yes, that one!'],
    tr: ['Ahoj! Chtěl/a bych {x}, prosím.', 'Dobrý večer! Jednou {x}, prosím.', '{tr0}', 'Dobrý den! Pro mě {x}, díky.', 'Ehm… {x}. Jo, přesně to.'],
  },
  greet: {
    de: ['Frohe Weihnachten!', 'Schöner Markt hier, oder?', 'Puh, ist das kalt heute!'], pl: ['Wesołych Świąt!', 'Ale tu pięknie!', 'Ale dziś zimno!'],
    cs: ['Veselé Vánoce!', 'Tady je to krásný, co?', 'Ty jo, to je dneska zima!'], en: ['Merry Christmas!', 'Lovely market, isn\'t it?', 'Blimey, it\'s cold today!'],
    tr: ['Veselé Vánoce!', 'Hezký trh, co?', 'Brr, dneska je ale zima!'],
  },
  wait: {
    de: ['Dauert das noch lange?', 'Hallo? Ich warte hier!', 'Ich erfriere gleich…'], pl: ['Długo jeszcze?', 'Halo? Czekam tu!', 'Zaraz zamarznę…'],
    cs: ['Bude to ještě dlouho?', 'Haló? Já tu čekám!', 'Za chvíli tu zmrznu…'], en: ['Is this going to take long?', 'Hello? Still waiting here!', 'I\'m freezing to death…'],
    tr: ['Bude to ještě dlouho?', 'Haló? Já tu čekám!', 'Za chvíli tu zmrznu…'],
  },
  thanks: {
    de: ['Danke schön! Frohe Weihnachten!', 'Super, danke!', 'Lecker! Tschüss!'], pl: ['Dziękuję! Wesołych Świąt!', 'Super, dzięki!', 'Pycha! Do widzenia!'],
    cs: ['Děkuju! Krásné svátky!', 'Super, díky!', 'Mňam! Nashle!'], en: ['Thank you! Merry Christmas!', 'Brilliant, cheers!', 'Yum! Bye!'],
    tr: ['Děkuju! Veselé Vánoce!', 'Super, díky!', 'Mňam! Nashle!'],
  },
  great: {
    de: ['Wow, die besten Churros in ganz Sachsen!', 'Perfekt! Hier, ein bisschen Trinkgeld.', 'Ein Traum! Ich komme morgen wieder!'], pl: ['Matko, najlepsze w całej Saksonii!', 'Idealne! Masz, napiwek.', 'Bajka! Jutro wracam!'],
    cs: ['Páni, nejlepší v celým Sasku!', 'Perfektní! Tady máte dýško.', 'Sen! Zítra přijdu zas!'], en: ['Wow, best in all of Saxony!', 'Perfect! Here\'s a little tip.', 'Dreamy! I\'ll be back tomorrow!'],
    tr: ['Páni, nejlepší v celém Sasku!', 'Perfektní! Tady je dýško.', 'Paráda! Zítra přijdu znovu!'],
  },
  bad: {
    de: ['Die sind ja verbrannt!', 'Na ja… schon mal besser gegessen.', 'Roh in der Mitte? Echt jetzt?'], pl: ['Przecież to spalone!', 'No… jadłem lepsze.', 'Surowe w środku? Serio?'],
    cs: ['Vždyť je to spálený!', 'No… jedl jsem i lepší.', 'Uvnitř syrový? Vážně?'], en: ['These are burnt!', 'Well… I\'ve had better.', 'Raw in the middle? Really?'],
    tr: ['Vždyť je to spálené!', 'No… jedl/a jsem lepší.', 'Uvnitř syrové? Vážně?'],
  },
  wrong: {
    de: ['Das hab ich nicht bestellt!', 'Nein, nein – das ist falsch!'], pl: ['Ja tego nie zamawiałem!', 'Nie, nie – to nie to!'],
    cs: ['Tohle jsem si neobjednal!', 'Ne, ne – to je špatně!'], en: ['That\'s not what I ordered!', 'No, no – that\'s wrong!'],
    tr: ['Tohle jsem si neobjednal/a!', 'Ne, ne – to je špatně!'],
  },
  leave: {
    de: ['Unglaublich. Ich gehe!', 'Pff, dann eben Glühwein.'], pl: ['Niewiarygodne. Idę sobie!', 'Phi, to idę na grzańca.'],
    cs: ['Neuvěřitelný. Jdu pryč!', 'Pff, tak si dám svařák jinde.'], en: ['Unbelievable. I\'m off!', 'Pff, I\'ll get mulled wine instead.'],
    tr: ['Neuvěřitelné. Odcházím!', 'Pff, tak si dám radši svařák.'],
  },
  insulted_nice: {
    de: ['Wie bitte?! So redet man nicht mit Kunden!', 'Unverschämt! Das schreibe ich auf Google!'], pl: ['Słucham?! Tak się nie mówi do klientów!', 'Bezczelność! Napiszę to w Google!'],
    cs: ['Prosím?! Takhle se se zákazníky nemluví!', 'Drzost! To napíšu na Google!'], en: ['Excuse me?! That\'s no way to talk to customers!', 'How rude! I\'m leaving a review!'],
    tr: ['Prosím?! Takhle se se zákazníky nemluví!', 'Drzost! Napíšu to do recenze na Googlu!'],
  },
  insulted_rude: {
    de: ['Ja ja, schon gut… ich hab\'s verdient.', 'Hehe, ihr Polen habt Feuer!'], pl: ['Dobra, dobra… zasłużyłem.', 'Hehe, ale temperament!'],
    cs: ['Jo jo, dobře… zasloužil jsem si to.', 'Hehe, vy máte ale temperament!'], en: ['Alright, alright… fair enough.', 'Haha, you\'ve got spirit!'],
    tr: ['Jo jo, dobře… zasloužil/a jsem si to.', 'Hehe, vy máte ale temperament!'],
  },
  rude: {
    de: ['Fünf Euro?! Für frittierten Teig? Halsabschneider!', 'Geht das auch schneller, ihr Schnecken?', 'Bei uns in Dresden ist alles besser.'],
    pl: ['Pięć euro?! Za smażone ciasto? Złodzieje!', 'Szybciej się nie da, ślimaki?', 'W Warszawie to by było lepsze.'],
    cs: ['Pět euro?! Za smažený těsto? Zloději!', 'Nešlo by to rychlejc, šneci?', 'U nás v Praze je všechno lepší.'],
    en: ['Five euros?! For fried dough? Robbery!', 'Could you go any slower, snails?', 'Back home it\'s all better anyway.'],
    tr: ['Pět eur?! Za smažené těsto? Zloději!', 'Nešlo by to rychleji, šneci?', 'U nás doma je všechno lepší.'],
  },
  haggle: {
    de: ['Geht\'s nicht billiger? Ich bin Student!', 'Krieg ich Rabatt, wenn ich nett lächle?'], pl: ['Taniej się nie da? Jestem studentem!', 'Dostanę zniżkę za uśmiech?'],
    cs: ['Nešlo by to levněji? Jsem student!', 'Dostanu slevu za úsměv?'], en: ['Any discount? I\'m a student!', 'Do I get a discount for smiling?'],
    tr: ['Nešlo by to levněji? Jsem student!', 'Dostanu slevu za úsměv?'],
  },
  change: {
    de: ['Ach nee, doch lieber {x}!'], pl: ['A nie, jednak wolę {x}!'], cs: ['Ále ne, radši {x}!'], en: ['Oh wait, actually {x}!'], tr: ['Ále ne, radši {x}!'],
  },
  small: {
    de: ['Ich komme aus Zgorzelec, gleich über der Neiße!', 'Görlitz ist die schönste Stadt Deutschlands, oder?', 'Wart ihr schon im Kaisertrutz?', 'Hier wurden so viele Filme gedreht – Grand Budapest Hotel!'],
    pl: ['Jestem ze Zgorzelca, zaraz za Nysą!', 'Ładnie tu jak w filmie, co?', 'Długo już tu stoicie?', 'Mój wujek też ma budkę – z obwarzankami!'],
    cs: ['Jsme z Liberce, je to kousek!', 'Tady je to jak z pohádky.', 'Jak dlouho už tu stojíte?', 'Ty churros vypadaj líp než v Praze!'],
    en: ['We came all the way from Manchester!', 'This town looks like a film set!', 'How long have you been doing this?', 'Is it true they filmed Grand Budapest Hotel here?'],
    tr: ['Jsem ze Zhořelce, hned za Nisou!', 'Görlitz je nejkrásnější město Německa, ne?', 'Byli jste už v Kaisertrutzu?', 'Točilo se tu tolik filmů – Grand Budapest Hotel!'],
  },
};
// per-language czech translations for smalltalk differ per language
const SMALL_TR = {
  de: ['Jsem ze Zhořelce, hned za Nisou!', 'Görlitz je nejkrásnější město Německa, ne?', 'Byli jste už v Kaisertrutzu?', 'Točilo se tu tolik filmů – Grand Budapest Hotel!'],
  pl: ['Jsem ze Zhořelce, hned za Nisou!', 'Je tu hezky jako ve filmu, co?', 'Stojíte tu už dlouho?', 'Můj strejda má taky stánek – s preclíky!'],
  cs: ['Jsme z Liberce, je to kousek!', 'Tady je to jak z pohádky.', 'Jak dlouho už tu stojíte?', 'Ty churros vypadají líp než v Praze!'],
  en: ['Přijeli jsme až z Manchesteru!', 'Tohle město vypadá jak filmová kulisa!', 'Jak dlouho už to děláte?', 'Je pravda, že se tu točil Grand Budapest Hotel?'],
};
const ORDER_TR = { // czech meaning per language/template
  de: ['Ahoj! Chtěl/a bych {x}, prosím.', 'Dobrý večer! Jednou {x}, prosím.', 'Nazdar vy dva! {X}, prosím – je mi taková zima!', 'Pozdrav pánbůh! Pro mě {x}, díky.', 'Ehm… {x}. Jo, přesně to.'],
  pl: ['Dobrý den! Prosím {x}.', 'Čau kluci! Pro mě {x}, prosím.', 'Ó, Poláci! Super. Prosím {x}.', 'Dobrý večer, {x} prosím.', 'Hmm… dobře, {x}. Jen rychle, je zima!'],
  cs: null, en: ['Ahoj! Můžu dostat {x}, prosím?', 'Dobrý večer! Jednou {x}, prosím.', 'Ó, to krásně voní! {X}, prosím.', 'Dobrý den! Dám si {x}, díky.', 'Ehm… {x}? Jo, to!'],
};
const RUDE_TR = { de: ['Pět eur?! Za smažené těsto? Vydřiduši!', 'Nešlo by to rychleji, šneci?', 'U nás v Drážďanech je všechno lepší.'], pl: ['Pět eur?! Za smažené těsto? Zloději!', 'Rychleji to nejde, šneci?', 'Ve Varšavě by to bylo lepší.'], cs: null, en: null };

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (s, x) => s.replace('{X}', cap(x)).replace('{x}', x);

// extra lines from hlasky.js: cs = plain string, others = [original, czech]
const xpair = e => typeof e === 'string' ? [e, e] : e;
const recent = {}; // avoid repeating the last few lines of one kind
export function line(kind, lang, opts = {}){
  const bank = B[kind] || {}; const arr = bank[lang] || []; const ex = EXTRA[kind]?.[lang] || [];
  const total = arr.length + ex.length, key = kind + lang, last = recent[key] || (recent[key] = []);
  let i = opts.i; if (i == null){ for (let k = 0; k < 6; k++){ i = Math.floor(Math.random() * total); if (!last.includes(i)) break; } last.push(i); if (last.length > Math.min(5, total - 1)) last.shift(); }
  if (i >= arr.length && ex.length){
    let [o, tr] = xpair(ex[(i - arr.length) % ex.length]);
    if (opts.items){ o = fill(o, list(lang, opts.items)); tr = fill(tr, list('cs', opts.items)); }
    return { text: o, tr: lang === 'cs' ? null : tr };
  }
  let o = arr[i % arr.length], tr;
  if (kind === 'small') tr = SMALL_TR[lang][i % arr.length];
  else if (kind === 'order' && ORDER_TR[lang]) tr = ORDER_TR[lang][i % arr.length];
  else if (kind === 'rude' && RUDE_TR[lang]) tr = RUDE_TR[lang][i % arr.length];
  else tr = bank.tr[i % bank.tr.length];
  if (opts.items){ o = fill(o, list(lang, opts.items)); tr = fill(tr, list('cs', opts.items)); }
  if (lang === 'cs') tr = null; // no translation needed
  return { text: o, tr };
}

// Player (Hoťák) quick lines – he talks Polish (and some Czech/German slang)
export const PLAYER = {
  greet: [['Dzień dobry! Co podać?', 'Dobrý den! Co to bude?'], ['Guten Abend! Was darf\'s sein?', 'Dobrý večer! Co to bude?'], ['Dobrý večer, co si dáte?', null]],
  ask: [['Co dla pana/pani?', 'Co pro vás?'], ['Was möchten Sie?', 'Co si přejete?'], ['What can I get you?', 'Co vám můžu dát?']],
  smalltalk: [['Skąd jesteście?', 'Odkud jste?'], ['Ładny wieczór, co?', 'Hezký večer, co?'], ['Kennen Sie schon unsere Churros?', 'Znáte už naše churros?']],
  insult: [
    ['Spadaj stąd, dziadu!', 'Táhni odsud, dědku!'], ['Ty baranie jeden!', 'Ty berane jeden!'], ['Kurde, weź się ogarnij!', 'Sakra, vzpamatuj se!'],
    ['Idź w cholerę!', 'Jdi do háje!'], ['Zamknij się i płać!', 'Drž hubu a plať!'], ['Ty pajacu!', 'Ty šašku!'],
    ['Halt die Klappe, du Pfeife!', 'Drž klapačku, ty nýmande!'], ['Ty vole, vypadni!', null], ['Kurwa mać, człowieku!', 'Do prdele, člověče!'],
  ],
};

// Dawid's comments (Polish + Czech)
export const DAWID = {
  perfect: [['Pięknie, synku! Jak u babci!', 'Krása, synku! Jak u babičky!'], ['No i to rozumiem!', 'No a tomu já rozumím!'], ['Złote jak trzeba!', 'Zlatavé, jak má být!']],
  burnt: [['Hoťák! Spaliłeś to, matko jedyna!', 'Hoťáku! Spálils to, panebože!'], ['Węgiel sprzedajemy czy churrosy?', 'Prodáváme uhlí, nebo churros?']],
  raw: [['Surowe! Do oleju z tym!', 'Syrové! Zpátky do oleje!']],
  slow: [['Szybciej, ludzie czekają!', 'Rychleji, lidi čekají!'], ['Ruszaj się, synku, kolejka!', 'Hni sebou, synku, fronta!']],
  insult_ok: [['Hehe, dobrze mu powiedziałeś!', 'Hehe, dobře jsi mu to řekl!']],
  insult_bad: [['Hoťák! Tak nie wolno do klientów!', 'Hoťáku! Takhle se se zákazníky nemluví!'], ['Matka by się wstydziła!', 'Máma by se styděla!']],
  money: [['Kasa się zgadza!', 'Kasa sedí!'], ['Dziękujemy, zapraszamy!', 'Děkujeme, přijďte zas!']],
  restock: [['Dołożę pączków, chwileczkę.', 'Doplním koblížky, moment.']],
  idle: [['Ale zimno… a w Polsce to dopiero!', 'To je zima… a to teprv v Polsku!'], ['Synku, w tym roku kupimy większą budę.', 'Synku, letos si koupíme větší budku.'], ['Pamiętasz, jak zaczynaliśmy w Bolesławcu?', 'Pamatuješ, jak jsme začínali v Boleslavci?']],
};
export const pick = a => a[Math.floor(Math.random() * a.length)];

// merge extra banks (hlasky.js)
for (const k of ['greet', 'ask', 'smalltalk', 'insult']) PLAYER[k].push(...HOTAK[k]);
for (const k in DAWID_EXTRA) (DAWID[k] || (DAWID[k] = [])).push(...DAWID_EXTRA[k]);

// ---------- offline "brain": intent → replies (used when no AI engine is free right now) ----------
export const OFFLINE_INTENTS = [
  ['howareyou', /jak se máš|jak je|wie geht|jak się masz|how are you|co děláš|was machst/i],
  ['from', /odkud|woher|skąd|where.*from/i],
  ['thanks', /díky|děkuj|danke|dzięk|thank/i],
  ['compliment', /hezk|krásn|sluš|schön|hübsch|ładn|pięk|pretty|beautiful|cute|roztomil/i],
  ['ig', /insta|\big\b|instagram|snap|tiktok|číslo|nummer|numer|number/i],
  ['joke', /vtip|witz|żart|joke|sranda/i],
  ['weather', /zima|kalt|zimno|cold|sníh|schnee|śnieg|snow|počasí|wetter|pogoda|weather/i],
  ['bye', /nashle|čau|ahoj|tschüss|pa pa|do widzenia|bye|see you/i],
  ['price', /kolik|wie viel|ile|how much|cena|preis|price/i],
  ['love', /miluj|liebe|kocham|love you|rande|date|chodit|spolu/i],
];
export const OFFLINE = {
  howareyou: { de: [['Gut, danke! Bisschen kalt, aber die Stimmung ist super.', 'Dobře, díky! Trochu zima, ale nálada super.']], pl: [['Dobrze, dzięki! Zimno, ale klimat świetny.', 'Dobře, díky! Zima, ale atmosféra skvělá.']], cs: [['Dobře, díky! Trochu mrznu, ale trhy jsou super.', null]], en: [['Pretty good, thanks! Freezing, but I love this market.', 'Docela dobře, díky! Mrznu, ale tyhle trhy miluju.']] },
  from: { de: [['Aus Dresden, wir machen einen Ausflug.', 'Z Drážďan, jsme na výletě.'], ['Von hier, aus Görlitz!', 'Odsud, z Görlitzu!']], pl: [['Ze Zgorzelca, z drugiej strony mostu!', 'Ze Zhořelce, z druhé strany mostu!'], ['Z Wrocławia, przyjechaliśmy na jarmark.', 'Z Vratislavi, přijeli jsme na trhy.']], cs: [['Z Liberce, kousek za kopcem.', null], ['Z Prahy, jeli jsme sem vlakem.', null]], en: [['From Manchester – first time in Germany!', 'Z Manchesteru – poprvé v Německu!']] },
  thanks: { de: [['Gern geschehen!', 'Rádo se stalo!']], pl: [['Nie ma za co!', 'Není zač!']], cs: [['Není zač!', null]], en: [['No problem!', 'V pohodě!']] },
  compliment: { de: [['Oh, danke! Du bist aber auch süß.', 'Ó, díky! Ty jsi ale taky roztomilý.'], ['Hör auf, ich werde rot!', 'Přestaň, červenám se!']], pl: [['Oj, dziękuję! Miło to słyszeć.', 'Oj, děkuju! To je milé slyšet.'], ['Przestań, bo się zarumienię!', 'Přestaň, nebo se začervenám!']], cs: [['Ty jo, díky! To mi zlepšilo den.', null], ['Přestaň, nebo zčervenám!', null]], en: [['Aww, thank you! You made my day.', 'Ááá, děkuju! Zlepšil jsi mi den.']] },
  ig: { de: [['Klar, ich bin auf Insta – und du?', 'Jasně, jsem na Instě – a ty?']], pl: [['Pewnie, a jaki masz nick?', 'Jasně, a jakou máš přezdívku?']], cs: [['Jasně, napiš mi tvůj a já tě přidám.', null]], en: [['Sure, what\'s your handle?', 'Jasně, jaký máš nick?']] },
  joke: { de: [['Was ist rot und schlecht für die Zähne? Ein Ziegelstein!', 'Co je červené a špatné na zuby? Cihla!']], pl: [['Dlaczego bałwan nie lubi marchewek? Bo ma ich dość pod nosem!', 'Proč sněhulák nemá rád mrkev? Protože ji má pořád pod nosem!']], cs: [['Víš, co dělá sněhulák v létě? Louži.', null]], en: [['What do snowmen eat for breakfast? Frosted flakes!', 'Co jí sněhuláci k snídani? Ojíněné vločky!']] },
  weather: { de: [['Ja, es ist eiskalt – darum brauche ich was Warmes!', 'Jo, je ledová zima – proto potřebuju něco teplého!']], pl: [['Zimno jak w psiarni! Dobrze, że macie kakao.', 'Zima jako v psí boudě! Dobře, že máte kakao.']], cs: [['Mrzne, až praští. Proto jsem tady!', null]], en: [['It\'s freezing! That\'s why I\'m here.', 'Mrzne! Proto jsem tady.']] },
  bye: { de: [['Tschüss, frohe Weihnachten!', 'Čau, veselé Vánoce!']], pl: [['Do zobaczenia, wesołych świąt!', 'Na viděnou, veselé Vánoce!']], cs: [['Čau, hezké svátky!', null]], en: [['Bye, merry Christmas!', 'Ahoj, veselé Vánoce!']] },
  price: { de: [['Passt schon, der Preis ist fair.', 'To je v pohodě, cena je férová.']], pl: [['Cena w porządku.', 'Cena je v pohodě.']], cs: [['To je v pohodě, platím.', null]], en: [['That\'s fair, no worries.', 'To je férové, v pohodě.']] },
  love: { de: [['Wow, so direkt? Vielleicht… nach deiner Schicht?', 'Páni, tak přímo? Možná… po tvojí směně?']], pl: [['O rany, aż tak? No może po pracy…', 'Páni, až tak? No třeba po práci…']], cs: [['Ty jo, to je rychlé! Ale… možná jo.', null]], en: [['Whoa, that\'s bold! Maybe… after your shift?', 'Páni, to je odvážné! Možná… po tvé směně?']] },
};
for (const k in OFFLINE_EXTRA) for (const lg in OFFLINE_EXTRA[k]) ((OFFLINE[k] || (OFFLINE[k] = {}))[lg] || (OFFLINE[k][lg] = [])).push(...OFFLINE_EXTRA[k][lg]);
export function offlineReply(lang, text, name = ''){
  const t0 = String(text).trim();
  for (const [k, re] of [...OFFLINE_EXTRA_INTENTS, ...OFFLINE_INTENTS]){
    if (k === 'hello' && t0.length > 25) continue; // only short greetings
    if (re.test(t0)){ const L = OFFLINE[k][lang] || OFFLINE[k].en; let [t, tr] = pick(L); const n = name || '…'; t = t.replaceAll('{n}', n); tr = tr && tr.replaceAll('{n}', n); return { k, text: t, tr }; }
  }
  return null;
}
