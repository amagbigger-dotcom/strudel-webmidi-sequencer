# B166-sequenc-ER — Rendszer Architektúra és AI Útválasztó (INDEX)

Ez a dokumentum a projekt központi tartalomjegyzéke és útmutatója emberi fejlesztők és AI asszisztensek számára.
A fejlesztési munkamenet kezdetén mindig olvasd el a [STATUS.md](file:///c:/gitrepo/strudel-webmidi-sequencer/STATUS.md) fájlt!

---

## 1. ALAPADATOK ÉS CÉLKITŰZÉS
* **Projekt neve:** `B166-sequenc-ER` (`strudel-webmidi-sequencer`)
* **Típus:** Hibrid asztali és webes zenei munkaállomás (DAW + Drum Machine + 3x Synth + Strudel Live Coding Controller).
* **Futtatási környezet:**
  * **Asztali egyfájlos bináris:** Windows x64 önálló futtatható állomány (`B166-sequenc-ER.exe`, ~7.3 MB).
  * **Böngészős kliens:** Vanilla JS (ES Modules), HTML5, CSS3, Web Audio API, WebMIDI API (`http://localhost:8000`).

---

## 2. MODULÁRIS DOKUMENTÁCIÓS TÉRKÉP (AI ROUTER)

Amikor egy adott funkción dolgozol, **NEM kell a teljes kódbázist átolvasnod**. Keresd meg az alábbi táblázatban az érintett területet, és kizárólag a hozzá tartozó specifikációt és forrásfájlokat töltsd be:

| Fejlesztési Terület | Részletes Dokumentáció | Érintett Forrásfájlok | Főbb Felelősségek |
| :--- | :--- | :--- | :--- |
| **Dinamikus Státusz** | [`STATUS.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/STATUS.md) | `STATUS.md` | Aktuális sprint, legutóbb kész funkciók, következő lépés, elakadások (Check-in/Check-out). |
| **Rendszerarchitektúra** | [`docs/ARCHITECTURE.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/ARCHITECTURE.md) | `index.html`<br>`js/app.js`<br>`js/constants.js` | Moduláris inicializálás, eseménybusz, sávkonstansok, makró súlyozási algoritmusok. |
| **Audió Szintézis & EFX** | [`docs/ARCHITECTURE.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/ARCHITECTURE.md) | `js/synth.js`<br>`js/drum_catalog.js` | Web Audio szintézis (10 dob, 3 szinti: analóg/FM/pluck), csatornánkénti 3-sávos EQ, Master EFX busz (Reverb, Delay, Distortion, Master Filter). |
| **MIDI & Szekvenszer Motor** | [`docs/MIDI_SEQUENCER.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/MIDI_SEQUENCER.md) | `js/sequencer.js`<br>`js/midi.js` | 64-lépéses ütemező, Swing, Microtiming Nudge, Velocity, Probability, P-Lock adatsávok, WebMIDI 24 PPQN órajel szinkron, loopMIDI integráció. |
| **Felület & Keverőpult** | [`docs/ARCHITECTURE.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/ARCHITECTURE.md) | `js/ui.js`<br>`css/style.css` | Dinamikus szekvenszer rács renderelés, 14 sávos DAW mixer felület (fader, pan, mute, solo), Channel Inspector fülek, Strudel kódmegjelenítő. |
| **Építés, Launcher & CI** | [`docs/BUILD_WORKFLOW.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/BUILD_WORKFLOW.md) | `launcher.py`<br>`B166-sequenc-ER.spec`<br>`start.bat` | Beépített Python HTTP szerver, PyInstaller standalone .exe fordítás, Brave/Chrome app-mód indítás. |
| **Build Archívum** | [`milestones/BUILD_HISTORY.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/milestones/BUILD_HISTORY.md) | `milestones/*` | Teljes történeti archívum (29 git commit részletes leírása az indulástól a mai napig). |
| **Fejlesztési Módszertan** | [`IDE.md`](file:///c:/gitrepo/strudel-webmidi-sequencer/IDE.md) | `AGENTS.md` | Kontextuskezelési elvek, token-takarékos mikro-ciklusok, Check-in / Check-out folyamat. |

---

## 3. RENDSZERARCHITEKTÚRA ÉS JELFOLYAM

```mermaid
flowchart TD
    subgraph Core_Timing [Időzítés & Szinkronizáció]
        Clock_Int["Belső BPM Időzítő (Web Audio context.currentTime)"]
        Clock_Ext["Külső MIDI Clock (0xF8 - 24 PPQN In)"]
        SeqEngine["Szekvenszer Motor (sequencer.js)\n64 lépés, Swing, Nudge, Prob, P-Lock"]
    end

    subgraph Audio_MIDI_Out [Hanggenerálás & Kimenet]
        WebAudio["Web Audio Szintézis (synth.js)\n10x Dob + 3x Szinti + 3-Band EQ + EFX Rack"]
        WebMidiOut["WebMIDI Kimenet (midi.js)\nCh 10 Dobok, Ch 1..3 Szintik, CC Paraméterek"]
        StrudelBridge["Strudel REPL Bridge (ui.js)\nDinamikus Élő Kódgenerátor"]
    end

    subgraph UI_Layer [Felhasználói Felület (ui.js)]
        GridUI["Szekvenszer Rács (3-soros cellák)"]
        MixerUI["14 Sávos DAW Mixer (Fader, Pan, Mute, Solo)"]
        InspectorUI["Channel Inspector (Voice, 3-Band EQ, EFX)"]
    end

    Clock_Int --> SeqEngine
    Clock_Ext --> SeqEngine

    SeqEngine -->|Lépés események| WebAudio
    SeqEngine -->|Lépés események| WebMidiOut
    SeqEngine -->|Aktuális lépés| GridUI

    MixerUI -->|Mute, Solo, Volume, Pan| WebAudio
    MixerUI -->|Mute, Solo, Volume, Pan| WebMidiOut
    InspectorUI -->|Voice, EQ, EFX értékek| WebAudio
    InspectorUI -->|Voice, EQ, EFX értékek| StrudelBridge
    SeqEngine -->|Minta struktúra| StrudelBridge
```
