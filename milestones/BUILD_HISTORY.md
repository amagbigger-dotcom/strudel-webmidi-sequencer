# B166-sequenc-ER — Teljes Történeti Mérföldkő Archívum (BUILD_HISTORY)

Ez a dokumentum a `B166-sequenc-ER` (`strudel-webmidi-sequencer`) projekt teljes fejlesztési történetét rögzíti mérföldkövekre bontva, az első kezdeti commitoktól a jelenlegi stabil architektúráig.
Minden új dinamikus állapotot és az aktuális feladatokat a [STATUS.md](file:///c:/gitrepo/strudel-webmidi-sequencer/STATUS.md) fájl tartalmazza.

---

## 1. Mérföldkő Ciklusok Áttekintése

| Ciklus | Git Commit Tartomány | Dátum | Főbb Változtatások és Mérföldkövek |
| :--- | :--- | :--- | :--- |
| **Ciklus 1: Alapozás & Moduláris Refaktor** | `ef147e5` – `c215b4c` | 2026-11-27 | Monolitikus prototípus felépítése, majd szétbontása tiszta ES6 JavaScript modulokra (`app.js`, `constants.js`, `midi.js`, `sequencer.js`, `ui.js`) és különálló CSS-re (`style.css`). |
| **Ciklus 2: Web Audio & Strudel Híd** | `8c7bdf4` – `e124c31` | 2026-11-27 | Beépített Web Audio szintézis motor, loopMIDI automatikus felderítés, Strudel interakciós kód doboz, 26 autentikus dobgép profil dinamikus csatornaméretezéssel. |
| **Ciklus 3: Stúdió Mixer & 64-lépéses Engine** | `eddf8cf` – `414e9fb` | 2026-11-27 | 14 sávos DAW keverőpult, vertikális fader, Mute/Solo, Master FX rack, Tabbed Channel Inspector (Voice, 3-sávos EQ, Strudel EFX), 64-lépéses szekvenszer, swing, P-Lock paramétersávok, microtiming nudge potméterek, JSON projektmentés és -betöltés. |
| **Ciklus 4: Szintetizátorok & Hordozhatóság** | `d261cb2` – `b035574` | 2026-11-28 | 3 beépített szintetizátor csatorna (analóg 2-oszcillátor, FM 2-operátor, karplus-strong pluck), arpeggiator, melodikus szekvenszer, `trackSettings` inicializálás védelme, hordozható indítás (`start.bat`). |
| **Ciklus 5: Önálló Exe & 71 Dobgép Modell** | `f0283ec` – `de26778` | 2026-11-28 | Első standalone `StrudelWebMIDI.exe` PyInstaller fordítással, 71 dobgépes katalógus (`drum_catalog.js`), fix 10 hibrid dobsáv, egységes csatornaméretezés, Mute/Solo gombok helyreállítása. |
| **Ciklus 6: WAV Mintatár & B166 Átnevezés** | `53d95da` – `b79df6a` | 2026-11-28 | 71 dobgép 2 780 valódi stúdió WAV hangmintájának beágyazása, projekt hivatalos átnevezése **B166-sequenc-ER**-re, dedikált `--app` ablakos böngésző indító mód (`launcher.py`). |
| **Ciklus 7: Strudel Bridge & MIDI Szétválasztás** | `5edd5de` – `1feda2b` | 2026-11-28 | Strudel live kód híd szintaxis pontosítása (egyszeres idézőjelek, `filterValues`), független MIDI csatorna routing (Ch 10 dobok, Ch 1–3 szintik), 3-sávos EQ és EFX paraméterek beágyazása a kódgenerátorba, synth1 némítás javítása. |
| **Ciklus 8: Karcsúsítás & Pure WebMIDI Exe** | `6180a09` – `9870487` | 2026-11-28 | 2 400+ redundáns fájl és a teljes offline WAV mintatár eltávolítása; tiszta Web Audio és WebMIDI szekvenszer kontroller architektúra; a bináris mérete **187 MB-ról 7.3 MB-ra** csökkentve (`B166-sequenc-ER.exe`). |

---

## 2. Részletes Commit Történet

### Commit `9870487` (2026-11-28) — *Legutolsó Stabil Mérföldkő*
* **Üzenet:** `Completely remove sample library and sample_map; streamline pure WebMIDI controller to 7.3MB executable`
* **Változtatások:**
  * Teljes mértékben eltávolítva a nehéz WAV mintatár és `sample_map.js` függőség.
  * Tiszta Web Audio analóg szintézis fallback és közvetlen WebMIDI vezérlés.
  * A lefordított Windows bináris (`B166-sequenc-ER.exe`) mérete 7 704 487 bájt (~7.3 MB).

### Commit `6180a09` (2026-11-28)
* **Üzenet:** `Optimize codebase: purge dead libraries, remove 2400+ redundant files, optimize executable from 187MB down to 25MB`
* **Változtatások:** Nem használt hangminták és ideiglenes tesztfájlok kiürítése a repóból.

### Commit `1feda2b` (2026-11-28)
* **Üzenet:** `Fix synth1 mute, drum kit switching, voice params and EFX routing; remove synthToggle`
* **Változtatások:** Szintetizátor 1 némításának szálkezelése, dobfelszerelés váltás stabilitása, EFX busz útvonalak tisztítása.

### Commit `3de1ca6` (2026-11-28)
* **Üzenet:** `Fix MIDI channel separation, preserve drum sound types, integrate 3-band EQ and EFX into Strudel code generator`
* **Változtatások:** MIDI csatornák szigorú szétválasztása (dobok: Ch 10, szinti 1: Ch 1, szinti 2: Ch 2, szinti 3: Ch 3), Strudel live snippet generátor kibővítése csatornánkénti EQ és effektek kódjaival.

### Commit `e8583a3` (2026-11-28)
* **Üzenet:** `Fully connect Mixer Mute, Solo, Volume, Pan and Voice Parameters to live MIDI output and dynamic Strudel snippet`
* **Változtatások:** A keverőpult minden potmétere és gombja közvetlenül modulálja mind a helyi Web Audio motort, mind a kiküldött WebMIDI CC üzeneteket, mind a generált Strudel kódot.

### Commit `f505b7f` (2026-11-28)
* **Üzenet:** `Fix Strudel live bridge snippet: use single quotes and correct filterValues syntax`
* **Változtatások:** A Strudel REPL kompatibilitás javítása a böngészős live-coding felülethez.

### Commit `5edd5de` (2026-11-28)
* **Üzenet:** `feat: Pontositott Strudel live kód hid, csendes kontroller alapallapot es parhuzamos stúdió inditas`
* **Változtatások:** Strudel bridge finomítás, tiszta csendes alapállapot induláskor.

### Commit `b79df6a` (2026-11-28)
* **Üzenet:** `feat: Hivatalos atnevezes B166-sequenc-ER-re, app mode dedikalt ablakos inditas es uj B166-sequenc-ER.exe`
* **Változtatások:** Névadás rögzítése, PyInstaller spec frissítés (`B166-sequenc-ER.spec`), Brave/Chrome `--app` indítási mód.

### Commit `53d95da` (2026-11-28)
* **Üzenet:** `feat: Integralt 71 dobgépes teljes WAV hangminta konyvtar (2780 stúdió minta) offline lejatszassal es ujraforditott standalone exe`
* **Változtatások:** 71 dobgép mintaarchívum beágyazása (később a Ciklus 8-ban felváltotta a pure WebMIDI + Web Audio motor).

### Commit `de26778` – `f9e04f6` (2026-11-28)
* **Változtatások:** Keverőpult Mute és Solo gombok méretezése, vizuális magasság illesztés, 10 dobsáv + 3 szinti sáv + Master nézet garanciája, dobgép választó legördülők megbízható betöltése.

### Commit `25f6f55` (2026-11-28)
* **Üzenet:** `feat: Integralt Strudel motor, 71 dobgep katalogus, fix 10 hibrid dobcsatorna, WebMIDI sync es ujraforditott StrudelWebMIDI.exe`
* **Változtatások:** 71 gépes katalógus integrálása, fix 10 csatorna architektúra.

### Commit `f0283ec` (2026-11-28)
* **Üzenet:** `feat: Onallo futtathato StrudelWebMIDI.exe (beepitett webszerver es osszes forrasfajl)`
* **Változtatások:** `launcher.py` bevezetése egyszerű beépített HTTP szerverrel, standalone PyInstaller build workflow.

### Commit `b035574` – `bdb3652` (2026-11-28)
* **Változtatások:** `start.bat` hordozhatóvá tétele (`%~dp0`), Python felderítés, `trackSettings` védelmi inicializálás.

### Commit `d261cb2` (2026-11-28)
* **Üzenet:** `feat: 3 szinti csatorna a mixer végén, modellváltás, arpeggiator, lánc végi filter és melodikus szekvenszer`
* **Változtatások:** Szintetizátor architektúra megvalósítása a Web Audio motorban (Analóg, FM, Pluck).

### Commit `414e9fb` – `389c2b1` (2026-11-27)
* **Változtatások:** 0–127 microtiming nudge potméterek bevezetése sávonként, projekt mentés/betöltés JSON formátumban, P-Lock voice paraméter sávok (Pitch, Decay, Cutoff, Reso), 0–200% makró súlyozási csúszkák.

### Commit `dca0720` – `fab25ef` (2026-11-27)
* **Változtatások:** 64-lépéses szekvenszer, swing időzítés, fokuszált 3-soros cellák (Gate, Velocity, Probability), sávonkénti körhatár és lejátszási irány (Forward, Reverse, PingPong, Random).

### Commit `f7ecbe8` – `eddf8cf` (2026-11-27)
* **Változtatások:** 14 sávos DAW keverőpult megvalósítása, Master FX rack (Reverb, Delay, Distortion) Dry/Wet vezérléssel, csatornánkénti 3-sávos EQ (Low, Mid, High), hibakezelő logger.

### Commit `e124c31` – `8c7bdf4` (2026-11-27)
* **Változtatások:** 26 autentikus dobgép profil szintézise, automatikus loopMIDI port választás, Strudel pattern generátor híd.

### Commit `c215b4c` – `ef147e5` (2026-11-27)
* **Változtatások:** A kezdeti monolitikus HTML/JS prototípus refaktorálása moduláris ES architektúrára.
