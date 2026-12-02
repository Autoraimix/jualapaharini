@echo off
echo Restarting BeliApaHarini background server on port 3001...
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue; foreach ($row in $c) { Stop-Process -Id $row.OwningProcess -Force -ErrorAction SilentlyContinue }"
timeout /t 1 /nobreak >nul
wscript.exe "C:\Users\Raimi\BeliApaHarini\tools\autostart\start-silent.vbs"
echo BeliApaHarini restarted in the background. Log: C:\Users\Raimi\BeliApaHarini\data\server.log
