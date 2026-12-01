#!/usr/bin/env bash
# The mobile half of `npm run dev`: gets the iOS Simulator ready, starts Expo, and opens the app on it.
# With --no-simulator (`npm run dev:no-sim`), it only starts Expo; open the app yourself.
#
# Opens the app with `simctl openurl` instead of `expo start --ios`, which crashes on Xcode 27 (it checks for
# the Simulator app, which Xcode 27 doesn't ship).
set -euo pipefail

MOBILE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$MOBILE_DIR"

if [[ "${1:-}" == --no-simulator ]]; then
  echo "==> Starting Expo without the simulator. Open the app from a dev client and pick this server."
  exec npx expo start --dev-client --port 8081
fi

if [[ "$(uname)" != Darwin ]]; then
  echo "No iOS Simulator on this OS; starting Expo only. Open the app on your device from the dev client." >&2
  exec npx expo start --dev-client --port 8081
fi

# The app is opened at port 8081, so don't let Expo move to another port or open someone else's Metro.
if lsof -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port 8081 is already in use (another Metro server?). Stop it, then run this again." >&2
  exit 1
fi

bash scripts/setup-ios-simulator.sh

# Once Metro is serving, point the dev client at it. Give up after 2 minutes so this never lingers.
(
  for _ in $(seq 1 120); do
    if curl -fs http://127.0.0.1:8081/status 2>/dev/null | grep -q running; then
      echo "==> Opening the app on the simulator"
      xcrun simctl openurl booted "exp+mobile://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081"
      exit 0
    fi
    sleep 1
  done
  echo "Metro didn't start within 2 minutes; open the app on the simulator yourself." >&2
) &

exec npx expo start --dev-client --port 8081
