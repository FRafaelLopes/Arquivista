@echo off
rem Dois cliques aqui iniciam o Arquivista e abrem o navegador.
chcp 65001 >nul
cd /d "%~dp0"
where pnpm >nul 2>nul || (
  echo Instale o Node.js e o pnpm antes: veja a secao "Como rodar" do README.
  pause
  exit /b 1
)
node scripts\iniciar.mjs
pause
