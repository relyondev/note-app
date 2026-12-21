#!/usr/bin/env bash
# Uji rollback di staging: frontend diganti di tengah uji, atas permintaan spec.
set -euo pipefail
cd "$(dirname "$0")"
STAGING=${STAGING:-/docker/note/staging}
mkdir -p out; rm -f out/switch.req
stock(){ docker compose --project-directory "$STAGING" -f "$STAGING/docker-compose.yml" "$@"; }
note(){ stock -f "$STAGING/docker-compose.note.yml" "$@"; }
switcher(){
  while sleep 0.5; do
    [ -f out/switch.req ] || continue
    case "$(cat out/switch.req)" in
      note) note up -d --no-deps web ;;
      stock) stock up -d --no-deps web ;;
      down) stock stop -t 1 web ;;
    esac </dev/null >out/switch.log 2>&1
    grep -qx down out/switch.req || until curl -fs -o /dev/null "$1/info"; do sleep 0.5; done
    echo "frontend: $(cat out/switch.req)" >&2
    rm -f out/switch.req
  done
}
switcher "$1" & trap 'kill $! 2>/dev/null' EXIT
EXTRA_ENV="-e SWITCHER=1" ./run.sh "$1" rollback
