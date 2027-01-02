import type { BotLevel, ServerMsg } from '../src/lib/protocol';

/** One question for Stockfish: the best of these moves. */
export interface EngineQuery { fen: string; moves: string[]; depth: number; skill: number }
/** move: the browser answered (best = null: Stockfish has no move among these). bad: late or nonsense answer. gone: the engine went away or the question is out of date. */
export type EngineReply = { kind: 'move'; best: string | null } | { kind: 'bad' } | { kind: 'gone' };

/**
 * Levels where the browser needs other settings to play as strongly as the server's Stockfish (17.1, full network).
 * Measured over about 150 to 250 games each: with the server's Easy settings the browser scored 66%, with these 53%. Normal (47%) and Hard (49%) match as they are.
 */
export const BROWSER_SETTINGS: Partial<Record<BotLevel, { skill: number; depth: number }>> = { easy: { skill: 1, depth: 3 } };

// The browser stops searching by itself after 2.5 s (src/lib/engine.ts), so this only runs out when something is wrong.
const ANSWER_MS = Number(process.env.ENGINE_ANSWER_MS ?? 5000);
const MAX_FAILS = 2;

/** Stockfish in the player's own browser. One per computer game. Every answer is checked; the server's Stockfish takes over when it fails. */
export class BrowserEngine {
    private ready = false;
    private fails = 0;
    private lastId = 0;
    private pending: { id: number; moves: string[]; done: (r: EngineReply) => void } | null = null;

    /** True when this game's moves come from the browser and cost the server nothing. */
    get active() { return this.ready && this.fails < MAX_FAILS; }

    setReady(ok: boolean) { if (ok) this.ready = true; else this.gone(); }
    /** The player disconnected or their engine broke. Not a failed answer: a working browser may come back. */
    gone() { this.ready = false; this.pending?.done({ kind: 'gone' }); }
    newGame() { this.fails = 0; this.pending?.done({ kind: 'gone' }); }

    ask(send: (m: ServerMsg) => void, q: EngineQuery): Promise<EngineReply> {
        this.pending?.done({ kind: 'gone' }); // only the newest position matters
        return new Promise(resolve => {
            const id = ++this.lastId;
            const done = (r: EngineReply) => {
                clearTimeout(timer);
                this.pending = null;
                if (r.kind === 'bad') this.fails++;
                resolve(r);
            };
            const timer = setTimeout(() => done({ kind: 'bad' }), ANSWER_MS);
            this.pending = { id, moves: q.moves, done };
            send({ t: 'think', id, ...q });
        });
    }

    answer(id: unknown, best: unknown) {
        const p = this.pending;
        if (!p || p.id !== id) return; // an answer to an older question
        if (best === null) p.done({ kind: 'move', best });
        else if (typeof best === 'string' && p.moves.includes(best)) p.done({ kind: 'move', best });
        else p.done({ kind: 'bad' });
    }
}
