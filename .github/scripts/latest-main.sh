#!/bin/sh
# Usage: latest-main.sh <sha>
# Sets the step output current=true while <sha> is still the tip of main.
# Otherwise it leaves a notice, sets no output and still succeeds, so the
# steps that check the output skip: a re-run of an older CI, or a run
# overtaken by a newer merge, never publishes older code.
# The tip of main comes from the GitHub API (GH_TOKEN with read access), or
# from LATEST_MAIN when set (tests).
set -eu
latest=${LATEST_MAIN:-$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)}
if [ "$latest" = "$1" ]; then
  echo "current=true" >> "$GITHUB_OUTPUT"
else
  echo "::notice::Not publishing $1: main is now at $latest."
fi
