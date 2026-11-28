import os
import sys
import webbrowser
import subprocess
import threading
import time
from http.server import SimpleHTTPRequestHandler
import socketserver

PORT = 8000

# PyInstaller egyetlen exe futtatasakor a sys._MEIPASS tarolja a beagyazott fajlokat
if getattr(sys, 'frozen', False):
    BASE_DIR = sys._MEIPASS
else:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        # Tiszta kimenet, nem szemeteljuk a konzolt minden egyes asset keresnel
        pass

def start_server():
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), Handler) as httpd:
            httpd.serve_forever()
    except Exception as e:
        # Ha a 8000-es port mar foglalt (pl. mar fut egy szerver), az sem baj
        pass

def main():
    print("=" * 62)
    print("   B166-sequenc-ER - DRUM & SYNTH WORKSTATION (STANDALONE)")
    print("=" * 62)
    print()

    # 1. Helyi webszerver inditasa a hatterben
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()
    print(f"  [+] Helyi webszerver aktiv: http://localhost:{PORT}")

    # 2. loopMIDI inditasa ha telepitve van a gepen
    loopmidi_paths = [
        r"C:\Program Files (x86)\Tobias Erichsen\loopMIDI\loopMIDI.exe",
        r"C:\Program Files\Tobias Erichsen\loopMIDI\loopMIDI.exe"
    ]
    for p in loopmidi_paths:
        if os.path.exists(p):
            try:
                subprocess.Popen([p], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                print("  [+] loopMIDI virtualis MIDI kabel elinditva.")
                break
            except Exception:
                pass

    # 3. B166-sequenc-ER vezerlo es Strudel.cc megnyitasa egymas mellett
    time.sleep(0.4)
    url_seq = f"http://localhost:{PORT}"
    url_strudel = "https://strudel.cc"

    browser_paths = [
        r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
    ]
    opened = False
    for bp in browser_paths:
        if os.path.exists(bp):
            try:
                # 1. B166-sequenc-ER onallo alkalmazas-ablak
                subprocess.Popen([bp, f"--app={url_seq}", "--window-size=1200,820", "--window-position=40,40"])
                # 2. Strudel.cc elo hangkodolo a bongeszoben
                time.sleep(0.3)
                subprocess.Popen([bp, url_strudel, "--window-size=1100,820", "--window-position=1260,40"])
                opened = True
                print("  [+] B166-sequenc-ER vezerlo es Strudel.cc sikeresen elinditva egymas mellett!")
                break
            except Exception:
                pass

    if not opened:
        try:
            webbrowser.open(url_seq)
            webbrowser.open(url_strudel)
            print("  [+] Alapertelmezett bongeszo megnyitva mindket felulettel.")
        except Exception:
            pass

    print()
    print("=" * 62)
    print("   B166-sequenc-ER SIKERESEN ELINDULT ES HASZNALATRA KESZ!")
    print(f"   - Allomas URL: {url_seq}")
    print()
    print("   (A program leallitasahoz zard be ezt a konzol ablakot.)")
    print("=" * 62)
    print()

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nLeallitas...")
        sys.exit(0)

if __name__ == "__main__":
    main()
