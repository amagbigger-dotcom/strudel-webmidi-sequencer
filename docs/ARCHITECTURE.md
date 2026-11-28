# B166-sequenc-ER — Rendszerarchitektúra Specifikáció (ARCHITECTURE)

Ez a dokumentum a `B166-sequenc-ER` belső moduláris architektúráját, a Web Audio jelfolyamot, a szintetizátor motort és a Strudel kódgenerátor hidat mutatja be.

---

## 1. MODULÁRIS FELÉPÍTÉS (ES MODULES)

A szoftver nulla külső JavaScript keretrendszerrel vagy bundlerrel működik, tiszta szabványos ECMAScript modulokat használva:

```text
js/
├── app.js           # Központi orchestrator: modulok összekötése és eseménykezelés
├── constants.js     # Globális állandók: skálák, profilok, MIDI csatornák, P-Lock sávok
├── drum_catalog.js  # 71 dobgép modell definíciója és hangszín-paraméterei
├── midi.js          # WebMIDI API vezérlés, portok kezelése, 24 PPQN órajel
├── sequencer.js     # 64-lépéses ritmikai és melodikus szekvenszer motor
├── synth.js         # Web Audio szintézis motor, csatornánkénti EQ és Master EFX rack
└── ui.js            # Dinamikus DOM renderelés, DAW keverőpult, Inspector, Strudel bridge
```

### 1.1. Modulok Felelőssége és Függőségei

```mermaid
flowchart LR
    App["app.js (Fő Belépési Pont)"]
    UI["ui.js (Kezelőfelület)"]
    Seq["sequencer.js (Ütemező)"]
    Synth["synth.js (Web Audio DSP)"]
    Midi["midi.js (WebMIDI)"]
    Const["constants.js & drum_catalog.js"]

    App --> UI
    App --> Seq
    App --> Synth
    App --> Midi

    UI --> Const
    Seq --> Const
    Synth --> Const
    App --> Const
```

---

## 2. WEB AUDIO JELFOLYAM ÉS DSP LÁNC (`synth.js`)

A rendszer csatornamodellje szigorúan **14 sávos**:
* **10 Dobcsatorna:** Kick, Snare, Clap, Closed Hat, Open Hat, Low Tom, Mid Tom, High Tom, Percussion, Crash/Ride.
* **3 Szintetizátor csatorna:** Synth 1 (Analóg), Synth 2 (FM), Synth 3 (Pluck).
* **1 Master csatorna:** Globális hangerő, Master Mute és végfok limiter.

### 2.1. Csatornánkénti Jelfeldolgozási Lánc

Minden egyes csatorna saját jelfeldolgozó lánccal rendelkezik:
1. **Hangforrás (Source Node):**
   * *Dobok esetén:* Dinamikus analóg szintézis (Oszcillátor pitch-sweep burkológörbével, zajgenerátor `AudioBuffer`-ből sávszűrővel).
   * *Synth 1 esetén:* Analóg szubtraktív szintézis (2 oszcillátor állítható hullámformával és detune-nal, rezonáns aluláteresztő szűrővel és ADSR burkológörbével).
   * *Synth 2 esetén:* 2-operátoros frekvenciamoduláció (Modulátor $\rightarrow$ Vivő modulációs indexszel).
   * *Synth 3 esetén:* Karplus-Strong fizikai modellezés (rövid zajlökés gerjesztésű késleltetési hurok szűréssel a pengetett húros hangzásért).
2. **3-sávos BiquadFilter EQ:**
   * **Low:** Low-shelf szűrő (100 Hz, $\pm 12$ dB).
   * **Mid:** Peaking szűrő (1 000 Hz, Q = 1.0, $\pm 12$ dB).
   * **High:** High-shelf szűrő (8 000 Hz, $\pm 12$ dB).
3. **Panner Node & Gain Node:** Sztereó panoráma (-1.0 .. +1.0) és csatorna hangerő fader (0.0 .. 1.25).
4. **Mute / Solo Kapuzás:** Hardveres némítási logika.

### 2.2. Master EFX Busz

A csatornák kimenete a Master EFX buszba fut, amely három stúdióeffektet és egy főszűrőt tartalmaz állítható Dry/Wet aránnyal:
* **WaveShaper (Distortion):** S-görbe nemlineáris túlhajtás karakteres analóg szaturációval.
* **Delay Bus:** Ritmikus késleltető visszacsatolt feedback hurokkal és szűrővel.
* **Convolver / Algoritmikus Reverb:** Tágas stúdió térszimuláció diffúz lecsengéssel.
* **Master Filter:** Kapcsolható 24 dB/oktáv LPF/HPF DJ-stílusú sweepeléshez.

---

## 3. STRUDEL LIVE CODING REPL BRIDGE

A szoftver egyik legfontosabb egyedi funkciója a közvetlen Strudel kódgenerátor. A felület valós időben konvertálja a 10 dobsáv és 3 szintetizátor beállított mintázatát szintaktikailag érvényes Strudel / TidalCycles kóddá:

* **Szigorú szintaxis:** Kizárólag egyszeres idézőjelek (`'`), pontos `filterValues` deklaráció.
* **Élő paraméterek:** A csatornák Mute, Solo, Pan, Volume és Voice beállításai azonnal beágyazódnak a generált kódrészletbe.
* **1-kattintásos másolás:** A vágólapra másolt kód közvetlenül beilleszthető a Strudel webes REPL felületére (`https://strudel.cc`).
