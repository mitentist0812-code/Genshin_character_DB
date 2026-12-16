@echo off
setlocal
cd /d "%~dp0"

echo Genshin character database server starting...
echo PC:     http://localhost:8080/genshin_DB.html
echo Tablet: http://192.168.0.2:8080/genshin_DB.html
start "" "http://localhost:8080/genshin_DB.html"
node "%~dp0server.js"

pause
