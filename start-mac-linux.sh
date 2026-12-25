#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "=========================================="
echo "  AzMedia CMS - Yerli Başladıcı (Mac/Linux)"
echo "=========================================="

if ! command -v node >/dev/null 2>&1; then
  echo "XƏTA: Node.js tapılmadı. Zəhmət olmasa https://nodejs.org ünvanından Node.js quraşdırın."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "İlk dəfə işə salınır: asılı paketlər yüklənir..."
  npm install
fi

echo "Server işə salınır: http://localhost:3000"
(sleep 2 && (open "http://localhost:3000" 2>/dev/null || xdg-open "http://localhost:3000" 2>/dev/null || true)) &
npm run dev
