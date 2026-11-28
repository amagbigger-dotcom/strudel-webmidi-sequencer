# B166-sequenc-ER | Drum & Synth Workstation

Moduláris felépítésű, önálló asztali zenei groovebox és szekvenszer munkaállomás, 10 dedikált dobsávval (71 dobgép autentikus szintetizált és profilozott hangszíneivel), 3 analóg/FM/pluck szintetizátorral, beépített arpeggiatorral, 14 sávos DAW mixerrel, 3-sávos EQ-val, stúdió EFX-ekkel, közvetlen WebMIDI integrációval és Strudel Live Coding REPL kóddobozzal.

## Fejlesztői Munkamenet és Dokumentáció
A projekt szigorúan az [IDE.md](file:///c:/gitrepo/strudel-webmidi-sequencer/IDE.md) token-optimalizált munkamenetét és architektúráját követi:
* 🤖 **[AGENTS.md](file:///c:/gitrepo/strudel-webmidi-sequencer/AGENTS.md)**: Statikus rendszerdirektívák, szál- és időzítési modell, kódolási konvenciók.
* 🚦 **[STATUS.md](file:///c:/gitrepo/strudel-webmidi-sequencer/STATUS.md)**: Dinamikus állapot, aktuális sprint és check-in / check-out protokoll.
* 🗺️ **[docs/INDEX.md](file:///c:/gitrepo/strudel-webmidi-sequencer/docs/INDEX.md)**: AI Router és részletes forrásfájl-térkép.
* 📜 **[milestones/BUILD_HISTORY.md](file:///c:/gitrepo/strudel-webmidi-sequencer/milestones/BUILD_HISTORY.md)**: Teljes történeti mérföldkő archívum.

## Projektstruktúra

```text
strudel-webmidi-sequencer/
├── index.html          # Fő HTML oldal (felület váz)
├── css/
│   └── style.css       # Sötét téma, rács, mixer és kezelőszervek stílusai
├── js/
│   ├── app.js          # Fő belépési pont (modulok inicializálása és összekötése)
│   ├── constants.js    # Sávok, dobgép-profilok, velocity és P-Lock konstansok
│   ├── drum_catalog.js # 71 dobgép modell és hangszín katalógus
│   ├── midi.js         # WebMIDI API kezelés, portok, üzenetküldés és 24 PPQN clock
│   ├── sequencer.js    # 64-lépéses szekvenszer, swing, probability, nudge és P-Lock
│   ├── synth.js        # Web Audio szintézis motor, csatorna EQ és Master EFX rack
│   └── ui.js           # Dinamikus rács, 14 sávos DAW mixer, Inspector és Strudel bridge
├── docs/               # Moduláris specifikációk (INDEX, ARCHITECTURE, MIDI_SEQUENCER, BUILD_WORKFLOW)
├── milestones/         # Történeti mérföldkő archívum (BUILD_HISTORY.md)
├── launcher.py         # Beépített Python webszerver és ablakos indító
├── start.bat           # 1-kattintásos indító Windows-ra
├── B166-sequenc-ER.exe # Önálló, lefordított futtatható bináris (~7.3 MB)
├── AGENTS.md           # AI rendszerkódex és statikus direktívák
├── STATUS.md           # Dinamikus állapotkövető (Check-in/Check-out)
├── .aiignore           # Kontextusvédelmi kizárások
└── README.md           # Projekt dokumentáció
```

## Funkciók

- **8 sáv × 16 lépés** dobszekvenszer
- **Lépésenkénti intenzitás:** 0 (Ki), 1 (Soft – Vel 55), 2 (Normal – Vel 95), 3 (Accent – Vel 127) — bal klikkel léptethető, jobb klikkel törölhető
- **Sync mód kapcsoló:**
  - `Internal`: állítható BPM (számmező + csúszka), belső órajel
  - `External`: külső MIDI Clock (`0xF8`, 24 PPQN) és Start/Continue/Stop (`0xFA` / `0xFB` / `0xFC`) fogadása a kiválasztott MIDI bemeneten
- **Dobgép-profilok:** General MIDI Drums, Roland TR-808, Roland TR-909, LinnDrum
- **Tiszta ES Moduláris felépítés:** Nincs külső függőség, a logika tisztán elkülönített JavaScript modulokra van bontva.

## Indítás és használat

Az alkalmazás ES modulokat (`import`/`export`) használ, ezért helyi webszerverről kell futtatni (a modern böngészők a `file:///` protokollon biztonsági okokból blokkolják a modulok betöltését):

### Gyors indítás (Windows):
1. Kattints duplán a **`start.bat`** fájlra. Ez automatikusan elindítja a Python beépített webszerverét a 8000-es porton, és megnyitja az alapértelmezett böngészőt (`http://localhost:8000`).

### Kézi indítás terminálból:
```bash
python -m http.server 8000
```
vagy bármilyen egyéb statikus szerverrel (pl. VS Code *Live Server* kiegészítő).

### MIDI használat:
1. Hozz létre virtuális MIDI portot (pl. **loopMIDI** Windows-on vagy **IAC Driver** macOS-en).
2. Nyisd meg a szekvenszert WebMIDI-t támogató böngészőben (Chrome, Edge, Opera).
3. Állítsd be a kívánt Sync módot, a MIDI be-/kimeneti portokat, a dobgép-profilt és a csatornát.
