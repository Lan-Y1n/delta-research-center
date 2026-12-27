@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "MODE=prod"
set "FORCE_BUILD=0"
for %%A in (%*) do (
  if /I "%%~A"=="--dev" set "MODE=dev"
  if /I "%%~A"=="--build" set "FORCE_BUILD=1"
)

node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22 || (m===22 && n>=18) ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Please install Node.js 22.18+ or 24 LTS from https://nodejs.org/
  pause
  exit /b 1
)

if "%MODE%"=="dev" if not defined PORT set "PORT=5173"
if "%MODE%"=="dev" (
  if not exist "node_modules" (
    echo [DELTA] Installing dependencies...
    where pnpm >nul 2>nul
    if not errorlevel 1 (
      call pnpm install || goto :fail
    ) else (
      call npm install || goto :fail
    )
  )
  echo [DELTA] Starting development server at http://localhost:%PORT%
  where pnpm >nul 2>nul
  if not errorlevel 1 (
    call pnpm dev --port %PORT%
  ) else (
    call npm run dev -- --port %PORT%
  )
  goto :eof
)

if not defined PORT set "PORT=4173"

if "%FORCE_BUILD%"=="1" goto :do_build
if not exist "dist\index.html" goto :do_build
goto :start_prod

:do_build
if not exist "node_modules" (
  echo [DELTA] Installing dependencies...
  where pnpm >nul 2>nul
  if not errorlevel 1 (
    call pnpm install || goto :fail
  ) else (
    call npm install || goto :fail
  )
)
echo [DELTA] Building production bundle...
where pnpm >nul 2>nul
if not errorlevel 1 (
  call pnpm build || goto :fail
) else (
  call npm run build || goto :fail
)

:start_prod
echo [DELTA] Starting Delta Research Institute at http://localhost:%PORT%
echo [DELTA] Press Ctrl+C to stop.
node server\adminServer.mjs
if errorlevel 1 goto :fail
goto :eof

:fail
echo.
echo [ERROR] Startup failed. Check the messages above.
pause
exit /b 1
