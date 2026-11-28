# AI-asszisztált Fejlesztési Munkamenet és Optimalizáció (IDE)

Az AI-asszisztált fejlesztőkörnyezetekben a legnagyobb kihívás a **kontextus (tokenek) szigorú menedzselése**. Az alábbi dokumentum összefoglalja a hatékony munkavégzéshez szükséges struktúrát és legjobb gyakorlatokat a `B166-sequenc-ER` projektben.

---

## 1. Az ideális munkamenet (Workflow)

A fejlesztés folyamatos "mikro-ciklusokból" álló iteráció:

1. **Tervezés és Scope:** Meghatározzuk a konkrét, jól körülhatárolt mikro-feladatot.
2. **Kontextus betöltése:** Az AI elolvassa az `AGENTS.md` szabályokat és a `STATUS.md` aktuális állapotot.
3. **Generálás/Módosítás:** Az AI célzottan elvégzi a kódmódosítást a megfelelő modulban (`js/`).
4. **Tesztelés és Validálás:** Helyi böngészős vagy build tesztelés (`start.bat`).
5. **Állapot frissítése:** A feladat elvégzését az AI azonnal bejegyzi a `STATUS.md` fájlba (Check-out).
6. **Tiszta lap (Context Wipe):** Új munkamenet (session) indítása a következő feladathoz.

---

## 2. Rendszer promptok: Mi kerül az `AGENTS.md` fájlba?

Az `AGENTS.md` az AI alapbeállítása. **Soha ne ide kerüljenek a dinamikus adatok (TODO, sprint státusz, naplók)!**

**Mi van benne? (Statikus, irányadó adatok — max 100–150 sor):**
* **Tech stack és környezet:** Vanilla JS ES modulok, Web Audio API, WebMIDI API, Python launcher, PyInstaller build.
* **Kódolási konvenciók:** 10 dob + 3 szinti architektúra, SOLID moduláris felépítés.
* **Időzítési és szálkezelési szabályok:** Web Audio Context time védelem, aszinkron MIDI eseménykezelés, UI leválasztás.
* **Viselkedési direktívák:** Kötelező Check-in/Check-out protokoll a `STATUS.md` fájllal.

---

## 3. A dokumentáció és a dinamikus állapot struktúrája

A naplózást, tervezést és architektúrát dedikált fájlokba szedjük a `docs/` és `milestones/` mappákban:
* **`STATUS.md`:** Az aktuális fókusz, kész feladatok, következő lépés és elakadások (Check-in/Check-out).
* **`docs/INDEX.md`:** AI Router — melyik feladathoz melyik forrásfájlt kell beolvasni.
* **`docs/ARCHITECTURE.md`:** Rendszerarchitektúra és jelfolyam.
* **`docs/MIDI_SEQUENCER.md`:** MIDI és szekvenszer motor specifikáció.
* **`docs/BUILD_WORKFLOW.md`:** Fordítás és futtatás leírása.
* **`milestones/BUILD_HISTORY.md`:** Történeti mérföldkő archívum.

---

## 4. Tokenfelhasználás és futási idő csökkentése

* **Fájlok feldarabolása (Modularitás):** Törekedj a max 200–400 soros, tiszta felelősségű modulokra.
* **Kontextus ürítése:** Új feladat = új tiszta munkamenet.
* **Célzott fájlhivatkozások (AI Router):** Csak a közvetlenül releváns fájlokat töltsd be (pl. MIDI hibánál csak a `midi.js`-t).
* **AI Ignore (`.aiignore`):** Zárd ki a build mappákat (`build/`, `dist/`), az `.exe` binárisokat és az ideiglenes fájlokat.

---

## 5. Állapot menedzselése: A Check-in / Check-out protokoll

A leghatékonyabb módszer a dinamikus állapot követésére a dedikált `STATUS.md` fájl karbantartása.

**A folyamat:**
1. **Kezdéskor (Check-in):** *"Minden feladat elkezdése előtt olvasd el a `STATUS.md`-t."*
2. **A `STATUS.md` tartalma:**
   * **Legutolsó stabil mérföldkő:** A legfrissebb bevált commit vagy verzió.
   * **Jelenlegi cél / Sprint:** A munkamenet konkrét fókusza.
   * **Kész feladatok:** Röviden az elkészült fejlesztések.
   * **Következő lépés:** Konkrét, azonnal végrehajtható "Next Action".
   * **Ismert hibák / Elakadások:** Zsákutcák és kerülendő pontok.
3. **Befejezéskor (Check-out):** *"Mielőtt befejezed a választ, frissítsd a `STATUS.md` fájlt a tényekkel."*
