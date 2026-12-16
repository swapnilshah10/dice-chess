'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bot, Copy, Check, Users, LogOut } from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import { timePreset } from '@/lib/constants';

export const OnlinePanel: React.FC = () => {
    const { variant, timeId, mode, room, myColor, connection, opponentConnected, netError, botLevel, createOnline, joinOnline, leaveOnline } = useGameStore();
    const [copied, setCopied] = useState(false);
    const [code, setCode] = useState('');
    const autoJoined = useRef(false);

    // Opening an invite link (?room=ABC123) joins that game straight away.
    useEffect(() => {
        if (autoJoined.current) return;
        autoJoined.current = true;
        const r = new URLSearchParams(window.location.search).get('room');
        if (r) joinOnline(r.trim().toUpperCase());
    }, [joinOnline]);

    const link = typeof window !== 'undefined' && room ? `${window.location.origin}/?room=${room}` : '';
    const copy = async () => {
        try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
    };

    if (mode === 'local') {
        return (
            <div className="space-y-3">
                <div id="play-computer" className="bg-[#312e2b] p-4 rounded-lg border-2 border-[#4a7a24] space-y-3 scroll-mt-20">
                    <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><Bot className="w-4 h-4 text-[#81b64c]" /> Play vs Stockfish</h2>
                    <p className="text-xs text-[#b5b2ad]">Face the chess engine. You play White and move first. Pick a level:</p>
                    <div role="group" aria-label="Play vs Stockfish" className="grid grid-cols-3 gap-2">
                        {(['easy', 'normal', 'hard'] as const).map(l => (
                            <button key={l} onClick={() => createOnline(l)} className="py-3 rounded-lg font-bold bg-[#4a7a24] text-white hover:bg-[#3f6a1e] transition-colors capitalize">{l}</button>
                        ))}
                    </div>
                </div>
                <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3">
                    <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><Users className="w-4 h-4" /> Play a friend online</h2>
                    <button onClick={() => createOnline()} className="w-full py-3 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743] transition-colors">
                        Invite a friend
                    </button>
                    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (code.trim()) joinOnline(code.trim().toUpperCase()); }}>
                        <input
                            value={code} onChange={e => setCode(e.target.value)} placeholder="Game code" maxLength={8} aria-label="Game code"
                            className="flex-1 min-w-0 bg-[#262421] border border-[#403d39] rounded px-3 py-2 text-white uppercase placeholder:normal-case outline-none focus:border-[#81b64c]"
                        />
                        <button type="submit" className="px-4 rounded bg-[#403d39] text-white hover:bg-[#4a4743] font-bold">Join</button>
                    </form>
                    <p className="text-xs text-[#989693]">Or keep playing below on this screen with a friend next to you.</p>
                </div>
            </div>
        );
    }

    if (!room && !myColor) {
        // Online mode but not seated: connecting, or the join was refused.
        return (
            <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3 text-sm">
                {netError ? <p className="text-[#fa7369] font-bold">{netError}</p> : <p className="text-[#989693]">Connecting…</p>}
                <button onClick={leaveOnline} className="w-full py-2 rounded bg-[#403d39] text-white hover:bg-[#4a4743] font-bold">Back</button>
            </div>
        );
    }

    return (
        <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-white font-bold text-sm uppercase tracking-wider">Game {room}</h2>
                <span className={`text-xs font-bold ${connection === 'online' ? 'text-[#81b64c]' : 'text-[#fa7369]'}`}>
                    {connection === 'online' ? 'Connected' : 'Reconnecting…'}
                </span>
            </div>
            <p className="text-xs text-[#989693]">{variant === 'chess' ? 'Normal chess' : 'Dice Chess'} · {timePreset(timeId).id === 'none' ? 'no clock' : timePreset(timeId).label}</p>
            {myColor && (
                <p className="text-sm text-[#c3c0bb]">You play <b className="text-white">{myColor === 'white' ? 'White' : 'Black'}</b> · {botLevel ? <>opponent <b className="text-white">Computer ({botLevel})</b></> : <>opponent {opponentConnected ? <b className="text-[#81b64c]">here</b> : <b className="text-[#fa7369]">not connected</b>}</>}</p>
            )}
            {!opponentConnected && link && (
                <div className="flex gap-2">
                    <input readOnly value={link} aria-label="Invite link" onFocus={e => e.currentTarget.select()}
                        className="flex-1 min-w-0 bg-[#262421] border border-[#403d39] rounded px-3 py-2 text-xs text-[#c3c0bb] outline-none" />
                    <button onClick={copy} className="px-3 rounded bg-[#4a7a24] text-white hover:bg-[#3f6a1e] flex items-center gap-1 font-bold text-sm">
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
            )}
            {netError && <p className="text-sm text-[#fa7369] font-bold">{netError}</p>}
            <button onClick={leaveOnline} className="w-full flex items-center justify-center gap-2 text-[#989693] hover:text-white hover:bg-[#3d3b39] py-2 rounded transition-colors">
                <LogOut className="w-4 h-4" /> Leave game
            </button>
        </div>
    );
};
