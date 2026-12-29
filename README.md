# U Hoťáka – Vánoční trh Görlitz 🎄🥖

3D příběhová hra (Three.js) o churros stánku **U Hoťáka** na vánočním trhu na Untermarktu v Görlitzu.
Za pultem stojí Hoťák a jeho táta **Dawid Kazimierski**. Děláte churros, poffertjes (mini lívanečky),
Apfelkrapfen a horkou čokoládu pro zákazníky, kteří mluví německy, polsky, česky a anglicky (s českým překladem).

## Spuštění
Čistě statický web – žádný build. Lokálně:

```bash
python3 -m http.server 8080
```

a otevři `http://localhost:8080`.

## GitHub Pages
1. Nahraj obsah této složky do repozitáře (soubor `index.html` musí být v kořeni).
2. GitHub → **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
3. Za minutu hra poběží na `https://<uživatel>.github.io/<repo>/`.

## Ovládání
**PC:** `W A S D` chůze (`Shift` běh), tažení myší = otáčení kamery, kolečko = zoom, `E`/`Mezerník` = použít stanici
(u lisu **podržet**), `1–7` další volby (dip, poleva…), `X` vyhodit, `T` mluvit se zákazníkem, `V` 1./3. osoba,
`R` recepty, `H` nápověda, `G` doveď mě, `Esc` pauza. Kliknutí na stanici = Hoťák k ní sám dojde.

**Fotomód:** `P` ve hře, ikonka foťáku nahoře, v menu nebo v pauze. `WASD` + `Q`/`E` létání, myš rozhlížení, kolečko zoom, `mezerník` vyfotit, `F` čas, `H` schovat tlačítka.

**Mobil / tablet:** levý palec = joystick, pravá strana = kamera, klepnutí na stanici = dojít k ní, velké tlačítko ✋ = použít.

- Stánek má **dveře vlevo** – Hoťák může vyjít na náměstí. Stanice jsou na zadním pultu, výdej a pokladna vpředu.
- **Žlutá šipka** ukazuje další krok, panel **Úkol** vlevo nahoře ukazuje postup receptu, 📖 recepty kdykoli.
- Churros: 🔧 Lis (naplnit, **držet a pustit v zelené zóně**) → 🍳 Fritéza (vytáhnout v zelené zóně) → 🧂 Cukr → 🍦 Kornout + dip → dojdi k zákazníkovi u pultu → **Podat**.
- Lívanečky: 🥞 nalít → otočit → sundat → 🍓 poleva. Apfelkrapfen: 🍩 vzít 3 ks → 🧂 posypat. Kakao: ☕.
- Hotové jídlo lze odložit na 🧺 **výdej** a podat odtud. Zákazníkovi → **chat**: pozdravit, pokecat, smlouvat… nebo **🤬 vynadat**. Nadávat drzým je OK, slušným ne!
- Směna trvá 10 / 8 / 6 minut (podle obtížnosti), zákazníci jsou trpěliví ~2 minuty.

## AI zákazníci (volitelné)
Nastavení → **AI zákazníci** → vlož Anthropic API klíč (claude.com / console). Zákazníci pak odpovídají volně pomocí Claude
(výchozí model Claude Opus 5.5, pro rychlost lze zvolit Haiku 5.5). Bez klíče funguje vestavěná knihovna frází.
Klíč se ukládá jen do localStorage tvého prohlížeče a posílá se přímo na api.anthropic.com.

## Přihlášení a postup mezi zařízeními
- Bez konfigurace: lokální účty v prohlížeči + **Export/Import kódu** uložení (Nastavení → Účet).
- **Cloud (doporučeno)**: vytvoř projekt na [Firebase](https://console.firebase.google.com) → zapni **Authentication → Email/Password**
  a **Firestore Database** → přidej Web app a její konfiguraci vlož do `js/firebase-config.js`.
  Pravidla Firestore:
  ```
  rules_version = '2';
  service cloud.firestore { match /databases/{db}/documents {
    match /saves/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }
  } }
  ```
  V Authentication → Settings → Authorized domains přidej `<uživatel>.github.io`.

## Struktura
- `js/world.js` – náměstí (fasády, radniční věž, Neptunova kašna, strom, stánky, řetězy světel, Herrnhutské hvězdy, sníh)
- `js/stall.js` – stánek podle fotky + stroje (lis na churros, fritéza, pánev na poffertjes, vitrína…)
- `js/equipment.js`, `js/food.js`, `js/pour.js` – stroje, jídlo a animace nalévání, `js/mats.js` – společné materiály a odlesky
- `tools/blender/` – skripty pro Blender (`kit.py` + `kitchen`, `shop`, `square`, `nature`); po sestavení `pack2.mjs` (zmenšení) a `lite.mjs` (verze pro telefon)
- `js/characters.js` – procedurální postavy (16 účesů, 10 čepic, 7 typů zimních bund, emoce)
- `js/motion.js` – pohyb postav (chůze, gesta, ruce), `js/fx.js` – pára, kouř, dech a jiskry
- `js/game.js` – vaření, zákazníci, objednávky, chat, nadávky
- `js/story.js` – příběh (5 večerů s úkoly), `js/dad.js` – povídání s tátou, `js/dialogue.js` – fráze ve 4 jazycích, `js/ai.js` – AI zákazníci
- `js/progress.js` – recenze zákazníků a odznaky
- `js/photomode.js`, `css/photo.css` – fotomód (volná kamera, filtry, rozostření, pózy, rámečky, uložení)
- `js/ui.js` – rozhraní, nastavení a interaktivní nápověda, `js/gfx.js` – předvolby grafiky a post-processing
- `lib/` – Three.js r170 (lokálně, funguje i offline)

Pozn.: Náměstí je stylizovaná rekonstrukce Untermarktu, ne přesný 1:1 sken.


## v3 – rework
- **První osoba** (myš se zamkne po kliknutí, WASD, Shift = běh, V = 3. osoba), ruce a držené věci vidíš před sebou.
- **Žádný časový tlak ani honba za penězi** – příběh má za cíl obsloužit pár lidí a popovídat si s nimi (T / 💬).
- **Lis na churros** se ovládá otáčením páky (kroužení myší / prstem), nalévání těsta a kakaa = drž E / levé tlačítko.
- **Dveře stánku** (zaměř + E), zákazníci chodí po náměstí a sami si k pultu přijdou.
- **Den / noc** – přepínač v menu a v nastavení.
- Nové modely postav s oblečkem fiktivních značek, hustší náměstí (pyramida, lavičky, ohňové sudy, stromky).

## v4
- **Pokladna (POS):** zákazník po obsloužení platí – vrať drobné klikáním na mince/bankovky, karta, „zbytek nech“, špatně vrácené drobné.
- **Instagram:** občas se kluk i holka zeptá na Instagram – dáš @u_hotaka (follower navíc) nebo odmítneš.
- **Táta vaří:** Dawid sám dělá objednávky a odkládá je na výdej (zapnout/vypnout zaměřením na tátu).
- Méně zákazníků najednou (max 2), nové detailní vybavení stánku, optimalizace (méně draw callů a světel, MSAA, ostřejší obraz).
