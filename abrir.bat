@echo off
title UniMatricula - abrir
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)

powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 5530 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if errorlevel 1 (
  start "UniMatricula - servidor (feche com fechar.bat)" /min cmd /k "node scripts\dev-server.cjs"
  timeout /t 2 /nobreak >nul
)

start "" http://localhost:5530
echo Site: http://localhost:5530
echo Para encerrar, execute fechar.bat
timeout /t 4 >nul
