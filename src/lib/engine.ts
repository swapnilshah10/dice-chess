import type { Score } from './evaluate';

/**
 * Stockfish in the player's browser (WebAssembly, in a Web Worker). Loaded only when a computer game or an analysis needs it.
 * Everything here may fail (old browser, blocked WebAssembly or workers, slow phone): callers then use the server's Stockfish.
 * The engine files and their licence are in public/engine/.
 */
const ENGINE_URL = '/engine/sf-19.0.2/stockfish-19-lite-single.js';
const LOAD_MS = 60_000;         // a slow connection is fine: the server plays until the engine is here
const SEARCH_MS = 2500;         // longest search; the server waits 5 s for the answer
// A device is fast enough when it finishes a Hard search of this middlegame in time. A laptop needs a few milliseconds.
const TEST = { fen: 'r2q1rk1/pp2bppp/2n1bn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2Q1RK1 w - - 0 1', depth: 12, skill: 20, ms: 1500 };

export interface Search { fen: string; moves?: string[]; depth: number; skill: number }
export interface Found { best: string | null; score: Score | null; depth: number }

interface Engine { search: (q: Search, ms: number) => Promise<Found>; stop: () => void; kill: () => void }

let engine: Promise<Engine | null> | null = null;
let running: Engine | null = null;
let crashes = 0;
let tooSlow = false;

function start(): Promise<Engine> {
    return new Promise((resolve, reject) => {
        const w = new Worker(ENGINE_URL);
        let onLine: ((l: string) => void) | null = null;
        let onDead: (e: Error) => void = reject;
        const kill = () => { w.terminate(); onDead(new Error('engine stopped')); };
        const loading = setTimeout(kill, LOAD_MS);
        w.onerror = e => { e.preventDefault(); kill(); };
        w.onmessage = e => { if (typeof e.data === 'string') for (const l of e.data.split('\n')) onLine?.(l.trim()); };
        const send = (s: string) => w.postMessage(s);

        const search = (q: Search, ms: number) => new Promise<Found>((res, rej) => {
            let score: Score | null = null, depth = 0;
            const t = setTimeout(kill, ms + 2000); // stuck: it should have stopped by itself
            const end = () => { clearTimeout(t); onLine = null; onDead = () => {}; };
            onDead = err => { end(); rej(err); };
            onLine = l => {
                const m = /^info .*?\bdepth (\d+).*? score (cp|mate) (-?\d+)/.exec(l);
                if (m) { depth = +m[1]; score = m[2] === 'cp' ? { cp: +m[3] } : { mate: +m[3] }; }
                if (!l.startsWith('bestmove')) return;
                const b = l.split(' ')[1];
                end();
                res({ best: b && b !== '(none)' ? b : null, score, depth });
            };
            // ucinewgame clears what the engine remembers, so games never influence each other.
            send('ucinewgame');
            send(`setoption name Skill Level value ${q.skill}`);
            send(`position fen ${q.fen}`);
            send(`go depth ${q.depth} movetime ${ms}${q.moves?.length ? ` searchmoves ${q.moves.join(' ')}` : ''}`);
        });

        onLine = l => { if (l === 'uciok') { clearTimeout(loading); onLine = null; onDead = () => {}; resolve({ search, stop: () => send('stop'), kill }); } };
        send('uci');
    });
}

async function load(): Promise<Engine | null> {
    try {
        if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return null;
        new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); // throws when the page may not run WebAssembly
        const e = await start();
        const r = await e.search(TEST, TEST.ms);
        if (r.best && r.depth >= TEST.depth) return e;
        tooSlow = true;
        e.kill();
    } catch { crashes++; }
    return null;
}

/** Loads and tests the engine once. False = use the server. After a failed load the next game may try once more. */
export async function engineReady(): Promise<boolean> {
    if (tooSlow || crashes >= 2) return false;
    engine ??= load();
    const mine = engine;
    const e = await mine;
    if (!e && engine === mine) engine = null;
    running = e;
    return !!e;
}
/** True when the engine is already loaded and tested. */
export const engineRunning = () => !!running;

let queue: Promise<unknown> = Promise.resolve();
let botSearch = 0;    // newest search for a game; an older one is not needed any more
let inBotSearch = false;

/** One search at a time. Null = the engine broke. */
function search(q: Search, wanted: () => boolean = () => true, onRun: (on: boolean) => void = () => {}): Promise<Found | null> {
    const run = async () => {
        const e = running;
        if (!e || !wanted()) return null;
        onRun(true);
        try { return await e.search(q, SEARCH_MS); }
        catch { crashes++; running = null; engine = null; return null; }
        finally { onRun(false); }
    };
    const p = queue.then(run);
    queue = p;
    return p;
}

export const evaluate = (fen: string, o: { depth: number; skill: number }) => search({ fen, ...o });

/**
 * Picks the computer's move among `moves`. 'broken' = use the server; null = Stockfish has no move among these; undefined = a newer question came in.
 * When every allowed move leaves the king in check, Stockfish ignores the list and returns another move: that counts as "no move".
 */
export async function pickMove(q: Search & { moves: string[] }): Promise<string | null | undefined | 'broken'> {
    const mine = ++botSearch;
    if (inBotSearch) running?.stop();
    const r = await search(q, () => mine === botSearch, on => { inBotSearch = on; });
    if (mine !== botSearch) return undefined;
    if (!r) return 'broken';
    return r.best && q.moves.includes(r.best) ? r.best : null;
}
