@echo off
REM Trae las ofertas de Solo Deportes y Dionysos desde esta PC y las sube al repo.
REM Programar 1 vez por dia (antes de las 03:00, que es cuando corre el scraper de GitHub):
REM   schtasks /Create /SC DAILY /ST 02:00 /TN "PisandoOfertas scraper local" /TR "\"%~f0\""
cd /d "%~dp0.."
git pull --rebase --autostash origin main
call npm install --no-audit --no-fund
call npm run scrape:local -- --push >> "%~dp0scrape-local.log" 2>&1
