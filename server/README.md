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
`create` accepts `bot: 'beginner'|'easy'|'normal'|'hard'`. The bot takes the black seat behind a fake socket (`server/index.ts` botStep), so rules, clocks, takeback (bot always accepts) and rematch (bot always agrees) are the normal code paths. `server/bot.ts` builds a FEN and asks the Stockfish HTTP service (`STOCKFISH_URL`, default `http://172.28.50.1:5090`, the sealed bridge gateway on the VM). Dice Chess sends the dice-legal moves as UCI `searchmoves`, so Stockfish only picks among moves the dice allow. Fallbacks (random/biggest capture): Stockfish down or slow, pawn on a back rank, enemy king attacked. A king capture is always taken at once (except by beginner). Levels: beginner never asks Stockfish (see `BEGINNER` in `bot.ts`; tune it with `novicesim.ts`), easy skill 2 depth 4 (30% random move), normal skill 10 depth 8 (8% random), hard skill 20 depth 12.
Stockfish service lives on the VM as `stockfish.service` (`/opt/stockfish-service/server.mjs`, binds 172.28.50.1:5090; iptables INPUT rule for 172.28.50.0/24 -> :5090 in /etc/iptables/rules.v4). Test: `STOCKFISH_URL=... PORT=5199 tsx server/index.ts` then `tsx server/bottest.ts dice hard`.

### In the player's browser (2027-01-02)
- **Who picks the move:** the server offers computer games (not beginner, not the daily challenge) to the browser with `engine: true` in `joined`. The browser loads Stockfish.js 19 lite (`public/engine/`, `src/lib/engine.ts`), tests it, and answers `{t:'engine', ok:true}`. From then on the server sends `think` (FEN, allowed moves, depth, skill) and the browser answers `engine_move`. Dice, rules and random moves of the easier levels stay on the server.
- **When the server's Stockfish plays:** until the engine is ready, when it cannot run (old browser, blocked WebAssembly or workers, slow device), when an answer is late (5 s) or not an allowed move, and for the rest of the game after 2 such failures. Old clients and portal builds without the engine keep working this way.
- **Strength:** `BROWSER_SETTINGS` in `server/browserengine.ts` keeps Easy equal on both engines. Measure again when either Stockfish changes.
- **Caps:** the limit of 150 Stockfish games counts only games that use the server's engine.
- **New engine version:** use a new folder name (files are cached for a year) and update `ENGINE_URL`. The CSP needs `'wasm-unsafe-eval'`.
- **Analysis:** the game page scores positions in the browser (`src/lib/evaluate.ts`) and uses `/api/analyze` only when it cannot.
- **Test:** `npx tsx server/enginetest.ts` (starts its own servers).

## Persistence, accounts, daily challenge (2026-12-17)
- **Optional Postgres** (`DATABASE_URL`; unset = everything in memory as before). `server/db.ts` (pool + schema, every call best effort), rooms are written every 2 s when dirty and on SIGTERM (`flushDirty`), reloaded at start (`loadRooms`); clocks restart at load so downtime is free. Seats keep tokens, so players rejoin by themselves.
- **Containers:** `server/docker-compose.yml` now has a hardened `postgres` service (user 70, read-only fs, cap_drop ALL, sealed network, no published port, 384 MB). First time on a VM: `DEPLOY_VM=... DEPLOY_KEY=... bash server/setup-db.sh` (creates `~/dice-chess-server/.env` with a random password, prints nothing), then `deploy.sh`. Without that `.env`, compose refuses to start (by design). Back up with `docker exec dicechess-pg pg_dump -U dicechess dicechess | gzip > ...`.
- **Spectators:** `watch {id}` message; `room.watchId` (random 10 hex) is separate from the room code, spectators live in `room.watchers` (max 100), snapshots have `spectator:true, canMove:false`.
- **Accounts/ratings:** `server/accounts.ts`. Browser keeps a random id + nickname; server stores SHA-256 only. Elo per variant (K 32 for 30 games then 20, start 1200). Rated = two different humans, >= 10 actions, <= 5 games per pair per day. Leaderboard needs 3 rated games. `GET /api/me` (header `x-pid`, optional `?name=`), `GET /api/leaderboard?variant=`.
- **Daily:** `create {daily:true}` = dice variant vs Stockfish normal, dice from SHA-256(`dicechess-daily|<UTC day>|<roll n>`); best win per player per day in `daily_results`; `GET /api/daily`.
- **Analysis:** `GET /api/analyze?g=<share code>` starts/polls a background job (`server/analysis.ts`): Stockfish depth 9 per position via the existing service, White-POV centipawns, material fallback for positions Stockfish cannot take. 2 jobs at once, 6 new per IP per 10 min.
- **Game starts:** table `plays` has one row per game from its first moment (source, level, moves reached, finished, won). `server/source.ts` labels the source from the socket Origin, or the framing site for `/embed`. Report: `psql ... -f server/funnel.sql`. Deploy the server before any client that offers `beginner`: an old server would open a friend game instead.
- **Tests** (not deployed): `playstest.ts`, `persisttest.ts`, `spectatetest.ts`, `accountstest.ts`, `dailytest.ts` (need `DATABASE_URL`; `TRUNCATE rooms` first so restored rooms do not hit the per-IP room cap), `phrasetest.ts`, `sharetest.ts`.
