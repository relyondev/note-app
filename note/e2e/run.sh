#!/usr/bin/env bash
# Contoh: ./run.sh http://localhost:3111 baseline
set -euo pipefail
cd "$(dirname "$0")"
BASE=$1; shift
exec docker run --rm --network host --memory 2g --env-file "${USERS_ENV:-/docker/note/staging/test-users.env}" \
  -e BASE="$BASE" -v "$PWD:/t" -w /t mcr.microsoft.com/playwright:v1.58.2-noble npx playwright test "$@"
