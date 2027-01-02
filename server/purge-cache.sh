#!/usr/bin/env bash
# Purges Cloudflare's cache for Dice Chess. A Cache Rule keeps the HTML at the edge, so every
# deploy must purge it, or old pages ask for JS chunks that no longer exist.
# The API token lives on the oracleVM host and only works from its IP, so the call runs there.
set -euo pipefail
ssh -o ConnectTimeout=15 "${PURGE_VM:-oracleVM}" bash -s <<'REMOTE'
set -euo pipefail
set -a; . ~/.config/cloudflare/env; set +a
api(){ p=$1; shift; printf 'header = "Authorization: Bearer %s"\n' "$CF_API_TOKEN" | curl -fsS --retry 3 -K - "https://api.cloudflare.com/client/v4/$p" "$@"; }
zone=$(api "zones?name=silentkillerop.me" | python3 -c 'import sys,json; print(json.load(sys.stdin)["result"][0]["id"])')
api "zones/$zone/purge_cache" -X POST -H 'Content-Type: application/json' --data '{"hosts":["dicechess.silentkillerop.me"]}' |
    python3 -c 'import sys,json; d=json.load(sys.stdin); print("Cloudflare cache purged" if d["success"] else d["errors"]); sys.exit(0 if d["success"] else 1)'
REMOTE
