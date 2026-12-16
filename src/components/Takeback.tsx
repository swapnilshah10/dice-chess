'use client';

import React from 'react';
import { Undo2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { takebackSteps } from '../lib/history';

const other = (p: 'white' | 'black') => (p === 'white' ? 'black' : 'white');

/** Small header button for the dock: ask for (online) or perform (hot-seat) a takeback. Shows the pending state. */
export const TakebackButton: React.FC = () => {
    const { mode, myColor, turn, moves, status, takeback, opponentConnected, requestTakeback, cancelTakeback } = useGameStore();
    const online = mode === 'online';
    if (status === 'gameover') return null;
    if (online && takeback && takeback === myColor) {
        return <button onClick={cancelTakeback} className="text-sm font-bold text-[#989693] hover:text-white px-3 min-h-9 rounded-md border border-[#403d39]">Asked… Cancel</button>;
    }
    const who = online ? myColor : other(turn);
    const can = !!who && takebackSteps(moves, who) > 0 && !(online && (!opponentConnected || !!takeback));
    return (
        <button
            onClick={requestTakeback}
            disabled={!can}
            className="flex items-center gap-1.5 text-sm font-bold text-gray-200 px-3 min-h-9 rounded-md border border-[#403d39] hover:bg-[#3d3b39] disabled:opacity-35 disabled:hover:bg-transparent"
            title={online ? 'Ask your opponent to let you take back your last move' : 'Undo the last move'}
        >
            <Undo2 className="w-4 h-4" /> Takeback
        </button>
    );
};

/** Row shown to the opponent while a takeback request is open: they must accept or decline. */
export const TakebackPrompt: React.FC = () => {
    const { mode, myColor, takeback, status, answerTakeback } = useGameStore();
    if (mode !== 'online' || !takeback || takeback === myColor || status === 'gameover') return null;
    return (
        <div role="alertdialog" aria-label="Takeback request" className="mb-2 rounded-lg bg-[#312e2b] border border-[#81b64c]/60 p-2">
            <p className="text-sm text-white font-bold text-center mb-2">Your opponent asks to take back their move</p>
            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => answerTakeback(true)} className="h-10 rounded-lg font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">Accept</button>
                <button onClick={() => answerTakeback(false)} className="h-10 rounded-lg font-bold bg-[#403d39] text-gray-200 hover:bg-[#4d4a46]">Decline</button>
            </div>
        </div>
    );
};
