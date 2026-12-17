@echo off
setlocal
cd /d "%~dp0"

echo Genshin character database server starting...
echo PC:     http://localhost:8080/
echo Tablet: http://192.168.0.2:8080/
start "" "http://localhost:8080/"
node "%~dp0server.js"

pause
