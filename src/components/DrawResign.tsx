'use client';

import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { MuteButton, ReactionPicker } from './Reactions';
import { InstallButton } from './Pwa';

const btn = 'text-xs font-bold px-2 py-1 rounded border disabled:opacity-35';

/** Dock header buttons: offer a draw and resign. Online, a draw needs the opponent to accept. */
export const DrawResignButtons: React.FC = () => {
    const { mode, myColor, status, draw, opponentConnected, offerDraw, cancelDraw, resign } = useGameStore();
    const online = mode === 'online';
    if (status === 'gameover') return null;
    const confirmDraw = () => { if (online || window.confirm('Both players agree to a draw?')) offerDraw(); };
    const confirmResign = () => { if (window.confirm('Resign this game?')) resign(); };
    return (
        <>
            {online && draw && draw === myColor ? (
                <button onClick={cancelDraw} className={`${btn} text-[#989693] hover:text-white border-[#403d39]`}>Draw offered… Cancel</button>
            ) : (
                <button onClick={confirmDraw} disabled={online && (!opponentConnected || !!draw)}
                    title={online ? 'Offer your opponent a draw' : 'End the game as a draw'}
                    className={`${btn} text-gray-200 border-[#403d39] hover:bg-[#3d3b39] disabled:hover:bg-transparent`}>Draw</button>
            )}
            <button onClick={confirmResign} disabled={online && !opponentConnected}
                className={`${btn} text-[#fa7369] border-[#fa7369]/40 hover:bg-[#fa7369]/10`}>Resign</button>
        </>
    );
};

/** Row shown to the opponent while a draw offer is open. */
export const DrawPrompt: React.FC = () => {
    const { mode, myColor, draw, status, answerDraw } = useGameStore();
    if (mode !== 'online' || !draw || draw === myColor || status === 'gameover') return null;
    return (
        <div role="alertdialog" aria-label="Draw offer" className="mb-2 rounded-lg bg-[#312e2b] border border-[#81b64c]/60 p-2">
            <p className="text-sm text-white font-bold text-center mb-2">Your opponent offers a draw</p>
            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => answerDraw(true)} className="h-10 rounded-lg font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">Accept</button>
                <button onClick={() => answerDraw(false)} className="h-10 rounded-lg font-bold bg-[#403d39] text-gray-200 hover:bg-[#4d4a46]">Decline</button>
            </div>
        </div>
    );
};

/** The action row at the bottom of every dock. */
export const DockActions: React.FC = () => (
    <div className="flex gap-2 justify-end items-center mt-1.5"><InstallButton /><MuteButton /><ReactionPicker /><DrawResignButtons /></div>
);
