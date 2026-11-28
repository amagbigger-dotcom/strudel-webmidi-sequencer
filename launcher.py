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
    print("   STRUDEL WEBMIDI SZEKVENSZER & SZINTETIZATOR (STANDALONE)")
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

    # 3. Bongeszo megnyitasa
    time.sleep(0.4)
    url_seq = f"http://localhost:{PORT}"
    url_strudel = "https://strudel.cc"

    brave_paths = [
        r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe")
    ]
    opened = False
    for bp in brave_paths:
        if os.path.exists(bp):
            try:
                subprocess.Popen([bp, url_seq, url_strudel])
                opened = True
                print("  [+] Brave bongeszo megnyitva (Szekvenszer + Strudel.cc).")
                break
            except Exception:
                pass

    if not opened:
        try:
            webbrowser.open(url_seq)
            webbrowser.open(url_strudel)
            print("  [+] Alapertelmezett bongeszo megnyitva.")
        except Exception:
            pass

    print()
    print("=" * 62)
    print("   A RENDSZER SIKERESEN ELINDULT ES HASZNALATRA KESZ!")
    print(f"   - Szekvenszer felulet: {url_seq}")
    print(f"   - Strudel elo kodolo:  {url_strudel}")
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
