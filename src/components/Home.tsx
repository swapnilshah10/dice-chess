'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Game } from '@/components/Game';
import { useGameStore } from '@/store/useGameStore';
import { TIME_PRESETS, timePreset } from '@/lib/constants';
import * as net from '@/lib/online';
import type { BotLevel } from '@/lib/protocol';
import type { Variant } from '@/types';

const primary = 'w-full min-h-12 px-4 py-2.5 rounded-lg font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e] transition-colors';
const secondary = 'w-full min-h-12 px-4 py-2.5 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743] transition-colors';
/** A new match waiting for the player to press OK on the how-to-play popup. */
type Ask = { variant: Variant; byCode?: boolean; start: () => void };

const card = 'bg-[#262421] border border-[#403d39] rounded-xl p-4 sm:p-5';
const heading = 'text-lg font-extrabold text-white mb-3';

const LEVELS: [BotLevel, string][] = [['easy', 'New to Dice Chess? Start here'], ['normal', 'A fair fight'], ['hard', 'For strong chess players']];
const MORE = [['/how-to-play', 'How to play'], ['/rules', 'Rules'], ['/strategy', 'Strategy'], ['/leaderboard', 'Leaderboard'], ['/odds-calculator', 'Odds calculator']];

/**
 * "/" opens on the home screen; the board appears once a way to play is picked (or a room, watch or daily link is opened).
 * The home content stays in the DOM while playing (only hidden) so the page text is always there.
 */
export function HomeScreen({ nav, title, children }: { nav: React.ReactNode; title: React.ReactNode; children: React.ReactNode }) {
    const [playing, setPlaying] = useState(false);
    const mode = useGameStore(s => s.mode);
    const prevMode = useRef(mode);
    const justOpened = useRef(false);
    const linkHandled = useRef(false);
    const [ask, setAsk] = useState<Ask | null>(null);

    const open = useCallback(() => {
        justOpened.current = true;
        // One history entry for the board, so the browser's Back button returns to the home screen.
        if (!window.history.state?.dcPlay) window.history.pushState({ dcPlay: true }, '', window.location.href);
        setPlaying(true);
        window.scrollTo(0, 0);
    }, []);

    const goHome = useCallback(() => {
        if (window.history.state?.dcPlay) window.history.back();
        else { window.history.replaceState(null, '', window.location.pathname); setPlaying(false); }
    }, []);

    useEffect(() => {
        const onPop = () => { setPlaying(!!window.history.state?.dcPlay); };
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);

    // Invite, watch and daily links open the game straight away.
    useEffect(() => {
        if (linkHandled.current) return;
        linkHandled.current = true;
        const sp = new URLSearchParams(window.location.search);
        const watch = sp.get('watch'), room = sp.get('room')?.trim().toUpperCase(), daily = sp.get('daily');
        const s = useGameStore.getState();
        /* eslint-disable react-hooks/set-state-in-effect -- the URL and history only exist in the browser */
        if (!watch && !room && !daily) { if (window.history.state?.dcPlay) setPlaying(true); return; }
        const play = (start: () => void) => () => { setPlaying(true); start(); };
        if (watch) play(() => s.watchOnline(watch.trim().toLowerCase()))();
        else if (daily) setAsk({ variant: 'dice', start: play(s.createDaily) });
        else if (room) {
            // A saved seat means this is a reload of a running game, not a new match: no popup.
            if (s.mode === 'online' && s.room === room) setPlaying(true);
            else if (net.loadSession(room)) play(() => s.joinOnline(room))();
            else setAsk({ variant: 'dice', byCode: true, start: play(() => s.joinOnline(room)) });
        }
        /* eslint-enable react-hooks/set-state-in-effect */
    }, []);

    // Leaving an online game (Leave, Stop watching, Back after a refused join) returns to the home screen.
    useEffect(() => {
        const left = prevMode.current === 'online' && mode === 'local';
        prevMode.current = mode;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reacts to the store leaving an online game
        if (left && playing && !justOpened.current) goHome();
        justOpened.current = false;
    }, [mode, playing, goHome]);

    return (
        <>
            {playing && (
                <div className="dc-play bg-[#312e2b]">
                    <div className="flex items-center justify-between px-3 h-11 border-b border-[#3d3b39] font-sans">
                        <button onClick={goHome} className="flex items-center gap-1.5 min-h-11 pr-3 font-bold text-white hover:text-[#a3d16a]">
                            <ArrowLeft className="w-5 h-5" aria-hidden /> Home
                        </button>
                        <Link href="/how-to-play" prefetch={false} target="_blank" className="dc-navlink text-sm">How to play</Link>
                    </div>
                    <Game lobby={false} />
                </div>
            )}
            <div hidden={playing}>
                {nav}
                <div className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pt-4 pb-10">
                    <div className="max-w-5xl mx-auto">
                        {title}
                        <Lobby begin={(a: Ask) => setAsk({ ...a, start: () => { a.start(); open(); } })} open={open} />
                    </div>
                </div>
                {children}
            </div>
            {ask && (
                <HowToDialog
                    ask={ask}
                    onOk={() => { setAsk(null); ask.start(); }}
                    onCancel={() => { setAsk(null); if (window.location.search) window.history.replaceState(null, '', window.location.pathname); }}
                />
            )}
        </>
    );
}

/** Shown before every new match (not for a rematch or a resumed game). */
function HowToDialog({ ask, onOk, onCancel }: { ask: Ask; onOk: () => void; onCancel: () => void }) {
    const ok = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        ok.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onCancel]);
    return (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 font-sans" role="dialog" aria-modal="true" aria-labelledby="howto-title">
            <div className="bg-[#262421] border border-[#403d39] rounded-xl p-5 max-w-sm w-full max-h-full overflow-y-auto text-[#e3e0db]">
                <h2 id="howto-title" className="text-2xl font-black text-white mb-3">How to play</h2>
                <ol className="list-decimal pl-5 space-y-2">
                    {ask.variant === 'dice' ? (
                        <>
                            <li>Three dice roll on your turn. Each shows a piece.</li>
                            <li>Move <b className="text-white">one</b> of your pieces shown on the dice. It moves as in chess.</li>
                            <li>No legal move? Reroll (not in the daily challenge) or skip your turn.</li>
                            <li><b className="text-white">Capture the king</b> to win.</li>
                        </>
                    ) : (
                        <>
                            <li>Pieces move as in chess. There are no dice.</li>
                            <li>Check is not enforced, so watch your king.</li>
                            <li><b className="text-white">Capture the king</b> to win.</li>
                        </>
                    )}
                </ol>
                {ask.byCode && <p className="mt-3 text-sm text-[#b5b2ad]">If your friend picked Normal chess, there are no dice.</p>}
                <button ref={ok} onClick={onOk} className={`${primary} mt-4 text-lg`}>OK, play</button>
                <button onClick={onCancel} className="w-full min-h-11 mt-1 text-[#989693] hover:text-white">Cancel</button>
            </div>
        </div>
    );
}

const select = 'w-full min-h-12 rounded-lg bg-[#312e2b] border border-[#5a5753] px-3 text-base font-bold text-white outline-none focus:border-[#81b64c] disabled:opacity-50 cursor-pointer';

/** Game type and clock as two dropdowns. Applies to computer, friend and same-screen games, not the daily challenge. */
function Setup({ locked }: { locked: boolean }) {
    const { variant, timeId, mode, setVariant, setTimeId, leaveOnline } = useGameStore();
    // A finished or refused online game is closed first: setup only applies to a new game.
    const change = (apply: () => void) => { if (mode === 'online') leaveOnline(); apply(); };
    return (
        <div id="game-setup" className="scroll-mt-20 mb-3">
            <div className="grid grid-cols-2 gap-2">
                <label className="text-sm font-bold text-[#c3c0bb]">Game
                    <select value={variant} disabled={locked} onChange={e => change(() => setVariant(e.target.value as Variant))} className={`${select} mt-1`}>
                        <option value="dice">Dice Chess</option>
                        <option value="chess">Normal chess</option>
                    </select>
                </label>
                <label className="text-sm font-bold text-[#c3c0bb]">Clock
                    <select value={timeId} disabled={locked} onChange={e => change(() => setTimeId(e.target.value))} className={`${select} mt-1`}>
                        {TIME_PRESETS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                </label>
            </div>
            {locked && <p className="text-sm mt-2">To change these, <button onClick={leaveOnline} className="underline text-[#a3d16a]">leave your current game</button>.</p>}
        </div>
    );
}

function Lobby({ begin, open }: { begin: (a: Ask) => void; open: () => void }) {
    const { variant, timeId, mode, room, spectating, status, moves, createOnline, createDaily, joinOnline, leaveOnline, resetGame } = useGameStore();
    const [code, setCode] = useState('');
    const online = mode === 'online';
    const inProgress = status !== 'gameover' && (online ? !!room || spectating : moves.length > 0);
    const clock = timePreset(timeId).id === 'none' ? 'no clock' : timePreset(timeId).label;
    const main = inProgress ? secondary : primary;

    return (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr] items-start">
            <div className={`${card} lg:col-span-2 flex flex-wrap items-center gap-x-5 gap-y-3`}>
                <div className="flex gap-2" aria-hidden>
                    {['knight', 'pawn', 'queen'].map(p => (
                        <span key={p} className="w-14 h-14 rounded-lg bg-[#eeeed2] flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/pieces/w-${p}.svg`} alt="" width={44} height={44} />
                        </span>
                    ))}
                </div>
                <p className="flex-1 min-w-[15rem] text-[#e3e0db]">
                    Chess where dice pick your piece. Roll <b className="text-white">knight, pawn, queen</b> and you must move one of those. Capture the king to win.
                </p>
                <Link href="/how-to-play" prefetch={false} className="dc-btn dc-btn-ghost">How to play</Link>
            </div>

            {inProgress && (
                <div className={`${card} lg:col-span-2 !border-[#81b64c]`}>
                    <button onClick={open} className={primary}>Resume your game</button>
                </div>
            )}

            <section id="play-computer" className={`${card} scroll-mt-20`} aria-labelledby="h-computer">
                <h2 id="h-computer" className={heading}>Play vs Stockfish</h2>
                <p className="text-sm mb-3">
                    You against the computer. You play White.{' '}
                    <a href="#game-setup" className="text-[#a3d16a] underline">{variant === 'dice' ? 'Dice Chess' : 'Normal chess'}, {clock}</a>
                </p>
                <div className="grid gap-2">
                    {LEVELS.map(([level, hint], i) => (
                        <button key={level} onClick={() => begin({ variant, start: () => createOnline(level) })} className={`${i === 0 ? main : secondary} flex items-center justify-between gap-3 text-left`}>
                            <span className="capitalize text-lg">{level}</span>
                            <span className="text-sm font-medium">{hint}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className={card} aria-labelledby="h-person">
                <h2 id="h-person" className={heading}>Play with a person</h2>
                <Setup locked={online && inProgress} />
                <div className="grid gap-2">
                    <button onClick={() => begin({ variant, start: () => createOnline() })} className={secondary}>Invite a friend online</button>
                    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (code.trim()) begin({ variant: 'dice', byCode: true, start: () => joinOnline(code.trim().toUpperCase()) }); }}>
                        <input
                            value={code} onChange={e => setCode(e.target.value)} placeholder="Friend's game code" maxLength={8} aria-label="Game code"
                            className="flex-1 min-w-0 min-h-12 bg-[#312e2b] border border-[#5a5753] rounded-lg px-3 text-white uppercase placeholder:normal-case outline-none focus:border-[#81b64c]"
                        />
                        <button type="submit" className="min-h-12 px-5 rounded-lg bg-[#403d39] text-white hover:bg-[#4a4743] font-bold">Join</button>
                    </form>
                    <button onClick={() => begin({ variant, start: () => { if (online) leaveOnline(); resetGame(); } })} className={secondary}>Two players on this screen</button>
                </div>
            </section>

            <section className={card} aria-labelledby="h-daily">
                <h2 id="h-daily" className={heading}>Daily challenge</h2>
                <p className="text-sm mb-3">Beat the computer with the same dice as everyone else today. Fewer moves ranks higher.</p>
                <button onClick={() => begin({ variant: 'dice', start: createDaily })} className={secondary}>Play today&apos;s challenge</button>
                <Link href="/daily" prefetch={false} className="inline-block mt-2 py-1 text-sm text-[#a3d16a] underline">Today&apos;s rankings</Link>
            </section>

            <nav aria-label="Learn and compete" className="lg:col-span-2 flex flex-wrap gap-2">
                {MORE.map(([href, name]) => <Link key={href} href={href} prefetch={false} className="dc-btn dc-btn-ghost">{name}</Link>)}
            </nav>
        </div>
    );
}
