import { createHash } from 'node:crypto';
import { q } from './db';

/**
 * Lightest possible accounts: the browser keeps a random secret id (localStorage) and a nickname. Only a SHA-256 of the id is stored,
 * so a database leak does not hand out anyone's identity. Ratings are Elo, one per variant, only for human vs human games.
 */
export const PID_RE = /^[A-Za-z0-9_-]{16,64}$/;
export const hashPid = (pid: string) => createHash('sha256').update(pid).digest('hex');
export const publicId = (h: string) => h.slice(0, 10);

const BLOCK = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'rape', 'nazi', 'hitler', 'whore', 'slut'];
const ADJ = ['Brave', 'Quick', 'Lucky', 'Sneaky', 'Calm', 'Bold', 'Clever', 'Swift'];
const NOUN = ['Knight', 'Rook', 'Bishop', 'Pawn', 'Queen', 'King', 'Dice', 'Castle'];
export const randomName = () => `${ADJ[Math.floor(Math.random() * ADJ.length)]}${NOUN[Math.floor(Math.random() * NOUN.length)]}${1000 + Math.floor(Math.random() * 9000)}`;

/** Letters, digits, space, _ and -, 2 to 20 characters, no blocked words. Returns null if it cannot be used. */
export function cleanName(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const n = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
    if (!/^[\p{L}\p{N} _-]{2,20}$/u.test(n)) return null;
    const flat = n.toLowerCase().replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
    if (BLOCK.some(b => flat.includes(b.replace(/(.)\1+/g, '$1')))) return null;
    return n;
}

export interface Rating { rating: number; games: number }
export type Ratings = Record<'dice' | 'chess', Rating>;
const DEFAULT: Rating = { rating: 1200, games: 0 };

/** Create the player if new (keeping a stored name unless a valid new one is given) and return the name and both ratings. */
export async function ratingsOf(h: string): Promise<Ratings> {
    const rs = (await q<{ variant: 'dice' | 'chess'; rating: number; games: number }>('SELECT variant, rating, games FROM ratings WHERE pid = $1', [h])) ?? [];
    const ratings: Ratings = { dice: { ...DEFAULT }, chess: { ...DEFAULT } };
    for (const r of rs) ratings[r.variant] = { rating: r.rating, games: r.games };
    return ratings;
}

export async function identify(pid: string, wantName: unknown): Promise<{ hash: string; id: string; name: string; ratings: Ratings } | null> {
    const h = hashPid(pid), nick = cleanName(wantName);
    const rows = await q<{ name: string }>(
        `INSERT INTO players (pid, name) VALUES ($1, $2)
         ON CONFLICT (pid) DO UPDATE SET last_seen = now(), name = COALESCE($3, players.name) RETURNING name`, [h, nick ?? randomName(), nick]);
    if (!rows?.length) return null;
    return { hash: h, id: publicId(h), name: rows[0].name, ratings: await ratingsOf(h) };
}

export const expected = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));
const kFactor = (games: number) => (games < 30 ? 32 : 20);
/** New ratings after one game. score is white's result: 1 win, 0.5 draw, 0 loss. */
export function eloUpdate(white: Rating, black: Rating, score: number) {
    const ew = expected(white.rating, black.rating);
    return {
        white: Math.round(white.rating + kFactor(white.games) * (score - ew)),
        black: Math.round(black.rating + kFactor(black.games) * ((1 - score) - (1 - ew))),
    };
}

export const MIN_RATED_MOVES = 10;     // total actions in the game; stops "join and resign" farming
export const MAX_PAIR_PER_DAY = 5;     // rated games between the same two players per day

export interface FinishedGame {
    variant: 'dice' | 'chess'; whitePid?: string; blackPid?: string; // already hashed (see hashPid)
    winner: 'white' | 'black' | null;
    reason: string | null; code: string; bot: string | null; moves: number;
}

/** Store a finished game and, if it qualifies, update both Elo ratings. Returns what changed (for tests). */
export async function recordGame(g: FinishedGame): Promise<{ rated: boolean; white?: number; black?: number } | null> {
    const wh = g.whitePid ?? null, bh = g.blackPid ?? null;
    let rated = !!wh && !!bh && wh !== bh && !g.bot && g.moves >= MIN_RATED_MOVES;
    if (rated) {
        const c = await q<{ n: string }>(`SELECT count(*) AS n FROM games WHERE rated AND ended_at > now() - interval '1 day' AND ((white_pid = $1 AND black_pid = $2) OR (white_pid = $2 AND black_pid = $1))`, [wh, bh]);
        if (!c || Number(c[0].n) >= MAX_PAIR_PER_DAY) rated = false;
    }
    await q('INSERT INTO games (variant, white_pid, black_pid, winner, reason, code, bot, rated) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [g.variant, wh, bh, g.winner, g.reason, g.code, g.bot, rated]);
    if (!rated || !wh || !bh) return { rated: false };
    const cur = async (h: string): Promise<Rating> => (await q<Rating>('SELECT rating, games FROM ratings WHERE pid = $1 AND variant = $2', [h, g.variant]))?.[0] ?? { ...DEFAULT };
    const [rw, rb] = [await cur(wh), await cur(bh)];
    const score = g.winner === 'white' ? 1 : g.winner === 'black' ? 0 : 0.5;
    const n = eloUpdate(rw, rb, score);
    const upsert = (h: string, rating: number, s: number) => q(
        `INSERT INTO ratings (pid, variant, rating, games, wins, losses, draws) VALUES ($1,$2,$3,1,$4,$5,$6)
         ON CONFLICT (pid, variant) DO UPDATE SET rating = $3, games = ratings.games + 1, wins = ratings.wins + $4, losses = ratings.losses + $5, draws = ratings.draws + $6`,
        [h, g.variant, rating, s === 1 ? 1 : 0, s === 0 ? 1 : 0, s === 0.5 ? 1 : 0]);
    await upsert(wh, n.white, score); await upsert(bh, n.black, 1 - score);
    return { rated: true, white: n.white, black: n.black };
}

export interface BoardRow { id: string; name: string; rating: number; games: number; wins: number; losses: number; draws: number }
let boardCache: Record<string, { at: number; rows: BoardRow[] }> = {};
export async function leaderboard(variant: 'dice' | 'chess'): Promise<BoardRow[]> {
    const hit = boardCache[variant];
    if (hit && Date.now() - hit.at < 30_000) return hit.rows;
    const rows = (await q<{ pid: string; name: string; rating: number; games: number; wins: number; losses: number; draws: number }>(
        `SELECT p.pid, p.name, r.rating, r.games, r.wins, r.losses, r.draws FROM ratings r JOIN players p USING (pid)
         WHERE r.variant = $1 AND r.games >= 3 ORDER BY r.rating DESC, r.games DESC LIMIT 50`, [variant])) ?? [];
    const out = rows.map(r => ({ id: publicId(r.pid), name: r.name, rating: r.rating, games: r.games, wins: r.wins, losses: r.losses, draws: r.draws }));
    boardCache[variant] = { at: Date.now(), rows: out };
    return out;
}
export const clearBoardCache = () => { boardCache = {}; };
