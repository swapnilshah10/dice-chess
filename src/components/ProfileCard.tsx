'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { getPid, setName } from '@/lib/identity';

interface Me { name: string; ratings: { dice: { rating: number; games: number }; chess: { rating: number; games: number } } }

/** Nickname and ratings for this browser's anonymous account. Renders nothing when the server has no accounts (no database). */
export const ProfileCard: React.FC = () => {
    const [me, setMe] = useState<Me | null>(null);
    const [draft, setDraft] = useState('');
    const [note, setNote] = useState('');
    const call = async (name?: string) => {
        const pid = getPid();
        if (!pid) return null;
        try {
            const r = await fetch(`/api/me${name ? `?name=${encodeURIComponent(name)}` : ''}`, { headers: { 'x-pid': pid } });
            return r.ok ? ((await r.json()) as Me) : null;
        } catch { return null; }
    };
    useEffect(() => { void call().then(m => { if (m) { setMe(m); setDraft(m.name); } }); }, []);
    if (!me) return null;
    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        const m = await call(draft.trim());
        if (m && m.name === draft.trim()) { setMe(m); setName(m.name); setNote('Saved'); }
        else setNote('Use 2 to 20 letters, numbers, spaces, _ or -');
        setTimeout(() => setNote(''), 2500);
    };
    const row = (label: string, r: { rating: number; games: number }) => (
        <div className="flex justify-between text-sm"><span className="text-[#989693]">{label}</span><span className="text-white font-bold">{r.games ? r.rating : 'unrated'}<span className="text-[#75726f] font-normal"> · {r.games} rated</span></span></div>
    );
    return (
        <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-2">
            <h2 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2"><Trophy className="w-4 h-4 text-[#f7c631]" /> Your profile</h2>
            <form onSubmit={save} className="flex gap-2">
                <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={20} aria-label="Nickname"
                    className="flex-1 min-w-0 bg-[#262421] border border-[#403d39] rounded px-3 py-2 text-white outline-none focus:border-[#81b64c]" />
                <button type="submit" className="px-3 rounded bg-[#403d39] text-white hover:bg-[#4a4743] font-bold text-sm">Save</button>
            </form>
            <p role="status" className="text-xs text-[#989693] min-h-4">{note}</p>
            {row('Dice Chess', me.ratings.dice)}
            {row('Normal chess', me.ratings.chess)}
            <Link href="/leaderboard" className="block text-center text-sm text-[#81b64c] hover:underline pt-1">See the leaderboard</Link>
        </div>
    );
};
