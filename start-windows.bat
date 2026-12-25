@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   AzMedia CMS - Yerli Basladici (Windows)
echo ==========================================

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo XETA: Kompüterinizde Node.js tapilmadi.
  echo Zehmet olmasa https://nodejs.org saytindan Node.js yukleyib yeniden yoxlayin.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Ilk defe ise salinir: lazimi paketler yuklenir...
  call npm install
  if %errorlevel% neq 0 (
    echo Paketlerin yuklenmesi zamani xeta bas verdi.
    pause
    exit /b 1
  )
)

echo Server ishe salinir: http://localhost:3000
start "" http://localhost:3000
call npm run dev
pause
