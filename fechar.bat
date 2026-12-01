@echo off
title UniMatricula - fechar
echo Encerrando o site (porta 5530)...
powershell -NoProfile -Command "$ids = Get-NetTCPConnection -LocalPort 5530 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; if ($ids) { $ids | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }; Write-Host 'Servidor encerrado.' } else { Write-Host 'Nada estava rodando.' }"
taskkill /fi "WINDOWTITLE eq UniMatricula - servidor*" /f >nul 2>nul
timeout /t 3 >nul
