#!/usr/bin/env bash
# Gets the iOS Simulator ready for the app. `npm run dev` runs this first, so you rarely run it yourself.
#   1. picks an installed iOS runtime: 26.1 if you have it, otherwise the closest one that works (see
#      pick-ios-runtime.js). It only downloads one (~8 GB) if you have none, or if you ask with --download-runtime.
#   2. creates and boots an iPhone simulator on it
#   3. builds the dev client on this Mac (first run only, ~10 min) and installs it
# Each step is skipped when already done, so later runs take a few seconds.
#
# Building locally replaces `eas build:run`: no EAS login, build quota, or expired builds.
#
# Usage (from the repo root):
#   npm run ios:setup                 # same setup `npm run dev` does, without starting anything
#   npm run ios:setup -- --rebuild    # rebuild the dev client; do this after a native dependency is added
#   npm run ios:install-runtime       # download iOS 26.1, the version the team tests on
set -euo pipefail

# CocoaPods crashes ("Unicode Normalization not appropriate for ASCII-8BIT") without a UTF-8 locale.
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

rebuild=no
download_runtime=no
for arg in "$@"; do
  case "$arg" in
    --rebuild) rebuild=yes ;;
    --download-runtime) download_runtime=yes ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

MOBILE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP="$MOBILE_DIR/ios/build/Build/Products/Debug-iphonesimulator/mobile.app"
BUNDLE_ID="edu.northeastern.sandbox.citizenscience.dev"

node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if (( node_major < 22 )); then
  echo "Node 22+ is required (found $(node -v 2>/dev/null || echo none)). Run: nvm use" >&2
  exit 1
fi

download_ios_26_1() {
  echo "==> Downloading the iOS 26.1 simulator runtime (~8 GB, one time)"
  xcodebuild -downloadPlatform iOS -buildVersion 26.1 -architectureVariant arm64
}
pick_runtime() { xcrun simctl list runtimes -j | node "$MOBILE_DIR/scripts/pick-ios-runtime.js"; }

if [[ "$download_runtime" == yes ]] && ! xcrun simctl list runtimes | grep -q "iOS 26.1 "; then
  download_ios_26_1
fi
picked="$(pick_runtime)"
if [[ -z "$picked" ]]; then
  echo "==> No iOS simulator runtime is installed."
  download_ios_26_1
  picked="$(pick_runtime)"
  if [[ -z "$picked" ]]; then
    echo "Still no iOS simulator runtime. Install one in Xcode > Settings > Components, then run this again." >&2
    exit 1
  fi
fi
read -r RUNTIME RUNTIME_VERSION REACHES_EMULATOR DEVICE_TYPE DEVICE_NAME <<<"$picked"
SIM_NAME="$DEVICE_NAME (iOS $RUNTIME_VERSION)"

if [[ "$REACHES_EMULATOR" == no ]]; then
  echo "WARNING: iOS $RUNTIME_VERSION can't connect to the local Firestore emulator (firebase-ios-sdk#16406), so the" >&2
  echo "         feed, reports and alerts won't load. Install iOS 26.1 with: npm run ios:install-runtime (~8 GB)" >&2
elif [[ "$RUNTIME_VERSION" != 26.1 ]]; then
  echo "==> Using iOS $RUNTIME_VERSION (iOS 26.1, which the team tests on, isn't installed: npm run ios:install-runtime)"
fi

udid="$(xcrun simctl list devices available | grep -F "$SIM_NAME (" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/' || true)"
if [[ -z "$udid" ]]; then
  echo "==> Creating simulator: $SIM_NAME"
  udid="$(xcrun simctl create "$SIM_NAME" "$DEVICE_TYPE" "$RUNTIME")"
fi

# Commands that target the "booted" simulator (like `simctl openurl booted`) need this to be the only one.
for other in $(xcrun simctl list devices booted | grep -oE '[0-9A-F-]{36}' | grep -v "$udid" || true); do
  xcrun simctl shutdown "$other" >/dev/null 2>&1 || true
done
if ! xcrun simctl list devices booted | grep -q "$udid"; then
  echo "==> Booting $SIM_NAME"
  xcrun simctl boot "$udid"
fi
# Show the window if a Simulator app exists. Xcode 27 doesn't ship one; the simulator still runs in the background.
open -a Simulator --args -CurrentDeviceUDID "$udid" 2>/dev/null ||
  echo "    (No Simulator app to show the window; the simulator is running in the background.)"

built=no
if [[ ! -d "$APP" || "$rebuild" == yes ]]; then
  built=yes
  echo "==> Generating the native iOS project"
  (cd "$MOBILE_DIR" && CI=1 npx expo prebuild --platform ios --clean)
  echo "==> Building the dev client (first build takes a while)"
  xcodebuild \
    -workspace "$MOBILE_DIR/ios/mobile.xcworkspace" \
    -scheme mobile \
    -configuration Debug \
    -destination 'generic/platform=iOS Simulator' \
    -derivedDataPath "$MOBILE_DIR/ios/build" \
    -quiet
fi

if [[ "$built" == yes ]] || ! xcrun simctl get_app_container "$udid" "$BUNDLE_ID" >/dev/null 2>&1; then
  echo "==> Installing the dev client"
  xcrun simctl install "$udid" "$APP"
fi

echo "==> Simulator ready: $SIM_NAME"
