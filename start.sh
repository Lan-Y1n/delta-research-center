#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

MODE="prod"
FORCE_BUILD=0
for arg in "$@"; do
  case "$arg" in
    --dev) MODE="dev" ;;
    --build) FORCE_BUILD=1 ;;
    -h|--help)
      echo "Usage: ./start.sh [--dev | --build]"
      echo "  (default)  Start production server on PORT (default: 4173)"
      echo "  --dev      Install deps if needed and run Vite dev server (default: 5173)"
      echo "  --build    Force rebuild dist/ before starting production server"
      exit 0
      ;;
  esac
done

if ! node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22 || (m===22 && n>=18) ? 0 : 1)" 2>/dev/null; then
  echo "[ERROR] Please install Node.js 22.18+ or 24 LTS from https://nodejs.org/" >&2
  exit 1
fi

run_pm() {
  if command -v pnpm >/dev/null 2>&1; then
    pnpm "$@"
  elif command -v npm >/dev/null 2>&1; then
    if [ "$1" = "install" ]; then
      npm install
    else
      npm run "$1" -- "${@:2}"
    fi
  else
    echo "[ERROR] Neither pnpm nor npm was found to install/build dependencies." >&2
    exit 1
  fi
}

if [ "$MODE" = "dev" ]; then
  export PORT="${PORT:-5173}"
  if [ ! -d "node_modules" ]; then
    echo "[DELTA] Installing dependencies..."
    run_pm install
  fi
  echo "[DELTA] Starting development server at http://localhost:${PORT}"
  if command -v pnpm >/dev/null 2>&1; then
    exec pnpm dev --port "${PORT}"
  else
    exec npm run dev -- --port "${PORT}"
  fi
fi

export PORT="${PORT:-4173}"

if [ "$FORCE_BUILD" -eq 1 ] || [ ! -f "dist/index.html" ]; then
  if [ ! -d "node_modules" ]; then
    echo "[DELTA] Installing dependencies..."
    run_pm install
  fi
  echo "[DELTA] Building production bundle..."
  run_pm build
fi

echo "[DELTA] Starting Delta Research Institute at http://localhost:${PORT}"
echo "[DELTA] Press Ctrl+C to stop."
exec node server/adminServer.mjs
