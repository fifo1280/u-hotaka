// Story mode – 5 days at the Görlitz Christmas market
// line: [who, lang, text, czech translation]
export const DAYS = [
  {
    title: 'Den 1 · Pierwszy dzień', serve: 4, chat: 2, menu: ['churros'], spawn: 1, special: [],
    intro: [
      ['narr', 'cs', 'Görlitz, Untermarkt. 13. prosince. Nad střechami se stmívá a na náměstí se rozsvěcí vánoční trh.', null],
      ['dawid', 'pl', 'No, synku. Nasza budka stoi! „U Hoťáka". Ładnie brzmi, co?', 'Tak, synku. Naše budka stojí! „U Hoťáka". Zní to hezky, ne?'],
      ['hotak', 'pl', 'Tato, przecież to mój pseudonim… ale niech będzie!', 'Tati, vždyť je to moje přezdívka… ale budiž!'],
      ['dawid', 'pl', 'Słuchaj. Ciasto do maszyny, wyciskasz do oleju, czekasz aż będzie złote.', 'Poslouchej. Těsto do lisu, vytlačíš do oleje a počkáš, až bude zlatavé.'],
      ['dawid', 'pl', 'Potem w cukrze z cynamonem, do rożka, i dip – czekolada, Nutella, Oreo, co kto chce.', 'Pak obalit v cukru se skořicí, do kornoutku a dip – čokoláda, Nutella, Oreo, co kdo chce.'],
      ['dawid', 'pl', 'Nie spiesz się. Pogadaj z ludźmi, to najważniejsze. Do roboty, synku!', 'Nikam nespěchej. Popovídej si s lidmi, to je nejdůležitější. Do práce, synku!'],
    ],
    outro: [
      ['dawid', 'pl', 'Nieźle, synku! Pierwszy dzień i już ludzie wracają.', 'Nebylo to špatný, synku! První den a lidi se už vracejí.'],
      ['hotak', 'pl', 'Tato, a może jutro dodamy te pączki z jabłkami?', 'Tati, a co kdybychom zítra přidali ty jablečné koblížky?'],
      ['dawid', 'pl', 'Apfelkrapfen! Niemcy to kochają. Dobra myśl.', 'Apfelkrapfen! Němci je milujou. Dobrý nápad.'],
    ],
  },
  {
    title: 'Den 2 · Apfelkrapfen', serve: 5, chat: 3, menu: ['churros', 'apfelkrapfen', 'kakao'], spawn: 1.15, special: ['schulze'],
    intro: [
      ['narr', 'cs', 'Druhý den. Na pultu přibyla vitrína s Apfelkrapfen a hrnec horké čokolády.', null],
      ['dawid', 'pl', 'Krapfen są już gotowe w witrynie. Bierzesz trzy, posypujesz cukrem z cynamonem i gotowe.', 'Krapfen jsou hotové ve vitríně. Vezmeš tři, posypeš skořicovým cukrem a hotovo.'],
      ['dawid', 'pl', 'Uważaj na pana Schulze. Stary maruda z apteki naprzeciwko. Wczoraj narzekał na zapach oleju.', 'Dej si pozor na pana Schulzeho. Starý bručoun z lékárny naproti. Včera si stěžoval na smrad z oleje.'],
      ['hotak', 'pl', 'Spokojnie, tato. Oczaruję go.', 'V klidu, tati. Okouzlím ho.'],
    ],
    outro: [
      ['narr', 'cs', 'Večer se náměstí vyprázdní. Z Flüsterbogenu se ozývá šeptání zamilovaných párů.', null],
      ['dawid', 'pl', 'Słyszałem, że jutro przyjdzie kontrola sanepidu. Niemiecka. Dokładna.', 'Slyšel jsem, že zítra přijde hygiena. Německá. Důkladná.'],
      ['hotak', 'pl', 'No to będzie zabawa…', 'Tak to bude zábava…'],
    ],
  },
  {
    title: 'Den 3 · Inspekce a lívanečky', serve: 6, chat: 3, menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], spawn: 1.3, special: ['inspector'],
    intro: [
      ['dawid', 'pl', 'Patrz, co kupiłem od Holendra! Patelnia do poffertjes. Małe naleśniczki.', 'Koukej, co jsem koupil od Holanďana! Pánev na poffertjes. Malé lívanečky.'],
      ['dawid', 'pl', 'Lejesz ciasto do dziurek, obracasz jak się zarumienią, i na talerzyk. Cukier puder i masło!', 'Naleješ těsto do důlků, otočíš, až zezlátnou, a na tácek. Moučkový cukr a máslo!'],
      ['hotak', 'pl', 'A ta kontrola?', 'A ta kontrola?'],
      ['dawid', 'pl', 'Kontroler wygląda jak zwykły klient. Musisz mu podać wszystko idealnie. Ani spalone, ani surowe!', 'Kontrolor vypadá jako běžný zákazník. Musíš mu všechno podat perfektně. Ani spálené, ani syrové!'],
    ],
    outro: [
      ['dawid', 'pl', 'Przeżyliśmy kontrolę! Herr Inspektor nawet się uśmiechnął.', 'Přežili jsme kontrolu! Pan inspektor se dokonce usmál.'],
      ['hotak', 'pl', 'Tato… maszyna do churrosów dziwnie skrzypi.', 'Tati… ten lis na churros divně skřípe.'],
      ['dawid', 'pl', 'E tam. Wytrzyma. Jest niemiecka!', 'Ále. Vydrží. Je německej!'],
    ],
  },
  {
    title: 'Den 4 · Influencerka', serve: 7, chat: 4, menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], spawn: 1.5, special: ['influencer', 'jam'],
    intro: [
      ['narr', 'cs', 'Sobota. Na trh se valí davy z Drážďan, Vratislavi i Prahy.', null],
      ['hotak', 'pl', 'Tato! Ta influencerka z TikToka tu dziś przyjdzie! Milion followersów!', 'Tati! Ta influencerka z TikToku sem dneska přijde! Milion followerů!'],
      ['dawid', 'pl', 'Influ-co? Dla mnie to klientka jak każda. Ma dostać najlepsze churrosy w Saksonii.', 'Influ-co? Pro mě je to zákaznice jako každá jiná. Dostane nejlepší churros v Sasku.'],
    ],
    outro: [
      ['hotak', 'pl', 'Tato, wrzuciła film! Sto tysięcy wyświetleń!', 'Tati, nahrála video! Sto tisíc zhlédnutí!'],
      ['dawid', 'pl', 'Jutro Wigilia. Przyjedzie mama. Musi być idealnie.', 'Zítra je Štědrý den. Přijede máma. Musí to být dokonalé.'],
    ],
  },
  {
    title: 'Den 5 · Wigilia', serve: 8, chat: 5, menu: ['churros', 'apfelkrapfen', 'kakao', 'poffertjes'], spawn: 1.8, special: ['mama'],
    intro: [
      ['narr', 'cs', 'Štědrý den. Poslední den trhu. Nad Görlitzem padá hustý sníh a z věže radnice zní koledy.', null],
      ['dawid', 'pl', 'Synku… dziękuję, że ze mną stoisz w tej budce. Mama będzie dumna.', 'Synku… díky, že se mnou v té budce stojíš. Máma bude pyšná.'],
      ['hotak', 'pl', 'Tato, nie rozklejaj się. Mamy kolejkę!', 'Tati, nerozněžňuj se. Máme frontu!'],
    ],
    outro: [
      ['narr', 'cs', 'Za Nisou ve Zhořelci se rozsvítila první hvězda. Čas na Štědrovečerní večeři – Wigilię.', null],
      ['dawid', 'pl', 'Zarobiliśmy na nową, większą budę. „U Hoťáka 2.0"! Wesołych Świąt, synku.', 'Vydělali jsme na novou, větší budku. „U Hoťáka 2.0"! Veselé Vánoce, synku.'],
      ['hotak', 'pl', 'Wesołych Świąt, tato. Za rok wracamy do Görlitz!', 'Veselé Vánoce, tati. Za rok se do Görlitzu vrátíme!'],
      ['narr', 'cs', 'KONEC PŘÍBĚHU – děkujeme za hraní! Sandbox je odemčený pořád.', null],
    ],
  },
];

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
