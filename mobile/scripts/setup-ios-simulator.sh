#!/usr/bin/env bash
# Gets the iOS Simulator ready for the app:
#   1. picks an installed iOS runtime: 26.1 if you have it, otherwise the closest one that works (see
#      pick-ios-runtime.js)
#   2. creates and boots an iPhone simulator on it
#   3. installs the dev client on it
#
# `npm run dev` runs this without flags: it never downloads or builds, and says to run `npm run setup` if
# something's missing. `npm run setup` runs it with --setup, which also offers to download iOS 26.1 (~8 GB) and
# builds the dev client on this Mac (~10 min). Building locally replaces `eas build:run`: no EAS login, build
# quota, or expired builds.
#
#   --setup    may download iOS 26.1 and build the dev client
#   --rebuild  --setup, and rebuild the dev client even if it's built; do this after a native dependency is added
set -euo pipefail

# CocoaPods crashes ("Unicode Normalization not appropriate for ASCII-8BIT") without a UTF-8 locale.
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

setup=no
rebuild=no
for arg in "$@"; do
  case "$arg" in
    --setup) setup=yes ;;
    --rebuild) setup=yes rebuild=yes ;;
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

picked="$(pick_runtime)"
if [[ "$setup" == yes ]] && ! xcrun simctl list runtimes | grep -q "iOS 26.1 "; then
  read -r _ fallback_version fallback_works _ <<<"$picked"
  if [[ "${fallback_works:-}" == yes ]]; then
    echo "==> iOS 26.1, which the team tests on, isn't installed. iOS $fallback_version works too."
    default=n
  else
    echo "==> iOS 26.1 isn't installed, and no installed iOS version can reach the Firestore emulator."
    default=y
  fi
  if [[ -t 0 ]]; then
    read -r -p "    Download the iOS 26.1 simulator (~8 GB)? [$([[ $default == y ]] && echo Y/n || echo y/N)] " answer
    answer="${answer:-$default}"
  else
    # No one to ask (CI, scripts): only download when there's nothing to use.
    answer="$([[ -z "$picked" ]] && echo y || echo n)"
  fi
  if [[ "$answer" =~ ^[Yy] ]]; then
    download_ios_26_1
    picked="$(pick_runtime)"
  fi
fi
if [[ -z "$picked" ]]; then
  if [[ "$setup" == yes ]]; then
    echo "No iOS simulator runtime is installed. Install one in Xcode > Settings > Components, then run this again." >&2
  else
    echo "No iOS simulator runtime is installed. Run first-time setup: npm run setup" >&2
  fi
  exit 1
fi
read -r RUNTIME RUNTIME_VERSION REACHES_EMULATOR DEVICE_TYPE DEVICE_NAME <<<"$picked"
SIM_NAME="$DEVICE_NAME (iOS $RUNTIME_VERSION)"

if [[ "$REACHES_EMULATOR" == no ]]; then
  echo "WARNING: iOS $RUNTIME_VERSION can't connect to the local Firestore emulator (firebase-ios-sdk#16406), so the" >&2
  echo "         feed, reports and alerts won't load. Run npm run setup and say yes to installing iOS 26.1." >&2
elif [[ "$RUNTIME_VERSION" != 26.1 ]]; then
  echo "==> Using iOS $RUNTIME_VERSION"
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
  if [[ "$setup" == no ]]; then
    echo "The dev client isn't built yet. Run first-time setup: npm run setup (about 10 minutes)" >&2
    exit 1
  fi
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
