# B166-sequenc-ER — Fordítás, Telepítés & Munkafolyamat (BUILD_WORKFLOW)

Ez a dokumentum a helyi futtatást, a PyInstaller standalone Windows executable fordítását és a tesztelési eljárásokat részletezi.

---

## 1. RENDSZERKÖVETELMÉNYEK

* **Operációs Rendszer:** Windows 10 / 11 (64 bites).
* **Futtatókörnyezet:** Python 3.10+ (standard könyvtár: `http.server`, `socketserver`, `threading`, `webbrowser`).
* **Böngésző:** Google Chrome, Brave, vagy Microsoft Edge (szükséges a WebMIDI API és Web Audio API támogatásához).
* **Virtuális MIDI Kábel:** Tobias Erichsen **loopMIDI** (ingyenesen letölthető, a DAW és belső MIDI kommunikációhoz).

---

## 2. GYORS INDÍTÁS HELYI FEJLESZTÉSKOR

A repó gyökerében lévő `start.bat` egykattintásos indítást tesz lehetővé:

```cmd
start.bat
```

### Mi történik a háttérben?
1. A bat fájl ellenőrzi a Python elérhetőségét.
2. Elindítja a `launcher.py` szkriptet.
3. A launcher elindítja a háttérben a helyi webszervert a 8000-es porton (`http://localhost:8000`).
4. Megkeresi a telepített loopMIDI-t, és elindítja a háttérben.
5. Megnyitja az alkalmazást app-módban (`--app=http://localhost:8000`) a fellelhető böngészővel (Brave $\rightarrow$ Chrome $\rightarrow$ Edge sorrendben).

---

## 3. STANDALONE WINDOWS BINÁRIS (.EXE) FORDÍTÁSA

A projekt önálló, telepítést nem igénylő egyetlen futtatható állománnyá fordítható a PyInstaller segítségével:

### 3.1. PyInstaller Telepítése (ha még nincs):
```bash
pip install pyinstaller
```

### 3.2. Fordítás a Meglévő Spec Fájl Alapján:
A repóban készen található a `B166-sequenc-ER.spec` konfiguráció:

```powershell
pyinstaller B166-sequenc-ER.spec --clean
```

### 3.3. Eredmény:
* A fordítás után a `dist/` mappában létrejön a **`B166-sequenc-ER.exe`** (~7.3 MB).
* A bináris beágyazva tartalmazza az `index.html`, `css/` és `js/` forrásfájlokat a PyInstaller `_MEIPASS` mechanizmusán keresztül.
* A friss binárist a gyökérbe másolhatod:
```powershell
Copy-Item dist\B166-sequenc-ER.exe .\B166-sequenc-ER.exe -Force
```

---

## 4. HIBAELHÁRÍTÁS ÉS GYIK

### 4.1. "Már fut egy másik szerver a 8000-es porton"
A `launcher.py` hibatűrő (`allow_reuse_address = True`, és elnyeli a címütközési kivételt). Ha a 8000-es port foglalt, az alkalmazás automatikusan csatlakozik a már futó példányhoz.

### 4.2. "A böngésző nem látja a MIDI portokat"
1. Győződj meg róla, hogy a **loopMIDI** el van indítva, és létrehoztál legalább 1 virtuális portot (pl. `loopMIDI Port`).
2. A böngésző felső címsorában engedélyezd a WebMIDI hozzáférést az oldalhoz.

### 4.3. "Nem szól a hang a böngészőben"
A modern böngészők biztonsági szabályzata (Autoplay Policy) megköveteli az első felhasználói kattintást az audió kontextus feloldásához. Kattints a felület bármely pontjára (pl. a Play gombra), és a Web Audio motor azonnal aktívvá válik.
