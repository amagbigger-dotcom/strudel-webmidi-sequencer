# B166-sequenc-ER | Drum & Synth Workstation

Moduláris felépítésű, önálló asztali zenei groovebox és szekvenszer munkaállomás, 10 dedikált dobsávval (71 dobgép 2 780 valódi WAV hangmintájával), 3 analóg/FM/pluck szintetizátorral, beépített arpeggiatorral, 14 sávos DAW mixerrel, 3-sávos EQ-val, stúdió EFX-ekkel és közvetlen WebMIDI integrációval.

## Projektstruktúra

```text
strudel-webmidi-sequencer/
├── index.html          # Fő HTML oldal (felület váz)
├── css/
│   └── style.css       # Sötét téma, rács és kezelőszervek stílusai
├── js/
│   ├── app.js          # Fő belépési pont (modulok inicializálása és összekötése)
│   ├── constants.js    # Sávok, dobgép-profilok, velocity szintek konstansai
│   ├── midi.js         # WebMIDI API kezelés, portok, üzenetküldés és clock fogadás
│   ├── sequencer.js    # Szekvenszer állapot, belső időzítő és lépéskezelés
│   └── ui.js           # Dinamikus rács renderelés, playhead és kezelőszervek UI
├── start.bat           # 1-kattintásos indító Windows-ra (Python http.server)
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
