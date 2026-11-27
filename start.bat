@echo off
echo ===================================================
echo   Strudel WebMIDI 8x16 Dobszekvenszer Inditasa
echo ===================================================
echo Megnyitas a bongeszoben: http://localhost:8000
start http://localhost:8000
python -m http.server 8000
