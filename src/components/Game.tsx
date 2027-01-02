'use client';

import React, { useEffect } from 'react';
import { Board } from '@/components/Board';
import { DiceDock, WinnerModal } from '@/components/Dice';
import { MoveList } from '@/components/MoveList';
import { PlayerBar } from '@/components/ClockBar';
import { GameSetup } from '@/components/GameSetup';
import { timePreset } from '@/lib/constants';
import { OnlinePanel } from '@/components/OnlinePanel';
import { useGameStore } from '@/store/useGameStore';
import { RotateCcw } from 'lucide-react';
import { ReactionBubble } from '@/components/Reactions';
import { useSoundEffects } from '@/hooks/useSoundEffects';

/** `lobby` = show the mode buttons beside the board (the embed build). The home page has its own home screen and passes false. */
export function Game({ lobby = true }: { lobby?: boolean }) {
    const { resetGame, mode, variant, timeId, myColor, clock, tickClock, stepView, setView, spectating } = useGameStore();
    useSoundEffects();
    // Local hot-seat games count the clock down here; online games are timed by the server.
    const localRunning = mode === 'local' && !!clock?.active;
    useEffect(() => {
        if (!localRunning) return;
        const id = setInterval(tickClock, 200);
        return () => clearInterval(id);
    }, [localRunning, tickClock]);
    // Arrow keys browse the move history; Home/End jump to the start / the live position.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
            if (e.key === 'ArrowLeft') { e.preventDefault(); stepView(-1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); stepView(1); }
            else if (e.key === 'Home') { e.preventDefault(); setView(0); }
            else if (e.key === 'End') { e.preventDefault(); setView(null); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [stepView, setView]);
    const topColor = mode === 'online' && myColor === 'black' ? 'white' : 'black';
    const bottomColor = topColor === 'white' ? 'black' : 'white';

    return (
        <main id="main" className="min-h-[calc(100vh-56px)] bg-[#312e2b] flex flex-col items-center justify-start lg:justify-center p-3 sm:p-4 pb-56 sm:pb-56 font-sans text-[#c3c0bb]">

            <div className="dc-grid max-w-7xl w-full grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 lg:gap-8 items-start">

                {/* Left Column: Board */}
                <div className="dc-boardcol flex flex-col items-center justify-center lg:min-h-[600px]">
                    <div className="flex flex-col gap-2 w-full items-center">
                        <div className="dc-bar relative w-[min(calc(100vw-1.5rem),calc(var(--dc-sq,5rem)*8+8px))]"><PlayerBar color={topColor} /><ReactionBubble color={topColor} /></div>
                        <Board />
                        <div className="dc-bar relative w-[min(calc(100vw-1.5rem),calc(var(--dc-sq,5rem)*8+8px))]"><PlayerBar color={bottomColor} /><ReactionBubble color={bottomColor} /></div>
                    </div>
                </div>

                {/* Right Column: Sidebar/Controls */}
                <div className="dc-side flex flex-col gap-6 w-full max-w-md mx-auto lg:mx-0 bg-[#262421] rounded-lg lg:min-h-[600px]">

                    {/* Sidebar Header */}
                    <div className="dc-title p-6 border-b border-[#3d3b39] flex items-center justify-center">
                        <div className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
                            <span className="text-[#81b64c]">Dice</span>Chess
                        </div>
                    </div>

                    {/* Game Controls */}
                    <div className="dc-controls flex-1 p-6 flex flex-col gap-6">
                        {mode === 'local' && <GameSetup />}
                        {/* High in the column: at the bottom it starts out behind the dice dock. */}
                        {mode === 'local' && (
                            <button
                                onClick={resetGame}
                                className="w-full flex items-center justify-center gap-2 text-[#c3c0bb] hover:text-white bg-[#312e2b] border border-[#403d39] hover:bg-[#3d3b39] py-3 rounded-lg transition-colors"
                            >
                                <RotateCcw className="w-4 h-4" />
                                <span className="font-medium">Reset Board</span>
                            </button>
                        )}
                        <OnlinePanel lobby={lobby} />

                        <MoveList />

                        <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39]">
                            <h2 className="text-white font-bold mb-2 text-sm uppercase tracking-wider">Rules</h2>
                            <ul className="space-y-2 text-sm text-[#989693]">
                                {variant === 'chess' ? (
                                    <>
                                        <li>• Standard moves, but check is not enforced: you may ignore a check.</li>
                                        <li>• Capture the king to win; no moves left is a draw.</li>
                                        <li>• Castling, en passant and promotion are on.</li>
                                    </>
                                ) : (
                                    <>
                                        <li>• Roll 3 dice to unlock pieces.</li>
                                        <li>• Move matching pieces only.</li>
                                        <li>• Capture the King to win immediately.</li>
                                    </>
                                )}
                            </ul>
                        </div>
                    </div>

                </div>
            </div>
        {!spectating && <DiceDock />}
            <WinnerModal />
        </main>
    );
}
