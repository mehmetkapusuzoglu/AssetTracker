#!/bin/sh
# Xcode Cloud — runs after clone, before xcodebuild/archive.
# Pods/ is gitignored; without this script Archive fails looking for
# Pods-AssetTrackerMobile.release.xcconfig and *.xcfilelist files.
set -euo pipefail

export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8
export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_NO_INSTALLED_DEPENDENTS_CHECK=1

REPO_ROOT="${CI_PRIMARY_REPOSITORY_PATH:-}"
if [ -z "$REPO_ROOT" ]; then
  # Local / fallback: ci_scripts → ios → mobile → apps → repo root
  REPO_ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
fi

cd "$REPO_ROOT"

echo "==> Xcode Cloud bootstrap (repo: $REPO_ROOT)"

# --- Node (React Native Podfile resolves native modules via node) ---
if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node via Homebrew"
  brew install node@20
fi

# Prefer Homebrew node@20 if present
for CANDIDATE in \
  /opt/homebrew/opt/node@20/bin \
  /usr/local/opt/node@20/bin
do
  if [ -d "$CANDIDATE" ]; then
    export PATH="$CANDIDATE:$PATH"
    break
  fi
done

echo "==> node $(node -v) ($(command -v node))"

# --- pnpm (monorepo packageManager: pnpm@8.15.0) ---
if ! command -v pnpm >/dev/null 2>&1; then
  echo "==> Enabling pnpm via corepack"
  corepack enable
  corepack prepare pnpm@8.15.0 --activate
fi

echo "==> pnpm $(pnpm -v)"
echo "==> Installing JS dependencies"
pnpm install --frozen-lockfile

# --- Ruby / CocoaPods ---
cd "$REPO_ROOT/apps/mobile"

if ! command -v bundle >/dev/null 2>&1; then
  echo "==> Installing bundler"
  gem install bundler --no-document
fi

echo "==> bundle install"
bundle install

cd "$REPO_ROOT/apps/mobile/ios"
echo "==> pod install"
bundle exec pod install

# Ensure Xcode script phases find the same Node binary
NODE_PATH="$(command -v node)"
echo "export NODE_BINARY=${NODE_PATH}" > .xcode.env.local
echo "==> Wrote .xcode.env.local with NODE_BINARY=${NODE_PATH}"

# Sanity check — these are the files Archive was missing
test -f "Pods/Target Support Files/Pods-AssetTrackerMobile/Pods-AssetTrackerMobile.release.xcconfig"
test -f "Pods/Manifest.lock"

echo "==> CocoaPods ready"
