#!/usr/bin/env bash
# First-time setup (`npm run setup`): installs every package and gets the iOS Simulator and dev client ready, so
# `npm run dev` only has to start things. Run it again after pulling a new native dependency:
#   npm run rebuild:ios
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if (( node_major < 22 )); then
  echo "Node 22+ is required (found $(node -v 2>/dev/null || echo none)). Run: nvm use" >&2
  exit 1
fi

echo "==> Installing packages (repo root, mobile/)"
npm install --no-audit --no-fund
npm --prefix mobile install --no-audit --no-fund

if ! docker info >/dev/null 2>&1; then
  echo "Docker isn't running. Start Docker Desktop, then run this again." >&2
  exit 1
fi

echo "==> Starting local Supabase and loading test data"
npx supabase start
npm run seed

if [[ "$(uname)" == Darwin ]]; then
  bash mobile/scripts/setup-ios-simulator.sh --setup "$@"
else
  echo "==> Skipping the iOS Simulator (macOS only). Use a dev client on your phone; see the README."
fi

echo "==> Setup done. Start the app with: npm run dev"
