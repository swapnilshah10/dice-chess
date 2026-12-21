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

export function Game() {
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
        <main id="main" className="min-h-[calc(100vh-56px)] bg-[#312e2b] flex flex-col items-center justify-start lg:justify-center p-3 sm:p-4 pb-56 font-sans text-[#c3c0bb]">

            <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 lg:gap-8 items-start">

                {/* Phones: setup stays one tap away without pushing the board down */}
                {mode === 'local' && (
                    <details className="lg:hidden w-full bg-[#262421] border border-[#3d3b39] rounded-lg">
                        <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between text-sm font-bold text-[#c3c0bb]">
                            <span>Game setup: {variant === 'chess' ? 'Normal chess' : 'Dice Chess'} · {timePreset(timeId).id === 'none' ? 'no clock' : timePreset(timeId).label}</span>
                            <span aria-hidden className="text-[#989693]">▾</span>
                        </summary>
                        <div className="px-3 pb-3"><GameSetup /></div>
                    </details>
                )}

                {/* Left Column: Board */}
                <div className="flex flex-col items-center justify-center lg:min-h-[600px]">
                    <div className="flex flex-col gap-2 w-full items-center">
                        <div className="relative w-[min(calc(100vw-1.5rem),calc(5rem*8+8px))]"><PlayerBar color={topColor} /><ReactionBubble color={topColor} /></div>
                        <Board />
                        <div className="relative w-[min(calc(100vw-1.5rem),calc(5rem*8+8px))]"><PlayerBar color={bottomColor} /><ReactionBubble color={bottomColor} /></div>
                    </div>
                </div>

                {/* Right Column: Sidebar/Controls */}
                <div className="flex flex-col gap-6 w-full max-w-md mx-auto lg:mx-0 bg-[#262421] rounded-lg lg:min-h-[600px]">

                    {/* Sidebar Header */}
                    <div className="p-6 border-b border-[#3d3b39] flex items-center justify-center">
                        <div className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
                            <span className="text-[#81b64c]">Dice</span>Chess
                        </div>
                    </div>

                    {/* Game Controls */}
                    <div className="flex-1 p-6 flex flex-col gap-6">
                        {mode === 'local' && <div className="hidden lg:block"><GameSetup /></div>}
                        <OnlinePanel />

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

                    {/* Sidebar Footer */}
                    {mode === 'local' && (
                    <div className="p-4 border-t border-[#3d3b39]">
                        <button
                            onClick={resetGame}
                            className="w-full flex items-center justify-center gap-2 text-[#989693] hover:text-white hover:bg-[#3d3b39] py-3 rounded transition-colors"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span className="font-medium">Reset Board</span>
                        </button>
                    </div>
                    )}

                </div>
            </div>
        {!spectating && <DiceDock />}
            <WinnerModal />
        </main>
    );
}
