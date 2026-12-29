// Talking with dad (Dawid): a conversation panel with topics, story talks for each evening and free text (AI or offline brain).
// Every line is [polish, czech]. Hoťák's choices show the Czech text on the button; the log shows the Polish line with the translation.
import { noEmo } from './text.js';
import { aiReply, aiReady } from './ai.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- story talks: one per evening, required to finish the evening ----------
// node: { s: [[pl, cs]...], c: [{ t: [pl, cs], go, b (bond), set (takeOver) }], then: 'nextNode' }  – no c and no then = end of the talk
export const STORY_TALKS = {
  d1: { label: 'Proč se budka jmenuje „U Hoťáka“?', nodes: {
    start: { s: [['Wiesz, synku, dlaczego nazwałem budkę po tobie?', 'Víš, synku, proč jsem budku pojmenoval po tobě?']],
      c: [{ t: ['Bo brzmi lepiej niż „U Dawida"?', 'Protože to zní líp než „U Dawida“?'], go: 'joke' }, { t: ['Nie, dlaczego?', 'Ne, proč?'], go: 'why', b: 1 }] },
    joke: { s: [['Ha! Też. Ale nie tylko.', 'Ha! To taky. Ale nejen proto.']], then: 'why' },
    why: { s: [['Dwadzieścia lat stałem w fabryce w Bolesławcu. Zawsze marzyłem o własnej budce.', 'Dvacet let jsem stál ve fabrice v Boleslavci. Vždycky jsem snil o vlastní budce.'],
      ['A jak się urodziłeś, powiedziałem mamie: kiedyś otworzę budkę i nazwę ją po nim.', 'A když ses narodil, řekl jsem mámě: jednou otevřu budku a pojmenuju ji po něm.']],
      c: [{ t: ['To w sumie piękne, tato.', 'To je vlastně hezký, tati.'], go: 'nice', b: 1 }, { t: ['Mam nadzieję, że nie zbankrutujemy.', 'Doufám, že nezkrachujem.'], go: 'pess' }] },
    nice: { s: [['No widzisz. A teraz idź do ludzi. Pamiętaj: najpierw uśmiech, potem churros.', 'No vidíš. A teď běž za lidma. Pamatuj: nejdřív úsměv, pak churros.'],
      ['I zagadaj chociaż do jednego klienta. Ludzie wracają do ludzi, nie do budek.', 'A dej se do řeči aspoň s jedním zákazníkem. Lidi se vracejí za lidmi, ne za budkama.']] },
    pess: { s: [['Ty ten pesymizm masz po mamie! Nie zbankrutujemy, jak będziesz gadał z ludźmi.', 'Ten pesimismus máš po mámě! Nezkrachujeme, když si budeš s lidmi povídat.'],
      ['Zagadaj chociaż do jednego klienta, zobaczysz.', 'Dej se do řeči aspoň s jedním zákazníkem, uvidíš.']] },
  } },
  d2: { label: 'Co říkala máma?', nodes: {
    start: { s: [['Synku… mama dzwoniła. Pyta, czy jesz coś poza churrosami.', 'Synku… volala máma. Ptá se, jestli jíš i něco jiného než churros.']],
      c: [{ t: ['Powiedz jej, że jem warzywa. Cynamon to roślina.', 'Řekni jí, že jím zeleninu. Skořice je rostlina.'], go: 'veg', b: 1 }, { t: ['Czemu mamy nie ma z nami?', 'Proč tu máma není s náma?'], go: 'mama', b: 1 }] },
    veg: { s: [['Hahaha! Tego jej nie powiem, bo przyjedzie z rosołem.', 'Hahaha! To jí neřeknu, jinak přijede s vývarem.']], then: 'mama' },
    mama: { s: [['Mama pilnuje domu i babci. Ale na Wigilię przyjedzie, obiecała.', 'Máma hlídá dům a babičku. Ale na Štědrý den přijede, slíbila to.'],
      ['Wiesz, ja… trochę się martwię o pieniądze. Budka, benzyna, miejsce na rynku… wszystko kosztuje.', 'Víš, já… trochu se bojím o peníze. Budka, benzín, místo na trhu… všechno něco stojí.']],
      c: [{ t: ['Damy radę, tato. Zobaczysz.', 'Zvládneme to, tati. Uvidíš.'], go: 'ok', b: 1 }, { t: ['To po co tu przyjechaliśmy?', 'Tak proč jsme sem vůbec jeli?'], go: 'risk' }] },
    ok: { s: [['Dobrze to słyszeć. A teraz uwaga – pan Schulze z apteki. Daj mu Apfelkrapfen z cynamonem i bądź miły, nawet jak marudzi.', 'To je dobře slyšet. A teď pozor – pan Schulze z lékárny. Dej mu Apfelkrapfen se skořicí a buď milý, i když bručí.']] },
    risk: { s: [['Bo czasem trzeba zaryzykować, synku. Inaczej całe życie stoisz w fabryce.', 'Protože někdy se musí riskovat, synku. Jinak celý život prostojíš ve fabrice.'],
      ['I jeszcze jedno: pan Schulze. Apfelkrapfen z cynamonem i uśmiech, nawet jak marudzi.', 'A ještě něco: pan Schulze. Apfelkrapfen se skořicí a úsměv, i když bručí.']] },
  } },
  d3: { label: 'Bojíš se té inspekce?', nodes: {
    start: { s: [['Synku, powiem ci szczerze… trzęsą mi się ręce. A jak ten kontroler nas zamknie?', 'Synku, řeknu ti to upřímně… třesou se mi ruce. Co když nás ten kontrolor zavře?']],
      c: [{ t: ['Tato, mamy czysto. Damy radę.', 'Tati, máme čisto. Zvládnem to.'], go: 'brave', b: 1 }, { t: ['Byle tylko nie spalić tych naleśniczków…', 'Hlavně ať nespálím ty lívanečky…'], go: 'burn' }, { t: ['To damy mu zniżkę, nie?', 'Tak mu dáme slevu, ne?'], go: 'bribe' }] },
    brave: { s: [['Masz rację. Mówisz jak ja dwadzieścia lat temu.', 'Máš pravdu. Mluvíš jako já před dvaceti lety.']], then: 'tip' },
    burn: { s: [['Nie spalisz. Patrz na kolor: złote, nie brązowe. I nie wyciągaj za wcześnie.', 'Nespálíš. Koukej na barvu: zlatá, ne hnědá. A nevytahuj to moc brzo.']], then: 'tip' },
    bribe: { s: [['Zniżkę?! Kontrolerowi?! Synku, za to w Niemczech idzie się siedzieć!', 'Slevu?! Kontrolorovi?! Synku, za tohle se v Německu sedí!']], then: 'tip' },
    tip: { s: [['Kontroler zamówi churrosy z czekoladą i poffertjes z cukrem pudrem. Wyciągaj w zielonej strefie i będzie dobrze.', 'Kontrolor si dá churros s čokoládou a lívanečky s cukrem. Vytahuj v zelené zóně a bude to dobrý.']],
      c: [{ t: ['Możesz na mnie liczyć.', 'Spolehni se.'], go: 'end1', b: 1 }, { t: ['A ty się nie stresuj, bo mnie stresujesz.', 'A ty se nestresuj, nebo mě taky vystresuješ.'], go: 'end2' }] },
    end1: { s: [['Wiem, synku. Wiem.', 'Já vím, synku. Já vím.']] },
    end2: { s: [['Dobra, dobra. Oddycham. Wdech… wydech… churros.', 'Dobře, dobře. Dýchám. Nádech… výdech… churros.']] },
  } },
  d4: { label: 'Co je to ten TikTok?', nodes: {
    start: { s: [['Synku, ten TikTok… to co, ludzie oglądają, jak ktoś je?', 'Synku, ten TikTok… to jako lidi koukají, jak někdo jí?']],
      c: [{ t: ['Tak. I jeszcze im za to płacą.', 'Jo. A ještě jim za to platí.'], go: 'crazy' }, { t: ['Tato, zróbmy sobie selfie!', 'Tati, uděláme si selfie!'], go: 'selfie', b: 1 }] },
    crazy: { s: [['Świat zwariował. Ja w twoim wieku oglądałem najwyżej, jak sąsiad naprawia malucha.', 'Svět se zbláznil. Já jsem ve tvém věku koukal nanejvýš na to, jak soused spravuje maluchu.']], then: 'back' },
    selfie: { s: [['Selfie? Dobra… tylko z mojej lepszej strony. Lewej. Nie, prawej!', 'Selfie? Dobře… ale z mé lepší strany. Levé. Ne, pravé!'], ['Hehe. Wyślij mamie.', 'Hehe. Pošli to mámě.']], then: 'back' },
    back: { s: [['Słuchaj… plecy mnie już bolą. Myślę, że to mój ostatni rok za ladą.', 'Poslouchej… už mě bolí záda. Myslím, že tohle je můj poslední rok za pultem.']],
      c: [{ t: ['Co? Bez ciebie to nie to samo.', 'Cože? Bez tebe to nebude ono.'], go: 'sad', b: 1 }, { t: ['A kto będzie robił churrosy?', 'A kdo bude dělat churros?'], go: 'who' }] },
    sad: { s: [['Oj, synku… pogadamy jutro, na spokojnie. Teraz ta dziewczyna z telefonem – churros z Oreo, idealne!', 'Ach, synku… promluvíme si zítra, v klidu. Teď ta holka s telefonem – churros s Oreem, dokonalé!']] },
    who: { s: [['No właśnie. Pomyśl o tym do jutra. A teraz ta dziewczyna z telefonem – churros z Oreo, idealne!', 'No právě. Promysli to do zítřka. A teď ta holka s telefonem – churros s Oreem, dokonalé!']] },
  } },
  d5: { label: 'O čem jsi chtěl mluvit?', nodes: {
    start: { s: [['Obiecałem, że pogadamy. Za rok… chcesz przejąć budkę?', 'Slíbil jsem, že si promluvíme. Za rok… chceš budku převzít?']],
      c: [{ t: ['Tak. Ale tylko jak będziesz przychodził pomagać.', 'Jo. Ale jen když mi budeš chodit pomáhat.'], go: 'together', b: 1, set: 'together' },
        { t: ['Tak, chcę ją prowadzić sam.', 'Jo, chci ji vést sám.'], go: 'mine', b: 1, set: 'mine' },
        { t: ['Nie wiem, tato. Muszę to przemyśleć.', 'Nevím, tati. Musím to promyslet.'], go: 'unsure', set: 'unsure' }] },
    together: { s: [['Umowa! Będę przychodził… i krytykował twoje churrosy, haha!', 'Platí! Budu chodit… a kritizovat tvoje churros, haha!']], then: 'mama' },
    mine: { s: [['Mój syn szefem! No to od jutra mów do mnie „panie Dawidzie".', 'Můj syn šéfem! Tak to mi od zítřka říkej „pane Dawide“.']], then: 'mama' },
    unsure: { s: [['Rozumiem. To duża decyzja. Najważniejsze, że byłeś tu ze mną.', 'Rozumím. To je velké rozhodnutí. Hlavní je, že jsi tu byl se mnou.']], then: 'mama' },
    mama: { s: [['A teraz cicho – mama idzie! Poffertjes z truskawkami i kakao. Dla niej wszystko perfekcyjnie!', 'A teď ticho – jde máma! Lívanečky s jahodami a kakao. Pro ni všechno perfektně!']] },
  } },
};

// ---------- everyday topics ----------
const HOW = [
  ['Zmarznięty, ale szczęśliwy. Jak bałwan na urlopie.', 'Zmrzlý, ale šťastný. Jako sněhulák na dovolené.'],
  ['Plecy bolą, nogi bolą, ale serce się cieszy.', 'Záda bolí, nohy bolí, ale srdce se raduje.'],
  ['Dobrze, synku. Pachnie cynamonem, ludzie się uśmiechają. Czego chcieć więcej?', 'Dobře, synku. Voní skořice, lidi se usmívají. Co víc si přát?'],
  ['Jak zobaczę kolejkę, to od razu lepiej.', 'Jak vidím frontu, hned je mi líp.'],
  ['Trochę zmęczony. Ale nie mów mamie.', 'Trochu unavený. Ale neříkej to mámě.'],
  ['Świetnie! Właśnie sprzedałem churrosa Mikołajowi. Tak mi się przynajmniej wydaje.', 'Skvěle! Zrovna jsem prodal churros Mikulášovi. Teda aspoň myslím.'],
  ['A ty jak? Nie zmarzłeś? Masz czapkę? Mama by mnie zabiła.', 'A ty? Nezmrzl jsi? Máš čepici? Máma by mě zabila.'],
  ['Lepiej niż wczoraj, gorzej niż jutro. Tak mówił twój dziadek.', 'Líp než včera, hůř než zítra. Tak říkal tvůj děda.'],
];
const PAST = [
  [['Pierwszą budkę zrobiłem z drzwi od szafy. Sprzedawałem zapiekanki przed dworcem w Bolesławcu.', 'První budku jsem stloukl ze dveří od skříně. Prodával jsem zapiekanky před nádražím v Boleslavci.'], ['Pierwszego dnia sprzedałem trzy. Dwie kupiła twoja mama.', 'První den jsem prodal tři. Dvě koupila tvoje máma.']],
  [['Mamę poznałem na dyskotece w 1998. Nadepnąłem jej na nogę.', 'Mámu jsem poznal na diskotéce v roce 1998. Šlápl jsem jí na nohu.'], ['Przeprosiłem i kupiłem jej oranżadę. Reszta to historia.', 'Omluvil jsem se a koupil jí oranžádu. Zbytek je historie.']],
  [['Jak miałeś pięć lat, zjadłeś cały słoik Nutelli i powiedziałeś, że to pies.', 'Když ti bylo pět, snědl jsi celou sklenici Nutelly a řekl jsi, že to byl pes.'], ['Nie mieliśmy psa.', 'Neměli jsme psa.']],
  [['Churrosy pierwszy raz jadłem w Hiszpanii, na budowie. Hiszpan z ekipy smażył je w niedzielę.', 'Churros jsem poprvé jedl ve Španělsku, na stavbě. Španěl z party je smažil v neděli.'], ['Powiedział mi przepis i kazał przysiąc, że nikomu nie powiem. No i… nie mów nikomu.', 'Řekl mi recept a nechal mě přísahat, že ho nikomu neřeknu. Tak… nikomu to neříkej.']],
  [['Kiedyś w Görlitz zamarzł nam olej we fritkownicy. Minus dwadzieścia stopni.', 'Jednou nám tady v Görlitzu zamrzl olej ve fritéze. Minus dvacet stupňů.'], ['Grzaliśmy go suszarką mamy. Do dziś mi to wypomina.', 'Ohřívali jsme ho máminým fénem. Dodnes mi to vyčítá.']],
  [['Twój dziadek też handlował. Sprzedawał jabłka z malucha na targu w Zgorzelcu.', 'Tvůj děda taky obchodoval. Prodával jablka z maluchu na trhu ve Zhořelci.'], ['Mówił: „Klient to nie portfel. To człowiek, który jest głodny."', 'Říkal: „Zákazník není peněženka. Je to člověk, který má hlad."']],
  [['Jak byłeś mały, stałeś ze mną za ladą na skrzynce po piwie, żeby sięgnąć do kasy.', 'Když jsi byl malý, stál jsi se mnou za pultem na přepravce od piva, abys dosáhl na kasu.'], ['Wydawałeś reszty lepiej niż ja.', 'Vracel jsi drobné líp než já.']],
  [['Raz przyszedł do nas burmistrz Görlitz. Zamówił kakao i zapomniał zapłacić.', 'Jednou k nám přišel starosta Görlitzu. Objednal si kakao a zapomněl zaplatit.'], ['Wrócił następnego dnia z kwiatami dla mamy. Klasa.', 'Druhý den se vrátil s kytkou pro mámu. Klasa.']],
];
const MAMA = [
  ['Mama robi najlepsze pierogi na świecie. Ale nie mów jej, że tak powiedziałem, bo mi każe lepić.', 'Máma dělá nejlepší pirohy na světě. Ale neříkej jí, že jsem to řekl, nebo mě nechá je lepit.'],
  ['Mama mówi, że jestem za miękki dla klientów. A potem sama daje wszystkim dokładkę.', 'Máma říká, že jsem na zákazníky moc měkký. A pak sama všem přidává.'],
  ['Wiesz, że mama nie znosi zimna? A i tak przyjedzie. Dla ciebie.', 'Víš, že máma nesnáší zimu? A stejně přijede. Kvůli tobě.'],
  ['Mama pyta codziennie, czy masz dziewczynę. Ja mówię, że masz budkę.', 'Máma se každý den ptá, jestli máš holku. Já říkám, že máš budku.'],
  ['Jak mama jest zła, to sprząta. Jak przyjedzie, zobaczysz najczystszą budkę w Saksonii.', 'Když je máma naštvaná, uklízí. Až přijede, uvidíš nejčistší budku v Sasku.'],
];
const JOKES = [
  ['Co mówi churros do churrosa? Ale jesteś skręcony!', 'Co říká churros churrosu? Ty jsi ale pokroucenej!'],
  ['Dlaczego bałwan nie lubi marchewki? Bo mu ciągle wchodzi w nos.', 'Proč sněhulák nemá rád mrkev? Protože mu pořád leze do nosu.'],
  ['Przychodzi Niemiec do budki i pyta: „Ist das Churros?" Ja mówię: „Nie, to jest pyszne."', 'Přijde Němec do budky a ptá se: „Ist das Churros?" Já na to: „Ne, to je výborné."'],
  ['Wiesz, czemu kakao nigdy się nie spóźnia? Bo zawsze jest gorące na czas.', 'Víš, proč kakao nikdy nemá zpoždění? Protože je vždycky horké včas.'],
  ['Mój lekarz powiedział: mniej cukru. To posypuję churrosy jedną ręką.', 'Doktor mi řekl: míň cukru. Tak sypu churros jen jednou rukou.'],
  ['Ile Polaków trzeba, żeby wkręcić żarówkę? Jednego. I trzech, żeby mówić, że źle.', 'Kolik Poláků je potřeba na výměnu žárovky? Jeden. A tři, co říkají, že to dělá špatně.'],
  ['Mikołaj nie przychodzi do naszej budki. Boi się, że nie zmieści się potem w komin.', 'Mikuláš k naší budce nechodí. Bojí se, že se pak nevejde do komína.'],
  ['Co robi poffertjes w saunie? Się rumieni!', 'Co dělá lívaneček v sauně? Červená se!'],
  ['Synku, jestem jak churros. Twardy z zewnątrz, miękki w środku. I trochę tłusty.', 'Synku, já jsem jako churros. Tvrdý zvenku, měkký uvnitř. A trochu mastný.'],
  ['Wiesz, co mówi olej do fritkownicy? „Gorąco tu, czy to ja?"', 'Víš, co říká olej fritéze? „Je tu horko, nebo jsem to já?"'],
];
const TIPS = {
  churros: [['Najpierw włącz frytkownicę, olej musi mieć 180 stopni. Zimny olej to gumowe churrosy.', 'Nejdřív zapni fritézu, olej musí mít 180 stupňů. Studený olej = gumové churros.'], ['Kręć korbą spokojnie, w kółko. W zielonej strefie ciach nożyczkami.', 'Toč klikou v klidu, pořád dokola. V zelené zóně cvak nůžkama.'], ['Jedna partia z frytkownicy to trzy porcje. Dwie zostają w cukrze, bierzesz je potem bez smażenia.', 'Jedna várka z fritézy jsou tři porce. Dvě zůstanou v cukru, pak je bereš bez smažení.']],
  poffertjes: [['Najpierw gaz i poczekaj, aż patelnia się nagrzeje. Potem lej ciasto.', 'Nejdřív plyn a počkej, až se pánev nahřeje. Pak lij těsto.'], ['Obracasz, jak spód jest złoty. Za wcześnie – surowe, za późno – węgiel.', 'Otáčíš, když je spodek zlatý. Moc brzo – syrové, moc pozdě – uhel.']],
  apfelkrapfen: [['Krapfen są gotowe w witrynie. Bierzesz trzy, cynamon z cukrem i gotowe.', 'Krapfen jsou hotové ve vitríně. Vezmeš tři, skořicový cukr a hotovo.'], ['Jak witryna pusta, powiedz mi – dołożę.', 'Když je vitrína prázdná, řekni mi – doplním.']],
  kakao: [['Trzymaj kubek pod kranem i puść w zielonej strefie. Pełny, ale nie przelany.', 'Drž hrnek pod kohoutkem a pusť v zelené zóně. Plný, ale ne přetečený.']],
  general: [['Hotowe jedzenie połóż na ladzie – klient sam sobie weźmie.', 'Hotové jídlo polož na pult – zákazník si ho vezme sám.'], ['Przy kasie licz resztę spokojnie. Lepiej wolno niż źle.', 'U kasy počítej drobné v klidu. Radši pomalu než špatně.'], ['Jak ktoś jest niegrzeczny, możesz mu powiedzieć do słuchu. Ale miłych klientów nie obrażaj!', 'Když je někdo drzý, klidně mu to vytmav. Ale slušné zákazníky neurážej!']],
};
const THANKS = [['Nie ma za co, synku.', 'Není zač, synku.'], ['Od tego jest tata.', 'Od toho je táta.'], ['Zawsze, synku. Zawsze.', 'Vždycky, synku. Vždycky.']];

// offline brain for free text: [regex, replies]
const OFFLINE = [
  [/jak se máš|jak je|jak się masz|co ty|how are you|wie geht/i, HOW],
  [/mám|mama|mamin|matk|mutter|mom|mum/i, MAMA],
  [/vtip|žert|joke|kawał|witz|zasměj|smích/i, JOKES],
  [/díky|děkuj|dzięk|danke|thank/i, THANKS],
  [/peníz|peněz|money|kasa|pieni|zisk|euro|€/i, [['Pieniądze są ważne, ale ludzie ważniejsi. Ludzie przynoszą pieniądze.', 'Peníze jsou důležité, ale lidi důležitější. Lidi nosí peníze.'], ['Jak będzie dobrze, kupimy większą budkę. „U Hoťáka 2.0"!', 'Když to půjde dobře, koupíme větší budku. „U Hoťáka 2.0"!']]],
  [/zima|chladn|mrzn|zimno|cold|kalt|sníh|snieg/i, [['Zimno? W Polsce w osiemdziesiątym siódmym to było zimno! Tu to wiosna.', 'Zima? V Polsku v roce 87, to byla zima! Tohle je jaro.'], ['Stań bliżej frytkownicy. Najcieplejsze miejsce w Görlitz.', 'Stoupni si blíž k fritéze. Nejteplejší místo v Görlitzu.']]],
  [/unaven|zmęcz|tired|müde|nebav|nudí/i, [['Jeszcze trochę, synku. Potem gorąca herbata i do łóżka.', 'Ještě chvilku, synku. Pak horký čaj a do postele.'], ['Zmęczony? Ty masz osiemnaście lat! Ja mam pięćdziesiąt i tańczę.', 'Unavený? Je ti osmnáct! Mně je padesát a tancuju.']]],
  [/mám tě rád|kocham|miluju|love you|lieb/i, [['Ja ciebie też, synku. Bardzo.', 'Já tebe taky, synku. Moc.'], ['Oj… coś mi wpadło do oka. To ten cynamon.', 'Ach… něco mi spadlo do oka. To ta skořice.']]],
  [/holk|dívk|dziewczyn|girl|mädchen|láska|rande/i, [['Dziewczyna? Najpierw naucz się robić idealne churrosy. Dziewczyny to lubią.', 'Holka? Nejdřív se nauč dělat dokonalé churros. To holky mají rády.'], ['Mamie nic nie mówię. Ale opowiadaj!', 'Mámě nic neřeknu. Ale povídej!']]],
  [/pomoc|pomoz|help|hilfe|nevím|nevim|jak udělat|jak se dělá|co mám dělat|poraď/i, null],   // → contextual tip
  [/churros|lívan|poffert|krapfen|kakao|čokolád/i, null],
  [/blb|debil|idiot|kurw|hovno|dick|scheiß|vole/i, [['Hej! Tak do ojca się nie mówi. Mama by cię usłyszała!', 'Hej! Takhle se s tátou nemluví. Máma by tě slyšela!']]],
];
const DEFAULT = [['Hm? Mów głośniej, synku, frytkownica szumi.', 'Hm? Mluv hlasitěji, synku, fritéza šumí.'], ['Ciekawe… opowiesz mi więcej po zamknięciu?', 'Zajímavé… povíš mi víc po zavíračce?'], ['Ha! Ty zawsze coś wymyślisz.', 'Ha! Ty si vždycky něco vymyslíš.'], ['Tak, tak. A teraz do roboty, bo klienci czekają!', 'Jo, jo. A teď do práce, zákazníci čekají!']];

const CSS = `
#dadTalk{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));translate:-50% 0;width:min(620px,96vw);height:min(72vh,660px);z-index:20;display:flex;flex-direction:column;background:var(--card2);border-radius:24px;box-shadow:0 20px 50px rgba(0,0,0,.45);font-size:15px;line-height:1.4;transition:transform .34s var(--in),opacity .2s,visibility 0s}
#dadTalk.hidden{display:flex!important;visibility:hidden;opacity:0;pointer-events:none;transform:translateY(30px);transition:transform .18s var(--out),opacity .18s,visibility 0s .18s}
#dadTalk .dt-head{display:flex;align-items:center;gap:10px;padding:16px 16px 8px 22px}
#dadTalk .dt-head b{display:block;font-size:20px;font-weight:700}
#dadTalk .dt-head small{color:var(--muted);font-size:14px}
#dadTalk .dt-x{margin-left:auto}
#dadTalk .dt-log{flex:1;overflow:auto;padding:8px 18px;display:flex;flex-direction:column;gap:8px;min-height:110px;overscroll-behavior:contain;touch-action:pan-y}
#dadTalk .dt-m{padding:9px 14px;border-radius:5px 17px 17px 17px;background:var(--pan);max-width:88%;align-self:flex-start;animation:rise .26s var(--soft)}
#dadTalk .dt-m.me{align-self:flex-end;background:var(--gold);color:var(--ink);border-radius:17px 5px 17px 17px}
#dadTalk .dt-m.sys{align-self:center;background:none;color:var(--gold);font-size:14px;text-align:center}
#dadTalk .dt-m i{display:block;font-size:14px;color:var(--muted);margin-top:3px;font-style:normal}#dadTalk .dt-m.me i{color:inherit;opacity:.75}
#dadTalk .dt-m.typing{opacity:.7}
#dadTalk .dt-ch{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:10px 16px;max-height:45%;overflow:auto}
#dadTalk .dt-ch.one{grid-template-columns:1fr}
#dadTalk .dt-ch button.story{grid-column:1/-1;background:var(--gold);color:var(--ink)}
@media (max-width:520px){#dadTalk .dt-ch{grid-template-columns:1fr}}
#dadTalk .dt-ch button{display:flex;align-items:center;gap:9px;text-align:left;border:0;background:var(--pan2);border-radius:14px;padding:10px 13px;font-size:15px;font-weight:500;line-height:1.3;min-height:46px;animation:rise .28s var(--soft) backwards}
#dadTalk .dt-ch button kbd{flex:none;background:var(--deep);color:var(--txt)}body.touch #dadTalk .dt-ch kbd{display:none}
#dadTalk form{display:flex;gap:7px;padding:2px 16px 16px}
#dadTalk input{flex:1;min-width:0;margin:0;font-size:16px}
#dadTalk form button{background:var(--gold);border:0;color:var(--ink);border-radius:13px;width:50px;display:grid;place-items:center;padding:0;min-height:46px}
#dadTalk form .ic{transform:rotate(90deg);fill:currentColor;stroke:none}
@media (max-height:520px){#dadTalk{height:94vh;bottom:3vh}#dadTalk .dt-ch button{padding:7px 11px;min-height:40px}#dadTalk .dt-head{padding:8px 10px 2px 18px}#dadTalk form{padding-bottom:10px}}
`;

export class DadTalk {
  constructor(game){
    this.game = game; this.node = null; this.talk = null; this.pastI = 0; this.jokeI = 0; this.busy = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'dadTalk'; el.className = 'hidden';
    el.innerHTML = `<div class="dt-head"><div><b>Táta Dawid</b><small id="dtSub"></small></div><button class="dt-x icon ghosticon" title="Zavřít (Esc)" aria-label="Zavřít"><svg class="ic"><use href="#i-close"/></svg></button></div>
      <div class="dt-log"></div><div class="dt-ch"></div>
      <form><input placeholder="Napiš tátovi cokoliv…" autocomplete="off" enterkeyhint="send"><button aria-label="Odeslat"><svg class="ic"><use href="#i-nav"/></svg></button></form>`;
    document.body.appendChild(el);
    this.log = el.querySelector('.dt-log'); this.ch = el.querySelector('.dt-ch'); this.input = el.querySelector('input');
    el.querySelector('.dt-x').onclick = () => this.close();
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const v = this.input.value.trim(); if (v){ this.input.value = ''; this.free(v); } };
    // keys while the panel is open: 1–9 pick an answer, Esc closes; nothing reaches the game (no walking while talking)
    addEventListener('keydown', e => {
      if (!this.isOpen) return;
      if (e.target === this.input){ if (e.key === 'Escape'){ this.input.blur(); e.stopImmediatePropagation(); } return; }
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.code === 'KeyT'){ e.preventDefault(); this.close(); return; }
      const n = +e.key; if (n >= 1 && n <= 9){ this.ch.querySelectorAll('button')[n - 1]?.click(); e.preventDefault(); }
    }, true);
  }
  get isOpen(){ return !this.el.classList.contains('hidden'); }
  get save(){ const S = this.game.app.save || (this.game.app.save = {}); return S.story || (S.story = { day: 0 }); }
  open(){
    const g = this.game; if (!g.running || this.isOpen) return;
    g.closeChat?.(); g.player.keys?.clear?.(); g.player.locked = true; g.app.uiOpen?.();
    this.el.classList.remove('hidden'); this.log.innerHTML = '';
    g.dawid.lookTarget = g.hotak.group.position.clone().setY(1.6); g.dawid.setEmote?.('wave', 1.2);
    const pending = this.storyId();
    this.dad(pending ? pick([['Synku! Dobrze, że jesteś. Chciałem z tobą pogadać.', 'Synku! Dobře, že jdeš. Chtěl jsem si s tebou promluvit.']]) : pick([['Co tam, synku?', 'Copak, synku?'], ['No? Mów, słucham.', 'No? Povídej, poslouchám.'], ['Tak, szefie?', 'Ano, šéfe?']]));
    this.topics();
  }
  close(){
    if (!this.isOpen) return;
    this.el.classList.add('hidden'); this.input.blur(); this.talk = null; this.node = null;
    const g = this.game; g.player.locked = false; g.app.uiClose?.(); g._sig = '';
  }
  storyId(){ const g = this.game; if (g.mode !== 'story') return null; const goal = g.goals?.find(x => x.k === 'dad' && !x.done); return goal ? goal.id : null; }
  sub(t){ this.el.querySelector('#dtSub').textContent = t; }
  // ---------- log ----------
  line(cls, text, tr){ const d = document.createElement('div'); d.className = 'dt-m ' + cls; d.textContent = noEmo(text); if (tr){ const i = document.createElement('i'); i.textContent = noEmo(tr); d.appendChild(i); } this.log.appendChild(d); this.log.scrollTop = 1e6; return d; }
  dad([pl, cs]){ this.line('', pl, cs); const g = this.game; g.dawid.say?.(Math.min(5, 1 + pl.length / 16)); }
  me([pl, cs]){ this.line('me', cs || pl); }
  buttons(list, one){
    this.ch.innerHTML = ''; this.ch.classList.toggle('one', !!one);
    list.forEach((b, i) => { const el = document.createElement('button'); if (b.cls) el.className = b.cls; el.innerHTML = `<kbd>${i + 1}</kbd>${esc(noEmo(b.label))}`; el.onclick = () => { if (!this.busy) b.fn(); }; this.ch.appendChild(el); });
  }
  // ---------- topic list ----------
  topics(){
    const g = this.game, K = g.k, list = [], sid = this.storyId();
    this.sub(sid ? '⭐ Táta ti chce něco říct' : g.dawidCook ? 'vaří s tebou objednávky' : 'teď nevaří');
    if (sid) list.push({ label: '⭐ ' + STORY_TALKS[sid].label, cls: 'story', fn: () => this.startStory(sid) });
    list.push({ label: '💡 Poraď mi, co mám teď dělat', fn: () => this.tip() });
    if (g.mode === 'story') list.push({ label: '📋 Co dneska musíme stihnout?', fn: () => this.today() });
    list.push({ label: '🙂 Jak se máš, tati?', fn: () => this.say(['Jak się masz, tato?', 'Jak se máš, tati?'], pick(HOW)) });
    list.push({ label: '📜 Vyprávěj nějakou historku', fn: () => this.story(PAST, 'pastI', ['Opowiedz coś, tato.', 'Vyprávěj něco, tati.']) });
    list.push({ label: '👩 Povídej o mámě', fn: () => this.say(['Opowiedz o mamie.', 'Povídej o mámě.'], pick(MAMA)) });
    list.push({ label: '😄 Řekni vtip', fn: () => this.say(['Powiedz kawał!', 'Řekni vtip!'], JOKES[this.jokeI++ % JOKES.length]) });
    list.push({ label: g.dawidCook ? '🙋 Objednávky teď udělám sám' : '👨‍🍳 Tati, vař se mnou objednávky', fn: () => this.toggleCook() });
    if (K.krapfen < 6 && !(g.restocking > 0) && g.menu.includes('apfelkrapfen')) list.push({ label: '🍩 Doplň vitrínu s Krapfen', fn: () => { this.me(['Dołóż pączków, tato.', 'Doplň koblížky, tati.']); this.close(); g.restock(); } });
    list.push({ label: '👋 Díky, jdu makat', fn: () => { this.me(['Dobra, idę do roboty.', 'Dobře, jdu makat.']); this.dad(pick(THANKS)); setTimeout(() => this.close(), 700); } });
    this.buttons(list);
  }
  say(mine, reply){ this.me(mine); this.reply(reply); }
  reply(r, then){ this.busy = true; const t = this.line('typing', '…'); setTimeout(() => { t.remove(); this.busy = false; this.dad(r); this.bond(.25); (then || (() => this.topics()))(); }, 450); }
  story(arr, key, mine){ this.me(mine); const s = arr[this[key]++ % arr.length]; this.busy = true; let i = 0; const next = () => { if (i >= s.length){ this.busy = false; this.bond(.25); this.topics(); return; } this.dad(s[i++]); setTimeout(next, 900); }; setTimeout(next, 400); }
  bond(v){ const S = this.save; S.bond = Math.round(((S.bond || 0) + v) * 100) / 100; }
  toggleCook(){
    const g = this.game; g.dawidCook = !g.dawidCook;
    if (g.dawidCook){ this.me(['Tato, rób ze mną zamówienia!', 'Tati, vař se mnou objednávky!']); this.reply(['Jasne! Ja robię zamówienia, ty kasa i rozmowy.', 'Jasně! Já dělám objednávky, ty pokladnu a povídání.']); }
    else { this.me(['Teraz zrobię to sam.', 'Teď to udělám sám.']); this.reply(['Dobrze, pokaż, co umiesz! Jak robisz zamówienia, ja biorę kasę.', 'Dobře, ukaž, co umíš! Když děláš objednávky, já beru kasu.']); }
  }
  tip(){
    const g = this.game, p = g.planCache || g.plan?.();
    this.me(['Tato, co mam teraz robić?', 'Tati, co mám teď dělat?']);
    const lines = [];
    if (p?.text) lines.push(['Słuchaj, zrób tak:', p.text.replace(/<[^>]+>/g, '')]);
    const t = p?.type || g.held?.type;
    lines.push(pick(TIPS[t] || TIPS.general));
    if (g.mode === 'story'){ const left = g.goals?.filter(x => !x.done) || []; if (left.some(x => x.k === 'chat') && !g.customers.some(c => c.state === 'wait')) lines.push(['A jak ktoś przyjdzie, zagadaj do niego – kliknij 💬 przy zamówieniu.', 'A až někdo přijde, dej se s ním do řeči – klikni na 💬 u objednávky.']); }
    this.busy = true; let i = 0; const next = () => { if (i >= lines.length){ this.busy = false; if (!this.talk) this.topics(); return; } this.dad(lines[i++]); setTimeout(next, 700); }; setTimeout(next, 400);
  }
  today(){
    const g = this.game; this.me(['Co dziś musimy zrobić?', 'Co dneska musíme stihnout?']);
    const left = (g.goals || []).filter(x => !x.done);
    if (!left.length) return this.reply(['Wszystko zrobione! Jeszcze chwila i zamykamy.', 'Všechno hotovo! Ještě chvilku a zavíráme.']);
    this.reply(['Zostało nam jeszcze:', 'Ještě nám zbývá: ' + left.map(x => g.goalText(x)).join(' · ')]);
  }
  // ---------- story talk ----------
  startStory(id){ this.talk = STORY_TALKS[id]; this.talkId = id; this.show('start'); }
  show(key){
    const n = this.talk.nodes[key]; this.busy = true; this.ch.innerHTML = '';
    let i = 0; const next = () => {
      if (i < n.s.length){ this.dad(n.s[i++]); return setTimeout(next, i < n.s.length ? 1000 : 450); }
      this.busy = false;
      if (n.then) return this.show(n.then);
      if (n.c) return this.buttons(n.c.map(c => ({ label: c.t[1], fn: () => { this.me(c.t); if (c.b) this.bond(c.b); if (c.set) this.save.takeOver = c.set; this.show(c.go); } })), true);
      this.finishStory();
    };
    setTimeout(next, 350);
  }
  finishStory(){
    const g = this.game, id = this.talkId; this.talk = null;
    this.line('sys', '⭐ Rozhovor s tátou hotový');
    g.goalProgress?.('dad', id); g.app.persist?.(true);
    this.topics();
  }
  // ---------- free text ----------
  async free(text){
    const g = this.game; this.line('me', text); this.busy = true;
    if (aiReady(g.settings)){
      const t = this.line('typing', '…');
      try {
        const r = await aiReply(g.settings, this.aiChar(), text); t.remove();
        this.busy = false; this.dad([r.say, r.cs]); this.bond(.25); return;
      } catch (e){ t.remove(); console.warn('dad AI failed', e); const h = this._ai?.aiHistory; if (h?.length && h.at(-1).role === 'user') h.pop(); }
    }
    this.busy = false;
    const hit = OFFLINE.find(([re]) => re.test(text));
    if (hit && !hit[1]) return this.tip();   // asked for help / about cooking → real, contextual advice
    this.reply(pick(hit ? hit[1] : DEFAULT), () => {});
  }
  aiChar(){
    const g = this.game, day = g.mode === 'story' ? g.day?.title : 'volná hra';
    if (!this._ai || this._aiDay !== day){
      this._aiDay = day;
      this._ai = { name: 'Dawid', lang: 'pl', look: { female: false, age: 'adult' }, order: [], moodScore: 3,
        system: `You are Dawid Kazimierski, a warm, funny Polish dad (about 50) in a cosy video game. You run the churros stall "U Hoťáka" with your son Hoťák (the player) at the Christmas market on Untermarkt in Görlitz, Germany.
You sell churros, poffertjes, Apfelkrapfen and hot chocolate. You used to work 20 years in a factory in Bolesławiec, this stall is your dream. Your wife (Hoťák's mama) stays home in Poland and comes on Christmas Eve. Your back hurts and you secretly think about handing the stall over to your son.
Current evening: ${day}.
Talk to your son like a real dad: short (max ~30 words), warm, teasing, with dad jokes, sometimes give practical cooking advice. Speak ONLY Polish. Never break character or mention being an AI.
Always give an accurate Czech translation in "cs". Set mood 0..3, leave=false, change_order="".` };
    }
    return this._ai;
  }
}
