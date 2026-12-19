#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[Pitchside] Backend sanal ortamı hazırlanıyor..."
cd "$ROOT_DIR/backend"
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt

echo "[Pitchside] FastAPI başlatılıyor (http://localhost:8000)..."
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

trap 'echo "[Pitchside] Servisler kapatılıyor..."; kill $BACKEND_PID 2>/dev/null || true' EXIT

echo "[Pitchside] Frontend bağımlılıkları kontrol ediliyor..."
cd "$ROOT_DIR/frontend"
if [ ! -d "node_modules" ]; then
  npm install
fi

echo "[Pitchside] Next.js başlatılıyor (http://localhost:3000)..."
NEXT_PUBLIC_API_URL="http://localhost:8000" npm run dev
