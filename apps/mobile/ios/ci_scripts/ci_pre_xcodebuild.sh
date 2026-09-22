#!/bin/sh
# Xcode Cloud — runs immediately before xcodebuild.
# Fail fast with a clear message if ci_post_clone did not install Pods.
set -euo pipefail

REPO_ROOT="${CI_PRIMARY_REPOSITORY_PATH:-}"
if [ -z "$REPO_ROOT" ]; then
  REPO_ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
fi

PODS_XCCONFIG="$REPO_ROOT/apps/mobile/ios/Pods/Target Support Files/Pods-AssetTrackerMobile/Pods-AssetTrackerMobile.release.xcconfig"

if [ ! -f "$PODS_XCCONFIG" ]; then
  echo "error: CocoaPods output missing:"
  echo "  $PODS_XCCONFIG"
  echo "Ensure apps/mobile/ios/ci_scripts/ci_post_clone.sh ran successfully."
  exit 1
fi

echo "==> Pods present — proceeding with xcodebuild"
