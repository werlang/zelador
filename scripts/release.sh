#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SETTINGS_EXAMPLE="$ROOT_DIR/config/settings.example.json"
SETTINGS_LOCAL="$ROOT_DIR/config/settings.json"
DIST_DIR="$ROOT_DIR/dist"

DRY_RUN=0
NEW_VERSION=""

for arg in "$@"; do
  case "$arg" in
    --dry-run)
      DRY_RUN=1
      ;;
    -h|--help)
      echo "Usage: $0 [version] [--dry-run]"
      echo "  version    Optional semver (e.g. 1.0.1) to update in config/settings.example.json"
      echo "  --dry-run  Build the release zip in dist/ without publishing to GitHub"
      exit 0
      ;;
    *)
      if [[ -z "$NEW_VERSION" ]]; then
        NEW_VERSION="${arg#v}"
      else
        echo "Error: unexpected argument '$arg'" >&2
        exit 1
      fi
      ;;
  esac
done

update_version_in_file() {
  local file="$1"
  local ver="$2"
  if [[ -f "$file" ]]; then
    if grep -q '"version"' "$file"; then
      sed -i.bak -E "s/\"version\"[[:space:]]*:[[:space:]]*\"[^\"]*\"/\"version\": \"$ver\"/" "$file"
      rm -f "${file}.bak"
    else
      sed -i.bak -E "1s/\{/{\n  \"version\": \"$ver\",/" "$file"
      rm -f "${file}.bak"
    fi
  fi
}

if [[ -n "$NEW_VERSION" ]]; then
  update_version_in_file "$SETTINGS_EXAMPLE" "$NEW_VERSION"
  update_version_in_file "$SETTINGS_LOCAL" "$NEW_VERSION"
fi

VERSION="$(sed -nE 's/.*"version"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/p' "$SETTINGS_EXAMPLE" | head -n 1)"

if [[ -z "$VERSION" ]]; then
  echo "Error: could not read 'version' from $SETTINGS_EXAMPLE" >&2
  exit 1
fi

TAG="v${VERSION}"
ZIP_NAME="Zelador-${TAG}.zip"
ZIP_PATH="$DIST_DIR/$ZIP_NAME"

mkdir -p "$DIST_DIR"
rm -f "$ZIP_PATH"

RUNTIME_FILES=(
  "Zelador.exe"
  "bin/Zelador.cmd"
  "bin/InternetWhitelist.ps1"
  "bin/Monitor.ps1"
  "bin/Read-Settings.ps1"
  "bin/cleanup_wamp.bat"
  "bin/finish_session.bat"
  "bin/import_database.bat"
  "bin/setup_session.bat"
  "bin/start_wamp.bat"
  "config/allowed-hosts.txt"
  "config/cleanup-folders.txt"
  "config/extensions.txt"
  "config/monitored-processes.txt"
  "config/settings.example.json"
  "native/App.xaml"
  "native/SessionApp.Core.ps1"
  "native/SessionApp.ps1"
  "native/zelador.ico"
  "native/zelador.png"
)

for f in "${RUNTIME_FILES[@]}"; do
  if [[ ! -f "$ROOT_DIR/$f" ]]; then
    echo "Error: required runtime file missing: $f" >&2
    exit 1
  fi
done

(
  cd "$ROOT_DIR"
  zip -q "$ZIP_PATH" "${RUNTIME_FILES[@]}"
)

echo "Built $ZIP_PATH ($(du -h "$ZIP_PATH" | awk '{print $1}'))"

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "Dry run enabled; skipping GitHub release."
  exit 0
fi

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: GitHub CLI (gh) is required to publish a release." >&2
  exit 1
fi

gh release create "$TAG" "$ZIP_PATH" \
  --title "Zelador $TAG" \
  --generate-notes

echo "Published GitHub release $TAG with $ZIP_NAME"
