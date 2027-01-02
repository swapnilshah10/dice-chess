import { INITIAL_BOARD } from '../src/lib/constants';
import { replay } from '../src/lib/history';
import type { SharedGame } from '../src/lib/gamecode';
import { ANALYSIS, MAX_POSITIONS, planEval, whiteScore, type Score } from '../src/lib/evaluate';
import type { Board, Castling, Player, Position, Variant } from '../src/types';

/**
 * Post-game analysis on the server, for browsers that cannot run Stockfish themselves: every position of a shared game is scored by the
 * Stockfish service (see src/lib/evaluate.ts for the scale). Jobs run in the background; the page polls for progress.
 */
const SF_URL = process.env.STOCKFISH_URL ?? 'http://172.28.50.1:5090';

export interface Job { state: 'running' | 'done' | 'error'; total: number; evals: number[]; truncated: boolean; error?: string; at: number }
const jobs = new Map<string, Job>();
let active = 0;
export const MAX_ACTIVE = 2;
export const activeJobs = () => active;

/** White-POV centipawns for one position, or null if the engine could not be reached. */
export async function evalPosition(board: Board, turn: Player, castling: Castling, ep: Position | null, variant: Variant): Promise<number | null> {
    const plan = planEval(board, turn, castling, ep, variant);
    if (typeof plan === 'number') return plan;
    try {
        const res = await fetch(`${SF_URL}/best`, {
            method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
            body: JSON.stringify({ fen: plan, ...ANALYSIS }),
        });
        if (!res.ok) return null;
        return whiteScore(((await res.json()) as { score: Score | null }).score, board, turn);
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
