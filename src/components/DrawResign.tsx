'use client';

import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { MuteButton, ReactionPicker } from './Reactions';
import { InstallButton } from './Pwa';

const btn = 'text-sm font-bold px-3 min-h-9 rounded-md border disabled:opacity-35 transition-colors';

/** Dock header buttons: offer a draw and resign. Online, a draw needs the opponent to accept. */
export const DrawResignButtons: React.FC = () => {
    const { mode, myColor, status, draw, opponentConnected, offerDraw, cancelDraw, resign } = useGameStore();
    const online = mode === 'online';
    // Two taps instead of a blocking browser dialog: the first arms the button for 3 seconds, the second confirms.
    const [armed, setArmed] = React.useState<'draw' | 'resign' | null>(null);
    React.useEffect(() => {
        if (!armed) return;
        const id = setTimeout(() => setArmed(null), 3000);
        return () => clearTimeout(id);
    }, [armed]);
    if (status === 'gameover') return null;
    const tap = (what: 'draw' | 'resign') => {
        if (what === 'draw' && online) return offerDraw(); // online, the opponent's answer is the confirmation
        if (armed !== what) return setArmed(what);
        setArmed(null);
        if (what === 'draw') offerDraw(); else resign();
    };
    return (
        <>
            {online && draw && draw === myColor ? (
                <button onClick={cancelDraw} className={`${btn} text-[#989693] hover:text-white border-[#403d39]`}>Draw offered… Cancel</button>
            ) : (
                <button onClick={() => tap('draw')} disabled={online && (!opponentConnected || !!draw)}
                    title={online ? 'Offer your opponent a draw' : 'End the game as a draw'}
                    className={`${btn} ${armed === 'draw' ? 'bg-[#4a7a24] border-[#4a7a24] text-white' : 'text-gray-200 border-[#403d39] hover:bg-[#3d3b39] disabled:hover:bg-transparent'}`}>
                    {armed === 'draw' ? 'Both agree?' : 'Draw'}
                </button>
            )}
            <button onClick={() => tap('resign')} disabled={online && !opponentConnected}
                className={`${btn} ${armed === 'resign' ? 'bg-[#fa7369] border-[#fa7369] text-[#1f1d1b]' : 'text-[#fa7369] border-[#fa7369]/40 hover:bg-[#fa7369]/10'}`}>
                {armed === 'resign' ? 'Tap to resign' : 'Resign'}
            </button>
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
export const DockActions: React.FC = () => {
    const over = useGameStore(s => s.status === 'gameover');
    return (
        <div className="flex flex-wrap gap-2 justify-end items-center mt-2">
            <InstallButton /><MuteButton /><ReactionPicker /><DrawResignButtons />
            {over && <button onClick={() => window.dispatchEvent(new Event('dicechess:result'))} className={`${btn} bg-[#4a7a24] border-[#4a7a24] text-white`}>Game over: show result</button>}
        </div>
    );
};
