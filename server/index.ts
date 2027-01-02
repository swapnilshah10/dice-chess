import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { INITIAL_BOARD, REROLLS_PER_PLAYER, SIX_SIDED_DICE, timePreset, TIME_PRESETS } from '../src/lib/constants';
import { applyMove, findLegalMove, needsPromotion, outcome, INITIAL_CASTLING, PROMO_TYPES, type ChessPos } from '../src/lib/chessRules';
import { applyDiceMove, hasAnyLegalMoves, isKingMissing, isValidMove, openingDice } from '../src/lib/gameLogic';
import type { Board, Castling, GameStatus, PieceType, Player, Position, Variant } from '../src/types';
import { BOT_LEVELS, type BotLevel, type ClientMsg, type RoomSnapshot, type ServerMsg } from '../src/lib/protocol';
import { askServer, chooseMove } from './bot';
import { BROWSER_SETTINGS, BrowserEngine, type EngineQuery } from './browserengine';
import { sourceOf } from './source';
import { ConcurrencyCap, LIMITS, RateLimiter, clientIp } from './limits';
import { QUICK } from '../src/lib/reactions';
import { decodeGame } from '../src/lib/gamecode';
import { dbEnabled, migrate, q } from './db';
import { PID_RE, cleanName, hashPid, identify, leaderboard, ratingsOf, recordGame } from './accounts';
import { encodeGame } from '../src/lib/gamecode';
import { renderGamePng } from './ogimage';
import { MAX_ACTIVE, activeJobs, getJob, startJob } from './analysis';
import { MAX_MOVES, moveCount, takebackSteps, undoState, type MoveRec } from '../src/lib/history';

const PORT = Number(process.env.PORT ?? 5080);
const HOST = process.env.HOST ?? '127.0.0.1';
// Comma separated. Empty = allow any origin (local dev only).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
// Optional regex so Vercel preview URLs of this project can connect too.
const ORIGIN_REGEX = process.env.ALLOWED_ORIGIN_REGEX ? new RegExp(process.env.ALLOWED_ORIGIN_REGEX) : null;
const STATIC_DIR = resolve(process.env.STATIC_DIR ?? join(__dirname, '..', 'out'));
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SECURITY_HEADERS: Record<string, string> = {
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
    'content-security-policy': [
        "default-src 'self'", "frame-src https://www.youtube-nocookie.com", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com https://www.googletagmanager.com", "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com", "font-src 'self'", "connect-src 'self' wss://dicechess.silentkillerop.me https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
        "frame-ancestors 'self' https://personal.silentkillerop.me https://silentkillerop.me https://www.silentkillerop.me https://*.itch.zone https://itch.io https://*.itch.io", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
    ].join('; '),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};
// /embed is built to be iframed on any site; every other page keeps the strict frame-ancestors list.
const EMBED_HEADERS = { ...SECURITY_HEADERS, 'content-security-policy': SECURITY_HEADERS['content-security-policy'].replace(/frame-ancestors [^;]+/, 'frame-ancestors *') };
const SITE = 'https://dicechess.silentkillerop.me';
const analyzeLimit = new RateLimiter(6, 600_000);          // new analysis jobs per IP per 10 minutes
const apiLimit = new RateLimiter(60, 60_000);              // /api/* requests per IP per minute
const ogLimit = new RateLimiter(60, 60_000);              // share-image renders per IP per minute
const ogCache = new Map<string, Buffer>();                // code -> PNG, small LRU
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const MAX_ROOMS = 1000;
const ROOM_IDLE_MS = 2 * 60 * 60 * 1000;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface Seat { token: string; ws: WebSocket | null; pid?: string; name?: string; rating?: { dice: number | null; chess: number | null } } // pid = SHA-256 of the player's secret id
interface Room {
    id: string;
    ownerIp: string;
    daily: string | null;              // UTC day of the daily challenge (same dice for everyone), else null
    rollN: number;                     // rolls so far this game, indexes the daily dice
    recorded: boolean;                 // the finished game has been saved (stats and ratings)
    watchId: string;                   // public spectator link id (the room id stays the secret that lets you take a seat)
    watchers: Set<WebSocket>;
    board: Board;
    turn: Player;
    dice: PieceType[];
    status: GameStatus;
    winner: Player | null;
    canMove: boolean;
    rerolls: Record<Player, number>;   // rerolls each side has left this game (not used in the daily challenge)
    lastMove: { from: Position; to: Position } | null;
    seats: Record<Player, Seat | null>;
    rematch: Set<Player>;
    lastActive: number;
    variant: Variant;
    timeId: string;
    castling: Castling;
    ep: Position | null;
    halfmove: number;
    reason: string | null;
    clockMs: Record<Player, number>;
    clockActive: Player | null;
    clockAt: number;
    moves: MoveRec[];
    startBoard: Board;
    takeback: Player | null;
    draw: Player | null;
    drawsUsed: Record<Player, number>;
    tbUsed: Record<Player, number>;
    bot: { level: BotLevel; seat: Seat; ws: WebSocket } | null;
    botTimer: ReturnType<typeof setTimeout> | null;
    engine: BrowserEngine;             // Stockfish in the player's browser, when it can run there
    thinking: { board: Board; dice: PieceType[] } | null; // the position the bot is choosing a move for
    playId: string;                    // id of the current game in the plays table (a rematch gets a new one)
    source: string;                    // where the game was started (server/source.ts)
}

const rooms = new Map<string, Room>();
const clientInfo = new WeakMap<WebSocket, { room: Room; color: Player }>();

// Per-IP abuse limits (see server/limits.ts). Rooms live in memory, so these live in memory too.
const ipOf = new WeakMap<WebSocket, string>();
const originOf = new WeakMap<WebSocket, string>();
const socketsPerIp = new ConcurrencyCap(LIMITS.socketsPerIp);
const connectLimit = new RateLimiter(LIMITS.connectsPerMin, 60_000);
const createLimit = new RateLimiter(LIMITS.createsPer10Min, 600_000);
const botCreateLimit = new RateLimiter(LIMITS.botCreatesPer10Min, 600_000);
const joinLimit = new RateLimiter(LIMITS.joinsPerMin, 60_000);
const reactLimit = new WeakMap<WebSocket, RateLimiter>(); // 5 reactions per 5 s per socket

setInterval(() => { for (const l of [connectLimit, createLimit, botCreateLimit, joinLimit]) l.sweep(); }, 60_000).unref();

// TEST_MODE=1 starts games from a near-finished position so game-over can be tested end to end.
const TEST_MODE = process.env.TEST_MODE === '1';
function testBoard(): Board {
    const b: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    b[0][0] = { type: 'king', player: 'black' };
    b[7][4] = { type: 'king', player: 'white' };
    b[0][7] = { type: 'rook', player: 'white' }; // gives check along row 0
    b[1][0] = { type: 'pawn', player: 'black' };
    b[1][1] = { type: 'pawn', player: 'black' };
    return b;
}

const cloneBoard = (b: Board): Board => b.map(r => [...r]);
const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');
const isPos = (p: unknown): p is Position =>
    !!p && typeof p === 'object' &&
    Number.isInteger((p as Position).row) && Number.isInteger((p as Position).col) &&
    (p as Position).row >= 0 && (p as Position).row < 8 && (p as Position).col >= 0 && (p as Position).col < 8;

function newRoomId(): string {
    for (;;) {
        const bytes = randomBytes(6);
        let id = '';
        for (const b of bytes) id += ROOM_ALPHABET[b % ROOM_ALPHABET.length];
        if (!rooms.has(id)) return id;
    }
}

function freshGame(room: Room) {
    room.board = TEST_MODE && room.variant === 'dice' ? testBoard() : cloneBoard(INITIAL_BOARD);
    room.turn = 'white';
    room.dice = [];
    room.status = room.variant === 'chess' ? 'moving' : 'rolling';
    room.castling = { ...INITIAL_CASTLING };
    room.ep = null;
    room.halfmove = 0;
    room.reason = null;
    const base = timePreset(room.timeId).base * 1000;
    room.clockMs = { white: base, black: base };
    room.clockActive = null;
    room.winner = null;
    room.canMove = true;
    room.rerolls = { white: REROLLS_PER_PLAYER, black: REROLLS_PER_PLAYER };
    room.lastMove = null;
    room.rematch.clear();
    room.recorded = false;
    room.playId = randomUUID();
    room.rollN = 0;
    room.moves = [];
    room.startBoard = cloneBoard(room.board);
    room.takeback = null;
    room.draw = null;
    room.drawsUsed = { white: 0, black: 0 };
    room.tbUsed = { white: 0, black: 0 };
    room.engine.newGame();
}

function createRoom(variant: Variant, timeId: string): Room {
    const room: Room = {
        variant, timeId, castling: { ...INITIAL_CASTLING }, ep: null, halfmove: 0, reason: null,
        daily: null, rollN: 0, recorded: false, watchId: randomBytes(5).toString('hex'), watchers: new Set(), clockMs: { white: 0, black: 0 }, clockActive: null, clockAt: 0, moves: [], startBoard: [], takeback: null, draw: null, drawsUsed: { white: 0, black: 0 }, tbUsed: { white: 0, black: 0 }, bot: null, botTimer: null, engine: new BrowserEngine(), thinking: null,
        playId: '', source: 'site', ownerIp: '', id: newRoomId(), board: [], turn: 'white', dice: [], status: 'rolling', winner: null,
        canMove: true, rerolls: { white: REROLLS_PER_PLAYER, black: REROLLS_PER_PLAYER }, lastMove: null, seats: { white: null, black: null }, rematch: new Set(), lastActive: Date.now(),
    };
    freshGame(room);
    rooms.set(room.id, room);
    return room;
}


// --- Persistence. With DATABASE_URL set, every room is written to Postgres a moment after it changes and reloaded on start,
// so a deploy or crash no longer ends running games. Players come back with the seat token already in their browser.
const dirty = new Set<string>();
const markDirty = (room: Room) => { if (dbEnabled) dirty.add(room.id); };
function serialize(room: Room) {
    const seat = (s: Seat | null) => (s ? { token: s.token, pid: s.pid ?? null, name: s.name ?? null } : null);
    const botSeat = room.bot ? botColor(room) : null;
    return {
        v: 1, recorded: room.recorded, daily: room.daily, rollN: room.rollN, id: room.id, watchId: room.watchId, ownerIp: room.ownerIp, variant: room.variant, timeId: room.timeId,
        board: room.board, turn: room.turn, dice: room.dice, status: room.status, winner: room.winner, canMove: room.canMove, rerolls: room.rerolls, lastMove: room.lastMove,
        castling: room.castling, ep: room.ep, halfmove: room.halfmove, reason: room.reason,
        clockMs: { white: Math.round(clockLeft(room, 'white')), black: Math.round(clockLeft(room, 'black')) }, clockActive: room.clockActive,
        moves: room.moves, startBoard: room.startBoard, takeback: room.takeback, draw: room.draw, drawsUsed: room.drawsUsed, tbUsed: room.tbUsed,
        rematch: [...room.rematch], seats: { white: seat(room.seats.white), black: seat(room.seats.black) },
        bot: room.bot && botSeat ? { level: room.bot.level, color: botSeat } : null,
        lastActive: room.lastActive, playId: room.playId, source: room.source,
    };
}
async function flushDirty() {
    if (!dbEnabled || !dirty.size) return;
    const ids = [...dirty]; dirty.clear();
    for (const id of ids) {
        const room = rooms.get(id);
        if (!room) continue;
        void savePlay(room);
        const ok = await q('INSERT INTO rooms (id, data, updated_at) VALUES ($1, $2, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()', [id, JSON.stringify(serialize(room))]);
        if (!ok) dirty.add(id); // retry on the next tick
    }
}
/** Keep this game's row in `plays` up to date. Values are read before the first await, so a rematch right after cannot mix two games. */
async function savePlay(room: Room) {
    if (!dbEnabled) return;
    const bc = botColor(room), human: Player = bc ? other(bc) : 'white', over = room.status === 'gameover';
    await q(`INSERT INTO plays (id, source, variant, bot, daily, joined, pid, moves, finished, won, reason) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
             ON CONFLICT (id) DO UPDATE SET joined = plays.joined OR EXCLUDED.joined, pid = COALESCE(EXCLUDED.pid, plays.pid), moves = EXCLUDED.moves,
                 finished = EXCLUDED.finished, won = EXCLUDED.won, reason = EXCLUDED.reason, updated_at = now()
             WHERE NOT plays.finished`, // a finished game never changes again
        [room.playId, room.source, room.variant, room.bot?.level ?? null, !!room.daily, !!room.seats.white && !!room.seats.black, room.seats[human]?.pid ?? null,
            room.moves.length, over, over && bc ? room.winner === human : null, over ? room.reason : null]);
}
function dropRoom(id: string) {
    rooms.delete(id); dirty.delete(id);
    if (dbEnabled) void q('DELETE FROM rooms WHERE id = $1', [id]);
}
type SavedRoom = ReturnType<typeof serialize>;
function revive(d: SavedRoom): Room {
    const seat = (s: SavedRoom['seats']['white']): Seat | null => (s ? { token: s.token, ws: null, ...(s.pid ? { pid: s.pid } : {}), ...(s.name ? { name: s.name } : {}) } : null);
    const room: Room = {
        id: d.id, recorded: d.recorded ?? false, daily: d.daily ?? null, rollN: d.rollN ?? 0, watchId: d.watchId, watchers: new Set(), ownerIp: d.ownerIp, variant: d.variant, timeId: d.timeId,
        board: d.board, turn: d.turn, dice: d.dice, status: d.status, winner: d.winner, canMove: d.canMove, rerolls: d.rerolls ?? { white: REROLLS_PER_PLAYER, black: REROLLS_PER_PLAYER }, lastMove: d.lastMove,
        castling: d.castling, ep: d.ep, halfmove: d.halfmove, reason: d.reason,
        clockMs: d.clockMs, clockActive: d.clockActive, clockAt: Date.now(), // time the server was down is not charged to anyone
        moves: d.moves, startBoard: d.startBoard, takeback: d.takeback, draw: d.draw, drawsUsed: d.drawsUsed, tbUsed: d.tbUsed,
        rematch: new Set(d.rematch), seats: { white: seat(d.seats.white), black: seat(d.seats.black) }, bot: null, botTimer: null, engine: new BrowserEngine(), thinking: null, lastActive: Date.now(),
        playId: d.playId ?? randomUUID(), source: d.source ?? 'site', // rooms saved before these fields existed
    };
    if (d.bot) {
        const botWs = { readyState: WebSocket.OPEN, send() {}, close() {} } as unknown as WebSocket;
        const s = room.seats[d.bot.color]!;
        s.ws = botWs;
        room.bot = { level: d.bot.level, seat: s, ws: botWs };
        clientInfo.set(botWs, { room, color: d.bot.color });
    }
    return room;
}
async function loadRooms() {
    if (!dbEnabled) return;
    await migrate();
    await q('DELETE FROM rooms WHERE updated_at < now() - ($1 * interval \'1 millisecond\')', [ROOM_IDLE_MS]);
    const rows = await q<{ data: SavedRoom }>('SELECT data FROM rooms');
    let n = 0;
    for (const r of rows ?? []) {
        try { const room = revive(r.data); rooms.set(room.id, room); n++; } catch (e) { console.error('could not restore a room', (e as Error).message); }
    }
    console.log(`restored ${n} rooms from the database`);
}
setInterval(() => { void flushDirty(); }, 2000);


// --- Accounts: seats can carry a player id (hashed). Finished games are saved and, for two different humans, rated.
function attachPlayer(room: Room, color: Player, raw: { pid?: unknown; name?: unknown }) {
    const seat = room.seats[color];
    if (!seat || room.bot?.seat === seat) return;
    if (typeof raw.pid !== 'string' || !PID_RE.test(raw.pid)) { const n = cleanName(raw.name); if (n) seat.name = n; return; }
    seat.pid = hashPid(raw.pid);
    if (!dbEnabled) { const n = cleanName(raw.name); if (n) seat.name = n; return; }
    void identify(raw.pid, raw.name).then(info => {
        if (!info || room.seats[color] !== seat) return;
        seat.name = info.name;
        seat.rating = { dice: info.ratings.dice.games ? info.ratings.dice.rating : null, chess: info.ratings.chess.games ? info.ratings.chess.rating : null };
        broadcast(room);
    });
}
async function saveFinished(room: Room) {
    void savePlay(room);
    const w = room.seats.white, b = room.seats.black;
    const r = await recordGame({
        variant: room.variant, whitePid: w?.pid, blackPid: b?.pid, winner: room.winner, reason: room.reason, bot: room.bot?.level ?? null, moves: room.moves.length,
        code: encodeGame({ variant: room.variant, moves: room.moves, over: true, winner: room.winner }),
    });
    if (room.daily && room.bot && room.winner === 'white' && w?.pid) {
        await q(`INSERT INTO daily_results (day, pid, won, moves, code) VALUES ($1, $2, true, $3, $4)
                 ON CONFLICT (day, pid) DO UPDATE SET moves = EXCLUDED.moves, code = EXCLUDED.code, created_at = now() WHERE EXCLUDED.moves < daily_results.moves`,
            [room.daily, w.pid, Math.ceil(room.moves.length / 2), encodeGame({ variant: room.variant, moves: room.moves, over: true, winner: room.winner })]);
    }
    if (r?.rated) {
        for (const seat of [w, b]) if (seat?.pid) { const rs = await ratingsOf(seat.pid); seat.rating = { dice: rs.dice.games ? rs.dice.rating : null, chess: rs.chess.games ? rs.chess.rating : null }; }
        broadcast(room);
    }
}

function send(ws: WebSocket | null | undefined, msg: ServerMsg) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

const MAX_WATCHERS = 100;
const dayKey = () => new Date().toISOString().slice(0, 10);

// Games played, from the games table (never purged). IST days, week starts Monday. Cached so public reads do not keep hitting the database.
let statsCache: { at: number; body: Record<string, number> } | null = null;
async function gameStats(): Promise<Record<string, number> | null> {
    if (statsCache && Date.now() - statsCache.at < 300_000) return statsCache.body;
    const r = await q<Record<string, string>>(
        `WITH t AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
              g AS (SELECT variant, (ended_at AT TIME ZONE 'Asia/Kolkata')::date AS day FROM games)
         SELECT count(*) AS played_all_time,
                count(*) FILTER (WHERE day = t.today) AS played_today,
                count(*) FILTER (WHERE day >= date_trunc('week', t.today)::date) AS played_this_week,
                count(*) FILTER (WHERE variant = 'dice') AS dice_all_time,
                count(*) FILTER (WHERE variant = 'chess') AS chess_all_time
         FROM g, t`);
    if (!r) return statsCache?.body ?? null;
    const body = Object.fromEntries(Object.entries(r[0]).map(([k, v]) => [k, Number(v)]));
    statsCache = { at: Date.now(), body };
    return body;
}
const playerInfo = (room: Room, c: Player) => {
    const s = room.seats[c];
    if (!s) return null;
    if (room.bot && s === room.bot.seat) return { name: room.bot.level === 'beginner' ? 'Computer (beginner)' : `Stockfish (${room.bot.level})`, rating: null };
    return s.name ? { name: s.name, rating: s.rating?.[room.variant] ?? null } : null;
};
const watching = new WeakMap<WebSocket, Room>();

function snapshot(room: Room, you: Player, spectator = false): RoomSnapshot {
    return {
        players: { white: playerInfo(room, 'white'), black: playerInfo(room, 'black') }, daily: room.daily, spectator, watchers: room.watchers.size, watchId: spectator ? null : room.watchId,
        room: spectator ? room.watchId : room.id, you, board: room.board, turn: room.turn, dice: room.dice, status: room.status,
        winner: room.winner, canMove: spectator ? false : room.canMove, rerolls: room.rerolls, lastMove: room.lastMove,
        opponentConnected: spectator ? true : !!room.seats[other(you)]?.ws, rematchVotes: spectator ? 0 : room.rematch.size,
        variant: room.variant, timeId: room.timeId, castling: room.castling, ep: room.ep, halfmove: room.halfmove, reason: room.reason, moves: room.moves, takeback: room.takeback, draw: room.draw, bot: room.bot?.level ?? null,
        clock: timePreset(room.timeId).base
            ? { white: Math.max(0, Math.round(clockLeft(room, 'white'))), black: Math.max(0, Math.round(clockLeft(room, 'black'))), active: room.clockActive }
            : null,
    };
}

// Clocks: the server owns the time. Only the side to move is running; the increment is added when a turn ends.
function clockLeft(room: Room, p: Player): number {
    return room.clockMs[p] - (room.clockActive === p ? Date.now() - room.clockAt : 0);
}
function settleClock(room: Room) {
    if (!room.clockActive) return;
    const n = Date.now();
    room.clockMs[room.clockActive] -= n - room.clockAt;
    room.clockAt = n;
}
function startClock(room: Room) {
    if (timePreset(room.timeId).base && !room.clockActive && !room.winner && room.seats.white && room.seats.black) {
        room.clockActive = room.turn;
        room.clockAt = Date.now();
    }
}
function switchClock(room: Room) {
    if (!room.clockActive) return;
    settleClock(room);
    room.clockMs[room.clockActive] += timePreset(room.timeId).inc * 1000;
    room.clockActive = other(room.clockActive);
    room.clockAt = Date.now();
}
function endGame(room: Room, winner: Player | null, reason: string) {
    settleClock(room);
    room.clockActive = null;
    room.winner = winner;
    room.takeback = null;
    room.draw = null;
    room.reason = reason;
    room.status = 'gameover';
    room.dice = [];
}
function flagged(room: Room): boolean {
    if (!room.clockActive || room.winner || clockLeft(room, room.clockActive) > 0) return false;
    endGame(room, other(room.clockActive), 'Timeout');
    return true;
}
const chessPos = (room: Room): ChessPos => ({ board: room.board, turn: room.turn, castling: room.castling, ep: room.ep, halfmove: room.halfmove });

function broadcast(room: Room) {
    room.lastActive = Date.now();
    if (room.status === 'gameover' && !room.recorded) { room.recorded = true; if (dbEnabled) void saveFinished(room).catch(e => console.error('save game failed', e)); }
    markDirty(room);
    for (const color of ['white', 'black'] as Player[]) {
        send(room.seats[color]?.ws, { t: 'state', s: snapshot(room, color) });
    }
    if (room.watchers.size) { const m: ServerMsg = { t: 'state', s: snapshot(room, 'white', true) }; for (const w of room.watchers) send(w, m); }
    if (room.bot) scheduleBot(room);
}

// --- Computer opponent. The bot sits in a normal seat behind a fake socket, so every rule, clock and takeback path is the same as for a human.
// Computer games being played right now; games the player has left do not count (the bot stands still in them).
// The server's Stockfish answers one move at a time (about 10 ms on easy, 50 on normal, 170 on hard), so games that use it have a lower cap.
// Beginner does not use it, and neither do games where the player's browser runs Stockfish.
const MAX_BOT_ROOMS = 500, MAX_STOCKFISH_ROOMS = 150;
const usesServerEngine = (room: Room) => !!room.bot && room.bot.level !== 'beginner' && !room.engine.active;
/** The browser may think for the computer, except in the daily challenge: its ranking must not depend on moves a player could fake. */
const browserMayThink = (room: Room) => !!room.bot && room.bot.level !== 'beginner' && !room.daily;
const engineOffer = (room: Room) => (browserMayThink(room) ? { engine: true as const } : {});
const humanHere = (room: Room) => [room.seats.white, room.seats.black].some(s => s?.ws && s.ws !== room.bot?.ws);
/** The server is full: the computer game that was left longest ago makes way. */
function dropOldestLeftBotRoom() {
    const old = [...rooms.values()].filter(r => r.bot && !humanHere(r)).sort((a, b) => a.lastActive - b.lastActive)[0];
    if (!old) return;
    if (old.botTimer) clearTimeout(old.botTimer);
    dropRoom(old.id);
}
const botColor = (room: Room): Player | null => (room.bot ? (room.seats.white === room.bot.seat ? 'white' : room.seats.black === room.bot.seat ? 'black' : null) : null);
function scheduleBot(room: Room) {
    if (room.botTimer) return;
    room.botTimer = setTimeout(() => { room.botTimer = null; botStep(room).catch(e => console.error('bot error', e)); }, 600 + Math.random() * 500);
}
async function botStep(room: Room) {
    const bot = room.bot, bc = botColor(room);
    if (!bot || !bc || !room.seats[other(bc)]?.ws) return;
    if (room.status === 'gameover') { if (!room.daily && !room.rematch.has(bc)) handle(bot.ws, { t: 'rematch' }); return; } // through handle(): it starts the game when the player voted first
    if (room.takeback && room.takeback !== bc) return handle(bot.ws, { t: 'takeback_answer', ok: true });
    if (room.draw && room.draw !== bc) return handle(bot.ws, { t: 'draw_answer', ok: false });
    if (room.turn !== bc || room.winner) return;
    if (flagged(room)) return broadcast(room);
    if (room.variant === 'dice') {
        if (room.status === 'rolling') return handle(bot.ws, { t: 'roll' });
        if (!room.canMove) return handle(bot.ws, { t: 'skip' });
    }
    // Every broadcast schedules the bot: do not search the same position twice.
    const { board, dice } = room;
    if (room.thinking?.board === board && room.thinking.dice === dice) return;
    const mine = room.thinking = { board, dice };
    // The position may change during the search (takeback, resign, flag, rematch). Each new position has its own board and dice objects.
    const current = () => room.board === board && room.dice === dice && room.turn === bc && room.status === 'moving' && !room.winner;
    const ask = async (q: EngineQuery) => {
        const human = room.seats[other(bc)]?.ws;
        if (human && room.engine.active && browserMayThink(room)) {
            const r = await room.engine.ask(msg => send(human, msg), { ...q, ...BROWSER_SETTINGS[bot.level] });
            if (r.kind === 'move') return r.best;
            if (!current() || !humanHere(room)) return null; // nobody needs this move any more
        }
        return askServer(q);
    };
    const m = await chooseMove(room.variant, bot.level, { board: room.board, turn: bc, castling: room.castling, ep: room.ep, halfmove: room.halfmove, dice: room.dice }, ask)
        .finally(() => { if (room.thinking === mine) room.thinking = null; });
    if (!m || !current()) return;
    handle(bot.ws, { t: 'move', from: m.from, to: m.to, ...(m.promo ? { promo: m.promo } : {}) });
}

const FIXED_DAILY_DICE_FROM = process.env.FIXED_DAILY_DICE_FROM ?? '2027-01-03'; // the variable is for tests
function rollFor(room: Room): PieceType[] {
    const types = new Set<PieceType>();
    for (const row of room.board) for (const p of row) if (p && p.player === room.turn) types.add(p.type);
    const pool = types.size ? Array.from(types) : SIX_SIDED_DICE;
    if (room.daily) { // same luck for everyone: the n-th roll of the day is the same for every player
        // Until 2 Jan 2027 the piece order came from the board, so the dice differed once players had moved differently, and a takeback gave new ones.
        // Since then: a fixed order, and the number of the turn. Older days keep the old way, so a day never changes its dice.
        const fixed = room.daily >= FIXED_DAILY_DICE_FROM;
        const order = fixed && types.size ? SIX_SIDED_DICE.filter(t => types.has(t)) : pool;
        const h = createHash('sha256').update(`dicechess-daily|${room.daily}|${fixed ? room.moves.length : room.rollN++}`).digest();
        return [0, 1, 2].map(k => order[h[k] % order.length]);
    }
    return [0, 1, 2].map(() => pool[Number(randomBytes(4).readUInt32BE() % pool.length)]);
}

function nextTurn(room: Room) {
    room.turn = other(room.turn);
    room.status = room.variant === 'chess' ? 'moving' : 'rolling';
    room.dice = [];
    room.canMove = true;
}

function handle(ws: WebSocket, msg: ClientMsg) {
    if (msg.t === 'create') {
        if (clientInfo.has(ws)) return send(ws, { t: 'error', code: 'busy', msg: 'Already in a room' });
        if (rooms.size >= MAX_ROOMS) dropOldestLeftBotRoom();
        if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'error', code: 'busy', msg: 'Server is full, try later' });
        const daily = msg.daily === true;
        const variant: Variant = daily || msg.variant !== 'chess' ? 'dice' : 'chess';
        const timeId = !daily && !msg.bot && TIME_PRESETS.some(t => t.id === msg.time) ? (msg.time as string) : 'none';
        const level = daily ? 'normal' : BOT_LEVELS.find(l => l === msg.bot);
        const ip = ipOf.get(ws) ?? 'unknown';
        if (!createLimit.take(ip) || (level && level !== 'beginner' && !botCreateLimit.take(ip))) return send(ws, { t: 'error', code: 'busy', msg: 'You are creating games too fast, wait a few minutes' });
        // Computer games do not count toward the open-games cap. They have their own: at the cap, the oldest one nobody is in makes way.
        const mine = [...rooms.values()].filter(r => r.ownerIp === ip && !!r.bot === !!level);
        if (mine.length >= LIMITS.openRoomsPerIp) {
            const idle = level ? mine.filter(r => r.seats.white?.ws?.readyState !== WebSocket.OPEN).sort((a, b) => a.lastActive - b.lastActive)[0] : undefined;
            if (!idle) return send(ws, { t: 'error', code: 'busy', msg: 'You already have several open games, finish or close one first' });
            if (idle.botTimer) clearTimeout(idle.botTimer);
            dropRoom(idle.id);
        }
        const live = level ? [...rooms.values()].filter(r => r.bot && humanHere(r)) : [];
        if (live.length >= MAX_BOT_ROOMS || (level && level !== 'beginner' && (daily || msg.engine !== true) && live.filter(usesServerEngine).length >= MAX_STOCKFISH_ROOMS)) return send(ws, { t: 'error', code: 'busy', msg: 'Too many computer games right now, try later' });
        const room = createRoom(variant, timeId);
        room.ownerIp = ip;
        room.source = sourceOf(originOf.get(ws), msg.embed);
        if (daily) room.daily = dayKey();
        const token = randomUUID();
        room.seats.white = { token, ws };
        clientInfo.set(ws, { room, color: 'white' });
        if (level) {
            const botWs = { readyState: WebSocket.OPEN, send() {}, close() {} } as unknown as WebSocket;
            const seat: Seat = { token: randomUUID(), ws: botWs };
            room.seats.black = seat;
            room.bot = { level, seat, ws: botWs };
            clientInfo.set(botWs, { room, color: 'black' });
        }
        attachPlayer(room, 'white', msg);
        send(ws, { t: 'joined', room: room.id, color: 'white', token, ...engineOffer(room) });
        if (room.bot) startClock(room);
        return broadcast(room);
    }

    if (msg.t === 'watch') {
        if (clientInfo.has(ws) || watching.has(ws)) return send(ws, { t: 'error', code: 'busy', msg: 'Already in a room' });
        if (!joinLimit.take(ipOf.get(ws) ?? 'unknown')) return send(ws, { t: 'error', code: 'busy', msg: 'Too many attempts, wait a minute' });
        const id = typeof msg.id === 'string' ? msg.id.toLowerCase() : '';
        const room = [...rooms.values()].find(r => r.watchId === id);
        if (!room) return send(ws, { t: 'error', code: 'no_room', msg: 'That game does not exist or has ended' });
        if (room.watchers.size >= MAX_WATCHERS) return send(ws, { t: 'error', code: 'full', msg: 'This game has too many spectators' });
        room.watchers.add(ws); watching.set(ws, room);
        send(ws, { t: 'watching', id: room.watchId });
        return broadcast(room); // spectator count changes for the players too
    }

    if (msg.t === 'join') {
        if (clientInfo.has(ws)) return send(ws, { t: 'error', code: 'busy', msg: 'Already in a room' });
        if (!joinLimit.take(ipOf.get(ws) ?? 'unknown')) return send(ws, { t: 'error', code: 'busy', msg: 'Too many join attempts, wait a minute' });
        const room = typeof msg.room === 'string' ? rooms.get(msg.room.toUpperCase()) : undefined;
        if (!room) return send(ws, { t: 'error', code: 'no_room', msg: 'That game does not exist or has expired' });
        let color: Player | null = null;
        let token = typeof msg.token === 'string' ? msg.token : '';
        // Reclaim a seat after a refresh or dropped connection.
        for (const c of ['white', 'black'] as Player[]) {
            if (token && room.seats[c]?.token === token) color = c;
        }
        if (color) {
            const old = room.seats[color]!.ws;
            if (old && old !== ws) { clientInfo.delete(old); old.close(4000, 'replaced'); }
            room.seats[color]!.ws = ws;
            room.engine.gone(); // the new page reports its own engine
        } else {
            color = !room.seats.white ? 'white' : !room.seats.black ? 'black' : null;
            if (!color) return send(ws, { t: 'error', code: 'full', msg: 'This game already has two players' });
            token = randomUUID();
            room.seats[color] = { token, ws };
        }
        clientInfo.set(ws, { room, color });
        attachPlayer(room, color, msg);
        send(ws, { t: 'joined', room: room.id, color, token, ...engineOffer(room) });
        startClock(room);
        return broadcast(room);
    }

    const info = clientInfo.get(ws);
    if (msg.t === 'engine' || msg.t === 'engine_move') {
        if (!info || !browserMayThink(info.room)) return; // e.g. the engine finished loading after the player left
        if (msg.t === 'engine') info.room.engine.setReady(msg.ok === true);
        else info.room.engine.answer(msg.id, msg.best);
        return;
    }
    if (!info) return send(ws, { t: 'error', code: 'bad_request', msg: 'Join a room first' });
    const { room, color } = info;

    if (msg.t === 'rematch') {
        if (room.status !== 'gameover' || room.daily) return; // a daily try is over: start a new one from the page
        room.rematch.add(color);
        if (room.rematch.size === 2 && room.seats.white && room.seats.black) {
            // Swap colours so the other player opens next game.
            [room.seats.white, room.seats.black] = [room.seats.black, room.seats.white];
            for (const c of ['white', 'black'] as Player[]) {
                const s = room.seats[c];
                if (s?.ws) {
                    clientInfo.set(s.ws, { room, color: c });
                    send(s.ws, { t: 'joined', room: room.id, color: c, token: s.token, ...engineOffer(room) });
                }
            }
            freshGame(room);
            startClock(room);
        }
        return broadcast(room);
    }

    if (msg.t === 'resign') {
        if (room.status === 'gameover' || !room.seats.white?.ws || !room.seats.black?.ws) return;
        if (!flagged(room)) endGame(room, other(color), 'Resignation');
        return broadcast(room);
    }

    const bothHere = !!room.seats.white?.ws && !!room.seats.black?.ws;
    if (msg.t === 'takeback') {
        if (!bothHere || room.winner) return send(ws, { t: 'error', code: 'illegal', msg: 'Takeback is not available now' });
        if (flagged(room)) return broadcast(room);
        if (room.takeback) return send(ws, { t: 'error', code: 'illegal', msg: 'A takeback request is already open' });
        if (room.tbUsed[color] >= 5) return send(ws, { t: 'error', code: 'illegal', msg: 'No more takeback requests this game' });
        if (!takebackSteps(room.moves, color)) return send(ws, { t: 'error', code: 'illegal', msg: 'You have no move to take back' });
        room.takeback = color;
        room.tbUsed[color]++;
        return broadcast(room);
    }
    if (msg.t === 'takeback_cancel') {
        if (room.takeback === color) { room.takeback = null; broadcast(room); }
        return;
    }
    if (msg.t === 'takeback_answer') {
        const asker = room.takeback;
        if (!asker || asker === color || room.winner) return;
        room.takeback = null;
        if (flagged(room)) return broadcast(room);
        const n = msg.ok === true ? takebackSteps(room.moves, asker) : 0;
        if (n) {
            const u = undoState(room.variant, room.startBoard, room.moves, n);
            room.moves = u.moves; room.board = u.board; room.turn = u.turn; room.castling = u.castling; room.ep = u.ep;
            room.halfmove = u.halfmove; room.dice = u.dice; room.status = u.status; room.canMove = u.canMove; room.lastMove = u.lastMove;
            room.reason = null;
            if (timePreset(room.timeId).base) { settleClock(room); room.clockActive = room.turn; room.clockAt = Date.now(); }
        }
        return broadcast(room);
    }

    if (msg.t === 'react') {
        if (!bothHere || room.bot || !Number.isInteger(msg.n) || msg.n < 0 || msg.n >= QUICK.length) return;
        let lim = reactLimit.get(ws);
        if (!lim) reactLimit.set(ws, lim = new RateLimiter(5, 5_000));
        if (!lim.take('r')) return;
        for (const c of ['white', 'black'] as Player[]) send(room.seats[c]?.ws, { t: 'reaction', n: msg.n, from: color });
        return;
    }
    if (msg.t === 'draw') {
        if (!bothHere || room.status === 'gameover') return send(ws, { t: 'error', code: 'illegal', msg: 'A draw cannot be offered now' });
        if (flagged(room)) return broadcast(room);
        if (room.draw) return send(ws, { t: 'error', code: 'illegal', msg: 'A draw offer is already open' });
        if (room.drawsUsed[color] >= 3) return send(ws, { t: 'error', code: 'illegal', msg: 'No more draw offers this game' });
        room.draw = color;
        room.drawsUsed[color]++;
        return broadcast(room);
    }
    if (msg.t === 'draw_cancel') {
        if (room.draw === color) { room.draw = null; broadcast(room); }
        return;
    }
    if (msg.t === 'draw_answer') {
        const asker = room.draw;
        if (!asker || asker === color || room.status === 'gameover') return;
        room.draw = null;
        if (flagged(room)) return broadcast(room);
        if (msg.ok === true) endGame(room, null, 'Draw by agreement');
        return broadcast(room);
    }

    // Everything below is a turn action: must be your turn, and the game must have two players.
    if (!room.seats.white?.ws || !room.seats.black?.ws) return send(ws, { t: 'error', code: 'illegal', msg: 'Waiting for opponent' });
    if (room.winner || room.turn !== color) return send(ws, { t: 'error', code: 'illegal', msg: 'Not your turn' });
    if (flagged(room)) return broadcast(room);
    if (room.moves.length >= MAX_MOVES) { endGame(room, null, 'Move limit'); return broadcast(room); }
    if (msg.t === 'move' || msg.t === 'skip') { room.takeback = null; room.draw = null; }

    if (msg.t === 'roll') {
        if (room.variant === 'chess') return send(ws, { t: 'error', code: 'illegal', msg: 'No dice in normal chess' });
        if (room.status !== 'rolling') return send(ws, { t: 'error', code: 'illegal', msg: 'Already rolled' });
        room.dice = openingDice(rollFor(room), room.board, room.turn, !room.moves.some(m => m.c === room.turn));
        room.canMove = hasAnyLegalMoves(room.board, room.turn, room.dice, room.castling);
        room.status = 'moving';
        return broadcast(room);
    }

    if (msg.t === 'reroll') {
        if (room.variant === 'chess') return send(ws, { t: 'error', code: 'illegal', msg: 'No dice in normal chess' });
        if (room.daily) return send(ws, { t: 'error', code: 'illegal', msg: 'Daily dice are fixed' });
        if (room.status !== 'moving') return send(ws, { t: 'error', code: 'illegal', msg: 'Roll first' });
        if (room.rerolls[room.turn] <= 0) return send(ws, { t: 'error', code: 'illegal', msg: 'No rerolls left' });
        room.rerolls[room.turn]--;
        room.dice = openingDice(rollFor(room), room.board, room.turn, !room.moves.some(m => m.c === room.turn));
        room.canMove = hasAnyLegalMoves(room.board, room.turn, room.dice, room.castling);
        return broadcast(room);
    }

    if (msg.t === 'skip') {
        if (room.variant === 'chess') return send(ws, { t: 'error', code: 'illegal', msg: 'No skipping in normal chess' });
        if (room.status !== 'moving' || room.canMove) return send(ws, { t: 'error', code: 'illegal', msg: 'You have legal moves' });
        room.moves.push({ c: room.turn, sk: true, d: [...room.dice] });
        switchClock(room);
        nextTurn(room);
        room.lastMove = null;
        return broadcast(room);
    }

    if (msg.t === 'move') {
        if (room.status !== 'moving') return send(ws, { t: 'error', code: 'illegal', msg: 'Roll first' });
        if (!isPos(msg.from) || !isPos(msg.to)) return send(ws, { t: 'error', code: 'bad_request', msg: 'Bad squares' });
        if (room.variant === 'chess') {
            const promo = PROMO_TYPES.find(p => p === msg.promo);
            const m = findLegalMove(chessPos(room), msg.from, msg.to, promo);
            if (!m) return send(ws, { t: 'error', code: 'illegal', msg: 'Illegal move' });
            const r = applyMove(chessPos(room), m);
            room.moves.push({ c: room.turn, f: msg.from, t: msg.to, ...(m.promo ? { pr: m.promo } : {}), d: [] });
            room.board = r.pos.board; room.castling = r.pos.castling; room.ep = r.pos.ep; room.halfmove = r.pos.halfmove; room.turn = r.pos.turn;
            room.lastMove = { from: msg.from, to: msg.to };
            const o = outcome(r.pos);
            if (o.over) endGame(room, o.winner, o.reason); else switchClock(room);
            return broadcast(room);
        }
        if (!isValidMove(room.board, msg.from, msg.to, room.turn, room.dice, room.castling)) {
            return send(ws, { t: 'error', code: 'illegal', msg: 'Illegal move' });
        }
        const pr = needsPromotion(room.board, msg.from, msg.to) ? (PROMO_TYPES.find(p => p === msg.promo) ?? 'queen') : undefined;
        room.moves.push({ c: room.turn, f: msg.from, t: msg.to, ...(pr ? { pr } : {}), d: [...room.dice] });
        const dm = applyDiceMove(room.board, room.castling, msg.from, msg.to, pr);
        const b = dm.board;
        room.board = b;
        room.castling = dm.castling;
        room.lastMove = { from: msg.from, to: msg.to };
        const winner = isKingMissing(b);
        if (winner) {
            endGame(room, winner, 'King captured');
        } else {
            switchClock(room);
            nextTurn(room);
        }
        return broadcast(room);
    }
}

const http = createServer((req, res) => {
    // The old dice.* hostname permanently redirects to the canonical dicechess.* one (keeps old links and SEO consolidated).
    if ((req.headers.host ?? '').split(':')[0] === 'dice.silentkillerop.me') {
        res.writeHead(301, { location: `https://dicechess.silentkillerop.me${req.url ?? '/'}` }).end();
        return;
    }
    if (req.url === '/health') {
        res.writeHead(200, { 'content-type': 'application/json' });
        return void res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    }
    // Static frontend (Next export). Only GET/HEAD, and never outside STATIC_DIR.
    if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end();
    let path = '/';
    try { path = decodeURIComponent((req.url ?? '/').split('?')[0]); } catch { return void res.writeHead(400).end(); }
    const query = new URL(req.url ?? '/', SITE).searchParams;

    // Stockfish analysis of a shared game: start or poll a background job (no database needed).
    if (path === '/api/analyze') {
        res.setHeader('cache-control', 'no-store');
        const out = (code: number, body: unknown) => { res.writeHead(code, { ...SECURITY_HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
        if (!apiLimit.take(clientIp(req))) return void res.writeHead(429, { 'retry-after': '60' }).end();
        const code = query.get('g') ?? '', game = decodeGame(code);
        if (!game) return out(400, { error: 'bad game link' });
        let job = getJob(code);
        if (!job) {
            if (!analyzeLimit.take(clientIp(req))) return out(429, { error: 'Too many analyses, try again in a few minutes' });
            if (activeJobs() >= MAX_ACTIVE) return out(503, { error: 'The analyser is busy, try again in a minute' });
            job = startJob(code, game);
        }
        return out(200, { state: job.state, total: job.total, evals: job.evals, truncated: job.truncated, ...(job.error ? { error: job.error } : {}) });
    }

    // Small JSON API for accounts and the leaderboard (only meaningful with a database).
    if (path === '/api/leaderboard' || path === '/api/me' || path === '/api/daily' || path === '/api/stats') {
        res.setHeader('cache-control', 'no-store');
        if (!apiLimit.take(clientIp(req))) return void res.writeHead(429, { 'retry-after': '60' }).end();
        const json = (code: number, body: unknown) => { res.writeHead(code, { ...SECURITY_HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
        if (!dbEnabled) return json(503, { error: 'accounts are not enabled' });
        if (path === '/api/stats') {
            return void gameStats().then(s => s ? json(200, s) : json(503, { error: 'try again' }));
        }
        if (path === '/api/leaderboard') {
            const v = query.get('variant') === 'chess' ? 'chess' : 'dice';
            return void leaderboard(v).then(rows => json(200, { variant: v, rows }));
        }
        if (path === '/api/daily') {
            const day = dayKey(), pidH = PID_RE.test(String(req.headers['x-pid'] ?? '')) ? hashPid(String(req.headers['x-pid'])) : null;
            return void Promise.all([
                q<{ name: string; moves: number; code: string; pid: string }>('SELECT p.name, d.moves, d.code, d.pid FROM daily_results d JOIN players p USING (pid) WHERE d.day = $1 AND d.won ORDER BY d.moves, d.created_at LIMIT 20', [day]),
                pidH ? q<{ moves: number; code: string }>('SELECT moves, code FROM daily_results WHERE day = $1 AND pid = $2', [day, pidH]) : Promise.resolve(null),
            ]).then(([top, mine]) => json(200, { day, level: 'normal', top: (top ?? []).map(r => ({ name: r.name, moves: r.moves, code: r.code, you: r.pid === pidH })), mine: mine?.[0] ?? null }));
        }
        const pid = String(req.headers['x-pid'] ?? '');
        if (!PID_RE.test(pid)) return json(400, { error: 'bad id' });
        return void identify(pid, query.get('name')).then(info => info ? json(200, { id: info.id, name: info.name, ratings: info.ratings }) : json(503, { error: 'try again' }));
    }

    // Shareable game links: the whole game is in ?g=, so there is nothing stored. /og/game.png draws the final position, /game gets matching meta tags.
    if (path === '/og/game.png') {
        const code = query.get('g') ?? '';
        const game = decodeGame(code);
        if (!game) return void res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
        let png = ogCache.get(code);
        if (!png) {
            if (!ogLimit.take(clientIp(req))) return void res.writeHead(429, { 'retry-after': '60' }).end();
            png = renderGamePng(game);
            ogCache.set(code, png);
            if (ogCache.size > 200) ogCache.delete(ogCache.keys().next().value as string);
        }
        res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'image/png', 'cache-control': 'public, max-age=86400', 'content-length': png.length });
        return void res.end(req.method === 'HEAD' ? undefined : png);
    }
    if (path === '/game' && query.has('g') && existsSync(join(STATIC_DIR, 'game.html'))) {
        const code = query.get('g') ?? '';
        const game = decodeGame(code);
        let html = readFileSync(join(STATIC_DIR, 'game.html'), 'utf8');
        if (game) {
            const mode = game.variant === 'dice' ? 'Dice Chess' : 'Chess';
            const res_ = game.result === 'draw' ? 'ended in a draw' : game.result ? `won by ${game.result}` : 'in progress';
            const title = `${mode} game ${res_}, ${moveCount(game.moves.length)}`;
            const desc = `Replay this ${mode} game move by move, then play your own for free at dicechess.silentkillerop.me.`;
            const url = `${SITE}/game?g=${code}`, img = `${SITE}/og/game.png?g=${code}`;
            const tags = `<title>${esc(title)} | Dice Chess</title><meta name="description" content="${esc(desc)}"/><link rel="canonical" href="${url}"/>`
                + `<meta property="og:type" content="website"/><meta property="og:site_name" content="Dice Chess"/><meta property="og:title" content="${esc(title)}"/><meta property="og:description" content="${esc(desc)}"/><meta property="og:url" content="${url}"/>`
                + `<meta property="og:image" content="${img}"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/>`
                + `<meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="${esc(title)}"/><meta name="twitter:description" content="${esc(desc)}"/><meta name="twitter:image" content="${img}"/>`;
            html = html.replace(/<title>[\s\S]*?<\/title>/, '').replace(/<meta (?:name="(?:description|twitter:[a-z:]+)"|property="og:[a-z:]+")[^>]*>/g, '').replace(/<link rel="canonical"[^>]*>/, '').replace('</head>', `${tags}</head>`);
        }
        res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
        return void res.end(req.method === 'HEAD' ? undefined : html);
    }
    if (path.length > 1 && path.endsWith('/')) { res.writeHead(301, { location: path.slice(0, -1) }); return void res.end(); }
    // Next export files must not be reachable as duplicates: /index.html -> /, /rules.html -> /rules.
    if (path === '/index.html') { res.writeHead(301, { location: '/' }); return void res.end(); }
    if (path.endsWith('.html') && path !== '/404.html') { res.writeHead(301, { location: path.slice(0, -5) }); return void res.end(); }
    // Retired page: its unique text now lives on the Stockfish page. One 301, no chain.
    const MOVED: Record<string, string> = {
        '/dice-chess-single-player': '/dice-chess-vs-stockfish',
        '/dice-chess-computer-faq': '/dice-chess-vs-stockfish',
        '/how-chess-pieces-move': '/pieces',
    };
    if (MOVED[path]) { res.writeHead(301, { location: MOVED[path] }); return void res.end(); }
    let file = normalize(join(STATIC_DIR, path === '/' ? 'index.html' : path));
    if (!file.startsWith(STATIC_DIR)) return void res.writeHead(403).end();
    // Next export writes /rules as rules.html next to a rules/ directory of payload files: prefer the page.
    if (existsSync(file + '.html')) file += '.html';
    else if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
        const nf = join(STATIC_DIR, '404.html');
        res.writeHead(404, { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8' });
        return void (existsSync(nf) ? createReadStream(nf).pipe(res) : res.end('Not found'));
    }
    const immutable = file.includes(`${join(STATIC_DIR, '_next', 'static')}`);
    // Hashed build files never change. Piece art and icons rarely do, so browsers may reuse them for a week. HTML and the service worker are always revalidated.
    const engineFile = path.startsWith('/engine/'); // the folder name carries the engine version
    const longLived = /^\/(pieces\/|icon-|apple-icon|favicon)/.test(path);
    const st = statSync(file);
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const cache = immutable || engineFile ? 'public, max-age=31536000, immutable' : longLived ? 'public, max-age=604800, stale-while-revalidate=86400' : 'no-cache';
    if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { ...SECURITY_HEADERS, etag, 'cache-control': cache });
        return void res.end();
    }
    res.writeHead(200, {
        ...(path === '/embed' || path.startsWith('/embed/') ? EMBED_HEADERS : SECURITY_HEADERS),
        'content-type': file.endsWith('opengraph-image') ? 'image/png' : MIME[extname(file)] ?? 'application/octet-stream',
        'cache-control': cache,
        etag,
    });
    if (req.method === 'HEAD') return void res.end();
    createReadStream(file).pipe(res);
});

const wss = new WebSocketServer({
    server: http,
    maxPayload: 2048,
    verifyClient: ({ origin, req }, done) => {
        if (!connectLimit.take(clientIp(req))) return done(false, 429, 'Too many connections');
        if (ALLOWED_ORIGINS.length === 0 && !ORIGIN_REGEX) return done(true);
        if (origin && (ALLOWED_ORIGINS.includes(origin) || ORIGIN_REGEX?.test(origin))) return done(true);
        done(false, 403, 'Origin not allowed');
    },
});

wss.on('connection', (ws, req) => {
    const ip = clientIp(req);
    if (!socketsPerIp.acquire(ip)) return ws.close(1013, 'too many connections');
    ipOf.set(ws, ip);
    if (req.headers.origin) originOf.set(ws, req.headers.origin);
    let alive = true;
    ws.on('pong', () => { alive = true; });
    const ping = setInterval(() => {
        if (!alive) return ws.terminate();
        alive = false;
        ws.ping();
    }, 30_000);

    // Crude flood guard: 40 messages / 5 s per socket.
    let windowStart = Date.now();
    let count = 0;

    ws.on('message', data => {
        const now = Date.now();
        if (now - windowStart > 5000) { windowStart = now; count = 0; }
        if (++count > 40) return ws.close(1008, 'rate limit');
        let msg: ClientMsg;
        try { msg = JSON.parse(data.toString()); } catch { return; }
        if (!msg || typeof msg !== 'object' || typeof (msg as { t?: unknown }).t !== 'string') return;
        try { handle(ws, msg); } catch (e) { console.error('handler error', e); }
    });

    ws.on('close', (code, reason) => {
        console.log(`close code=${code} reason=${reason.toString()}`);
        clearInterval(ping);
        socketsPerIp.release(ip);
        const wr = watching.get(ws);
        if (wr) { wr.watchers.delete(ws); watching.delete(ws); if (rooms.has(wr.id)) broadcast(wr); }
        const info = clientInfo.get(ws);
        if (!info) return;
        const seat = info.room.seats[info.color];
        if (seat && seat.ws === ws) {
            seat.ws = null;
            info.room.engine.gone();
            broadcast(info.room);
        }
        clientInfo.delete(ws);
    });
});

// Flag-fall: end the game the moment a running clock reaches zero, even if nobody sends anything.
setInterval(() => {
    for (const room of rooms.values()) if (room.clockActive && flagged(room)) broadcast(room);
}, 500);

setInterval(() => {
    const now = Date.now();
    for (const [id, room] of rooms) {
        const anyoneHere = [room.seats.white, room.seats.black].some(st => st?.ws && st.ws !== room.bot?.ws);
        if (!anyoneHere && now - room.lastActive > ROOM_IDLE_MS) dropRoom(id);
    }
}, 60_000);

loadRooms().catch(e => console.error('startup restore failed', e)).finally(() => {
    http.listen(PORT, HOST, () => console.log(`dice-chess server on ${HOST}:${PORT}, origins=${ALLOWED_ORIGINS.join(',') || '*'}, db=${dbEnabled ? 'on' : 'off'}`));
});
// Deploys send SIGTERM: write every room first so nobody loses a game.
for (const sig of ['SIGTERM', 'SIGINT'] as const) process.on(sig, () => {
    for (const id of rooms.keys()) dirty.add(id);
    flushDirty().finally(() => process.exit(0));
});
