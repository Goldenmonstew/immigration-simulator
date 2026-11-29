#!/bin/sh
# Usage: latest-main.sh <sha>
# Sets the step output current=true while <sha> is still the tip of main.
# Otherwise it leaves a notice and later steps that check the output skip,
# so a re-run of an older CI, or a run overtaken by a newer merge, never
# publishes older code. Needs GH_TOKEN (read access is enough).
set -eu
latest=$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)
if [ "$latest" = "$1" ]; then
  echo "current=true" >> "$GITHUB_OUTPUT"
else
  echo "::notice::Not publishing $1: main is now at $latest."
  echo "current=false" >> "$GITHUB_OUTPUT"
fi
