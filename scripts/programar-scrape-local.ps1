# Programa el scraper local (Solo Deportes y Dionysos) en el Programador de tareas de Windows.
# - Corre todos los días a las 02:00.
# - Si la PC estaba apagada a esa hora, corre apenas se prende (StartWhenAvailable).
# - Sólo si hay internet.
# Uso (PowerShell):  powershell -ExecutionPolicy Bypass -File scripts\programar-scrape-local.ps1
$ErrorActionPreference = "Stop"
$cmd = Join-Path $PSScriptRoot "scrape-local.cmd"
$nombre = "PisandoOfertas scraper local"

$accion = New-ScheduledTaskAction -Execute $cmd
$disparador = New-ScheduledTaskTrigger -Daily -At 02:00
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Hours 1) -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName $nombre -Action $accion -Trigger $disparador -Settings $opciones -Force | Out-Null
Get-ScheduledTask -TaskName $nombre | Select-Object TaskName, State, @{n="StartWhenAvailable";e={$_.Settings.StartWhenAvailable}}
