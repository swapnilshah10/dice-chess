'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { INITIAL_BOARD } from '@/lib/constants';
import { moveCount, notation, replay } from '@/lib/history';
import { engineReady, evaluate } from '@/lib/engine';
import { ANALYSIS, MAX_POSITIONS, planEval, whiteScore } from '@/lib/evaluate';
import { decodeGame, type SharedGame as Shared } from '@/lib/gamecode';

const FILE = { white: 'w', black: 'b' } as const;
interface Analysis { state: 'running' | 'done' | 'error'; total: number; evals: number[]; truncated: boolean; error?: string }
const ENGINE_WAIT_MS = 6000;                       // then the server analyses instead
const CAP = 600;                                   // graph and bar saturate at +-6 pawns
const share = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-cp / 400)) - 1); // white's share of the bar, 0..100
const pawns = (cp: number) => (Math.abs(cp) >= 1500 ? (cp > 0 ? '+M' : '-M') : `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`);
const nav = 'w-11 h-10 rounded-md bg-[#312e2b] border border-[#403d39] text-gray-200 flex items-center justify-center hover:bg-[#3d3b39] disabled:opacity-35';

/** Read-only replay of a game that came in through a share link (?g=...). */
export function SharedGame() {
    // null on the server and during hydration, then the real query string.
    const search = useSyncExternalStore(() => () => {}, () => window.location.search, () => null);
    const game: Shared | null | undefined = useMemo(() => (search === null ? undefined : decodeGame(new URLSearchParams(search).get('g') ?? '')), [search]);
    const [at, setAt] = useState<number | null>(null); // null = final position
    const [ana, setAna] = useState<Analysis | null>(null);
    const [anaOn, setAnaOn] = useState(false);
    const [anaErr, setAnaErr] = useState('');
    const code = search ? new URLSearchParams(search).get('g') ?? '' : '';
    useEffect(() => {
        if (!anaOn || !code) return;
        let live = true, timer: ReturnType<typeof setTimeout>;
        // First choice: Stockfish in this browser. False = it cannot run here, or it broke.
        const inBrowser = async (): Promise<boolean> => {
            const shared = decodeGame(code);
            if (!shared) return false;
            const ready = await Promise.race([engineReady(), new Promise<false>(r => setTimeout(() => r(false), ENGINE_WAIT_MS))]);
            if (!ready) return false;
            const all = replay(shared.variant, INITIAL_BOARD, shared.moves), use = all.slice(0, MAX_POSITIONS);
            const scores: number[] = [];
            const show = (state: Analysis['state']) => setAna({ state, total: use.length, evals: [...scores], truncated: all.length > use.length });
            for (const st of use) {
                if (!live) return true;
                const plan = planEval(st.board, st.turn, st.castling, st.ep, shared.variant);
                if (typeof plan === 'number') scores.push(plan);
                else {
                    const r = await evaluate(plan, ANALYSIS);
                    if (!r) return false;
                    scores.push(whiteScore(r.score, st.board, st.turn));
                }
                if (live) show('running');
            }
            if (live) { show('done'); setAnaOn(false); }
            return true;
        };
        // Otherwise the server does it: start the job, then poll until every position is scored.
        const poll = async () => {
            try {
                const r = await fetch(`/api/analyze?g=${encodeURIComponent(code)}`);
                const j = await r.json();
                if (!live) return;
                if (!r.ok) { setAnaErr(j.error ?? 'Analysis failed'); setAnaOn(false); return; }
                setAna(j);
                if (j.state === 'running') timer = setTimeout(poll, 1200);
                else { setAnaOn(false); if (j.state === 'error') setAnaErr(j.error ?? 'Analysis failed'); }
            } catch { if (live) { setAnaErr('Could not reach the analyser'); setAnaOn(false); } }
        };
        void inBrowser().then(done => { if (!done && live) void poll(); });
        return () => { live = false; clearTimeout(timer); };
    }, [anaOn, code]);
    const total = game?.moves.length ?? 0;
    const idx = at === null ? total : Math.min(at, total);
    const evals = useMemo(() => ana?.evals ?? [], [ana]);
    const flags = useFlags(game, evals);
    const steps = useMemo(() => (game ? replay(game.variant, INITIAL_BOARD, game.moves) : []), [game]);
    useEffect(() => {
        if (!game) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') setAt(Math.max(0, idx - 1));
            else if (e.key === 'ArrowRight') setAt(Math.min(total, idx + 1));
            else if (e.key === 'Home') setAt(0);
            else if (e.key === 'End') setAt(total);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [game, idx, total]);

    if (game === undefined) return <p className="text-[#989693] p-6">Loading the game…</p>;
    if (!game) {
        return (
            <div className="text-center p-8">
                <h1 className="text-2xl font-black text-white mb-2">This game link is not valid</h1>
                <p className="mb-4">It may have been cut off when it was copied.</p>
                <Link href="/" className="dc-btn">Play Dice Chess</Link>
            </div>
        );
    }
    const step = steps[idx];
    const rec = idx > 0 ? game.moves[idx - 1] : null;
    const hl = (r: number, c: number) => !!rec?.f && !!rec.t && ((rec.f.row === r && rec.f.col === c) || (rec.t.row === r && rec.t.col === c));
    const cur = evals[idx];
    const mode = game.variant === 'dice' ? 'Dice Chess' : 'Chess (no check rule)';
    const result = game.result === 'draw' ? 'Draw' : game.result ? `${game.result === 'white' ? 'White' : 'Black'} won` : 'Game in progress';

    return (
        <div className="flex flex-col items-center gap-4 p-3">
            <div className="text-center">
                <h1 className="text-2xl font-black text-white">{mode}: {result}</h1>
                <p className="text-sm text-[#989693]">{moveCount(game.moves.length)}. Use the buttons or the arrow keys to replay it.</p>
            </div>
            <div className="flex gap-2 items-stretch">
            {cur !== undefined && (
                <div className="w-5 rounded overflow-hidden border border-[#262421] bg-[#262421] flex flex-col" role="img" aria-label={`Engine evaluation ${pawns(cur)} pawns for White`} title={`Stockfish: ${pawns(cur)}`}>
                    <div className="bg-[#403d39]" style={{ height: `${100 - share(cur)}%` }} />
                    <div className="bg-[#f5f5f0] flex-1" />
                </div>
            )}
            <div role="img" aria-label={`Board after move ${idx}`} className="grid grid-cols-8 w-[min(calc(100vw-3.5rem),32rem)] aspect-square border-4 border-[#262421] rounded">
                {step.board.flatMap((row, r) => row.map((p, c) => (
                    <div key={`${r}-${c}`} className={`aspect-square flex items-center justify-center ${hl(r, c) ? ((r + c) % 2 ? 'bg-[#aaa23a]' : 'bg-[#cdd26a]') : (r + c) % 2 ? 'bg-[#769656]' : 'bg-[#eeeed2]'}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p && <img src={`/pieces/${FILE[p.player]}-${p.type}.svg`} alt={`${p.player} ${p.type}`} width={45} height={45} className="w-[88%] h-[88%]" draggable={false} />}
                    </div>
                )))}
            </div>
            </div>
            <div className="flex items-center gap-2">
                <button className={nav} onClick={() => setAt(0)} disabled={idx === 0} aria-label="First position"><ChevronsLeft className="w-4 h-4" /></button>
                <button className={nav} onClick={() => setAt(idx - 1)} disabled={idx === 0} aria-label="Previous move"><ChevronLeft className="w-4 h-4" /></button>
                <span className="min-w-28 text-center font-mono text-sm text-gray-200">{rec ? `${Math.ceil(idx / 2)}. ${notation(rec, step)}` : 'Start'}</span>
                <button className={nav} onClick={() => setAt(idx + 1)} disabled={idx === game.moves.length} aria-label="Next move"><ChevronRight className="w-4 h-4" /></button>
                <button className={nav} onClick={() => setAt(total)} disabled={idx === game.moves.length} aria-label="Final position"><ChevronsRight className="w-4 h-4" /></button>
            </div>
            <div className="w-[min(calc(100vw-1.5rem),32rem)] space-y-3">
                {!ana && (
                    <div className="text-center">
                        <button onClick={() => { setAnaErr(''); setAnaOn(true); }} disabled={anaOn || game.moves.length === 0} className="px-4 min-h-10 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743] disabled:opacity-60">
                            {anaOn ? 'Starting Stockfish…' : 'Analyze with Stockfish'}
                        </button>
                        {anaErr && <p role="alert" className="text-sm text-[#fa7369] mt-2">{anaErr}</p>}
                    </div>
                )}
                {ana && (
                    <section aria-label="Stockfish analysis" className="bg-[#262421] border border-[#403d39] rounded-lg p-3 space-y-2">
                        <div className="flex justify-between text-xs text-[#989693]">
                            <span>{ana.state === 'running' ? `Analysing… ${evals.length} of ${ana.total}` : 'Stockfish evaluation (White ahead = up)'}</span>
                            {cur !== undefined && <span className="font-bold text-white">{pawns(cur)}</span>}
                        </div>
                        <EvalGraph evals={evals} idx={idx} onPick={setAt} />
                        {ana.truncated && <p className="text-xs text-[#989693]">Only the first {ana.total - 1} turns were analysed.</p>}
                        {ana.state === 'error' && <p role="alert" className="text-sm text-[#fa7369]">{anaErr || 'The analysis stopped early.'}</p>}
                        {ana.state === 'done' && (
                            <div>
                                <h2 className="text-sm font-bold text-white mb-1">{game.variant === 'dice' ? 'Biggest swings' : 'Mistakes and blunders'}</h2>
                                {flags.length === 0 ? <p className="text-sm text-[#989693]">No big swings found.</p> : (
                                    <ul className="text-sm space-y-1">{flags.slice(0, 8).map(f => (
                                        <li key={f.i}><button onClick={() => setAt(f.i)} className="text-left w-full hover:bg-[#3d3b39] rounded px-2 py-1">
                                            <span className="font-mono">{Math.ceil(f.i / 2)}{game.moves[f.i - 1].c === 'white' ? '.' : '...'} {notation(game.moves[f.i - 1], steps[f.i])}</span>
                                            <span className={f.loss >= 300 || game.variant === 'dice' ? 'text-[#fa7369]' : 'text-[#f7c631]'}> {game.variant === 'dice' ? 'swing' : f.loss >= 300 ? 'blunder' : 'mistake'} {pawns(-f.loss)}</span>
                                        </button></li>
                                    ))}</ul>
                                )}
                                {game.variant === 'dice' && <p className="text-xs text-[#75726f] mt-2">Stockfish scores each position as normal chess and does not know which dice you rolled, so a swing is not always a mistake: you may have had no better piece to move.</p>}
                            </div>
                        )}
                    </section>
                )}
            </div>
            <Link href="/" className="dc-btn">Play your own game</Link>
        </div>
    );
}

/** Moves that lost at least 1 pawn for the player who made them, worst first. Positions already decided (above 15 pawns) are ignored. */
function useFlags(game: Shared | null | undefined, evals: number[]) {
    return useMemo(() => {
        if (!game) return [];
        const out: { i: number; loss: number }[] = [];
        for (let i = 1; i < evals.length; i++) {
            const m = game.moves[i - 1];
            if (m.sk) continue;
            const sign = m.c === 'white' ? 1 : -1;
            if (Math.abs(evals[i - 1]) >= 1500 && Math.abs(evals[i]) >= 1500) continue;
            const loss = -(evals[i] - evals[i - 1]) * sign;
            if (loss >= 100) out.push({ i, loss });
        }
        return out.sort((a, b) => b.loss - a.loss);
    }, [game, evals]);
}

/** Line chart of the evaluation over the game. Click to jump to a position. */
function EvalGraph({ evals, idx, onPick }: { evals: number[]; idx: number; onPick: (i: number) => void }) {
    if (evals.length < 2) return <div className="h-20" />;
    const W = 300, H = 80, x = (i: number) => (i / (evals.length - 1)) * W, y = (v: number) => H / 2 - (Math.max(-CAP, Math.min(CAP, v)) / CAP) * (H / 2 - 4);
    const d = evals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 cursor-pointer" preserveAspectRatio="none" role="img" aria-label="Evaluation graph"
            onClick={e => { const r = e.currentTarget.getBoundingClientRect(); onPick(Math.round(((e.clientX - r.left) / r.width) * (evals.length - 1))); }}>
            <rect width={W} height={H} fill="#312e2b" />
            <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#5b5855" strokeDasharray="3 3" />
            <path d={`${d} L${W} ${H / 2} L0 ${H / 2} Z`} fill="#eeeed2" fillOpacity="0.12" />
            <path d={d} fill="none" stroke="#81b64c" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
            {idx < evals.length && <line x1={x(idx)} x2={x(idx)} y1="0" y2={H} stroke="#f7c631" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        </svg>
    );
}
