'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, Copy, Check, Users, LogOut, Eye, CalendarDays } from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import { timePreset } from '@/lib/constants';
import { ProfileCard } from '@/components/ProfileCard';
import { BOT_LEVELS } from '@/lib/protocol';
import { suggested, useBeaten } from '@/lib/ladder';

export const OnlinePanel: React.FC<{ lobby?: boolean }> = ({ lobby = true }) => {
    const { variant, timeId, mode, room, myColor, connection, opponentConnected, netError, netBusy, retryOnline, botLevel, spectating, watchers, watchId, daily, createDaily, createOnline, joinOnline, watchOnline, leaveOnline } = useGameStore();
    const [copied, setCopied] = useState(false);
    const [code, setCode] = useState('');
    const autoJoined = useRef(false);
    const beaten = useBeaten(variant);
    const next = suggested(beaten);

    // Opening an invite link (?room=ABC123) joins that game straight away.
    useEffect(() => {
        if (!lobby || autoJoined.current) return; // without the lobby, the home screen opens links
        autoJoined.current = true;
        const sp = new URLSearchParams(window.location.search);
        const w = sp.get('watch'), r = sp.get('room');
        if (sp.get('daily')) createDaily();
        else if (w) watchOnline(w.trim().toLowerCase());
        else if (r) joinOnline(r.trim().toUpperCase());
    }, [lobby, joinOnline, watchOnline, createDaily]);

    const link = typeof window !== 'undefined' && room ? `${window.location.origin}/?room=${room}` : '';
    const watchLink = typeof window !== 'undefined' && watchId ? `${window.location.origin}/?watch=${watchId}` : '';
    const copyText = async (text: string, done: (v: boolean) => void) => {
        try { await navigator.clipboard.writeText(text); done(true); setTimeout(() => done(false), 1800); } catch { /* clipboard blocked */ }
    };
    const copy = () => copyText(link, setCopied);
    const [copiedWatch, setCopiedWatch] = useState(false);

    if (mode === 'local') {
        if (!lobby) return null;
        return (
            <div className="space-y-3">
                <div id="play-computer" className="bg-[#312e2b] p-4 rounded-lg border-2 border-[#4a7a24] space-y-3 scroll-mt-20">
                    <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><Bot className="w-4 h-4 text-[#81b64c]" /> Play vs Stockfish</h2>
                    <p className="text-xs text-[#b5b2ad]">Face the computer. You play White and move first. {beaten.length ? 'Your next level is in green:' : 'First game? Start with Beginner:'}</p>
                    <div role="group" aria-label="Play vs Stockfish" className="grid grid-cols-2 gap-2">
                        {BOT_LEVELS.map(l => (
                            <button key={l} onClick={() => createOnline(l)} className={`py-3 rounded-lg font-bold text-white transition-colors capitalize flex items-center justify-center gap-1 ${l === next ? 'bg-[#4a7a24] hover:bg-[#3f6a1e]' : 'bg-[#403d39] hover:bg-[#4a4743]'}`}>{l}{beaten.includes(l) && <Check className="w-4 h-4 text-[#a3d16a]" aria-label="beaten" />}</button>
                        ))}
                    </div>
                </div>
                <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-2">
                    <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><CalendarDays className="w-4 h-4 text-[#f7c631]" /> Daily challenge</h2>
                    <p className="text-xs text-[#b5b2ad]">Beat Stockfish with the same dice as everyone else today. Fewer moves ranks higher.</p>
                    <button onClick={createDaily} className="w-full py-2.5 rounded-lg font-bold bg-[#403d39] text-white hover:bg-[#4a4743] transition-colors">Play today&apos;s challenge</button>
                    <Link href="/daily" className="block text-center text-xs text-[#81b64c] hover:underline">Today&apos;s rankings</Link>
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
                <ProfileCard />
            </div>
        );
    }

    if (spectating) {
        return (
            <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3">
                <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><Eye className="w-4 h-4 text-[#81b64c]" /> Spectating</h2>
                <p className="text-sm text-[#c3c0bb]">You are watching this game live. {watchers > 1 ? `${watchers} people are watching.` : 'You are the only spectator.'} {connection !== 'online' && <b className="text-[#fa7369]">Reconnecting…</b>}</p>
                <button onClick={leaveOnline} className="w-full flex items-center justify-center gap-2 text-[#989693] hover:text-white hover:bg-[#3d3b39] py-2 rounded transition-colors">
                    <LogOut className="w-4 h-4" /> Stop watching
                </button>
            </div>
        );
    }

    if (!room && !myColor) {
        // Online mode but not seated: connecting, or the join was refused.
        return (
            <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3 text-sm">
                {netError ? <p className="text-[#fa7369] font-bold" role="alert">{netError}</p> : <p className="text-[#989693]">Connecting…</p>}
                {netBusy && <p className="text-[#c3c0bb]">{/^Too many games/.test(netError ?? '') ? 'Open games on this network close by themselves about 2 hours after the last move. ' : ''}Try again in a while.</p>}
                {netBusy && <button onClick={retryOnline} className="w-full py-2 rounded bg-[#4a7a24] text-white hover:bg-[#3f6a1e] font-bold">Try again</button>}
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
            {daily && <p className="text-xs font-bold text-[#f7c631]">Daily challenge {daily}: same dice for everyone</p>}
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
            {watchLink && opponentConnected && !botLevel && (
                <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#989693]">
                        <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> Let others watch</span>
                        <span>{watchers > 0 ? `${watchers} watching` : 'nobody yet'}</span>
                    </div>
                    <div className="flex gap-2">
                        <input readOnly value={watchLink} aria-label="Watch link" onFocus={e => e.currentTarget.select()}
                            className="flex-1 min-w-0 bg-[#262421] border border-[#403d39] rounded px-3 py-2 text-xs text-[#c3c0bb] outline-none" />
                        <button onClick={() => copyText(watchLink, setCopiedWatch)} className="px-3 rounded bg-[#403d39] text-white hover:bg-[#4a4743] flex items-center gap-1 font-bold text-sm">
                            {copiedWatch ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copiedWatch ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>
            )}
            {netError && <p className="text-sm text-[#fa7369] font-bold">{netError}</p>}
            <button onClick={leaveOnline} className="w-full flex items-center justify-center gap-2 text-[#989693] hover:text-white hover:bg-[#3d3b39] py-2 rounded transition-colors">
                <LogOut className="w-4 h-4" /> Leave game
            </button>
        </div>
    );
};
