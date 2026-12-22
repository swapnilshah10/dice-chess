'use client';

import React from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { INITIAL_BOARD } from '../lib/constants';
import { notation, replay } from '../lib/history';
import { download, gifReplay, movesText, pgnText, shareUrl } from '../lib/exportGame';
import { isPortal } from '../lib/portal';

/** Played moves, clickable, with controls to step back to the very start and forward to the live position. */
export const MoveList: React.FC = () => {
    const { moves, viewIndex, variant, setView, stepView, winner, reason, status } = useGameStore();
    const [note, setNote] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const info = { variant, moves, winner, reason, over: status === 'gameover' };
    const flash = (t: string) => { setNote(t); setTimeout(() => setNote(''), 2200); };
    const copy = async () => { try { await navigator.clipboard.writeText(movesText(info, true)); flash('Moves copied'); } catch { flash('Copy blocked by the browser'); } };
    const share = async () => {
        const url = shareUrl(info);
        try {
            if (typeof navigator.share === 'function') { await navigator.share({ title: 'Dice Chess game', url }); return; }
            await navigator.clipboard.writeText(url); flash('Link copied');
        } catch (e) { if ((e as Error)?.name !== 'AbortError') flash('Copy blocked by the browser'); }
    };
    const savePgn = () => download(`dice-chess-${new Date().toISOString().slice(0, 10)}.pgn`, pgnText(info), 'application/x-chess-pgn');
    const saveGif = async () => {
        setBusy(true);
        try { download('dice-chess-replay.gif', (await gifReplay(info)) as BlobPart, 'image/gif'); } catch { flash('Could not build the GIF'); }
        setBusy(false);
    };
    const steps = React.useMemo(() => replay(variant, INITIAL_BOARD, moves), [variant, moves]);
    const cur = viewIndex ?? moves.length;
    const box = React.useRef<HTMLDivElement>(null);

    // Keep the current move in view inside the list (scrolls the list only, never the page).
    React.useEffect(() => {
        const el = box.current?.querySelector<HTMLElement>('[data-cur="true"]');
        const c = box.current;
        if (el && c) c.scrollTop = Math.max(0, el.offsetTop - c.clientHeight / 2);
    }, [cur, moves.length]);

    const rows: { n: number; w?: number; b?: number }[] = [];
    moves.forEach((_, i) => {
        if (i % 2 === 0) rows.push({ n: i / 2 + 1, w: i });
        else rows[rows.length - 1].b = i;
    });
    const cell = (i?: number) => {
        if (i === undefined) return <span />;
        const active = cur === i + 1;
        return (
            <button
                onClick={() => setView(i + 1)}
                data-cur={active}
                aria-current={active ? 'step' : undefined}
                className={clsx('text-left px-2 py-1 rounded font-mono text-sm whitespace-nowrap transition-colors',
                    active ? 'bg-[#4a7a24] text-white font-bold' : 'text-gray-200 hover:bg-[#3d3b39]')}
            >{notation(moves[i], steps[i + 1])}</button>
        );
    };
    const exp = 'px-3 min-h-9 rounded-md border border-[#403d39] font-bold text-gray-200 hover:bg-[#3d3b39] disabled:opacity-50';
    const nav = 'w-10 h-9 rounded-md bg-[#312e2b] border border-[#403d39] text-gray-200 flex items-center justify-center hover:bg-[#3d3b39] disabled:opacity-35 disabled:hover:bg-[#312e2b]';

    return (
        <section className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39]" aria-label="Move history">
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-white font-bold text-sm uppercase tracking-wider">Moves</h2>
                <span className="text-xs text-[#989693]">{moves.length ? `${cur} / ${moves.length}` : ''}</span>
            </div>
            <div ref={box} className="relative max-h-40 overflow-y-auto rounded bg-[#262421] border border-[#3d3b39]">
                {rows.length === 0 ? (
                    <p className="text-sm text-[#989693] p-3">No moves yet.</p>
                ) : (
                    <div className="grid grid-cols-[2.25rem_1fr_1fr] items-center py-1 px-1">
                        {rows.map(r => (
                            <React.Fragment key={r.n}>
                                <span className="text-xs text-[#75726f] text-right pr-2">{r.n}.</span>
                                {cell(r.w)}
                                {cell(r.b)}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </div>
            <div className="flex items-center justify-center gap-2 mt-2">
                <button className={nav} onClick={() => setView(0)} disabled={cur === 0} aria-label="First position"><ChevronsLeft className="w-4 h-4" /></button>
                <button className={nav} onClick={() => stepView(-1)} disabled={cur === 0} aria-label="Previous move"><ChevronLeft className="w-4 h-4" /></button>
                <button className={nav} onClick={() => stepView(1)} disabled={viewIndex === null} aria-label="Next move"><ChevronRight className="w-4 h-4" /></button>
                <button className={nav} onClick={() => setView(null)} disabled={viewIndex === null} aria-label="Back to the live position"><ChevronsRight className="w-4 h-4" /></button>
            </div>
            {moves.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                    {!isPortal && <button onClick={share} className={exp}>Share link</button>}
                    <button onClick={copy} className={exp}>Copy moves</button>
                    <button onClick={savePgn} className={exp}>PGN</button>
                    <button onClick={saveGif} disabled={busy} className={exp}>{busy ? 'Making GIF…' : 'GIF replay'}</button>
                    <span role="status" className="text-[#989693]">{note}</span>
                </div>
            )}
            {viewIndex !== null && (
                <button onClick={() => setView(null)} className="mt-2 w-full py-1.5 rounded-md text-sm font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">
                    Viewing move {viewIndex} of {moves.length}. Back to live
                </button>
            )}
        </section>
    );
};
