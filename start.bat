@echo off
title Strudel WebMIDI Dobszekvenszer
cls
echo ========================================================
echo   Strudel WebMIDI Szekvenszer Rendszerinditas
echo ========================================================
echo.

:: 1. Ugras a batch fajl sajat mappajaba (barmilyen gepen vagy pendrive-on mukodik!)
cd /d "%~dp0"

:: 2. loopMIDI ellenorzese es inditasa ha letezik
echo [1/3] loopMIDI ellenorzese...
tasklist /fi "imagename eq loopMIDI.exe" 2>NUL | find /i "loopMIDI.exe" >NUL
if errorlevel 1 (
    if exist "C:\Program Files (x86)\Tobias Erichsen\loopMIDI\loopMIDI.exe" (
        echo   - loopMIDI inditasa...
        start "" "C:\Program Files (x86)\Tobias Erichsen\loopMIDI\loopMIDI.exe"
    ) else if exist "C:\Program Files\Tobias Erichsen\loopMIDI\loopMIDI.exe" (
        echo   - loopMIDI inditasa...
        start "" "C:\Program Files\Tobias Erichsen\loopMIDI\loopMIDI.exe"
    ) else (
        echo   - loopMIDI nincs telepitve (beepitett WebAudio hang ettol fuggetlenul mukodik).
    )
) else (
    echo   - loopMIDI mar fut!
)

:: 3. Helyi webszerver ellenorzese es automatikus inditasa (Port 8000)
echo [2/3] Helyi webszerver ellenorzese (Port 8000)...
netstat -ano | findstr :8000 >NUL
if errorlevel 1 (
    echo   - Webszerver inditasa...
    
    :: Kiserlet 1: Rendszer PATH-ban levo 'python' parancs
    where python >NUL 2>&1
    if not errorlevel 1 (
        start /b "" python -m http.server 8000
        goto server_ready
    )
    
    :: Kiserlet 2: Windows Python launcher ('py')
    where py >NUL 2>&1
    if not errorlevel 1 (
        start /b "" py -m http.server 8000
        goto server_ready
    )
    
    :: Kiserlet 3: Helyi felhasznaloi AppData Python
    if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" (
        start /b "" "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" -m http.server 8000
        goto server_ready
    )
    if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
        start /b "" "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -m http.server 8000
        goto server_ready
    )
    if exist "%LOCALAPPDATA%\Programs\Python\Python310\python.exe" (
        start /b "" "%LOCALAPPDATA%\Programs\Python\Python310\python.exe" -m http.server 8000
        goto server_ready
    )

    :: Kiserlet 4: Node.js (npx serve) ha telepitve van
    where npx >NUL 2>&1
    if not errorlevel 1 (
        start /b "" npx serve -p 8000 -s .
        goto server_ready
    )

    echo.
    echo FIGYELEM: Nem talalhato Python vagy Node.js a gepen!
    echo A helyi webszerver inditasahoz szukseg van a Pythonra:
    echo Toltsd le innen: https://www.python.org/downloads/
    echo (Telepiteskor jelold be: 'Add python.exe to PATH')
    echo.
    pause
    exit /b 1

:server_ready
    timeout /t 2 /nobreak >NUL
) else (
    echo   - A webszerver mar fut a 8000-es porton!
)

:: 4. Bongeszo megnyitasa
echo [3/3] Bongeszo megnyitasa (Szekvenszer + Strudel)...
if exist "C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" (
    start "" "C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" "http://localhost:8000" "https://strudel.cc"
) else (
    start http://localhost:8000
    start https://strudel.cc
)

echo.
echo ========================================================
echo   MINDEN SIKERESEN ELINDULT!
echo   - Szekvenszer: http://localhost:8000
echo   - Strudel weboldal: https://strudel.cc
echo ========================================================
timeout /t 3 >NUL
exit
