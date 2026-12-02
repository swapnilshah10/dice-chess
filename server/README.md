# Dice Chess server

Authoritative WebSocket server: it rolls the dice, validates every move with `src/lib/gameLogic.ts`, and tells both players the result.
Browsers only send intents (`roll`, `move`, `skip`, `rematch`); see `src/lib/protocol.ts`.

- Run locally: `npm run server` (port 5080), then `npm run dev`. The client defaults to `ws://localhost:5080`.
- Env: `PORT`, `HOST`, `ALLOWED_ORIGINS` (comma list), `ALLOWED_ORIGIN_REGEX`, `TEST_MODE=1` (near-finished board for tests).
- Frontend is a static export (`out/`) served by this same server; the browser opens `wss://<same host>/ws`. Local dev: `ws://localhost:5080/ws` (`NEXT_PUBLIC_WS_URL` overrides).
- Tests (server running): `npx tsx server/smoke.ts ws://127.0.0.1:5080`, `npx tsx server/clientplay.ts create|join ROOM`;
  `TEST_MODE=1 PORT=5081 npm run server` then `npx tsx server/fullgame.ts ws://127.0.0.1:5081` for game-over + rematch.
- Deploy to the Oracle VM: `server/deploy.sh` (systemd `dice-chess.service`, Node in `~/nodejs`, 127.0.0.1:5080, behind the `oracle-vm` tunnel).
- Rooms live in memory (lost on restart) and expire 2 h after both players leave.
