@echo off
title Strudel WebMIDI Dobszekvenszer
cls
echo ========================================================
echo   Strudel WebMIDI 8x16 Dobszekvenszer Rendszerinditas
echo ========================================================
echo.

cd /d "c:\gitrepo\strudel-webmidi-sequencer"

echo [1/3] loopMIDI ellenorzese...
tasklist /fi "imagename eq loopMIDI.exe" 2>NUL | find /i "loopMIDI.exe" >NUL
if errorlevel 1 (
    echo   - loopMIDI inditasa...
    start "" "C:\Program Files (x86)\Tobias Erichsen\loopMIDI\loopMIDI.exe"
) else (
    echo   - loopMIDI mar fut!
)

echo [2/3] Helyi webszerver ellenorzese (Port 8000)...
netstat -ano | findstr :8000 >NUL
if errorlevel 1 (
    echo   - Webszerver inditasa a hatterben...
    start /b "" "C:\Users\B166ER\AppData\Local\Programs\Python\Python311\python.exe" -m http.server 8000
    timeout /t 1 /nobreak >NUL
) else (
    echo   - A webszerver mar fut a 8000-es porton!
)

echo [3/3] Brave bongeszo megnyitasa (Szekvenszer + Strudel)...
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
