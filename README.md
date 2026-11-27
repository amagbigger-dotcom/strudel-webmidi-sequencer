# Strudel WebMIDI 8×16 Dobszekvenszer

Helyi, keretmentes HTML alkalmazás (`index.html`), amely 8 sávos, 16 lépéses dobszekvenszert biztosít lépésenkénti intenzitással (velocity), belső/külső MIDI sync támogatással és dobgép-profilokkal a **Web MIDI API**-n keresztül.

## Funkciók

- **8 sáv × 16 lépés** dobszekvenszer
- **Lépésenkénti intenzitás:** 0 (Ki), 1 (Soft – Vel 55), 2 (Normal – Vel 95), 3 (Accent – Vel 127) — bal klikkel léptethető, jobb klikkel törölhető
- **Sync mód kapcsoló:**
  - `Internal`: állítható BPM (számmező + csúszka), belső órajel
  - `External`: külső MIDI Clock (`0xF8`, 24 PPQN) és Start/Continue/Stop (`0xFA` / `0xFB` / `0xFC`) fogadása a kiválasztott MIDI bemeneten
- **Dobgép-profilok:** General MIDI Drums, Roland TR-808, Roland TR-909, LinnDrum

## Használat

1. Hozz létre virtuális MIDI portot (pl. **IAC Driver** macOS-en vagy **loopMIDI** Windows-on).
2. Nyisd meg az `index.html` fájlt WebMIDI-t támogató böngészőben (Chrome, Edge, Opera).
3. Állítsd be a Sync módot, a MIDI be-/kimeneti portokat, a dobgép-profilt és a csatornát.
