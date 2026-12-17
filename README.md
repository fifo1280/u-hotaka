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
- **Akční lišta dole** (nebo klepnutí na stroj ve 3D) otevře stanici. Klávesy `1–8`, `E` = odložit, `C` = kamera, `Esc` = pauza.
- Churros: 🔧 Lis (naplnit, **držet a pustit v zelené zóně**) → 🍳 Fritéza (vytáhnout, až je zlatá) → 🧂 Cukr → 🍦 Kornout + dip → **Podat** na lístku objednávky.
- Lívanečky: 🥞 nalít → otočit → sundat → 🍓 poleva. Apfelkrapfen: 🍩 vzít 3 ks → 🧂 posypat. Kakao: ☕.
- Klepni na zákazníka (nebo jeho lístek) → **chat**: pozdravit, pokecat, smlouvat… nebo **🤬 vynadat**. Nadávat drzým je OK, slušným ne!

## AI zákazníci (volitelné)
Nastavení → **AI zákazníci** → vlož Anthropic API klíč (claude.com / console). Zákazníci pak odpovídají volně pomocí Claude
(výchozí model Claude Opus 5.5, pro rychlost lze zvolit Haiku 5.5). Bez klíče funguje vestavěná knihovna frází.
Klíč se ukládá jen do localStorage tvého prohlížeče a posílá se přímo na api.anthropic.com.

## Hlasy (TTS)
- **Prohlížeč** – zdarma; nejlepší jsou neuronové hlasy v Edge („Online (Natural)") a Chrome (Google).
- **ElevenLabs Multilingual v2** – nejvyšší kvalita ve všech 4 jazycích; vlož vlastní API klíč v Nastavení → Zvuk & hlas.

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
- `js/characters.js` – procedurální postavy (16 účesů, 10 čepic, 7 typů zimních bund, emoce)
- `js/game.js` – vaření, zákazníci, objednávky, chat, nadávky
- `js/story.js` – příběh (5 dní), `js/dialogue.js` – fráze ve 4 jazycích, `js/ai.js` – Claude, `js/tts.js` – hlasy
- `lib/` – Three.js r170 (lokálně, funguje i offline)

Pozn.: Náměstí je stylizovaná rekonstrukce Untermarktu, ne přesný 1:1 sken.
