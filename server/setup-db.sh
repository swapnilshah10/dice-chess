#!/usr/bin/env bash
# One-time (idempotent) database setup on the VM that runs the game. Creates ~/dice-chess-server/.env with a random Postgres password
# and the DATABASE_URL the game container uses. Never prints the password. Re-running keeps the existing one.
# Usage: DEPLOY_VM=ubuntu@137.23.56.251 DEPLOY_KEY=~/.ssh/oracle_new.pem bash server/setup-db.sh
set -euo pipefail
VM="${DEPLOY_VM:-ubuntu@144.24.158.149}"; KEY="${DEPLOY_KEY:-$HOME/.ssh/oracle_key2.pem}"; DEST="dice-chess-server"
ssh -i "$KEY" "$VM" "umask 077; mkdir -p $DEST && cd $DEST && if [ -s .env ] && grep -q '^PG_PASSWORD=' .env; then echo '.env already has a password, keeping it'; else pw=\$(openssl rand -hex 24); printf 'PG_PASSWORD=%s\nDATABASE_URL=postgres://dicechess:%s@postgres:5432/dicechess\n' \"\$pw\" \"\$pw\" > .env; echo '.env created'; fi; chmod 600 .env"
