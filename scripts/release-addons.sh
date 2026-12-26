#!/usr/bin/env bash
# Publishes a GitHub release for each add-on whose current version has no
# release yet. Needs GH_TOKEN, and the tags fetched.
#
# Usage: scripts/release-addons.sh [--dry-run]
set -euo pipefail

cd "$(dirname "$0")/.."

run=()
if [[ "${1:-}" == "--dry-run" ]]; then
  run=(echo)
fi

release() {
  local name="$1" title="$2" version tag last notes
  version="$(jq -r .version "$name/manifest.json")"
  tag="$name-v$version"

  if gh release view "$tag" >/dev/null 2>&1; then
    echo "$tag is already released."
    return
  fi

  # Notes start from this add-on's last release, not the other one's.
  last="$(git tag --list "$name-v*" --sort=-v:refname | head -n 1)"
  if [[ -n "$last" ]]; then
    notes=(--generate-notes --notes-start-tag "$last")
  else
    notes=(--notes "First release on GitHub.")
  fi
  "${run[@]}" gh release create "$tag" "dist/$name.xpi" \
    --target "$(git rev-parse HEAD)" \
    --title "$title $version" \
    "${notes[@]}"
}

release theme "Theme"
# Released last, so GitHub marks it as the latest: it changes most often.
release extension "Tweaks"
