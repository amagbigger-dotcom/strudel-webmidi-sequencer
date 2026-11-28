# B166-sequenc-ER — RENDSZERDIREKTÍVÁK & SZABÁLYZAT (AGENTS)

Ez a dokumentum a projekt statikus architektúrális alapjait, szinkronizációs szabályait és fejlesztési viselkedési direktíváit rögzíti.
Minden munkamenet kezdetén a dinamikus állapotot és az aktuális célt a [STATUS.md](file:///c:/gitrepo/strudel-webmidi-sequencer/STATUS.md) fájlból kell olvasni!

---

## 1. ALAPADATOK ÉS TECH STACK
* **Projekt neve / Termék:** `B166-sequenc-ER` (`strudel-webmidi-sequencer`)
* **Architektúra:** Hibrid asztali és webes zenei munkaállomás (DAW + Szekvenszer + Szintetizátor + Strudel Live Coding Controller).
* **Kliens / Web felület:** Vanilla JavaScript (ES Modules, modern böngésző futtatókörnyezet, nulla npm vagy külső bundler függőség).
* **Audió & MIDI Motor:**
  * **Web Audio API:** Beépített analóg dobszintézis, 3 szintetizátor (Analog 2-Osc, FM 2-Op, Karplus-Strong Pluck), 3-sávos EQ és Master EFX rack (Reverb, Delay, Distortion, Filter).
  * **WebMIDI API 1.0:** 24 PPQN MIDI Clock fogadás és küldés, Note On/Off, CC vezérlés (loopMIDI virtuális port támogatás).
  * **Strudel REPL Bridge:** Dinamikus TidalCycles/Strudel pattern kód generálás élő másolással és live-coding integrációval.
* **Asztali Burkolat (Launcher & Build):**
  * **Python 3:** Beépített mini HTTP szerver (`launcher.py`, 8000-es port).
  * **PyInstaller (Windows x64):** Standalone egyetlen `.exe` bináris (`B166-sequenc-ER.exe`, ~7.3 MB), amely magában foglalja az összes statikus klienst és a kiszolgálót.
  * **Böngésző Integráció:** Automatikus alkalmazásablakos indítás (`--app=http://localhost:8000`) Brave, Chrome vagy Edge alatt.

---

## 2. MODULÁRIS DOKUMENTÁCIÓS ROUTER (`docs/`)
Részletes alrendszer-specifikációk a célzott feladatokhoz:
* 🗺️ **[docs/INDEX.md](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/INDEX.md)**: AI Router, teljes forrásfájl-térkép és komponens felelősségek.
* 🏗️ **[docs/ARCHITECTURE.md](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/ARCHITECTURE.md)**: Teljes rendszerarchitektúra, Web Audio jelfolyam, ES modulok kapcsolata és Strudel bridge.
* 🎹 **[docs/MIDI_SEQUENCER.md](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/MIDI_SEQUENCER.md)**: MIDI csatornák (Ch 10 dobok, Ch 1–3 szintik), CC paraméterek, 24 PPQN órajelkezelés.
* ⚙️ **[docs/BUILD_WORKFLOW.md](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/BUILD_WORKFLOW.md)**: PyInstaller build folyamat, hordozható indítás (`start.bat`) és tesztelési lépések.
* 📜 **[milestones/BUILD_HISTORY.md](file:///c:/gitrepo/strudel-webmidi-sequencer/milestones/BUILD_HISTORY.md)**: Teljes történeti archívum (29 git commit részletes leírása).
* 💡 **[IDE.md](file:///c:/gitrepo/strudel-webmidi-sequencer/IDE.md)**: Fejlesztési munkamenet, token-menedzsment és a Check-in/Check-out protokoll elvei.

---

## 3. IDŐZÍTÉSI & KONKURENCIA SZABÁLYOK
A hangszintézis és a szekvenszer időzítése kritikus pontosságot igényel:
1. **Audió Időzítés (Web Audio Context Time):** Az ütemezést és az események indítását az `AudioContext.currentTime` nagy pontosságú órájához kell igazítani. SOHA ne hagyatkozz közvetlenül a JavaScript `setTimeout` vagy `setInterval` időzítőjére a hangok megszólaltatásakor (a main thread terhelése akadozást okoz).
2. **Külső MIDI Clock (24 PPQN):** A beérkező `0xF8` Tick üzeneteket a `midi.js` dolgozza fel. A számláló 6 tickenként (16-od lépés) lépteti a szekvenszert.
3. **UI és Audio Szétválasztása:** A grafikus felület és a playhead renderelése (`requestAnimationFrame` vagy alacsony prioritású callback) nem blokkolhatja a Web Audio és WebMIDI hívásokat.
4. **Master Mute & Solo Integritás:** Ha a Master Mute aktív, sem belső Web Audio hang, sem külső MIDI esemény nem indulhat el. Csatorna Solo esetén kizárólag a kijelölt csatornák szólalhatnak meg.

---

## 4. KÓDOLÁSI ÉS FEJLESZTÉSI KONVENCIÓK
* **Moduláris határok (SOLID):** Tiszta, 200–400 soros, szigorúan egy felelősséget ellátó ES modulok. Nincs globális állapot-szemét; az állapotkezelés a dedikált modulokon keresztül történik.
* **10 Dob + 3 Szinti + 1 Master Modell:** A rendszer 10 dobsávból (Kick, Snare, Clap, Closed Hat, Open Hat, Low Tom, Mid Tom, High Tom, Percussion, Crash/Ride), 3 szintetizátorból (Synth 1 Ch 1, Synth 2 Ch 2, Synth 3 Ch 3) és 1 Master sávból áll. Ezt a felépítést minden új funkciónak tiszteletben kell tartania.
* **P-Lock és Makró Súlyozás:** A lépésenkénti Voice paraméterek (Pitch, Decay, Cutoff, Resonance) 0–127 tartományban mozognak, és a Channel Inspector 0–200%-os makró súlyozási csúszkáival kombinálódnak.
* **Strudel Snippet Formázás:** A generált live-coding mintának mindig szintaktikailag helyesnek kell lennie: szigorúan egyszeres idézőjelek, helyes `filterValues` szintaxis és csatorna-szétválasztás.

---

## 5. MUNKAMENET-PROTOKOLL (CHECK-IN / CHECK-OUT)
1. **Kezdéskor (Check-in):** Minden feladat megkezdése előtt olvasd el a `STATUS.md` fájlt a pillanatnyi fókusz, a legutóbbi mérföldkő és az ismert korlátok megismeréséhez.
2. **Célzott fókusz:** Kizárólag a feladathoz közvetlenül kapcsolódó forrásfájlokat töltsd be (a `docs/INDEX.md` router segítségével).
3. **Befejezéskor (Check-out):** Mielőtt befejezed a választ, frissítsd a `STATUS.md` fájlt az elért eredménnyel, a következő lépéssel és az esetleges ismert hibákkal.
