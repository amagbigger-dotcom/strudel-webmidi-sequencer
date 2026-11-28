# B166-sequenc-ER — MIDI & Szekvenszer Specifikáció (MIDI_SEQUENCER)

Ez a dokumentum a WebMIDI csatornakiosztást, a 24 PPQN órajel-szinkronizációt, a 64-lépéses szekvenszer motort, a P-Lock és a microtiming nudge logikát részletezi.

---

## 1. WEBMIDI INTEGRÁCIÓ ÉS CSATORNATÉRKÉP

A `midi.js` modul kezeli a böngésző WebMIDI API 1.0 kapcsolatát:
* **Automatikus portválasztás:** Keresi a rendszerszintű **loopMIDI** virtuális portot. Ha megtalálja, automatikusan összerendeli a be- és kimenetet.
* **Többcsatornás szétválasztás:**

| Csatorna | Rendeltetés | Hangszer / Szerepkör | Támogatott Események |
| :--- | :--- | :--- | :--- |
| **MIDI Ch 10** | Dobok & Ütősök | 10 Dobsáv (71 dobgép GM és autentikus hangjai) | Note On / Note Off (Velocity 0–127), CC 7 (Volume), CC 10 (Pan), CC 120 (All Sound Off) |
| **MIDI Ch 1** | Szintetizátor 1 | Analóg szubtraktív szintetizátor dallam és arpeggio | Note On / Off, CC 7 (Vol), CC 10 (Pan), CC 74 (Filter Cutoff), CC 71 (Resonance) |
| **MIDI Ch 2** | Szintetizátor 2 | FM szintetizátor (Frekvenciamoduláció) | Note On / Off, CC 7 (Vol), CC 10 (Pan), CC 74 (Cutoff), CC 71 (Reso) |
| **MIDI Ch 3** | Szintetizátor 3 | Pluck szintetizátor (Karplus-Strong) | Note On / Off, CC 7 (Vol), CC 10 (Pan), CC 74 (Cutoff), CC 71 (Reso) |

---

## 2. ÓRAJEL ÉS SZINKRONIZÁCIÓ

A szekvenszer két szinkronizációs módot támogat:

### 2.1. Belső Szinkron (Internal Sync & Zero-Drift Engine)
* **BPM Tartomány:** 40 – 300 BPM (tizedpontos stabilitás).
* **Időzítő Bázis:** Az `AudioContext.currentTime` kristály-pontos hardveres órájához kötött **High-Precision Lookahead Scheduler** (120 ms előretekintési ablak, 25 ms-os mintavételezési periódus).
* **Zéró Kumulatív Drift:** A lépések ideje nem a késleltetett callbackből, hanem szigorúan számtani léptetéssel adódik össze (`nextStepTime += stepDuration`). Ez garantálja, hogy külső fix tempójú zenék mellett (pl. 138.000 BPM) órák után sem mászik el a zene ritmusa.
* **WebMIDI Hardveres Timestamp:** A Note On/Off és CC üzenetek nagyfelbontású `performance.now()` időbélyeggel mennek ki az operációs rendszer felé.
* **MIDI Clock Küldés:** A szekvenszer 24 PPQN órajelet (`0xF8`) generál és küld a kiválasztott MIDI kimenetre 16-odonként 6 darab hardveres timestamp-pel ellátott pulzussal.

### 2.2. Külső Szinkron (External MIDI Clock)
* **Bemeneti Órajel:** 24 PPQN (Pulse Per Quarter Note) beérkező `0xF8` állapotbájtok.
* **Léptetés:** Minden 6. beérkező tick üzenet egy darab 16-od hangjegy lépést vált ki a szekvenszerben.
* **Realtime Státuszbájtok:**
  * `0xFA` (Start): A szekvenszer visszaugrik az 1. lépésre és elindul.
  * `0xFB` (Continue): A lejátszás a pillanatnyi pozícióról folytatódik.
  * `0xFC` (Stop): A lejátszás azonnal leáll, minden aktív hangjegy Note Off üzenetet kap.

---

## 3. 64-LÉPÉSES SZEKVENSZER MOTOR (`sequencer.js`)

A szekvenszer minden egyes sávra független mintázatot, poliritmikus hosszúságot és irányt biztosít:

### 3.1. Háromsoros Interaktív Cellák
A szekvenszer rács minden lépése egy 3-soros cellából áll:
1. **Gate (Kapu):** Bal klikkel be/kikapcsolható (On/Off).
2. **Velocity (Dinamika):** 0–127 tartományban állítható vertikális húzással vagy egérgörgővel (Lépcsők: Soft = 55, Normal = 95, Accent = 127).
3. **Probability (Valószínűség):** 0–100% közötti esély a lépés megszólalására (Humanizálás és generatív groove-ok).

### 3.2. P-Lock (Parameter Locking) Sávok
Minden sávhoz dedikált P-Lock automatizációs sávok tartoznak:
* **Pitch (Hangmagasság):** -24 .. +24 félhang lépésenkénti moduláció.
* **Decay (Lecsengés):** Lépésenkénti burkológörbe hossz.
* **Cutoff (Szűrő frekvencia):** Lépésenkénti aluláteresztő nyitottság.
* **Resonance (Rezonancia):** Lépésenkénti csúcskiemelés.
* **Makró Súlyozás:** A Channel Inspector 0–200%-os szorzója felerősítheti vagy csillapíthatja az automatizációt.

### 3.3. 2064 Szegmenses Vonalzó, Microtiming Nudge és Swing
* **2064 Szegmenses Geometriai Vonalzó:** A 16 lépéses teljes zenei kör szigorúan **2 064 szegmensre** van felosztva, vagyis minden egyes 16-od lépés **129 szegmensből** áll (`16 × 129 = 2064`).
* **Nudge Potméterek (±64 szegmens):** Lépésenként $-64$ .. $+64$ szegmensnyi időbeli eltolás. Ha a Step 1-et maximálisan előretoljuk (+64 szegmens), a Step 2-t pedig maximálisan visszahúzzuk (-64 szegmens), a két hang között **hajszálpontosan 1 szegmensnyi rés/köz marad** ($129 - 64 - 64 = 1$), így a hangok sosem esnek egybe.
* **116 BPM Referencia:** 116 BPM-nél a 2064 szegmenses kör éppen ~2064 ms-ra esik, így 1 szegmens ideje egzaktul $\approx 1.000$ ms.
* **Swing:** 0–100% globális páros-lépés késleltetés a triolás, jazzes vagy UK garage lüktetéshez.

### 3.4. Poliritmikus Körhatár és Irány
Minden sáv egyedi lépésszámmal rendelkezhet (1–64 lépés), valamint 4 lejátszási iránnyal:
* `Forward`: Normál balról jobbra haladás.
* `Reverse`: Hátulról előre lejátszás.
* `PingPong`: Oda-vissza oszcilláló mozgás.
* `Random`: Véletlenszerű lépésválasztás.
