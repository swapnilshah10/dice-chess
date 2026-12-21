import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { INITIAL_BOARD, SIX_SIDED_DICE, timePreset, TIME_PRESETS } from '../src/lib/constants';
import { applyMove, findLegalMove, needsPromotion, outcome, INITIAL_CASTLING, PROMO_TYPES, type ChessPos } from '../src/lib/chessRules';
import { applyDiceMove, hasAnyLegalMoves, isKingMissing, isValidMove } from '../src/lib/gameLogic';
import type { Board, Castling, GameStatus, PieceType, Player, Position, Variant } from '../src/types';
import type { BotLevel, ClientMsg, RoomSnapshot, ServerMsg } from '../src/lib/protocol';
import { chooseMove } from './bot';
import { ConcurrencyCap, LIMITS, RateLimiter, clientIp } from './limits';
import { REACTIONS } from '../src/lib/reactions';
import { MAX_MOVES, takebackSteps, undoState, type MoveRec } from '../src/lib/history';

const PORT = Number(process.env.PORT ?? 5080);
const HOST = process.env.HOST ?? '127.0.0.1';
// Comma separated. Empty = allow any origin (local dev only).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
// Optional regex so Vercel preview URLs of this project can connect too.
const ORIGIN_REGEX = process.env.ALLOWED_ORIGIN_REGEX ? new RegExp(process.env.ALLOWED_ORIGIN_REGEX) : null;
const STATIC_DIR = resolve(process.env.STATIC_DIR ?? join(__dirname, '..', 'out'));
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SECURITY_HEADERS: Record<string, string> = {
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
    'content-security-policy': [
        "default-src 'self'", "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com", "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:", "font-src 'self'", "connect-src 'self' wss://dicechess.silentkillerop.me https://cloudflareinsights.com",
        "frame-ancestors 'self' https://personal.silentkillerop.me https://silentkillerop.me https://www.silentkillerop.me https://*.itch.zone https://itch.io https://*.itch.io", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
    ].join('; '),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};
const MAX_ROOMS = 300;
const ROOM_IDLE_MS = 2 * 60 * 60 * 1000;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface Seat { token: string; ws: WebSocket | null }
interface Room {
    id: string;
    ownerIp: string;
    board: Board;
    turn: Player;
    dice: PieceType[];
    status: GameStatus;
    winner: Player | null;
    canMove: boolean;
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
}

const rooms = new Map<string, Room>();
const clientInfo = new WeakMap<WebSocket, { room: Room; color: Player }>();

// Per-IP abuse limits (see server/limits.ts). Rooms live in memory, so these live in memory too.
const ipOf = new WeakMap<WebSocket, string>();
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
    room.lastMove = null;
    room.rematch.clear();
    room.moves = [];
    room.startBoard = cloneBoard(room.board);
    room.takeback = null;
    room.draw = null;
    room.drawsUsed = { white: 0, black: 0 };
    room.tbUsed = { white: 0, black: 0 };
}

function createRoom(variant: Variant, timeId: string): Room {
    const room: Room = {
        variant, timeId, castling: { ...INITIAL_CASTLING }, ep: null, halfmove: 0, reason: null,
        clockMs: { white: 0, black: 0 }, clockActive: null, clockAt: 0, moves: [], startBoard: [], takeback: null, draw: null, drawsUsed: { white: 0, black: 0 }, tbUsed: { white: 0, black: 0 }, bot: null, botTimer: null,
        ownerIp: '', id: newRoomId(), board: [], turn: 'white', dice: [], status: 'rolling', winner: null,
        canMove: true, lastMove: null, seats: { white: null, black: null }, rematch: new Set(), lastActive: Date.now(),
    };
    freshGame(room);
    rooms.set(room.id, room);
    return room;
}

function send(ws: WebSocket | null | undefined, msg: ServerMsg) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function snapshot(room: Room, you: Player): RoomSnapshot {
    return {
        room: room.id, you, board: room.board, turn: room.turn, dice: room.dice, status: room.status,
        winner: room.winner, canMove: room.canMove, lastMove: room.lastMove,
        opponentConnected: !!room.seats[other(you)]?.ws, rematchVotes: room.rematch.size,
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
    for (const color of ['white', 'black'] as Player[]) {
        send(room.seats[color]?.ws, { t: 'state', s: snapshot(room, color) });
    }
    if (room.bot) scheduleBot(room);
}

// --- Computer opponent. The bot sits in a normal seat behind a fake socket, so every rule, clock and takeback path is the same as for a human.
const MAX_BOT_ROOMS = 40;
const botColor = (room: Room): Player | null => (room.bot ? (room.seats.white === room.bot.seat ? 'white' : room.seats.black === room.bot.seat ? 'black' : null) : null);
function scheduleBot(room: Room) {
    if (room.botTimer) return;
    room.botTimer = setTimeout(() => { room.botTimer = null; botStep(room).catch(e => console.error('bot error', e)); }, 600 + Math.random() * 500);
}
async function botStep(room: Room) {
    const bot = room.bot, bc = botColor(room);
    if (!bot || !bc || !room.seats[other(bc)]?.ws) return;
    if (room.status === 'gameover') { if (!room.rematch.has(bc)) { room.rematch.add(bc); broadcast(room); } return; }
    if (room.takeback && room.takeback !== bc) return handle(bot.ws, { t: 'takeback_answer', ok: true });
    if (room.draw && room.draw !== bc) return handle(bot.ws, { t: 'draw_answer', ok: false });
    if (room.turn !== bc || room.winner) return;
    if (flagged(room)) return broadcast(room);
    if (room.variant === 'dice') {
        if (room.status === 'rolling') return handle(bot.ws, { t: 'roll' });
        if (!room.canMove) return handle(bot.ws, { t: 'skip' });
    }
    const n = room.moves.length;
    const m = await chooseMove(room.variant, bot.level, { board: room.board, turn: bc, castling: room.castling, ep: room.ep, halfmove: room.halfmove, dice: room.dice });
    // The position may have changed while Stockfish was thinking (takeback, resign, flag).
    if (room.moves.length !== n || room.turn !== bc || room.status !== 'moving' || room.winner) return;
    if (!m) return;
    handle(bot.ws, { t: 'move', from: m.from, to: m.to, ...(m.promo ? { promo: m.promo } : {}) });
}

function rollFor(room: Room): PieceType[] {
    const types = new Set<PieceType>();
    for (const row of room.board) for (const p of row) if (p && p.player === room.turn) types.add(p.type);
    const pool = types.size ? Array.from(types) : SIX_SIDED_DICE;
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
        if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'error', code: 'busy', msg: 'Server is full, try later' });
        const variant: Variant = msg.variant === 'chess' ? 'chess' : 'dice';
        const timeId = TIME_PRESETS.some(t => t.id === msg.time) ? (msg.time as string) : 'none';
        const level = (['easy', 'normal', 'hard'] as const).find(l => l === msg.bot);
        const ip = ipOf.get(ws) ?? 'unknown';
        if (!createLimit.take(ip) || (level && !botCreateLimit.take(ip))) return send(ws, { t: 'error', code: 'busy', msg: 'You are creating games too fast, wait a few minutes' });
        if ([...rooms.values()].filter(r => r.ownerIp === ip).length >= LIMITS.openRoomsPerIp) return send(ws, { t: 'error', code: 'busy', msg: 'You already have several open games, finish or close one first' });
        if (level && [...rooms.values()].filter(r => r.bot).length >= MAX_BOT_ROOMS) return send(ws, { t: 'error', code: 'busy', msg: 'Too many computer games right now, try later' });
        const room = createRoom(variant, timeId);
        room.ownerIp = ip;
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
        send(ws, { t: 'joined', room: room.id, color: 'white', token });
        if (room.bot) startClock(room);
        return broadcast(room);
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
        } else {
            color = !room.seats.white ? 'white' : !room.seats.black ? 'black' : null;
            if (!color) return send(ws, { t: 'error', code: 'full', msg: 'This game already has two players' });
            token = randomUUID();
            room.seats[color] = { token, ws };
        }
        clientInfo.set(ws, { room, color });
        send(ws, { t: 'joined', room: room.id, color, token });
        startClock(room);
        return broadcast(room);
    }

    const info = clientInfo.get(ws);
    if (!info) return send(ws, { t: 'error', code: 'bad_request', msg: 'Join a room first' });
    const { room, color } = info;

    if (msg.t === 'rematch') {
        if (room.status !== 'gameover') return;
        room.rematch.add(color);
        if (room.rematch.size === 2 && room.seats.white && room.seats.black) {
            // Swap colours so the other player opens next game.
            [room.seats.white, room.seats.black] = [room.seats.black, room.seats.white];
            for (const c of ['white', 'black'] as Player[]) {
                const s = room.seats[c];
                if (s?.ws) {
                    clientInfo.set(s.ws, { room, color: c });
                    send(s.ws, { t: 'joined', room: room.id, color: c, token: s.token });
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
        if (!bothHere || room.bot || !Number.isInteger(msg.n) || msg.n < 0 || msg.n >= REACTIONS.length) return;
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
        room.dice = rollFor(room);
        room.canMove = hasAnyLegalMoves(room.board, room.turn, room.dice, room.castling);
        room.status = 'moving';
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
    if (path.length > 1 && path.endsWith('/')) { res.writeHead(301, { location: path.slice(0, -1) }); return void res.end(); }
    // Next export files must not be reachable as duplicates: /index.html -> /, /rules.html -> /rules.
    if (path === '/index.html') { res.writeHead(301, { location: '/' }); return void res.end(); }
    if (path.endsWith('.html') && path !== '/404.html') { res.writeHead(301, { location: path.slice(0, -5) }); return void res.end(); }
    // Retired page: its unique text now lives on the Stockfish page. One 301, no chain.
    const MOVED: Record<string, string> = { '/dice-chess-single-player': '/dice-chess-vs-stockfish' };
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
    const longLived = /^\/(pieces\/|icon-|apple-icon|favicon)/.test(path);
    const st = statSync(file);
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const cache = immutable ? 'public, max-age=31536000, immutable' : longLived ? 'public, max-age=604800, stale-while-revalidate=86400' : 'no-cache';
    if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { ...SECURITY_HEADERS, etag, 'cache-control': cache });
        return void res.end();
    }
    res.writeHead(200, {
        ...SECURITY_HEADERS,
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
        const info = clientInfo.get(ws);
        if (!info) return;
        const seat = info.room.seats[info.color];
        if (seat && seat.ws === ws) {
            seat.ws = null;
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
        if (!anyoneHere && now - room.lastActive > ROOM_IDLE_MS) rooms.delete(id);
    }
}, 60_000);

http.listen(PORT, HOST, () => console.log(`dice-chess server on ${HOST}:${PORT}, origins=${ALLOWED_ORIGINS.join(',') || '*'}`));
