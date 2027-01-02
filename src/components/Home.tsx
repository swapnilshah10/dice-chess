'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bot, Check, CalendarDays, Monitor, Users } from 'lucide-react';
import { Game } from '@/components/Game';
import { useGameStore } from '@/store/useGameStore';
import { INITIAL_BOARD, TIME_PRESETS } from '@/lib/constants';
import * as net from '@/lib/online';
import type { BotLevel } from '@/lib/protocol';
import { DailyStreak, StatsBar } from '@/components/Stats';
import { suggested, useBeaten } from '@/lib/ladder';
import type { Variant } from '@/types';

const primary = 'w-full min-h-12 px-4 py-2.5 rounded-lg font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e] transition-colors';
const secondary = 'w-full min-h-12 px-4 py-2.5 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743] transition-colors';
/** A new match waiting for the player to press OK on the how-to-play popup. */
type Ask = { variant: Variant; byCode?: boolean; start: () => void };

// The how-to-play popup is shown once a day (player's local date). Without storage it is simply shown every time.
const SEEN_KEY = 'dicechess:howto-seen';
const seenToday = () => { try { return localStorage.getItem(SEEN_KEY) === new Date().toDateString(); } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, new Date().toDateString()); } catch { /* private mode */ } };

const card = 'bg-[#262421] border border-[#403d39] rounded-xl p-4 sm:p-5';
const heading = 'text-lg font-extrabold text-white mb-3';
const TABS = [['computer', 'Computer', Bot], ['friend', 'Friend', Users], ['screen', 'Same screen', Monitor]] as const;

const LEVELS: [BotLevel, string][] = [['beginner', 'First game? Start here'], ['easy', 'Know the rules? Go here'], ['normal', 'A fair fight'], ['hard', 'For strong chess players']];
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
        if (!window.history.state?.dcPlay) {
            window.history.scrollRestoration = 'manual'; // on the home entry, so going back does not bring its old scroll position
            window.history.pushState({ dcPlay: true }, '', window.location.href);
        }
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

    // Back on the home screen: show it from the top, not at the board's scroll position (the sticky header would cover the headline).
    const wasPlaying = useRef(false);
    useEffect(() => {
        if (wasPlaying.current && !playing) {
            window.scrollTo({ top: 0, behavior: 'instant' });
            window.history.scrollRestoration = 'auto';
        }
        wasPlaying.current = playing;
    }, [playing]);

    // Ask with the popup first, unless it was already accepted today.
    const askFirst = useCallback((a: Ask) => { if (seenToday()) a.start(); else setAsk(a); }, []);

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
        else if (daily) askFirst({ variant: 'dice', start: play(s.createDaily) });
        else if (room) {
            // A saved seat means this is a reload of a running game, not a new match: no popup.
            if (s.mode === 'online' && s.room === room) setPlaying(true);
            else if (net.loadSession(room)) play(() => s.joinOnline(room))();
            else askFirst({ variant: 'dice', byCode: true, start: play(() => s.joinOnline(room)) });
        }
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [askFirst]);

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
                    <StartError />
                </div>
            )}
            <div hidden={playing}>
                {nav}
                <div className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pt-2 sm:pt-4 pb-10">
                    <div className="max-w-5xl mx-auto">
                        {title}
                        <Lobby begin={(a: Ask) => askFirst({ ...a, start: () => { a.start(); open(); } })} open={open} />
                    </div>
                </div>
                {children}
            </div>
            {ask && (
                <HowToDialog
                    ask={ask}
                    onOk={() => { markSeen(); setAsk(null); ask.start(); }}
                    onCancel={() => { setAsk(null); if (window.location.search) window.history.replaceState(null, '', window.location.pathname); }}
                />
            )}
        </>
    );
}

/** A game that could not start (refused, full or gone): say so in the middle of the screen, not only below the board. */
function StartError() {
    const { mode, room, myColor, spectating, netError, netBusy, retryOnline, leaveOnline } = useGameStore();
    if (mode !== 'online' || room && myColor || spectating || !netError) return null;
    return (
        <div className="fixed inset-x-0 top-0 h-dvh z-50 bg-black/80 flex items-center justify-center p-4 font-sans" role="alertdialog" aria-modal="true" aria-labelledby="starterr-title" aria-describedby="starterr-text">
            <div className="bg-[#262421] border border-[#403d39] rounded-xl p-5 max-w-sm w-full text-center text-[#e3e0db]">
                <h2 id="starterr-title" className="text-2xl font-black text-white mb-2">Game not started</h2>
                <p id="starterr-text" className="text-[#fa7369] font-bold">{netError}</p>
                {netBusy && <p className="text-sm mt-2">{net.startHint(netError)}</p>}
                {netBusy && <button autoFocus onClick={retryOnline} className={`${primary} mt-4`}>Try again</button>}
                <button onClick={leaveOnline} className={`${secondary} mt-2`}>Back to home</button>
            </div>
        </div>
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
        <div className="fixed inset-x-0 top-0 h-dvh z-50 bg-black/80 flex items-center justify-center p-4 font-sans" role="dialog" aria-modal="true" aria-labelledby="howto-title">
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
function Setup({ locked, clock }: { locked: boolean; clock: boolean }) {
    const { variant, timeId, mode, setVariant, setTimeId, leaveOnline } = useGameStore();
    // A finished or refused online game is closed first: setup only applies to a new game.
    const change = (apply: () => void) => { if (mode === 'online') leaveOnline(); apply(); };
    return (
        <div className="mb-3">
            <div className={`grid gap-2 ${clock ? 'grid-cols-2' : ''}`}>
                <label className="text-sm font-bold text-[#c3c0bb]">Game
                    <select value={variant} disabled={locked} onChange={e => change(() => setVariant(e.target.value as Variant))} className={`${select} mt-1`}>
                        <option value="dice">Dice Chess</option>
                        <option value="chess">Normal chess</option>
                    </select>
                </label>
                {clock && (
                    <label className="text-sm font-bold text-[#c3c0bb]">Clock
                        <select value={timeId} disabled={locked} onChange={e => change(() => setTimeId(e.target.value))} className={`${select} mt-1`}>
                            {TIME_PRESETS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                    </label>
                )}
            </div>
            {locked && <p className="text-sm mt-2">To change these, <button onClick={leaveOnline} className="underline text-[#a3d16a]">leave your current game</button>.</p>}
        </div>
    );
}

function Lobby({ begin, open }: { begin: (a: Ask) => void; open: () => void }) {
    const { variant, mode, room, spectating, status, moves, createOnline, createDaily, joinOnline, leaveOnline, resetGame } = useGameStore();
    const [code, setCode] = useState('');
    const [tab, setTab] = useState<(typeof TABS)[number][0]>('computer');
    const online = mode === 'online';
    const inProgress = status !== 'gameover' && (online ? !!room || spectating : moves.length > 0);
    const main = inProgress ? secondary : primary;
    const beaten = useBeaten(variant);
    const next = suggested(beaten);

    return (
        <div className="mt-2 sm:mt-4 grid gap-4 lg:gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] items-start">
            <BoardPreview />
            <div className="min-w-0 grid gap-4">
                <div className="flex items-center gap-3 max-lg:order-1">
                    <div className="flex gap-1.5 shrink-0" aria-hidden>
                        {['knight', 'pawn', 'queen'].map(p => (
                            <span key={p} className="w-11 h-11 rounded-md bg-[#eeeed2] flex items-center justify-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`/pieces/w-${p}.svg`} alt="" width={36} height={36} />
                            </span>
                        ))}
                    </div>
                    <p className="text-sm text-[#e3e0db]">
                        Dice pick your piece: roll <b className="text-white">knight, pawn, queen</b>, move one of those. Capture the king to win.{' '}
                        <Link href="/how-to-play" prefetch={false} className="text-[#a3d16a] underline whitespace-nowrap">How to play</Link>
                    </p>
                </div>

                {inProgress && <button onClick={open} className={primary}>Resume your game</button>}

                <section id="play-computer" className={`${card} max-sm:!p-3 scroll-mt-20`} aria-label="New game">
                    <div role="group" aria-label="Opponent" className="grid grid-cols-3 gap-1 p-1 mb-3 sm:mb-4 rounded-lg bg-[#1f1e1b]">
                        {TABS.map(([id, label, Icon]) => (
                            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}
                                className={`flex flex-col items-center justify-center gap-1 min-h-12 sm:min-h-14 rounded-md text-sm font-bold transition-colors ${tab === id ? 'bg-[#403d39] text-white' : 'text-[#a9a6a1] hover:text-white'}`}>
                                <Icon className="w-5 h-5" aria-hidden />{label}
                            </button>
                        ))}
                    </div>
                    <h2 className={heading}>{tab === 'computer' ? 'Play vs Stockfish' : tab === 'friend' ? 'Play a friend online' : 'Two players, one screen'}</h2>
                    <Setup locked={online && inProgress} clock={tab !== 'computer'} />
                    {tab === 'computer' && (
                        <div className="grid gap-2">
                            <StatsBar />
                            <p className="text-sm">You against the computer. You play White.</p>
                            {LEVELS.map(([level, hint]) => (
                                <button key={level} onClick={() => begin({ variant, start: () => createOnline(level) })} className={`${level === next ? main : secondary} flex items-center justify-between gap-3 text-left`}>
                                    <span className="capitalize text-lg">{level}</span>
                                    <span className="text-sm font-medium text-right">{beaten.includes(level) ? <span className="inline-flex items-center gap-1 text-[#a3d16a]"><Check className="w-4 h-4" aria-hidden />Beaten</span> : level === next && beaten.length ? 'Your next level' : hint}</span>
                                </button>
                            ))}
                        </div>
                    )}
                    {tab === 'friend' && (
                        <div className="grid gap-2">
                            <button onClick={() => begin({ variant, start: () => createOnline() })} className={main}>Invite a friend online</button>
                            <p className="text-sm mt-2">Got a code from a friend?</p>
                            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (code.trim()) begin({ variant: 'dice', byCode: true, start: () => joinOnline(code.trim().toUpperCase()) }); }}>
                                <input
                                    value={code} onChange={e => setCode(e.target.value)} placeholder="Game code" maxLength={8} aria-label="Game code"
                                    className="flex-1 min-w-0 min-h-12 bg-[#312e2b] border border-[#5a5753] rounded-lg px-3 text-white uppercase placeholder:normal-case outline-none focus:border-[#81b64c]"
                                />
                                <button type="submit" className="min-h-12 px-5 rounded-lg bg-[#403d39] text-white hover:bg-[#4a4743] font-bold">Join</button>
                            </form>
                        </div>
                    )}
                    {tab === 'screen' && (
                        <div className="grid gap-2">
                            <p className="text-sm">Take turns on this device.</p>
                            <button onClick={() => begin({ variant, start: () => { if (online) leaveOnline(); resetGame(); } })} className={main}>Two players on this screen</button>
                        </div>
                    )}
                </section>

                <section className={`${card} flex items-center gap-3 max-lg:order-2`} aria-labelledby="h-daily">
                    <CalendarDays className="w-8 h-8 shrink-0 text-[#f7c631]" aria-hidden />
                    <div className="flex-1 min-w-0">
                        <h2 id="h-daily" className="font-extrabold text-white">Daily challenge</h2>
                        <p className="text-sm">Same dice for everyone today.{' '}
                            <Link href="/daily" prefetch={false} className="text-[#a3d16a] underline whitespace-nowrap">Rankings</Link>
                        </p>
                        <DailyStreak />
                    </div>
                    <button onClick={() => begin({ variant: 'dice', start: createDaily })} className="shrink-0 min-h-12 px-5 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743]">Play</button>
                </section>

                <nav aria-label="Learn and compete" className="max-lg:order-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {MORE.map(([href, name]) => <Link key={href} href={href} prefetch={false} className="inline-flex items-center min-h-11 text-[#c3c0bb] hover:text-white underline underline-offset-4">{name}</Link>)}
                </nav>
            </div>
        </div>
    );
}

/** Desktop only: the opening position, with the pieces a "knight, pawn, queen" roll lets White move. */
function BoardPreview() {
    return (
        <div className="hidden lg:grid grid-cols-8 w-full max-w-[34rem] justify-self-center rounded-md overflow-hidden shadow-2xl" role="img" aria-label="Dice Chess board at the start of a game, with the pieces the dice allow highlighted">
            {INITIAL_BOARD.map((row, r) => row.map((piece, c) => (
                <div key={`${r}-${c}`} className={`aspect-square flex items-center justify-center ${(r + c) % 2 ? 'bg-[#769656]' : 'bg-[#eeeed2]'} ${piece?.player === 'white' && (piece.type === 'pawn' || piece.type === 'knight') ? 'shadow-[inset_0_0_0_3px_#f7c631]' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {piece && <img src={`/pieces/${piece.player[0]}-${piece.type}.svg`} alt="" width={64} height={64} className="w-[85%] h-[85%]" />}
                </div>
            )))}
        </div>
    );
}
