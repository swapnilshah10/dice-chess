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

## Computer opponent (Stockfish)
`create` accepts `bot: 'easy'|'normal'|'hard'`. The bot takes the black seat behind a fake socket (`server/index.ts` botStep), so rules, clocks, takeback (bot always accepts) and rematch (bot always agrees) are the normal code paths. `server/bot.ts` builds a FEN and asks the Stockfish HTTP service (`STOCKFISH_URL`, default `http://172.28.50.1:5090`, the sealed bridge gateway on the VM). Dice Chess sends the dice-legal moves as UCI `searchmoves`, so Stockfish only picks among moves the dice allow. Fallbacks (random/biggest capture): Stockfish down or slow, pawn on a back rank, enemy king attacked. A king capture is always taken at once. Levels: easy skill 2 depth 4 (30% random move), normal skill 10 depth 8 (8% random), hard skill 20 depth 12.
Stockfish service lives on the VM as `stockfish.service` (`/opt/stockfish-service/server.mjs`, binds 172.28.50.1:5090; iptables INPUT rule for 172.28.50.0/24 -> :5090 in /etc/iptables/rules.v4). Test: `STOCKFISH_URL=... PORT=5199 tsx server/index.ts` then `tsx server/bottest.ts dice hard`.
