#!/usr/bin/env bash
# Builds (if needed) and starts Tarsya on http://localhost:3000 (also reachable from your phone on the same Wi-Fi).
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-3000}"
[ -d node_modules ] || npm install
if [ ! -f .next/BUILD_ID ] || [ -n "$(find src next.config.ts -newer .next/BUILD_ID -type f 2>/dev/null | head -1)" ]; then
  npm run build
fi
IP="$(ipconfig getifaddr en0 2>/dev/null || true)"
echo "Tarsya → http://localhost:$PORT ${IP:+  (phone: http://$IP:$PORT)}"
echo "Demo login: demo@tarsya.bg / demo1234"
exec npx next start -H 0.0.0.0 -p "$PORT"
