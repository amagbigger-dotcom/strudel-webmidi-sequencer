# AKTUÁLIS FEJLESZTÉSI STÁTUSZ & SPRINT (STATUS)

* **Legutolsó stabil mérföldkő:** Build #35 (Sync Offset / Phase Align Nudge Vezérlő & Valós Idejű Latency Kompenzáció)
* **Dátum:** 2026. november 28. 21:25
* **Telepített / Futtatható bináris:** `c:\gitrepo\strudel-webmidi-sequencer\B166-sequenc-ER.exe` és `C:\Users\B166ER\Desktop\B166-sequenc-ER.exe` (7 706 556 bájt, frissítve az Asztalon is)
* **Környezet:** Windows x64, Python 3 HTTP szerver (8000-es port), WebMIDI API, Web Audio API, Chromium böngésző app-módban (`--app=http://localhost:8000`).

---

## 1. Jelenlegi Fókusz / Sprint
* **Fő cél:** Valós idejű fázisigazítás és hardveres latency kompenzáció (Sync Offset / Nudge):
  1. **Sync Offset / Phase Align Nudge Vezérlő:** Közvetlenül a felső eszköztáron (a Sync menü mellett) elérhető valós idejű fázisigazító egység.
  2. **Interaktív Nudge gombok és csúszka:** `<<` (-10 ms), `<` (-1 ms), kattintható badge (`0 ms` reset), `>` (+1 ms), `>>` (+10 ms), és finomhangoló csúszka (`-100 ms .. +100 ms`).
  3. **Valós idejű Audio DSP eltolás:** Az eltolási érték valós időben belenyúl a lépések és a hangmotor megszólalási idejébe, így a DJ zenék vagy külső DAW beatje mellé fülre azonnal, tökéletes fázisba (0.0 ms eltérés) lehet húzni a dobgépet.
  4. **Perzisztens mentés:** A `syncOffsetMs` bekerült az exportálási és importálási JSON projektstruktúrába is.

---

## 2. Legutóbb Elkészült Funkciók (Build #1 – #35)
* [x] **Sync Offset / Phase Align Nudge Vezérlő (Build #35):**
  - **Új UI Toolbar Vezérlő (`index.html`, `css/style.css`, `ui.js`):** Megjelent a Sync Offset gombcsoport és csúszka.
  - **Valós Idejű Fáziseltolás (`sequencer.js`, `app.js`):** A `syncOffsetMs` minden lépés `offsetMs` értékéhez hozzáadódik, lehetővé téve a hangkártya (WASAPI / ASIO) pufferméretéből adódó fix késleltetések azonnali füllel történő kiegyenlítését.
  - **Friss Standalone EXE:** `B166-sequenc-ER.exe` újrafordítva (7 706 556 bájt).
* [x] **Zéró Indítási Latency & 24-Tick Csúszóablak Clock Követés (Build #34):**
  - **80 ms Latency Eltávolítva (`sequencer.js`):** A korábbi 80 ms-os indítási késleltetés azonnali 5 ms-ra csökkentve.
  - **Fő-szál CPU Thrashing Megszüntetése (`app.js`):** Megszűnt a 55 Hz-es DOM szövegmező újrarajzolás.
  - **Jitter-mentes 24-Tick Órajel (`midi.js`):** Stabil, pontos tempo detektálás és szekvenszer követés.
  - **Automatikus Külső Szinkronváltás:** Külső Play vagy Clock érkezésekor azonnali szinkron.
  - **Friss Standalone EXE:** `B166-sequenc-ER.exe` lefordítva (7 706 985 bájt).
* [x] **Külső MIDI Play/Stop Kétirányú Javítás & MMC / Transport CC (Build #33):**
  - **MMC & CC Transport Támogatás (`midi.js`):** A Realtime `0xFA`/`0xFC` mellett mostantól kezeli az MMC SysEx (`F0 7F .. 06 02/01 F7`) és a népszerű MIDI billentyűzetek Transport CC gombjait (CC 41, 42, 115, 116, 117).
  - **All Notes Off & All Sound Off (`midi.js`):** Megvalósítva az `allNotesOff()` metódus: Stop gombra és külső leállásra mind a 16 MIDI csatornára kiküldi a CC 123 és CC 120 parancsokat.
  - **Lejátszás / Megállítás Szinkron (`app.js`, `sequencer.js`):** `onPlayStateChange` mostantól minden módban azonnal elküldi a `0xFA` és `0xFC` státuszbájtokat, az `onStart` pedig feloldja az AudioContext-et és elindítja a lejátszást.
  - **Friss Standalone EXE:** `B166-sequenc-ER.exe` újrafordítva (7 706 947 bájt).
* [x] **Szimmetrikus ±64 Szegmens Nudge & 250ms Mély Lookahead Scheduler (Build #32):**
  - **Szimmetrikus Nudge Csúszka:** A Nudge potméter teljesen át lett állítva a valós `-64 .. 0 .. +64` szegmens tartományra (129 diszkrét állapot). A sarokban megjelenő badge mostantól `0`-t ír, ha a lépés griden van, és nem `64`-et. A két végállás pontosan `-64` (korábban) és `+64` (később), megszűnt a korábbi aszimmetrikus `+63`.
  - **Mély Lookahead & Negatív Microtiming Védelem:** A scheduler előretekintési ideje 120 ms-ról 250 ms-ra növelve (20 ms ellenőrzési intervallum), az indítási felkészülés pedig 35 ms-ról 80 ms-ra nőtt. Így a -64 szegmensnyi visszahúzás (116 BPM-nél ~ -64 ms) sosem csúszik a jelenlegi hangkártya-idő (`AudioContext.currentTime`) mögé, megszüntetve az azonnali clamp kényszert és a mikrorángásokat.
  - **Újrafordított Standalone EXE:** `B166-sequenc-ER.exe` sikeresen frissítve (7 707 001 bájt).
* [x] **2064 Szegmenses Vonalzó & 129 Szegmens Lépésenként (Build #31):**
  - Kijavítva a korábbi hibás 128-as osztó: mostantól a `constants.js` és `ui.js` szigorúan a 129 szegmenses osztást és a $\pm 64$ szegmens nudge eltolást használja.
  - Ellenőrzött matematikai rés: $1.0000$ szegmens a két szomszédos lépés között.
  - Friss önálló futtatható bináris újrafordítva: `B166-sequenc-ER.exe` (7 706 255 bájt).
* [x] **High-Precision Lookahead Scheduler & Zéró Kumulatív Drift (Build #30):**
  - Megszűnt a setTimeout-alapú tempóinstabilitás és lebegés.
  - A szekvenszer atomi pontossággal követi a BPM-et; a belső Web Audio és a WebMIDI szinkronban van, 24 PPQN MIDI Clock kiküldéssel.
  - Új standalone futtatható bináris lefordítva: `B166-sequenc-ER.exe` (7 703 283 bájt).
* [x] **Teljes WAV mintatár eltávolítása & Tiszta 7.3 MB kontroller bináris (Commit `9870487`):**
  - Eltávolítva 2 400+ WAV hangminta és a nehéz `sample_map.js` függőség.
  - Tiszta Web Audio analóg szintézis fallback és közvetlen WebMIDI vezérlés. A lefordított bináris mérete 187 MB-ról 7.3 MB-ra csökkent.
* [x] **Szintetizátor 1 Mute, Dobkészlet váltás és EFX Routing javítása (Commit `1feda2b`):**
  - Synth 1 némításának szálbiztonsága megoldva, `synthToggle` eltávolítva, tiszta EFX busz útvonalak.
* [x] **Független MIDI csatornák, 3-sávos EQ és EFX integráció a Strudel kódba (Commit `3de1ca6`):**
  - Dobok: Ch 10, Synth 1: Ch 1, Synth 2: Ch 2, Synth 3: Ch 3.
  - Dinamikus TidalCycles/Strudel snippet generátor automatikusan beágyazza az EQ és effekt értékeket.
* [x] **Mixer kezelőszervek teljes összekötése (Commit `e8583a3`):**
  - Pan, Volume, Mute, Solo és Voice paraméterek szinkronban vezérlik a Web Audio DSP-t, a WebMIDI kimenetet és a Strudel kódot.
* [x] **Dedikált Alkalmazásablakos Indítás & Átnevezés (Commit `b79df6a`):**
  - Hivatalos elnevezés: **B166-sequenc-ER**.
  - A `launcher.py` automatikusan keret nélküli alkalmazásablakban (`--app=http://localhost:8000`) nyitja meg a Brave, Chrome vagy Edge böngészőt.
* [x] **71 Autentikus Dobgép Katalógus (Commit `25f6f55`):**
  - Teljes Roland, Korg, Linn, Oberheim, Yamaha, E-mu, Casio, Elektron, Akai, Boss, Alesis dobgép választék.
* [x] **3 Szintetizátor Csatorna & Arpeggiator (Commit `d261cb2`):**
  - Analog (2 oszcillátor), FM (2 operátoros frekvenciamoduláció), Pluck (Karplus-Strong fizikai modellezés).
* [x] **64-lépéses Szekvenszer Motor P-Lock és Microtiming funkcióval (Commits `414e9fb` – `dca0720`):**
  - Gate, Velocity (0–127), Probability (0–100%), Microtiming Nudge (-50..+50%).
  - Lépésenkénti Voice paraméterek (Pitch, Decay, Cutoff, Resonance) és 0–200% makró súlyozási csúszkák.

---

## 3. Következő Lépés (Next Action)
* [ ] **Projekt mentés / betöltés (JSON) tesztelése és bővítése:**
  - Teljes szekvenszer állapot (minták, P-Lock adatok, mixer állások, szinti presetek) hibamentes perzisztenciája és azonnali visszatöltése.
* [ ] **Arpeggiator skálák és minták bővítése:**
  - Pentaton, Blues, Dór, Fríg, Líd és Mixolíd skálák hozzáadása az arpeggiator motorhoz (`synth.js`).

---

## 4. Ismert Elakadások és Korlátok
* **loopMIDI függőség Windows alatt:** A böngésző WebMIDI kimenetének külső DAW-ba vagy szintetizátorba vezetéséhez virtuális MIDI kábel (pl. Tobias Erichsen loopMIDI) szükséges. A `launcher.py` automatikusan ellenőrzi és megpróbálja elindítani, ha telepítve van.
* **WebMIDI biztonsági házirend:** Modern böngészőkben a WebMIDI API kizárólag biztonságos környezetben (`https://` vagy `http://localhost`) működik. A `launcher.py` által nyújtott `http://localhost:8000` teljes mértékben megfelel ennek a követelménynek.
