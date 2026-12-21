import { INITIAL_BOARD } from '../src/lib/constants';
import { replay } from '../src/lib/history';
import { isAttacked } from '../src/lib/chessRules';
import type { SharedGame } from '../src/lib/gamecode';
import type { Board, PieceType, Player } from '../src/types';
import { fenOf } from './bot';

/**
 * Post-game analysis: every position of a shared game is scored by the Stockfish service (depth 9), from White's point of view in
 * centipawns, clamped to +-MATE. Positions Stockfish cannot take (a pawn on a back rank, a king that can already be captured, a missing king)
 * get a simple material score instead. Jobs run in the background; the page polls for progress.
 */
const SF_URL = process.env.STOCKFISH_URL ?? 'http://172.28.50.1:5090';
export const MATE = 2000;
export const MAX_POSITIONS = 161;
const VALUE: Record<PieceType, number> = { pawn: 100, knight: 300, bishop: 320, rook: 500, queen: 900, king: 0 };

export interface Job { state: 'running' | 'done' | 'error'; total: number; evals: number[]; truncated: boolean; error?: string; at: number }
const jobs = new Map<string, Job>();
let active = 0;
export const MAX_ACTIVE = 2;
export const activeJobs = () => active;

const material = (b: Board) => { let s = 0; for (const row of b) for (const p of row) if (p) s += (p.player === 'white' ? 1 : -1) * VALUE[p.type]; return s; };
const clamp = (v: number) => Math.max(-MATE, Math.min(MATE, Math.round(v)));

function kingPos(b: Board, who: Player) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = b[r][c]; if (p?.type === 'king' && p.player === who) return { r, c }; }
    return null;
}

/** White-POV centipawns for one position, or null if the engine could not be reached. */
export async function evalPosition(board: Board, turn: Player, castling: Parameters<typeof fenOf>[2], ep: Parameters<typeof fenOf>[3], variant: 'dice' | 'chess'): Promise<number | null> {
    const wk = kingPos(board, 'white'), bk = kingPos(board, 'black');
    if (!wk) return -MATE;
    if (!bk) return MATE;
    const enemy: Player = turn === 'white' ? 'black' : 'white';
    const target = enemy === 'white' ? wk : bk;
    if (isAttacked(board, target.r, target.c, turn)) return turn === 'white' ? MATE : -MATE; // the side to move can take the king
    for (let c = 0; c < 8; c++) if (board[0][c]?.type === 'pawn' || board[7][c]?.type === 'pawn') return clamp(material(board));
    try {
        const res = await fetch(`${SF_URL}/best`, {
            method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
            body: JSON.stringify({ fen: fenOf(board, turn, castling, variant === 'chess' ? ep : null), depth: 9, skill: 20 }),
        });
        if (!res.ok) return null;
        const j = (await res.json()) as { score: { cp?: number; mate?: number } | null };
        if (!j.score) return clamp(material(board));
        const v = j.score.mate !== undefined ? (j.score.mate > 0 ? MATE : -MATE) : (j.score.cp ?? 0);
        return clamp(turn === 'white' ? v : -v);
    } catch { return null; }
}

export function getJob(code: string): Job | undefined { return jobs.get(code); }

/** Start (or return the existing) analysis job for a game code. */
export function startJob(code: string, game: SharedGame): Job {
    const hit = jobs.get(code);
    if (hit && (hit.state !== 'error' || Date.now() - hit.at < 30_000)) return hit;
    const steps = replay(game.variant, INITIAL_BOARD, game.moves);
    const use = steps.slice(0, MAX_POSITIONS);
    const job: Job = { state: 'running', total: use.length, evals: [], truncated: steps.length > use.length, at: Date.now() };
    jobs.set(code, job);
    if (jobs.size > 40) { const oldest = [...jobs.entries()].sort((a, b) => a[1].at - b[1].at).find(([k, j]) => k !== code && j.state !== 'running'); if (oldest) jobs.delete(oldest[0]); }
    active++;
    void (async () => {
        try {
            for (const st of use) {
                const v = await evalPosition(st.board, st.turn, st.castling, st.ep, game.variant);
                if (v === null) throw new Error('The Stockfish engine is not reachable right now');
                job.evals.push(v);
            }
            job.state = 'done';
        } catch (e) { job.state = 'error'; job.error = (e as Error).message; }
        job.at = Date.now();
        active--;
    })();
    return job;
}
