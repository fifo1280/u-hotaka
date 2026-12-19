// Story mode – 5 evenings at the Görlitz Christmas market (reworked in v9.0)
// Every evening has a short, clear list of goals. When all are ticked off, dad closes the stall and the evening ends.
// goal kinds: serve (n customers), chat (n customers you talked to), special (serve this guest), dad (story talk with dad)
// line: [who, lang, text, czech translation]
export const DAYS = [
  {
    title: 'Večer 1 · Pierwszy dzień', menu: ['churros'], special: [],
    goals: [{ k: 'dad', id: 'd1', n: 1 }, { k: 'serve', n: 3 }, { k: 'chat', n: 1 }],
    intro: [
      ['narr', 'cs', 'Görlitz, Untermarkt. Pět dní do Štědrého dne. Nad střechami se stmívá a na náměstí se rozsvěcí vánoční trh.', null],
      ['dawid', 'pl', 'No, synku. Nasza budka stoi! „U Hoťáka". Ładnie brzmi, co?', 'Tak, synku. Naše budka stojí! „U Hoťáka". Zní to hezky, ne?'],
      ['hotak', 'pl', 'Tato, przecież to mój pseudonim… ale niech będzie!', 'Tati, vždyť je to moje přezdívka… ale budiž!'],
      ['dawid', 'pl', 'Dziś tylko churrosy. Chodź do mnie, pogadamy, zanim przyjdą ludzie.', 'Dneska jen churros. Pojď za mnou, popovídáme si, než přijdou lidi.'],
    ],
    outro: [
      ['dawid', 'pl', 'Nieźle, synku! Pierwszy dzień i już ludzie wracają.', 'Nebylo to špatný, synku! První den a lidi se už vracejí.'],
      ['hotak', 'pl', 'Tato, a może jutro dodamy te pączki z jabłkami?', 'Tati, a co kdybychom zítra přidali ty jablečné koblížky?'],
      ['dawid', 'pl', 'Apfelkrapfen! Niemcy to kochają. Dobra myśl.', 'Apfelkrapfen! Němci je milujou. Dobrý nápad.'],
    ],
  },
  {
    title: 'Večer 2 · Pan Schulze', menu: ['churros', 'apfelkrapfen', 'kakao'], special: ['schulze'],
    goals: [{ k: 'dad', id: 'd2', n: 1 }, { k: 'special', id: 'schulze', n: 1 }, { k: 'serve', n: 3 }, { k: 'chat', n: 1 }],
    intro: [
      ['narr', 'cs', 'Druhý večer. Na pultu přibyla vitrína s Apfelkrapfen a hrnec horké čokolády.', null],
      ['dawid', 'pl', 'Uważaj na pana Schulze. Stary maruda z apteki naprzeciwko.', 'Dej si pozor na pana Schulzeho. Starý bručoun z lékárny naproti.'],
      ['hotak', 'pl', 'Spokojnie, tato. Oczaruję go.', 'V klidu, tati. Okouzlím ho.'],
    ],
    outro: [
      ['narr', 'cs', 'Večer se náměstí vyprázdní. Z Flüsterbogenu se ozývá šeptání zamilovaných párů.', null],
      ['dawid', 'pl', 'Słyszałem, że jutro przyjdzie kontrola sanepidu. Niemiecka. Dokładna.', 'Slyšel jsem, že zítra přijde hygiena. Německá. Důkladná.'],
      ['hotak', 'pl', 'No to będzie zabawa…', 'Tak to bude zábava…'],
    ],
  },
  {
    title: 'Večer 3 · Inspekce', menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], special: ['inspector'],
    goals: [{ k: 'dad', id: 'd3', n: 1 }, { k: 'special', id: 'inspector', n: 1 }, { k: 'serve', n: 3 }],
    intro: [
      ['dawid', 'pl', 'Patrz, co kupiłem od Holendra! Patelnia do poffertjes. Małe naleśniczki.', 'Koukej, co jsem koupil od Holanďana! Pánev na poffertjes. Malé lívanečky.'],
      ['dawid', 'pl', 'Kontroler wygląda jak zwykły klient. Ani spalone, ani surowe!', 'Kontrolor vypadá jako běžný zákazník. Ani spálené, ani syrové!'],
    ],
    outro: [
      ['dawid', 'pl', 'Przeżyliśmy kontrolę! Herr Inspektor nawet się uśmiechnął.', 'Přežili jsme kontrolu! Pan inspektor se dokonce usmál.'],
      ['hotak', 'pl', 'Tato… maszyna do churrosów dziwnie skrzypi.', 'Tati… ten lis na churros divně skřípe.'],
      ['dawid', 'pl', 'E tam. Wytrzyma. Jest niemiecka!', 'Ále. Vydrží. Je německej!'],
    ],
  },
  {
    title: 'Večer 4 · Influencerka', menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], special: ['influencer', 'jam'],
    goals: [{ k: 'dad', id: 'd4', n: 1 }, { k: 'special', id: 'influencer', n: 1 }, { k: 'serve', n: 4 }, { k: 'chat', n: 1 }],
    intro: [
      ['narr', 'cs', 'Předvánoční nával. Na trh se valí davy z Drážďan, Vratislavi i Prahy.', null],
      ['hotak', 'pl', 'Tato! Ta influencerka z TikToka tu dziś przyjdzie! Milion followersów!', 'Tati! Ta influencerka z TikToku sem dneska přijde! Milion followerů!'],
      ['dawid', 'pl', 'Influ-co? Dla mnie to klientka jak każda.', 'Influ-co? Pro mě je to zákaznice jako každá jiná.'],
    ],
    outro: [
      ['hotak', 'pl', 'Tato, wrzuciła film! Sto tysięcy wyświetleń!', 'Tati, nahrála video! Sto tisíc zhlédnutí!'],
      ['dawid', 'pl', 'Jutro Wigilia. Przyjedzie mama. Musi być idealnie.', 'Zítra je Štědrý den. Přijede máma. Musí to být dokonalé.'],
    ],
  },
  {
    title: 'Večer 5 · Wigilia', menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], special: ['mama'],
    goals: [{ k: 'dad', id: 'd5', n: 1 }, { k: 'special', id: 'mama', n: 1 }, { k: 'serve', n: 3 }],
    intro: [
      ['narr', 'cs', 'Štědrý den. Poslední večer trhu. Nad Görlitzem padá hustý sníh a z věže radnice zní koledy.', null],
      ['dawid', 'pl', 'Synku… jak będzie chwila, chcę z tobą o czymś pogadać. O czymś ważnym.', 'Synku… až bude chvilka, chci si s tebou o něčem promluvit. O něčem důležitém.'],
    ],
    outro: [
      ['narr', 'cs', 'Za Nisou ve Zhořelci se rozsvítila první hvězda. Čas na Štědrovečerní večeři – Wigilię.', null],
    ],
  },
];

// last scene of the story – picked by how the talks with dad went (bond) and by the choice on evening 5
export function epilogue(bond, takeOver){
  const L = [];
  if (takeOver === 'together') L.push(['dawid', 'pl', 'Za rok stoimy tu razem. Ty przy maszynie, ja przy kasie. I mama co sobotę z kanapkami.', 'Za rok tu stojíme spolu. Ty u lisu, já u kasy. A máma každou sobotu se svačinou.']);
  else if (takeOver === 'mine') L.push(['dawid', 'pl', 'Za rok budka jest twoja, szefie. A ja będę najgłośniejszym klientem w kolejce!', 'Za rok je budka tvoje, šéfe. A já budu nejhlasitější zákazník ve frontě!']);
  else L.push(['dawid', 'pl', 'Nie musisz nic decydować dziś. Ważne, że ten tydzień był nasz.', 'Dneska nemusíš nic rozhodovat. Důležité je, že tenhle týden byl náš.']);
  if (bond >= 6) L.push(['hotak', 'pl', 'Tato… to był najlepszy tydzień od dawna. Dzięki, że ze mną gadałeś.', 'Tati… tohle byl nejlepší týden za dlouhou dobu. Díky, že sis se mnou povídal.'], ['dawid', 'pl', 'To ja dziękuję, synku. Jestem z ciebie dumny.', 'To já děkuju, synku. Jsem na tebe pyšný.']);
  else if (bond >= 3) L.push(['hotak', 'pl', 'Wesołych Świąt, tato. Fajnie było.', 'Veselé Vánoce, tati. Bylo to fajn.'], ['dawid', 'pl', 'Wesołych Świąt, synku. Fajnie, mówi… to dużo jak na ciebie!', 'Veselé Vánoce, synku. Fajn, říká… to je od tebe hodně!']);
  else L.push(['hotak', 'pl', 'Wesołych Świąt, tato.', 'Veselé Vánoce, tati.'], ['dawid', 'pl', 'Wesołych Świąt. Za rok pogadamy więcej, co? Obiecaj.', 'Veselé Vánoce. Za rok si budeme povídat víc, jo? Slib mi to.']);
  L.push(['narr', 'cs', 'KONEC PŘÍBĚHU – děkujeme za hraní! Volná hra zůstává odemčená a příběh si můžeš zahrát znovu.', null]);
  return L;
}

export const SPECIALS = {
  schulze: { name: 'Herr Schulze', lang: 'de', persona: 'grumpy old pharmacist from across the square who complains about everything, secretly loves sweets', patience: .7, rude: true, look: { female: false, age: 'senior' }, order: [{ type: 'apfelkrapfen', v: 'skorice' }], reward: 10,
    intro: ['de', 'Hmpf. Dieser Ölgestank zieht bis in meine Apotheke! … Na gut. Apfelkrapfen. Aber ordentlich!', 'Hmpf. Ten smrad z oleje táhne až do mé lékárny! … No dobře. Apfelkrapfen. Ale pořádné!'] },
  inspector: { name: 'Herr Inspektor Weber', lang: 'de', persona: 'strict but fair German food-safety inspector disguised as a normal customer, notices every detail', patience: 1, inspector: true, look: { female: false, age: 'adult' }, order: [{ type: 'churros', v: 'cokolada' }, { type: 'poffertjes', v: 'cukr' }], reward: 40,
    intro: ['de', 'Guten Abend. Einmal Churros mit Schokosoße und Poffertjes mit Puderzucker. Ich schaue mir das… genau an.', 'Dobrý večer. Jednou churros s čokoládou a lívanečky s cukrem. Podívám se na to… pořádně.'] },
  influencer: { name: 'Lexi (@lexi.eats)', lang: 'en', persona: 'over-the-top food influencer filming everything for TikTok, says "literally" a lot', patience: .9, look: { female: true, age: 'teen' }, order: [{ type: 'churros', v: 'oreo' }], reward: 30,
    intro: ['en', 'Hiii besties! We are LIVE at the cutest stall in Görlitz! Churros with Oreo, please – make it literally iconic!', 'Ahojky! Jsme ŽIVĚ u nejroztomilejšího stánku v Görlitzu! Churros s Oreem, prosím – ať je to doslova ikonický!'] },
  mama: { name: 'Mama Kazimierska', lang: 'pl', persona: 'Hoťák\'s loving but critical Polish mother visiting on Christmas Eve, teases her son and husband', patience: 1.5, look: { female: true, age: 'senior' }, order: [{ type: 'poffertjes', v: 'jahody' }, { type: 'kakao', v: 'none' }], reward: 0,
    intro: ['pl', 'Synku! Jak ty wyglądasz, zmarzłeś cały! No dobrze, poproszę te holenderskie naleśniczki z truskawkami i kakao.', 'Synku! Jak ty vypadáš, celý jsi promrzlý! No dobře, dám si ty holandské lívanečky s jahodami a kakao.'] },
};
