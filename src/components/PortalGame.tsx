'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Board } from '@/components/Board';
import { DiceDock, WinnerModal } from '@/components/Dice';
import { MoveList } from '@/components/MoveList';
import { PlayerBar } from '@/components/ClockBar';
import { GameSetup } from '@/components/GameSetup';
import { OnlinePanel } from '@/components/OnlinePanel';
import { ReactionBubble } from '@/components/Reactions';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useGameStore } from '@/store/useGameStore';
import { setAdMuted } from '@/lib/sound';
import { commercialBreak, gameplayStart, gameplayStop, happytime, initPortal, loadingFinished, onAdMute, portalRoom } from '@/lib/portal';

type Action = (...a: never[]) => unknown;
let wrapped = false;
/** Ask for an ad break before each new game: Poki and CrazyGames decide whether one plays. */
function wrapNewGameActions() {
    if (wrapped) return;
    wrapped = true;
    const s = useGameStore.getState() as unknown as Record<string, Action>;
    const patch: Record<string, Action> = {};
    for (const k of ['resetGame', 'createOnline', 'createDaily', 'requestRematch']) {
        const orig = s[k];
        if (typeof orig !== 'function') continue;
        patch[k] = ((...a: never[]) => { void commercialBreak().then(() => orig(...a)); }) as Action;
    }
    useGameStore.setState(patch as never);
}

/** Tells the portal when play starts and stops, mutes during ads, and shares the room for portal invites. */
function usePortalEvents() {
    const { status, winner, mode, myColor, botLevel, room, opponentConnected, spectating } = useGameStore();
    useEffect(() => { onAdMute(setAdMuted); }, []);
    // Play starts on the player's first input of a game, and stops when the game ends.
    useEffect(() => {
        if (status === 'gameover') { gameplayStop(); return; }
        // Only input on the board or the dice dock counts: menu clicks (pick a level, new game) are not play.
        const start = (e: Event) => {
            const t = e.target as Element | null;
            if (e.type === 'pointerdown' && !t?.closest?.('.grid.grid-cols-8, .portal-dock')) return;
            if (useGameStore.getState().status !== 'gameover') gameplayStart();
        };
        window.addEventListener('pointerdown', start, true);
        window.addEventListener('keydown', start, true);
        return () => { window.removeEventListener('pointerdown', start, true); window.removeEventListener('keydown', start, true); };
    }, [status]);
    // A win against the computer is a happy moment (once, when the game ends: a rematch swaps colours).
    const wasOver = useRef(false);
    useEffect(() => {
        const over = status === 'gameover';
        if (over && !wasOver.current && winner && mode === 'online' && botLevel && winner === myColor) happytime();
        wasOver.current = over;
    }, [status, winner, mode, botLevel, myColor]);
    // Short delay: a game vs the computer gets its room before the server says the opponent is the bot.
    useEffect(() => {
        if (spectating) return;
        const id = setTimeout(() => portalRoom(mode === 'online' && room && !botLevel ? room : null, !opponentConnected), 1500);
        return () => clearTimeout(id);
    }, [mode, room, botLevel, opponentConnected, spectating]);
    // Keep the portal page still: space and arrow keys must not scroll it.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
}

function PortalBoard() {
    const { resetGame, mode, myColor, spectating } = useGameStore();
    useSoundEffects();
    usePortalEvents();
    const topColor = mode === 'online' && myColor === 'black' ? 'white' : 'black';
    const bottomColor = topColor === 'white' ? 'black' : 'white';
    return (
        <main id="main" className="portal-root bg-[#312e2b] font-sans text-[#c3c0bb]">
            <section className="portal-board-col">
                <div className="portal-bar"><PlayerBar color={topColor} /><ReactionBubble color={topColor} /></div>
                <Board />
                <div className="portal-bar"><PlayerBar color={bottomColor} /><ReactionBubble color={bottomColor} /></div>
            </section>
            <aside className="portal-side bg-[#262421]">
                <div className="portal-scroll p-3 flex flex-col gap-3">
                    <div className="text-xl font-black text-white tracking-tight text-center"><span className="text-[#81b64c]">Dice</span>Chess</div>
                    {/* Play vs Stockfish comes first: most portal players arrive alone. */}
                    <OnlinePanel />
                    {mode === 'local' && <GameSetup />}
                    <MoveList />
                    {mode === 'local' && (
                        <button onClick={resetGame} className="w-full flex items-center justify-center gap-2 text-[#989693] hover:text-white hover:bg-[#3d3b39] py-2 rounded transition-colors">
                            <RotateCcw className="w-4 h-4" /><span className="font-medium">Reset Board</span>
                        </button>
                    )}
                </div>
                {!spectating && <div className="portal-dock"><DiceDock /></div>}
            </aside>
            <WinnerModal />
        </main>
    );
}

/** Game-only screen for Poki and CrazyGames: no site navigation, no links out, fits a 16:9 frame and phones. */
export function PortalGame() {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let live = true;
        void initPortal().then(() => { if (!live) return; wrapNewGameActions(); setReady(true); });
        return () => { live = false; };
    }, []);
    useEffect(() => { if (ready) requestAnimationFrame(() => loadingFinished()); }, [ready]);
    if (!ready) {
        return (
            <main className="portal-root bg-[#312e2b] items-center justify-center">
                <div className="text-3xl font-black text-white tracking-tight"><span className="text-[#81b64c]">Dice</span>Chess</div>
            </main>
        );
    }
    return <PortalBoard />;
}
