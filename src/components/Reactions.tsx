'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { PHRASES, QUICK, REACTIONS, isPhrase } from '../lib/reactions';
import { isMuted, setMuted, subscribeMuted } from '../lib/sound';

/** Speaker toggle. Remembered between visits. */
export const MuteButton: React.FC = () => {
    const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
    return (
        <button onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={muted ? 'Turn sound on' : 'Mute sound'} title={muted ? 'Sound off' : 'Sound on'}
            className="text-gray-200 w-9 min-h-9 flex items-center justify-center rounded-md border border-[#403d39] hover:bg-[#3d3b39]">
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
    );
};

/** Preset emoji reactions for online games against a person. */
export const ReactionPicker: React.FC = () => {
    const { mode, botLevel, opponentConnected, status, sendReaction } = useGameStore();
    const [open, setOpen] = useState(false);
    if (mode !== 'online' || botLevel || !opponentConnected) return null;
    return (
        <div className="relative">
            <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Send a reaction or quick phrase" title="Reactions and quick phrases"
                className="text-base w-9 min-h-9 rounded-md border border-[#403d39] hover:bg-[#3d3b39]">😀</button>
            {open && (
                <div role="menu" className="absolute bottom-full right-0 mb-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-lg bg-[#262421] border border-[#403d39] p-1.5 shadow-lg z-50" data-s={status}>
                    <div className="flex flex-wrap gap-1">
                        {REACTIONS.map((e, n) => (
                            <button key={e} role="menuitem" onClick={() => { sendReaction(n); setOpen(false); }}
                                className="w-10 h-10 text-xl rounded hover:bg-[#3d3b39]" aria-label={`React ${e}`}>{e}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5 pt-1.5 border-t border-[#403d39]">
                        {PHRASES.map((p, i) => (
                            <button key={p} role="menuitem" onClick={() => { sendReaction(REACTIONS.length + i); setOpen(false); }}
                                className="px-2.5 min-h-9 text-sm text-gray-100 rounded border border-[#403d39] hover:bg-[#3d3b39]">{p}</button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

/** Floating emoji above the board, next to whoever sent it. */
export const ReactionBubble: React.FC<{ color: 'white' | 'black' }> = ({ color }) => {
    const reaction = useGameStore(s => s.reaction);
    if (!reaction || reaction.from !== color) return null;
    const phrase = isPhrase(reaction.n);
    return <span key={reaction.id} aria-live="polite" className={`reaction-pop absolute right-2 -top-1 pointer-events-none select-none z-20 ${phrase ? 'text-sm font-semibold text-white bg-[#4a7a24] rounded-full px-3 py-1 shadow' : 'text-3xl'}`}>{QUICK[reaction.n]}</span>;
};
