#!/usr/bin/env bash
# Runs as a locked-down Docker container (read-only fs, no caps, non-root, loopback-only port), built on the VM from ~/dice-chess-server.
# Deploys to joracle (137.23.56.251), the live server, on 127.0.0.1:5080. Set DEPLOY_VM and DEPLOY_KEY for another machine.
# Ships server/, the shared rules (src/lib, src/types) and the static frontend export (out/); the server serves both the site and /ws.
set -euo pipefail
cd "$(dirname "$0")/.."
VM="${DEPLOY_VM:-ubuntu@137.23.56.251}"; KEY="${DEPLOY_KEY:-$HOME/.ssh/oracle_new.pem}"; DEST="dice-chess-server"
SSH="ssh -i $KEY"
rsync -az --delete -e "$SSH" --exclude 'smoke.ts' --exclude 'fullgame.ts' --exclude 'clientplay.ts' --exclude 'perft.ts' --exclude 'chesstest.ts' --exclude 'takeback.ts' --exclude 'bottest.ts' --exclude 'castletest.ts' --exclude 'botsim.ts' --exclude 'sharetest.ts' --exclude 'phrasetest.ts' --exclude 'persisttest.ts' --exclude 'spectatetest.ts' --exclude 'accountstest.ts' --exclude 'dailytest.ts' --exclude 'playstest.ts' --exclude 'captest.ts' --exclude 'loadtest.ts' --exclude 'novicesim.ts' --exclude 'enginetest.ts' --exclude 'statstest.ts' --exclude 'dailydicetest.ts' server/ "$VM:$DEST/server/"
node scripts/page-dates.mjs && npx next build >/dev/null
rsync -az --delete -e "$SSH" out/ "$VM:$DEST/out/"
rsync -az --delete -e "$SSH" src/lib src/types "$VM:$DEST/src/"
$SSH "$VM" "cd $DEST && printf '{\"name\":\"dice-chess-server\",\"private\":true,\"dependencies\":{\"ws\":\"$(node -p "require('./package.json').dependencies.ws")\",\"pg\":\"$(node -p "require('./package.json').dependencies.pg")\",\"tsx\":\"$(node -p "require('./package.json').dependencies.tsx")\"}}' > package.json && PATH=\$HOME/nodejs/bin:\$PATH:/usr/local/bin npm install --omit=dev --no-audit --no-fund 2>&1 | tail -2 && for i in 1 2 3; do docker compose -f server/docker-compose.yml --project-directory . build 2>&1 | tail -2 && break; sleep 5; done && { sudo systemctl disable --now dice-chess 2>/dev/null; docker compose -f server/docker-compose.yml --project-directory . up -d 2>&1 | tail -2; } && sleep 2 && curl -fsS http://127.0.0.1:5080/health"
echo
# The new build is up: drop the old pages from Cloudflare's edge.
server/purge-cache.sh || { echo "DEPLOYED, BUT THE CACHE PURGE FAILED. Run server/purge-cache.sh now." >&2; exit 1; }
