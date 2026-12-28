#!/usr/bin/env bash
# Stops a pull request that doesn't fit the branches described in AGENTS.md.
# Usage: check-branches.sh <branch it goes into> <branch it comes from> <its newest commit>
set -euo pipefail
into="$1" from="$2" newest="$3"
stop() { echo "::error::$1"; exit 1; }

if [ "$into" = main ]; then
  case "$from" in
    release/*)
      git merge-base --is-ancestor origin/main "$newest" ||
        stop "main has changes that $from doesn't. Merge main into $from first." ;;
    hotfix/*)
      new="$(git rev-list --count "$newest" ^origin/main)"
      own="$(git rev-list --count "$newest" ^origin/main ^origin/develop)"
      [ "$new" = "$own" ] ||
        stop "$from has unreleased work from develop in it. Start the hotfix from main." ;;
    dependabot/*) ;; # Security fixes. Its other updates go into develop.
    *) stop "Only release/ and hotfix/ branches go into main. To publish develop, start a release/ branch from it. For anything else, change the base of this pull request to develop." ;;
  esac
fi
echo "$from can go into $into."
