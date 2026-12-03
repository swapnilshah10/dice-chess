#!/usr/bin/env bash
# Runs as the unprivileged, sandboxed `dicechess` user from root-owned /opt/dice-chess (staged via ~/dice-chess-server).
# Deploys the game server to the Oracle VM (systemd unit dice-chess.service, Node in ~/nodejs, 127.0.0.1:5080).
# Ships server/, the shared rules (src/lib, src/types) and the static frontend export (out/); the server serves both the site and /ws.
set -euo pipefail
cd "$(dirname "$0")/.."
VM="ubuntu@144.24.158.149"; KEY="$HOME/.ssh/oracle_key2.pem"; DEST="dice-chess-server"
SSH="ssh -i $KEY"
rsync -az --delete -e "$SSH" --exclude 'smoke.ts' --exclude 'fullgame.ts' --exclude 'clientplay.ts' --exclude 'perft.ts' --exclude 'chesstest.ts' server/ "$VM:$DEST/server/"
npx next build >/dev/null
rsync -az --delete -e "$SSH" out/ "$VM:$DEST/out/"
rsync -az --delete -e "$SSH" src/lib src/types "$VM:$DEST/src/"
$SSH "$VM" "cd $DEST && printf '{\"name\":\"dice-chess-server\",\"private\":true,\"dependencies\":{\"ws\":\"$(node -p "require('./package.json').dependencies.ws")\",\"tsx\":\"$(node -p "require('./package.json').dependencies.tsx")\"}}' > package.json && PATH=\$HOME/nodejs/bin:\$PATH npm install --omit=dev --no-audit --no-fund 2>&1 | tail -2 && sudo rsync -a --delete --exclude node ~/$DEST/ /opt/dice-chess/ && sudo chown -R root:root /opt/dice-chess && sudo chmod -R go-w,a+rX /opt/dice-chess && sudo systemctl restart dice-chess && sleep 2 && curl -fsS http://127.0.0.1:5080/health"
echo
