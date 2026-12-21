@echo off
REM Trae las ofertas de Solo Deportes y Dionysos desde esta PC y las sube al repo.
REM Para programarlo (todos los dias 02:00, o apenas se prende la PC si estaba apagada):
REM   powershell -ExecutionPolicy Bypass -File scripts\programar-scrape-local.ps1
cd /d "%~dp0.."
git pull --rebase --autostash origin main
call npm install --no-audit --no-fund
call npm run scrape:local -- --push >> "%~dp0scrape-local.log" 2>&1
