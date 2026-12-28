#!/bin/sh
# Vercel "Ignored Build Step" for every project in this repo, called from the project's
# vercel.json. Exit 0 skips the build, exit 1 builds.
#
#   sh ../../scripts/vercel-ignore.sh <path from the repo root> ...
#
# Only production is built. A production build is skipped only when the last successful
# deployment is known and none of the given paths (nor the root manifest, the lockfile or
# this script) changed since then. In every doubtful case it builds.

[ "${VERCEL_ENV:-}" = "production" ] || exit 0

previous="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$previous" ] || exit 1
# The same commit again is a manual redeploy, usually after an environment variable change.
[ "$previous" != "${VERCEL_GIT_COMMIT_SHA:-}" ] || exit 1

root=$(git rev-parse --show-toplevel) || exit 1
cd "$root" || exit 1
# Vercel clones only the latest commits, and an older one cannot be compared.
git cat-file -e "$previous^{commit}" 2>/dev/null || exit 1

git diff --quiet "$previous" HEAD -- "$@" package.json package-lock.json scripts/vercel-ignore.sh && exit 0
exit 1
