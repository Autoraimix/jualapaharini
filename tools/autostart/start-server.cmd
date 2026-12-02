@echo off
cd /d "C:\Users\Raimi\BeliApaHarini"
if not exist "data" mkdir "data"

netstat -ano | findstr ":3001 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
  exit /b 0
)

echo [%date% %time%] Starting BeliApaHarini server...>> "C:\Users\Raimi\BeliApaHarini\data\server.log"
"C:\Program Files\nodejs\node.exe" "C:\Users\Raimi\BeliApaHarini\server\index.js" >> "C:\Users\Raimi\BeliApaHarini\data\server.log" 2>&1
